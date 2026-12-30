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

/**
 * A record of `SceneProfileList`. The table starts with a word for each record, its address. Bit 7 of byte 4 is clear
 * when layer 2 has its tiles in the second page of 256.
 * TODO: the other bytes of a record are not mapped yet. Once they are, return `registers` (TM, TS, CGWSEL, CGADSUB)
 * and `forced` too; until then a tool draws layer 1 over layer 2.
 * @param {Uint8Array} rom @param {number} at where the table starts in the ROM @param {number} id the number of the record
 */
function read(rom, at, id) {
    const record = at + (((rom[at + id * 2] | rom[at + id * 2 + 1] << 8) - at) & 0x7FFF);
    return { shifted: !(rom[record + 4] & 0x80) };
}

/** The Japanese map has no block for the scene profiles yet: its scenes get the display of a scene without one */
export const scenes = region => ({
    format: 1,
    step,
    ...region === 'jp' ? {} : { display: { table: 'SceneProfileList', read } },
    /** Bit 9 of a metatile's tile number says that one cannot walk there. The engine clears it before the word gets to video memory */
    metatile: { tile: 0x1FF, marks: [{ name: 'solid', mask: 0x200 }] },
});
