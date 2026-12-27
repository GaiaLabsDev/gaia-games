// Whether the extract of a region is the one the gate just made, for the steps that read it (merge --check, names --check,
// audit --sanity, metrics). The byte-exact test extracts first; when that extraction fails or never starts, the steps after
// it would read an older extract: with names and file names from before the change, or a half-written one.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { localDir } from './local.mjs';

/** local/<game>/extracted/<region>, or below GAIA_LOCAL (gaia-core gameWorkspace) */
export const extractedDir = (root, id, region, env = process.env) => join(localDir(root, id, env), 'extracted', region);

/** The marker of gaia-core's extraction (.extract-state.json), or null */
export function extractState(dir) {
    const path = join(dir, '.extract-state.json');
    if (!existsSync(path)) return null;
    try { return JSON.parse(readFileSync(path, 'utf-8')); } catch { return { status: 'unreadable' }; }
}

/**
 * Why the extract with this marker cannot stand for the map as it is now, or null when it can: it must be complete,
 * with address tags, and begun at `since` (ms) or later.
 */
export function extractProblem(state, since) {
    if (!state) return 'missing';
    if (state.status !== 'complete') return `incomplete (its marker says '${state.status}'): its extraction failed or still runs`;
    if (state.mode && state.mode !== 'tagged') return `without address tags (mode '${state.mode}')`;
    const started = Date.parse(state.startedAt ?? '');
    if (!(started >= since)) return `older than this gate (made ${state.startedAt ?? 'at an unknown time'}): the extraction of the byte-exact test did not run or failed`;
    return null;
}

/**
 * What the gate says of a region whose extract is still not of this map after it extracted afresh (brainlord-F8): the
 * problem, why the extraction afresh did not make one when its output tells (its last error line), and what to run.
 * `afresh` is { ok, out } of that extraction.
 */
export function staleExtractNote({ id, region, dir, problem, afresh }) {
    const lines = (afresh?.out ?? '').split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    const error = lines.findLast(l => /error|cannot|failed|not found|EBUSY|EPERM|ENOENT/i.test(l)) ?? lines.at(-1);
    const tools = /Cannot find (module|package)|ERR_MODULE_NOT_FOUND/.test(afresh?.out ?? '') ? ' (the tools were likely being built while the gate ran)' : '';
    const cause = !afresh ? ''
        : afresh.ok ? '; the extraction afresh exited without an error but did not make a new one'
        : `; the extraction afresh failed too${error ? `: ${error.slice(0, 200)}` : ''}${tools}`;
    return `its extract ${dir} is ${problem}${cause}. Run npm run extract ${id} ${region} and read its error; when it works, run the gate or npm run commit again`;
}
