// What `compare` may take over from the steps of the gate before it, instead of extracting and building once more.
//
// The gate runs the byte-exact test (extract, pinned rebuild) and the normal build of a region, and then `compare`, which
// did both again from the same map. With --keep-result each of the two steps records what it made in
// local/<game>/rebuilt/<region>/: the input hash of the map, patches and gaia-core (truth.mjs inputHash) and the start of
// the extract it used. `compare --reuse` takes the extract, the result of the test and the artifacts of the normal build
// over only when both records name the input of the map as it is now and the extract on disk is the one they used;
// otherwise it extracts and builds as before. `npm run compare` alone never reuses.
import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { extractState } from './extracts.mjs';

export const TEST_RESULT = 'gate-test.json';
export const BUILD_RESULT = 'gate-build.json';
export const ARTIFACTS = ['layout.json', 'master-lookup.json', 'build.json'];

const read = path => { try { return JSON.parse(readFileSync(path, 'utf-8')); } catch { return null; } };

/** Records what a step made from `input` with the extract in `extractedDir`; `fields` holds its result */
export function keepResult(rebuiltDir, file, extractedDir, input, fields = {}) {
    const state = extractState(extractedDir);
    writeFileSync(join(rebuiltDir, file), JSON.stringify({ input, extract: state?.status === 'complete' ? state.startedAt ?? null : null, ...fields }) + '\n');
}

/** Removes a record, so that a step that failed leaves none behind */
export const dropResult = (rebuiltDir, file) => rmSync(join(rebuiltDir, file), { force: true });

/**
 * What compare may take over: { passed, artifacts } (file name -> text), or { why } when it must extract and build
 * itself. `input` is the hash of the map as it is now
 */
export function reusable(rebuiltDir, extractedDir, input) {
    const test = read(join(rebuiltDir, TEST_RESULT)), build = read(join(rebuiltDir, BUILD_RESULT));
    if (!test) return { why: 'the byte-exact test kept no result' };
    if (!build) return { why: 'the normal build kept no result' };
    if (test.input !== input || build.input !== input) return { why: 'the map, the patches or gaia-core changed since the test or the build' };
    const state = extractState(extractedDir);
    if (state?.status !== 'complete' || !state.startedAt) return { why: 'the extract is not complete' };
    if (test.extract !== state.startedAt || build.extract !== state.startedAt) return { why: 'the extract was made again since the test or the build' };
    if (typeof test.passed !== 'boolean') return { why: 'the result of the test is unknown' };
    const missing = ARTIFACTS.filter(f => !existsSync(join(rebuiltDir, f)));
    if (missing.length) return { why: `the normal build left no ${missing.join(', ')}` };
    return { passed: test.passed, artifacts: Object.fromEntries(ARTIFACTS.map(f => [f, readFileSync(join(rebuiltDir, f), 'utf-8')])) };
}
