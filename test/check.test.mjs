// The check must reject what does not belong here, under its own name and under an innocent one.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { checkRepository, contentProblem, pathProblem } from '../scripts/check.mjs';

const ROOT = resolve(import.meta.dirname, '..');
const GAME = 'games/demo', SHA = 'a'.repeat(40);

/** A made-up ROM: only the checksum pair of the header is right */
function fakeRom(skip = 0) {
    const rom = Buffer.alloc(0x80000 + skip, 0x5a);
    rom.fill(0, skip + 0x100, skip + 0x200);
    rom.writeUInt16LE(0x1234, skip + 0xffdc);
    rom.writeUInt16LE(0x1234 ^ 0xffff, skip + 0xffde);
    return rom;
}

function repository(files, run) {
    const root = mkdtempSync(join(tmpdir(), 'gaia-games-'));
    const git = (...args) => execFileSync('git', args, { cwd: root, stdio: 'pipe' });
    const write = (path, data) => {
        mkdirSync(dirname(join(root, path)), { recursive: true });
        writeFileSync(join(root, path), Buffer.isBuffer(data) || typeof data === 'string' ? data : JSON.stringify(data, null, 2));
    };
    try {
        git('init', '-q');
        cpSync(join(ROOT, 'schema'), join(root, 'schema'), { recursive: true });
        cpSync(join(ROOT, '.gitignore'), join(root, '.gitignore'));
        const base = {
            [`${GAME}/game.json`]: { format: 1, id: 'demo', title: 'Demo', version: '0.1.0', regions: { us: { sha1: SHA } }, credits: [] },
            [`${GAME}/package.json`]: { name: '@gaialabs/demo', version: '0.1.0', files: ['regions', 'docs'] },
            [`${GAME}/NOTICE.md`]: '# Notices\n', [`${GAME}/LICENSE`]: 'MIT\n', [`${GAME}/README.md`]: '# Demo\n',
            [`${GAME}/regions/us/config.json`]: { memoryMode: 'Hi' },
        };
        for (const [path, data] of Object.entries({ ...base, ...files })) write(path, data);
        return run({ root, git, write, check: options => checkRepository(root, options).problems });
    } finally { rmSync(root, { recursive: true, force: true }); }
}
/** Lines with the address tags of the extractor */
const tagged = [100, 102, 104].map(n => `  LDA $00 ; {${n}}\n`).join('');
const problemsOf = files => repository(files, r => r.check());

test('a clean game passes', () => assert.deepEqual(problemsOf({}), []));

test('names that are never allowed', () => {
    for (const path of [
        'rom.sfc', `${GAME}/docs/Game.SMC`, `${GAME}/extracted/us/boot.asm`, `${GAME}/rebuilt/x.md`, `${GAME}/payload.zip`, '.env.local', `${GAME}/.env`,
        'local/demo/plans/plan.md', `${GAME}/docs/shot.png`, `${GAME}/docs/song.spc`, `${GAME}/docs/song.wav`, `${GAME}/docs/text.tbl`, `${GAME}/docs/hack.ips`,
        `${GAME}/tools/scan.mjs`, `${GAME}/regions/us/blocks.asm`, `${GAME}/docs/walkthrough.txt`, 'random.md',
    ]) assert.ok(pathProblem(path), path);
});

test('content is recognized under an innocent name', () => {
    const at = data => contentProblem(`${GAME}/docs/notes.md`, Buffer.from(data));
    assert.match(at(fakeRom()), /SNES ROM/);
    assert.match(at(fakeRom(512)), /SNES ROM/);
    assert.match(at([0x89, 0x50, 0x4e, 0x47, 13, 10, 26, 10]), /PNG/);
    assert.match(at([0x50, 0x4b, 3, 4, 0, 0]), /ZIP/);
    assert.match(at('RIFF\0\0\0\0WAVEfmt '), /RIFF/);
    assert.match(at([0xc3, 0x28, 0xff]), /binary/);
    assert.match(at('text\0with a zero'), /binary/);
    assert.match(at(Buffer.alloc(3000, 7).toString('base64')), /encoded data/);
    assert.match(at('A9 00 8D 00 21 '.repeat(200)), /encoded data/);
    assert.match(at(Array.from({ length: 40 }, (_, i) => `${(i + 32).toString(16)}=${String.fromCharCode(65 + (i % 26))}`).join('\n')), /string table/);
    assert.match(at(`Main {\n${tagged}}\n`), /address tags/);
    assert.match(at('?BANK 80\n' + Array.from({ length: 9 }, (_, i) => `code_80${i}000 {\n  RTS\n}`).join('\n')), /extracted assembly/);
    assert.equal(at('# Notes\n\nThe table at $80:9000 has 12 entries of 3 bytes.\n'), null);
});

test('a ROM named in game.json is found by its hash', () => {
    assert.match(contentProblem('README.md', Buffer.from('abc'), new Set(['a9993e364706816aba3e25717850c26c9cd0d89d'])), /ROM named in a game\.json/);
});

test('planted files fail the whole check', () => {
    assert.match(problemsOf({ [`${GAME}/docs/readme.md`]: fakeRom() }).join('\n'), /docs\/readme\.md: looks like a SNES ROM/);
    assert.match(problemsOf({ [`${GAME}/extracted/a.asm`]: 'RTS' }).join('\n'), /extracted/);
    // a patch is assembly, but not extracted assembly
    const patch = { [`${GAME}/patches/LICENSE`]: 'MIT-0' };
    assert.deepEqual(problemsOf({ ...patch, [`${GAME}/patches/us/fast.patch.asm`]: 'Main {\n  RTS\n}\n' }), []);
    assert.match(problemsOf({ ...patch, [`${GAME}/patches/us/fast.patch.asm`]: tagged }).join('\n'), /extracted assembly/);
});

test('a file that Git ignores but npm would pack fails', () => {
    assert.match(problemsOf({ [`${GAME}/regions/us/game.sfc`]: fakeRom() }).join('\n'), /game\.sfc: is a ROM.*SNES ROM/);
});

test('a forced local file and staged content fail', () => repository({ 'local/demo/plan.md': 'plan' }, ({ git, write, check }) => {
    assert.deepEqual(check(), []);
    git('add', '-A');
    git('add', '-f', 'local/demo/plan.md');
    assert.match(check().join('\n'), /local\/demo\/plan\.md: is local work/);
    git('rm', '-q', '--cached', 'local/demo/plan.md');
    write(`${GAME}/docs/a.md`, fakeRom());
    git('add', `${GAME}/docs/a.md`);
    write(`${GAME}/docs/a.md`, 'fine again\n');
    assert.deepEqual(check(), []);
    assert.match(check({ staged: true }).join('\n'), /docs\/a\.md: looks like a SNES ROM/);
}));

test('the format is checked', () => {
    const find = files => problemsOf(files).join('\n');
    assert.match(find({ [`${GAME}/regions/us/scenes.json`]: {} }), /not a file of the format/);
    assert.match(find({ [`${GAME}/regions/us/config.json`]: { memoryMode: 'Hi', sfxCount: 1 } }), /sfxCount/);
    assert.match(find({ [`${GAME}/regions/jp/blocks.json`]: {} }), /'jp' is not a region/);
    assert.match(find({ [`${GAME}/types/index.mjs`]: 'export default () => ({});\n' }), /code is only allowed when game\.json declares it/);
    const delta = { format: 1, size: 3000, sha1: '0'.repeat(40), sources: [{ name: 'font.bin', sha1: '1'.repeat(40) }], ops: [{ copy: [0, 0, 1000] }, { add: 'QUJD'.repeat(500) }, { fill: [0, 500] }] };
    assert.doesNotMatch(find({ [`${GAME}/patches/us/ui/font.bin.delta.json`]: JSON.stringify(delta) }), /font\.bin\.delta/);
    assert.match(find({ [`${GAME}/patches/us/ui/font.bin.delta.json`]: JSON.stringify({ ...delta, ops: [{ copy: [0, 0] }] }) }), /font\.bin\.delta\.json: \/ops/);
    assert.match(find({ [`${GAME}/patches/us/ui/font.bin`]: 'art' }), /font\.bin: does not belong here/);
    assert.match(find({ [`${GAME}/docs/sound.md`]: '0407:  af        MOV (X)+, A\n0408:  c8 f0     CMP X, #$f0\n'.repeat(40) }), /disassembly listing/);
    assert.match(find({ [`${GAME}/types/index.mjs`]: "import { x } from '@gaialabs/core';\n" }), /may import only files of types/);
    assert.doesNotMatch(find({ [`${GAME}/types/index.mjs`]: "import { x } from './sound.mjs';\n" }), /may import only/);
    // a string or a comment that holds 'from' or 'import' before a quote is no import (evermore-F3)
    const wordList = "export const SHORT_WORDS = ['the', 'from', 'with'];\nexport const PAIRS = { a: 'from' + \"'\" };\nconst t = \`import 'x' \${'from'} 'y'\`; // from 'z'\nconst r = /from 'q'/;\nexport default () => ({});\n";
    assert.doesNotMatch(find({ [`${GAME}/types/index.mjs`]: wordList }), /may import only/);
    assert.match(find({ [`${GAME}/types/index.mjs`]: wordList + "export { y } from 'node:fs';\n" }), /may import only files of types/);
    assert.match(find({ [`${GAME}/types/index.mjs`]: "const fs = await import('node:fs');\n" }), /may import only files of types/);
    assert.match(find({ [`${GAME}/types/index.mjs`]: "const fs = require('fs');\n" }), /may import only files of types/);
    assert.doesNotMatch(find({ [`${GAME}/types/index.mjs`]: "export * from './room-map.mjs';\nconst u = import.meta.url;\n" }), /may import only/);
    assert.match(find({ [`${GAME}/package.json`]: { name: '@gaialabs/demo', version: '0.2.0', files: ['regions', 'docs'], dependencies: { '@gaialabs/core': '1.0.0' } } }), /version 0\.2\.0 differs[\s\S]*must not have dependencies/);
    assert.match(find({ [`${GAME}/package.json`]: { name: '@gaialabs/demo-baserom', version: '0.1.0', files: ['regions', 'docs'] } }), /name is '@gaialabs\/demo-baserom': a game is published as @gaialabs\/demo/);
    assert.match(find({ [`${GAME}/package.json`]: { name: '@gaialabs/demo', version: '0.1.0', files: ['regions'] } }), /'files' needs docs/);
    assert.match(find({ [`${GAME}/regions/us/names/bank00.json`]: '{ "0x10": "A" }' }), /property name/);
    // routines that take the table after their call: read by gaia-analysis, not by core (robotrek-R8)
    assert.deepEqual(problemsOf({ [`${GAME}/notes/us/inlineTables.json`]: { JumpByMenuChoice: 'reads its return address and jumps through the &Code list after the JSR' } }), []);
    assert.match(find({ [`${GAME}/notes/us/inlineTables.json`]: { JumpByMenuChoice: '' } }), /inlineTables\.json: \/JumpByMenuChoice/);
});

test('this repository is clean', () => {
    assert.deepEqual(checkRepository(ROOT).problems, []);
    assert.ok(readFileSync(join(ROOT, '.gitignore'), 'utf-8').includes('/local/'));
});
