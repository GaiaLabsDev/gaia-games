/**
 * Code of the Harvest Moon map: its compression codec (game.json `code`). A plain ES module without imports, so that
 * it also runs in a browser.
 *
 * HarvestMoonLZSS is the format of the unpacker at $83:81F8, an LZSS of the classic kind:
 *
 *   dword 0    the size of the output (the unpacker reads the low word; a size of $10000 would read as 0)
 *   then       a flag byte, read lowest bit first, before each group of 8 items
 *   1          a literal: the next byte
 *   0          a copy: two bytes lo, hi; from ring position lo | (hi & $E0) << 3, (hi & $1F) + 3 bytes (3 to 34)
 *
 * The ring holds 2048 bytes, cleared to 0 before each stream, and the first byte goes to position $7DE (2048 - 34).
 * `compact` is the binary-tree encoder that such a format usually comes with (N = 2048, F = 34, threshold 2); it packs
 * every stream the scene records point to back to its original bytes.
 */

const N = 2048, F = 34, THRESHOLD = 2, NIL = N;

/** @param {Uint8Array} src @param {number} [at] @param {number} [length] @returns {Uint8Array} */
function expand(src, at = 0, length = src.length - at) {
    const stop = at + length;
    const size = src[at] | (src[at + 1] << 8) | (src[at + 2] << 16) | (src[at + 3] << 24);
    if (size <= 0 || size > 0x10000) throw new Error(`HarvestMoonLZSS at ${at.toString(16)}: size ${size} is not 1 to 65536`);
    const out = new Uint8Array(size);
    const ring = new Uint8Array(N);
    let r = N - F, p = at + 4, n = 0, flags = 0, bits = 0;
    while (n < size) {
        if (bits === 0) {
            if (p >= stop) throw new Error(`HarvestMoonLZSS at ${at.toString(16)}: no end within ${length} bytes`);
            flags = src[p++]; bits = 8;
        }
        const literal = flags & 1;
        flags >>= 1; bits--;
        if (literal) {
            const b = src[p++];
            out[n++] = b; ring[r] = b; r = (r + 1) & (N - 1);
        } else {
            const lo = src[p++], hi = src[p++];
            let pos = lo | ((hi & 0xE0) << 3);
            const count = (hi & 0x1F) + THRESHOLD + 1;
            for (let k = 0; k < count && n < size; k++) {
                const b = ring[pos];
                out[n++] = b; ring[r] = b;
                r = (r + 1) & (N - 1); pos = (pos + 1) & (N - 1);
            }
        }
        if (p > stop) throw new Error(`HarvestMoonLZSS at ${at.toString(16)}: runs past ${length} bytes`);
    }
    return out;
}

/** @param {Uint8Array} data @param {number} [at] @param {number} [length] @returns {Uint8Array} */
function compact(data, at = 0, length = data.length - at) {
    data = data.subarray(at, at + length);
    if (data.length === 0 || data.length > 0xFFFF) throw new Error(`HarvestMoonLZSS holds 1 to 65535 bytes, not ${data.length}`);
    const text = new Uint8Array(N + F - 1);
    const lson = new Int32Array(N + 1), rson = new Int32Array(N + 257), dad = new Int32Array(N + 1);
    let matchPos = 0, matchLen = 0;
    for (let i = N + 1; i <= N + 256; i++) rson[i] = NIL;
    for (let i = 0; i < N; i++) dad[i] = NIL;
    const insert = (r) => {
        let cmp = 1, p = N + 1 + text[r];
        rson[r] = lson[r] = NIL; matchLen = 0;
        for (;;) {
            if (cmp >= 0) { if (rson[p] !== NIL) p = rson[p]; else { rson[p] = r; dad[r] = p; return; } }
            else { if (lson[p] !== NIL) p = lson[p]; else { lson[p] = r; dad[r] = p; return; } }
            let i;
            for (i = 1; i < F; i++) if ((cmp = text[r + i] - text[p + i]) !== 0) break;
            if (i > matchLen) { matchPos = p; if ((matchLen = i) >= F) break; }
        }
        dad[r] = dad[p]; lson[r] = lson[p]; rson[r] = rson[p];
        dad[lson[p]] = r; dad[rson[p]] = r;
        if (rson[dad[p]] === p) rson[dad[p]] = r; else lson[dad[p]] = r;
        dad[p] = NIL;
    };
    const remove = (p) => {
        let q;
        if (dad[p] === NIL) return;
        if (rson[p] === NIL) q = lson[p];
        else if (lson[p] === NIL) q = rson[p];
        else {
            q = lson[p];
            if (rson[q] !== NIL) {
                do { q = rson[q]; } while (rson[q] !== NIL);
                rson[dad[q]] = lson[q]; dad[lson[q]] = dad[q];
                lson[q] = lson[p]; dad[lson[p]] = q;
            }
            rson[q] = rson[p]; dad[rson[p]] = q;
        }
        dad[q] = dad[p];
        if (rson[dad[p]] === p) rson[dad[p]] = q; else lson[dad[p]] = q;
        dad[p] = NIL;
    };

    const out = [data.length & 0xFF, (data.length >> 8) & 0xFF, 0, 0];
    const code = [0];
    let mask = 1, s = 0, r = N - F, len, inp = 0;
    for (len = 0; len < F && inp < data.length; len++) text[r + len] = data[inp++];
    for (let i = 1; i <= F; i++) insert(r - i);
    insert(r);
    do {
        if (matchLen > len) matchLen = len;
        if (matchLen <= THRESHOLD) { matchLen = 1; code[0] |= mask; code.push(text[r]); }
        else code.push(matchPos & 0xFF, ((matchPos >> 3) & 0xE0) | (matchLen - (THRESHOLD + 1)));
        if ((mask = (mask << 1) & 0xFF) === 0) { out.push(...code); code.length = 1; code[0] = 0; mask = 1; }
        const last = matchLen;
        let i;
        for (i = 0; i < last && inp < data.length; i++) {
            const c = data[inp++];
            remove(s); text[s] = c;
            if (s < F - 1) text[s + N] = c;
            s = (s + 1) & (N - 1); r = (r + 1) & (N - 1);
            insert(r);
        }
        while (i++ < last) { remove(s); s = (s + 1) & (N - 1); r = (r + 1) & (N - 1); if (--len) insert(r); }
    } while (len > 0);
    if (code.length > 1) out.push(...code);
    return Uint8Array.from(out);
}

/** Compression codecs by name, for `compression` in config.json, files.json and fileTypes.json */
export const compression = {
    // the scene loader has no unpacked form of these streams
    HarvestMoonLZSS: () => ({ alwaysPacked: true, expand, compact }),
};
