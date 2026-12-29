// A new game folder must pass the check and the byte-exact test as it is. The ROMs here are made up.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { DbRootUtils, loadGameFolder, testByteExact } from '@gaialabs/core';
import { layoutDifferences } from '@gaialabs/analysis';
import { checkRepository } from '../scripts/check.mjs';
import { newGame, newRegion, readHeader, romFacts, writeFacts } from '../scripts/new.mjs';

const ROOT = resolve(import.meta.dirname, '..');

function madeUpRom(hi, reset = 0x8123) {
    const rom = Buffer.alloc(0x40000), base = hi ? 0xff00 : 0x7f00;
    for (let i = 0; i < rom.length; i++) rom[i] = i * 7 + (i >> 8);
    rom.fill(0, base + 0xb0, base + 0x100);
    if (hi) rom.write('01ABCD', base + 0xb0, 'latin1');   // the extended header, of developer 51 only
    rom.write('MADE UP GAME'.padEnd(21), base + 0xc0, 'latin1');
    rom.set([hi ? 0x31 : 0x20, 2, 8, 3, 1, hi ? 0x33 : 0x12, 0], base + 0xd5);
    rom.writeUInt16LE(reset, base + 0xfc);
    rom.writeUInt16LE(0xffff, base + 0xdc);
    const sum = rom.reduce((n, byte) => n + byte, 0) & 0xffff;
    rom.writeUInt16LE(sum ^ 0xffff, base + 0xdc);
    rom.writeUInt16LE(sum, base + 0xde);
    return rom;
}

for (const hi of [false, true]) test(`a new ${hi ? 'HiROM' : 'LoROM'} game passes the check and the byte-exact test`, async t => {
    const root = mkdtempSync(join(tmpdir(), 'gaia-new-')), rom = madeUpRom(hi), romPath = join(root, 'local', 'rom.bin'), { log } = console;
    t.after(() => { console.log = log; rmSync(root, { recursive: true, force: true }); });
    execFileSync('git', ['init', '-q'], { cwd: root });
    for (const file of ['schema', 'LICENSE', '.gitignore']) cpSync(join(ROOT, file), join(root, file), { recursive: true });
    const { folder } = newGame(root, 'made-up', 'us', rom, { lookup: () => 'free' });
    assert.deepEqual(checkRepository(root).problems, []);
    // npm start asks for json --format when a file is not in its layout: a new region must not need that
    assert.deepEqual(layoutDifferences(join(folder, 'regions/us')), []);
    assert.throws(() => newGame(root, 'made-up', 'us', rom, { lookup: () => 'free' }), /exists already/);
    mkdirSync(join(root, 'local'));
    writeFileSync(romPath, rom);
    console.log = () => {};
    const { module } = await loadGameFolder(folder, 'us'), extracted = join(root, 'local/extracted');
    await DbRootUtils.extractAllContent(DbRootUtils.fromGameModule(module), romPath, extracted);
    assert.equal((await testByteExact(module, { romPath, extractedPath: extracted, outPath: join(root, 'local/out.sfc') })).passed, true);
});

test('a second region takes over from the first, but not its vectors, and passes the byte-exact test', async t => {
    const root = mkdtempSync(join(tmpdir(), 'gaia-new-')), us = madeUpRom(true), jp = madeUpRom(true, 0x9000), romPath = join(root, 'local', 'rom.bin'), { log } = console;
    t.after(() => { console.log = log; rmSync(root, { recursive: true, force: true }); });
    execFileSync('git', ['init', '-q'], { cwd: root });
    for (const file of ['schema', 'LICENSE', '.gitignore']) cpSync(join(ROOT, file), join(root, file), { recursive: true });
    const { folder } = newGame(root, 'made-up', 'us', us, { lookup: () => 'free' }), json = file => JSON.parse(readFileSync(join(folder, file), 'utf-8'));
    // The first region is mapped by now: names in its vectors, and entry points
    writeFileSync(join(folder, 'regions/us/config.json'), JSON.stringify({ ...json('regions/us/config.json'), nativeNmi: 'NmiVector', entryPoints: [{ location: 0xffea, name: 'NmiVector' }] }));
    assert.throws(() => newRegion(root, 'made-up', 'jp', us, 'us'), /this is the ROM of us/);
    assert.throws(() => newRegion(root, 'made-up', 'us', jp), /has the region us already/);
    assert.throws(() => newRegion(root, 'made-up', 'jp', jp, 'eu'), /eu is not a region/);
    newRegion(root, 'made-up', 'jp', jp, 'us');
    assert.deepEqual(layoutDifferences(join(folder, 'regions/jp')), []);
    const { extends: base, rom } = json('game.json').regions.jp, config = json('regions/jp/config.json');
    assert.deepEqual([base, rom], ['us', romFacts(jp)]);
    assert.deepEqual([config.nativeNmi, config.entryPoints, config.emulationReset, 'compression' in config], [0, [], 0x9000, false]);
    assert.deepEqual(checkRepository(root).problems, []);
    mkdirSync(join(root, 'local'));
    writeFileSync(romPath, jp);
    console.log = () => {};
    const { module } = await loadGameFolder(folder, 'jp'), extracted = join(root, 'local/extracted');
    await DbRootUtils.extractAllContent(DbRootUtils.fromGameModule(module), romPath, extracted);
    assert.equal((await testByteExact(module, { romPath, extractedPath: extracted, outPath: join(root, 'local/out.sfc') })).passed, true);
});

test('the facts of a ROM: written next to its SHA-1, again and again, and only for the right ROM', t => {
    const root = mkdtempSync(join(tmpdir(), 'gaia-new-')), rom = madeUpRom(false);
    t.after(() => rmSync(root, { recursive: true, force: true }));
    cpSync(join(ROOT, 'LICENSE'), join(root, 'LICENSE'));
    const { folder } = newGame(root, 'made-up', 'us', rom, { lookup: () => 'free' }), path = join(folder, 'game.json'), manifest = JSON.parse(readFileSync(path, 'utf-8'));
    const facts = manifest.regions.us.rom;
    assert.equal(facts.size, 0x40000);
    assert.equal(facts.checksumMatches, true);
    assert.equal(parseInt(facts.checksum, 16) ^ parseInt(facts.complement, 16), 0xffff);
    delete manifest.regions.us.rom;
    writeFileSync(path, JSON.stringify(manifest, null, 2));
    writeFacts(root, 'made-up', 'us', rom);
    const once = readFileSync(path, 'utf-8');
    writeFacts(root, 'made-up', 'us', rom);
    assert.equal(readFileSync(path, 'utf-8'), once);
    assert.deepEqual(JSON.parse(once).regions.us.rom, facts);
    rom[0]++;
    assert.throws(() => writeFacts(root, 'made-up', 'us', rom), /not the ROM/);
    assert.equal(romFacts(rom).checksumMatches, false);
    // 384 KB: the last 128 KB count twice
    const odd = Buffer.concat([madeUpRom(false), Buffer.alloc(0x20000, 1)]), sum = odd.subarray(0, 0x40000).reduce((n, b) => n + b, 0) + 2 * 0x20000;
    odd.writeUInt16LE(sum & 0xffff, 0x7fde); odd.writeUInt16LE((sum & 0xffff) ^ 0xffff, 0x7fdc);
    assert.equal(romFacts(odd).checksumMatches, true);
});

test('bytes that gaia-core cannot keep are reported', () => {
    const rom = madeUpRom(false);
    assert.equal(readHeader(rom).lost, false);
    rom.fill(0xff, 0x7fb0, 0x7fc0);
    assert.equal(readHeader(rom).lost, true);
});

test('what is not a plain ROM is refused', () => {
    assert.throws(() => readHeader(Buffer.concat([Buffer.alloc(512), madeUpRom(true)])), /copier header/);
    assert.throws(() => readHeader(Buffer.alloc(0x40000)), /no LoROM or HiROM header/);
});
