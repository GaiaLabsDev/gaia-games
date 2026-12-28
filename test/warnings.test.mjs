import test from 'node:test';
import assert from 'node:assert/strict';
import { warningsOf } from '../scripts/warnings.mjs';

test('ordinary output has no warnings', () => {
    assert.deepEqual(warningsOf('analyzeAndResolve started\nPage 008000 matched with 6 files 3 remaining\n  0C8F32: it18_warning_man\n'
        + 'Errors: 0. Warnings: 0. Orphans: 0 (comments 0, part notes 0, block notes 0). Duplicate keys: 0.\nOK\n', ''), []);
});

test('lines marked with ! are warnings', () => {
    assert.deepEqual(warningsOf("Warnings (1):\r\n  ! partNotes bank09 'A': stored in bank09\r\n\r\nOK\r\n"), ["  ! partNotes bank09 'A': stored in bank09"]);
});

test('everything on stderr is a warning, details included', () => {
    assert.deepEqual(warningsOf('ROM: x\n', '\ntransforms.json: 1 transform(s) were not applied\n\n    - boot #0: abc\n'),
        ['transforms.json: 1 transform(s) were not applied', '    - boot #0: abc']);
});

test('files moved from their place are reported', () => {
    assert.deepEqual(warningsOf('Pinned layout: 3 files at their original location, 1 to place\n  moved, their place is taken: a, b\n'), ['  moved, their place is taken: a, b']);
});

import { acceptancesOf, classify, collect, countsLine, countsOf, settle, toolsChangedSince, unsettled, withoutReasons, baselineText } from '../scripts/warnings.mjs';
import { schemaChecker, schemaOf } from '../scripts/check.mjs';
import { resolve } from 'node:path';

test('each warning gets a kind and a key that stays the same from run to run', () => {
    const jump = 'Warning: JMP (abs,X) at 008482 reads a table at 008485 that no type declares: a list of code pointers ...';
    assert.deepEqual(classify(jump, 'byte-exact test'), { kind: 'untyped-jump-table', key: '008485', text: jump.slice(9), step: 'byte-exact test' });
    assert.equal(classify('Warning: ASCIIString byte 00 at 0A1234 has a null slot in its map; written as [00]').key, 'ASCIIString@0A1234');
    assert.equal(classify("  ! partNotes bank09 'FadeIn': stored in bank09 but a/b.asm resolves to bank00").kind, 'note-bank');
    assert.equal(classify("  ! partNotes bank09 'FadeIn': stored in bank09 but a/b.asm resolves to bank00").key, 'FadeIn');
    assert.deepEqual(classify("  ! games/terranigma/regions/jp: owns copdef but has no copdef.json, so it has none (and does not take that of 'eu')"), {
        kind: 'check', key: 'jp:copdef', region: 'jp', step: null, text: "games/terranigma/regions/jp: owns copdef but has no copdef.json, so it has none (and does not take that of 'eu')" });
    assert.equal(classify('your step added contradictions to the map: runs-on 0 -> 2. Settle them').kind, 'contradictions');
    assert.equal(classify('contradictions grew since the last commit, and the tools changed since then (core a -> b): runs-on 0 -> 2, called-hex 1 -> 3. They may').key, 'called-hex,runs-on');
    const other = classify('Warning: something nobody planned for');
    assert.equal(other.kind, 'other');
    assert.match(other.key, /^[0-9a-f]{8}$/);
    assert.equal(classify('  ! something nobody planned for').key, other.key);
});

test('a step that prints a warning twice gives it once; details stay with their warning', () => {
    const jump = 'Warning: JMP (abs,X) at 008482 reads a table at 008485 that no type declares';
    const list = collect([jump, 'transforms.json: 1 transform(s) were not applied', '    - boot #0: abc', jump], 'byte-exact test');
    assert.deepEqual(list.map(w => [w.kind, w.text]), [['untyped-jump-table', jump.slice(9)], ['other', 'transforms.json: 1 transform(s) were not applied | - boot #0: abc']]);
});

const known = (kind, key, status = 'known') => ({ kind, key, text: `${kind} ${key}`, step: 'x', status, reason: 'recorded at the switch', since: '2026-12-28' });
const w = (kind, key) => ({ kind, key, text: `${kind} ${key}`, step: 'x' });

test('a known warning stays, a new one fails, a gone one is fixed, and an accepted one is kept with its reason and date', () => {
    const baseline = { format: 1, game: 'g', region: 'us', tools: { core: 'aaaaaaaa', analysis: 'bbbbbbbb' }, warnings: [known('untyped-jump-table', '008485'), known('note-bank', 'Old')] };
    const s = settle({ id: 'g', region: 'us', baseline, found: [w('untyped-jump-table', '008485'), w('note-bank', 'New'), w('raw-cop', '01ABCD'), w('metrics', 'setback')], accept: new Map([['raw-cop:01ABCD', 'data read as code until R4']]), today: '2026-12-29' });
    assert.deepEqual(s.fresh.map(x => x.key), ['New']);
    assert.deepEqual(s.fixed.map(x => x.key), ['Old']);
    assert.deepEqual(s.ruled.map(x => x.kind), ['metrics']);
    assert.deepEqual(s.next.warnings.map(x => [x.kind, x.key, x.status, x.reason, x.since]), [
        ['raw-cop', '01ABCD', 'accepted', 'data read as code until R4', '2026-12-29'],
        ['untyped-jump-table', '008485', 'known', 'recorded at the switch', '2026-12-28']]);
    assert.deepEqual(unsettled(s.next).map(x => x.key), ['008485']);
});

test('after a change of the tools, or without a baseline, a new warning is recorded and does not fail', () => {
    const tools = { core: 'aaaaaaaa', analysis: 'bbbbbbbb' };
    assert.equal(toolsChangedSince({ tools }, tools), false);
    assert.equal(toolsChangedSince({ tools }, { ...tools, core: 'cccccccc' }), true);
    assert.equal(toolsChangedSince(null, tools), true);
    assert.equal(toolsChangedSince({ tools: null }, tools), true);
    const s = settle({ id: 'g', region: 'us', baseline: null, found: [w('note-bank', 'New')], toolsChanged: true, today: '2026-12-29' });
    assert.deepEqual([s.fresh, s.afterTools.map(x => x.key), s.next.warnings[0].status], [[], ['New'], 'tools']);
    const r = settle({ id: 'g', region: 'us', baseline: null, found: [w('note-bank', 'New')], record: 'recorded at the switch, 2026-12-28, not yet settled' });
    assert.deepEqual([r.recorded.length, r.next.warnings[0].status, r.next.warnings[0].reason], [1, 'known', 'recorded at the switch, 2026-12-28, not yet settled']);
});

test('--accept-warning takes the reason after it, and the reason is no message', () => {
    const argv = ['iog', 'us', '--accept-warning=note-bank:FadeIn', 'the engine never reads it; moved in R7', '--no-compare'];
    assert.deepEqual([...acceptancesOf(argv)], [['note-bank:FadeIn', 'the engine never reads it; moved in R7']]);
    assert.deepEqual(withoutReasons(argv), ['iog', 'us', '--accept-warning=note-bank:FadeIn', '--no-compare']);
    assert.throws(() => acceptancesOf(['--accept-warning=note-bank:FadeIn']), /needs the reason/);
    assert.throws(() => acceptancesOf(['--accept-warning=FadeIn', 'why']), /<kind>:<key>/);
});

test('counts per kind with the change of the total', () => {
    assert.equal(countsLine(countsOf([w('b', '1'), w('a', '1'), w('a', '2')]), { a: 4 }), '2 a, 1 b (-1)');
    assert.equal(countsLine({}, {}), 'none (±0)');
    assert.equal(countsLine({ a: 1 }), '1 a (+1)');
});

test('the baseline file has its own schema', () => {
    assert.equal(schemaOf('metrics/iog/us.warnings.json'), 'metrics-warnings');
    const check = schemaChecker(resolve(import.meta.dirname, '..'));
    const s = settle({ id: 'iog', region: 'us', baseline: null, found: [w('note-bank', 'A')], record: 'r', today: '2026-12-28' });
    assert.deepEqual(check('metrics/iog/us.warnings.json', JSON.parse(baselineText(s.next))), []);
    assert.deepEqual(check('metrics/iog/us.warnings.json', JSON.parse(baselineText({ ...s.next, tools: { core: 'aaaaaaaa', analysis: 'bbbbbbbb' } }))), []);
    assert.notDeepEqual(check('metrics/iog/us.warnings.json', { ...s.next, warnings: [{ kind: 'x', key: 'y' }] }), []);
});

import { warningsLine } from '../scripts/start.mjs';

test('npm start counts the warnings nobody settled', () => {
    assert.equal(warningsLine('iog', 'us', null), null);
    const b = warnings => ({ format: 1, game: 'iog', region: 'us', tools: null, warnings });
    assert.equal(warningsLine('iog', 'us', b([])), 'Warnings at the last commit: none');
    assert.equal(warningsLine('iog', 'us', b([known('a', '1', 'accepted')])), 'Warnings at the last commit: 1, each accepted with a reason');
    assert.match(warningsLine('iog', 'us', b([known('note-bank', '1'), known('note-bank', '2', 'tools'), known('a', '3', 'accepted')])), /^Warnings at the last commit: 2 not settled \(2 note-bank\)\. .*npm run gate iog us/);
});
