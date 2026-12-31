/**
 * The scenes of Soul Blazer: what the commands of its scene lists load, and what a scene profile tells the PPU. A tool
 * runs the steps; nothing here draws. Plain functions of their arguments, so that they also run in a browser and a worker.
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
 * One command of a scene list, as core parses it: a name, and parts with a `value` or the `location` of a file.
 * @returns a step, or nothing for an entry that is not a scene command
 */
function step(entry) {
    if (typeof entry?.name !== 'string' || !Array.isArray(entry.parts)) return;
    const n = numbers(entry), file = fileOf(entry);
    // One command for three things: below $80 a display profile, below $C0 a jump, else a label
    if (entry.name === 'asset8') return n[0] < 0x80 ? { kind: 'display', id: n[0] } : { kind: n[0] < 0xC0 ? 'jump' : 'label', id: n[0] & 0x3F };
    if (file === undefined) return;
    switch (entry.name) {
        case 'graphics': {
            // Bit 7 of the start: the file is not packed
            const load = { kind: 'tiles', file, from: ((n[0] ?? 0) & 0x7F) * TILES, to: (n[1] ?? 0) * TILES, dest: (n[2] ?? 0) * TILES, layers: 0 };
            // A metatile cannot name tiles from 512 on
            if (load.dest >= SPRITE_TILES) { load.aside = true; load.dest -= SPRITE_TILES; }
            return load;
        }
        case 'palette': return { kind: 'palette', file, from: n[0] ?? 0, to: n[1] ?? 0, dest: n[2] ?? 0, layers: 0 };
        case 'tileset': return { kind: 'blocks', file, from: (n[0] ?? 0) * METATILES, to: (n[1] ?? 0) * METATILES, dest: (n[2] ?? 0) * METATILES, layers: n[3] ?? 0 };
        case 'tilemap': return { kind: 'map', file, from: 0, to: 0, dest: 0, layers: n[0] ?? 0 };
        // The actors take their tiles from the second page of 256
        case 'spritemap': return { kind: 'sprites', file, from: 0, to: 0, dest: 256, layers: 0 };
    }
}

/** Bits 0 and 1 of a layer mask, exchanged */
const exchanged = value => value & ~3 | (value & 1) << 1 | value >> 1 & 1;

/**
 * A record of `SceneProfileList` (ApplySceneProfile). The table starts with a word for each record, its address. Bytes 0 to 3 are TM, TS, CGWSEL and
 * CGADSUB. Byte 4: bits 0 and 1 set the priority bit on every tile of layer 1, layer 2; bit 7 is clear when layer 2 has
 * its tiles in the second page of 256. Bit 7 of byte 5: the game shows layer 2 on BG1 and layer 1 on BG2.
 * The game writes the three layer masks to the registers as they are, and exchanges the two map addresses instead: with
 * that bit the masks are by BG, and are exchanged here to be by layer, as the contract has them.
 * Compared with a run of the US version (2026-12-30): in 83 of 83 scenes, 13 of them with that bit, the game writes these values.
 * @param {Uint8Array} rom @param {number} at where the table starts in the ROM @param {number} id the number of the record
 */
function read(rom, at, id) {
    const record = at + (((rom[at + id * 2] | rom[at + id * 2 + 1] << 8) - at) & 0x7FFF), flags = rom[record + 4];
    const swapped = !!(rom[record + 5] & 0x80), byLayer = value => swapped ? exchanged(value) : value;
    return {
        shifted: !(flags & 0x80),
        registers: { tm: byLayer(rom[record]), ts: byLayer(rom[record + 1]), cgwsel: rom[record + 2], cgadsub: byLayer(rom[record + 3]) },
        forced: [!!(flags & 1), !!(flags & 2)],
        ...swapped && { swapped },
    };
}

/** The Japanese map has not named the list of scene profiles yet */
const TABLES = { us: 'SceneProfileList', jp: 'table_016E13' };

export const scenes = region => ({
    format: 1,
    step,
    display: { table: TABLES[region] ?? TABLES.us, read },
    /** Bit 9 of a metatile's tile number says that one cannot walk there. The engine clears it before the word gets to video memory */
    metatile: { tile: 0x1FF, marks: [{ name: 'solid', mask: 0x200 }] },
});
