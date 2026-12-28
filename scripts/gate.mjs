// The gate after a mapping step, in one command:
//
//   npm run gate <game> [<region>] [-- --no-compare]
//
// For each region (without one: every region whose ROM is set): the byte-exact test (it extracts first), the normal
// build, `merge --check` and `names --check`, then `compare` against the accepted extract when there is one. Once for
// the game: `npm run check <game>`. The compare shows first what changed since the last `npm run commit` (brainlord-F5).
// `audit --sanity` then counts where the map contradicts itself, which no other step sees
// (a ROM that is one Binary part passes them all): a count that grew since the last commit is a warning, and `npm run commit` refuses a wrong one. Prints one line per step, the output of a step when it fails, all its warnings when
// it passes (each only once), and the compare report. Exits with 1 when a step fails; warnings do not fail the gate.
// `metrics` then says how much is mapped, supported, named and documented, with the change since the last report, and names the largest
// data that nothing refers to. What main refuses without a reason in the changelog is a warning here.
// A region that never passed its test may fail it: the line says "fail ... (it never passed so far: allowed)".
// `npm run commit` runs it with --json=<file> and gets there which step passed in which region.
// The steps after the byte-exact test read the extract it made. When that extraction failed or did not run (a region that
// may fail its test hides why), they would read an older extract, with the file names and labels from before the change:
// then the gate extracts the region afresh first, and names the extract when that fails too (robotrek-F3).
// The compare takes over the extract and the builds of the test and the normal build when the map did not change between
// them (scripts/reuse.mjs): it only diffs them with the accepted extract.
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { execFileSync, spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { lastCommit } from './commit.mjs';
import { extractedDir, extractProblem, extractState, staleExtractNote } from './extracts.mjs';
import { localDir } from './local.mjs';
import { measure, metricsLine, readReport, setbackWarning } from './metrics.mjs';
import { mustPass } from './results.mjs';
import { sanityGrowth, sanityLine, sanityOf } from './sanity.mjs';
import { childEnv, span, timedRun } from './timings.mjs';
import { warningsOf } from './warnings.mjs';

const root = resolve(import.meta.dirname, '..');
if (existsSync(join(root, '.env.local'))) process.loadEnvFile(join(root, '.env.local'));
const args = process.argv.slice(2).filter(a => !a.startsWith('--'));
const [id, only] = args;
const noCompare = process.argv.includes('--no-compare');
const jsonFile = process.argv.find(a => a.startsWith('--json='))?.slice(7);
const results = {};   // region -> step -> passed
const sanity = {};    // region -> counts of audit --sanity
const metrics = {};   // region -> report of gaia-analysis metrics
const must = {};      // region -> it passed before, so it must pass
const extracts = {};  // region -> why its extract is not the one of this map, after one more try
let region = null;    // the region of the step that runs, for its timings

const analysis = join(root, 'node_modules/@gaialabs/analysis/dist/cli.mjs');
let warned = false;
let lastRun = null;   // { ok, out } of the last step, for the note on a stale extract
const shown = new Set();   // compare extracts and builds again, with the same warnings
function step(label, argv, { show = null, skip = null, mayFail = null } = {}) {
    const started = Date.now();
    const run = span(label, () => spawnSync(process.execPath, argv, { cwd: root, encoding: 'utf-8', maxBuffer: 1 << 28, env: childEnv() }), region ? { region } : undefined);
    const out = `${run.stdout ?? ''}${run.stderr ?? ''}`;
    const ok = run.status === 0;
    lastRun = { ok, out };
    const why = !ok && skip ? skip(out) : null;
    if (why) { console.log(`skip  ${label.padEnd(34)} ${why}`); return true; }
    // the test of a region that never passed exits 0 when it fails: show it as failed, with its reason, without failing the gate
    const failed = ok && mayFail ? mayFail(out) : null;
    if (failed) { console.log(`fail  ${label.padEnd(34)} ${((Date.now() - started) / 1000).toFixed(1).padStart(6)} s  (it never passed so far: allowed)\n      ${failed}`); return false; }
    console.log(`${ok ? 'ok  ' : 'FAIL'}  ${label.padEnd(34)} ${((Date.now() - started) / 1000).toFixed(1).padStart(6)} s`);
    if (!ok) console.log(out.split(/\r?\n/).filter(l => l.trim() && !/^Page [0-9A-F]+ matched|^\s+[0-9A-F]{6}: /.test(l)).slice(-25).map(l => `      ${l}`).join('\n'));
    else {
        const warnings = warningsOf(run.stdout ?? '', run.stderr ?? ''), fresh = warnings.filter(w => !shown.has(w));
        for (const w of fresh) shown.add(w);
        warned ||= warnings.length > 0;
        if (fresh.length) console.log(`      Warnings:\n${fresh.map(w => `      ${w}`).join('\n')}`);
        if (fresh.length < warnings.length) console.log(`      ${fresh.length ? 'Other warnings' : 'Warnings'}: the same as above`);
        const report = show?.(run.stdout ?? '');
        if (report) console.log(report);
    }
    return ok;
}

/** The checks read the extract of the byte-exact test: when it is not from this run, extract once more, and say so */
function freshExtract(region, since) {
    const dir = extractedDir(root, id, region), why = extractProblem(extractState(dir), since);
    if (!why) return;
    console.log(`      The extract of ${region} is ${why}. The checks below read it, so it is extracted afresh first`);
    const again = Date.now();
    step('extract afresh', ['scripts/game.mjs', 'extract', id, region]);
    const still = extractProblem(extractState(dir), again);
    if (still) console.log(`      ${extracts[region] = staleExtractNote({ id, region, dir, problem: still, afresh: lastRun })}`);
}

/** Counts what the other steps cannot see, on the extract of the byte-exact test. Never fails the gate */
function countSanity(region) {
    const dir = mkdtempSync(join(tmpdir(), 'gaia-sanity-')), json = join(dir, 'sanity.json');
    try {
        step('audit --sanity', [analysis, 'audit', '--sanity', `--json=${json}`, `--game=${id}`, `--region=${region}`], {
            skip: out => /Unknown option '--sanity'/.test(out) ? 'these tools do not have it yet' : /no \.asm files|is incomplete/.test(out) ? 'no complete extract' : null,
        });
        if (!existsSync(json)) return;
        const now = sanity[region] = sanityOf(JSON.parse(readFileSync(json, 'utf-8'))), grew = sanityGrowth(lastCommit(root, id)?.sanity?.[region], now);
        console.log(`      ${sanityLine(now)}`);
        if (Object.entries(now.counts).some(([check, n]) => n && now.levels[check] === 'wrong')) console.log(`      Reasons, places and what to do: npm run audit -- --sanity --game=${id} --region=${region}`);
        if (grew.length) { warned = true; console.log(`      Warnings:\n      ! your step added contradictions to the map: ${grew.join(', ')}. Settle them in this step: npm run commit refuses it, unless -- --accept-wrong="<why>" says why they stay`); }
    } finally { rmSync(dir, { recursive: true, force: true }); }
}

/** Measures the extract of the byte-exact test. False when the tool failed, not when a number went down */
function countMetrics(region, tested) {
    const started = Date.now(), { report, why, out } = span('metrics step', () => measure(root, id, region, { test: tested ? 'pass' : 'fail', sanity: sanity[region] ?? null }), { region });
    if (!report) {
        console.log(why ? `skip  ${'metrics'.padEnd(34)} ${why}` : `FAIL  metrics\n${out.trim().split(/\r?\n/).slice(-15).map(l => `      ${l}`).join('\n')}`);
        return why !== null;
    }
    const before = readReport(root, id, region), { unreferencedData: lost, disputed } = report.lists;
    metrics[region] = report;
    console.log(`ok    ${'metrics'.padEnd(34)} ${((Date.now() - started) / 1000).toFixed(1).padStart(6)} s\n      ${metricsLine(report, before)}`);
    const name = f => `${f.name} (${f.bytes} bytes)`;
    if (disputed.length) console.log(`      The bytes speak against the type: ${disputed.slice(0, 3).map(name).join(', ')}${disputed.length > 3 ? `, and ${disputed.length - 3} more` : ''}`);
    if (lost.length) console.log(`      Nothing refers to these yet, mostly because the map lacks a link to them: ${lost.slice(0, 3).map(name).join(', ')}${report.unreferenced.places > 3 ? `, and ${report.unreferenced.places - 3} more` : ''}`);
    if (disputed.length || lost.length) console.log(`      All of them, with reasons: npm run metrics ${id} ${region}`);
    const file = `games/${id}/CHANGELOG.md`, atHead = () => { try { return execFileSync('git', ['show', `HEAD:${file}`], { cwd: root, encoding: 'utf-8', stdio: ['ignore', 'pipe', 'ignore'] }); } catch { return null; } };
    const warnings = [...out.split(/\r?\n/).filter(l => l.startsWith('Warning: ')).map(l => l.slice(9)), setbackWarning(before, report, existsSync(join(root, file)) ? readFileSync(join(root, file), 'utf-8') : '', atHead())].filter(Boolean);
    if (warnings.length) { warned = true; console.log(`      Warnings:\n${warnings.map(w => `      ! ${w}`).join('\n')}`); }
    return true;
}

await timedRun(root, { command: 'gate', game: id && existsSync(join(root, 'games', id, 'game.json')) ? id : 'all', region: only ?? 'all' }, gate);

function gate() { try {
    const gameJson = join(root, 'games', id ?? '', 'game.json');
    if (!id || !existsSync(gameJson)) throw new Error('usage: npm run gate <game> [<region>] [-- --no-compare]');
    const manifest = JSON.parse(readFileSync(gameJson, 'utf-8'));
    const variable = region => `${id}_${region}_ROM`.replaceAll('-', '_').toUpperCase();
    const regions = only ? [only] : Object.keys(manifest.regions).filter(r => process.env[variable(r)]);
    if (only && !manifest.regions[only]) throw new Error(`${only} is not a region of ${id}`);
    if (!regions.length) throw new Error(`no ROM of ${id} is set in .env.local`);
    let ok = true;
    for (region of regions) {
        shown.clear();
        const required = must[region] = mustPass(root, id, region);
        console.log(`\n${id} ${region}${required ? '' : ' (never passed its test so far)'}`);
        const began = Date.now();
        const tested = step('byte-exact test', ['scripts/game.mjs', 'test', id, region, '--keep-result'], { mayFail: out => /^MAY FAIL\s+\S+\s+\S+\s+(.*)$/m.exec(out)?.[1] ?? null });
        const passed = results[region] = { test: tested };
        freshExtract(region, began);
        if (!tested && required) ok = false;
        ok = (passed.build = step('normal build', ['scripts/game.mjs', 'rebuild', id, region, '--keep-result'], { show: out => out.match(/^SHA-1: .*$/m)?.[0].replace(/^/, '      ') })) && ok;
        // a region with no code yet has no address tags: nothing to check
        ok = (passed.merge = step('merge --check', [analysis, 'merge', '--check', `--game=${id}`, `--region=${region}`], { skip: out => tested && /has no address tags/.test(out) ? 'no code with address tags yet' : null })) && ok;
        ok = (passed.names = step('names --check', [analysis, 'names', '--check', `--game=${id}`, `--region=${region}`])) && ok;
        countSanity(region);
        ok = (passed.metrics = countMetrics(region, tested)) && ok;
        if (noCompare) continue;
        if (!existsSync(join(localDir(root, id), 'truth', region, '.git'))) { console.log(`      no accepted extract: User runs npm run accept ${id} ${region} on an unchanged map`); continue; }
        ok = step('compare with the accepted extract', ['scripts/game.mjs', 'compare', id, region, '--reuse'], {
            // from what changed since the last commit when there is a base (brainlord-F5), else from the accepted extract
            show: out => { const i = [out.indexOf('since your last commit ('), out.indexOf('against the accepted extract')].find(n => n >= 0) ?? -1; return i < 0 ? null : out.slice(out.lastIndexOf('\n', i) + 1).trimEnd().split(/\r?\n/).map(l => `      ${l}`).join('\n'); },
        }) && ok;
    }
    console.log('');
    region = null;
    const checked = step(`npm run check ${id}`, ['scripts/check.mjs', id], { show: out => out.match(/^Check: .*$/m)?.[0].replace(/^/, '      ') });
    ok = checked && ok;
    if (jsonFile) writeFileSync(jsonFile, JSON.stringify({ check: checked, regions: results, sanity, metrics, must, extracts }));
    if (ok) console.log('\nThe gate proves the bytes, not the meaning: see the audit --sanity lines for that.');
    console.log(ok ? `\nGate: passed${warned ? ', with warnings: see above' : ''}` : '\nGate: FAILED');
    if (!ok) process.exitCode = 1;
} catch (error) {
    console.error(`Error: ${error.message}`);
    process.exitCode = 1;
} }
