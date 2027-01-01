// What the sites make from the games (the ROM explorer, the mapper): `buildMaps` of @gaialabs/library writes a module.json for each
// region and bundles each game's code for a browser. A game that loads here and breaks that build is found by the site, days later.
// Skipped where @gaialabs/library is not installed (a checkout linked to a kit build has core and analysis only): `npm install` adds it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import * as core from '@gaialabs/core';

const games = resolve(import.meta.dirname, '../games');
const library = await import('@gaialabs/library/build').catch(() => null);

test('the sites can build every game: a module for each region, and the game code as a browser bundle', { skip: library ? false : '@gaialabs/library is not installed: npm install' }, async () => {
    const dist = mkdtempSync(join(tmpdir(), 'gaia-maps-'));
    try {
        const folders = await library.buildMaps(games, dist, { cwd: resolve(games, '..'), log: () => {} });
        assert.ok(folders.length > 0, 'no game found');
        for (const game of folders) {
            for (const region of game.regions) {
                const path = join(dist, 'maps', game.id, region, 'module.json');
                const files = JSON.parse(readFileSync(path, 'utf-8'));
                assert.ok(!Object.keys(files).some(p => p.startsWith('notes/')), `${game.id} ${region}: the module carries notes`);
                // as the game worker does it: core merges the files of the region and of the one it extends
                const { module } = core.gameModuleFromFiles(files, region);
                assert.ok(Object.keys(module.blocks ?? {}).length > 0, `${game.id} ${region}: the module has no blocks`);
            }
            if (!game.code) continue;
            const code = join(dist, 'maps', game.id, 'code.js');
            assert.ok(existsSync(code) && statSync(code).size > 0, `${game.id}: no code.js`);
            // the bundle stands alone: it imports nothing, so it loads in a worker. Node modules are stubs that throw when called
            const text = readFileSync(code, 'utf-8');
            assert.doesNotMatch(text, /\bfrom\s*["'](?!\.)[^"']+["']|\bimport\s*\(\s*["'](?!\.)/, `${game.id}: code.js still imports a package`);
            await assert.doesNotReject(import(pathToFileURL(code).href), `${game.id}: code.js does not load`);
        }
    } finally {
        rmSync(dist, { recursive: true, force: true });
    }
});
