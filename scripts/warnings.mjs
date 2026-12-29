// The warnings of the tools, as data: what the gate, `npm run commit` and `npm run release` act on.
//
// gaia-core writes its warnings to stderr, and nothing else goes there when a command succeeds. The mapping tools and
// `npm run check` start each one with "!". Two reports of gaia-core are ordinary lines on stdout.
//
// Each warning gets a kind and a key that stays the same from run to run (an address, a label, a file), so that the gate
// can compare it with the warnings of the last commit: metrics/<game>/<region>.warnings.json (schema/v1/metrics-warnings).
// A warning in that baseline is known; a new one fails the gate until it is repaired or accepted with a reason
// (`--accept-warning=<kind>:<key> "<reason>"`). After a change of the tools a new one only shows, and is recorded.
// A warning that is gone leaves the baseline: it was fixed. Two kinds have rules of their own and stay out of the
// baseline: `contradictions` (a wrong count of audit --sanity that grew: --accept-wrong of npm run commit) and
// `metrics` (a number that went down: a "- Metrics" line of the changelog).
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const MARKED = /^\s*! /;
const REPORTED = /^\s*moved, their place is taken: |^No artifacts, /;

/** The warning lines of both streams, without empty lines and indent-only differences; the order is kept. */
export function warningsOf(stdout = '', stderr = '') {
    const lines = text => text.split(/\r?\n/).map(l => l.trimEnd()).filter(Boolean);
    return [...lines(stdout).filter(l => MARKED.test(l) || REPORTED.test(l)), ...lines(stderr)];
}

const hash = text => createHash('sha1').update(text).digest('hex').slice(0, 8);

/** Kinds with their pattern and key, in the order they are tried; the first that matches wins. `region`: the region a warning of the whole game belongs to */
export const KINDS = [
    { kind: 'untyped-jump-table', re: /\b(?:JMP|JSR) \(abs,X\) at ([0-9A-F]{6}) reads a table at ([0-9A-F]{6}) that no type declares/, key: m => m[2] },
    { kind: 'string-null-slot', re: /^(\S+) byte ([0-9A-F]{2}) at ([0-9A-F]{6}) has a null slot/, key: m => `${m[1]}@${m[3]}` },
    { kind: 'note-bank', re: /^partNotes bank[0-9A-F]{2} '([^']+)': stored in bank[0-9A-F]{2} but \S+ resolves to bank/, key: m => m[1] },
    { kind: 'raw-cop', re: /^COP #\$([0-9A-F]{2}) at ([0-9A-F]{6})/, key: m => m[2] },
    { kind: 'read-width', re: /^([0-9A-F]{6}) is read with .* but the reference near /, key: m => m[1] },
    { kind: 'direct-page', re: /^(\S+) keeps D \S+ from before the BRA/, key: m => m[1] },
    { kind: 'string-codec', re: /^(\S+) at ([0-9A-F]{6}): its codec /, key: m => `${m[1]}@${m[2]}` },
    { kind: 'moved', re: /^moved, their place is taken: (.*)$/, key: m => hash(m[1].split(/,\s*/).sort().join(',')) },
    { kind: 'check', re: /^(?:games\/)?[\w-]+\/regions\/([\w-]+): owns ([\w-]+) but has no /, key: m => `${m[1]}:${m[2]}`, region: m => m[1] },
    { kind: 'contradictions', re: /added contradictions to the map: (.*?)\.|contradictions grew since the last commit[^:]*: (.*?)\./, key: m => (m[1] ?? m[2]).split(/,\s*/).map(s => s.split(' ')[0]).sort().join(',') },
    { kind: 'metrics', re: /fewer bytes are verified|more bytes are disputed|more bytes are Binary|more raw blocks of|Documented went down/, key: () => 'setback' },
];

/** Kinds that follow rules of their own, not the baseline */
export const RULED = new Set(['contradictions', 'metrics']);

/** The text of a warning line, without its marks and indent */
export const plain = line => line.trim().replace(/^! /, '').replace(/^Warning: /, '');

/** { kind, key, text, step, region? } for one warning */
export function classify(text, step = null) {
    const t = plain(text);
    for (const k of KINDS) {
        const m = k.re.exec(t);
        if (m) return { kind: k.kind, key: k.key(m), text: t, step, ...(k.region ? { region: k.region(m) } : {}) };
    }
    return { kind: 'other', key: hash(t.replace(/\s+/g, ' ')), text: t, step };
}

/** A line that goes on with the warning before it: the details under a warning of gaia-core */
const continues = line => /^\s+- /.test(line) || (/^\s{4,}\S/.test(line) && !MARKED.test(line));

/**
 * The warnings of one step's output, each once (a step can print the same twice): [{ kind, key, text, step }].
 * Lines that go on with the warning before them become part of its text.
 */
export function collect(lines, step = null) {
    const found = new Map();
    let last = null;
    for (const line of lines) {
        if (last && continues(line)) { last.text += ` | ${line.trim()}`; continue; }
        const w = classify(line, step), id = `${w.kind}:${w.key}`;
        last = found.has(id) ? null : w;
        if (last) found.set(id, w);
    }
    return [...found.values()];
}

/** The warnings of a list that are not yet in `into` (by kind and key), added to it */
export function merge(into, more) {
    const known = new Set(into.map(w => `${w.kind}:${w.key}`));
    for (const w of more) if (!known.has(`${w.kind}:${w.key}`)) { known.add(`${w.kind}:${w.key}`); into.push(w); }
    return into;
}

export const idOf = w => `${w.kind}:${w.key}`;

// ---- the baseline: metrics/<game>/<region>.warnings.json ----

export const baselinePath = (id, region) => `metrics/${id}/${region}.warnings.json`;

/** The baseline of a region, or null when it has none yet */
export function readBaseline(root, id, region) {
    const path = join(root, baselinePath(id, region));
    if (!existsSync(path)) return null;
    return JSON.parse(readFileSync(path, 'utf-8'));
}

/** One entry per line: a diff shows which warning came or went */
export function baselineText(baseline) {
    const { warnings, ...head } = baseline;
    const lines = Object.entries(head).map(([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)}`);
    lines.push(`  "warnings": ${warnings.length ? `[\n${warnings.map(w => `    ${JSON.stringify(w)}`).join(',\n')}\n  ]` : '[]'}`);
    return `{\n${lines.join(',\n')}\n}\n`;
}

export function writeBaseline(root, baseline) {
    mkdirSync(join(root, 'metrics', baseline.game), { recursive: true });
    writeFileSync(join(root, baselinePath(baseline.game, baseline.region)), baselineText(baseline));
}

/** True when the tools differ from those the baseline was recorded with; a baseline without tools counts as changed */
export const toolsChangedSince = (baseline, tools) => !baseline?.tools || baseline.tools.core !== tools.core || baseline.tools.analysis !== tools.analysis;

/** Entries that nobody settled: recorded at the switch, or new with a change of the tools */
export const unsettled = baseline => (baseline?.warnings ?? []).filter(w => w.status !== 'accepted');

/**
 * Compares the warnings a gate found in a region with its baseline. `accept`: Map of "<kind>:<key>" to the reason given
 * with --accept-warning; `record`: a reason for every new warning (the switch to baselines, by a tools agent);
 * `toolsChanged`: the tools differ from those of the baseline. Returns the next baseline and what changed:
 * { next, known, accepted, afterTools, recorded, fresh, fixed, ruled }. `fresh` are the new warnings that fail the gate.
 */
export function settle({ id, region, baseline, found, accept = new Map(), record = null, toolsChanged = false, today = new Date().toISOString().slice(0, 10) }) {
    const before = new Map((baseline?.warnings ?? []).map(w => [idOf(w), w]));
    const out = { known: [], accepted: [], afterTools: [], recorded: [], fresh: [], fixed: [], ruled: [] }, entries = [];
    const seen = new Set();
    for (const w of found) {
        if (RULED.has(w.kind)) { out.ruled.push(w); continue; }
        const id = idOf(w), old = before.get(id), entry = { kind: w.kind, key: w.key, text: w.text, step: w.step };
        seen.add(id);
        if (accept.has(id)) { entries.push({ ...entry, status: 'accepted', reason: accept.get(id), since: today }); out.accepted.push(w); }
        else if (old) { entries.push({ ...entry, status: old.status, reason: old.reason, since: old.since }); out.known.push({ ...w, status: old.status, reason: old.reason, since: old.since }); }
        else if (record) { entries.push({ ...entry, status: 'known', reason: record, since: today }); out.recorded.push(w); }
        else if (toolsChanged) { entries.push({ ...entry, status: 'tools', reason: `new since the tools change, ${today}, not yet settled`, since: today }); out.afterTools.push(w); }
        else out.fresh.push(w);
    }
    for (const [id, w] of before) if (!seen.has(id)) out.fixed.push(w);
    entries.sort((a, b) => idOf(a) < idOf(b) ? -1 : idOf(a) > idOf(b) ? 1 : 0);
    out.next = { format: 1, game: id, region, tools: baseline?.tools ?? null, warnings: entries };
    return out;
}

/** "--accept-warning=<kind>:<key> <reason>" pairs of a command line: Map of "<kind>:<key>" to the reason. Throws without a reason */
export function acceptancesOf(argv) {
    const found = new Map();
    argv.forEach((a, i) => {
        if (!a.startsWith('--accept-warning=')) return;
        const id = a.slice('--accept-warning='.length).trim(), reason = argv[i + 1];
        if (!/^[a-z-]+:\S+$/.test(id)) throw new Error(`--accept-warning=${id}: give it as --accept-warning=<kind>:<key>, as the gate prints it`);
        if (!reason || reason.startsWith('--') || !reason.trim()) throw new Error(`--accept-warning=${id} needs the reason after it: --accept-warning=${id} "<why it stays>"`);
        found.set(id, reason.trim());
    });
    return found;
}

/** The command line without the reasons that follow --accept-warning: those are no messages or regions */
export const withoutReasons = argv => argv.filter((a, i) => !(i > 0 && argv[i - 1].startsWith('--accept-warning=')));

/** { kind: count } of a list of warnings */
export function countsOf(warnings) {
    const counts = {};
    for (const w of warnings ?? []) counts[w.kind] = (counts[w.kind] ?? 0) + 1;
    return Object.fromEntries(Object.entries(counts).sort(([a], [b]) => a < b ? -1 : 1));
}

/** "2 untyped-jump-table, 1 note-bank (-1)": the counts and the change of the total; "none (±0)" */
export function countsLine(now, before = null) {
    const total = c => Object.values(c).reduce((s, n) => s + n, 0), by = total(now) - (before ? total(before) : 0);
    const list = Object.entries(now).map(([kind, n]) => `${n} ${kind}`).join(', ') || 'none';
    return `${list} (${by > 0 ? `+${by}` : by < 0 ? `${by}` : '±0'})`;
}
