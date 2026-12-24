// Struct member types of the sound tables (regions/us/structs.json). The sound code reads every number in them high byte first,
// and counts the 32-bit offsets over the upper halves of the banks only ($8000-$FFFF): after $C4:FFFF comes $C5:8000.

const HALF = 0x8000;
const hex = (n) => n.toString(16).toUpperCase().padStart(6, '0');
const isUpper = (location) => (location & HALF) !== 0;
/** Position of a location when only the upper half of every bank is counted */
const upperPosition = (location) => (location >> 16) * HALF + (location & (HALF - 1));
const fromUpperPosition = (position) => (Math.floor(position / HALF) << 16) | HALF | (position & (HALF - 1));
const readBig = (rom, position, size) => {
    let value = 0;
    for (let i = 0; i < size; i++) value = value * 0x100 + rom[position + i];
    return value;
};
const bigBytes = (value, size) => Array.from({ length: size }, (_, i) => Math.floor(value / 2 ** (8 * (size - 1 - i))) & 0xFF);

/**
 * A 16-bit number, high byte first (counts, loop points)
 * @type {import("@gaialabs/core").DbMemberType}
 */
const BigWord = {
    size: 2,
    read: (rom, position) => readBig(rom, position, 2),
    write: (_target, position) => { throw new Error(`BigWord at ${hex(position)} holds a number, not a label`); },
    encode: value => bigBytes(value, 2),
};

/**
 * Offset of a sound section or piece from the start of its table (the header: from the start of the header), 32 bits,
 * counted over upper halves (SoundPackageFind, SoundSendSamples, SoundSendEffects, SoundSendSongs).
 * @type {import("@gaialabs/core").DbMemberType}
 */
const SoundOffset32 = {
    size: 4,
    read: (rom, position, { part }) => {
        if (!isUpper(part.location)) throw new Error(`Sound table at ${hex(part.location)} is not in the upper half of its bank`);
        const offset = readBig(rom, position, 4) | 0;
        return { target: fromUpperPosition(upperPosition(part.location) + offset) };
    },
    write: (target, position, { part }) => {
        if (!isUpper(target.location) || !isUpper(part.location)) {
            throw new Error(`Sound offset at ${hex(position)}: ${hex(target.location)} and its table ${hex(part.location)} must be in upper halves`);
        }
        return bigBytes((upperPosition(target.location) - upperPosition(part.location)) >>> 0, 4);
    },
};

/**
 * Offset of an instrument's zones from the start of the instrument table, 16 bits, added to the table's address as it
 * is (SoundSendInstruments): the zones must come after the table, in the same half of the same bank.
 * @type {import("@gaialabs/core").DbMemberType}
 */
const SoundOffset16 = {
    size: 2,
    target: 'instrument_zone',
    read: (rom, position, { part }) => ({ target: part.location + readBig(rom, position, 2) }),
    write: (target, position, { part }) => {
        const offset = target.location - part.location;
        if (offset < 0 || (target.location & ~(HALF - 1)) !== (part.location & ~(HALF - 1))) {
            throw new Error(`Instrument offset at ${hex(position)}: ${hex(target.location)} must follow its table ${hex(part.location)} in the same half bank`);
        }
        return bigBytes(offset, 2);
    },
};

/**
 * Size of the file that the offset before it in the entry points at, 16 bits (written as the same `!label`)
 * @type {import("@gaialabs/core").DbMemberType}
 */
const SoundSize = {
    size: 2,
    read: (_rom, position, { members }) => {
        const offset = [...members].reverse().find(m => typeof m === 'object');
        if (!offset) throw new Error(`Sound size at ${hex(position)} has no offset before it`);
        return { target: offset.target };
    },
    write: (target, position) => {
        if (target.size === undefined || target.size > 0xFFFF) {
            throw new Error(`Sound size at ${hex(position)}: the label must name a file of at most 65,535 bytes (${target.size ?? 'not a file'})`);
        }
        return bigBytes(target.size, 2);
    },
};

/** The value types of a region; both ROMs store sound the same way */
export default () => ({ BigWord, SoundOffset32, SoundOffset16, SoundSize });
