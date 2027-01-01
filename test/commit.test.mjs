// Two agents share one folder: a commit must hold the files of its own game, whatever the other one does meanwhile.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, utimesSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { readIndex } from '../scripts/check.mjs';
import { commit, commitGame, gateProblems, keepBases, keepWarnings, lastCommit, renameProblems, withParagraph, wrongSetbacks } from '../scripts/commit.mjs';
import { BASE, baseOf, commitTruth, putResult } from '../scripts/truth.mjs';
import { folderId, mustPass, mustPassAt } from '../scripts/results.mjs';
import { initLocal } from '../scripts/local.mjs';
import { openRequests, setupChecks } from '../scripts/start.mjs';

const report = () => ({
    format: 1, game: 'one', region: 'us', date: '2026-12-26', folder: null, stage: 'started', test: 'pass', rom: { sha1: '0', size: 10 }, mapped: { bytes: 5, of: 10, binary: 5 }, verified: { bytes: 4, disputed: 0 },
    documented: { named: { labels: 1, of: 2 }, described: { routines: 0, ofRoutines: 0 }, reviewed: { people: 0, agents: 0 } },
});
const passed = { check: true, regions: { us: { test: true, build: true } }, sanity: { us: { counts: { islands: 3 } } } };

function repository(run) {
    const root = mkdtempSync(join(tmpdir(), 'gaia-commit-'));
    const git = (...args) => execFileSync('git', args, { cwd: root, stdio: 'pipe', encoding: 'utf-8' });
    const write = (path, text) => { mkdirSync(dirname(join(root, path)), { recursive: true }); writeFileSync(join(root, path), text); };
    // Outside Windows, Git ignores a hook that is not executable
    const hook = text => { write('hooks/pre-commit', text); chmodSync(join(root, 'hooks/pre-commit'), 0o755); git('config', 'core.hooksPath', 'hooks'); };
    try {
        git('init', '-q', '-b', 'dev');
        git('config', 'user.name', 'Test'); git('config', 'user.email', 'test@example.invalid');
        write('.gitignore', '/local/\n');
        for (const id of ['one', 'two']) {
            write(`games/${id}/game.json`, JSON.stringify({ id, regions: { us: { sha1: '0' } } }));
            write(`games/${id}/a.json`, '1');
        }
        git('add', '.'); git('commit', '-qm', 'start');
        return run({ root, git, write, hook, files: ref => git('show', '--format=', '--name-only', ref).trim().split('\n').sort() });
    } finally { rmSync(root, { recursive: true, force: true }); }
}

test('a commit takes new, changed and deleted files of its game, and leaves what others staged', () => repository(({ root, git, write, files }) => {
    write('games/one/a.json', '2'); write('games/one/new.json', '1'); write('games/two/a.json', '2'); write('README.md', 'x');
    rmSync(join(root, 'games/one/game.json'));
    git('add', 'games/two', 'README.md');
    const made = commitGame(root, 'one', 'one: work\n\nCo-Authored-By: X <x@example.invalid>');
    assert.deepEqual(files(made), ['games/one/a.json', 'games/one/game.json', 'games/one/new.json']);
    assert.match(git('log', '-1', '--format=%B'), /^one: work\n\nCo-Authored-By: X/);
    assert.deepEqual(git('diff', '--cached', '--name-only').trim().split('\n'), ['README.md', 'games/two/a.json']);
    assert.equal(commitGame(root, 'one', 'again'), null);
}));

test('files that another agent stages while the pre-commit check runs stay out', () => repository(({ root, write, hook, files }) => {
    write('games/one/a.json', '2'); write('games/two/a.json', '2');
    // The hook stands for the other agent. GIT_INDEX_FILE points at the index of the commit, which another process does not have
    hook('#!/bin/sh\nunset GIT_INDEX_FILE\ngit add games/two 2> staged.txt || true\n');
    const made = commitGame(root, 'one', 'one');
    assert.deepEqual(files(made), ['games/one/a.json']);
    assert.match(readFileSync(join(root, 'staged.txt'), 'utf-8'), /index\.lock/);
}));

test('commit keeps what its gate extracted and built as the base of the next compare (brainlord-F5)', () => repository(({ root, write }) => {
    const said = [], log = line => said.push(line), truth = join(root, 'local/one/truth/us'), tree = () => execFileSync('git', ['ls-tree', '-r', '--name-only', BASE], { cwd: truth, encoding: 'utf-8' }).trim().split('\n');
    write('local/one/extracted/us/main.asm', 'main {\n  RTS\n}\n');
    write('local/one/rebuilt/us/master-lookup.json', '{}');
    write('local/one/rebuilt/us/build.json', '{}');
    assert.deepEqual(keepBases(root, 'one', passed, 'a'.repeat(40), log), [], 'no accepted extract: nothing to keep it in');
    putResult(truth, join(root, 'local/one/extracted/us'), {}, { input: 'x' });
    commitTruth(truth, 'accepted');
    assert.deepEqual(keepBases(root, 'one', passed, 'a'.repeat(40), log), ['us']);
    assert.deepEqual([baseOf(truth).message, tree()], ['one us at aaaaaaaaaa', ['artifacts/build.json', 'artifacts/master-lookup.json', 'extracted/main.asm']]);
    assert.match(said.at(-1), /next gate also compares with this commit: us/);
    assert.deepEqual(keepBases(root, 'one', { ...passed, extracts: { us: 'older than this map' } }, 'b'.repeat(40), log), [], 'an extract of another map is no base');
    assert.equal(baseOf(truth).message, 'one us at aaaaaaaaaa');
    keepBases(root, 'one', { check: true, regions: { us: { test: true, build: false } } }, 'c'.repeat(40), log);
    assert.deepEqual(tree(), ['extracted/main.asm'], 'without a build, no lists of an older one');
}));

test('a refused commit leaves nothing staged', () => repository(({ root, git, write, hook }) => {
    write('games/one/a.json', '2'); hook('#!/bin/sh\nexit 1\n');
    assert.throws(() => commitGame(root, 'one', 'one'), /git commit failed/);
    assert.equal(git('diff', '--cached', '--name-only'), '');
}));

test('commit runs the gate first, records it, and commits local/<game> too', () => repository(({ root, git, write }) => {
    const log = () => {}, local = join(root, 'local/one');
    initLocal(root, 'one', {});
    execFileSync('git', ['config', 'user.name', 'Test'], { cwd: local }); execFileSync('git', ['config', 'user.email', 'test@example.invalid'], { cwd: local });
    write('games/one/a.json', '2'); write('local/one/plans/plan.md', 'x');
    assert.throws(() => commit(root, 'one', 'm', { log, gate: () => ({ check: true, regions: { us: { test: false } } }) }), /us: test fails/);
    assert.throws(() => commit(root, 'one', 'm', { log, gate: () => { write('games/one/a.json', '3'); return passed; } }), /changed while the gate ran/);
    assert.equal(git('log', '--format=%s').trim(), 'start');
    const made = commit(root, 'one', 'm', { log, gate: () => passed });
    assert.equal(lastCommit(root, 'one').commit, made);
    assert.deepEqual(lastCommit(root, 'one').sanity, passed.sanity);
    assert.equal(execFileSync('git', ['status', '--porcelain'], { cwd: local, encoding: 'utf-8' }), '');
    git('switch', '-qc', 'main'); write('games/one/a.json', '4');
    assert.throws(() => commit(root, 'one', 'm', { log, gate: () => passed }), /this is main/);
}));

test('commit refuses a requests.md written back from before, ahead of the gate', () => repository(({ root, git, write }) => {
    const local = join(root, 'local/one'), lgit = (...args) => execFileSync('git', args, { cwd: local, encoding: 'utf-8' });
    initLocal(root, 'one', {});
    lgit('config', 'user.name', 'Test'); lgit('config', 'user.email', 'test@example.invalid');
    write('local/one/plans/requests.md', '- [ ] R1 {released abc} a\n  Kit (2026-12-26, released): in dev.\n');
    lgit('add', '.'); lgit('commit', '-qm', 'requests');
    write('local/one/plans/requests.md', '- [ ] R1 {open} a\n'); write('games/one/a.json', '2');
    let gated = false;
    assert.throws(() => commit(root, 'one', 'm', { log: () => {}, gate: () => { gated = true; return passed; } }), /R1 went from \{released\} back to \{open\}[^]*npm run request/);
    assert.equal(gated, false);
    assert.equal(git('log', '--format=%s').trim(), 'start');
}));

test('a region that never passed may fail what failed before, and nothing else', () => {
    const gate = (us, jp) => ({ check: true, must: { us: true, jp: false }, regions: { us: { build: us }, jp: { build: jp } } });
    assert.deepEqual(gateProblems(gate(true, false), null), []);
    assert.deepEqual(gateProblems(gate(true, false), gate(true, false)), []);
    assert.deepEqual(gateProblems(gate(true, false), gate(true, true)), ['jp: build fails, and passed at the last commit']);
    assert.deepEqual(gateProblems(gate(false, true), gate(false, true)), ['us: build fails']);
    assert.equal(gateProblems({ check: false, regions: {} }, null).length, 2);
});

test('a check that fails on an extract the gate could not make says so', () => {
    const gate = { check: true, must: { jp: false }, regions: { jp: { test: false, merge: false, names: true } }, extracts: { jp: 'its extract x is incomplete: run npm run extract one jp and read its error' } };
    const before = { regions: { jp: { test: false, merge: true, names: true } } };
    assert.deepEqual(gateProblems(gate, before), ['jp: merge fails, and passed at the last commit (its extract x is incomplete: run npm run extract one jp and read its error)']);
});

test('a region must pass once it did, in a release or at a commit, with the same ROM', () => repository(({ root, write }) => {
    const release = us => write('releases/one.json', JSON.stringify({ version: '1.2.0', regions: { us } })), metrics = (test, sha1 = '0') => write('metrics/one/us.json', JSON.stringify({ test, rom: { sha1 } }));
    assert.equal(mustPass(root, 'one', 'us'), false);
    metrics('fail'); assert.equal(mustPass(root, 'one', 'us'), false);
    metrics('pass'); assert.equal(mustPass(root, 'one', 'us'), true);
    metrics('pass', '1'); assert.equal(mustPass(root, 'one', 'us'), false);
    release({ rom: '0', result: 'unfinished' }); assert.equal(mustPass(root, 'one', 'us'), false);
    release({ rom: '0', result: 'pass' }); assert.equal(mustPass(root, 'one', 'us'), true);
    release({ rom: '0', result: 'fail', passedSince: '1.0.0' }); assert.equal(mustPass(root, 'one', 'us'), true);
}));

test('the ID of a folder sees a change of the same size, made at the moment of the commit', () => repository(({ root, git, write }) => {
    // Git compares the content of such a file only while the index is not newer than it
    const at = 1_700_000_000, file = join(root, 'games/one/a.json'), stamp = path => utimesSync(path, at, at);
    git('config', 'core.checkStat', 'minimal'); git('config', 'core.trustctime', 'false');
    stamp(file); git('add', '.');
    const before = folderId(root, 'one');
    assert.equal(before, git('rev-parse', 'HEAD:games/one').trim());
    write('games/one/a.json', '2'); stamp(file); stamp(join(root, '.git/index'));
    assert.notEqual(folderId(root, 'one'), before);
}));

test('an older map must pass what it passed then, not what it passes today', () => repository(({ root, git, write }) => {
    const at = join(root, 'local/then'), save = text => { git('add', '.'); git('commit', '-qm', text); return git('rev-parse', 'HEAD').trim(); };
    const game = more => { const text = JSON.stringify({ id: 'one', regions: { us: { sha1: '0', ...more } } }); write('games/one/game.json', text); write('local/then/games/one/game.json', text); };
    game({ unfinished: true }); assert.equal(mustPassAt(root, save('a'), 'one', 'us', at), false);
    game({}); const plain = save('b'); assert.equal(mustPassAt(root, plain, 'one', 'us', at), true, 'before there were reports');
    write('metrics/one/us.json', JSON.stringify({ test: 'fail', rom: { sha1: '0' } })); const failed = save('c');
    write('metrics/one/us.json', JSON.stringify({ test: 'pass', rom: { sha1: '0' } })); const good = save('d');
    assert.deepEqual([failed, good].map(c => mustPassAt(root, c, 'one', 'us', at)), [false, true]);
}));

test('a report that only differed by hand is measured again, and nothing is committed', () => repository(({ root, git, write }) => {
    const gate = () => ({ ...passed, metrics: { us: report() } }), log = () => {};
    write('games/one/a.json', '2');
    const made = commit(root, 'one', 'm', { log, gate });
    write('metrics/one/us.json', '{}');
    assert.equal(commit(root, 'one', 'm', { log, gate }), null);
    assert.deepEqual([git('status', '--porcelain'), lastCommit(root, 'one').commit], ['', made]);
}));

test('--change becomes a line of the commit message, before the trailers', () => repository(({ root, write, git }) => {
    write('games/one/a.json', '2');
    const said = [], options = { log: text => said.push(text), gate: () => passed, changes: ['The menu\n has names', 'Two'] };
    assert.ok(commit(root, 'one', 'one us: m\n\nCo-Authored-By: X <x@example.invalid>', options));
    assert.equal(git('log', '-1', '--format=%B').trim(), 'one us: m\n\nChange-one: The menu has names\nChange-one: Two\n\nCo-Authored-By: X <x@example.invalid>');
    assert.equal(commit(root, 'one', 'again', options), null);
    assert.match(said.join('\n'), /--change is not in a commit/);
}));

test('a metrics setback is refused until the changelog says why', () => repository(({ root, write, git }) => {
    const grouped = (verified) => ({ ...report(), verified: { bytes: verified, disputed: 0 }, groups: { system: { mapped: 5, verified } }, lists: { disputed: [] } });
    const log = () => {};
    write('games/one/a.json', '2');
    assert.ok(commit(root, 'one', 'm', { log, gate: () => ({ ...passed, metrics: { us: grouped(4) } }) }));
    write('games/one/a.json', '3');
    assert.throws(() => commit(root, 'one', 'm', { log, gate: () => ({ ...passed, metrics: { us: grouped(2) } }) }), /us: 2 fewer bytes are verified.*- Metrics us: <why>/s);
    assert.equal(git('status', '--porcelain', '--', 'metrics').trim(), '', 'nothing written');
    write('games/one/CHANGELOG.md', '## Unreleased\n\n- Metrics us: the table at 1F was typed as code by mistake\n');
    assert.ok(commit(root, 'one', 'm', { log, gate: () => ({ ...passed, metrics: { us: grouped(2) } }) }));
}));

test('the metrics of the gate go into the same commit, and nobody else\'s', () => repository(({ root, write, files }) => {
    write('games/one/a.json', '2'); write('metrics/two/us.json', '{}');
    const made = commit(root, 'one', 'm', { log: () => {}, gate: () => ({ ...passed, metrics: { us: report() } }) });
    assert.deepEqual(files(made), ['games/one/a.json', 'metrics/one/us.history.json', 'metrics/one/us.json']);
}));

test('readIndex gives the staged content, byte for byte', () => repository(({ root, git, write }) => {
    write('games/one/b.json', 'ä\n\nx'); write('games/one/empty.json', ''); git('add', '.'); write('games/one/b.json', 'later');
    const files = readIndex(root, ['games/one/b.json', 'games/one/empty.json', 'games/one/a.json']);
    assert.deepEqual([...files.values()].map(b => b.toString('utf-8')), ['ä\n\nx', '', '1']);
}));

test('start names what is missing, and finds open requests', () => repository(({ root }) => {
    const missing = setupChecks(root, ['one'], {}).filter(c => !c.ok).map(c => c.text).join('\n');
    assert.match(missing, /core: not installed/); assert.match(missing, /ONE_US_ROM is not set/); assert.match(missing, /History for local\/one/);
    assert.deepEqual(openRequests('# R\n- [ ] R1 a\n  text\n- [x] R2 b\n- [ ] R3 c'), ['R1 a', 'R3 c']);
}));

test('a step that raises a wrong count of audit --sanity is refused, unless --accept-wrong says why', () => repository(({ root, write, git }) => {
    const levels = { 'runs-on': 'wrong', islands: 'read', 'dead-overrides': 'wrong' };
    const gate = (runsOn, islands = 3) => () => ({ ...passed, sanity: { us: { counts: { 'runs-on': runsOn, islands, 'dead-overrides': 1 }, levels, binary: 0 } } });
    const log = () => {};
    write('games/one/a.json', '2');
    assert.ok(commit(root, 'one', 'm', { log, gate: gate(0) }));
    write('games/one/a.json', '3');
    // a read count may grow while a map is made
    assert.ok(commit(root, 'one', 'm', { log, gate: gate(0, 9) }));
    write('games/one/a.json', '4');
    assert.throws(() => commit(root, 'one', 'm', { log, gate: gate(2) }),
        /us: runs-on 0 -> 2 \(wrong at the last commit: 1 dead-overrides; now: 2 runs-on, 1 dead-overrides\)\. .*--accept-wrong/);
    assert.equal(git('status', '--porcelain', '--', 'games').trim(), 'M games/one/a.json', 'nothing committed');
    const made = commit(root, 'one', 'one us: m\n\nCo-Authored-By: X <x@example.invalid>', { log, gate: gate(2), acceptWrong: 'two runs that end in the next bank on purpose' });
    assert.ok(made);
    assert.match(git('log', '-1', '--format=%B', made), /^one us: m\n\nAccepted wrong: us: runs-on 0 -> 2 .*Why: two runs that end in the next bank on purpose\n\nCo-Authored-By: X/);
    // the next step is measured against the accepted counts
    write('games/one/a.json', '5');
    assert.ok(commit(root, 'one', 'm', { log, gate: gate(2) }));
}));

test('wrong counts: a check new since the last commit counts from 0; after a change of the tools only a warning', () => repository(({ root, write }) => {
    const now = { counts: { 'runs-on': 2 }, levels: { 'runs-on': 'wrong' } };
    assert.deepEqual(wrongSetbacks({ sanity: { eu: now } }, { sanity: { eu: { counts: {}, levels: {} } } }), ['eu: runs-on 0 -> 2 (wrong at the last commit: none; now: 2 runs-on)']);
    assert.deepEqual(wrongSetbacks({ sanity: { eu: now } }, null), [], 'nothing to compare with');
    const lines = [], log = line => lines.push(line), gate = n => () => ({ ...passed, sanity: { us: { counts: { 'runs-on': n }, levels: { 'runs-on': 'wrong' }, binary: 0 } } });
    write('games/one/a.json', '2');
    assert.ok(commit(root, 'one', 'm', { log, gate: gate(0) }));
    const state = join(root, 'local/one/last-commit.json'), last = JSON.parse(readFileSync(state, 'utf-8'));
    writeFileSync(state, JSON.stringify({ ...last, tools: { core: 'older', analysis: 'older' } }));
    write('games/one/a.json', '3');
    assert.ok(commit(root, 'one', 'm', { log, gate: gate(2) }));
    assert.match(lines.join('\n'), /wrong count of audit --sanity went up, and the tools changed/);
}));

test('a paragraph goes before the trailers of a message', () => {
    assert.equal(withParagraph('a\n\nCo-Authored-By: X <x>', 'p'), 'a\n\np\n\nCo-Authored-By: X <x>');
    assert.equal(withParagraph('a\n\nbody text', 'p'), 'a\n\nbody text\n\np');
    assert.equal(withParagraph('a', 'p'), 'a\n\np');
});

test('--renamed-from commits the deletion of the old id\'s folders with the new ones, and only once they are gone (demonscrest-F2)', () => repository(({ root, git, write }) => {
    write('metrics/one/us.json', '{}'); git('add', 'metrics'); git('commit', '-qm', 'metrics');
    const said = [], options = { log: text => said.push(text), gate: () => passed, renamedFrom: 'one' };
    write('games/three/game.json', JSON.stringify({ id: 'three', regions: { us: { sha1: '0' } } })); write('games/three/a.json', '1');
    assert.throws(() => commit(root, 'three', 'm', options), /file\(s\) of the old id are still there, such as games\/one\/a\.json/);
    for (const f of ['games/one/game.json', 'games/one/a.json', 'metrics/one/us.json']) rmSync(join(root, f));
    write('games/one/stray.json', 'x');
    assert.throws(() => commit(root, 'three', 'm', options), /such as games\/one\/stray\.json/, 'a new file under the old id is no deletion');
    rmSync(join(root, 'games/one'), { recursive: true });
    assert.deepEqual(renameProblems(root, 'three', 'three'), ['--renamed-from names the game itself (three)']);
    assert.match(renameProblems(root, 'three', 'nine')[0], /nothing to delete/);
    write('games/two/a.json', '2');
    const made = commit(root, 'three', 'three: renamed from one', options);
    assert.deepEqual(git('show', '--no-renames', '--format=', '--name-only', made).trim().split('\n').sort(), ['games/one/a.json', 'games/one/game.json', 'games/three/a.json', 'games/three/game.json', 'metrics/one/us.json']);
    assert.equal(git('ls-files', 'games/one', 'metrics/one').trim(), '');
    assert.match(git('status', '--porcelain'), /games\/two\/a\.json/, 'another game stays out');
    assert.match(said.join('\n'), /and the deletion of games\/one and metrics\/one/);
}));

test('a new warning refuses the commit; the baselines go into the commit with its tools, and the message counts them', () => repository(({ root, write, git }) => {
    const entry = (key, status = 'known', reason = 'recorded at the switch') => ({ kind: 'note-bank', key, text: `partNotes ${key}`, step: 'merge --check', status, reason, since: '2026-12-28' });
    const settled = warnings => ({ us: { next: { format: 1, game: 'one', region: 'us', tools: null, warnings }, accepted: [], fresh: [] } });
    const log = () => {};
    write('games/one/a.json', '2');
    assert.throws(() => commit(root, 'one', 'm', { log, gate: () => ({ ...passed, warnings: settled([]), warningsFailed: ['us: note-bank:FadeIn'] }) }),
        /a new warning: us: note-bank:FadeIn\. Repair it, or say why it stays: --accept-warning=note-bank:FadeIn "<why>"/);
    let args = null;
    const made = commit(root, 'one', 'one us: m\n\nCo-Authored-By: X <x@example.invalid>', { log, acceptWarnings: ['--accept-warning=note-bank:B', 'why'], gate: (r, id, extra) => { args = extra; return { ...passed, warnings: settled([entry('A'), entry('B', 'accepted', 'never read by the engine')]) }; } });
    assert.deepEqual(args, ['--accept-warning=note-bank:B', 'why'], 'the acceptance goes to the gate');
    assert.match(git('log', '-1', '--format=%B', made), /^one us: m\n\nWarnings: 2 note-bank \(\+2\)\nAccepted warning: us note-bank:B: never read by the engine\n\nCo-Authored-By: X/);
    const kept = JSON.parse(readFileSync(join(root, 'metrics/one/us.warnings.json'), 'utf-8'));
    assert.deepEqual(kept.tools, { core: null, analysis: null });
    assert.ok(git('show', '--format=', '--name-only', made).includes('metrics/one/us.warnings.json'));
    write('games/one/a.json', '3');
    const next = commit(root, 'one', 'm', { log, gate: () => ({ ...passed, warnings: settled([entry('B', 'accepted', 'never read by the engine')]) }) });
    assert.match(git('log', '-1', '--format=%B', next), /^m\n\nWarnings: 1 note-bank \(-1\)\n/);
    assert.equal(keepWarnings(root, 'one', passed, {}), null, 'a gate without warnings data writes nothing');
}));

test('--corrects says in the message what was wrong, and keeps it as a pitfall of the game', () => repository(({ root, write, git }) => {
    const log = () => {}, local = join(root, 'local/one');
    initLocal(root, 'one', {});
    execFileSync('git', ['config', 'user.name', 'Test'], { cwd: local }); execFileSync('git', ['config', 'user.email', 'test@example.invalid'], { cwd: local });
    write('games/one/a.json', '2');
    const made = commit(root, 'one', 'one us: the door table ends at 0x1F40\n\nCo-Authored-By: X <x@example.invalid>', { log, gate: () => passed, corrects: ['The table ran 16 bytes into the next routine. Found when the gate printed code as words.'] });
    assert.match(git('log', '-1', '--format=%B'), /ends at 0x1F40\n\nCorrects: The table ran 16 bytes into the next routine\. Found when the gate printed code as words\.\n\nCo-Authored-By/);
    const feedback = readFileSync(join(local, 'plans/feedback.md'), 'utf-8');
    assert.match(feedback, new RegExp(`F1 \\(\\d{4}-\\d\\d-\\d\\d, all, pitfall\\) \`correction\`: corrected in ${made.slice(0, 7)}: one us: the door table ends at 0x1F40\\n  The table ran 16 bytes`));
    assert.equal(execFileSync('git', ['status', '--porcelain'], { cwd: local, encoding: 'utf-8' }), '');
    // nothing to commit: nothing is kept
    commit(root, 'one', 'm', { log, gate: () => passed, corrects: ['Another mistake that is told with no change of the map at all.'] });
    assert.doesNotMatch(readFileSync(join(local, 'plans/feedback.md'), 'utf-8'), /Another mistake/);
}));