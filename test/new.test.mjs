// A new game folder must pass the check and the byte-exact test as it is. The ROMs here are made up.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { DbRootUtils, loadGameFolder, testByteExact } from '@gaialabs/core';
import { checkRepository } from '../scripts/check.mjs';
import { newGame, readHeader } from '../scripts/new.mjs';

const ROOT = resolve(import.meta.dirname, '..');

function madeUpRom(hi) {
    const rom = Buffer.alloc(0x40000), base = hi ? 0xff00 : 0x7f00;
    for (let i = 0; i < rom.length; i++) rom[i] = i * 7 + (i >> 8);
    rom.fill(0, base + 0xb0, base + 0x100);
    if (hi) rom.write('01ABCD', base + 0xb0, 'latin1');   // the extended header, of developer 51 only
    rom.write('MADE UP GAME'.padEnd(21), base + 0xc0, 'latin1');
    rom.set([hi ? 0x31 : 0x20, 2, 8, 3, 1, hi ? 0x33 : 0x12, 0], base + 0xd5);
    rom.writeUInt16LE(0x8123, base + 0xfc);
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
    const { folder } = newGame(root, 'made-up', 'us', rom);
    assert.deepEqual(checkRepository(root).problems, []);
    assert.throws(() => newGame(root, 'made-up', 'us', rom), /exists already/);
    mkdirSync(join(root, 'local'));
    writeFileSync(romPath, rom);
    console.log = () => {};
    const { module } = await loadGameFolder(folder, 'us'), extracted = join(root, 'local/extracted');
    await DbRootUtils.extractAllContent(DbRootUtils.fromGameModule(module), romPath, extracted);
    assert.equal((await testByteExact(module, { romPath, extractedPath: extracted, outPath: join(root, 'local/out.sfc') })).passed, true);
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
