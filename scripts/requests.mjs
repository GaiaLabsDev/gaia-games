// Requests for the tools (local/<game>/plans/requests.md) and the changes of the tools for mapping agents
// (CHANGES.md of @gaialabs/analysis). Both are read by @gaialabs/analysis, which gaia-kit uses too. Change requests
// with `npm run request` (scripts/plans.mjs), never by hand.
//
//   - [ ] R1 {built tools/iog-r1 a1b2c3d} `blocks`: what is wrong
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

/** Every entry of a requests.md: { short, done, status, words, title, text, body }. `status` is "open" without a tag */
export { parseRequests } from '@gaialabs/analysis';

/** The entries of CHANGES.md, newest first: { heading, ids, body }. A heading is "## <date> · [<game>-R<n>, ...] · <topic>" */
export function parseChanges(text) {
    return text.split(/^(?=## )/m).filter(s => s.startsWith('## ')).map(s => {
        const [first, ...rest] = s.split(/\r?\n/);
        return { heading: first.slice(3).trim(), ids: first.match(/\b[a-z0-9]+-R\d+\b/g) ?? [], body: rest.join('\n').trim() };
    });
}

/** The entries of the CHANGES.md of the tools this repository runs, [] when there is none */
export function toolChanges(root) {
    const path = join(root, 'node_modules/@gaialabs/analysis/CHANGES.md');
    return existsSync(path) ? parseChanges(readFileSync(path, 'utf-8')) : [];
}

/** The entries above the heading `seen` (the newest one at the last commit); all of them when it is unknown or gone */
export function newChanges(changes, seen) {
    const at = seen ? changes.findIndex(c => c.heading === seen) : -1;
    return at < 0 ? changes : changes.slice(0, at);
}

/** The open requests of a game that an entry of the changes names: [{ request, change }] */
export function answeredRequests(requests, changes, game) {
    return requests.filter(r => !r.done && r.short).flatMap(r => {
        const change = changes.find(c => c.ids.includes(`${game}-${r.short}`));
        return change ? [{ request: r, change }] : [];
    });
}
