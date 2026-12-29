// Sets up a region from its ROM: a new game, or one more region of a game that is here. The header becomes config.json,
// the facts of the ROM go into game.json, and every byte is mapped as Binary. This first map passes the byte-exact test.
// From there on, `blocks` turns the binary parts into code and data. A region appears only this way, with real data.
//
//   npm run new <game> <region> [-- --extends=<region>]    the ROM path comes from .env.local (<GAME>_<REGION>_ROM)
//   npm run new <game> <region> -- --facts                 only writes the facts of the ROM of a region that is here
//   npm run new <game> -- --plan                           moves the plan of a game that is here to local/<game>/plans/mapping-plan.md,
//                                                          in the milestone template, with the old text word for word below it
//
// A new game also gets local/<game>/plans/mapping-plan.md from the template (core guide 04, "The plan"), empty
// requests.md, feedback.md and messages.md, and mesen/lib and mesen/raw for its Mesen server.
import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { crc32 } from 'node:zlib';
import { canonicalText } from '@gaialabs/analysis';
import { initLocal, localDir } from './local.mjs';
import { migratePlan, PLAN, planState, portSection, writeNewPlans } from './plan.mjs';
import { HEADINGS } from './plans.mjs';
import { firmwareHint, headerOf, SERVER_CHECK, SERVER_DOWNLOAD, serverEntry } from './setup.mjs';
import * as analysis from '@gaialabs/analysis';
import { nameClash, npmHas, packageName } from './packages.mjs';
import { testAndMeasure, writeReport } from './metrics.mjs';

const PAGE = 0x8000;
const FUNDING = ['https://github.com/sponsors/GaiaLabsDev', 'https://www.patreon.com/GaiaLabs', 'https://ko-fi.com/gaialabs'];
const FILE_TYPES = {
    Assembly: { extension: 'asm', type: 'Assembly', isBlock: true },
    Patch: { extension: 'patch.asm', type: 'Patch', isPatch: true },
    Unknown: { extension: 'unk', type: 'Binary' },
};
const VECTORS = {
    vectorFFE0: 0xe0, vectorFFE2: 0xe2, nativeCop: 0xe4, nativeBrk: 0xe6, nativeAbort: 0xe8, nativeNmi: 0xea, vectorFFEC: 0xec, nativeIrq: 0xee,
    vectorFFF0: 0xf0, vectorFFF2: 0xf2, emulationCop: 0xf4, vectorFFF6: 0xf6, emulationAbort: 0xf8, emulationNmi: 0xfa, emulationReset: 0xfc, emulationBrk: 0xfe,
};

/** Where the header of a ROM is: the offset of its page of 256 bytes */
function headerPage(rom) {
    if (rom.length % 1024 === 512) throw new Error('the ROM has a 512-byte copier header: remove it first');
    if (rom.length % PAGE) throw new Error(`the ROM has ${rom.length} bytes, which is not a number of 32 KB pages`);
    const u16 = at => rom.readUInt16LE(at);
    const base = [0x7f00, 0xff00].find(b => rom.length >= b + 0x100 && (u16(b + 0xdc) ^ u16(b + 0xde)) === 0xffff && (rom[b + 0xd5] & 1) === b >> 15);
    if (base === undefined) throw new Error('no LoROM or HiROM header with a valid checksum pair found');
    return base;
}

/** The checksum as the console's test programs count it: a part behind the largest power of two is repeated to fill it up */
function checksumOf(rom) {
    const whole = 2 ** Math.floor(Math.log2(rom.length)), rest = rom.length - whole, times = rest ? whole / rest : 0;
    let sum = 0;
    for (let i = 0; i < rom.length; i++) sum += rom[i] * (i < whole ? 1 : times);
    return sum & 0xffff;
}

/** What game.json says about a ROM besides its SHA-1 */
export function romFacts(rom) {
    const base = headerPage(rom), hex = (n, digits) => n.toString(16).padStart(digits, '0'), checksum = rom.readUInt16LE(base + 0xde);
    return { size: rom.length, crc32: hex(crc32(rom), 8), checksum: hex(checksum, 4), complement: hex(rom.readUInt16LE(base + 0xdc), 4), checksumMatches: checksumOf(rom) === checksum };
}

/** config.json of a ROM, and where its header is */
export function readHeader(rom) {
    const base = headerPage(rom), u16 = at => rom.readUInt16LE(at);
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

const json = data => JSON.stringify(data, null, 2) + '\n';
/** A database file of a region in the layout of its name, the one `json --format` writes and `npm start` checks */
export const inLayout = (file, text) => canonicalText(file, text) ?? text;
const checkNames = (...names) => { for (const name of names) if (!/^[a-z0-9][a-z0-9-]*$/.test(name ?? '')) throw new Error('usage: npm run new <game> <region> [-- --extends=<region>], both in small letters, digits and -'); };
const sha1Of = rom => createHash('sha1').update(rom).digest('hex');

/** One more region of a game that is here. With `base`, it takes over what guide 17 lists from that region */
export function newRegion(root, id, region, rom, base) {
    checkNames(id, region);
    const folder = join(root, 'games', id), path = join(folder, 'game.json'), manifest = JSON.parse(readFileSync(path, 'utf-8')), sha1 = sha1Of(rom);
    if (manifest.regions[region]) throw new Error(`${id} has the region ${region} already`);
    if (existsSync(join(folder, 'regions', region))) throw new Error(`games/${id}/regions/${region} exists already`);
    if (base !== undefined && !manifest.regions[base]) throw new Error(`${base} is not a region of ${id}`);
    const same = Object.keys(manifest.regions).find(r => manifest.regions[r].sha1 === sha1);
    if (same) throw new Error(`this is the ROM of ${same}`);
    const { config, header, lost } = readHeader(rom), title = config.gameTitle;
    const files = { 'blocks.json': binaryBlocks(rom.length, header), 'fileTypes.json': json(FILE_TYPES) };
    if (base !== undefined) {
        // Entries of the other region would stay where this one has none: its vectors lead to labels that are not here
        const inherited = {};
        for (let r = base; r !== undefined; r = manifest.regions[r].own?.includes('config') ? undefined : manifest.regions[r].extends) {
            const file = join(folder, 'regions', r, 'config.json');
            if (existsSync(file)) for (const [key, value] of Object.entries(JSON.parse(readFileSync(file, 'utf-8')))) inherited[key] ??= value;
        }
        for (const key of ['compression', 'uncompress', 'keepPacked']) if (key in inherited) delete config[key];
        for (const name of Object.keys(VECTORS)) if (inherited[name] !== undefined) config[name] ??= 0;
        if (inherited.entryPoints) config.entryPoints = [];
        delete files['fileTypes.json'];
    }
    files['config.json'] = json(config);
    for (const [file, text] of Object.entries(files)) { mkdirSync(join(folder, 'regions', region), { recursive: true }); writeFileSync(join(folder, 'regions', region, file), inLayout(file, text)); }
    manifest.regions[region] = { title, sha1, rom: romFacts(rom), ...(base !== undefined ? { extends: base } : {}) };
    writeFileSync(path, json(manifest));
    return { folder, title, header, lost };
}

/** Writes the facts of the ROM into game.json, next to its SHA-1, and leaves the rest of the text as it is */
export function writeFacts(root, id, region, rom) {
    const path = join(root, 'games', id, 'game.json'), text = readFileSync(path, 'utf-8'), known = JSON.parse(text).regions[region];
    if (!known) throw new Error(`${region} is not a region of ${id}`);
    if (known.sha1 !== sha1Of(rom)) throw new Error(`this is not the ROM of ${id} ${region}: its SHA-1 is another one than in game.json`);
    const facts = `"rom": ${JSON.stringify(romFacts(rom)).replace(/([{,:])(?=")/g, '$1 ').replace(/:(?=[\dtf])/g, ': ').replace('}', ' }')}`;
    const out = text.replace(new RegExp(`^(\\s*)"sha1": "${known.sha1}"(,\\s*"rom": \\{[^}]*\\})?`, 'm'), (_, space) => `${space}"sha1": "${known.sha1}",\n${space.replace(/^[\r\n]+/, '')}${facts}`);
    if (JSON.stringify(JSON.parse(out).regions[region].rom) !== JSON.stringify(romFacts(rom))) throw new Error(`cannot place the facts in ${path}`);
    writeFileSync(path, out);
}

/** A new game folder: { folder, title, header, lost, warning }. It refuses an id whose package name belongs to something else
 * under @gaialabs (packages.mjs); `warning` says when npm could not be asked. `lookup` is for tests */
export function newGame(root, id, region, rom, { lookup } = {}) {
    checkNames(id, region);
    const folder = join(root, 'games', id);
    if (existsSync(folder)) throw new Error(`games/${id} exists already`);
    const { clash, warning } = nameClash(root, id, { lookup });
    if (clash) throw new Error(clash);
    const { config, header, lost } = readHeader(rom), title = config.gameTitle, sha1 = sha1Of(rom);
    const files = {
        'game.json': json({ format: 1, id, title, version: '0.1.0', minCore: '1.0.16', regions: { [region]: { title, sha1, rom: romFacts(rom) } }, credits: [] }),
        'package.json': json({
            name: packageName(id), version: '0.1.0', description: `Map of ${title} for GaiaLabs, as data. Contains no ROM.`, license: 'SEE LICENSE IN NOTICE.md',
            files: ['game.json', 'regions', 'notes', 'patches', 'types', 'docs', 'NOTICE.md'],
            repository: { type: 'git', url: 'git+https://github.com/GaiaLabsDev/gaia-games.git', directory: `games/${id}` },
            funding: FUNDING, publishConfig: { access: 'public' }, keywords: ['rom-hacking', 'snes'],
        }),
        'README.md': `# ${title}\n\nMap of **${title}** for GaiaLabs: what every known address of the ROM holds. The mapping has just begun.\n\nYou need your own ROM, without a 512-byte copier header.\n\n| | \`${region}\` |\n|---|---|\n| Layout | ${config.memoryMode}ROM ${config.cpuMode}ROM, ${rom.length / 1024} KiB |\n| SHA-1 | \`${sha1}\` |\n\n## Support\n\nGaiaLabs is free. If you would like to help it along: [GitHub Sponsors](${FUNDING[0]}), [Patreon](${FUNDING[1]}) or [Ko-fi](${FUNDING[2]}).\n`,
        'NOTICE.md': `# Notices for ${title}\n\n## GaiaLabs' own work\n\nThe mapping in this folder (addresses, types, names, notes, documentation) is GaiaLabs' own work, under the MIT License in [LICENSE](LICENSE).\n\nThese licenses cover only GaiaLabs' own work.\n\n## The game\n\n${title}, with its code, text, graphics, music, names and trademarks, belongs to its rights holders. No license to them is given here. Short names from the game, such as place names, appear only to identify what an address holds.\n\nThis folder contains no ROM and nothing extracted from one. You need your own copy of the game. GaiaLabs is not affiliated with or endorsed by the rights holders.\n\n## Third-party notices\n\nNone. No third-party work is included.\n`,
        [`regions/${region}/config.json`]: json(config),
        [`regions/${region}/blocks.json`]: binaryBlocks(rom.length, header),
        [`regions/${region}/fileTypes.json`]: json(FILE_TYPES),
    };
    for (const [file, text] of Object.entries(files)) { mkdirSync(dirname(join(folder, file)), { recursive: true }); writeFileSync(join(folder, file), file.startsWith('regions/') ? inLayout(basename(file), text) : text); }
    copyFileSync(join(root, 'LICENSE'), join(folder, 'LICENSE'));
    return { folder, title, header, lost, warning };
}

if (import.meta.url === pathToFileURL(resolve(process.argv[1] ?? '')).href) {
    const root = resolve(import.meta.dirname, '..'), args = process.argv.slice(2), [id = '', region = ''] = args.filter(a => !a.startsWith('--'));
    const settings = existsSync(join(root, 'metrics/settings.json')) ? JSON.parse(readFileSync(join(root, 'metrics/settings.json'), 'utf-8')) : null, thresholds = analysis.thresholdsOf?.(settings);
    const base = args.find(a => a.startsWith('--extends='))?.slice('--extends='.length), unknown = args.find(a => a.startsWith('--') && a !== '--facts' && a !== '--plan' && !a.startsWith('--extends='));
    if (existsSync(join(root, '.env.local'))) process.loadEnvFile(join(root, '.env.local'));
    try {
        if (unknown) throw new Error(`unknown option ${unknown}`);
        if (args.includes('--plan')) {
            if (!existsSync(join(root, 'games', id, 'game.json'))) throw new Error(`there is no games/${id}: npm run new ${id} <region> writes the plan with the game`);
            const manifest = JSON.parse(readFileSync(join(root, 'games', id, 'game.json'), 'utf-8')), local = localDir(root, id);
            const moved = migratePlan(local, { id, title: manifest.title, regions: manifest.regions, thresholds });
            if (!moved.length) console.log(`local/${id}/${PLAN} is in the milestone template already, and there is no older plan file`);
            else console.log(`Wrote local/${id}/${PLAN} in the milestone template, with the old text under "## Earlier plan". Moved to plans/archive/:\n${moved.map(([from, to]) => `  ${from} -> ${to}`).join('\n')}\nNext: sort the open items under the milestones, set the lines "Milestone <region>:" to what npm start ${id} says, then npm run commit ${id} -- "${id}: plan in the milestone template"`);
            process.exit(0);
        }
        checkNames(id, region);
        // A new id first: its npm name must be free before anything else is asked for. npm is asked once
        const answers = {}, lookup = name => (answers[name] ??= npmHas(name));
        if (!existsSync(join(root, 'games', id, 'game.json'))) { const { clash } = nameClash(root, id, { lookup }); if (clash) throw new Error(clash); }
        const variable = `${id}_${region}_ROM`.replaceAll('-', '_').toUpperCase(), path = process.env[variable];
        if (!path) throw new Error(`set ${variable} in .env.local to the path of your ROM`);
        const rom = readFileSync(path), known = existsSync(join(root, 'games', id, 'game.json'));
        if (args.includes('--facts')) { writeFacts(root, id, region, rom); console.log(`Wrote the facts of the ROM to games/${id}/game.json`); }
        else {
            if (!known && base !== undefined) throw new Error(`there is no games/${id} yet, so ${region} cannot extend ${base}`);
            const { title, header, lost, warning } = known ? newRegion(root, id, region, rom, base) : newGame(root, id, region, rom, { lookup });
            if (warning) console.log(`Warning: ${warning}`);
            const local = initLocal(root, id) ? `\nlocal/${id}/ is a Git repository of its own for your plans and scripts (no remote).` : '';
            const manifest = JSON.parse(readFileSync(join(root, 'games', id, 'game.json'), 'utf-8')), plans = localDir(root, id);
            const wrote = writeNewPlans(plans, { id, title, regions: manifest.regions, thresholds, headings: Object.fromEntries(Object.entries(HEADINGS).map(([k, v]) => [`plans/${k === 'request' ? 'requests' : k === 'message' ? 'messages' : 'feedback'}.md`, v])) });
            const plan = planState(plans);
            if (known && base !== undefined && plan.template) { writeFileSync(plan.path, `${readFileSync(plan.path, 'utf-8').trimEnd()}\n${portSection(id, region, base, thresholds).join('\n').trimEnd()}\n`); wrote.push(`${PLAN} (Port section of ${region})`); }
            console.log(`Created ${known ? `games/${id}/regions/${region}` : `games/${id}`}.${local}`);
            const [report] = testAndMeasure(root, id, region, { quiet: true });
            writeReport(root, report);
            console.log(`Byte-exact test: ${report.test}. Metrics: set up, mapping not started. Next:\n  Replace "${title}", the title in the ROM, with the proper one in game.json${known ? '' : ', package.json, README.md and NOTICE.md'}\n  npm run commit ${id} -- "${id} ${region}: set up"${known ? '' : `\nThe table of games in the README.md at the root is not yours: leave it as it is. npm run commit takes only games/${id}/ and local/${id}/, so User, or whoever merges, adds the line there`}`);
            if (wrote.length) console.log(`Wrote in local/${id}/: ${wrote.join(', ')}`);
            const hint = firmwareHint(headerOf(rom));
            console.log(`\nThe Mesen server for ${id}: ask User for this entry (core guide 03, "Configure it, one server per game"), then start a new session:\n${serverEntry(root, id).map(l => `  ${l}`).join('\n')}\n${SERVER_CHECK}\n${SERVER_DOWNLOAD}${hint ? `\n${hint}` : ''}`);
            console.log(`\nThen read: npm start ${id} (your milestone and its next steps), AGENTS.md, the guide (README, 01, 03, 04), and your plan local/${id}/${PLAN}`);
            if (lost) console.log(`\nNote: gaia-core cannot keep the 16 bytes before the header of this ROM yet (at ${header}): it writes zeros. The test differs in them and in the checksum. It may fail until it has passed once.`);
        }
    } catch (error) { console.error(`Error: ${error.message}`); process.exitCode = 1; }
}
