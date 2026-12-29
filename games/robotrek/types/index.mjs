import { roomMap } from './room-map.mjs';

/**
 * The compressed-file pointers of the map lists (`!label`), a struct member type. Bits 0-14 are the offset in a 32 KB
 * half bank; the bits above count half banks from the bank the pointer itself is in. Counts from `span` on, and all
 * counts outside the `base` bank, lead to the lower half of a bank; the others to the upper half.
 *
 * Only pinned builds write such a count; other rebuilds write the CPU address, for a loader that is patched to read it.
 *
 * @param {number} base bank of the main map list
 * @param {number} span number of banks of the ROM
 * @returns {import("@gaialabs/core").DbMemberType}
 */
function mapPointer(base, span) {
    const decode = (value, position) => {
        const from = position >> 16;
        const offset = value & 0x7FFF;
        const count = (value >> 15) + from;
        if (count >= span) return ((count - span) & 0x3F) << 16 | offset;
        return (count & 0x3F) << 16 | (from === base ? 0x8000 : 0) | offset;
    };
    const encode = (location, position) => {
        const from = position >> 16;
        const bank = location >> 16;
        const isUpper = (location & 0x8000) !== 0;
        // Where two counts lead to the same place, the game has the smaller one
        const isDirect = bank >= from && bank < span && isUpper === (from === base);
        const count = (isDirect ? bank : bank + span) - from;
        const value = count << 15 | location & 0x7FFF;
        if (count < 0 || value > 0xFFFFFF || decode(value, position) !== location) {
            throw new Error(`No map list pointer at ${position.toString(16)} can reach ${location.toString(16)}`);
        }
        return value;
    };
    return {
        size: 3,
        target: 'Binary',
        read(rom, position) {
            return { target: decode(rom[position] | rom[position + 1] << 8 | rom[position + 2] << 16, position) };
        },
        write(target, position, context) {
            const value = context.pinned ? encode(target.location, position) : context.address(target.location);
            return [value & 0xFF, value >> 8 & 0xFF, value >> 16 & 0xFF];
        },
    };
}

/** The value types of a region. The main map list is in bank $0D of the US ROM and in bank $0C of the Japanese one. */
export default region => ({ MapPointer: mapPointer(region === 'us' ? 13 : 12, 24) });

/** View codecs by name, for `view` in files.json and fileTypes.json */
export const codecs = { 'room-map': roomMap };

/** What the scene commands load, for tools that show scenes */
export { scenes } from './scenes.mjs';
