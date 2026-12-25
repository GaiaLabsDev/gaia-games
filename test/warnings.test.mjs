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
