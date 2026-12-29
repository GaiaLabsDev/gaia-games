// The version of the next release of a game, computed from its measured milestones (User decision 2026-12-28):
//
//   below 1.0.0   the minor is the milestone of the base region: M3 Traced → 0.3.0, M5 Typed → 0.5.0; M9 Finished → 1.0.0.
//                 Renamed labels are a minor step, anything else with change notes a patch.
//   from 1.0.0    1.x means "byte-exact and usable". A milestone reached in any region (P1 and P2 of a port too) or a new
//                 region is a minor step, renamed labels (aliases.json, `unreleased`) a major one, anything else a patch.
//
// A version never goes down: the largest of these wins. The milestones are those of metrics/<game>/<region>.json, measured
// by npm run commit, and of the same reports in the commit of the last release, which measured them again.
// Versions belong to a package name. A name that no release of this branch used starts from 0.0.0, whatever game.json says:
// the games were renamed from @gaialabs/<game>-baserom to @gaialabs/<game> on 2026-12-29 (User decision), and their versions
// start again from their milestones (blazer at M8: 0.8.0). "Never down" compares only versions released under the current
// name, in releases/<game>.json (`package`) and on npm; release.mjs (versionFor) decides which name a release had. Once a
// game is released under its name, the rules above apply, the "from 1.0.0" ones too.
// `npm run release <game>` takes the computed version; an explicit step still works and only warns when it differs.
// gaia-kit has the same for its packages in its own scripts/versions.mjs, where the change notes decide.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { LADDERS, MILESTONES } from '@gaialabs/analysis';

const ORDER = ['patch', 'minor', 'major'];
const git = (root, args) => execFileSync('git', args, { cwd: root, encoding: 'utf-8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'pipe'] }).trim();
const parts = v => v.split('.').map(Number);
const newer = (a, b) => { const x = parts(a), y = parts(b), i = x.findIndex((n, k) => n !== y[k]); return i >= 0 && x[i] > y[i]; };

export function bump(version, step) {
    const [major, minor, patch] = parts(version);
    return { major: [major + 1, 0, 0], minor: [major, minor + 1, 0], patch: [major, minor, patch + 1] }[step].join('.');
}

/** The step from one version to a newer one: 'major', 'minor', 'patch', or null when it is not newer */
export function stepBetween(from, to) {
    if (!newer(to, from)) return null;
    const a = parts(from), b = parts(to);
    return ORDER[2 - b.findIndex((n, k) => n !== a[k])];
}

const title = id => `${id} ${MILESTONES[id]?.name ?? ''}`.trim();
const rank = m => (m?.reached ? LADDERS[m.ladder]?.indexOf(m.reached) ?? -1 : -1);

/**
 * The milestone of each region: { <region>: { base, ladder, reached } }, from game.json and metrics/ on disk, or in the commit
 * `rev`. Null when game.json is not in that commit. A region without a report, or a report without a milestone, has reached null.
 */
export function milestonesOf(root, id, rev = null) {
    const read = path => {
        if (!rev) return existsSync(join(root, path)) ? readFileSync(join(root, path), 'utf-8') : null;
        try { return git(root, ['show', `${rev}:${path}`]); } catch { return null; }
    };
    const manifest = read(`games/${id}/game.json`);
    if (!manifest) return null;
    return Object.fromEntries(Object.entries(JSON.parse(manifest).regions).map(([region, r]) => {
        let m = null;
        try { m = JSON.parse(read(`metrics/${id}/${region}.json`) ?? 'null')?.milestone ?? null; } catch { }
        return [region, { base: !r.extends, ladder: m?.ladder ?? (r.extends ? 'port' : 'base'), reached: m?.reached ?? null }];
    }));
}

/** How many labels the regions rename since the last release: the `unreleased` entries of their aliases.json */
export function renamedLabels(root, id) {
    const path = join(root, 'games', id, 'game.json');
    if (!existsSync(path)) return 0;
    let n = 0;
    for (const region of Object.keys(JSON.parse(readFileSync(path, 'utf-8')).regions)) {
        const file = join(root, 'games', id, 'regions', region, 'aliases.json');
        if (!existsSync(file)) continue;
        n += Object.entries(JSON.parse(readFileSync(file, 'utf-8')).unreleased ?? {}).filter(([old, name]) => old !== name).length;
    }
    return n;
}

/** The regions that reached a higher rung since `before`, and those that are new: [{ region, id, isNew }] */
export function reachedSince(before, now) {
    return Object.entries(now).flatMap(([region, m]) => {
        const was = before?.[region];
        if (!was) return [{ region, id: m.reached, isNew: true }];
        const higher = m.reached && (m.ladder !== was.ladder ? rank(m) >= 0 : rank(m) > rank(was));
        return higher ? [{ region, id: m.reached, isNew: false }] : [];
    });
}

/** "M5 Typed in us and P2 Differences in jp" */
const listed = reached => reached.map(r => `${r.id ? title(r.id) : 'no milestone yet'} in ${r.region}`).join(' and ');

/**
 * The next version of a game. `before`: the milestones at the last release (null: never released); `now`: today's;
 * `renamed`: how many labels are renamed; `notes`: whether change notes or a text say that something changed.
 * Returns { version, step, why, reached }: step null means that nothing calls for a release; `reached` names the milestones
 * reached since the last release, for the first line of the changelog.
 */
export function gameVersion({ current, before, now, renamed = 0, notes = false }) {
    const reached = reachedSince(before, now).filter(r => r.id || r.isNew), options = [];
    const reachedWords = reached.some(r => r.id) ? `reached ${listed(reached.filter(r => r.id))}` : '';
    const added = reached.filter(r => r.isNew && before).map(r => r.region);
    if (parts(current)[0] === 0) {
        const base = Object.entries(now).find(([, m]) => m.base), at = base?.[1].reached;
        if (at === 'M9') options.push({ version: '1.0.0', why: `${base[0]} reached ${title('M9')}` });
        else if (at && /^M\d$/.test(at)) {
            const target = `0.${at.slice(1)}.0`, moved = reached.find(r => r.region === base[0] && r.id === at && !r.isNew);
            options.push({ version: target, why: moved ? `${base[0]} reached ${title(at)}` : `${base[0]} is at ${title(at)}` });
        }
        if (renamed) options.push({ version: bump(current, 'minor'), why: `${renamed} renamed labels (minor below 1.0.0)` });
    } else {
        if (renamed) options.push({ version: bump(current, 'major'), why: `${renamed} renamed labels` });
        if (reachedWords || added.length) options.push({ version: bump(current, 'minor'), why: [reachedWords, added.length ? `new region ${added.join(', ')}` : ''].filter(Boolean).join('; ') });
    }
    if (notes || reached.length) options.push({ version: bump(current, 'patch'), why: notes ? 'change notes' : reachedWords || 'a new region' });
    const best = options.filter(o => newer(o.version, current)).sort((a, b) => (newer(a.version, b.version) ? -1 : newer(b.version, a.version) ? 1 : 0))[0];
    if (!best) return { version: current, step: null, why: 'no change notes, no milestone reached', reached: [] };
    return { version: best.version, step: stepBetween(current, best.version), why: best.why, reached: reached.filter(r => r.id) };
}

/** The first line of the changelog of a release that reached a milestone: "Reached M5 Typed in us." or '' */
export const headline = reached => (reached.length ? `Reached ${listed(reached)}.` : '');

/** The warning when User names another version than the rule, or null */
export function overruled(current, computed, version) {
    if (!computed.step || version === computed.version) return null;
    const step = stepBetween(current, version);
    return `the rule says ${computed.version} (${computed.step}: ${computed.why}), you asked for ${version}${step ? ` (${step})` : ''}: going on with ${version}`;
}
