// The npm names of the games, in one place. A game is published as @gaialabs/<game>, named by its id (User decision
// 2026-12-29). Before, the names were @gaialabs/<game>-baserom: blazer, iog and robotrek 1.0.0 and terranigma 0.2.0 are on
// npm under those, deprecated, and nothing here uses them any more. Versions start again under the new names (versions.mjs).
//
// An id must not take a name that belongs to something else under @gaialabs: the packages of gaia-kit (RESERVED), and any
// other package that npm has there. `npm run new` and `npm start <game>` ask npm for a new id; the game's own package,
// once published, is not a clash.
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join } from 'node:path';

export const SCOPE = '@gaialabs';
/** The packages of gaia-kit: never the id of a game */
export const RESERVED = ['core', 'view', 'analysis'];

export const packageName = id => `${SCOPE}/${id}`;
/** The name of a game's package before 2026-12-29, which a release report without `package` was made for */
export const formerName = id => `${SCOPE}/${id}-baserom`;

/**
 * Whether npm has a package of that name: 'taken', 'free', or 'unknown' (offline, a timeout, another error). Asks once, with
 * a timeout. npm is a script on Windows and needs a shell there, so the name is checked before it goes in.
 */
export function npmHas(name, { timeout = 20_000 } = {}) {
    if (!/^@[a-z0-9-]+\/[a-z0-9][a-z0-9-]*$/.test(name)) return 'unknown';
    const run = spawnSync(`npm view ${name} name`, { encoding: 'utf-8', shell: true, timeout });
    if (run.error || run.signal) return 'unknown';
    if (run.status === 0) return run.stdout.trim() ? 'taken' : 'free';
    return /E404|404 Not Found/.test(`${run.stdout}${run.stderr}`) ? 'free' : 'unknown';
}

/** Whether the package of a game is its own: the game is here, or a release report of it is */
const ownPackage = (root, id) => existsSync(join(root, 'games', id, 'game.json')) || existsSync(join(root, 'releases', `${id}.json`));

/**
 * Whether a new game id clashes with a name under @gaialabs: { clash, warning }. `clash` is the reason to refuse it,
 * `warning` what could not be checked. `lookup(name)` answers as npmHas does, for tests.
 */
export function nameClash(root, id, { lookup = npmHas } = {}) {
    const name = packageName(id);
    if (RESERVED.includes(id)) return { clash: `${name} is a package of gaia-kit: choose another id for the game`, warning: null };
    if (ownPackage(root, id)) return { clash: null, warning: null };
    const found = lookup(name);
    if (found === 'taken') return { clash: `${name} is on npm already, and is not this game's: choose another id for the game`, warning: null };
    if (found === 'unknown') return { clash: null, warning: `could not ask npm whether ${name} is free (offline?): check it before the first release with npm view ${name} name` };
    return { clash: null, warning: null };
}
