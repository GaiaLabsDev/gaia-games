// How long the steps of a command take: one JSON file per run in local/<game>/timings/, never committed. These are
// timings of the tools; the metrics (Mapped, accuracy, named, documented) are something else, in scripts/metrics.mjs.
//
//   npm run timings <game> [-- --runs=N] [--command=<gate|commit|test|snapshot>] [--region=<region>]
//        the last N runs (3) of each command and region: the steps that take longest, their share of the run, CPU
//        against wall time, the start-up of child processes, and work done twice in one run
//   npm run timings all                       the same for `npm run snapshot`, whose runs are in local/all/timings/
//
// `npm run gate`, `npm run commit`, `npm test` and `npm run snapshot` record a run by themselves (GAIA_TIMINGS=0 turns
// that off) and print nothing more. Each step is a span: wall time, CPU time and the memory peak, with the spans inside
// it. gaia-core and gaia-analysis record their own steps the same way (core guide 13, "Timings"); a child process adds
// its spans at its exit through <file>.parts, below the span that started it, and the run then counts its start-up: the
// time from the start of that span to the first span of the child (Node, then loading the modules).
//
// The recorder is shared with gaia-core through globalThis[Symbol.for('gaialabs.timings')], format v 1: whichever
// loads first installs it, so the spans of the scripts and of the tools land in one tree.
import { appendFileSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { AsyncLocalStorage } from 'node:async_hooks';
import { cpus, platform, release, totalmem } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { localDir } from './local.mjs';
import { toolState } from './tools.mjs';

const KEY = Symbol.for('gaialabs.timings');
const isOn = () => { const v = process.env.GAIA_TIMINGS; return !!v && v !== '0'; };
const round = n => Math.round(n * 10) / 10;

function createRecorder() {
    const now = () => performance.timeOrigin + performance.now();
    const cpu = () => { const c = process.cpuUsage(); return (c.user + c.system) / 1000; };
    const rss = () => round(process.resourceUsage().maxRSS / 1024);
    const als = new AsyncLocalStorage(), tag = `${process.pid}-${Math.round(performance.timeOrigin).toString(36)}`;
    let seq = 0;
    const recorder = {
        v: 1, enabled: isOn, roots: [], owner: false,
        current: () => als.getStore(),
        span(name, fn, attrs) {
            if (!isOn()) return fn();
            const s = open(name, attrs), c0 = cpu();
            let done = false;
            const close = () => { if (done) return; done = true; s.wall = round(now() - s.start); s.cpu = round(cpu() - c0); s.rss = rss(); };
            let result;
            try { result = als.run(s, fn); } catch (error) { close(); throw error; }
            if (result && typeof result.then === 'function') return result.then(v => { close(); return v; }, e => { close(); throw e; });
            close();
            return result;
        },
        tally(name, attrs) {
            let s;
            return {
                run(fn) {
                    if (!isOn()) return fn();
                    if (!s) { s = open(name, attrs); s.count = 0; }
                    const t = s, t0 = now(), c0 = cpu();
                    const add = () => { t.wall = round(t.wall + now() - t0); t.cpu = round(t.cpu + cpu() - c0); t.rss = rss(); t.count++; };
                    let result;
                    try { result = als.run(t, fn); } catch (error) { add(); throw error; }
                    if (result && typeof result.then === 'function') return result.then(v => { add(); return v; }, e => { add(); throw e; });
                    add();
                    return result;
                },
            };
        },
        processTree() {
            const script = String(process.argv[1] ?? '').split(/[\\/]/).pop() ?? '';
            const args = process.argv.slice(2).map(a => a.startsWith('--') ? a.split('=')[0] : a);
            return { name: ['node', script, ...args].filter(Boolean).join(' '), id: `${tag}.0`, start: performance.timeOrigin, wall: round(performance.now()), cpu: round(cpu()), rss: rss(), children: recorder.roots };
        },
    };
    function open(name, attrs) {
        const s = { name, id: `${tag}.${++seq}`, start: now(), wall: 0, cpu: 0, rss: 0, children: [] };
        if (attrs) s.attrs = attrs;
        const parent = recorder.current();
        (parent ? parent.children : recorder.roots).push(s);
        return s;
    }
    process.on('exit', () => {
        const file = process.env.GAIA_TIMINGS_FILE;
        if (!isOn() || !file || recorder.owner) return;
        try { appendFileSync(`${file}.parts`, JSON.stringify({ v: 1, parent: process.env.GAIA_TIMINGS_PARENT ?? null, pid: process.pid, tree: recorder.processTree() }) + '\n'); }
        catch { /* timings never fail a run */ }
    });
    return recorder;
}

function recorder() {
    if (globalThis[KEY]?.v !== 1) globalThis[KEY] = createRecorder();
    return globalThis[KEY];
}

/** Runs fn (sync or async) as a span nested in the current one; without GAIA_TIMINGS it only calls fn */
export const span = (name, fn, attrs) => isOn() ? recorder().span(name, fn, attrs) : fn();

/** The environment of a child process: process.env with what it needs to add its spans below the current span */
export function childEnv(extra = {}) {
    const env = { ...process.env, ...extra };
    if (!isOn()) return env;
    const id = recorder().current()?.id;
    if (id) env.GAIA_TIMINGS_PARENT = id;
    return env;
}

/** local/<game>/timings, which Git never sees: the folder ignores itself */
export function timingsDir(root, id) {
    const dir = join(localDir(root, id), 'timings');
    mkdirSync(dir, { recursive: true });
    if (!existsSync(join(dir, '.gitignore'))) writeFileSync(join(dir, '.gitignore'), '# Timings of runs (scripts/timings.mjs): never committed\n*\n');
    return dir;
}

const stamp = date => date.toISOString().replace(/\.\d+Z$/, '').replaceAll(':', '-');

/**
 * Runs `fn` as one recorded run of `command`, and writes local/<game>/timings/<date>-<command>-<region>.json. Sets
 * GAIA_TIMINGS unless it is set (0 turns timings off). In a child of another run it only records, for that run.
 * Returns what fn returns; a failure to write the timings never fails the command.
 */
export async function timedRun(root, { command, game, region = 'all', args = process.argv.slice(2) }, fn) {
    if (!process.env.GAIA_TIMINGS) process.env.GAIA_TIMINGS = '1';
    if (!isOn()) return fn();
    if (process.env.GAIA_TIMINGS_FILE) return span(command, fn, { game, region });
    const started = new Date(), rec = recorder();
    let file = null;
    try {
        file = join(timingsDir(root, game), `${stamp(started)}-${command}-${region}.json`);
        rmSync(`${file}.parts`, { force: true });
        process.env.GAIA_TIMINGS_FILE = file;
        rec.owner = true;
    } catch { return fn(); }
    let failed = false;
    try { return await span(command, fn, { game, region }); }
    catch (error) { failed = true; throw error; }
    finally {
        try {
            writeRun(file, { command, game, region, args, date: started.toISOString(), ok: !failed && !process.exitCode, tools: toolsOf(root), tree: rec.processTree() });
        } catch { /* timings never fail a run */ }
        delete process.env.GAIA_TIMINGS_FILE;
    }
}

function toolsOf(root) {
    try { return Object.fromEntries(Object.entries(toolState(root)).map(([name, t]) => [name, t ? { version: t.version, build: t.build, commit: t.commit } : null])); }
    catch { return { core: null, analysis: null }; }
}

/** The run's file: its own tree, with the tree of each child process below the span that started it */
export function writeRun(file, run) {
    const parts = existsSync(`${file}.parts`) ? readFileSync(`${file}.parts`, 'utf-8').split('\n').filter(Boolean).flatMap(l => { try { return [JSON.parse(l)]; } catch { return []; } }) : [];
    graft(run.tree, parts);
    const c = cpus();
    const data = {
        format: 1, command: run.command, game: run.game, region: run.region, args: run.args, date: run.date, ok: run.ok,
        tools: run.tools, node: process.versions.node,
        machine: { cpu: c[0]?.model?.trim() ?? null, cores: c.length, memoryGb: round(totalmem() / 2 ** 30), os: `${platform()} ${release()}` },
        tree: run.tree,
    };
    writeFileSync(file, JSON.stringify(data) + '\n');
    rmSync(`${file}.parts`, { force: true });
    return data;
}

/**
 * Puts the tree of each child process below its parent span, as a span with its pid, whose first child is its
 * start-up: from the start of the parent span to the first span of the child. A child whose parent is not known goes
 * below the root
 */
export function graft(root, parts) {
    const byId = new Map(), index = s => { byId.set(s.id, s); for (const c of s.children) index(c); };
    index(root);
    for (const p of parts) index(p.tree);
    for (const { parent, pid, tree } of parts.sort((a, b) => a.tree.start - b.tree.start)) {
        const at = byId.get(parent) ?? root;
        const first = tree.children[0], spawned = at === root ? tree.start : at.start;
        const startup = round((first ? first.start : tree.start + tree.wall) - spawned);
        const busy = tree.children.reduce((n, c) => n + c.cpu, 0);
        tree.pid = pid;
        tree.children.unshift({ name: 'start-up', id: `${tree.id}s`, start: spawned, wall: Math.max(0, startup), cpu: round(Math.max(0, tree.cpu - busy)), rss: 0, children: [] });
        at.children.push(tree);
        at.children.sort((a, b) => a.start - b.start);
    }
    return root;
}

// ---- npm run timings

/** CPU time of a span with that of the child processes below it (a parent waiting for its child uses none) */
export function cpuOf(s) {
    return s.cpu + s.children.reduce((n, c) => n + (c.pid !== undefined ? cpuOf(c) : extraCpu(c)), 0);
}
const extraCpu = s => s.children.reduce((n, c) => n + (c.pid !== undefined ? cpuOf(c) : extraCpu(c)), 0);

/**
 * The spans of a run as rows: path (names from the command down, processes left out), region (the nearest one above),
 * depth, wall, cpu (with child processes)
 */
export function rows(tree) {
    const out = [];
    const walk = (s, path, region, depth) => {
        const here = s.attrs?.region ?? region;
        const proc = s.pid !== undefined || s === tree;
        const next = proc ? path : [...path, s.name];
        if (!proc) out.push({ path: next.join(' > '), name: s.name, region: here, depth, wall: s.wall, cpu: cpuOf(s), count: s.count ?? 1, span: s });
        for (const c of s.children) walk(c, next, here, proc ? depth : depth + 1);
    };
    walk(tree, [], null, 0);
    return out;
}

/**
 * Work done more than once in one run: a span name that ran in the same region more than once, not counting a span
 * inside another of the same name. Its repeated seconds are all but the longest one. Start-up is not work of a step.
 */
export function repeated(tree) {
    const key = (s, region) => `${s.name}\u0000${region ?? ''}`;
    const counts = new Map();
    const count = (s, region, inside) => {
        const here = s.attrs?.region ?? region;
        let mine = inside;
        if (s.pid === undefined && s !== tree && s.name !== 'start-up' && !inside.has(s.name)) {
            counts.set(key(s, here), (counts.get(key(s, here)) ?? 0) + 1);
            mine = new Set(inside).add(s.name);
        }
        for (const c of s.children) count(c, here, mine);
    };
    count(tree, null, new Set());
    // the outermost repeated step counts; what repeats inside it is part of it (assemble inside a second repack)
    const found = new Map();
    const walk = (s, region) => {
        const here = s.attrs?.region ?? region;
        if (s.pid === undefined && s !== tree && (counts.get(key(s, here)) ?? 0) > 1) {
            if (!found.has(key(s, here))) found.set(key(s, here), { name: s.name, region: here, walls: [] });
            found.get(key(s, here)).walls.push(s.wall);
            return;
        }
        for (const c of s.children) walk(c, here);
    };
    walk(tree, null);
    return [...found.values()].filter(r => r.walls.length > 1)
        .map(r => ({ ...r, times: r.walls.length, seconds: (r.walls.reduce((a, b) => a + b, 0) - Math.max(...r.walls)) / 1000 }))
        .sort((a, b) => b.seconds - a.seconds);
}

/** Start-up of child processes: how many, and their seconds */
export function startups(tree) {
    let n = 0, ms = 0;
    const walk = s => { if (s.name === 'start-up' && !s.children.length) { n++; ms += s.wall; } for (const c of s.children) walk(c); };
    walk(tree);
    return { processes: n, seconds: ms / 1000 };
}

const median = list => { const s = [...list].sort((a, b) => a - b); return s.length ? (s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2) : 0; };

/** The runs of a game, oldest first */
export function readRuns(root, id) {
    const dir = join(localDir(root, id), 'timings');
    if (!existsSync(dir)) return [];
    return readdirSync(dir).filter(f => f.endsWith('.json')).sort().flatMap(f => {
        try { return [{ file: f, ...JSON.parse(readFileSync(join(dir, f), 'utf-8')) }]; } catch { return []; }
    });
}

/**
 * For npm start: a line when the last gate of a region took much longer than the gates before it (half as long again,
 * and 5 s more, than the median of the last five), or null
 */
export function slowerGateLine(runs, id, region) {
    const gates = runs.filter(r => r.command === 'gate' && (r.region === region || r.region === 'all') && r.ok !== false);
    if (gates.length < 3) return null;
    const wall = r => r.tree.wall / 1000, last = gates.at(-1), before = median(gates.slice(-6, -1).map(wall));
    if (!(wall(last) >= before * 1.5 && wall(last) - before >= 5)) return null;
    return `Timings: the last gate took ${wall(last).toFixed(0)} s, the ones before it ${before.toFixed(0)} s. See where: npm run timings ${id} -- --command=gate. Slower tools: a friction entry with the slowest steps`;
}

/** The summary of the runs of one command and region: lines of text */
export function summarize(runs, { top = 25 } = {}) {
    const totals = runs.map(r => r.tree.children.find(c => c.name === r.command)?.wall ?? r.tree.wall);
    const total = median(totals);
    const by = new Map();
    for (const run of runs) for (const row of rows(run.tree)) {
        const key = `${row.path}\u0000${row.region ?? ''}`;
        if (!by.has(key)) by.set(key, { ...row, walls: [], cpus: [] });
        by.get(key).walls.push(row.wall);
        by.get(key).cpus.push(row.cpu);
    }
    const steps = [...by.values()].map(s => ({ ...s, wall: median(s.walls), cpu: median(s.cpus) }));
    const fmt = n => (n / 1000).toFixed(1).padStart(7);
    const pct = n => total ? `${(100 * n / total).toFixed(0).padStart(3)} %` : '    -';
    const ratio = s => s.wall >= 50 ? (s.cpu / s.wall).toFixed(2).padStart(5) : '    -';
    const first = runs[0], last = runs.at(-1);
    const lines = [
        `${first.command} ${first.game} ${first.region}: ${runs.length} run(s), ${first.date.slice(0, 16)} to ${last.date.slice(0, 16)}, median ${(total / 1000).toFixed(1)} s`,
        `  core ${last.tools?.core?.version ?? '-'} (${last.tools?.core?.build ?? '-'}), analysis ${last.tools?.analysis?.version ?? '-'} (${last.tools?.analysis?.build ?? '-'}), Node ${last.node}, ${last.machine?.cpu} x${last.machine?.cores}, ${last.machine?.os}`,
        '',
        `  ${'Step'.padEnd(64)} ${'Seconds'.padStart(7)} ${'Share'.padStart(5)} ${'CPU/wall'.padStart(8)}`,
    ];
    // the tree, in the order of the run, down to steps of 1 % of the run
    const shown = steps.filter(s => s.depth > 0 && s.wall >= total / 100);
    for (const s of shown) {
        const label = `${'  '.repeat(s.depth - 1)}${s.name}${s.count > 1 ? ` (x${s.count})` : ''}${s.depth === 1 && s.region ? ` [${s.region}]` : ''}`;
        lines.push(`  ${label.slice(0, 64).padEnd(64)} ${fmt(s.wall)} ${pct(s.wall)} ${ratio(s).padStart(8)}`);
    }
    // the slowest kinds of work: a name summed over the run, not counting a span inside one of the same name
    const kinds = new Map();
    for (const run of runs) {
        const sums = new Map();
        const walk = (s, inside) => {
            let mine = inside;
            if (s.pid === undefined && s !== run.tree && s.children.length === 0 || s.name === 'start-up') {
                if (!inside.has(s.name)) { const k = sums.get(s.name) ?? { wall: 0, cpu: 0 }; k.wall += s.wall; k.cpu += cpuOf(s); sums.set(s.name, k); }
            }
            if (s.pid === undefined) mine = new Set(inside).add(s.name);
            for (const c of s.children) walk(c, mine);
        };
        walk(run.tree, new Set());
        for (const [name, k] of sums) { if (!kinds.has(name)) kinds.set(name, { walls: [], cpus: [] }); kinds.get(name).walls.push(k.wall); kinds.get(name).cpus.push(k.cpu); }
    }
    const leaves = [...kinds.entries()].map(([name, k]) => ({ name, wall: median(k.walls), cpu: median(k.cpus) })).sort((a, b) => b.wall - a.wall).slice(0, top);
    lines.push('', `  Slowest steps without inner steps, summed over the run`, `  ${'Step'.padEnd(64)} ${'Seconds'.padStart(7)} ${'Share'.padStart(5)} ${'CPU/wall'.padStart(8)}`);
    for (const s of leaves) lines.push(`  ${s.name.slice(0, 64).padEnd(64)} ${fmt(s.wall)} ${pct(s.wall)} ${ratio(s).padStart(8)}`);
    const start = runs.map(r => startups(r.tree));
    lines.push('', `  Start-up of child processes (Node and modules): ${median(start.map(s => s.processes))} processes, ${median(start.map(s => s.seconds)).toFixed(1)} s, ${pct(1000 * median(start.map(s => s.seconds))).trim()}`);
    const again = new Map();
    for (const run of runs) for (const r of repeated(run.tree)) { const k = `${r.name}\u0000${r.region ?? ''}`; if (!again.has(k)) again.set(k, { ...r, list: [] }); again.get(k).list.push(r.seconds); }
    const rep = [...again.values()].map(r => ({ ...r, seconds: median(r.list) })).sort((a, b) => b.seconds - a.seconds);
    lines.push('', `  Work done more than once in one run (the same step in the same region): ${rep.reduce((n, r) => n + r.seconds, 0).toFixed(1)} s`);
    for (const r of rep.slice(0, 15)) lines.push(`  ${`${r.name}${r.region ? ` [${r.region}]` : ''} x${r.times}`.padEnd(64)} ${r.seconds.toFixed(1).padStart(7)} ${pct(r.seconds * 1000)}`);
    return lines;
}

if (import.meta.url === pathToFileURL(resolve(process.argv[1] ?? '')).href) {
    const root = resolve(import.meta.dirname, '..');
    if (existsSync(join(root, '.env.local'))) process.loadEnvFile(join(root, '.env.local'));
    const args = process.argv.slice(2).filter(a => a !== '--'), value = name => args.find(a => a.startsWith(`--${name}=`))?.slice(name.length + 3);
    const [id] = args.filter(a => !a.startsWith('--'));
    try {
        if (!id) throw new Error('usage: npm run timings <game> [-- --runs=N --command=<command> --region=<region>]');
        const unknown = args.find(a => a.startsWith('--') && !/^--(runs|command|region|top)=.+$/.test(a));
        if (unknown) throw new Error(`unknown option ${unknown}`);
        const runs = Number(value('runs') ?? 3), top = Number(value('top') ?? 15);
        const all = readRuns(root, id).filter(r => (!value('command') || r.command === value('command')) && (!value('region') || r.region === value('region')));
        if (!all.length) throw new Error(`no timings of ${id} in ${join(localDir(root, id), 'timings')}: npm run gate ${id} records one`);
        const groups = new Map();
        for (const r of all) { const k = `${r.command} ${r.region}`; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(r); }
        for (const list of groups.values()) console.log(summarize(list.slice(-runs), { top }).join('\n') + '\n');
    } catch (error) { console.error(`Error: ${error.message}`); process.exitCode = 1; }
}
