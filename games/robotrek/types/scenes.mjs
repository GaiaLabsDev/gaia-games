/**
 * The scenes of Robotrek: what the commands of its map lists load, what a sprite setup loads, and what a display record
 * tells the PPU. A tool runs the steps; nothing here draws. Plain functions of their arguments, so that they also run in
 * a browser and a worker.
 *
 * A step counts in single tiles, colors and metatiles. The commands count tiles in 16s ($200 bytes) and metatiles in
 * 8s ($40 bytes).
 */
const TILES = 16, METATILES = 8;
/** The first tile for sprites, as the commands count: tiles from here on are not for the background */
const SPRITE_TILES = 32 * TILES;

const numbers = entry => (entry?.parts ?? []).filter(p => typeof p?.value === 'number').map(p => p.value);
const fileOf = entry => entry?.parts?.find(p => typeof p?.location === 'number')?.location;

/**
 * One command of a map list, as core parses it: a name, and parts with a `value` or the `location` of a file.
 * @returns a step, or nothing for an entry that is not a scene command
 */
function step(entry) {
    if (typeof entry?.name !== 'string' || !Array.isArray(entry.parts)) return;
    const n = numbers(entry), file = fileOf(entry);
    switch (entry.name) {
        case 'marker': return { kind: 'label', id: n[0] };
        case 'jump': return { kind: 'jump', id: n[0] };
        case 'branch': return { kind: 'branch', flag: n[0], id: n[1] };
        // The second byte is the screen setup. The first, when not 0, is a marker: the game goes on there when this list has
        // ended (SeekMapMeta), which is where most rooms get their tiles, colors and metatiles from
        case 'state': return { kind: 'display', id: n[1], ...n[0] ? { after: n[0] } : {} };
    }
    if (file === undefined) return;
    switch (entry.name) {
        case 'bitmap': {
            // Bit 7 of the start: the file is not packed
            const load = { kind: 'tiles', file, from: ((n[0] ?? 0) & 0x7F) * TILES, to: (n[1] ?? 0) * TILES, dest: (n[2] ?? 0) * TILES, layers: 0 };
            // A metatile cannot name tiles from 512 on
            if (load.dest >= SPRITE_TILES) { load.aside = true; load.dest -= SPRITE_TILES; }
            return load;
        }
        case 'palette': return { kind: 'palette', file, from: n[0] ?? 0, to: n[1] ?? 0, dest: n[2] ?? 0, layers: 0 };
        case 'tileset': return { kind: 'blocks', file, from: (n[0] ?? 0) * METATILES, to: (n[1] ?? 0) * METATILES, dest: (n[2] ?? 0) * METATILES, layers: n[3] ?? 0 };
        case 'tilemap': return { kind: 'map', file, from: 0, to: 0, dest: 0, layers: n[0] ?? 0 };
    }
}

/**
 * The game sends tiles for sprites in strips of two rows, the halves of 16 x 16 pieces: up to 16 tiles of one row, and
 * as many of the row below. `count` counts the upper ones. After the first strip it goes on at the start of the next two
 * rows.
 * @returns {[number, number, number][]} from, to and destination, in tiles
 */
export function strips(from, dest, count) {
    const out = [];
    const add = (a, b, d) => { const last = out.at(-1); if (last && last[1] === a && last[2] + a - last[0] === d) last[1] = b; else out.push([a, b, d]); };
    while (count > 0) {
        const n = Math.min(count, 16 - from % 16);
        add(from, from + n, dest); add(from + 16, from + 16 + n, dest + 16);
        count -= n; from = (from + 32) & ~31; dest = (dest + 32) & ~31;
    }
    return out;
}

/**
 * A sprite setup: the frames, colors and tiles of one actor. A scene of its own, since a room has many and each may take
 * the place of another. After LoadSpritePalette, LoadSpriteTiles and code_00FE4B of the game: the last one moves the tile
 * numbers and palette rows of the frames to where this setup loads them.
 * @param {string} palettes @param {string} tiles the names of the two lists of files that a setup names by a number
 * @param lists the file locations of the parts that `scenes.lists` names, by name
 * @returns a scene, or nothing for an entry that is not a sprite setup
 */
function setup(palettes, tiles, entry, lists) {
    if (entry?.name !== 'sprite-setup' || !Array.isArray(entry.parts)) return;
    const loads = [];
    let rows, shift = 0;
    for (const part of entry.parts.flat()) {
        const n = numbers(part), named = fileOf(part);
        if (part?.name === 'sprite-spritemap' && named !== undefined) loads.push({ kind: 'sprites', file: named, from: 0, to: 0, dest: 0, layers: 0 });
        if (/^sprite-palette/.test(part?.name) && n.length === 3) {
            // Rows are even numbers; the last word has the row to fill and how many times 16 bytes. A list counts in 3 bytes
            const file = named ?? lists?.[palettes]?.[(n[0] & 0x3F) / 3], from = (n[1] & 0xE) * 8 - (named === undefined ? 0 : (n[0] & 0x3F) * 8);
            // Bit 6: the row it comes from is the one that the frames name
            rows = { to: n[2] >> 9 & 7, ...n[0] & 0x40 && n[1] & 0xE ? { from: n[1] >> 1 & 7 } : {} };
            if (file !== undefined && from >= 0) loads.push({ kind: 'palette', file, from, to: from + (n[2] & 0xFF) * 8, dest: 128 + (n[2] >> 8 & 0xE) * 8, layers: 0 });
        }
        if (/^sprite-tiles/.test(part?.name) && n.length >= 3) {
            const file = named ?? lists?.[tiles]?.[n[3] / 3];
            shift = (n[1] - n[0]) * 2;
            if (file !== undefined) for (const [from, to, dest] of strips(n[0] * 2, n[1] * 2, (n[2] & 0x7F) * 2)) loads.push({ kind: 'tiles', file, from, to, dest, layers: 0, aside: true });
        }
    }
    const sprites = loads.find(l => l.kind === 'sprites');
    if (sprites) { sprites.dest = shift; if (rows) sprites.rows = rows; }
    const at = entry.location ?? 0;
    if (loads.length) return { at, name: `Sprite setup $${at.toString(16).toUpperCase().padStart(6, '0')}`, loads, display: { shifted: false } };
}

/**
 * A record of the screen setups (`bg_setups`, code_048A7F). The table starts with a word for each record, its address. Bytes 0 to 3 are TM, TS, CGWSEL and
 * CGADSUB. Byte 4: bits 0 and 1 set the priority bit on every tile of layer 1, layer 2; bit 7 is clear when layer 2 has
 * its tiles in the second page of 256. Bit 7 of byte 5: the game shows layer 2 on BG1 and layer 1 on BG2.
 * With that bit the game exchanges bits 0 and 1 of the three layer masks before it writes them: in a record they are by
 * layer, as the contract has them.
 * Compared with a run of the US version (2026-12-30): in 57 of 57 rooms, all with that bit, the game writes these values.
 * @param {Uint8Array} rom @param {number} at where the table starts in the ROM @param {number} id the number of the record
 */
function read(rom, at, id) {
    const record = at + (((rom[at + id * 2] | rom[at + id * 2 + 1] << 8) - at) & 0x7FFF), flags = rom[record + 4];
    return {
        shifted: !(flags & 0x80),
        registers: { tm: rom[record], ts: rom[record + 1], cgwsel: rom[record + 2], cgadsub: rom[record + 3] },
        forced: [!!(flags & 1), !!(flags & 2)],
        ...rom[record + 5] & 0x80 && { swapped: true },
    };
}

/** The names that the tables have in each region. The Japanese map has not named them yet */
const TABLES = {
    us: { display: 'bg_setups', palettes: 'sprite_palette_list', tiles: 'sprite_tile_list' },
    jp: { display: 'unk13_list_018000', palettes: 'addr_list_00FD77', tiles: 'addr_list_00FE49' },
};

export const scenes = region => {
    const { display, palettes, tiles } = TABLES[region] ?? TABLES.us;
    return {
        format: 1,
        step,
        setup: (entry, lists) => setup(palettes, tiles, entry, lists),
        /** The lists of files that a sprite setup names by a number */
        lists: [palettes, tiles],
        display: { table: display, read },
        /** Bit 9 of a metatile's tile number says that one cannot walk there. The engine clears it before the word gets to video memory */
        metatile: { tile: 0x1FF, marks: [{ name: 'solid', mask: 0x200 }] },
    };
};
