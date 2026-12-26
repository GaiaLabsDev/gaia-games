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
