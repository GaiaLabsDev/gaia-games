// The counts of `audit --sanity`, for the gate, `npm run commit` and `npm start`.

/** One line: "wrong: 150 hidden-code, 85 called-hex; read: 1613 islands; 78.2 % Binary". Checks that found nothing are left out */
export function sanityLine(sanity) {
    const of = level => Object.entries(sanity.counts).filter(([id, n]) => n && sanity.levels[id] === level).map(([id, n]) => `${n} ${id}`).join(', ') || 'none';
    return `wrong: ${of('wrong')}; read: ${of('read')}; ${(100 * sanity.binary).toFixed(1)} % of blocks.json is Binary`;
}

/** What `npm run commit` keeps of the JSON report of `audit --sanity` */
export const sanityOf = report => ({
    counts: report.sanity.counts,
    levels: Object.fromEntries(report.sanity.checks.map(c => [c.id, c.level])),
    binary: report.sanity.bytes ? report.sanity.binaryBytes / report.sanity.bytes : 0,
});

/** The checks of level "wrong" whose count went up: [{ id, before, after }]. A check not counted before counts as 0 */
export const wrongGrowth = (before, now) => !before || !now ? [] : Object.entries(now.counts)
    .filter(([id, n]) => now.levels?.[id] === 'wrong' && n > (before.counts?.[id] ?? 0))
    .map(([id, n]) => ({ id, before: before.counts[id] ?? 0, after: n }));

/** The contradictions that a step added: ["hidden-code 150 -> 162"]. Checks of level "read" may grow while a map is made */
export const sanityGrowth = (before, now) => !before ? [] : Object.entries(now.counts)
    .filter(([id, n]) => now.levels[id] === 'wrong' && before.counts[id] !== undefined && n > before.counts[id])
    .map(([id, n]) => `${id} ${before.counts[id]} -> ${n}`);
