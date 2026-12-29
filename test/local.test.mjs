// The local folder of a game: its own Git repository, and the check's warning about owned files a region lacks.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { gameWarnings, localLinks } from '../scripts/check.mjs';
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

test('README and docs that link into local/ or to a path on one computer are a warning, once per game', () => {
    const files = {
        'games/demo/game.json': JSON.stringify({ regions: { us: {} } }),
        'games/demo/README.md': '[map](regions/us/blocks.json) and [docs](docs/a.md)',
        'games/demo/docs/a.md': '[x](../../../local/demo/extracted/us/a.asm) [y](C:/Work/rom.sfc) [ok](https://github.com/x/local-y)',
        'games/demo/docs/b.md': '[z](file:///home/u/a.asm)',
    };
    assert.deepEqual(localLinks(files['games/demo/docs/a.md']), ['../../../local/demo/extracted/us/a.asm', 'C:/Work/rom.sfc']);
    const warnings = gameWarnings('games/demo', p => files[p], new Set(Object.keys(files)));
    assert.equal(warnings.length, 1);
    assert.match(warnings[0], /^games\/demo: 3 link\(s\) in 2 file\(s\) .* such as \.\.\/\.\.\/\.\.\/local\/demo\/extracted\/us\/a\.asm in games\/demo\/docs\/a\.md/);
});
