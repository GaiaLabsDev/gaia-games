#!/usr/bin/env node
// mapping/index.json: which mapping pack (games/<game>/regions/<region>/mapping.json) GaiaMesen downloads for a ROM,
// by the ROM's SHA-1 in game.json. A region that extends another without its own RAM map (mnemonics) shares its pack.
//   npm run mapping:index           write mapping/index.json
//   npm run mapping:index -- --check  fail when it is out of date (CI and the pre-commit hook)
import { existsSync, readdirSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

/** The pack file a region reads, following `extends` while the region does not own its mnemonics or pack */
export function packOf(gamesDir, game, manifest, region) {
    const seen = new Set();
    for (let current = region; current && !seen.has(current); current = manifest.regions?.[current]?.extends) {
        seen.add(current);
        const path = `games/${game}/regions/${current}/mapping.json`;
        if (existsSync(join(gamesDir, '..', path))) return path;
        const own = manifest.regions?.[current]?.own ?? [];
        if (own.includes('mnemonics') || own.includes('mapping')) return null;
    }
    return null;
}

export function buildIndex(dir = root) {
    const packs = {};
    const gamesDir = join(dir, 'games');
    for (const game of readdirSync(gamesDir).sort()) {
        const file = join(gamesDir, game, 'game.json');
        if (!existsSync(file)) continue;
        const manifest = JSON.parse(readFileSync(file, 'utf-8'));
        for (const [region, r] of Object.entries(manifest.regions ?? {})) {
            const path = packOf(gamesDir, game, manifest, region);
            if (!path || !r.sha1) continue;
            const pack = JSON.parse(readFileSync(join(dir, path), 'utf-8'));
            packs[r.sha1.toLowerCase()] = { game, region, path, version: pack.version };
        }
    }
    return { format: 1, packs };
}

const text = index => JSON.stringify(index, null, 2) + '\n';

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
    const out = join(root, 'mapping/index.json');
    const wanted = text(buildIndex());
    if (process.argv.includes('--check')) {
        const have = existsSync(out) ? readFileSync(out, 'utf-8') : '';
        if (have !== wanted) { console.error('mapping/index.json is out of date: run npm run mapping:index'); process.exit(1); }
        console.log('mapping/index.json is up to date');
    } else {
        mkdirSync(dirname(out), { recursive: true });
        writeFileSync(out, wanted);
        console.log(`mapping/index.json: ${Object.keys(JSON.parse(wanted).packs).length} pack(s)`);
    }
}
