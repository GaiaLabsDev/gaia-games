/**
 * The scenes of Illusion of Gaia: what the commands of its scene table (`scene_meta`) load, and what a display preset
 * tells the PPU. A tool runs the steps; nothing here draws. Plain functions of their arguments, so that they also run in
 * a browser and a worker.
 *
 * A step counts in single tiles, colors and metatiles. The commands count tiles in 16s ($200 bytes) and metatiles in
 * 8s ($40 bytes).
 */
const TILES = 16, METATILES = 8;
/** The first tile for sprites, as the commands count: tiles from here on are not for the background */
const SPRITE_TILES = 32 * TILES;

const numbers = entry => entry.parts.filter(p => typeof p?.value === 'number').map(p => p.value);
const fileOf = entry => entry.parts.find(p => typeof p?.location === 'number')?.location;

/**
 * One command of a scene script, as core parses it: a name, and parts with a `value` or the `location` of a file.
 * @returns a step, or nothing for an entry that is not a scene command
 */
function step(entry) {
    if (typeof entry?.name !== 'string' || !Array.isArray(entry.parts)) return;
    const n = numbers(entry), file = fileOf(entry);
    switch (entry.name) {
        case 'label': return { kind: 'label', id: n[0] };
        case 'jump': return { kind: 'jump', id: n[0] };
        case 'branch': return { kind: 'branch', flag: n[0], id: n[1] };
        case 'display-mode': return { kind: 'display', id: n[0] };
    }
    if (file === undefined) return;
    switch (entry.name) {
        // bitmap < start, end, page, @gfx, mode >: mode 0 is the background
        case 'bitmap': {
            // Bit 7 of the start: the file is not packed
            const load = { kind: 'tiles', file, from: ((n[0] ?? 0) & 0x7F) * TILES, to: (n[1] ?? 0) * TILES, dest: (n[2] ?? 0) * TILES, layers: 0 };
            if (n[3]) load.aside = true;
            // A metatile cannot name tiles from 512 on
            else if (load.dest >= SPRITE_TILES) { load.aside = true; load.dest -= SPRITE_TILES; }
            return load;
        }
        case 'palette': return { kind: 'palette', file, from: n[0] ?? 0, to: n[1] ?? 0, dest: n[2] ?? 0, layers: 0 };
        case 'tileset': return { kind: 'blocks', file, from: (n[0] ?? 0) * METATILES, to: (n[1] ?? 0) * METATILES, dest: (n[2] ?? 0) * METATILES, layers: n[3] ?? 0 };
        case 'tilemap': return { kind: 'map', file, from: 0, to: 0, dest: 0, layers: n[0] ?? 0 };
        case 'spritemap': return { kind: 'sprites', file, from: 0, to: 0, dest: 0, layers: 0 };
    }
}

/**
 * A record of `display_preset_table`. The table starts with a word for each record, its address. Bytes 0 to 4 of a record
 * are TM, TS, CGWSEL, CGADSUB and the layer flags: bit 7 clear means that layer 2 has its tiles in the second page of
 * 256, bits 0 and 1 set the priority bit on every tile of layer 1 and layer 2.
 * @param {Uint8Array} rom @param {number} at where the table starts in the ROM @param {number} id the number of the record
 */
function read(rom, at, id) {
    const record = at + (((rom[at + id * 2] | rom[at + id * 2 + 1] << 8) - at) & 0x7FFF), flags = rom[record + 4];
    return {
        shifted: !(flags & 0x80),
        registers: { tm: rom[record], ts: rom[record + 1], cgwsel: rom[record + 2], cgadsub: rom[record + 3] },
        forced: [!!(flags & 1), !!(flags & 2)],
    };
}

export const scenes = {
    format: 1,
    step,
    display: { table: 'display_preset_table', read },
    /** Bit 9 of a metatile's tile number says that one cannot walk there. The engine clears it before the word gets to video memory */
    metatile: { tile: 0x1FF, marks: [{ name: 'solid', mask: 0x200 }] },
};
