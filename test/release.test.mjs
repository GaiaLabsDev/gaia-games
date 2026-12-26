// What GitHub decides from the test report, without a ROM and without npm.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { changelogWith, folderId, nextVersion, refusal, release, releasedAliases, releaseStates, reportProblems, tag } from '../scripts/release.mjs';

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
    const report = change => write('releases/demo.json', { format: 1, game: 'demo', version: '1.1.0', folder: folderId(root, 'demo'), core: { version: '1.0.16', build: 'x' }, regions: { us: { rom: ROM, result: 'pass' }, jp: { rom: ROM, result: 'fail' } }, ...change });
    const state = async (versions = ['1.0.0'], options = {}) => (await releaseStates(root, { versionsOf: () => versions, ...options }))[0];
    return { root, write, git, manifest, report, state };
}

test('a report counts only for the folder, version and ROMs it was made with', async t => {
    const { root, write, git, manifest, report, state } = repository(t);
    assert.equal((await state()).state, 'waiting');
    report();
    assert.deepEqual([(await state()).state, (await state()).notes], ['ready', ['jp does not pass the byte-exact test yet']]);
    assert.equal((await state(['1.0.0', '1.1.0'])).state, 'published');
    assert.match((await state([])).notes.join(), /first version by hand/);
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
    const run = (step, us, jp, dryRun = false) => release(root, 'demo', step, dryRun, { ...tools, measureRegion, test: () => [{ region: 'us', state: us }, { region: 'jp', state: jp }] });

    const clean = () => { assert.equal(git('status', '--porcelain'), ''); assert.equal(git('diff', '--cached', '--name-only'), ''); };
    await run('minor', 'PASS', 'MAY FAIL', true);
    clean(); assert.equal(existsSync(join(root, 'releases/demo.json')), false);
    await run('minor', 'PASS', 'MAY FAIL');
    clean();
    assert.deepEqual(json('releases/demo.json').regions, { us: { rom: ROM, result: 'pass', passedSince: '1.2.0' }, jp: { rom: ROM, result: 'fail' } });
    assert.match(readFileSync(join(root, 'games/demo/CHANGELOG.md'), 'utf-8'), /does not pass yet: jp/);
    assert.equal(json('metrics/demo/us.json').folder, folderId(root, 'demo'), 'the metrics name the released folder');
    assert.deepEqual(await reportProblems(root, 'demo'), []);

    await assert.rejects(run('minor', 'PASS', 'FAIL'), /jp does not pass, and did at an earlier commit/);
    clean();
    await run('minor', 'PASS', 'PASS');
    assert.equal(json('releases/demo.json').regions.us.passedSince, '1.2.0');
    assert.equal(json('releases/demo.json').regions.jp.passedSince, '1.3.0');
    await assert.rejects(run('minor', 'PASS', 'FAIL'), /jp does not pass, and did in 1\.3\.0/);
    clean();
    await assert.rejects(run('minor', 'PASS', 'NOT TESTED'), /jp was not tested/);
    clean(); assert.equal(json('games/demo/game.json').version, '1.3.0');
});

test('a refusal of npm says why', () => {
    const text = refusal('npm notice x\nnpm error code ENEEDAUTH\nnpm error need auth This command requires you to be logged in\nnpm error A complete log of this run can be found in: /x\n', '@x/demo');
    assert.match(text, /^npm refused it: code ENEEDAUTH need auth This command.* npm trust github @x\/demo --file publish\.yml/);
    assert.equal(refusal('npm error code E409\n', '@x/demo'), 'npm refused it: code E409');
});

test('versions and changelog', () => {
    assert.deepEqual(['patch', 'minor', 'major', '2.5.0', undefined].map(s => nextVersion('1.2.3', s)), ['1.2.4', '1.3.0', '2.0.0', '2.5.0', '1.2.3']);
    assert.throws(() => nextVersion('1.2.3', 'big'), /not patch/);
    const first = changelogWith(undefined, '1.0.0', '2026-12-24', [], ['jp']);
    assert.match(first, /^# Changelog\n\n## 1\.0\.0 \(2026-12-24\)\n\nThe byte-exact test does not pass yet: jp\..*\n\n- First release/);
    const second = changelogWith(first, '1.1.0', '2027-01-02', ['Name the menu'], []);
    assert.match(second, /^# Changelog\n\n## 1\.1\.0 \(2027-01-02\)\n\n- Name the menu\n\n## 1\.0\.0/);
    assert.equal(changelogWith(second, '1.1.0', '2027-01-03', ['x'], []), second);
    assert.match(changelogWith('# Changelog\n\n## Unreleased\n\n- By hand\n', '1.2.0', '2027-02-01', ['x'], []), /## 1\.2\.0 \(2027-02-01\)\n\n- By hand\n$/);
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
    git('tag', 'core-v1.1.0', commits[1]);   // pushed by hand, still without a release
    const calls = [], said = [], done = ['core-v1.0.0'], npm = ['1.0.0', '1.1.0', '1.2.0'];
    const github = (_root, args) => {
        if (args[1] === 'list') return JSON.stringify(done.map(tagName => ({ tagName })));
        calls.push(args.slice(2)); done.push(args[2]);
    };
    let looked = 0;
    const versionsOf = () => { if (++looked === 3) npm.push('1.3.0'); return npm; };
    assert.equal(await tag(root, { wait: 5, pause: 1, versionsOf, github, log: text => said.push(text) }), true);
    assert.deepEqual(calls, [
        ['core-v1.1.0', '--verify-tag', '--latest=false', '--title', '@x/core 1.1.0', '--notes', '- Notes of 1.1.0'],
        ['core-v1.2.0', '--target', commits[2], '--latest=false', '--title', '@x/core 1.2.0', '--notes', '- Notes of 1.2.0'],
        ['core-v1.3.0', '--target', commits[3], '--title', '@x/core 1.3.0', '--notes', '- Notes of 1.3.0'],
    ]);
    assert.equal(looked, 3, 'it stops waiting once npm has the newest');
    assert.match(said[2], /^Waiting up to 5 minutes.*@x\/core 1\.3\.0/);

    // One that GitHub refuses does not keep the others from it
    done.length = 0; said.length = 0;
    const refusing = (at, args) => { if (args[2] === 'core-v1.0.0') throw Object.assign(new Error('failed'), { stderr: 'HTTP 403' }); return github(at, args); };
    assert.equal(await tag(root, { versionsOf: () => npm, github: refusing, log: text => said.push(text) }), false);
    assert.deepEqual(done, ['core-v1.1.0', 'core-v1.2.0', 'core-v1.3.0']);
    assert.ok(said[0].includes(`HTTP 403\n  To add the tag by hand: git push origin ${commits[0]}:refs/tags/core-v1.0.0`));
});
