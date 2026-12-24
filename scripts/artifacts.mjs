// What changed in the lists of a normal build: layout.json (every file) and master-lookup.json (every label).
const hex = n => '$' + n.toString(16).toUpperCase().padStart(6, '0');
const signed = n => `${n < 0 ? '-' : '+'}$${Math.abs(n).toString(16).toUpperCase()}`;
const byPlace = (a, b) => a.at - b.at;

/**
 * Compares two lists of `{ key, at, ... }`. A key that is gone and a new one at its place are a rename. "Its place"
 * takes into account how far the entries before and after it moved, so renames are still found when everything after them shifted.
 */
function compareLists(old, now, canRename) {
    const before = new Map(old.map(e => [e.key, e])), after = new Map(now.map(e => [e.key, e]));
    const added = new Map(), renamed = [], removed = [], kept = [];
    for (const e of [...now].sort(byPlace)) if (!before.has(e.key)) added.set(e.at, [...(added.get(e.at) ?? []), e]);
    const sorted = [...old].sort(byPlace), shifts = sorted.map(e => after.has(e.key) ? after.get(e.key).at - e.at : null), next = [];
    for (let i = sorted.length - 1, shift = 0; i >= 0; i--) next[i] = shift = shifts[i] ?? shift;
    let previous = 0;
    sorted.forEach((e, i) => {
        if (shifts[i] !== null) { kept.push([e, after.get(e.key)]); previous = shifts[i]; return; }
        for (const shift of new Set([previous, next[i], 0])) {
            const candidates = added.get(e.at + shift) ?? [], index = candidates.findIndex(c => canRename(e, c));
            if (index >= 0) { renamed.push([e, candidates.splice(index, 1)[0]]); return; }
        }
        removed.push(e);
    });
    return { added: [...added.values()].flat(), removed, renamed, kept };
}

/** `old` and `now`: the parsed artifacts, `{ layout, labels }`. Either list may be missing: the region did not build. */
export function compareArtifacts(old, now) {
    const result = { files: null, labels: null };
    if (old.layout && now.layout) {
        const entries = layout => {
            const seen = new Map();
            return layout.map(f => {
                const name = `${f.name} (${f.type}${f.compressed ? ', compressed' : ''})`, n = (seen.get(name) ?? 0) + 1;
                seen.set(name, n);
                return { key: n > 1 ? `${name} #${n}` : name, at: f.location, size: f.size, type: f.type };
            });
        };
        const { kept, ...rest } = compareLists(entries(old.layout), entries(now.layout), (a, b) => a.size > 0 && a.type === b.type);
        result.files = { ...rest, moved: kept.filter(([a, b]) => a.at !== b.at), resized: kept.filter(([a, b]) => a.size !== b.size) };
    }
    if (old.labels && now.labels) {
        const entries = labels => Object.entries(labels).map(([key, at]) => ({ key, at: parseInt(at, 16) }));
        const { kept, ...rest } = compareLists(entries(old.labels), entries(now.labels), () => true);
        result.labels = { ...rest, moved: kept.filter(([a, b]) => a.at !== b.at) };
    }
    return result;
}

/** Finds the file that an address belongs to */
function ownerIn(layout = []) {
    const files = layout.filter(f => f.size > 0).sort((a, b) => a.location - b.location);
    return at => {
        let low = 0, high = files.length;
        while (low < high) { const mid = low + high >> 1; if (files[mid].location <= at) low = mid + 1; else high = mid; }
        const file = files[low - 1];
        return file && at < file.location + file.size ? `  in ${file.name}` : '';
    };
}

/** The changes as lines of text by section: `[title, lines]`. Sections without a change are left out. */
export function artifactSections({ files, labels }, old, now) {
    const sections = [], add = (title, list, line) => { if (list.length) sections.push([`${title}: ${list.length}`, list.map(line)]); };
    if (files) {
        const place = e => `${hex(e.at)}, ${e.size} bytes`;
        add('Files renamed', files.renamed, ([a, b]) => `${a.key} -> ${b.key}  ${place(b)}`);
        add('Files new', files.added, e => `${e.key}  ${place(e)}`);
        add('Files gone', files.removed, e => `${e.key}  was at ${place(e)}`);
        add('Files with another size', files.resized, ([a, b]) => `${a.key}  ${a.size} -> ${b.size} bytes`);
        add('Files moved', files.moved, ([a, b]) => `${a.key}  ${hex(a.at)} -> ${hex(b.at)} (${signed(b.at - a.at)})`);
    }
    if (labels) {
        const oldOwner = ownerIn(old.layout), owner = ownerIn(now.layout);
        add('Labels renamed', labels.renamed, ([a, b]) => `${a.key} -> ${b.key}  ${hex(b.at)}${owner(b.at)}`);
        add('Labels new', labels.added, e => `${e.key}  ${hex(e.at)}${owner(e.at)}`);
        add('Labels gone', labels.removed, e => `${e.key}  was at ${hex(e.at)}${oldOwner(e.at)}`);
        add('Labels moved', labels.moved, ([a, b]) => `${a.key}  ${hex(a.at)} -> ${hex(b.at)} (${signed(b.at - a.at)})${owner(b.at)}`);
    }
    return sections;
}
