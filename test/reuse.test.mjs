// What the gate's compare takes over from its byte-exact test and normal build (scripts/reuse.mjs): only the extract
// and the builds of the map as it is now; anything else makes it extract and build itself, as before.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ARTIFACTS, BUILD_RESULT, TEST_RESULT, dropResult, keepResult, reusable } from '../scripts/reuse.mjs';

/** A region after the test and the normal build of a gate, from the map with input hash `input` */
function region(run) {
    const temp = mkdtempSync(join(tmpdir(), 'gaia-reuse-')), extracted = join(temp, 'extracted'), rebuilt = join(temp, 'rebuilt');
    mkdirSync(extracted); mkdirSync(rebuilt);
    const extract = startedAt => writeFileSync(join(extracted, '.extract-state.json'), JSON.stringify({ status: 'complete', mode: 'tagged', startedAt }));
    extract('2026-12-27T10:00:00.000Z');
    keepResult(rebuilt, TEST_RESULT, extracted, 'a', { passed: true });
    for (const f of ARTIFACTS) writeFileSync(join(rebuilt, f), `${f}\n`);
    keepResult(rebuilt, BUILD_RESULT, extracted, 'a');
    try { run({ extracted, rebuilt, extract }); } finally { rmSync(temp, { recursive: true, force: true }); }
}

test('the same map and extract: compare takes over the result of the test and the artifacts of the build', () => region(({ extracted, rebuilt }) => {
    assert.deepEqual(reusable(rebuilt, extracted, 'a'), { passed: true, artifacts: Object.fromEntries(ARTIFACTS.map(f => [f, `${f}\n`])) });
}));

test('a map, patch or core changed since: compare extracts and builds itself', () => region(({ extracted, rebuilt }) => {
    assert.match(reusable(rebuilt, extracted, 'b').why, /changed since the test or the build/);
}));

test('the region was extracted again since: compare extracts and builds itself', () => region(({ extracted, rebuilt, extract }) => {
    extract('2026-12-27T10:00:05.000Z');
    assert.match(reusable(rebuilt, extracted, 'a').why, /extract was made again/);
}));

test('a step that kept no result, or a build that wrote no artifacts: compare extracts and builds itself', () => region(({ extracted, rebuilt }) => {
    rmSync(join(rebuilt, 'layout.json'));
    assert.match(reusable(rebuilt, extracted, 'a').why, /left no layout\.json/);
    dropResult(rebuilt, BUILD_RESULT);
    assert.match(reusable(rebuilt, extracted, 'a').why, /normal build kept no result/);
    dropResult(rebuilt, TEST_RESULT);
    assert.match(reusable(rebuilt, extracted, 'a').why, /test kept no result/);
}));

test('an extract that is not complete is never taken over', () => region(({ extracted, rebuilt }) => {
    writeFileSync(join(extracted, '.extract-state.json'), JSON.stringify({ status: 'running', startedAt: '2026-12-27T10:00:00.000Z' }));
    assert.match(reusable(rebuilt, extracted, 'a').why, /not complete/);
}));
