/**
 * The room maps of Terranigma as a view (core guide 10, "Views").
 *
 *   byte 0, 1   width and height of the map in pages of 16 x 16 cells
 *   then        the cells of the whole map, row by row: a word each, the number of a 16 x 16 pixel metatile (0 to 511)
 *
 * The older Quintet games store the cells page by page, a byte each.
 */
const PAGE = 16;

export const roomMap = {
    /** @param {Uint8Array} data */
    decode(data) {
        const [wide, high] = data, width = wide * PAGE, height = high * PAGE, count = width * height;
        if (data.length !== count * 2 + 2) throw new Error(`room-map: ${wide} x ${high} pages are ${count * 2} bytes, not ${data.length - 2}`);
        const tiles = new Uint16Array(count);
        for (let i = 0; i < count; i++) tiles[i] = data[2 + i * 2] | data[3 + i * 2] << 8;
        return { format: 'tilemap', width, height, cell: { width: 16, height: 16 }, count, tiles };
    },
    encode({ width, height, tiles }) {
        const wide = width / PAGE, high = height / PAGE;
        if (![wide, high].every(n => Number.isInteger(n) && n > 0 && n < 256)) throw new Error(`room-map: a map of ${width} x ${height} cells is not made of whole pages of 16 x 16`);
        const data = new Uint8Array(width * height * 2 + 2);
        data[0] = wide; data[1] = high;
        for (let i = 0; i < width * height; i++) { data[2 + i * 2] = tiles[i] & 0xFF; data[3 + i * 2] = tiles[i] >> 8; }
        return data;
    },
};
