import test from 'node:test';
import assert from 'node:assert/strict';
import { answeredRequests, newChanges, parseChanges, parseRequests } from '../scripts/requests.mjs';

const CHANGES = '# Changes\n\n## 2026-12-27 · census\nC.\nRun: c.\n\n## 2026-12-26 · iog-R1, rs1-R3 · blocks\nB.\nRun: b.\n\n## 2026-12-25 · json\nA.\nRun: a.\n';

test('parseRequests reads the id, the done mark and the status tag', () => {
    assert.deepEqual(parseRequests('# R\n- [ ] R1 {built tools/iog-r1 a1b2c3d} `blocks`: a\n  Case: x\n- [x] R2 {declined} b\n- [ ] R3 c').map(r => [r.short, r.done, r.status, r.words, r.title]), [
        ['R1', false, 'built', ['tools/iog-r1', 'a1b2c3d'], '`blocks`: a'],
        ['R2', true, 'declined', [], 'b'],
        ['R3', false, 'open', [], 'c'],
    ]);
});

test('newChanges gives what is above the heading seen at the last commit, all when it is unknown', () => {
    const changes = parseChanges(CHANGES);
    assert.deepEqual(changes.map(c => c.ids), [[], ['iog-R1', 'rs1-R3'], []]);
    assert.deepEqual(newChanges(changes, '2026-12-26 · iog-R1, rs1-R3 · blocks').map(c => c.heading), ['2026-12-27 · census']);
    assert.equal(newChanges(changes, '2026-12-27 · census').length, 0);
    assert.equal(newChanges(changes, null).length, 3);
    assert.equal(newChanges(changes, 'gone').length, 3);
});

test('answeredRequests names the open requests of this game that an entry carries', () => {
    const requests = parseRequests('- [ ] R1 {built tools/iog-r1 abc} a\n- [ ] R2 b\n- [x] R3 c'), changes = parseChanges(CHANGES);
    assert.deepEqual(answeredRequests(requests, changes, 'iog').map(a => [a.request.short, a.change.heading]), [['R1', '2026-12-26 · iog-R1, rs1-R3 · blocks']]);
    assert.deepEqual(answeredRequests(requests, changes, 'rs1'), []);
});
