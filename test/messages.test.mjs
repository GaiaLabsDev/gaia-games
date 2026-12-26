import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { openMessages, parseMessages } from '../scripts/messages.mjs';
import { sanityGrowth, sanityLine, sanityOf } from '../scripts/sanity.mjs';

test('a message is its entry and the indented text below it', () => {
    const text = '# Messages\n\nHow to answer.\n\n- [ ] M1 (2026-12-25): dead entries\r\n  Do this.\n\n  - and that\n\n- [x] M2 done\n  Old.\n\n## Later\n  not part of M2\n';
    assert.deepEqual(parseMessages(text), [
        { done: false, title: 'M1 (2026-12-25): dead entries', body: 'Do this.\n\n- and that' },
        { done: true, title: 'M2 done', body: 'Old.' },
    ]);
});

test('only open messages are shown, and no file means none', () => {
    const local = mkdtempSync(join(tmpdir(), 'gaia-messages-'));
    try {
        assert.deepEqual(openMessages(local), []);
        mkdirSync(join(local, 'plans')); writeFileSync(join(local, 'plans/messages.md'), '- [x] M1 a\n- [ ] M2 b\n  Text.\n');
        assert.deepEqual(openMessages(local).map(m => m.title), ['M2 b']);
    } finally { rmSync(local, { recursive: true, force: true }); }
});

const report = (hidden, islands) => ({ sanity: { counts: { 'hidden-code': hidden, islands }, bytes: 200, binaryBytes: 50, checks: [{ id: 'hidden-code', level: 'wrong' }, { id: 'islands', level: 'read' }] } });

test('the counts fit on one line, without the checks that found nothing', () => {
    assert.equal(sanityLine(sanityOf(report(0, 3))), 'wrong: none; read: 3 islands; 25.0 % of blocks.json is Binary');
    assert.equal(sanityLine(sanityOf(report(2, 0))), 'wrong: 2 hidden-code; read: none; 25.0 % of blocks.json is Binary');
});

test('only more contradictions than at the last commit are a warning', () => {
    assert.deepEqual(sanityGrowth(sanityOf(report(1, 1)), sanityOf(report(2, 9))), ['hidden-code 1 -> 2']);
    assert.deepEqual(sanityGrowth(sanityOf(report(2, 1)), sanityOf(report(2, 9))), []);
    assert.deepEqual(sanityGrowth(undefined, sanityOf(report(2, 9))), []);
});
