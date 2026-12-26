// The gate after a mapping step, in one command:
//
//   npm run gate <game> [<region>] [-- --no-compare]
//
// For each region (without one: every region whose ROM is set): the byte-exact test (it extracts first), the normal
// build, `merge --check` and `names --check`, then `compare` against the accepted extract when there is one. Once for
// the game: `npm run check <game>`. `audit --sanity` then counts where the map contradicts itself, which no other step sees
// (a ROM that is one Binary part passes them all): a count that grew since the last commit is a warning. Prints one line per step, the output of a step when it fails, all its warnings when
// it passes (each only once), and the compare report. Exits with 1 when a step fails; warnings do not fail the gate.
// A region that game.json calls unfinished may fail its test: the line says "fail ... (unfinished region: allowed)".
// `npm run commit` runs it with --json=<file> and gets there which step passed in which region.
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { lastCommit } from './commit.mjs';
import { localDir } from './local.mjs';
import { sanityGrowth, sanityLine, sanityOf } from './sanity.mjs';
import { warningsOf } from './warnings.mjs';

const root = resolve(import.meta.dirname, '..');
if (existsSync(join(root, '.env.local'))) process.loadEnvFile(join(root, '.env.local'));
const args = process.argv.slice(2).filter(a => !a.startsWith('--'));
const [id, only] = args;
const noCompare = process.argv.includes('--no-compare');
const jsonFile = process.argv.find(a => a.startsWith('--json='))?.slice(7);
const results = {};   // region -> step -> passed
const sanity = {};    // region -> counts of audit --sanity

const analysis = join(root, 'node_modules/@gaialabs/analysis/dist/cli.mjs');
let warned = false;
const shown = new Set();   // compare extracts and builds again, with the same warnings
function step(label, argv, { show = null, skip = null, unfinished = null } = {}) {
    const started = Date.now();
    const run = spawnSync(process.execPath, argv, { cwd: root, encoding: 'utf-8', maxBuffer: 1 << 28 });
    const out = `${run.stdout ?? ''}${run.stderr ?? ''}`;
    const ok = run.status === 0;
    const why = !ok && skip ? skip(out) : null;
    if (why) { console.log(`skip  ${label.padEnd(34)} ${why}`); return true; }
    // an unfinished region's test exits 0 when it fails: show it as failed, with its reason, without failing the gate
    const failed = ok && unfinished ? unfinished(out) : null;
    if (failed) { console.log(`fail  ${label.padEnd(34)} ${((Date.now() - started) / 1000).toFixed(1).padStart(6)} s  (unfinished region: allowed)\n      ${failed}`); return false; }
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
        if (grew.length) { warned = true; console.log(`      Warnings:\n      ! your step added contradictions to the map: ${grew.join(', ')}. Settle them in this step, or say in the plan why not`); }
    } finally { rmSync(dir, { recursive: true, force: true }); }
}

try {
    const gameJson = join(root, 'games', id ?? '', 'game.json');
    if (!id || !existsSync(gameJson)) throw new Error('usage: npm run gate <game> [<region>] [-- --no-compare]');
    const manifest = JSON.parse(readFileSync(gameJson, 'utf-8'));
    const variable = region => `${id}_${region}_ROM`.replaceAll('-', '_').toUpperCase();
    const regions = only ? [only] : Object.keys(manifest.regions).filter(r => process.env[variable(r)]);
    if (only && !manifest.regions[only]) throw new Error(`${only} is not a region of ${id}`);
    if (!regions.length) throw new Error(`no ROM of ${id} is set in .env.local`);
    let ok = true;
    for (const region of regions) {
        shown.clear();
        const unfinished = manifest.regions[region].unfinished === true;
        console.log(`\n${id} ${region}${unfinished ? ' (unfinished)' : ''}`);
        const tested = step('byte-exact test', ['scripts/game.mjs', 'test', id, region], { unfinished: out => /^UNFINISHED\s+\S+\s+\S+\s+(.*)$/m.exec(out)?.[1] ?? null });
        const passed = results[region] = { test: tested };
        if (!tested && !unfinished) ok = false;
        ok = (passed.build = step('normal build', ['scripts/game.mjs', 'rebuild', id, region], { show: out => out.match(/^SHA-1: .*$/m)?.[0].replace(/^/, '      ') })) && ok;
        // a region with no code yet has no address tags: nothing to check
        ok = (passed.merge = step('merge --check', [analysis, 'merge', '--check', `--game=${id}`, `--region=${region}`], { skip: out => tested && /has no address tags/.test(out) ? 'no code with address tags yet' : null })) && ok;
        ok = (passed.names = step('names --check', [analysis, 'names', '--check', `--game=${id}`, `--region=${region}`])) && ok;
        countSanity(region);
        if (noCompare) continue;
        if (!existsSync(join(localDir(root, id), 'truth', region, '.git'))) { console.log(`      no accepted extract: User runs npm run accept ${id} ${region} on an unchanged map`); continue; }
        ok = step('compare with the accepted extract', ['scripts/game.mjs', 'compare', id, region], {
            show: out => { const i = out.indexOf('against the accepted extract'); return i < 0 ? null : out.slice(out.lastIndexOf('\n', i) + 1).trimEnd().split(/\r?\n/).map(l => `      ${l}`).join('\n'); },
        }) && ok;
    }
    console.log('');
    const checked = step(`npm run check ${id}`, ['scripts/check.mjs', id], { show: out => out.match(/^Check: .*$/m)?.[0].replace(/^/, '      ') });
    ok = checked && ok;
    if (jsonFile) writeFileSync(jsonFile, JSON.stringify({ check: checked, regions: results, sanity }));
    if (ok) console.log('\nThe gate proves the bytes, not the meaning: see the audit --sanity lines for that.');
    console.log(ok ? `\nGate: passed${warned ? ', with warnings: see above' : ''}` : '\nGate: FAILED');
    if (!ok) process.exitCode = 1;
} catch (error) {
    console.error(`Error: ${error.message}`);
    process.exitCode = 1;
}
