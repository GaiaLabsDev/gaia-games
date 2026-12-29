// What GitHub can say about the metrics without a ROM.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import * as analysis from '@gaialabs/analysis';
import { checkMetrics, documentedDrop, explained, gamesIn, jsonFor, metricsLine, percent, readHistory, readReport, setbacks, setbackWarning, writeReport } from '../scripts/metrics.mjs';
import { folderId } from '../scripts/results.mjs';

const ROM = 'a'.repeat(40), GUARDS = { format: 1, guards: { main: 'fail', dev: 'warn' }, stale: { main: 'fail', dev: 'warn' }, failFrom: '2027-01-03' };
const make = (mapped, verified, more = {}) => ({
    format: 1, game: 'one', region: 'us', date: '2026-12-26', folder: null, core: { version: null, build: null }, rom: { sha1: ROM, size: 1000 }, stage: 'started', test: 'pass',
    mapped: { bytes: mapped, of: 1000, binary: 1000 - mapped }, verified: { bytes: verified, byTrace: 0, byReference: verified, byCheck: 0, byReview: 0, disputed: 0 },
    documented: { named: { labels: 10, of: 40 }, described: { blocks: 0, ofBlocks: 1, routines: 0, ofRoutines: 1 }, reviewed: { bytes: 0, people: 0, agents: 0 } },
    agreement: null, groups: { system: { mapped, verified } }, lists: { disputed: [], unfit: [], conflicts: [], unreferencedData: [], mixedFillers: [] }, unreferenced: { places: 0, bytes: 0 }, traces: [], cells: [], ...more,
});

function repository(t) {
    const root = mkdtempSync(join(tmpdir(), 'gaia-metrics-test-'));
    t.after(() => rmSync(root, { recursive: true, force: true }));
    const write = (path, data) => { mkdirSync(dirname(join(root, path)), { recursive: true }); writeFileSync(join(root, path), typeof data === 'string' ? data : JSON.stringify(data)); };
    execFileSync('git', ['init', '-q'], { cwd: root });
    write('games/one/game.json', { id: 'one', regions: { us: { sha1: ROM, rom: { size: 1000 } } } });
    write('metrics/settings.json', GUARDS);
    const put = (...args) => writeReport(root, { ...make(...args), folder: folderId(root, 'one') });
    const check = (options = {}) => checkMetrics(root, { mappedOf: () => ({ bytes: 500, binary: 500, of: 1000 }), today: '2027-02-01', ...options });
    return { root, write, put, check };
}

test('--json=<file> of npm run metrics: the file itself for one region, the region before .json for several', () => {
    assert.equal(jsonFor('local/blazer/reports/x.json', 'us', false), 'local/blazer/reports/x.json');
    assert.deepEqual(['us', 'jp'].map(r => jsonFor('local/blazer/reports/x.json', r, true)), ['local/blazer/reports/x.us.json', 'local/blazer/reports/x.jp.json']);
    assert.equal(jsonFor('C:/out/x.JSON', 'jp', true), 'C:/out/x.jp.JSON');
    assert.equal(jsonFor('out/x', 'jp', true), 'out/x.jp.json', 'a name without .json gets it');
});

test('percentages and the line of the gate', () => {
    assert.deepEqual([percent(0, 5), percent(1, 9999), percent(9999, 10000), percent(5, 5), percent(0, 0)], ['0.0 %', '<0.1 %', '99.9 %', '100.0 %', '-']);
    assert.equal(metricsLine(make(500, 250)), 'Mapped 50.0 %, accuracy 50.0 %, named 25.0 %');
    assert.equal(metricsLine(make(600, 240, { verified: { bytes: 240, disputed: 3 } }), make(500, 250)), 'Mapped 60.0 % (+10.0), accuracy 40.0 % (-10.0), named 25.0 %, 3 bytes disputed (+3)');
    assert.equal(metricsLine(make(64, 64, { stage: 'setup' })), 'Set up, mapping not started');
});

/** A report of format 2: Documented counts `bytes` of `of` */
const make2 = (mapped, verified, documented, more = {}) => { const r = make(mapped, verified, more); return { ...r, format: 2, documented: { ...r.documented, bytes: documented, of: mapped - 64, units: 1, ofUnits: 4 }, lists: { ...r.lists, undocumented: [], thinNotes: [] } }; };

test('Documented: in the line from format 2 on, in the history, and a drop only warns', t => {
    assert.equal(metricsLine(make2(564, 250, 125)), 'Mapped 56.4 %, accuracy 44.3 %, named 25.0 %, documented 25.0 %');
    assert.equal(metricsLine(make2(564, 250, 250), make(564, 250)), 'Mapped 56.4 %, accuracy 44.3 %, named 25.0 %, documented 50.0 %', 'no change against a report of format 1');
    assert.equal(metricsLine(make2(564, 250, 250), make2(564, 250, 125)), 'Mapped 56.4 %, accuracy 44.3 %, named 25.0 %, documented 50.0 % (+25.0)');
    const byPart = make2(564, 250, 250);
    byPart.documented.parts = { code: { bytes: 100, of: 200 }, data: { bytes: 150, of: 300 }, files: { bytes: 0, of: 0 } };
    assert.equal(metricsLine(byPart, make2(564, 250, 125)), 'Mapped 56.4 %, accuracy 44.3 %, named 25.0 %, documented 50.0 % (+25.0) (code 50.0 %, data 50.0 %, files -)', 'D1: the parts after Documented');
    assert.equal(documentedDrop(make(564, 250), make2(564, 250, 100)), null);
    assert.match(documentedDrop(make2(564, 250, 250), make2(564, 250, 100)), /from 50\.0 % to 20\.0 %/);
    const { root, put, check } = repository(t), show = path => path === 'metrics/one/us.json' ? JSON.stringify(make2(500, 250, 300)) : null;
    put(500, 250);
    assert.deepEqual(check({ branch: 'main' }).errors, [], 'a report of format 1 still passes');
    const r2 = make2(500, 250, 100);
    writeReport(root, { ...r2, folder: folderId(root, 'one') });
    assert.deepEqual(readHistory(root, 'one', 'us').map(e => [e.documented, e.documentedOf]), [[undefined, undefined], [100, 436]]);
    const result = check({ show, branch: 'main' });
    assert.deepEqual(result.errors, [], 'a drop of Documented fails nowhere');
    assert.match(result.warnings.join(), /Documented went down from 68\.8 % to 22\.9 %/);
});

test('the gate warns about what main would refuse, until the changelog says why', () => {
    const older = '## Unreleased\n', why = `${older}- Metrics us: a table was no table\n`;
    assert.equal(setbackWarning(null, make(500, 250), '', null), null);
    assert.equal(setbackWarning(make(500, 250), make(510, 260), older, older), null);
    assert.match(setbackWarning(make(500, 250), make(500, 240), older, older), /^10 fewer bytes are verified.*"- Metrics us: <why>"$/);
    assert.equal(setbackWarning(make(500, 250), make(500, 240), why, older), null);
    assert.match(setbackWarning(make(500, 250), make(500, 240), why, why), /fewer/, 'a line of an earlier step does not explain this one');
});

test('the history gets an entry when a number changed, and only then', t => {
    const { root, put } = repository(t);
    put(500, 250); put(500, 250, { date: '2026-12-27' }); put(510, 250, { date: '2026-12-28' });
    assert.deepEqual(readHistory(root, 'one', 'us').map(e => [e.date, e.mapped]), [['2026-12-26', 500], ['2026-12-28', 510]]);
    assert.equal(readReport(root, 'one', 'us').mapped.bytes, 510);
});

test('Mapped is recomputed: a report written by hand fails, an old one is stale', t => {
    const { root, write, put, check } = repository(t);
    assert.match(check().warnings.join(), /never measured; 50\.0 % is mapped, from the map alone/);
    put(500, 250);
    assert.deepEqual([check({ branch: 'main' }).errors, check().warnings], [[], []]);
    put(600, 250);
    assert.match(check().errors.join(), /Nobody writes a report by hand/);
    put(500, 250);
    write('metrics/one/us.json', readFileSync(join(root, 'metrics/one/us.json'), 'utf-8').replace('"byReference":250', '"byReference":251').replace('"bytes":250', '"bytes":251'));
    assert.match(check().errors.join(), /history has other numbers/);
    put(500, 250);
    write('metrics/one/traces/us-title.json', { region: 'us' });
    assert.match(check().warnings.join(), /other traces/);
    rmSync(join(root, 'metrics/one/traces'), { recursive: true });
    write('games/one/new.json', '1');
    assert.deepEqual([check().errors.length, check().warnings.length, check({ branch: 'main' }).errors.length], [0, 1, 1]);
    write('games/one/game.json', { id: 'one', regions: { us: { sha1: 'b'.repeat(40) } } });
    assert.match(check().errors.join(), /another ROM/);
});

test('what went down fails on main and warns on dev, unless the changelog says why', t => {
    const { write, put, check } = repository(t), old = { 'metrics/one/us.json': JSON.stringify(make(500, 300)), 'games/one/CHANGELOG.md': '# Changelog\n\n- Metrics us: an older reason, given before\n' };
    const show = path => old[path] ?? null;
    put(500, 250);
    assert.match(check({ show, branch: 'main' }).errors.join(), /50 fewer bytes are verified: system -50/);
    assert.deepEqual([check({ show }).errors.length, check({ show }).warnings.length], [0, 1]);
    assert.equal(check({ show, branch: 'main', today: '2027-01-02' }).errors.length, 0, 'before the date it only warns');
    write('games/one/CHANGELOG.md', old['games/one/CHANGELOG.md']);
    put(500, 250);
    assert.equal(check({ show, branch: 'main' }).errors.length, 1, 'an older reason does not count');
    write('games/one/CHANGELOG.md', `${old['games/one/CHANGELOG.md']}- Metrics us: the font was typed as code\n`);
    put(500, 250);
    assert.deepEqual(check({ show, branch: 'main' }).errors, []);
});

test('a region that no longer passes is an error on every branch, whatever the changelog says', t => {
    const { write, put, check } = repository(t), show = path => path === 'metrics/one/us.json' ? JSON.stringify(make(500, 250)) : null;
    write('games/one/CHANGELOG.md', '- Metrics us: it does not pass at the moment\n');
    put(500, 250, { test: 'fail' });
    assert.match(check({ show, today: '2026-12-27' }).errors.join(), /does not pass the byte-exact test any more/);
});

test('setbacks name the groups and parts', () => {
    const now = make(480, 300, { verified: { bytes: 300, disputed: 7 }, lists: { ...make(0, 0).lists, disputed: [{ name: 'font' }] } });
    assert.deepEqual(setbacks(make(500, 300), now), ['7 more bytes are disputed: font', '20 more bytes are Binary: system -20']);
    assert.deepEqual(setbacks(make(500, 300), make(520, 310)), []);
    assert.equal(explained('- Metrics us: x', '', 'us'), false, 'a reason has more than one letter');
});

const ROOT = resolve(import.meta.dirname, '..');
for (const id of gamesIn(ROOT)) for (const [folder, region] of (f => Object.keys(JSON.parse(readFileSync(join(ROOT, 'games', id, 'game.json'), 'utf-8')).regions).map(r => [f, r]))(folderId(ROOT, id))) {
    const report = readReport(ROOT, id, region);
    // The same as `npm run metrics:check`, for a report that is not stale
    if (report && report.folder === folder) test(`${id} ${region}: Mapped of the report is that of the map`, () => {
        const mapped = analysis.mappedOf(join(ROOT, 'games', id), region, report);
        assert.deepEqual([mapped.bytes, mapped.binary], [report.mapped.bytes, report.mapped.binary]);
    });
}
