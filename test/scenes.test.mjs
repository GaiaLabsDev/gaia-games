// The `scenes` export of a game's code (types/scenes.mjs): what its scene commands load. On made-up commands and records, without a ROM.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import * as core from '@gaialabs/core';
import { strips } from '../games/robotrek/types/scenes.mjs';

const games = resolve(import.meta.dirname, '../games');
const scenesOf = async (game, region) => { const { scenes } = await import(pathToFileURL(join(games, game, 'types/index.mjs')).href); return typeof scenes === 'function' ? scenes(region) : scenes; };
/** A command as core parses it: numbers are values, `{ file }` is the location of a file */
const command = (name, ...parts) => ({ name, parts: parts.map(p => typeof p === 'number' ? { value: p } : { location: p.file }) });
const FILE = { file: 0x123456 };
const load = (kind, from, to, dest, more = {}) => ({ kind, file: FILE.file, from, to, dest, layers: 0, ...more });
/** A table of display records: a word for each record, its address in the bank, then the records */
function table(at, ...records) {
    const rom = new Uint8Array(at + 64);
    let next = at + records.length * 2;
    records.forEach((bytes, i) => { rom[at + i * 2] = next & 0xFF; rom[at + i * 2 + 1] = next >> 8 & 0xFF | 0x80; rom.set(bytes, next); next += bytes.length; });
    return rom;
}

/** Every command name that a game's `step` knows, with what it gives */
const COMMANDS = {
    iog: [
        [command('label', 5), { kind: 'label', id: 5 }],
        [command('jump', 5), { kind: 'jump', id: 5 }],
        [command('branch', 0x21, 5), { kind: 'branch', flag: 0x21, id: 5 }],
        [command('display-mode', 3), { kind: 'display', id: 3 }],
        [command('bitmap', 2, 6, 4, FILE, 0), load('tiles', 32, 96, 64)],
        [command('bitmap', 0x82, 6, 4, FILE, 0), load('tiles', 32, 96, 64)],
        [command('bitmap', 0, 8, 1, FILE, 1), load('tiles', 0, 128, 16, { aside: true })],
        [command('bitmap', 0, 8, 34, FILE, 0), load('tiles', 0, 128, 32, { aside: true })],
        [command('palette', 0, 0x70, 0x10, FILE), load('palette', 0, 0x70, 0x10)],
        [command('tileset', 1, 3, 2, 3, FILE), load('blocks', 8, 24, 16, { layers: 3 })],
        [command('tilemap', 2, FILE), load('map', 0, 0, 0, { layers: 2 })],
        [command('spritemap', 0x1234, 0, FILE), load('sprites', 0, 0, 0)],
    ],
    blazer: [
        [command('asset8', 0x12), { kind: 'display', id: 0x12 }],
        [command('asset8', 0x85), { kind: 'jump', id: 5 }],
        [command('asset8', 0xC5), { kind: 'label', id: 5 }],
        [command('graphics', 2, 6, 4, FILE), load('tiles', 32, 96, 64)],
        [command('graphics', 0x80, 8, 34, FILE), load('tiles', 0, 128, 32, { aside: true })],
        [command('palette', 0, 0x70, 0x10, FILE), load('palette', 0, 0x70, 0x10)],
        [command('tileset', 1, 3, 2, 1, FILE), load('blocks', 8, 24, 16, { layers: 1 })],
        [command('tilemap', 1, FILE), load('map', 0, 0, 0, { layers: 1 })],
        [command('spritemap', 1, 2, 3, FILE), load('sprites', 0, 0, 256)],
    ],
    robotrek: [
        [command('marker', 5), { kind: 'label', id: 5 }],
        [command('jump', 5), { kind: 'jump', id: 5 }],
        [command('branch', 0x21, 5), { kind: 'branch', flag: 0x21, id: 5 }],
        // The first byte is the marker to go on at when the list has ended, the second the screen setup
        [command('state', 3, 9), { kind: 'display', id: 9, after: 3 }],
        [command('state', 0, 9), { kind: 'display', id: 9 }],
        [command('bitmap', 2, 6, 4, FILE), load('tiles', 32, 96, 64)],
        [command('bitmap', 0, 8, 34, FILE), load('tiles', 0, 128, 32, { aside: true })],
        [command('palette', 0, 0x70, 0x10, FILE), load('palette', 0, 0x70, 0x10)],
        [command('tileset', 1, 3, 2, 2, FILE), load('blocks', 8, 24, 16, { layers: 2 })],
        [command('tilemap', 3, FILE), load('map', 0, 0, 0, { layers: 3 })],
    ],
};
/** Commands of the other games, which a game must not know */
const FOREIGN = { iog: ['marker', 'state', 'graphics', 'asset8'], blazer: ['bitmap', 'label', 'jump', 'branch', 'display-mode', 'marker', 'state'], robotrek: ['label', 'display-mode', 'graphics', 'asset8', 'spritemap'] };

test('every game with scenes has the members of the contract', async () => {
    for (const id of readdirSync(games).filter(id => existsSync(join(games, id, 'game.json')))) {
        const manifest = core.readGameManifest(join(games, id));
        if (!manifest.code) continue;
        const module = await import(pathToFileURL(join(games, id, manifest.code)).href);
        if (!module.scenes) continue;
        assert.ok(COMMANDS[id], `${id}: add its commands to this test`);
        for (const region of Object.keys(manifest.regions)) {
            const scenes = typeof module.scenes === 'function' ? module.scenes(region) : module.scenes, where = `${id} ${region}`;
            assert.equal(scenes.format, 1, where);
            assert.equal(typeof scenes.step, 'function', where);
            if (scenes.setup) assert.equal(typeof scenes.setup, 'function', where);
            if (scenes.lists) assert.ok(Array.isArray(scenes.lists) && scenes.lists.every(n => typeof n === 'string'), where);
            if (scenes.display) { assert.equal(typeof scenes.display.table, 'string', where); assert.equal(typeof scenes.display.read, 'function', where); }
            assert.deepEqual(scenes.metatile, { tile: 0x1FF, marks: [{ name: 'solid', mask: 0x200 }] }, where);
            // The tables it names are blocks or parts of the map
            const { module: map } = await core.loadGameFolder(join(games, id), region, { allowCode: true });
            const names = new Set(Object.values(core.DbRootUtils.fromGameModule(map).blocks).flatMap(b => [b.name, ...(b.parts ?? []).map(p => p.name)]));
            for (const name of [scenes.display?.table, ...scenes.lists ?? []].filter(Boolean)) assert.ok(names.has(name), `${where}: the map has no block or part ${name}`);
        }
    }
});

for (const [game, commands] of Object.entries(COMMANDS)) {
    test(`${game}: each scene command gives its step`, async () => {
        const { step } = await scenesOf(game, 'us');
        for (const [entry, expected] of commands) assert.deepEqual(step(entry), expected, `${entry.name} ${JSON.stringify(entry.parts)}`);
    });
    test(`${game}: an entry that is no scene command gives nothing`, async () => {
        const { step, setup } = await scenesOf(game, 'us');
        for (const entry of [undefined, null, 7, 'bitmap', {}, { name: 'bitmap' }, { name: 7, parts: [] }, command('music', 1, 2, FILE), command('no-such-command'), command('__proto__', 1), command('toString', 1),
            command('palette', 1, 2, 3), command('tilemap', 1), ...FOREIGN[game].map(name => command(name, 1, 2, 3, FILE))]) {
            assert.equal(step(entry), undefined, JSON.stringify(entry));
            assert.equal(setup?.(entry, {}), undefined, JSON.stringify(entry));
        }
    });
}

test('iog: a display preset gives the registers, the shift of layer 2 and the forced priority', async () => {
    const { display } = await scenesOf('iog', 'us'), at = 0x18000;
    const rom = table(at, [0x17, 0x02, 0x02, 0x41, 0x01, 9, 9, 9, 9, 9], [0x13, 0x00, 0x00, 0x00, 0x82, 9, 9, 9, 9, 9]);
    assert.equal(display.table, 'display_preset_table');
    assert.deepEqual(display.read(rom, at, 0), { shifted: true, registers: { tm: 0x17, ts: 0x02, cgwsel: 0x02, cgadsub: 0x41 }, forced: [true, false] });
    assert.deepEqual(display.read(rom, at, 1), { shifted: false, registers: { tm: 0x13, ts: 0x00, cgwsel: 0x00, cgadsub: 0x00 }, forced: [false, true] });
});

// Records: TM, TS, CGWSEL, CGADSUB, flags, layout. The third has the bit that puts layer 2 on BG1
const RECORDS = [[0x13, 0x02, 0x02, 0x41, 0x01, 6, 7, 8, 9, 10, 11, 12], [0x11, 0x00, 0x00, 0x00, 0x82, 6, 7, 8, 9, 10, 11, 12], [0x15, 0x02, 0x02, 0x62, 0x00, 0x85, 7, 8, 9, 10, 11, 12]];
const PLAIN = [{ shifted: true, registers: { tm: 0x13, ts: 0x02, cgwsel: 0x02, cgadsub: 0x41 }, forced: [true, false] }, { shifted: false, registers: { tm: 0x11, ts: 0x00, cgwsel: 0x00, cgadsub: 0x00 }, forced: [false, true] }];
for (const [game, region, name, swappedRecord] of [
    // Soul Blazer writes the masks as they are and exchanges the map addresses: by layer, bits 0 and 1 change places
    ['blazer', 'us', 'SceneProfileList', { tm: 0x16, ts: 0x01, cgwsel: 0x02, cgadsub: 0x61 }], ['blazer', 'jp', 'table_016E13', { tm: 0x16, ts: 0x01, cgwsel: 0x02, cgadsub: 0x61 }],
    // Robotrek exchanges the bits itself before it writes them: a record is by layer already
    ['robotrek', 'us', 'bg_setups', { tm: 0x15, ts: 0x02, cgwsel: 0x02, cgadsub: 0x62 }], ['robotrek', 'jp', 'unk13_list_018000', { tm: 0x15, ts: 0x02, cgwsel: 0x02, cgadsub: 0x62 }],
]) test(`${game} ${region}: a display record gives the registers by layer, the shift of layer 2, the forced priority and the swap`, async () => {
    const { display } = await scenesOf(game, region), at = 0x8000, rom = table(at, ...RECORDS);
    assert.equal(display.table, name);
    assert.deepEqual([display.read(rom, at, 0), display.read(rom, at, 1)], PLAIN);
    assert.deepEqual(display.read(rom, at, 2), { shifted: true, registers: swappedRecord, forced: [false, false], swapped: true });
});

test('robotrek: strips of two rows', () => {
    assert.deepEqual(strips(0, 0, 4), [[0, 4, 0], [16, 20, 16]]);
    // Starts in the middle of a row, and goes on at the start of the next two rows
    assert.deepEqual(strips(12, 40, 6), [[12, 16, 40], [28, 32, 56], [32, 34, 64], [48, 50, 80]]);
    // Whole rows that follow each other are one piece
    assert.deepEqual(strips(0, 0, 32), [[0, 64, 0]]);
    assert.deepEqual(strips(0, 0, 0), []);
});

test('robotrek: a sprite setup is a scene of its own', async () => {
    const { setup, lists } = await scenesOf('robotrek', 'us');
    assert.deepEqual(lists, ['sprite_palette_list', 'sprite_tile_list']);
    const part = (name, ...parts) => command(name, ...parts);
    // Frames, colors and tiles named by their files
    const named = { name: 'sprite-setup', location: 0x0ABCDE, parts: [part('sprite-spritemap', { file: 0x100 }, 0, 0), part('sprite-palette', 0x02, { file: 0x200 }, 0x04, 0x0602), part('sprite-tiles', 4, 6, 2, { file: 0x300 })] };
    assert.deepEqual(setup(named, {}), {
        at: 0x0ABCDE, name: 'Sprite setup $0ABCDE', display: { shifted: false },
        loads: [
            { kind: 'sprites', file: 0x100, from: 0, to: 0, dest: 4, layers: 0, rows: { to: 3 } },
            { kind: 'palette', file: 0x200, from: 16, to: 32, dest: 176, layers: 0 },
            { kind: 'tiles', file: 0x300, from: 8, to: 12, dest: 12, layers: 0, aside: true },
            { kind: 'tiles', file: 0x300, from: 24, to: 28, dest: 28, layers: 0, aside: true },
        ],
    });
    // Colors and tiles named by a number into the two lists, which count in 3 bytes
    const listed = { name: 'sprite-setup', location: 0x10, parts: [[part('sprite-spritemap', { file: 0x100 }, 0, 0)], part('sprite-palette-listed', 0xC3, 0x06, 0x0201), part('sprite-tiles-listed', 0, 0, 1, 6)] };
    assert.deepEqual(setup(listed, { sprite_palette_list: [0x500, 0x501], sprite_tile_list: [0x600, 0x601, 0x602] }).loads, [
        { kind: 'sprites', file: 0x100, from: 0, to: 0, dest: 0, layers: 0, rows: { from: 3, to: 1 } },
        { kind: 'palette', file: 0x501, from: 48, to: 56, dest: 144, layers: 0 },
        { kind: 'tiles', file: 0x602, from: 0, to: 2, dest: 0, layers: 0, aside: true },
        { kind: 'tiles', file: 0x602, from: 16, to: 18, dest: 16, layers: 0, aside: true },
    ]);
    // A list that is not there gives no load, and no error
    assert.equal(setup({ name: 'sprite-setup', parts: [part('sprite-palette-listed', 0x83, 0x06, 0x0201)] }, {}), undefined);
    assert.equal(setup({ name: 'sprite-setup', parts: [part('sprite-tiles-listed', 0, 0, 1, 6)] }, undefined), undefined);
});

test('robotrek jp: the tables by the names of its map', async () => {
    const { display, lists, setup } = await scenesOf('robotrek', 'jp');
    assert.equal(display.table, 'unk13_list_018000');
    assert.deepEqual(lists, ['addr_list_00FD77', 'addr_list_00FE49']);
    assert.equal(setup({ name: 'sprite-setup', parts: [command('sprite-tiles-listed', 0, 0, 1, 3)] }, { addr_list_00FE49: [0x600, 0x601] }).loads[0].file, 0x601);
});
