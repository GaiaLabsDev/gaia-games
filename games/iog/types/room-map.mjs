/**
 * The room maps of Illusion of Gaia as a view (core guide 10, "Views").
 *
 *   byte 0, 1   width and height of the map in pages
 *   then        the pages, row by row: 16 x 16 bytes each, a byte is the number of a 16 x 16 pixel metatile
 *
 * Illusion of Gaia, Soul Blazer and Robotrek use the same format. Each game has its own copy, because a game folder must stand alone.
 */
const PAGE = 16, BYTES = PAGE * PAGE;

/** Position in the file of a cell, `pages` to a row */
const place = (x, y, pages) => (Math.floor(y / PAGE) * pages + Math.floor(x / PAGE)) * BYTES + (y % PAGE) * PAGE + x % PAGE;

export const roomMap = {
    /** @param {Uint8Array} data */
    decode(data) {
        const [wide, high] = data, width = wide * PAGE, height = high * PAGE, count = width * height;
        if (data.length !== count + 2) throw new Error(`room-map: ${wide} x ${high} pages are ${count} bytes, not ${data.length - 2}`);
        const tiles = new Uint16Array(count);
        for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) tiles[y * width + x] = data[2 + place(x, y, wide)];
        return { format: 'tilemap', width, height, cell: { width: 16, height: 16 }, count, tiles };
    },
    encode({ width, height, tiles }) {
        const wide = width / PAGE, high = height / PAGE;
        if (![wide, high].every(n => Number.isInteger(n) && n > 0 && n < 256)) throw new Error(`room-map: a map of ${width} x ${height} cells is not made of whole pages of 16 x 16`);
        const data = new Uint8Array(width * height + 2);
        data[0] = wide; data[1] = high;
        for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
            const tile = tiles[y * width + x];
            if (tile > 0xFF) throw new Error(`room-map: metatile ${tile} at ${x}, ${y}; they reach to 255`);
            data[2 + place(x, y, wide)] = tile;
        }
        return data;
    },
};
