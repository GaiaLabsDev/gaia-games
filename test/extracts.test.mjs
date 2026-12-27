// The checks of the gate read the extract of the byte-exact test. One from before the change must not pass for it (robotrek-F3).
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { extractedDir, extractProblem, extractState, staleExtractNote } from '../scripts/extracts.mjs';

test('an extract stands for the map only when complete, tagged and made by this gate', () => {
    const since = Date.parse('2026-12-27T04:00:00Z'), state = (status, startedAt, mode = 'tagged') => ({ status, mode, startedAt });
    assert.equal(extractProblem(state('complete', '2026-12-27T04:00:01Z'), since), null);
    assert.match(extractProblem(null, since), /missing/);
    assert.match(extractProblem(state('running', '2026-12-27T04:00:01Z'), since), /incomplete .*'running'/);
    assert.match(extractProblem(state('complete', '2026-12-27T04:00:01Z', 'plain'), since), /without address tags/);
    assert.match(extractProblem(state('complete', '2026-12-27T03:59:00Z'), since), /older than this gate .*did not run or failed/);
    assert.match(extractProblem({ status: 'complete', mode: 'tagged' }, since), /older than this gate/);
});

test('the extract of a region is found below GAIA_LOCAL, as gaia-core puts it', t => {
    const root = mkdtempSync(join(tmpdir(), 'gaia-extracts-'));
    t.after(() => rmSync(root, { recursive: true, force: true }));
    const dir = extractedDir(root, 'one', 'jp', { GAIA_LOCAL: 'scratch' });
    assert.equal(dir, join(root, 'scratch', 'one', 'extracted', 'jp'));
    assert.equal(extractState(dir), null);
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, '.extract-state.json'), '{ "status": "complete"');
    assert.equal(extractState(dir).status, 'unreadable');
    writeFileSync(join(dir, '.extract-state.json'), JSON.stringify({ status: 'complete', mode: 'tagged', startedAt: '2026-12-27T04:00:01Z' }));
    assert.equal(extractProblem(extractState(dir), Date.parse('2026-12-27T04:00:00Z')), null);
});

test('a stale extract says why the extraction afresh made none, and what to run (brainlord-F8)', () => {
    const base = { id: 'one', region: 'jp', dir: 'local/one/extracted/jp', problem: 'older than this gate (made 2026-12-27T03:59:00Z)' };
    const failed = staleExtractNote({ ...base, afresh: { ok: false, out: 'Extracting...\nError: Cannot find module \'C:/kit/packages/core/dist/index.mjs\'\n    at load (node:internal)\n' } });
    assert.match(failed, /older than this gate .*; the extraction afresh failed too: Error: Cannot find module .*\(the tools were likely being built while the gate ran\)/);
    assert.match(failed, /Run npm run extract one jp and read its error; when it works, run the gate or npm run commit again$/);
    const plain = staleExtractNote({ ...base, afresh: { ok: false, out: 'Error: ROM not found: BRAINLORD_JP_ROM\n' } });
    assert.match(plain, /failed too: Error: ROM not found: BRAINLORD_JP_ROM\. Run/);
    assert.doesNotMatch(plain, /tools were/);
    assert.match(staleExtractNote({ ...base, afresh: { ok: true, out: 'Extracted to x' } }), /exited without an error but did not make a new one\. Run npm run extract one jp/);
    assert.match(staleExtractNote(base), /^its extract local\/one\/extracted\/jp is older than this gate \(made [^)]*\)\. Run npm run extract one jp/);
});
