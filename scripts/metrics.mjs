// How much of each region is mapped, supported and explained. gaia-analysis measures it (`npm run metrics` runs it on
// one region); this keeps the results in metrics/ and compares them, because GitHub has no ROM to measure with.
//
//   npm run metrics <game> [<region>] [-- --top=N]   test and measure, show the places to work on. Writes nothing
//   npm run metrics <game> [<region>] -- --unnamed   also list the labels Named counts as unnamed, by part (brainlord-F18)
//   npm run metrics <game> [<region>] -- --write     also writes the reports. `npm run commit` does that by itself
//   npm run metrics <game> [<region>] -- --json=<file>  also writes the report of each region to <file>, as --write
//        would keep it (gaia-analysis keeps the first 100 entries of each list there); for more than
//        one region, <file> gets the region before .json (x.us.json, x.jp.json)
//   npm run metrics:check [-- --base=<commit>] [-- --branch=main|dev]
//        what GitHub runs: recomputes Mapped from the map, finds reports that are older than their map, and says what
//        became worse since <commit>. metrics/settings.json says what fails and what only warns.
//
// metrics/<game>/<region>.json           the last report
// metrics/<game>/<region>.history.json   its numbers over time: an entry for each change
// metrics/<game>/traces/                 what an emulator ran (`npm run trace`)
import { spawnSync } from 'node:child_process';
import { appendFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import * as api from '@gaialabs/analysis';
import { folderId, mustPass } from './results.mjs';
import { localDir } from './local.mjs';
import { toolState } from './tools.mjs';
import { childEnv, span } from './timings.mjs';

const readJson = path => existsSync(path) ? JSON.parse(readFileSync(path, 'utf-8')) : null;
export const reportPath = (id, region) => `metrics/${id}/${region}.json`;
export const historyPath = (id, region) => `metrics/${id}/${region}.history.json`;
export const readReport = (root, id, region) => readJson(join(root, reportPath(id, region)));
export const readHistory = (root, id, region) => readJson(join(root, historyPath(id, region)))?.entries ?? [];

/** The numbers of a report that the history keeps */
export const numbersOf = r => ({
    stage: r.stage, test: r.test, mapped: r.mapped.bytes, of: r.mapped.of, binary: r.mapped.binary,
    // since 2026-12-27: files that read as Binary, bare Byte or Word arrays, and the raw blocks the gate counts
    opaque: r.mapped.opaque, arrays: r.mapped.arrays, rawBlocks: r.rawBlocks?.count,
    verified: r.verified.bytes, disputed: r.verified.disputed,
    named: r.documented.named.labels, labels: r.documented.named.of, noted: r.documented.described.routines, routines: r.documented.described.ofRoutines,
    reviewedByPeople: r.documented.reviewed.people, reviewedByAgents: r.documented.reviewed.agents,
    // format 2: bytes in documented units, of the mapped bytes without the header
    documented: r.documented.bytes, documentedOf: r.documented.of,
    // since 2026-12-28: the milestone reached (core guide 04, "Order of work"); not in reports from before
    ...(r.milestone ? { milestone: r.milestone.reached } : {}),
});

/** A share in percent. Never 100.0 or 0.0 for what is only close to it */
export function percent(part, of) {
    if (!of) return '-';
    const p = 100 * part / of;
    return part > 0 && p < 0.05 ? '<0.1 %' : part < of && p >= 99.95 ? '99.9 %' : `${p.toFixed(1)} %`;
}

/** Bytes the accuracy is a share of: the mapped ones, and those of opaque files and bare arrays, which nothing verifies (gaia-analysis accuracyBase) */
export const accuracyBase = r => r.mapped.bytes + (r.mapped.opaque ?? 0) + (r.mapped.arrays ?? 0);

/** The numbers of the line. Documented is in reports of format 2 only */
const shares = r => ({ Mapped: [r.mapped.bytes, r.mapped.of], accuracy: [r.verified.bytes, accuracyBase(r)], named: [r.documented.named.labels, r.documented.named.of],
    ...(typeof r.documented.of === 'number' ? { documented: [r.documented.bytes, r.documented.of] } : {}) });

/** Documented in its three parts (D1), from reports that have them: ` (code 1.0 %, data 2.0 %, files -)` */
const parts = r => { const p = r.documented?.parts; return p ? ` (${['code', 'data', 'files'].map(k => `${k} ${percent(p[k].bytes, p[k].of)}`).join(', ')})` : ''; };

/** One line: the numbers, each with its change since the report `before`; Documented also by part */
export function metricsLine(now, before = null) {
    if (now.stage === 'setup') return 'Set up, mapping not started';
    const old = before && before.stage !== 'setup' ? shares(before) : null, points = ([part, of]) => of ? 100 * part / of : 0;
    const change = name => {
        const by = old?.[name] ? points(shares(now)[name]) - points(old[name]) : 0;
        return Math.abs(by) >= 0.05 ? ` (${by > 0 ? '+' : ''}${by.toFixed(1)})` : '';
    };
    const disputed = now.verified.disputed, was = before?.verified.disputed ?? disputed;
    return Object.entries(shares(now)).map(([name, share]) => `${name} ${percent(...share)}${change(name)}${name === 'documented' ? parts(now) : ''}`).join(', ')
        + (disputed || was ? `, ${disputed} bytes disputed${disputed === was ? '' : ` (${disputed > was ? '+' : ''}${disputed - was})`}` : '');
}

/** What became worse between two reports of a region: [] when nothing did */
export function setbacks(before, now) {
    const found = [], add = (text, more) => found.push(more.length ? `${text}: ${more.slice(0, 8).join(', ')}${more.length > 8 ? `, and ${more.length - 8} more` : ''}` : text);
    const groups = key => Object.keys({ ...before.groups, ...now.groups }).map(g => [g, (now.groups[g]?.[key] ?? 0) - (before.groups[g]?.[key] ?? 0)]).filter(([, by]) => by < 0).sort((a, b) => a[1] - b[1]).map(([g, by]) => `${g} ${by}`);
    const fresh = list => { const known = new Set(before.lists[list].map(f => f.name)); return now.lists[list].filter(f => !known.has(f.name)).map(f => f.name); };
    if (now.verified.bytes < before.verified.bytes) add(`${before.verified.bytes - now.verified.bytes} fewer bytes are verified`, groups('verified'));
    if (now.verified.disputed > before.verified.disputed) add(`${now.verified.disputed - before.verified.disputed} more bytes are disputed`, fresh('disputed'));
    if (now.mapped.binary > before.mapped.binary) add(`${now.mapped.binary - before.mapped.binary} more bytes are Binary`, groups('mapped'));
    // the standard of "mapped" (2026-12-27): no new raw block, no more bytes in files that read as Binary or in bare arrays
    const blocks = r => r.rawBlocks?.count, hidden = r => (r.mapped.opaque ?? 0) + (r.mapped.arrays ?? 0);
    if (blocks(before) !== undefined && blocks(now) > blocks(before)) {
        const known = new Set((before.lists.rawBlocks ?? []).map(b => b.name));
        add(`${blocks(now) - blocks(before)} more raw blocks of ${now.rawBlocks.min} bytes or more (Binary, a file that reads as Binary, a bare Byte or Word array): type them for what they are`, (now.lists.rawBlocks ?? []).filter(b => !known.has(b.name)).map(b => `${b.name} ${b.type} ${b.bytes}`));
    }
    if (before.mapped.opaque !== undefined && hidden(now) > hidden(before)) add(`${hidden(now) - hidden(before)} more bytes are in files that read as Binary or in bare Byte or Word arrays`, []);
    return found;
}

/** A drop of Documented, which only warns in this first release of it, or null */
export function documentedDrop(before, now) {
    if (typeof before?.documented?.of !== 'number' || typeof now.documented?.of !== 'number') return null;
    const was = before.documented.of ? 100 * before.documented.bytes / before.documented.of : 0, is = now.documented.of ? 100 * now.documented.bytes / now.documented.of : 0;
    return is < was - 0.05 ? `Documented went down from ${was.toFixed(1)} % to ${is.toFixed(1)} %: a name, a note or comments were lost (npm run metrics lists what is undocumented)` : null;
}

/** Lines "- Metrics <region>: <why>" of a changelog that the older one does not have. They say why a number went down */
export function explained(changelog, older, region) {
    const lines = text => (text ?? '').split(/\r?\n/).filter(l => new RegExp(`^- Metrics ${region}: \\S.{9,}`).test(l)), known = new Set(lines(older));
    return lines(changelog).some(l => !known.has(l));
}

/** What the gate says about a step that made something worse, or null. Later, a pull request to main fails on it */
export function setbackWarning(before, now, changelog, older) {
    const worse = before && before.rom.sha1 === now.rom.sha1 ? setbacks(before, now) : [];
    if (!worse.length || explained(changelog, older, now.region)) return null;
    return `${worse.join('; ')}. Repair it, or if the map was wrong before, add this line to games/${now.game}/CHANGELOG.md under "## Unreleased", or main will refuse it: "- Metrics ${now.region}: <why>"`;
}

/** One top-level value per line, and one line per entry of a list: a diff shows what changed */
const jsonLines = value => `{\n${Object.entries(value).map(([key, v]) => {
    const inner = Array.isArray(v) && v.length ? `[\n${v.map(e => `    ${JSON.stringify(e)}`).join(',\n')}\n  ]`
        : v && typeof v === 'object' && !Array.isArray(v) && Object.values(v).some(e => e && typeof e === 'object') ? `{\n${Object.entries(v).map(([k, e]) => `    ${JSON.stringify(k)}: ${Array.isArray(e) && e.length ? `[\n${e.map(x => `      ${JSON.stringify(x)}`).join(',\n')}\n    ]` : JSON.stringify(e)}`).join(',\n')}\n  }`
            : JSON.stringify(v);
    return `  ${JSON.stringify(key)}: ${inner}`;
}).join(',\n')}\n}\n`;

/** Writes the report, and an entry of the history when a number changed */
export function writeReport(root, report, { drop = null } = {}) {
    report = withKeptEvidence(readReport(root, report.game, report.region), report, drop);
    const { game, region } = report, entries = readHistory(root, game, region), numbers = numbersOf(report);
    const { date: _d, folder: _f, ...last } = entries.at(-1) ?? {};
    mkdirSync(join(root, 'metrics', game), { recursive: true });
    writeFileSync(join(root, reportPath(game, region)), jsonLines(report));
    if (JSON.stringify(last) === JSON.stringify(numbers)) return;
    entries.push({ date: report.date, folder: report.folder, ...numbers });
    writeFileSync(join(root, historyPath(game, region)), jsonLines({ format: 1, game, region, entries }));
}

/**
 * The report with the evidence of `npm run milestone` that the report before it holds and it does not: gaia-analysis
 * carries it over itself, from the report on disk; this keeps it also when the report was measured elsewhere
 */
export function withKeptEvidence(before, report, drop = null) {
    const kept = before?.milestone?.evidence, m = report.milestone;
    if (!kept || !m || !api.withEvidence) return report;
    let now = m;
    for (const [kind, e] of Object.entries(kept)) if (kind !== drop && !now.evidence?.[kind]) now = api.withEvidence(now, kind, e, report.date);
    if (now === m) return report;
    // since the report before, while the milestone is the same
    return { ...report, milestone: { ...now, since: before.milestone.reached === now.reached ? before.milestone.since : now.since } };
}

const analysis = root => join(root, 'node_modules/@gaialabs/analysis/dist/cli.mjs');

/**
 * Measures the extract that `npm test` just made. { report, out } or { report: null, why, out }. `tools`: the repository
 * whose node_modules has the tools, when `root` is another one (a made-up game of a test)
 */
export function measure(root, id, region, { test, top, unnamed = false, tools = root, sanity = null } = {}) {
    const dir = mkdtempSync(join(tmpdir(), 'gaia-metrics-')), json = join(dir, 'report.json'), counts = join(dir, 'sanity.json');
    // the counts of audit --sanity settle M4 and M5 of the milestone; tools without milestones do not know the option
    const withSanity = sanity && api.sanityFacts ? (writeFileSync(counts, JSON.stringify(sanity)), [`--sanity=${counts}`]) : [];
    try {
        const run = span('analysis metrics', () => spawnSync(process.execPath, [analysis(tools), 'metrics', `--game=${id}`, `--region=${region}`, `--json=${json}`, ...(test ? [`--test=${test}`] : []), ...(top ? [`--top=${top}`] : []), ...(unnamed ? ['--unnamed'] : []), ...withSanity], { cwd: root, encoding: 'utf-8', maxBuffer: 1 << 28, env: childEnv() }), { region });
        const out = `${run.stdout ?? ''}${run.stderr ?? ''}`;
        if (run.status !== 0 || !existsSync(json)) return { report: null, out, why: /Unknown command|Cannot find module/i.test(out) ? 'these tools do not have it yet' : /is missing|is incomplete|no \.asm files/.test(out) ? 'no complete extract' : null };
        const { core } = span('tool state', () => toolState(tools));
        return { out, report: { ...readJson(json), folder: folderId(root, id), core: { version: core?.version ?? null, build: core?.build ?? null } } };
    } finally { rmSync(dir, { recursive: true, force: true }); }
}

/** Where --json=<file> puts the report of a region: <file> itself for one region, else <file> with the region before .json */
export function jsonFor(file, region, many) {
    if (!many) return file;
    const dot = /\.json$/i.test(file) ? file.length - 5 : file.length;
    return `${file.slice(0, dot)}.${region}${file.slice(dot) || '.json'}`;
}

/** The regions that testAndMeasure measures: `only`, or each one whose ROM is set */
const regionsToMeasure = (root, id, only) => Object.keys(readJson(join(root, 'games', id, 'game.json')).regions)
    .filter(region => only ? only === region : process.env[`${id}_${region}_ROM`.replaceAll('-', '_').toUpperCase()]);

/**
 * Runs the byte-exact test, which extracts, and measures. Regions in the order of game.json: the main one comes first.
 * `json`: a file (absolute, or relative to `root`) to write each report to as well, see jsonFor
 */
export function testAndMeasure(root, id, only, { top, unnamed = false, quiet = false, json = null } = {}) {
    const dir = mkdtempSync(join(tmpdir(), 'gaia-metrics-')), reports = [];
    try {
        const regions = regionsToMeasure(root, id, only);
        for (const region of regions) {
            const file = join(dir, `${region}.json`), run = span('byte-exact test', () => spawnSync(process.execPath, [join(root, 'scripts/game.mjs'), 'test', id, region, `--results=${file}`], { cwd: root, encoding: 'utf-8', maxBuffer: 1 << 28, env: childEnv() }), { region });
            const state = readJson(file)?.[0]?.state;
            if (!state) throw new Error(`${id} ${region}: the byte-exact test did not run\n${run.stdout}${run.stderr}`);
            // the counts of audit --sanity of the last commit: npm run metrics does not count them again
            const { report, out } = measure(root, id, region, { test: state === 'PASS' ? 'pass' : 'fail', top, unnamed, sanity: lastSanity(root, id, region) });
            if (!report) throw new Error(`${id} ${region}: ${out.trim()}${state === 'PASS' ? '' : `\nThe byte-exact test before it: ${`${run.stdout}${run.stderr}`.trim().split('\n').at(-1)}`}`);
            if (!quiet) console.log(`${out.trimEnd()}\n  Byte-exact test: ${state}`);
            if (json) {
                const target = resolve(root, jsonFor(json, region, regions.length > 1));
                mkdirSync(dirname(target), { recursive: true });
                writeFileSync(target, jsonLines(report));
                if (!quiet) console.log(`  Report: ${target}`);
            }
            reports.push(report);
        }
    } finally { rmSync(dir, { recursive: true, force: true }); }
    if (!reports.length) throw new Error(only ? `${only} is not a region of ${id}` : `no ROM of ${id} is set in .env.local`);
    return reports;
}

/** What the last `npm run commit` kept of the counts of audit --sanity of a region, or null */
export function lastSanity(root, id, region) {
    try { return JSON.parse(readFileSync(join(localDir(root, id), 'last-commit.json'), 'utf-8')).sanity?.[region] ?? null; } catch { return null; }
}

export const gamesIn = root => readdirSync(join(root, 'games')).filter(id => existsSync(join(root, 'games', id, 'game.json'))).sort();

/**
 * What GitHub can say without a ROM. `mappedOf` is the one of gaia-analysis; `show(path)` gives a file as it was at the
 * base, or null. Returns { errors, warnings, rows }. `settings` says for each branch what only warns; before its date
 * `failFrom`, a number that went down only warns everywhere.
 */
export function checkMetrics(root, { mappedOf, show = null, branch = 'dev', today = new Date().toISOString().slice(0, 10) }) {
    const settings = readJson(join(root, 'metrics/settings.json')), errors = [], warnings = [], rows = [];
    const level = kind => (settings[kind][branch] ?? settings[kind].dev) === 'fail' && (kind !== 'guards' || today >= settings.failFrom) ? errors : warnings;
    for (const id of gamesIn(root)) {
        const { regions } = readJson(join(root, 'games', id, 'game.json')), folder = folderId(root, id);
        for (const [region, { sha1, rom }] of Object.entries(regions)) {
            const report = readReport(root, id, region), name = `${id} ${region}`, notes = [];
            const old = show ? JSON.parse(show(reportPath(id, region)) ?? 'null') : null;
            const say = (list, text) => { list.push(`${name}: ${text}`); notes.push(text); };
            if (!report) {
                const size = rom?.size, mapped = size ? mappedOf(join(root, 'games', id), region, { mapped: { of: size }, lists: { mixedFillers: [] } }) : null;
                if (old) say(level('guards'), 'its report was removed');
                else say(warnings, `was never measured${mapped ? `; ${percent(mapped.bytes, mapped.of)} is mapped, from the map alone` : ''}`);
                rows.push([name, 'not measured', notes]);
                continue;
            }
            if (![1, 2].includes(report.format) || report.game !== id || report.region !== region) { say(errors, `${reportPath(id, region)} is not its report`); rows.push([name, '', notes]); continue; }
            if (report.rom.sha1 !== sha1) say(errors, 'was measured with another ROM than the one of game.json');
            const { date: _d, folder: _f, ...last } = readHistory(root, id, region).at(-1) ?? {};
            if (JSON.stringify(last) !== JSON.stringify(numbersOf(report))) say(errors, 'the last entry of its history has other numbers than its report');
            const dir = join(root, 'metrics', id, 'traces'), traces = existsSync(dir) ? readdirSync(dir).filter(f => f.endsWith('.json') && readJson(join(dir, f)).region === region).sort() : [];
            const again = `on a computer with the ROM: npm run metrics ${id} -- --write`;
            if (report.folder !== folder) say(level('stale'), `was measured on ${report.date}, and the game folder has changed since; ${again}`);
            else {
                const mapped = mappedOf(join(root, 'games', id), region, report);
                if (mapped.bytes !== report.mapped.bytes || mapped.binary !== report.mapped.binary || (report.mapped.opaque !== undefined && (mapped.opaque !== report.mapped.opaque || mapped.arrays !== report.mapped.arrays))) say(errors, `the report says that ${report.mapped.bytes} bytes are mapped and ${report.mapped.binary} are Binary; the map says ${mapped.bytes} and ${mapped.binary}. Nobody writes a report by hand; ${again}`);
                if (JSON.stringify(traces) !== JSON.stringify([...report.traces].sort())) say(level('stale'), `was measured with other traces than those in metrics/${id}/traces; ${again}`);
            }
            // Not a number that may go down with a reason
            if (old?.test === 'pass' && report.test !== 'pass' && old.rom.sha1 === sha1) say(errors, 'does not pass the byte-exact test any more');
            const worse = old && old.rom.sha1 === sha1 ? setbacks(old, report) : [], drop = old && old.rom.sha1 === sha1 ? documentedDrop(old, report) : null;
            if (drop) say(warnings, drop);
            if (worse.length) {
                const file = `games/${id}/CHANGELOG.md`, text = existsSync(join(root, file)) ? readFileSync(join(root, file), 'utf-8') : '';
                if (explained(text, show(file), region)) notes.push(`${worse.join('; ')} (explained in the changelog)`);
                else say(level('guards'), `${worse.join('; ')}. If that is right, say why in ${file}, under "## Unreleased": "- Metrics ${region}: <why>"`);
            }
            rows.push([name, metricsLine(report, old), notes]);
        }
    }
    return { errors, warnings, rows };
}

async function check(root, args) {
    const value = name => args.find(a => a.startsWith(`--${name}=`))?.slice(name.length + 3) || undefined;
    const api = await import('@gaialabs/analysis').catch(() => null);
    if (!api?.mappedOf) throw new Error('this needs an @gaialabs/analysis with metrics: run npm install');
    let base = value('base') ?? process.env.METRICS_BASE;
    const git = (...a) => spawnSync('git', a, { cwd: root, encoding: 'utf-8', maxBuffer: 1 << 28 });
    // A new branch has no commit before it: GitHub gives zeros
    if (!base || /^0+$/.test(base)) base = null;
    else if (git('cat-file', '-e', `${base}^{commit}`).status !== 0) {
        if (value('base') || /^origin\//.test(base)) throw new Error(`there is no commit ${base} here to compare with`);
        console.log(`The commit before this push (${base}) is not in the history any more: nothing to compare with`);
        base = null;
    }
    // Where the branch began: what the other branch did meanwhile is not a setback of this one
    if (base) base = git('merge-base', base, 'HEAD').stdout.trim() || base;
    const show = base ? path => { const run = git('show', `${base}:${path}`); return run.status === 0 ? run.stdout : null; } : null;
    const { errors, warnings, rows } = checkMetrics(root, { mappedOf: api.mappedOf, show, branch: value('branch') ?? process.env.METRICS_BRANCH ?? 'dev' });
    for (const [name, line] of rows) console.log(`  ${name.padEnd(14)} ${line}`);
    for (const w of warnings) console.log(process.env.GITHUB_ACTIONS ? `::warning title=Metrics::${w}` : `  ! ${w}`);
    for (const e of errors) console.log(process.env.GITHUB_ACTIONS ? `::error title=Metrics::${e}` : `  X ${e}`);
    if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `| Region | Metrics | |\n|---|---|---|\n${rows.map(([name, line, notes]) => `| ${name} | ${line} | ${notes.join('<br>').replaceAll('|', '\\|')} |`).join('\n')}\n`);
    console.log(errors.length ? `Metrics: ${errors.length} problem(s)` : `Metrics: OK (${rows.length} regions${warnings.length ? `, ${warnings.length} warning(s)` : ''}${base ? `, compared with ${base.slice(0, 7)}` : ''})`);
    return !errors.length;
}

if (import.meta.url === pathToFileURL(resolve(process.argv[1] ?? '')).href) {
    const root = resolve(import.meta.dirname, '..'), args = process.argv.slice(2), [command, id, region] = args.filter(a => !a.startsWith('--'));
    if (existsSync(join(root, '.env.local'))) process.loadEnvFile(join(root, '.env.local'));
    try {
        if (command === 'check') { if (!await check(root, args)) process.exitCode = 1; }
        else if (command === 'run' && id && existsSync(join(root, 'games', id, 'game.json'))) {
            // npm runs this in the repository: a relative --json is taken from where the command was typed
            const json = args.find(a => a.startsWith('--json='))?.slice(7) || null;
            const reports = testAndMeasure(root, id, region, { top: args.find(a => a.startsWith('--top='))?.slice(6), unnamed: args.includes('--unnamed'), json: json && resolve(process.env.INIT_CWD ?? process.cwd(), json) });
            if (args.includes('--write')) for (const { region: lost } of reports.filter(r => r.test !== 'pass' && mustPass(root, id, r.region))) throw new Error(`nothing written: ${id} ${lost} does not pass the byte-exact test, and did before. Repair the map, then measure again`);
            if (args.includes('--write')) for (const report of reports) { writeReport(root, report); console.log(`Wrote ${reportPath(id, report.region)}`); }
        } else throw new Error('usage: npm run metrics <game> [<region>] [-- --write --top=N --unnamed --json=<file>], npm run metrics:check');
    } catch (error) { console.error(`Error: ${error.message}`); process.exitCode = 1; }
}
