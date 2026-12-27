// What npm start <game> says to do next: the trend, the numbers, whether a region may be ported, what a request unparks.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closingLine, feedbackLines, layoutLine, nextByNumbers, parkedOn, portGaps, portThresholds, trendLine } from '../scripts/start.mjs';

const entry = (date, mapped, verified, named) => ({ date, stage: 'started', mapped, of: 1000, verified, named, labels: 100 });
const report = (more = {}) => ({ stage: 'started', mapped: { bytes: 960, of: 1000 }, verified: { bytes: 900, disputed: 0 }, traces: ['t.json'], lists: { unreferencedData: [] }, ...more });
const sanity = wrong => ({ counts: { 'hidden-code': wrong, islands: 4 }, levels: { 'hidden-code': 'wrong', islands: 'read' } });

test('the trend spans the last changes, and a flat one says so', () => {
    assert.equal(trendLine([entry('2026-12-20', 500, 100, 10)]), null);
    assert.equal(trendLine([entry('2026-12-20', 500, 100, 10), entry('2026-12-21', 600, 300, 20)]), 'Trend over 1 change(s) since 2026-12-20: Mapped 50.0 -> 60.0, accuracy 20.0 -> 50.0, named 10.0 -> 20.0');
    assert.match(trendLine([entry('2026-12-20', 500, 100, 10), entry('2026-12-21', 500, 100, 10)]), /Flat: try another kind of work/);
});

test('a base region is ready to port at the thresholds of settings.json, and says what is missing', () => {
    const limits = portThresholds({ port: { accuracy: 92 } });
    assert.deepEqual(limits, { mapped: 95, accuracy: 92, disputed: 0, wrong: 0 });
    assert.deepEqual(portGaps(report(), sanity(0), portThresholds(null)), []);
    assert.deepEqual(portGaps(report({ verified: { bytes: 800, disputed: 3 } }), sanity(2), limits), ['accuracy 83.3 % of 92', '3 bytes disputed', '2 wrong in audit --sanity']);
    assert.deepEqual(portGaps(report(), undefined, limits), ['sanity not counted']);
    assert.deepEqual(portGaps(null, null, limits), ['not measured']);
});

test('plan lines that wait for a request are named when it is built; ticked ones are not', () => {
    const plans = [['plans/mapping-plan.md', '- [ ] Item 3 parked on R1 (requests.md)\n- [x] Item 2 parked on R1, done\n- [ ] R12 blocks the join\n- [ ] Read R1 again']];
    assert.deepEqual(parkedOn(plans, 'R1'), ['plans/mapping-plan.md: - [ ] Item 3 parked on R1 (requests.md)']);
});

test('the numbers point at the disputed bytes, a missing trace and the largest missing links', () => {
    const next = nextByNumbers('one', 'us', report({ verified: { bytes: 1, disputed: 5 }, traces: [], lists: { unreferencedData: [{ name: 'table_a', bytes: 900 }, { name: 'b', bytes: 80 }] } }));
    assert.equal(next.length, 3);
    assert.match(next[0], /5 bytes disputed/); assert.match(next[1], /No trace/); assert.match(next[2], /table_a \(900 bytes\), b \(80 bytes\)/);
    assert.deepEqual(nextByNumbers('one', 'us', report()), []);
});

test('database files out of their layout are named with json --format; none, no line', () => {
    assert.equal(layoutLine([], 'iog', 'us'), null);
    assert.equal(layoutLine(undefined, 'iog', 'us'), null);   // a build of analysis without layoutDifferences
    assert.equal(layoutLine([{ file: 'overrides.json', before: 120, after: 40 }], 'iog', 'jp'),
        'Not in their layout: overrides.json (120 -> 40 lines). Before other changes: npm run json -- --format --game=iog --region=jp, then commit that alone');
});

test('the Feedback block lists open entries and the answers of the tools since the last commit', () => {
    const text = '# Feedback\n\n- [ ] F1 (2026-12-20, us, pitfall) `blocks`: lost a label\n  What happened.\n  Kit (2026-12-21, planned): old answer.\n  Kit (2026-12-27, user): passed on.\n- [x] F2 (2026-12-20, all, idea) closed long ago\n  Kit (2026-12-21, noted): x\n- [x] F3 (2026-12-26, jp, concern) closed today\n  Kit (2026-12-27, done): repaired in dev.\n';
    assert.deepEqual(feedbackLines(text, '2026-12-27'), [
        '  F1 pitfall us: `blocks`: lost a label',
        '    Kit (2026-12-27, user): passed on.',
        '  F3 closed, concern jp: closed today',
        '    Kit (2026-12-27, done): repaired in dev.',
    ]);
    assert.equal(feedbackLines(text, null).filter(l => l.startsWith('    Kit')).length, 4);
    assert.deepEqual(feedbackLines('# Feedback\n', '2026-12-27'), []);
});

test('the closing line asks for feedback before stopping, and for concerns with their command', () => {
    const line = closingLine('iog', 0);
    assert.match(line, /Before you stop, and after you took back a change of your own: write feedback, one entry per topic/);
    assert.match(line, /npm run feedback iog -- new concern "<title>" "<what you saw, what you would do>"/);
    assert.match(line, /npm run feedback iog -- note F<n>/);
    assert.match(closingLine('iog', 2), /^Do the messages above first\./);
});
