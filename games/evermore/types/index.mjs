/**
 * Code of the Secret of Evermore map: its member types and its compression codec (game.json `code`). A plain ES module without imports, so
 * that it also runs in a browser.
 *
 * EvermoreResource is the format that ResourceLoad ($8C:988D) reads:
 *
 *   byte 0     the mode: 0 stored, 3 packed (modes 1, 2, 5, 6 have no handler, 4 and 7 are other loaders)
 *   word 1     the size of the output
 *   then       mode 0: the data; mode 3 (ResourceUnpackRing): a bit stream, most significant bit first
 *
 *   1          a literal: the next 8 bits
 *   0          the next 12 bits are P. P = 0 ends the stream: the game reads 16 bits there, but the 4 after P are not
 *              part of the stream (the bytes after the end are those of the next resource). Otherwise 4 bits of
 *              length - 2 (2 to 17) follow, and the copy starts at ring index P - 1
 *
 * Every output byte also goes into a 4 KB ring ($7F:A000-$AFFF), written from index 0 and wrapping. The game does not
 * clear the ring: a copy from a place this stream has not written yet reads what an earlier load left. `expand` reads
 * it as zeros; `compact` never copies from there. `compact` always writes mode 3.
 */

const RING = 0x1000;
const LIMIT = 0x40000;

/** @param {Uint8Array} src @param {number} [at] @param {number} [length] @returns {Uint8Array} */
function expand(src, at = 0, length = src.length - at) {
    const stop = at + length;
    const mode = src[at];
    const size = src[at + 1] | src[at + 2] << 8;
    if (mode === 0) {
        if (at + 3 + size > stop) throw new Error(`EvermoreResource at ${at.toString(16)}: stored data runs past its end`);
        return src.slice(at + 3, at + 3 + size);
    }
    if (mode !== 3) throw new Error(`EvermoreResource at ${at.toString(16)}: mode ${mode} is not a resource the codec knows`);
    let pos = at + 3, bit = 0;
    const readBit = () => {
        if (pos >= stop) throw new Error(`EvermoreResource at ${at.toString(16)}: no end within ${length} bytes`);
        const v = src[pos] >> (7 - bit) & 1;
        if (++bit === 8) { bit = 0; pos++; }
        return v;
    };
    const readBits = n => { let v = 0; for (let i = 0; i < n; i++) v = v << 1 | readBit(); return v; };
    const ring = new Uint8Array(RING);
    let r = 0;
    const out = [];
    for (;;) {
        if (out.length > LIMIT) throw new Error(`EvermoreResource at ${at.toString(16)}: output passes ${LIMIT} bytes`);
        if (readBit()) {
            const b = readBits(8);
            out.push(b); ring[r] = b; r = r + 1 & RING - 1;
            continue;
        }
        const p = readBits(12);
        if (!p) break;
        let s = p - 1;
        for (let n = readBits(4) + 2; n > 0; n--) {
            const b = ring[s]; s = s + 1 & RING - 1;
            out.push(b); ring[r] = b; r = r + 1 & RING - 1;
        }
    }
    return Uint8Array.from(out);
}

/** @param {Uint8Array} data @param {number} [at] @param {number} [length] @returns {Uint8Array} */
function compact(data, at = 0, length = data.length - at) {
    const src = data.subarray(at, at + length);
    if (src.length > 0xFFFF) throw new Error(`EvermoreResource: ${src.length} bytes do not fit the size word`);
    const out = [3, src.length & 0xFF, src.length >> 8];
    let acc = 0, bits = 0;
    const put = (value, n) => {
        for (let i = n - 1; i >= 0; i--) {
            acc = acc << 1 | value >> i & 1;
            if (++bits === 8) { out.push(acc); acc = 0; bits = 0; }
        }
    };
    // Distances stay short of the ring size, so that a copy never reads a byte the same copy overwrites, and the
    // source never is ring index $FFF, which P cannot name
    const MAX_BACK = RING - 18;
    let i = 0;
    while (i < src.length) {
        let best = 0, bestFrom = 0;
        const from = Math.max(0, i - MAX_BACK);
        for (let j = i - 1; j >= from; j--) {
            if ((j & RING - 1) === RING - 1) continue;
            let n = 0;
            while (n < 17 && i + n < src.length && src[j + n] === src[i + n]) n++;
            if (n > best) { best = n; bestFrom = j; if (n === 17) break; }
        }
        if (best >= 2) {
            put(0, 1);
            put(((bestFrom & RING - 1) + 1) << 4 | best - 2, 16);
            i += best;
        } else {
            put(1, 1);
            put(src[i], 8);
            i++;
        }
    }
    put(0, 1);
    put(0, 12);
    if (bits) put(0, 8 - bits);
    return Uint8Array.from(out);
}

/**
 * SpriteMask: the packed form of a sprite tile, as SpriteTileUnpack ($80:96FE) and the 8×8 loader ($80:A4FC) read it.
 * The tile is cut in groups of 8 words; each group is a mask byte (bit n set: word n is zero) and then the words that are
 * not zero, in order. A 16×16 tile (128 bytes) has 8 groups, an 8×8 tile (32 bytes) 2. A word that is zero is always
 * left out, which is how the game's packed tiles are written (checked on all 9,000-odd packed tiles).
 */
function maskExpand(groups) {
    return (src, at = 0) => {
        const out = new Uint8Array(groups * 16);
        let p = at;
        for (let g = 0; g < groups; g++) {
            const m = src[p++];
            for (let b = 0; b < 8; b++) {
                if (m >> b & 1) continue;
                out[g * 16 + b * 2] = src[p++];
                out[g * 16 + b * 2 + 1] = src[p++];
            }
        }
        return out;
    };
}

function maskCompact(groups) {
    return (data, at = 0) => {
        const src = data.subarray(at, at + groups * 16);
        if (src.length !== groups * 16) throw new Error(`SpriteMask: a tile is ${groups * 16} bytes, not ${src.length}`);
        const out = [];
        for (let g = 0; g < groups; g++) {
            let m = 0;
            const words = [];
            for (let b = 0; b < 8; b++) {
                const lo = src[g * 16 + b * 2], hi = src[g * 16 + b * 2 + 1];
                if (lo === 0 && hi === 0) m |= 1 << b; else words.push(lo, hi);
            }
            out.push(m, ...words);
        }
        return Uint8Array.from(out);
    };
}

/**
 * SpriteBundle: a run of sprite tiles that lie back to back, stored as one file. The ROM holds each tile packed
 * (SpriteMask) or stored, and only the tile's directory entry says which (bit 23): the bytes alone do not, since most
 * tiles read validly both ways. So `expand` reads the directory from the ROM it is given (extraction passes the whole
 * ROM) and unpacks every tile; the file holds the tiles unpacked, back to back, as a plain 4bpp tile strip.
 * `compact` packs each tile exactly when that is shorter, which is how the game stores every one of its tiles
 * (checked on all 11,118), so the rebuild gives the same bytes. Directory entries point into the file through
 * rewrites.json (`&bundle+N`): N holds while no tile changes its packed size.
 *
 * @param {{ at: number, count: number, base: number, groups: number }} d the directory: file offset, entries, first
 *   bank of the tiles (file offset >> 16), groups of 8 words per tile
 */
function spriteBundle(d) {
    const size = d.groups * 16, unpack = maskExpand(d.groups), pack = maskCompact(d.groups);
    let starts;
    function directory(rom) {
        if (starts) return starts;
        if (rom.length < d.at + 3 * d.count) throw new Error('SpriteBundle: expand needs the whole ROM, to read the tile directory');
        starts = new Map();
        for (let i = 0; i < d.count; i++) {
            const p = d.at + 3 * i, v = rom[p] | rom[p + 1] << 8 | rom[p + 2] << 16;
            const a = (d.base + (v >> 16 & 0x7f)) << 16 | v & 0xffff;
            // three entries share $D1:0000 (8×8), read once packed and twice stored: the first entry wins, as the
            // one-file-per-tile map had it, and that reading is the one the packing rule gives
            if (!starts.has(a)) starts.set(a, (v & 0x800000) !== 0);
        }
        return starts;
    }
    return () => ({
        alwaysPacked: true,
        expand(src, at = 0, length = src.length - at) {
            const dir = directory(src), out = [];
            let p = at;
            while (p < at + length) {
                if (!dir.has(p)) throw new Error(`SpriteBundle: no directory entry points to ${p.toString(16)}`);
                if (dir.get(p)) {
                    out.push(...unpack(src, p));
                    p += pack(Uint8Array.from(out.slice(-size))).length;
                } else {
                    out.push(...src.subarray(p, p + size));
                    p += size;
                }
            }
            if (p !== at + length) throw new Error(`SpriteBundle: the last tile ends at ${p.toString(16)}, not at ${(at + length).toString(16)}`);
            return Uint8Array.from(out);
        },
        compact(data, at = 0) {
            const src = data.subarray(at), out = [];
            if (src.length % size) throw new Error(`SpriteBundle: ${src.length} bytes are not whole tiles of ${size}`);
            for (let t = 0; t < src.length; t += size) {
                const tile = src.subarray(t, t + size), packed = pack(tile);
                out.push(...(packed.length < size ? packed : tile));
            }
            return Uint8Array.from(out);
        },
    });
}

/**
 * EvermoreText: the packed form of a display text (pointer bit 23 set in the table at $91:D000), read by TextUnpack
 * ($8C:CD84). One code at a time: $00-$3F one byte from TEXT_SINGLES ($91:F3AE); $40-$7F n literal bytes follow;
 * $80-$BF two bytes from TEXT_PAIRS ($91:F32E); $C1-$FF a word of TEXT_WORDS ($91:F3EC offsets into $91:F66C, entry
 * n = code - $C0); $C0 nn a word of TEXT_LONG_WORDS ($91:F46C offsets into $91:F7D5). A 0 byte ends the text, also
 * as the second byte of a pair or the last of a literal run. The tables are copies of the ROM's (expand checks them),
 * so that compact works without the ROM.
 * compact chooses as the game's packer did (checked on all 2,858 packed texts): first the words, left to right, the
 * longest one that starts at each place, but never one that starts right where another word ended; then in each gap
 * between words a pair where the next two bytes are one (not a pair that would end past the gap), else a single, else
 * the byte joins a literal run (at most 63 bytes).
 * The packed form ends with one more 0 byte, after the code that ends the text: the game's packer wrote it after every
 * text, and TextUnpack never reads it.
 */
const TEXT_SINGLES = "20656f74616e726973686c75806479002e6d63678666967770627627496b212c3d540a535957874897413f438b454e524f4642444d50476a71784c934b5f0b92";
const TEXT_PAIRS = "6520207474686f756865742020617320642072650096696e860065722e86616e72206e2080202073206f68617920796f20796f206f6e2069617476656f722077746f20686e64206275203d80803d2066206d617265616e67656e6c6c2063612065736974757273746564616c66202e806c6567202070206720646c2069736d65";
const TEXT_WORDS = (
    "alchemy|and|are|back|can|could|deal|don't|formula|for|from|give|going|good|have|here|ingredients|in|" +
    "is|it|leader|like|little|more|not|of|one|other|right|should|something|some|thanks|that|there|the|" +
    "think|this|to|trade|very|village|volcano|will|with|you're|your|you|Annihilation|Diamond|Eyes|Found|" +
    "Hello|I'll|I'm|It's|Received|Sacred|Thanks|That's|The|You're|You").split("|");
const TEXT_LONG_WORDS = (
    "about|across|adventurer|adventures|adventure|adventuring|after|again|alchemist|allowed|all|already|" +
    "animals|animal|another|anything|any|aren't|armor|around|away|beads|beast|been|before|better|big|" +
    "brother|buddy|business|but|can't|careful|carry|castle|challenger|chessboard|chickens|city|clean|come|" +
    "complete|course|creatures|currencies|dangerous|desert|didn't|dog|down|drawbridge|energy|enough|equip|" +
    "every|evil|exchanged|exchange|exhibition|experiment|explosion|fight|find|fine|formulas|found|friends|" +
    "friend|getting|get|goods|got|great|had|has|haven't|he's|heard|hear|help|his|hope|important|imposter|" +
    "ingredient|interesting|into|invention|items|item|jewels|journey|jungle|just|kingdom|know|later|leave|" +
    "limestone|looking|looks|look|machine|make|many|market|master|meeting|might|much|need|new|nice|north|" +
    "now|offer|only|our|out|over|palace|parts|part|passage|people|perfume|place|powerful|power|pretty|" +
    "probably|protection|purchase|queen|quite|ravine|really|requires|rest|return|rice|river|seen|see|show|" +
    "side|sorry|special|spells|spice|square|statue|stay|strange|sure|take|tapestries|than|that's|them|" +
    "these|they|things|those|thought|through|ticket|time|too|town|treasures|treasure|unequip|unknown|want|" +
    "was|way|we're|welcome|well|were|what|when|where|world|would|you'll|you've|yourself|Amulet|And|Beads|" +
    "Bluegarden|Bronze|Bugmuck|But|Call|Can't|Carltron|Centurian|Coins|Collar|Come|Credits|Don't|Ebon|" +
    "Elizabeth|Evermore|Fire|Formula|Gold|Good|Have|Heart|Helmet|Hey|Horace|I've|Ivor|Jewels|Keep|Let's|" +
    "Limestone|Madronius|Maybe|Nobilia|Now|Omnitopia|Please|Podunk|Sheath|Silver|Sorry|Stick|Stone|Strong|" +
    "Sure|Thank|That|There's|There|They're|They|This|Tiny|Tower|Vipers|We're|We've|Welcome|Well|What's|" +
    "What|Would|You'll|You've").split("|");
function evermoreText() {
    const fromHex = h => Uint8Array.from(h.match(/../g), x => parseInt(x, 16));
    const singles = fromHex(TEXT_SINGLES), pairs = fromHex(TEXT_PAIRS);
    const bytes = s => [...s].map(c => c.charCodeAt(0));
    const words = [...TEXT_WORDS.map((w, i) => ({ code: [0xc1 + i], w: bytes(w) })), ...TEXT_LONG_WORDS.map((w, i) => ({ code: [0xc0, i], w: bytes(w) }))];
    const single = new Map(), pair = new Map();
    for (let i = 63; i >= 0; i--) single.set(singles[i], i);
    for (let i = 63; i >= 0; i--) pair.set(pairs[2 * i] << 8 | pairs[2 * i + 1], i);
    const checked = new WeakSet();
    const check = rom => { if (checked.has(rom)) return; checked.add(rom);
        const same = (at, b) => b.every((x, k) => rom[at + k] === x), r16 = o => rom[o] | rom[o + 1] << 8;
        const ok = same(0x11f3ae, [...singles]) && same(0x11f32e, [...pairs])
            && TEXT_WORDS.every((w, i) => same(0x11f66c + r16(0x11f3ee + 2 * i), [...bytes(w), 0]))
            && TEXT_LONG_WORDS.every((w, i) => same(0x11f7d5 + r16(0x11f46c + 2 * i), [...bytes(w), 0]));
        if (!ok) throw new Error("EvermoreText: the text tables in the ROM differ from the copies in types/index.mjs"); };
    return () => ({
        expand(rom, at) {
            check(rom);
            const out = [];
            for (;;) {
                const d = rom[at++];
                if (d < 0x40) { out.push(singles[d]); if (!singles[d]) return Uint8Array.from(out); }
                else if (d < 0x80) { const n = d & 0x3f; if (!n) throw new Error("EvermoreText: empty literal run");
                    for (let k = 0; k < n; k++) out.push(rom[at++]); if (!out[out.length - 1]) return Uint8Array.from(out); }
                else if (d < 0xc0) { out.push(pairs[2 * (d & 0x3f)], pairs[2 * (d & 0x3f) + 1]); if (!out[out.length - 1]) return Uint8Array.from(out); }
                else out.push(...(d === 0xc0 ? words[63 + rom[at++]] : words[d - 0xc1]).w);
            }
        },
        compact(plain) {
            const s = [...plain], out = [], segs = [];
            let i = 0, gap = [];
            while (i < s.length) {
                let best = null;
                if (s[i] && (gap.length || !segs.length || Array.isArray(segs[segs.length - 1])))
                    for (const w of words) if ((!best || w.w.length > best.w.length) && w.w.every((c, k) => s[i + k] === c)) best = w;
                if (best) { if (gap.length) segs.push(gap); gap = []; segs.push(best); i += best.w.length; } else gap.push(s[i++]);
            }
            if (gap.length) segs.push(gap);
            for (const g of segs) {
                if (!Array.isArray(g)) { out.push(...g.code); continue; }
                let j = 0, lit = [];
                const flush = () => { while (lit.length) { const n = Math.min(lit.length, 63); out.push(0x40 | n, ...lit.splice(0, n)); } };
                while (j < g.length) {
                    const pk = g[j] << 8 | g[j + 1];
                    if (j + 1 < g.length && pair.has(pk)) { flush(); out.push(0x80 | pair.get(pk)); j += 2; }
                    else if (single.has(g[j])) { flush(); out.push(single.get(g[j])); j++; }
                    else lit.push(g[j++]);
                }
                flush();
            }
            out.push(0);  // every packed text in the ROM is followed by one 0 byte that the reader never reaches (2,858 of 2,858)
            return Uint8Array.from(out);
        },
    });
}

/** Compression codecs by name, for `compression` in config.json, files.json and fileTypes.json */
export const compression = {
    // runs of tiles as one file each, the 16×16 tiles of $EC:0000 and the 8×8 tiles of $D8:0000
    SpriteBundle16: spriteBundle({ at: 0x2c0000, count: 4854, base: 0x19, groups: 8 }),
    SpriteBundle8: spriteBundle({ at: 0x180000, count: 6266, base: 0x11, groups: 2 }),
    // the game reads every resource through its header, so there is no form without one
    EvermoreResource: () => ({ alwaysPacked: true, expand, compact }),
    // a tile whose directory entry has bit 23 set is always read packed
    SpriteMask16: () => ({ alwaysPacked: true, expand: maskExpand(8), compact: maskCompact(8) }),
    SpriteMask8: () => ({ alwaysPacked: true, expand: maskExpand(2), compact: maskCompact(2) }),
    // a display text whose pointer has bit 23 set (string type PackedText)
    EvermoreText: evermoreText(),
};

/**
 * ScriptPointer: the 3-byte pointer of the event script tables (`!label`). Scripts lie in the upper halves of the banks
 * from $D2 on: bits 0-14 are the offset in the half, bits 15-23 count upper halves from $D2:8000. Only pinned builds
 * write that count.
 *
 * @returns {import("@gaialabs/core").DbMemberType}
 */
function scriptPointer() {
    const START = 0x128000;
    const decode = value => START + (value & 0x7FFF) + ((value & 0xFF8000) << 1);
    const encode = (location, position) => {
        const delta = location - START;
        const value = (delta >> 16) << 15 | delta & 0x7FFF;
        if (delta < 0 || !(location & 0x8000) || value > 0xFFFFFF || decode(value) !== location) {
            throw new Error(`No script pointer at ${position.toString(16)} can reach ${location.toString(16)}`);
        }
        return value;
    };
    return {
        size: 3,
        target: 'Script',
        read(rom, position) {
            return { target: decode(rom[position] | rom[position + 1] << 8 | rom[position + 2] << 16) };
        },
        write(target, position, context) {
            // Only a pinned build keeps the scripts where the game's count reaches them; other builds write the CPU
            // address, for a VM that is patched to read it
            const value = context.pinned ? encode(target.location, position) : context.address(target.location);
            return [value & 0xFF, value >> 8 & 0xFF, value >> 16 & 0xFF];
        },
    };
}

/**
 * A 3-byte CPU address that keeps the mirror the game wrote: `PointerHigh` in the banks $80-$BF (upper halves only),
 * `PointerLow` in the banks $C0-$FF. The plain `@` pointer type needs a typed target; these give a label to a place
 * inside `Binary` data too. A pointer into the ROM header ($00:FFB0 and up) stays a number.
 *
 * @param {number} base $80 or $C0
 * @returns {import("@gaialabs/core").DbMemberType}
 */
function mirrorPointer(base) {
    return {
        size: 3,
        target: 'Binary',
        read(rom, position) {
            const value = rom[position] | rom[position + 1] << 8 | rom[position + 2] << 16;
            const location = (value >> 16 & 0x3F) << 16 | value & 0xFFFF;
            if (location >= 0xFFB0 && location < 0x10000) return value;
            // A pointer of the other form (an $80 bank in the $C0 table) stays a number, so that it is written back as it was
            if ((value >> 16 & 0xC0) !== base) return value;
            return { target: location };
        },
        write(target, position) {
            const location = target.location;
            if (base === 0x80 && !(location & 0x8000)) {
                throw new Error(`No pointer of the $80 banks at ${position.toString(16)} can reach ${location.toString(16)}`);
            }
            return [location & 0xFF, location >> 8 & 0xFF, (location >> 16 | base) & 0xFF];
        },
        encode: value => [value & 0xFF, value >> 8 & 0xFF, value >> 16 & 0xFF],
    };
}

/**
 * NamePointer: the name of a character record, a 3-byte pointer to a `Text` string in the $C0 banks, or a number: 0
 * (no name) or a work RAM address ($7E:2210 and $7E:2234, the names the player gives Boy and Dog).
 *
 * @returns {import("@gaialabs/core").DbMemberType}
 */
function namePointer() {
    return {
        size: 3,
        target: 'Text',
        read(rom, position) {
            const value = rom[position] | rom[position + 1] << 8 | rom[position + 2] << 16;
            if (value < 0xC00000) return value;
            return { target: value & 0x3FFFFF };
        },
        write(target) {
            const location = target.location;
            return [location & 0xFF, location >> 8 & 0xFF, (location >> 16 | 0xC0) & 0xFF];
        },
        encode: value => [value & 0xFF, value >> 8 & 0xFF, value >> 16 & 0xFF],
    };
}

/**
 * LongPointer: a 3-byte pointer to data in the lower half of a bank $C0-$FF, read as a file offset.
 *
 * @returns {import("@gaialabs/core").DbMemberType}
 */
function longPointer(target = 'Binary') {
    return {
        size: 3,
        ...(target ? { target } : {}),
        read(rom, position) {
            const value = rom[position] | rom[position + 1] << 8 | rom[position + 2] << 16;
            if (value < 0xC00000) return value;
            return { target: value & 0x3FFFFF };
        },
        write(target) {
            const location = target.location;
            return [location & 0xFF, location >> 8 & 0xFF, (location >> 16 | 0xC0) & 0xFF];
        },
        encode: value => [value & 0xFF, value >> 8 & 0xFF, value >> 16 & 0xFF],
    };
}

/**
 * SpriteTilePointer: an entry of sprite_tile_directory ($EC:0000), read by SpriteTileUnpack ($80:96FE).
 * Bits 0-15 the address in a lower half, bits 16-22 the bank counted from $D9, bit 23 set when the tile is packed.
 * Struct variants on bit 23 pick the member type with or without the flag. The 8×8 tiles have a directory of the
 * same form at $D8:0000 (6,266 entries, read at $80:A4FC), with banks counted from $D1 and 32-byte tiles.
 *
 * @param {boolean} packed
 * @returns {import("@gaialabs/core").DbMemberType}
 */
function spriteTilePointer(packed, base = 0x19) {
    return {
        size: 3,
        target: 'Binary',
        read(rom, position) {
            const value = rom[position] | rom[position + 1] << 8 | rom[position + 2] << 16;
            return { target: (base + (value >> 16 & 0x7F)) << 16 | value & 0xFFFF };
        },
        write(target) {
            const location = target.location, bank = (location >> 16) - base;
            if (bank < 0 || bank > 0x7F || location & 0x8000) throw new Error(`sprite tile at ${location.toString(16)} is out of reach`);
            return [location & 0xFF, location >> 8 & 0xFF, bank | (packed ? 0x80 : 0)];
        },
    };
}

/**
 * MapAnimOffset: in a step of a map's tile animation, the offset of its patch from the start of the animation area
 * at the end of the map record (code_10A5D0 adds it to $AA). MapTileAnimOffset: in an entry of a map's animated
 * tiles, the offset of its frames from the start of that block ($A7). Each area is a part of its own, so its start
 * is the part's location.
 *
 * @param {string} target
 * @returns {import("@gaialabs/core").DbMemberType}
 */
function mapAnimOffset(target = 'Binary') {
    return {
        size: 2,
        target,
        read(rom, position, context) {
            return { target: context.part.location + (rom[position] | rom[position + 1] << 8) };
        },
        write(target, position, context) {
            const offset = target.location - context.part.location;
            if (offset < 0 || offset > 0xFFFF) throw new Error(`map animation patch at ${target.location.toString(16)} is out of reach`);
            return [offset & 0xFF, offset >> 8];
        },
    };
}

/**
 * FrameCA-FrameD0: the operand of object opcodes $22-$28 (handler code_108418), the address of a sprite frame in a
 * lower half; the opcode gives the bank ($A8 + opcode, so $CA-$D0).
 *
 * @param {number} bank
 * @returns {import("@gaialabs/core").DbMemberType}
 */
function framePointer(bank) {
    const base = (bank - 0xC0) << 16;
    return {
        size: 2,
        read(rom, position) {
            const value = rom[position] | rom[position + 1] << 8;
            if (value & 0x8000) return value;
            return { target: base | value };
        },
        write(target) {
            const location = target.location;
            if ((location & 0xFF0000) !== base || location & 0x8000) throw new Error(`sprite frame at ${location.toString(16)} is not in bank ${bank.toString(16)}`);
            return [location & 0xFF, location >> 8 & 0xFF];
        },
    };
}

/**
 * ObjectJump: the operand of an object script jump, a 16-bit address in the bank of the script.
 *
 * @returns {import("@gaialabs/core").DbMemberType}
 */
function objectJump() {
    return {
        size: 2,
        target: 'ObjectScript',
        read(rom, position) {
            return { target: (position & 0xFF0000) | rom[position] | rom[position + 1] << 8 };
        },
        write(target, position) {
            const location = target.location;
            if ((location ^ position) & 0xFF0000) throw new Error(`No object script jump at ${position.toString(16)} can reach ${location.toString(16)}`);
            return [location & 0xFF, location >> 8 & 0xFF];
        },
    };
}

/**
 * ScriptBranch: the operand of a script branch, a signed 16-bit distance from the byte after it.
 *
 * @returns {import("@gaialabs/core").DbMemberType}
 */
function scriptBranch() {
    return {
        size: 2,
        target: 'Script',
        read(rom, position) {
            const distance = (rom[position] | rom[position + 1] << 8) << 16 >> 16;
            return { target: position + 2 + distance };
        },
        write(target, position) {
            const distance = target.location - (position + 2);
            if (distance < -0x8000 || distance > 0x7FFF) throw new Error(`No branch at ${position.toString(16)} can reach ${target.location.toString(16)}`);
            return [distance & 0xFF, distance >> 8 & 0xFF];
        },
    };
}

/**
 * ScriptCallBack: the operand of the script opcodes $A6 (a word) and $A5 (a byte, the VM ORs $FF00 into it).
 * code_0CD340 / code_0CD35C add it to the packed script address of the opcode byte (upper halves counted one after
 * another, as ScriptPointer does) and subtract $10000, so the call always goes backwards, by 1 to $10000 bytes.
 *
 * @param {1 | 2} size
 * @returns {import("@gaialabs/core").DbMemberType}
 */
function scriptCallBack(size) {
    const linear = location => (location >> 16) * 0x8000 + (location & 0x7FFF);
    const location = value => (value >> 15) << 16 | 0x8000 | value & 0x7FFF;
    return {
        size,
        target: 'Script',
        read(rom, position) {
            const operand = size === 2 ? rom[position] | rom[position + 1] << 8 : 0xFF00 | rom[position];
            return { target: location(linear(position - 1) + operand - 0x10000) };
        },
        write(target, position) {
            const distance = linear(target.location) - linear(position - 1);
            const lowest = size === 2 ? -0x10000 : -0x100;
            if (!(target.location & 0x8000) || !(position & 0x8000) || distance < lowest || distance > -1) {
                throw new Error(`No script call back at ${position.toString(16)} can reach ${target.location.toString(16)}`);
            }
            const operand = distance + 0x10000;
            return size === 2 ? [operand & 0xFF, operand >> 8] : [operand & 0xFF];
        },
    };
}

/**
 * TextPointer: an entry of the display text table ($91:D000). Bits 0-14 are an offset in the lower half of a bank,
 * bits 15-22 the bank - $C0, bit 23 is set when the text is packed. One member type per form, so that the struct
 * variants of `TextRef` give a plain text and a packed one different target types.
 *
 * @returns {import("@gaialabs/core").DbMemberType}
 */
function textPointer(packed, target) {
    return {
        size: 3,
        target,
        read(rom, position) {
            const value = rom[position] | rom[position + 1] << 8 | rom[position + 2] << 16;
            return { target: (value >> 15 & 0xFF) << 16 | value & 0x7FFF };
        },
        write(target, position) {
            const location = target.location;
            if (location & 0x8000) throw new Error(`No text pointer at ${position.toString(16)} can reach ${location.toString(16)}`);
            const value = (location >> 16) << 15 | location & 0x7FFF | (packed ? 0x800000 : 0);
            return [value & 0xFF, value >> 8 & 0xFF, value >> 16 & 0xFF];
        },
    };
}

/** Number24: a 3-byte number, little-endian (experience totals) */
const number24 = {
    size: 3,
    read: (rom, position) => rom[position] | rom[position + 1] << 8 | rom[position + 2] << 16,
    write: () => { throw new Error('Number24 holds a number, not a label'); },
    encode: value => [value & 0xFF, value >> 8 & 0xFF, value >> 16 & 0xFF],
};

/**
 * SizeOfNext: a 2-byte size word, the length of the file that directly follows it.
 * Map records ($90:8F63) and resource lists read the word, then load the resource
 * right after it with ResourceLoad. Written as `!file`; the rebuild writes the file's size. Also the byte lengths
 * of the two trigger lists of a map record (a part each, R13); a length of 0 (no list) reads as the number 0.
 */
const sizeOfNext = {
    size: 2,
    read: (rom, position) => (rom[position] | rom[position + 1] << 8) === 0 ? 0 : { target: position + 2 },
    write(target, position) {
        if (target.location !== position + 2) throw new Error(`size word at ${position.toString(16)}: its file must follow it`);
        if (target.size === undefined || target.size > 0xFFFF) throw new Error(`size word at ${position.toString(16)}: not a file of at most 65,535 bytes`);
        return [target.size & 0xFF, target.size >> 8];
    },
};

/**
 * fromTable: a value that is an offset into a table that does not hold it (R12, R14), counted from the label `table`
 * in steps of `step` bytes. Text ids of the show-text script opcodes are byte offsets into text_pointer_table, the
 * operand of ScriptA3CallGlobal is an entry number of global_script_table (3 bytes each, code_0CCE5C), map script
 * operands are byte offsets into map_script_table, word +8 of script_area_header is the offset of global_script_table
 * from map_script_table, and binary_0CE6E6 holds the offsets of the two fonts from $C4:0000.
 */
function fromTable(table, size, step = 1) {
    return {
        size,
        read(rom, position, { locationOf }) {
            const value = size === 1 ? rom[position] : rom[position] | rom[position + 1] << 8;
            return { target: locationOf(table) + value * step };
        },
        write(target, position, { locationOf }) {
            const distance = target.location - locationOf(table), value = distance / step;
            if (!Number.isInteger(value) || value < 0 || value >= (size === 1 ? 0x100 : 0x10000)) throw new Error(`offset at ${position.toString(16)}: ${target.location.toString(16)} is no entry of ${table} that the value can name`);
            return size === 1 ? [value] : [value & 0xFF, value >> 8];
        },
    };
}

/** The member types of the game */
export default () => ({
    ScriptPointer: scriptPointer(),
    ScriptBranch: scriptBranch(),
    ScriptCallBack16: scriptCallBack(2),
    ScriptCallBack8: scriptCallBack(1),
    PointerHigh: mirrorPointer(0x80),
    PointerLow: mirrorPointer(0xC0),
    NamePointer: namePointer(),
    Number24: number24,
    LongPointer: longPointer(),
    ObjectScriptPointer: longPointer('ObjectScript'),
    FrameLongPointer: longPointer(null),
    ObjectJump: objectJump(),
    FrameCA: framePointer(0xCA),
    FrameCB: framePointer(0xCB),
    FrameCC: framePointer(0xCC),
    FrameCD: framePointer(0xCD),
    FrameCE: framePointer(0xCE),
    FrameCF: framePointer(0xCF),
    FrameD0: framePointer(0xD0),
    MapAnimOffset: mapAnimOffset(),
    MapTileAnimOffset: mapAnimOffset('MapTileAnimFrame'),
    SpriteTilePointer: spriteTilePointer(false),
    PackedSpriteTilePointer: spriteTilePointer(true),
    SmallSpriteTilePointer: spriteTilePointer(false, 0x11),
    PackedSmallSpriteTilePointer: spriteTilePointer(true, 0x11),
    PlainTextPointer: textPointer(false, 'Text'),
    PackedTextPointer: textPointer(true, 'PackedText'),
    SizeOfNext: sizeOfNext,
    TextId: fromTable('text_pointer_table', 2),
    GlobalScriptIndex: fromTable('global_script_table', 1, 3),
    MapScriptOffset: fromTable('map_script_table', 2),
    FromMapScriptTable: fromTable('map_script_table', 2),
    FontOffset: fromTable('text_font_0', 2),
});
