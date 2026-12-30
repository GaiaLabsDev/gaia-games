// A snapshot measures a commit, whatever lies in the folder, brings the reports into dev, and leaves the work of others.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { folderId } from '../scripts/results.mjs';
import { copyPlans, outdated, snapshot } from '../scripts/snapshot.mjs';

function repository(t) {
    const root = mkdtempSync(join(tmpdir(), 'gaia-snap-test-')), logged = [];
    t.after(() => rmSync(root, { recursive: true, force: true }));
    const git = (...args) => execFileSync('git', args, { cwd: root, stdio: 'pipe', encoding: 'utf-8' }).trim();
    const put = (at, path, data) => { mkdirSync(dirname(join(at, path)), { recursive: true }); writeFileSync(join(at, path), typeof data === 'string' ? data : JSON.stringify(data, null, 2)); };
    const write = (path, data) => put(root, path, data), save = text => { git('add', '--all'); git('commit', '-qm', text); };
    const report = (at, id, note) => { put(at, `metrics/${id}/us.json`, { date: '2026-12-26', folder: folderId(at, id), traces: [], note }); put(at, `metrics/${id}/us.history.json`, { note }); };
    git('init', '-q', '-b', 'dev'); git('config', 'user.name', 'Test'); git('config', 'user.email', 'test@example.invalid'); git('config', 'core.autocrlf', 'false');
    for (const id of ['one', 'two']) { write(`games/${id}/game.json`, { regions: { us: {} } }); write(`games/${id}/a.json`, '1'); report(root, id, 'start'); }
    save('start'); git('branch', 'main');
    const steps = { install() {}, test: () => ({ ok: true, out: '' }), check: () => ({ ok: true, out: 'fine' }), measure: (dir, env, id) => { report(dir, id, `measured ${readFileSync(join(dir, `games/${id}/a.json`), 'utf-8')}`); return { ok: true, out: '' }; } };
    const run = (options = {}) => snapshot(root, { base: 'main', env: { ONE_US_ROM: 'x', TWO_US_ROM: 'x' }, log: text => logged.push(text), ...options, steps: { ...steps, ...options.steps } });
    const at = (ref, path) => git('show', `${ref}:${path}`), left = () => [git('worktree', 'list').split('\n').length, git('branch', '--list', 'snapshot/*')];
    return { git, write, save, report, run, at, left, root, logged };
}

test('a snapshot measures what is committed, and only what is outdated; without a merge the folder stays as it is', async t => {
    const { git, write, save, run, at, root, left } = repository(t);
    write('games/one/a.json', '2'); save('one: work');
    write('games/one/a.json', '3'); write('games/two/a.json', '3'); git('add', 'games/two');   // two agents at work
    const before = [git('status', '--porcelain'), git('rev-parse', 'dev')];
    let local;
    const { branch, measured } = await run({ merge: false, texts: ['Co-Authored-By: X <x@example.invalid>'], steps: { install: dir => { local = dir; } } });
    assert.deepEqual(measured, ['one']);
    assert.equal(JSON.parse(at(branch, 'metrics/one/us.json')).note, 'measured 2');
    assert.equal(at(branch, 'games/one/a.json'), '2');
    assert.match(git('log', '-1', '--format=%B', branch), /^Metrics of one, measured at \w{7}\n\nCo-Authored-By: X/);
    assert.deepEqual([git('status', '--porcelain'), git('rev-parse', 'dev')], before);
    assert.deepEqual([outdated(root, branch), existsSync(local), left()[0]], [[], false, 1]);
    await assert.rejects(run(), /there is a branch snapshot/);
});

test('the reports come back into dev, and what two agents are changing stays', async t => {
    const { git, write, save, run, at, root, left } = repository(t);
    write('games/one/a.json', '2'); save('one: work');
    write('games/one/a.json', '3'); write('games/two/a.json', '3'); git('add', 'games/two');
    const before = git('status', '--porcelain');
    const { branch, merged } = await run();
    assert.equal(merged, true);
    assert.equal(git('rev-parse', 'dev'), git('rev-parse', branch), 'nobody committed: no merge commit');
    assert.equal(JSON.parse(readFileSync(join(root, 'metrics/one/us.json'), 'utf-8')).note, 'measured 2');
    assert.deepEqual([git('status', '--porcelain'), at('dev', 'games/one/a.json'), left()[0]], [before, '2', 1]);
});

test('an agent who commits while the snapshot runs keeps the newer report', async t => {
    const { git, write, save, report, run, at, root } = repository(t);
    write('games/one/a.json', '2'); write('games/two/a.json', '2'); save('work on both');
    const { branch, merged } = await run({ steps: { check() { write('games/one/a.json', '3'); report(root, 'one', 'agent'); save('one: more work'); return { ok: true, out: '' }; } } });
    assert.equal(merged, true);
    assert.deepEqual(['one/us', 'one/us.history', 'two/us'].map(f => JSON.parse(at('dev', `metrics/${f}.json`)).note), ['agent', 'agent', 'measured 2']);
    assert.deepEqual([at('dev', 'games/one/a.json'), at(branch, 'games/one/a.json'), git('status', '--porcelain')], ['3', '2', '']);
    assert.deepEqual(outdated(root, 'dev'), []);
});

test('a report that somebody is writing is not overwritten: dev stays, and the branch too', async t => {
    const { git, write, save, run, at, root, left, logged } = repository(t);
    write('games/one/a.json', '2'); save('one: work'); write('metrics/one/us.json', 'being written');
    const before = git('rev-parse', 'dev'), { branch, merged } = await run({ retry: { tries: 2, pause: 1 } });
    assert.deepEqual([merged, git('rev-parse', 'dev'), readFileSync(join(root, 'metrics/one/us.json'), 'utf-8')], [false, before, 'being written']);
    assert.equal(JSON.parse(at(branch, 'metrics/one/us.json')).note, 'measured 2');
    assert.match(logged.join('\n'), /dev stays as it was.*metrics\/one\/us\.json/s);
    assert.equal(left()[0], 1);
});

test('dev moves also when no folder has it checked out', async t => {
    const { git, write, save, run } = repository(t);
    write('games/one/a.json', '2'); save('one: work'); git('switch', '-q', 'main');
    const { branch } = await run();
    assert.equal(git('rev-parse', 'dev'), git('rev-parse', branch));
});

test('a dry run says what is outdated and makes nothing', async t => {
    const { write, save, run, left, logged } = repository(t);
    write('games/two/a.json', '2'); write('metrics/one/traces/us-title.json', { region: 'us' }); save('work');
    assert.equal(await run({ dryRun: true }), null);
    assert.match(logged.join('\n'), /one us +its traces changed\n +two us +its map changed after 2026-12-26/);
    assert.deepEqual(left(), [1, '']);
});

test('packages that are linked into the worktree survive its removal', async t => {
    const { write, save, run, root, left } = repository(t), kit = join(root, 'local/kit');
    write('.gitignore', '/local/\nnode_modules/\n'); write('games/one/a.json', '2'); save('one: work');
    write('local/kit/dist/index.mjs', 'x');
    await run({ steps: { install(dir) { mkdirSync(join(dir, 'node_modules/@gaialabs'), { recursive: true }); symlinkSync(kit, join(dir, 'node_modules/@gaialabs/core'), 'junction'); } } });
    assert.equal(left()[0], 1);
    assert.equal(readFileSync(join(kit, 'dist/index.mjs'), 'utf-8'), 'x');
});

test('a report of another gaia-core is outdated, also when the map is the same', t => {
    const { root } = repository(t);
    assert.deepEqual(outdated(root, 'dev'), []);
    assert.deepEqual(outdated(root, 'dev', { core: 'published' }).map(r => `${r.id}: ${r.why}`), ['one: was measured with another build of gaia-core', 'two: was measured with another build of gaia-core']);
});

test('what main measured meanwhile never mixes with a report of dev, and main can take the branch', async t => {
    const { git, write, save, report, run, at, root } = repository(t);
    // The snapshot before this one, on main only
    git('switch', '-q', 'main'); report(root, 'one', 'main'); report(root, 'two', 'main'); write('fix.txt', 'x'); save('snapshot before');
    git('switch', '-q', 'dev'); write('games/one/a.json', '2'); report(root, 'one', 'dev'); save('one: work');
    const { branch, measured } = await run();
    assert.deepEqual(measured, []);
    assert.deepEqual(['one/us', 'one/us.history', 'two/us', 'two/us.history'].map(f => JSON.parse(at(branch, `metrics/${f}.json`)).note), ['dev', 'dev', 'main', 'main']);
    assert.equal(at(branch, 'fix.txt'), 'x');
    git('switch', '-q', 'main'); git('merge', '-q', '--ff-only', branch);
});

test('when something fails, no branch and no worktree stay', async t => {
    const { git, write, save, run, left } = repository(t);
    write('games/one/a.json', '2'); save('one: work');
    await assert.rejects(run({ steps: { test: () => ({ ok: false, out: '# SyntaxError: no export named x\nok 1 - a\nnot ok 2 - b' }), measure: () => assert.fail('too early') } }), /tests of the scripts fail with the published packages.*\n +# SyntaxError: no export named x\n +not ok 2 - b\n/);
    await assert.rejects(run({ steps: { measure: () => ({ ok: false, out: 'bytes differ' }) } }), /could not measure with .*\n +one: bytes differ/);
    await assert.rejects(run({ steps: { check: () => ({ ok: false, out: '' }) } }), /main would refuse this/);
    await assert.rejects(run({ steps: { measure: (dir) => { writeFileSync(join(dir, 'games/one/a.json'), '9'); return { ok: true }; } } }), /more than the reports: games\/one\/a\.json/);
    await assert.rejects(run({ env: {} }), /ROM is not set in \.env\.local: one us/);
    git('switch', '-q', 'main'); write('games/one/a.json', '7'); save('only on main'); git('switch', '-q', 'dev');
    await assert.rejects(run(), /they conflict: games\/one\/a\.json/);
    assert.deepEqual(left(), [1, '']);
});

test('the snapshot takes the plans of each game as committed in its history, and nothing else', t => {
    const dir = mkdtempSync(join(tmpdir(), 'gaia-snap-plans-'));
    t.after(() => rmSync(dir, { recursive: true, force: true }));
    const from = join(dir, 'local/one'), to = join(dir, 'temp');
    const git = (...args) => execFileSync('git', args, { cwd: from, stdio: 'pipe', encoding: 'utf-8' });
    const put = (path, text) => { mkdirSync(dirname(join(from, path)), { recursive: true }); writeFileSync(join(from, path), text); };
    mkdirSync(from, { recursive: true });
    git('init', '-q'); git('config', 'user.name', 'Test'); git('config', 'user.email', 'test@example.invalid'); git('config', 'core.autocrlf', 'false');
    put('plans/mapping-plan.md', 'code_1234 differs: a longer wait'); put('plans/jp/twins.md', 'code_5678'); put('plans/audit/x.md', 'audit');
    put('plans/archive/old.md', 'old'); put('plans/data.json', '{}'); put('extracted/x.asm', 'rom');
    git('add', '--all'); git('commit', '-qm', 'plans');
    put('plans/mapping-plan.md', 'not committed'); put('plans/new.md', 'not committed either');
    mkdirSync(to);
    assert.deepEqual(copyPlans(dir, to, ['one', 'two'], {}), ['one']);
    assert.equal(readFileSync(join(to, 'one/plans/mapping-plan.md'), 'utf-8'), 'code_1234 differs: a longer wait');
    assert.equal(readFileSync(join(to, 'one/plans/jp/twins.md'), 'utf-8'), 'code_5678');
    for (const path of ['one/plans/audit', 'one/plans/archive', 'one/plans/data.json', 'one/plans/new.md', 'one/extracted', 'two']) assert.equal(existsSync(join(to, path)), false, path);
});
