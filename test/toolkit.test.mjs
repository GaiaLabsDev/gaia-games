// What npm start <game> says of recipes and of the game's own scripts (toolkit proposal, D4 and D5).
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { recipeHeader, recipeList, scriptFiles, toolkitLines } from '../scripts/toolkit.mjs';

test('a recipe header gives what it writes, and one without it counts as writing', () => {
    assert.deepEqual(recipeHeader('-- description: Log DMA\n-- writes: none\n-- frames: 600\nlocal x = 1\n-- writes: memory'), { description: 'Log DMA', writes: 'none' });
    assert.deepEqual(recipeHeader('-- description: Warp\nlocal x = 1'), { description: 'Warp', writes: null });
    assert.equal(recipeList([{ name: 'a', writes: 'none' }, { name: 'b', writes: null }, { name: 'c', writes: 'memory' }, { name: 'd', writes: 'none' }]),
        'a, d (read-only); b (writes: not stated, counts as writing); c (writes memory)');
});

test('scripts are counted without retired/, and those a command replaced are named with it', () => {
    const dir = mkdtempSync(join(tmpdir(), 'toolkit-'));
    try {
        const local = join(dir, 'local/g'), scripts = join(local, 'scripts'), server = join(dir, 'server');
        mkdirSync(join(scripts, 'retired'), { recursive: true });
        mkdirSync(join(scripts, 'analysis'), { recursive: true });
        mkdirSync(join(local, 'mesen/lib/recipes'), { recursive: true });
        mkdirSync(join(server, 'lua/lib/recipes'), { recursive: true });
        for (const f of ['audit-counts.ts', 'show.mjs', 'notes.json', 'retired/note-writer.mjs', 'analysis/disasm.mjs', 'analysis/disasm-spc700.mjs']) writeFileSync(join(scripts, f), '');
        writeFileSync(join(server, 'lua/lib/recipes/dma_census.lua'), '-- description: DMA\n-- writes: none\n');
        writeFileSync(join(local, 'mesen/lib/recipes/g_warp.lua'), '-- description: warp\n-- writes: memory\n');
        assert.deepEqual(scriptFiles(scripts), ['analysis/disasm-spc700.mjs', 'analysis/disasm.mjs', 'audit-counts.ts', 'show.mjs']);
        const lines = toolkitLines({ dll: join(server, 'MesenMcpHost.dll'), local, show: p => p.slice(dir.length + 1).replaceAll('\\', '/') });
        assert.equal(lines[0], 'Recipes of the server: dma_census (read-only)');
        assert.equal(lines[1], 'Recipes of this game (local/g/mesen/lib/recipes): g_warp (writes memory)');
        assert.match(lines[3], /^Your scripts: 4 in local\/g\/scripts \(not counting retired\/\)/);
        assert.deepEqual(lines.slice(5), ['    audit-counts.ts -> npm run audit -- --counts', '    analysis/disasm.mjs -> disassemble or trace_code of the Mesen server']);
        assert.match(toolkitLines({ dll: 'C:/Tools/GaiaMesen-MCP-<version>/x.dll', local })[0], /not found; list_recipes/);
    } finally { rmSync(dir, { recursive: true, force: true }); }
});
