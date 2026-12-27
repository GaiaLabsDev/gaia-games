/**
 * The 3-byte pointers of audio_sequence_pointers and audio_sample_pointers (`!label`), a struct member type.
 * SoundRomPointersMap reads a value below $050000 as a CPU address (bank $04 and below) and a value from $050000 up
 * as the file offset plus $28000. The original routine reaches only banks $05-$09 that way (file 0x28000-0x4FFFF);
 * patches/jp/sound_rom_pointers.patch.asm makes it reach every bank, with the same result for the original values.
 * A value of 0 marks an unused entry and stays a number.
 *
 * @returns {import("@gaialabs/core").DbMemberType}
 */
function audioPointer() {
    const BIAS = 0x28000;
    const decode = value => value < 0x050000 ? (value >> 16) << 15 | (value & 0x7FFF) : value - BIAS;
    const encode = (location, position) => {
        if (location < BIAS) return (location >> 15) << 16 | 0x8000 | (location & 0x7FFF);
        if (location + BIAS <= 0x7FFFFF) return location + BIAS;
        throw new Error(`No audio pointer at ${position.toString(16)} can reach ${location.toString(16)}`);
    };
    return {
        size: 3,
        read(rom, position) {
            const value = rom[position] | rom[position + 1] << 8 | rom[position + 2] << 16;
            return value === 0 ? 0 : { target: decode(value) };
        },
        write(target, position) {
            const value = encode(target.location, position);
            return [value & 0xFF, value >> 8 & 0xFF, value >> 16 & 0xFF];
        },
    };
}

/** The value types of a region. */
export default () => ({ AudioPointer: audioPointer() });

const BACKDROP_MAP_SIZE = 0x800;

/**
 * BackdropLZ: the compressed battle backdrop maps of bank $1E, as BackdropMapExpand ($09:C16A) reads them. The output
 * is always $800 bytes (a 32 x 32 map of words). A byte below $20 is a literal; any other byte copies
 * ((bits 0-3) + 1) x 2 bytes from ((byte >> 3) - 2) AND $1E bytes back. No header, no end mark.
 *
 * @param {Uint8Array} src @param {number} [at] @param {number} [length] @returns {Uint8Array}
 */
function backdropExpand(src, at = 0, length = src.length - at) {
    const stop = at + length, out = new Uint8Array(BACKDROP_MAP_SIZE);
    let p = at, size = 0;
    while (size < BACKDROP_MAP_SIZE) {
        if (p >= stop) throw new Error(`BackdropLZ at ${at.toString(16)}: no end within ${length} bytes`);
        const b = src[p++];
        if ((b & 0xE0) === 0) { out[size++] = b; continue; }
        const count = ((b & 0x0F) + 1) * 2, back = ((b >> 3) - 2) & 0x1E;
        if (back === 0 || back > size) throw new Error(`BackdropLZ at ${at.toString(16)}: copy from before the start`);
        for (let i = 0; i < count && size < BACKDROP_MAP_SIZE; i++, size++) out[size] = out[size - back];
    }
    return out;
}

/**
 * The packer of the original data: word by word, the longest copy of whole words (up to 16) from 2 to 28 bytes back,
 * the nearest on a tie, otherwise the two bytes as literals. It gives back the bytes of all six maps of the ROM.
 *
 * @param {Uint8Array} data @param {number} [at] @param {number} [length] @returns {Uint8Array}
 */
function backdropCompact(data, at = 0, length = data.length - at) {
    data = data.subarray(at, at + length);
    if (data.length !== BACKDROP_MAP_SIZE) throw new Error(`BackdropLZ holds ${BACKDROP_MAP_SIZE} bytes, not ${data.length}`);
    const out = [];
    for (let i = 0; i < data.length;) {
        let best = 0, back = 0;
        for (let d = 2; d <= 28 && d <= i; d += 2) {
            let n = 0;
            while (n < 32 && i + n < data.length && data[i + n - d] === data[i + n]) n++;
            n &= ~1;
            if (n > best) { best = n; back = d; }
        }
        if (best >= 2) { out.push(((back + 2) << 3) | (best / 2 - 1)); i += best; continue; }
        for (const v of [data[i], data[i + 1]]) {
            if (v >= 0x20) throw new Error(`BackdropLZ: byte ${v.toString(16)} at ${i.toString(16)} cannot be a literal`);
            out.push(v);
        }
        i += 2;
    }
    return Uint8Array.from(out);
}

/** Compressions of the game by name, for `compression` in files.json and fileTypes.json */
export const compression = {
    // BackdropMapExpand reads nothing else
    BackdropLZ: () => ({ alwaysPacked: true, expand: backdropExpand, compact: backdropCompact }),
};
