/**
 * Code of the Terranigma map: its compression codec and its view codecs (game.json `code`). Plain ES modules without
 * packages, so that they also run in a browser.
 *
 * TerranigmaLZ is the format of the decompressor at $C6:84B9 / $C6:84E1:
 *
 *   byte 0     the number of further chunks (0: one chunk)
 *   word 1     the size of the output, which the loader gives its DMA
 *   then       each chunk: one byte that is always a literal, then items chosen by control bits, read most significant
 *              first from control bytes that come between the data bytes whenever the previous 8 bits are used up;
 *              between chunks 2 bytes the decompressor skips
 *
 *   1          a literal: the next byte
 *   0 0 L L    a short copy: the next byte b; from b - 256 back, L + 2 bytes (2 to 5)
 *   0 1        a long copy: the next word w, big-endian; from (w >> 3) - 8192 back, (w & 7) + 2 bytes (3 to 9); when
 *              w & 7 is 0, a length byte n follows: n + 1 bytes (2 to 256), and n = 0 ends the chunk
 *
 * The game copies through an 8 KB ring ($7E:5000-$6FFF) that it does not clear: a copy from before the start of the
 * output reads what an earlier load left there. `expand` reads it as zeros; `compact` never copies from there, so that
 * its streams do not depend on it. `compact` writes one chunk and the size of the data.
 */
import { roomMap } from './room-map.mjs';

const WINDOW = 0x2000;
const LIMIT = 0x40000;

/** @param {Uint8Array} src @param {number} [at] @param {number} [length] @returns {Uint8Array} */
function expand(src, at = 0, length = src.length - at) {
    const stop = at + length;
    let left = src[at], p = at + 3;
    let out = new Uint8Array(0x4000), size = 0;
    const push = v => {
        if (size === out.length) {
            if (size >= LIMIT) throw new Error(`TerranigmaLZ at ${at.toString(16)}: output passes ${LIMIT} bytes`);
            const grown = new Uint8Array(out.length * 2); grown.set(out); out = grown;
        }
        out[size++] = v;
    };
    for (;;) {
        let bits = 1, ctrl = 0;
        const bit = () => {
            if (--bits === 0) { bits = 8; ctrl = src[p++]; }
            const v = (ctrl >> 7) & 1;
            ctrl = (ctrl << 1) & 0xFF;
            return v;
        };
        push(src[p++]);
        for (;;) {
            if (p >= stop) throw new Error(`TerranigmaLZ at ${at.toString(16)}: no end within ${length} bytes`);
            if (bit()) { push(src[p++]); continue; }
            let back, count;
            if (!bit()) {
                count = ((bit() << 1) | bit()) + 2;
                back = 256 - src[p++];
            } else {
                const w = (src[p] << 8) | src[p + 1];
                p += 2;
                back = WINDOW - (w >> 3);
                count = w & 7;
                if (count) count += 2;
                else {
                    const n = src[p++];
                    if (n === 0) break;
                    count = n + 1;
                }
            }
            for (let i = 0; i < count; i++) { const k = size - back; push(k >= 0 ? out[k] : 0); }
        }
        if (left === 0) break;
        left--;
        p += 2;
    }
    return out.slice(0, size);
}

/** @param {Uint8Array} data @param {number} [at] @param {number} [length] @returns {Uint8Array} */
function compact(data, at = 0, length = data.length - at) {
    data = data.subarray(at, at + length);
    if (data.length === 0 || data.length > 0xFFFF) throw new Error(`TerranigmaLZ holds 1 to 65535 bytes, not ${data.length}`);
    let out = new Uint8Array(length + (length >> 3) + 16), size = 0;
    const push = v => {
        if (size === out.length) { const grown = new Uint8Array(out.length * 2); grown.set(out); out = grown; }
        out[size++] = v;
    };
    let ctrlAt = -1, bits = 0;
    const put = v => {
        if (bits === 0) { ctrlAt = size; push(0); bits = 8; }
        bits--;
        if (v) out[ctrlAt] |= 1 << bits;
    };
    push(0); push(data.length & 0xFF); push(data.length >> 8);
    push(data[0]);
    // hash chains of 2-byte keys, nearest first
    const head = new Int32Array(0x10000).fill(-1);
    const prev = new Int32Array(data.length).fill(-1);
    let added = 0;
    const addUpTo = n => {
        for (; added < n && added + 1 < data.length; added++) {
            const key = (data[added] << 8) | data[added + 1];
            prev[added] = head[key];
            head[key] = added;
        }
    };
    let i = 1;
    while (i < data.length) {
        addUpTo(i);
        let best = 0, back = 0;
        if (i + 1 < data.length) {
            const limit = Math.min(256, data.length - i);
            for (let j = head[(data[i] << 8) | data[i + 1]]; j >= 0 && i - j <= WINDOW; j = prev[j]) {
                let l = 0;
                while (l < limit && data[j + l] === data[i + l]) l++;
                if (l > best) { best = l; back = i - j; if (l === limit) break; }
            }
        }
        const short = best >= 2 && best <= 5 && back <= 256;
        if (best < 2 || (!short && best < 3)) { put(1); push(data[i]); i++; continue; }
        if (short) {
            put(0); put(0); put(((best - 2) >> 1) & 1); put((best - 2) & 1);
            push(256 - back);
        } else {
            put(0); put(1);
            const o = (WINDOW - back) << 3;
            if (best <= 9) { const w = o | (best - 2); push(w >> 8); push(w & 0xFF); }
            else { push(o >> 8); push(o & 0xFF); push(best - 1); }
        }
        i += best;
    }
    put(0); put(1); push(0); push(0); push(0);
    return out.slice(0, size);
}

/** Compression codecs by name, for `compression` in config.json, files.json and fileTypes.json */
export const compression = {
    // the game has no uncompressed form of these streams
    TerranigmaLZ: () => ({ alwaysPacked: true, expand, compact }),
};

/** View codecs by name, for `view` in files.json and fileTypes.json */
export const codecs = { 'room-map': roomMap };

/**
 * The file pointers of the map metadata streams (`!label`), a struct member type, as `MapMetaReadPointer` ($C6:90DB)
 * reads them. The 3 bytes are a count of 32 KB half banks above the stream's own bank (bits 15 and up) and an offset in
 * a half bank (bits 0-14). A stream in the upper half of a bank is read through $80-$BF, one in the lower half through
 * $C0-$FF (the scene table at $06:959C points at them so). Through $C0-$FF, and when the count passes $C0, the offset
 * leads to the lower half of the bank; otherwise to the upper half.
 *
 * Only pinned builds write such a count; other rebuilds write the CPU address, for a loader that is patched to read it.
 *
 * @returns {import("@gaialabs/core").DbMemberType}
 */
function mapMetaPointer() {
    const streamBank = position => ((position & 0x8000) ? 0x80 : 0xC0) | (position >> 16);
    const decode = (value, position) => {
        const from = streamBank(position);
        const bank = from + (value >> 15);
        const upper = from < 0xC0 && bank < 0xC0;
        return (bank & 0x3F) << 16 | (upper ? 0x8000 : 0) | (value & 0x7FFF);
    };
    const encode = (location, position) => {
        const from = streamBank(position);
        const bank = location >> 16;
        const upper = (location & 0x8000) !== 0;
        const count = (upper ? 0x80 | bank : 0xC0 | bank) - from;
        const value = count << 15 | (location & 0x7FFF);
        if (count < 0 || value > 0xFFFFFF || decode(value, position) !== location) {
            throw new Error(`No map metadata pointer at ${position.toString(16)} can reach ${location.toString(16)}`);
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

/** The value types of a region */
export default () => ({ MapMetaPointer: mapMetaPointer() });
