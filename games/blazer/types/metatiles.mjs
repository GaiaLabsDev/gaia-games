/**
 * The metatiles of Soul Blazer as a view (core guide 10, "Views"): four tile map entries each, top left, top right, bottom left
 * and bottom right, 16 metatiles to a row. The high byte of an entry comes first; `CopyDefsToLayer` swaps the two on the way to
 * work RAM. In a word: vhopppsc cccccccc (flips, priority, palette row, solid, tile number). The solid flag stays in `tiles` as
 * bit 9, as in the views of the other Quintet games, and is not part of the tile number.
 */
const ACROSS = 16, WIDTH = ACROSS * 2;

/** Position in the view of entry `n` */
const place = n => { const block = n >> 2; return (Math.floor(block / ACROSS) * 2 + (n >> 1 & 1)) * WIDTH + block % ACROSS * 2 + (n & 1); };

export const metatiles = {
    /** @param {Uint8Array} data */
    decode(data) {
        const count = data.length >> 1;
        if (!count || data.length % (ACROSS * 8)) throw new Error(`metatiles: ${data.length} bytes are no whole rows of ${ACROSS} metatiles`);
        const tiles = new Uint16Array(count), palettes = new Uint8Array(count), flags = new Uint8Array(count);
        for (let n = 0; n < count; n++) {
            const word = data[n * 2] << 8 | data[n * 2 + 1], at = place(n);
            tiles[at] = word & 0x3FF;
            palettes[at] = word >> 10 & 7;
            flags[at] = word >> 14 | (word >> 13 & 1) << 2;   // 1 left to right, 2 upside down, 4 priority
        }
        return { format: 'tilemap', width: WIDTH, height: count / WIDTH, cell: { width: 8, height: 8 }, count, tiles, palettes, flags };
    },
    encode({ width, count, tiles, palettes, flags }) {
        if (width !== WIDTH || count % (ACROSS * 4)) throw new Error(`metatiles: ${count} cells, ${width} to a row, are no whole rows of ${ACROSS} metatiles`);
        const data = new Uint8Array(count * 2);
        for (let n = 0; n < count; n++) {
            const at = place(n), tile = tiles[at], palette = palettes?.[at] ?? 0, flag = flags?.[at] ?? 0;
            if (tile > 0x3FF || palette > 7) throw new Error(`metatiles: cell ${at} has tile ${tile} and palette ${palette}; they reach to 1023 and 7`);
            data[n * 2] = flag << 6 & 0xC0 | (flag & 4) << 3 | palette << 2 | tile >> 8;
            data[n * 2 + 1] = tile & 0xFF;
        }
        return data;
    },
};
