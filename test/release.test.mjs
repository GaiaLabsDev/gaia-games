// What GitHub decides from the test report, without a ROM and without npm.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { explained } from '../scripts/metrics.mjs';
import { changelogWith, changeNotes, dueLines, folderId, nextVersion, notesFor, notesSince, refusal, release, releaseDue, releasedAliases, releaseStates, reportProblems, send, showNotes, tag, unreleased, WORDS, reportName } from '../scripts/release.mjs';

const ROM = 'a'.repeat(40);

function repository(t) {
    const root = mkdtempSync(join(tmpdir(), 'gaia-release-test-'));
    t.after(() => rmSync(root, { recursive: true, force: true }));
    const write = (path, data) => { mkdirSync(dirname(join(root, path)), { recursive: true }); writeFileSync(join(root, path), typeof data === 'string' ? data : JSON.stringify(data)); };
    const git = (...args) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@localhost', '-c', 'commit.gpgsign=false', ...args], { cwd: root, stdio: 'pipe', encoding: 'utf-8' }).trim();
    git('init', '-q');
    const manifest = { id: 'demo', version: '1.1.0', regions: { us: { sha1: ROM }, jp: { sha1: ROM } } };
    write('games/demo/game.json', manifest);
    write('games/demo/package.json', { name: '@x/demo', version: '1.1.0' });
    write('games/demo/regions/us/a.json', '{}\n');
    const report = change => write('releases/demo.json', { format: 1, game: 'demo', package: '@x/demo', version: '1.1.0', folder: folderId(root, 'demo'), core: { version: '1.0.16', build: 'x' }, regions: { us: { rom: ROM, result: 'pass' }, jp: { rom: ROM, result: 'fail' } }, ...change });
    const state = async (versions = ['1.0.0'], options = {}) => (await releaseStates(root, { versionsOf: () => versions, ...options }))[0];
    return { root, write, git, manifest, report, state };
}

test('a report counts only for the folder, version and ROMs it was made with', async t => {
    const { root, write, git, manifest, report, state } = repository(t);
    assert.equal((await state()).state, 'waiting');
    assert.match((await state([])).notes.at(-1), /^npm has no such package yet: its first version is published by hand \(see the end\)$/);
    report();
    assert.deepEqual([(await state()).state, (await state()).notes], ['ready', ['jp does not pass the byte-exact test yet']]);
    assert.equal((await state(['1.0.0', '1.1.0'])).state, 'published');
    assert.deepEqual((await state([])).notes, ['jp does not pass the byte-exact test yet', 'skipped by Publish: npm has no such package yet, User publishes this version by hand (see the end)']);
    assert.equal((await state(['1.0.0'], { coreProblem: async () => 'other build' })).state, 'blocked');

    // The ID is the one that Git gives the folder in a commit, and the user's index is left alone
    assert.equal(git('diff', '--cached', '--name-only'), '');
    git('add', '.');
    git('commit', '-q', '-m', 'x');
    assert.equal(folderId(root, 'demo'), git('rev-parse', 'HEAD:games/demo'));

    write('games/demo/regions/us/a.json', '{"b":1}\n');
    assert.match((await reportProblems(root, 'demo')).join(), /has changed since it was tested/);
    assert.equal((await state()).state, 'blocked');
    write('games/demo/regions/us/a.json', '{}\n');
    write('games/demo/new.json', '{}');
    assert.equal((await state()).state, 'blocked');
    rmSync(join(root, 'games/demo/new.json'));
    assert.equal((await state()).state, 'ready');

    report({ regions: { us: { rom: ROM, result: 'pass' }, jp: { rom: ROM, result: 'unfinished' } } });   // a report from before 2026-12-26
    assert.equal((await state()).state, 'ready');
    report({ regions: { us: { rom: ROM, result: 'not tested' }, jp: { rom: ROM, result: 'pass' } } });
    assert.match((await state()).notes.join(), /us was not tested/);
    report({ regions: { us: { rom: ROM, result: 'pass' }, jp: { rom: ROM, result: 'fail', passedSince: '1.0.0' } } });
    assert.match((await state()).notes.join(), /jp does not pass the byte-exact test, and did in 1\.0\.0/);
    report({ regions: { us: { rom: ROM, result: 'fail' }, jp: { rom: ROM, result: 'fail' } } });
    assert.match((await state()).notes.join(), /no region that passes/);
    report({ regions: { us: { rom: 'b'.repeat(40), result: 'pass' }, jp: { rom: ROM, result: 'pass' } } });
    assert.match((await state()).notes.join(), /us was not tested with the ROM/);
    write('games/demo/game.json', { ...manifest, version: '1.2.0' });
    report();
    assert.match((await state()).notes.join(), /was tested as 1\.1\.0, but is 1\.2\.0/);
});

test('a release tests, measures and commits; a region that passed once must pass from then on', async t => {
    const { root, git, write } = repository(t), json = path => JSON.parse(readFileSync(join(root, path), 'utf-8'));
    git('config', 'user.name', 't'); git('config', 'user.email', 't@localhost'); git('config', 'commit.gpgsign', 'false');
    write('games/demo/game.json', JSON.stringify(json('games/demo/game.json'), null, 2)); write('games/demo/package.json', JSON.stringify(json('games/demo/package.json'), null, 2));
    git('add', '.'); git('commit', '-q', '-m', 'Name the menu');
    const tools = { log: () => {}, versionsOf: () => [], coreHere: () => ({ version: '1.0.20', build: 'x' }), publishedBuild: () => 'x' };
    const measureRegion = (_root, game, region, { test: result }) => ({ report: {
        game, region, date: '2026-12-26', folder: folderId(root, 'demo'), stage: 'started', test: result, rom: { sha1: ROM }, mapped: {}, verified: {}, documented: { named: {}, described: {}, reviewed: {} },
    } });
    let internal = false;
    const run = (step, us, jp, dryRun = false) => release(root, 'demo', step, dryRun, { ...tools, internal, measureRegion, test: () => [{ region: 'us', state: us }, { region: 'jp', state: jp }] });

    const clean = () => { assert.equal(git('status', '--porcelain'), ''); assert.equal(git('diff', '--cached', '--name-only'), ''); };
    await run('minor', 'PASS', 'MAY FAIL', true);
    clean(); assert.equal(existsSync(join(root, 'releases/demo.json')), false);
    await run('minor', 'PASS', 'MAY FAIL');
    clean();
    // Never released as @x/demo: its versions start from 0.0.0, whatever game.json says (1.1.0)
    assert.deepEqual(json('releases/demo.json').regions, { us: { rom: ROM, result: 'pass', passedSince: '0.1.0' }, jp: { rom: ROM, result: 'fail' } });
    assert.equal(json('releases/demo.json').package, '@x/demo');
    assert.match(readFileSync(join(root, 'games/demo/CHANGELOG.md'), 'utf-8'), /does not pass yet: jp/);
    assert.equal(json('metrics/demo/us.json').folder, folderId(root, 'demo'), 'the metrics name the released folder');
    assert.deepEqual(await reportProblems(root, 'demo'), []);

    await assert.rejects(run('minor', 'PASS', 'PASS'), /nothing says what changes in demo/);
    clean(); internal = true;
    await assert.rejects(run('minor', 'PASS', 'FAIL'), /jp does not pass, and did at an earlier commit/);
    clean();
    await run('minor', 'PASS', 'PASS');
    assert.equal(json('releases/demo.json').regions.us.passedSince, '0.1.0');
    assert.equal(json('releases/demo.json').regions.jp.passedSince, '0.2.0');
    await assert.rejects(run('minor', 'PASS', 'FAIL'), /jp does not pass, and did in 0\.2\.0/);
    clean();
    await assert.rejects(run('minor', 'PASS', 'NOT TESTED'), /jp was not tested/);
    clean(); assert.equal(json('games/demo/game.json').version, '0.2.0');
});

test('a refusal of npm says why', () => {
    const text = refusal('npm notice x\nnpm error code ENEEDAUTH\nnpm error need auth This command requires you to be logged in\nnpm error A complete log of this run can be found in: /x\n', '@x/demo');
    assert.match(text, /^npm refused it: code ENEEDAUTH need auth This command.* npm trust github @x\/demo --file publish\.yml --repo GaiaLabsDev\/gaia-games --env npm --allow-publish --allow-stage-publish \(first npm trust list @x\/demo/);
    assert.equal(refusal('npm error code E409\n', '@x/demo'), 'npm refused it: code E409');
    const staging = refusal('npm error code E403\n', '@x/demo', 'stage');
    assert.match(staging, /to stage publish yet: npm trust github @x\/demo .*--env npm --allow-stage-publish \(/);
    assert.doesNotMatch(staging, /--allow-publish/);
});

test('publish sends each ready game that npm knows; a refusal holds back none of the others', () => {
    const fresh = () => [
        { id: 'blazer', name: '@x/blazer', version: '1.1.0', state: 'ready', isNew: false, notes: [] },
        { id: 'dkc', name: '@x/dkc', version: '0.1.0', state: 'ready', isNew: true, notes: [] },
        { id: 'iog', name: '@x/iog', version: '1.1.0', state: 'ready', isNew: false, notes: [] },
        { id: 'rs1', name: '@x/rs1', version: '0.2.0', state: 'blocked', isNew: false, notes: ['x'] },
    ];
    const calls = [], ok = (args, options) => { calls.push([args.join(' '), options.cwd.replace(/\\/g, '/')]); return { status: 0, stdout: '', stderr: '' }; };
    assert.deepEqual(send('/r', fresh(), 'publish', { run: ok, say: () => {} }).map(s => s.state), ['sent', 'ready', 'sent', 'blocked']);
    assert.deepEqual(calls, [['publish --access public --provenance --ignore-scripts', '/r/games/blazer'], ['publish --access public --provenance --ignore-scripts', '/r/games/iog']]);
    assert.equal(WORDS.sent, 'PUBLISHED');
    calls.length = 0;
    assert.deepEqual(send('/r', fresh(), 'stage', { run: ok, say: () => {} }).map(s => s.state), ['staged', 'ready', 'staged', 'blocked']);
    assert.equal(calls[0][0], 'stage publish --access public --ignore-scripts');

    const said = [];
    let n = 0;
    const states = send('/r', fresh(), 'publish', { run: () => (++n === 1 ? { status: 1, stdout: '', stderr: 'npm error code E404\n' } : { status: 0, stdout: '', stderr: '' }), say: text => said.push(text) });
    assert.deepEqual(states.map(s => s.state), ['failed', 'ready', 'sent', 'blocked']);
    assert.match(states[0].notes[0], /--allow-publish/);
    assert.ok(said.some(line => line.startsWith('::error title=@x/blazer::npm refused it: code E404')));
});

test('versions and changelog', () => {
    assert.deepEqual(['patch', 'minor', 'major', '2.5.0', undefined].map(s => nextVersion('1.2.3', s)), ['1.2.4', '1.3.0', '2.0.0', '2.5.0', '1.2.3']);
    assert.throws(() => nextVersion('1.2.3', 'big'), /not patch/);
    const first = changelogWith(undefined, '1.0.0', '2026-12-24', ['First release'], ['jp']);
    assert.match(first, /^# Changelog\n\n## 1\.0\.0 \(2026-12-24\)\n\nThe byte-exact test does not pass yet: jp\..*\n\n- First release/);
    const second = changelogWith(first, '1.1.0', '2027-01-02', ['Name the menu'], []);
    assert.match(second, /^# Changelog\n\n## 1\.1\.0 \(2027-01-02\)\n\n- Name the menu\n\n## 1\.0\.0/);
    assert.equal(changelogWith(second, '1.1.0', '2027-01-03', [], []), second);
    assert.match(changelogWith(second, '1.1.0', '2027-01-03', ['x'], []), /\n\n- Name the menu\n- x\n\n## 1\.0\.0/);   // released again before npm had it
    assert.match(changelogWith('# Changelog\n\n## Unreleased\n\n- By hand\n', '1.2.0', '2027-02-01', ['x'], []), /## 1\.2\.0 \(2027-02-01\)\n\n- By hand\n$/);
});

test('the reasons for metrics stay in the changelog, but not in the text of a version', () => {
    const log = '# Changelog\n\n## Unreleased\n\n- Metrics us: the font was typed as code\n  by mistake\n- Metrics jp: a table was no table\n\n## 1.0.0 (2026-12-24)\n\n- Start\n';
    assert.equal(unreleased(log).text, '');
    assert.throws(() => notesFor('demo', '1.1.0', log, { first: false, notes: [], silent: [] }), /nothing says/);
    const first = changelogWith(log, '1.1.0', '2027-01-02', ['Named'], []);
    assert.equal(first, '# Changelog\n\n## 1.1.0 (2027-01-02)\n\n- Named\n\n## 1.0.0 (2026-12-24)\n\n- Start\n\n## Metrics\n\n### 1.1.0\n\n- Metrics us: the font was typed as code\n  by mistake\n- Metrics jp: a table was no table\n');
    assert.ok(explained(first, '# Changelog\n', 'us') && explained(first, '# Changelog\n', 'jp'), 'a pull request to main still finds them');
    const second = changelogWith(first.replace('## 1.1.0', '## Unreleased\n\n- By hand\n- Metrics us: one more wrong table\n\n## 1.1.0'), '1.2.0', '2027-02-01', ['not used'], []);
    assert.match(second, /^# Changelog\n\n## 1\.2\.0 \(2027-02-01\)\n\n- By hand\n\n## 1\.1\.0[\s\S]*## Metrics\n\n### 1\.2\.0\n\n- Metrics us: one more wrong table\n\n### 1\.1\.0\n/);
    assert.ok(!second.includes('not used'));
});

test('change notes come from the commits since the last release of the game', t => {
    assert.deepEqual(changeNotes('m\n\nChange-demo: One\n  goes on\nChange-other: Two\n\nCo-Authored-By: A <a@x>', 'demo'), ['One goes on']);
    const { root, write, git } = repository(t);
    const commit = (path, message) => { write(path, message); git('add', '.'); git('commit', '-qm', message); };
    commit('games/demo/a.json', 'old\n\nChange-demo: Old');
    assert.equal(notesSince(root, 'demo').first, true);
    write('releases/demo.json', JSON.stringify({ version: '1.1.0' })); git('add', '.'); git('commit', '-qm', 'Release demo 1.1.0');
    for (let i = 0; i < 12; i++) commit('games/demo/a.json', `quiet ${i}`);
    assert.throws(() => notesFor('demo', '1.1.0', '', notesSince(root, 'demo')), /12 commits, none with a note:\n {4}\w+ quiet 11[\s\S]*and 2 more[\s\S]*--internal/);
    commit('games/demo/a.json', 'step\n\nChange-demo: The menu has names');
    const { notes, silent } = notesSince(root, 'demo'), said = [];
    assert.deepEqual([notes, silent.length], [['The menu has names'], 12]);
    showNotes(root, ['demo'], text => said.push(text));
    assert.match(said.join('\n'), /demo\n- The menu has names\n\n {2}Version: 1\.1\.0 → 1\.1\.1 \(patch: change notes\)\n\n {2}12 commits without a note:/);
});

test('a release is due for a region that passes at last, enough notes, an old note or a text that is ready', t => {
    const { root, write, git, report } = repository(t), day = 86_400_000;
    const commit = message => { git('add', '.'); git('commit', '-qm', message, '--allow-empty'); };
    commit('start');
    assert.equal(releaseDue(root, 'demo'), null, 'the first release is by hand');
    report(); commit('Release demo 1.1.0');
    commit('quiet'); assert.equal(releaseDue(root, 'demo'), null);
    commit('a\n\nChange-demo: One'); assert.equal(releaseDue(root, 'demo'), null);
    assert.match(releaseDue(root, 'demo', Date.now() + 15 * day).join(), /^a change note from \d{4}-\d\d-\d\d$/);
    for (const n of ['Two', 'Three', 'Four', 'Five']) commit(`b\n\nChange-demo: ${n}`);
    assert.deepEqual(dueLines(root, ['demo']), ['demo 1.1.0 → 1.1.1: release due (5 change notes); patch: change notes']);
    write('games/demo/CHANGELOG.md', '# Changelog\n\n## Unreleased\n\n- Metrics us: a table was no table\n');
    assert.deepEqual(releaseDue(root, 'demo'), ['5 change notes'], 'the reasons for metrics are no text');
    write('games/demo/CHANGELOG.md', '# Changelog\n\n## Unreleased\n\n- Text\n');
    for (const region of ['us', 'jp']) write(`metrics/demo/${region}.json`, { format: 1, game: 'demo', region, test: 'pass' });
    assert.deepEqual(releaseDue(root, 'demo'), ['jp passes the byte-exact test for the first time', 'its text is ready', '5 change notes']);
});

test('a release puts the renames since the last one under its version', () => {
    const stamp = (aliases, version) => JSON.parse(releasedAliases(JSON.stringify(aliases), version));
    assert.deepEqual(stamp({ unreleased: { a: 'b' }, '1.0.0': { x: 'y' } }, '1.1.0'), { '1.1.0': { a: 'b' }, '1.0.0': { x: 'y' } });
    assert.equal(releasedAliases('{ "1.0.0": { "x": "y" } }', '1.1.0'), null);
    // the same version again: a -> b and then b -> c is a -> c, for those who know either name; renamed back is no rename
    assert.deepEqual(stamp({ unreleased: { b: 'c', q: 'p' }, '1.1.0': { a: 'b', p: 'q' } }, '1.1.0'), { '1.1.0': { a: 'c', b: 'c', q: 'p' } });
    assert.match(releasedAliases('{\r\n"unreleased": { "a": "b" } }', '1.1.0'), /^\{\r\n  "1\.1\.0": \{\r\n/);
});

test('every version on npm gets a tag and a release, also one that was replaced before this ran', async t => {
    const root = mkdtempSync(join(tmpdir(), 'gaia-tag-test-'));
    t.after(() => rmSync(root, { recursive: true, force: true }));
    const git = (...args) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@localhost', '-c', 'commit.gpgsign=false', ...args], { cwd: root, stdio: 'pipe', encoding: 'utf-8' }).trim();
    const write = (path, data) => { mkdirSync(dirname(join(root, path)), { recursive: true }); writeFileSync(join(root, path), data); };
    git('init', '-q');
    write('games/core/package.json', '{ "name": "@x/core" }'); write('games/core/game.json', '{}');
    let log = '';
    const commits = ['1.0.0', '1.1.0', '1.2.0', '1.3.0'].map(version => {
        log = `## ${version} (2026-12-26)\n\n- Notes of ${version}\n\n${log}`;
        write('games/core/CHANGELOG.md', `# Changelog\n\n${log}`); write('releases/core.json', JSON.stringify({ version }));
        git('add', '.'); git('commit', '-qm', version);
        return git('rev-parse', 'HEAD');
    });
    git('tag', 'core@1.1.0', commits[1]);   // pushed by hand, still without a release
    const calls = [], said = [], done = ['core@1.0.0'], npm = ['1.0.0', '1.1.0', '1.2.0'];
    const github = (_root, args) => {
        if (args[1] === 'list') return JSON.stringify(done.map(tagName => ({ tagName })));
        calls.push(args.slice(2)); done.push(args[2]);
    };
    let looked = 0;
    const versionsOf = () => { if (++looked === 3) npm.push('1.3.0'); return npm; };
    assert.equal(await tag(root, { wait: 5, pause: 1, versionsOf, github, log: text => said.push(text) }), true);
    assert.deepEqual(calls, [
        ['core@1.1.0', '--verify-tag', '--latest=false', '--title', '@x/core 1.1.0', '--notes', '- Notes of 1.1.0'],
        ['core@1.2.0', '--target', commits[2], '--latest=false', '--title', '@x/core 1.2.0', '--notes', '- Notes of 1.2.0'],
        ['core@1.3.0', '--target', commits[3], '--title', '@x/core 1.3.0', '--notes', '- Notes of 1.3.0'],
    ]);
    assert.equal(looked, 3, 'it stops waiting once npm has the newest');
    assert.match(said[2], /^Waiting up to 5 minutes for npm to show: @x\/core 1\.3\.0/);

    // What Publish has just published counts as on npm, before npm shows it: no waiting
    done.length = 0; done.push('core@1.0.0', 'core@1.1.0', 'core@1.2.0'); calls.length = 0; said.length = 0;
    assert.equal(await tag(root, { published: ['@x/other@1.3.0', '@x/core@1.3.0'], versionsOf: () => ['1.0.0', '1.1.0', '1.2.0'], github, pause: 1e9, log: text => said.push(text) }), true);
    assert.deepEqual(calls, [['core@1.3.0', '--target', commits[3], '--title', '@x/core 1.3.0', '--notes', '- Notes of 1.3.0']]);
    assert.deepEqual(said, ['Released core@1.3.0']);

    // One that GitHub refuses does not keep the others from it
    done.length = 0; said.length = 0;
    const refusing = (at, args) => { if (args[2] === 'core@1.0.0') throw Object.assign(new Error('failed'), { stderr: 'HTTP 403' }); return github(at, args); };
    assert.equal(await tag(root, { versionsOf: () => npm, github: refusing, log: text => said.push(text) }), false);
    assert.deepEqual(done, ['core@1.1.0', 'core@1.2.0', 'core@1.3.0']);
    assert.ok(said[0].includes(`HTTP 403\n  To add the tag by hand: git push origin ${commits[0]}:refs/tags/core@1.0.0`));
});

import { planWords, planWordsError, unknownWarnings} from '../scripts/release.mjs';

test('the news may not carry words of the mapping work', () => {
    assert.deepEqual(planWords('- M4 us: typed the targets; audit `wrong` is 0').map(f => f.word), ['M4, audit, `wrong`']);
    assert.deepEqual(planWords('- Answers iog-R3 and request R4\n- After F12, the gate passes'), [{ line: '- Answers iog-R3 and request R4', word: 'iog-R3' }, { line: '- After F12, the gate passes', word: 'F12, gate' }]);
    assert.deepEqual(planWords('- The item table has named fields for price, icon and effect\n- A wrong type that broke a rebuild is repaired\n- All 57 sound samples, and the M7 chip'), [{ line: '- All 57 sound samples, and the M7 chip', word: 'M7' }]);
    assert.equal(planWordsError('demo', '# Changelog\n\n## Unreleased\n\n- Named the menus\n- Metrics us: M4 reached\n', []), null, '"- Metrics" lines are not news');
    assert.match(planWordsError('demo', '', ['Reached M5 on us']), /^the news of demo has words .*\n  M5: - Reached M5 on us$/);
});

test('a release stops on a warning that the baseline of the region does not have', () => {
    const root = mkdtempSync(join(tmpdir(), 'gaia-release-warn-'));
    try {
        mkdirSync(join(root, 'metrics/demo'), { recursive: true });
        writeFileSync(join(root, 'metrics/demo/us.warnings.json'), JSON.stringify({ format: 1, game: 'demo', region: 'us', tools: null, warnings: [{ kind: 'untyped-jump-table', key: '008485', text: 't', status: 'known', reason: 'r', since: '2026-12-28' }] }));
        const w = (kind, key) => ({ kind, key, text: `${kind} ${key}`, step: 'byte-exact test' });
        assert.deepEqual(unknownWarnings(root, 'demo', [{ region: 'us', state: 'PASS', warnings: [w('untyped-jump-table', '008485'), w('raw-cop', '01ABCD'), w('metrics', 'setback')] }, { region: 'jp', state: 'PASS', warnings: [w('note-bank', 'A')] }, { region: 'eu', state: 'PASS' }]),
            ['us raw-cop:01ABCD: raw-cop 01ABCD', 'jp note-bank:A: note-bank A']);
        // A region that may fail, without a baseline (the gate keeps none while its build fails), stops nothing
        assert.deepEqual(unknownWarnings(root, 'demo', [{ region: 'jp', state: 'MAY FAIL', warnings: [w('untyped-jump-table', '009FEB')] }]), []);
    } finally { rmSync(root, { recursive: true, force: true }); }
});

test('a report without its package name, in a checkout without history (GitHub), is of the former -baserom name', () => {
    assert.equal(reportName('.', 'blazer', { version: '1.1.0' }, ''), '@gaialabs/blazer-baserom');
    assert.equal(reportName('.', 'blazer', { version: '0.8.0', package: '@gaialabs/blazer' }, ''), '@gaialabs/blazer');
});

test('the version this branch released last may be tested again while npm does not have it, its changelog as it is', async () => {
    const { sameVersionAgain } = await import('../scripts/release.mjs');
    const log = '# Changelog\n\n## Unreleased\n\n## 0.8.0 (2026-12-29)\n\n- The map\n';
    assert.equal(sameVersionAgain(log, '0.8.0', { current: '0.8.0' }), true);
    assert.equal(sameVersionAgain(log, '0.9.0', { current: '0.8.0', step: 'minor' }), false);
    assert.equal(sameVersionAgain(log.replace('## Unreleased\n', '## Unreleased\n\n- Something new\n'), '0.8.0', { current: '0.8.0' }), false);
    assert.equal(sameVersionAgain('# Changelog\n\n## 0.80.0 (2026-12-29)\n', '0.8.0', { current: '0.8.0' }), false);
});
