// Starts the folder of a new game: the header of the ROM as config.json, and every byte of it mapped as Binary.
// This first map passes the byte-exact test. From there on, `blocks` turns the binary parts into code and data.
//
//   npm run new <game> <region>     the ROM path comes from .env.local (<GAME>_<REGION>_ROM)
import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { initLocal } from './local.mjs';

const PAGE = 0x8000;
const FUNDING = ['https://github.com/sponsors/GaiaLabsDev', 'https://www.patreon.com/GaiaLabs', 'https://ko-fi.com/gaialabs'];
const VECTORS = {
    vectorFFE0: 0xe0, vectorFFE2: 0xe2, nativeCop: 0xe4, nativeBrk: 0xe6, nativeAbort: 0xe8, nativeNmi: 0xea, vectorFFEC: 0xec, nativeIrq: 0xee,
    vectorFFF0: 0xf0, vectorFFF2: 0xf2, emulationCop: 0xf4, vectorFFF6: 0xf6, emulationAbort: 0xf8, emulationNmi: 0xfa, emulationReset: 0xfc, emulationBrk: 0xfe,
};

/** config.json of a ROM, and where its header is */
export function readHeader(rom) {
    if (rom.length % 1024 === 512) throw new Error('the ROM has a 512-byte copier header: remove it first');
    if (rom.length % PAGE) throw new Error(`the ROM has ${rom.length} bytes, which is not a number of 32 KB pages`);
    const u16 = at => rom.readUInt16LE(at);
    const base = [0x7f00, 0xff00].find(b => rom.length >= b + 0x100 && (u16(b + 0xdc) ^ u16(b + 0xde)) === 0xffff && (rom[b + 0xd5] & 1) === b >> 15);
    if (base === undefined) throw new Error('no LoROM or HiROM header with a valid checksum pair found');
    const text = (at, length) => rom.toString('latin1', base + at, base + at + length).trimEnd();
    const config = {
        compression: null, uncompress: false, keepPacked: true, pinnedLayout: true,
        memoryMode: base === 0x7f00 ? 'Lo' : 'Hi', cpuMode: rom[base + 0xd5] & 0x10 ? 'Fast' : 'Slow',
        chipset: rom[base + 0xd6], ramSize: rom[base + 0xd8], countryCode: rom[base + 0xd9], developerId: rom[base + 0xda],
        ...(rom[base + 0xda] === 0x33 ? { makerCode: text(0xb0, 2), gameCode: text(0xb2, 4) } : {}),
        gameTitle: text(0xc0, 21), gameVersion: rom[base + 0xdb],
    };
    // Numbers until the handlers are mapped: a label that does not exist would be written as 0
    for (const [name, at] of Object.entries(VECTORS)) if (u16(base + at)) config[name] = u16(base + at);
    // Only developer 51 has the extended header there. For others gaia-core writes 16 zeros, which is not what every ROM has
    const lost = config.developerId !== 0x33 && rom.subarray(base + 0xb0, base + 0xc0).some(byte => byte);
    return { config, header: base + 0xb0, lost };
}

/** One block per 32 KB page, without the header: gaia-core writes that from config.json */
export function binaryBlocks(size, header) {
    const hex = n => n.toString(16).toUpperCase().padStart(6, '0'), lines = [];
    for (let start = 0; start < size; start += PAGE) {
        const end = start <= header && header < start + PAGE ? header : start + PAGE;
        lines.push(`        "chunk_${hex(start)}": {\n            "parts": {\n                "binary_${hex(start)}": { "start": ${start}, "end": ${end}, "type": "Binary" }\n            }\n        }`);
    }
    return `{\n    "system": {\n${lines.join(',\n')}\n    }\n}\n`;
}

export function newGame(root, id, region, rom) {
    for (const name of [id, region]) if (!/^[a-z0-9][a-z0-9-]*$/.test(name ?? '')) throw new Error('usage: npm run new <game> <region>, both in small letters, digits and -');
    const folder = join(root, 'games', id);
    if (existsSync(folder)) throw new Error(`games/${id} exists already`);
    const { config, header, lost } = readHeader(rom), title = config.gameTitle, sha1 = createHash('sha1').update(rom).digest('hex');
    const json = data => JSON.stringify(data, null, 2) + '\n';
    const files = {
        'game.json': json({ format: 1, id, title, version: '0.1.0', minCore: '1.0.16', regions: { [region]: { title, sha1, ...(lost ? { unfinished: true } : {}) } }, credits: [] }),
        'package.json': json({
            name: `@gaialabs/${id}-baserom`, version: '0.1.0', description: `Map of ${title} for GaiaLabs, as data. Contains no ROM.`, license: 'SEE LICENSE IN NOTICE.md',
            files: ['game.json', 'regions', 'notes', 'patches', 'types', 'NOTICE.md'],
            repository: { type: 'git', url: 'git+https://github.com/GaiaLabsDev/gaia-games.git', directory: `games/${id}` },
            funding: FUNDING, publishConfig: { access: 'public' }, keywords: ['rom-hacking', 'snes'],
        }),
        'README.md': `# ${title}\n\nMap of **${title}** for GaiaLabs: what every known address of the ROM holds. The mapping has just begun.\n\nYou need your own ROM, without a 512-byte copier header.\n\n| | \`${region}\` |\n|---|---|\n| Layout | ${config.memoryMode}ROM ${config.cpuMode}ROM, ${rom.length / 1024} KiB |\n| SHA-1 | \`${sha1}\` |\n\n## Support\n\nGaiaLabs is free. If you would like to help it along: [GitHub Sponsors](${FUNDING[0]}), [Patreon](${FUNDING[1]}) or [Ko-fi](${FUNDING[2]}).\n`,
        'NOTICE.md': `# Notices for ${title}\n\n## GaiaLabs' own work\n\nThe mapping in this folder (addresses, types, names, notes, documentation) is GaiaLabs' own work, under the MIT License in [LICENSE](LICENSE).\n\nThese licenses cover only GaiaLabs' own work.\n\n## The game\n\n${title}, with its code, text, graphics, music, names and trademarks, belongs to its rights holders. No license to them is given here. Short names from the game, such as place names, appear only to identify what an address holds.\n\nThis folder contains no ROM and nothing extracted from one. You need your own copy of the game. GaiaLabs is not affiliated with or endorsed by the rights holders.\n\n## Third-party notices\n\nNone. No third-party work is included.\n`,
        [`regions/${region}/config.json`]: json(config),
        [`regions/${region}/blocks.json`]: binaryBlocks(rom.length, header),
        [`regions/${region}/fileTypes.json`]: json({
            Assembly: { extension: 'asm', type: 'Assembly', isBlock: true },
            Patch: { extension: 'patch.asm', type: 'Patch', isPatch: true },
            Unknown: { extension: 'unk', type: 'Binary' },
        }),
    };
    for (const [file, text] of Object.entries(files)) { mkdirSync(dirname(join(folder, file)), { recursive: true }); writeFileSync(join(folder, file), text); }
    copyFileSync(join(root, 'LICENSE'), join(folder, 'LICENSE'));
    return { folder, title, header, lost };
}

if (import.meta.url === pathToFileURL(resolve(process.argv[1] ?? '')).href) {
    const root = resolve(import.meta.dirname, '..'), [id = '', region = ''] = process.argv.slice(2);
    if (existsSync(join(root, '.env.local'))) process.loadEnvFile(join(root, '.env.local'));
    try {
        const variable = `${id}_${region}_ROM`.replaceAll('-', '_').toUpperCase(), path = process.env[variable];
        if (id && region && !path) throw new Error(`set ${variable} in .env.local to the path of your ROM`);
        const { title, header, lost } = newGame(root, id, region, path ? readFileSync(path) : Buffer.alloc(0));
        const local = initLocal(root, id) ? `\nlocal/${id}/ is a Git repository of its own for your plans and scripts (no remote).` : '';
        console.log(`Created games/${id}.${local} Next:\n  npm test ${id} ${region}\n  Replace "${title}", the title in the ROM, with the proper one in game.json, package.json, README.md and NOTICE.md\n  Add the game to the table in README.md`);
        if (lost) console.log(`\nNote: gaia-core cannot keep the 16 bytes before the header of this ROM yet (at ${header}): it writes zeros. The test will differ in them and in the checksum, so game.json marks the region as unfinished.`);
    } catch (error) { console.error(`Error: ${error.message}`); process.exitCode = 1; }
}
