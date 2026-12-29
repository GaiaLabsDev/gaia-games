import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const DIR = join(import.meta.dirname, '..', '.github', 'workflows');

// scripts/*.mjs import the packages of package.json (release.mjs → metrics.mjs → @gaialabs/analysis): a job that runs one
// without installing them first fails with ERR_MODULE_NOT_FOUND, as the tag job did on 2026-12-29
test('every job that runs a script of scripts/ installs the packages before it', () => {
    const late = [];
    for (const file of readdirSync(DIR).filter(f => f.endsWith('.yml'))) {
        const jobs = readFileSync(join(DIR, file), 'utf-8').split(/\n(?=  [\w-]+:\s*\n)/);
        for (const job of jobs) {
            const name = job.match(/^  ([\w-]+):/)?.[1] ?? '(top)', steps = job.split('\n').filter(l => /^\s+- (run|uses):/.test(l));
            const install = steps.findIndex(l => /npm (install|ci)\b(?!.*--global)/.test(l) && !/--global/.test(l));
            steps.forEach((line, i) => { if (/node scripts\/|npm run /.test(line) && (install < 0 || i < install)) late.push(`${file} ${name}: ${line.trim()}`); });
        }
    }
    assert.deepEqual(late, []);
});
