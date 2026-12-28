// mapping/index.json and the mapping packs GaiaMesen downloads for a ROM.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildIndex } from '../scripts/mapping.mjs';
import { schemaChecker } from '../scripts/check.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

test('mapping/index.json is up to date with the packs', () => {
    assert.deepEqual(JSON.parse(readFileSync(join(root, 'mapping/index.json'), 'utf-8')), buildIndex(root));
});

test('every pack passes the schema and names addresses of its mnemonics', () => {
    const check = schemaChecker(root);
    for (const { path } of Object.values(buildIndex(root).packs)) {
        const pack = JSON.parse(readFileSync(join(root, path), 'utf-8'));
        assert.deepEqual(check(path, pack), [], path);
        const mnemonics = JSON.parse(readFileSync(join(root, dirname(path), 'mnemonics.json'), 'utf-8'));
        for (const entry of [...pack.segments, ...(pack.events ?? []), ...(pack.watches ?? [])]) {
            if (!entry.label) continue;
            const ram = typeof entry.ram === 'number' ? entry.ram : parseInt(entry.ram.replace(/^(0x|\$)/, ''), 16);
            assert.equal(mnemonics[String(ram)], entry.label, `${path}: ${entry.id} is at ${ram}, which is not ${entry.label}`);
        }
    }
});

test('a pack outside work RAM or with an unknown event is refused', () => {
    const check = schemaChecker(root);
    const pack = { format: 1, version: 1, segments: [{ id: 'scene', ram: '0x20000' }], events: [{ id: 'x', ram: 1, when: 'often' }] };
    const problems = check('games/iog/regions/us/mapping.json', pack).join('\n');
    assert.match(problems, /\/segments\/0\/ram/);
    assert.match(problems, /\/events\/0\/when/);
});
