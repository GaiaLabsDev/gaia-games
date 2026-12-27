// The metrics guard: a report that the installed (or linked) gaia-analysis writes must pass schema/v1, as the pre-commit
// hook checks it. Without it, a tools merge that adds a field to the report fails every game's `npm run commit` after its
// gate passed (rs1-F4, 2026-12-27). Both tests write to temporary folders only.
//
// 1. A made-up game: needs no ROM, runs everywhere, also on GitHub with the tools of package.json.
// 2. blazer us, a finished region of a real ROM: its lists are full, so a new field inside an entry shows up too.
//    Skipped where BLAZER_US_ROM is not set (.env.local).
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { schemaChecker } from '../scripts/check.mjs';
import { historyPath, measure, reportPath, testAndMeasure, writeReport } from '../scripts/metrics.mjs';

const root = resolve(import.meta.dirname, '..');
const cli = join(root, 'node_modules/@gaialabs/analysis/dist/cli.mjs');
const tools = () => { try { return JSON.parse(readFileSync(join(root, 'node_modules/@gaialabs/analysis/package.json'), 'utf-8')).version; } catch { return null; } };

/** Runs `fn` with these environment variables, and puts the old values back */
async function withEnv(vars, fn) {
    const old = Object.fromEntries(Object.keys(vars).map(k => [k, process.env[k]]));
    Object.assign(process.env, vars);
    try { return await fn(); } finally { for (const [k, v] of Object.entries(old)) if (v === undefined) delete process.env[k]; else process.env[k] = v; }
}

/**
 * What the pre-commit hook would say about the files `npm run commit` writes for this report: the report and its
 * history, written by the same writeReport into a temporary copy of metrics/<game>/. [] when they pass.
 */
function hookProblems(report, temp) {
    const { game, region } = report, history = historyPath(game, region);
    mkdirSync(join(temp, 'metrics', game), { recursive: true });
    if (existsSync(join(root, history))) copyFileSync(join(root, history), join(temp, history));
    writeReport(temp, report);
    const check = schemaChecker(root);
    return [reportPath(game, region), history].flatMap(path => check(path, JSON.parse(readFileSync(join(temp, path), 'utf-8'))));
}

const explain = (problems, what) => `${what}: the report that gaia-analysis ${tools()} writes does not pass schema/v1, so the pre-commit hook would refuse every \`npm run commit\`:\n  ${problems.join('\n  ')}\nAllow the field in schema/v1/metrics*.schema.json in the same merge as the tools that write it.`;

test('metrics guard, made-up game: the report of the installed gaia-analysis passes schema/v1', { skip: !existsSync(cli) && 'gaia-analysis is not installed (npm install)' }, async t => {
    const temp = mkdtempSync(join(tmpdir(), 'gaia-metrics-guard-'));
    t.after(() => rmSync(temp, { recursive: true, force: true }));
    const write = (path, value) => { mkdirSync(dirname(join(temp, path)), { recursive: true }); writeFileSync(join(temp, path), typeof value === 'string' || Buffer.isBuffer(value) ? value : JSON.stringify(value, null, 2)); };
    // 32 KB, LoROM: a routine that calls another and loops, data that nothing refers to, a name inside a part
    const rom = Buffer.alloc(0x8000, 0xEA);
    rom.fill(0, 0x7FC0);
    rom.set([0x20, 0x10, 0x80, 0x4C, 0x03, 0x80], 0);
    rom[0x10] = 0x60;
    rom.writeUInt16LE(0x8000, 0x7FFC);
    const sha1 = createHash('sha1').update(rom).digest('hex');
    write('games/toy/game.json', { format: 1, id: 'toy', title: 'Toy', version: '0.1.0', credits: [], regions: { us: { sha1 } } });
    write('games/toy/regions/us/config.json', { memoryMode: 'Lo', cpuMode: 'Slow', chipset: 0, ramSize: 0, countryCode: 1, developerId: 1, gameTitle: 'TOY', gameVersion: 0, compression: null, emulationReset: 0x8000 });
    write('games/toy/regions/us/fileTypes.json', { Assembly: { extension: 'asm', type: 'Assembly', isBlock: true } });
    write('games/toy/regions/us/blocks.json', { system: { main: { parts: { Main: { start: 0, end: 0x20, type: 'Code' }, lost: { start: 0x20, end: 0x28, type: 'Byte' }, rest: { start: 0x28, end: 0x7FC0, type: 'Byte' } } } } });
    write('local/toy.sfc', rom);
    execFileSync('git', ['init', '-q'], { cwd: temp });   // the report names the Git ID of the game folder
    await withEnv({ TOY_US_ROM: join(temp, 'local/toy.sfc'), GAIA_LOCAL: join(temp, 'local') }, async () => {
        const core = await import('@gaialabs/core'), { module } = await core.loadGameFolder(join(temp, 'games/toy'), 'us', { allowCode: true });
        const db = core.DbRootUtils.fromGameModule(module), { extractedDir } = core.gameWorkspace(join(temp, 'games/toy'), 'us');
        db.config.emitLineTracking = true;
        const log = console.log;
        console.log = () => {};   // the steps of the extraction
        try { await core.extractWithSweep(extractedDir, 'tagged', () => core.DbRootUtils.extractAllContent(db, join(temp, 'local/toy.sfc'), extractedDir)); } finally { console.log = log; }
        const { report, out } = measure(temp, 'toy', 'us', { test: 'pass', tools: root });
        assert.ok(report, `gaia-analysis metrics did not write a report:\n${out}`);
        assert.ok(Object.values(report.lists).some(list => list.length), 'the made-up game should fill at least one list');
        const problems = hookProblems(report, join(temp, 'out'));
        assert.deepEqual(problems, [], explain(problems, 'made-up game'));
    });
});

const env = join(root, '.env.local');
if (existsSync(env)) process.loadEnvFile(env);
const rom = process.env.BLAZER_US_ROM;

test('metrics guard, blazer us: what `npm run commit` would write passes schema/v1', { skip: !rom ? 'BLAZER_US_ROM is not set in .env.local: this guard needs the ROM' : !existsSync(cli) && 'gaia-analysis is not installed (npm install)' }, async t => {
    const temp = mkdtempSync(join(tmpdir(), 'gaia-metrics-guard-'));
    t.after(() => rmSync(temp, { recursive: true, force: true }));
    // the extract of the byte-exact test goes to the temporary folder, never to local/blazer/ of the mapping agent
    await withEnv({ GAIA_LOCAL: join(temp, 'local') }, () => {
        const json = join(temp, 'asked', 'x.json'), [report] = testAndMeasure(root, 'blazer', 'us', { quiet: true, json });
        assert.deepEqual(JSON.parse(readFileSync(json, 'utf-8')), report, 'npm run metrics -- --json=<file> writes the report there');
        assert.equal(report.test, 'pass', 'blazer us passes its byte-exact test on dev: a failure here is a change of the tools to look at');
        const problems = hookProblems(report, join(temp, 'out'));
        assert.deepEqual(problems, [], explain(problems, 'blazer us'));
    });
});
