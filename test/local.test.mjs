// The local folder of a game: its own Git repository, and the check's warning about owned files a region lacks.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { gameWarnings } from '../scripts/check.mjs';
import { initLocal, localDir, LOCAL_GITIGNORE } from '../scripts/local.mjs';

test('initLocal makes local/<game> a repository once, and follows GAIA_LOCAL', () => {
    const root = mkdtempSync(join(tmpdir(), 'gaia-local-'));
    try {
        assert.equal(initLocal(root, 'demo', {}), true);
        assert.ok(existsSync(join(root, 'local/demo/.git')));
        assert.equal(readFileSync(join(root, 'local/demo/.gitignore'), 'utf-8'), LOCAL_GITIGNORE);
        assert.equal(initLocal(root, 'demo', {}), false);
        assert.equal(localDir(root, 'demo', { GAIA_LOCAL: 'elsewhere' }), join(root, 'elsewhere', 'demo'));
    } finally { rmSync(root, { recursive: true, force: true }); }
});

test('a region that owns a file it does not have is a warning', () => {
    const manifest = { regions: { us: {}, jp: { extends: 'us', own: ['copdef', 'groups'] } } };
    const read = () => JSON.stringify(manifest);
    const warnings = gameWarnings('games/demo', read, new Set(['games/demo/regions/jp/groups.json']));
    assert.equal(warnings.length, 1);
    assert.match(warnings[0], /regions\/jp: owns copdef but has no copdef\.json/);
});
