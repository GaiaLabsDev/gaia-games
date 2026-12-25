/**
 * Code of the Terranigma map: its compression codec (game.json `code`). A plain ES module without imports, so that it
 * also runs in a browser.
 *
 * TerranigmaLZ is the format of the decompressor at $C6:84B9 / $C6:84E1. The file type's 4-byte header (two words) is
 * kept apart by core; the stream after it is a series of items chosen by control bits, read most significant first
 * from control bytes that come between the data bytes whenever the previous 8 bits are used up:
 *
 *   1          a literal: the next byte
 *   0 0 L L    a short copy: the next byte b; from b - 256 back, L + 2 bytes (2 to 5)
 *   0 1        a long copy: the next word w, big-endian; from (w >> 3) - 8192 back, (w & 7) + 2 bytes (3 to 9); when
 *              w & 7 is 0, a length byte n follows: n + 1 bytes (2 to 256), and n = 0 ends the stream
 *
 * The game copies through an 8 KB window ($7E:5000-$6FFF) that it does not clear: a copy from before the start of the
 * output reads what an earlier stream left there. `expand` reads it as zeros; `compact` never copies from there, so
 * that its streams do not depend on it. Its choices (longest match, nearest offset, a 2-byte match only within 256)
 * give the game's own bytes for few streams; with keepPacked the byte-exact test keeps the original ones.
 */

const WINDOW = 0x2000;

/** @param {Uint8Array} src @param {number} [at] @param {number} [length] @returns {Uint8Array} */
function expand(src, at = 0, length = src.length - at) {
    const stop = at + length;
    let p = at, bits = 0, ctrl = 0;
    let out = new Uint8Array(0x4000), size = 0;
    const push = v => {
        if (size === out.length) { const grown = new Uint8Array(out.length * 2); grown.set(out); out = grown; }
        out[size++] = v;
    };
    const bit = () => {
        if (bits === 0) { ctrl = src[p++]; bits = 8; }
        bits--;
        const v = (ctrl >> 7) & 1;
        ctrl = (ctrl << 1) & 0xFF;
        return v;
    };
    while (p < stop) {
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
    return out.slice(0, size);
}

/** @param {Uint8Array} data @param {number} [at] @param {number} [length] @returns {Uint8Array} */
function compact(data, at = 0, length = data.length - at) {
    data = data.subarray(at, at + length);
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
    let i = 0;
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
