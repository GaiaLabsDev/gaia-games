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

test('a mapping pack whose label the map no longer has, or has elsewhere, is a warning', () => {
    const files = {
        'games/demo/game.json': JSON.stringify({ regions: { us: {}, jp: { extends: 'us' } } }),
        'games/demo/regions/us/mnemonics.json': JSON.stringify({ 1604: 'sceneCurrent', 8322738: 'playerHp' }),
        'games/demo/regions/jp/mapping.json': JSON.stringify({ format: 1, version: 1, segments: [{ id: 'scene', label: 'sceneCurrent', ram: '0x0644' }], events: [{ id: 'hit', label: 'playerHp', ram: '$FEB2' }, { id: 'old', label: 'heroHp', ram: 10 }, { id: 'moved', label: 'sceneCurrent', ram: '0x0642' }, { id: 'bare', ram: 5 }] }),
    };
    const warnings = gameWarnings('games/demo', p => files[p], new Set(Object.keys(files)));
    assert.equal(warnings.length, 2);
    assert.match(warnings[0], /mapping\.json: 'old' has the label heroHp, which mnemonics\.json of us does not have/);
    assert.match(warnings[1], /'moved' watches \$642, but sceneCurrent is at \$644/);
});