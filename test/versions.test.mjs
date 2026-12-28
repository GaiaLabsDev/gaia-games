// The version of the next release of a game, from its milestones (scripts/versions.mjs)
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { changelogWith, chooseVersion, dueLines, folderId, release, versionFor, versionLines } from '../scripts/release.mjs';
import { gameVersion, headline, overruled, reachedSince, stepBetween } from '../scripts/versions.mjs';

const base = reached => ({ base: true, ladder: 'base', reached }), port = reached => ({ base: false, ladder: 'port', reached });
const v = (current, before, now, more = {}) => gameVersion({ current, before, now, ...more });

test('below 1.0.0 the minor is the milestone of the base region', () => {
    assert.deepEqual(v('0.3.2', { us: base('M3') }, { us: base('M4') }), { version: '0.4.0', step: 'minor', why: 'us reached M4 Code reached', reached: [{ region: 'us', id: 'M4', isNew: false }] });
    assert.deepEqual(v('0.1.0', { us: base('M5') }, { us: base('M5') }), { version: '0.5.0', step: 'minor', why: 'us is at M5 Typed', reached: [] }, 'behind its milestone: catches up');
    assert.equal(v('0.4.0', { us: base('M4') }, { us: base('M4') }, { notes: true }).version, '0.4.1', 'anything else with notes is a patch');
    assert.deepEqual(v('0.4.0', { us: base('M4') }, { us: base('M4') }), { version: '0.4.0', step: null, why: 'no change notes, no milestone reached', reached: [] });
    assert.equal(v('0.8.0', { us: base('M8') }, { us: base('M9') }).version, '1.0.0', 'M9 Finished is 1.0.0');
    assert.equal(v('0.8.0', { us: base('M8') }, { us: base('M9') }).step, 'major');
    // Renamed labels are minor below 1.0.0, not major
    assert.deepEqual(v('0.4.0', { us: base('M4') }, { us: base('M4') }, { renamed: 12 }), { version: '0.5.0', step: 'minor', why: '12 renamed labels (minor below 1.0.0)', reached: [] });
    // A port rung below 1.0.0 is no minor: only the base region sets it
    assert.equal(v('0.6.0', { eu: base('M6'), jp: port('M0') }, { eu: base('M6'), jp: port('P1') }).version, '0.6.1');
});

test('a version never goes down: ahead of its milestone it goes on with patches', () => {
    assert.equal(v('0.7.0', { eu: base('M6') }, { eu: base('M6') }, { notes: true }).version, '0.7.1');
    assert.equal(v('0.7.0', { eu: base('M6') }, { eu: base('M7') }).version, '0.7.1', 'reached M7, but 0.7.0 is out already');
    assert.equal(v('0.7.3', { eu: base('M7') }, { eu: base('M8') }).version, '0.8.0');
});

test('from 1.0.0 a milestone in any region is minor, renamed labels major, anything else patch', () => {
    const before = { us: base('M8'), jp: port('P1') };
    assert.deepEqual(v('1.1.0', before, { us: base('M8'), jp: port('P2') }), { version: '1.2.0', step: 'minor', why: 'reached P2 Differences in jp', reached: [{ region: 'jp', id: 'P2', isNew: false }] });
    assert.equal(v('1.1.0', before, { us: base('M9'), jp: port('P1') }).version, '1.2.0', 'M9 is no 2.0.0');
    assert.deepEqual(v('1.1.0', { us: base('M6') }, { us: base('M6'), jp: port('M0') }).why, 'reached M0 Set up in jp; new region jp');
    assert.equal(v('1.1.0', { us: base('M6') }, { us: base('M6'), jp: port(null) }).version, '1.2.0', 'a new region without a report yet');
    assert.deepEqual(v('1.1.0', before, before, { renamed: 3, notes: true }), { version: '2.0.0', step: 'major', why: '3 renamed labels', reached: [] });
    assert.equal(v('1.1.0', before, before, { notes: true }).version, '1.1.1');
    assert.equal(v('1.1.0', before, before).step, null);
    // A step down on the ladder is no milestone
    assert.equal(v('1.1.0', before, { us: base('M7'), jp: port('P1') }).step, null);
});

test('the first line of the changelog names the milestone, and an explicit step warns when it differs', () => {
    assert.equal(headline([{ region: 'us', id: 'M5' }]), 'Reached M5 Typed in us.');
    assert.equal(headline([{ region: 'us', id: 'M7' }, { region: 'jp', id: 'P2' }]), 'Reached M7 Named in us and P2 Differences in jp.');
    assert.equal(headline([]), '');
    assert.match(changelogWith('# Changelog\n', '0.5.0', '2027-01-02', ['Typed the menus'], ['jp'], 'Reached M5 Typed in us.'), /## 0\.5\.0 \(2027-01-02\)\n\nReached M5 Typed in us\.\n\nThe byte-exact test does not pass yet: jp\..*\n\n- Typed the menus\n$/);
    assert.deepEqual(reachedSince(null, { us: base('M3') }), [{ region: 'us', id: 'M3', isNew: true }]);
    assert.equal(stepBetween('0.4.0', '1.0.0'), 'major');
    const rule = v('1.1.0', { us: base('M6') }, { us: base('M7') });
    assert.equal(overruled('1.1.0', rule, '1.1.1'), 'the rule says 1.2.0 (minor: reached M7 Named in us), you asked for 1.1.1 (patch): going on with 1.1.1');
    assert.equal(overruled('1.1.0', rule, '1.2.0'), null);
});

test('a game gets its version from the reports of its last release and those of today', async t => {
    const root = mkdtempSync(join(tmpdir(), 'gaia-versions-test-'));
    t.after(() => rmSync(root, { recursive: true, force: true }));
    const write = (path, data) => { mkdirSync(dirname(join(root, path)), { recursive: true }); writeFileSync(join(root, path), typeof data === 'string' ? data : JSON.stringify(data, null, 2)); };
    const git = (...args) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@localhost', '-c', 'commit.gpgsign=false', ...args], { cwd: root, stdio: 'pipe', encoding: 'utf-8' }).trim();
    const commit = message => { git('add', '.'); git('commit', '-qm', message, '--allow-empty'); };
    const metrics = (region, ladder, reached) => write(`metrics/demo/${region}.json`, { format: 1, game: 'demo', region, date: '2026-12-26', stage: 'started', test: 'pass', rom: { sha1: 'a'.repeat(40) }, mapped: {}, verified: {}, documented: { named: {}, described: {}, reviewed: {} }, milestone: { ladder, reached } });
    git('init', '-q');
    const ROM = 'a'.repeat(40);
    write('games/demo/game.json', { id: 'demo', version: '1.1.0', regions: { us: { sha1: ROM }, jp: { sha1: ROM, extends: 'us' } } });
    write('games/demo/package.json', { name: '@x/demo', version: '1.1.0' });
    metrics('us', 'base', 'M8'); metrics('jp', 'port', 'P1');
    write('releases/demo.json', { version: '1.1.0', regions: { us: { rom: ROM, result: 'pass' }, jp: { rom: ROM, result: 'pass' } } });
    commit('Release demo 1.1.0');
    assert.deepEqual(versionLines(root, ['demo']), ['demo 1.1.0: no change notes, no milestone reached, no release']);
    metrics('jp', 'port', 'P2');
    commit('demo jp: the differences\n\nChange-demo: A page of the differences between the regions');
    assert.deepEqual(versionLines(root, ['demo']), ['demo 1.1.0 → 1.2.0: minor, reached P2 Differences in jp']);
    assert.match(dueLines(root, ['demo'], Date.now() + 15 * 86_400_000).join(), /^demo 1\.1\.0 → 1\.2\.0: release due \(a change note from \d{4}-\d\d-\d\d\); minor: reached P2 Differences in jp$/);
    const said = [];
    assert.equal(chooseVersion(root, 'demo', undefined, { warn: l => said.push(l) }).version, '1.2.0');
    assert.equal(chooseVersion(root, 'demo', 'patch', { warn: l => said.push(l) }).version, '1.1.1');
    assert.deepEqual(said, ['Version 1.2.0: minor, reached P2 Differences in jp', 'Warning: the rule says 1.2.0 (minor: reached P2 Differences in jp), you asked for 1.1.1 (patch): going on with 1.1.1']);
    write('games/demo/regions/us/aliases.json', { unreleased: { old_name: 'new_name', same: 'same' }, '1.1.0': { a: 'b' } });
    assert.deepEqual([versionFor(root, 'demo').version, versionFor(root, 'demo').why], ['2.0.0', '1 renamed labels']);
    rmSync(join(root, 'games/demo/regions'), { recursive: true });

    // A release without a step takes the rule, and its changelog says the milestone first
    const tools = { log: () => {}, versionsOf: () => [], coreHere: () => ({ version: '1.0.20', build: 'x' }), publishedBuild: () => 'x' };
    const measureRegion = (_root, game, region, { test: result }) => ({ report: { ...JSON.parse(readFileSync(join(root, `metrics/demo/${region}.json`), 'utf-8')), folder: folderId(root, 'demo'), test: result } });
    git('config', 'user.name', 't'); git('config', 'user.email', 't@localhost'); git('config', 'commit.gpgsign', 'false');
    await release(root, 'demo', undefined, false, { ...tools, measureRegion, test: () => [{ region: 'us', state: 'PASS' }, { region: 'jp', state: 'PASS' }] });
    assert.equal(JSON.parse(readFileSync(join(root, 'games/demo/game.json'), 'utf-8')).version, '1.2.0');
    assert.match(readFileSync(join(root, 'games/demo/CHANGELOG.md'), 'utf-8'), /## 1\.2\.0 \(\d{4}-\d\d-\d\d\)\n\nReached P2 Differences in jp\.\n\n- A page of the differences between the regions\n/);
    assert.deepEqual(versionLines(root, ['demo']), ['demo 1.2.0: no change notes, no milestone reached, no release']);
});
