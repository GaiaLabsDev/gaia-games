// M0 Set up, as `npm start` checks it: ROM candidates next to the ROMs that .env.local names, what a ROM header says
// (map mode, chipset, the firmware Mesen needs), the Mesen server entry of a game, and the steps to make a new game.
// Reads only: it never copies a ROM, never writes .env.local, and never reads the MCP client's configuration.
import { createHash } from 'node:crypto';
import { closeSync, existsSync, openSync, readSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { localDir } from './local.mjs';

const ROM_FILE = /\.(sfc|smc|swc|fig)$/i;
/** The variable of the ROM of a region in .env.local */
export const romVariable = (id, region) => `${id}_${region}_ROM`.replaceAll('-', '_').toUpperCase();

/** What the header of a ROM says: { title, map, chipset, coprocessor, firmware, country } or null when it has none */
export function headerOf(rom, size = rom.length) {
    if (size % 1024 === 512) return { copier: true };
    for (const base of [0x7f00, 0xff00]) {
        if (rom.length < base + 0x100) continue;
        if (((rom[base + 0xdc] | (rom[base + 0xdd] << 8)) ^ (rom[base + 0xde] | (rom[base + 0xdf] << 8))) !== 0xffff) continue;
        if ((rom[base + 0xd5] & 1) !== base >> 15) continue;
        const chipset = rom[base + 0xd6], subtype = rom[base + 0xbf];
        return { title: rom.toString('latin1', base + 0xc0, base + 0xd5).trimEnd(), map: base === 0x7f00 ? 'LoROM' : 'HiROM', chipset, country: rom[base + 0xd9], ...chipOf(chipset, subtype) };
    }
    return null;
}

/**
 * The coprocessor a chipset byte names, and the firmware Mesen needs for it (`install_firmware {type}`), or null. The DSP
 * variant is not in the header: `list_firmware` says which file this ROM needs
 */
export function chipOf(chipset, subtype = 0) {
    if ((chipset & 0x0f) < 3) return { coprocessor: null, firmware: null };
    switch (chipset >> 4) {
        case 0x0: return { coprocessor: 'DSP', firmware: 'DSP1B' };
        case 0x1: return { coprocessor: 'Super FX', firmware: null };
        case 0x2: return { coprocessor: 'OBC1', firmware: null };
        case 0x3: return { coprocessor: 'SA-1', firmware: null };
        case 0x4: return { coprocessor: 'S-DD1', firmware: null };
        case 0x5: return { coprocessor: 'S-RTC', firmware: null };
        case 0xf: return subtype === 0x01 ? { coprocessor: 'ST010/ST011', firmware: 'ST010' } : subtype === 0x02 ? { coprocessor: 'ST018', firmware: 'ST018' } : subtype === 0x10 ? { coprocessor: 'Cx4', firmware: null } : { coprocessor: 'SPC7110', firmware: null };
        default: return { coprocessor: 'other', firmware: null };
    }
}

/** The line that says what firmware a chip needs, or null */
export function firmwareHint(header) {
    if (!header?.firmware) return null;
    const dsp = header.coprocessor === 'DSP';
    return `The ROM has a ${header.coprocessor} chip: on the Mesen server, list_firmware, then install_firmware {type: "${header.firmware}"}${dsp ? '; the header does not say which DSP: list_firmware names the file this ROM needs, when it is DSP1, DSP2, DSP3 or DSP4 instead' : ''}`;
}

/** The region a ROM file is for, from its name, else its header's country byte */
export function regionOf(name, header) {
    if (/\((USA|U)\)|\bUSA\b/i.test(name)) return 'us';
    if (/\((Japan|J)\)|\bJapan\b/i.test(name)) return 'jp';
    if (/\((Europe|E)\)|\bEurope\b|\(PAL\)/i.test(name)) return 'eu';
    return header?.country === 0 ? 'jp' : header?.country === 1 ? 'us' : header ? 'eu' : 'us';
}

/** The first 64 KiB of a file, for its header */
function head(path) {
    const fd = openSync(path, 'r'), buffer = Buffer.alloc(Math.min(0x10000, statSync(path).size));
    try { readSync(fd, buffer, 0, buffer.length, 0); } finally { closeSync(fd); }
    return buffer;
}

/**
 * ROM files in the folders of the ROMs that `env` names (not in their subfolders), that no variable names yet: those
 * whose file name or header title has the words of `id` first. [{ path, size, sha1, header, region }]
 */
export function romCandidates(id, env = process.env, max = 8) {
    const used = new Set(), dirs = new Set();
    for (const [key, value] of Object.entries(env)) if (/_ROM$/.test(key) && value && existsSync(value)) { used.add(value.replaceAll('\\', '/').toLowerCase()); dirs.add(dirname(value)); }
    const words = id.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean), score = text => words.filter(w => text.toLowerCase().replace(/[^a-z0-9]/g, '').includes(w)).length;
    const found = [];
    for (const dir of dirs) {
        let names = [];
        try { names = readdirSync(dir); } catch { continue; }
        for (const name of names) {
            const path = join(dir, name).replaceAll('\\', '/');
            if (!ROM_FILE.test(name) || used.has(path.toLowerCase())) continue;
            let size;
            try { const s = statSync(path); if (!s.isFile()) continue; size = s.size; } catch { continue; }
            const header = headerOf(head(path), size);
            found.push({ path, size, header, score: score(name) + (header?.title ? score(header.title) : 0) });
        }
    }
    const matching = found.filter(f => f.score > 0), list = (matching.length ? matching : found).sort((a, b) => b.score - a.score || a.path.localeCompare(b.path)).slice(0, max);
    return list.map(f => ({ ...f, sha1: createHash('sha1').update(readFileSync(f.path)).digest('hex'), region: regionOf(basename(f.path), f.header), matches: f.score > 0 }));
}

/** One line for a candidate: path, size, SHA-1, header */
export const candidateLine = c => `${c.path}   ${c.size.toLocaleString('en-US')} bytes  SHA-1 ${c.sha1.slice(0, 10)}...  ${c.header?.copier ? 'a 512-byte copier header: remove it first' : c.header ? `${c.header.title ? `"${c.header.title}", ` : ''}${c.header.map}, chipset ${c.header.chipset}${c.header.coprocessor ? ` (${c.header.coprocessor})` : ''}` : 'no SNES header found'}`;

/** The name of a game's server entry: GaiaMesen-MCP-Zelda */
export const serverName = id => `GaiaMesen-MCP-${id.split(/[^a-z0-9]+/i).filter(Boolean).map(w => w[0].toUpperCase() + w.slice(1)).join('')}`;

/** The Mesen folders of a game, as core guide 03 names them */
export function mesenDirs(root, id, env = process.env) {
    const local = localDir(root, id, env);
    return { lib: join(local, 'mesen/lib'), raw: join(local, 'mesen/raw') };
}

/** The DLL of GaiaMesen: the local build when it is there, else where a release goes (core guide 03, "Get the server") */
export function mesenDll(exists = existsSync) {
    const local = 'C:/Work/GaiaMesen/McpHost/bin/Release/net10.0/MesenMcpHost.dll';
    return exists(local) ? local : 'C:/Tools/GaiaMesen-MCP-<version>/gaiamesen-mcp/MesenMcpHost.dll';
}

/** The server entry of a game for the MCP client, to ask User for: lines of JSON, paths with forward slashes */
export function serverEntry(root, id, env = process.env, dll = mesenDll()) {
    const { lib, raw } = mesenDirs(root, id, env), slash = p => p.replaceAll('\\', '/');
    return [
        `"${serverName(id)}": { "command": "dotnet",`,
        `  "args": ["${dll}", "--mcp-lib-dir=${slash(lib)}", "--mcp-results-dir=${slash(raw)}"] }`,
    ];
}

/** How to see in a session that the server works */
export const SERVER_CHECK = 'Check it in the session: get_capabilities (serverVersion 0.10.1 or later, resultsDir the raw folder above), then load_rom, load_gaia_db and self_test';

/** Where the server comes from, and what to do when the session runs an older one (core guide 03, "Get the server", "Check it") */
export const SERVER_DOWNLOAD = 'The server: GaiaMesen-MCP-<version>-win-x64.zip of https://github.com/GaiaLabsDev/GaiaMesen/releases/latest (all versions: https://github.com/GaiaLabsDev/GaiaMesen/releases); an older serverVersion than the latest tag: tell User';

/** Node and npm, from this process and from what npm says about itself */
export function versions(env = process.env) {
    const npm = /npm\/(\d[\w.-]*)/.exec(env.npm_config_user_agent ?? '')?.[1] ?? null;
    return `Node ${process.versions.node}${npm ? `, npm ${npm}` : ''}`;
}

/** The numbered steps to make a game, with the ROM line when there is a candidate */
export function newGameSteps(id, candidate) {
    const pad = command => command.padEnd(Math.max(command.length + 2, 34));
    const region = candidate?.region ?? '<region>';
    return [
        '1. Choose the id now: lower case, the one the project will keep (a rename later costs commits by hand). It is also the npm name, @gaialabs/<id>',
        `2. ${candidate ? `Add the ROM line above to .env.local: ${romVariable(id, region)}=${candidate.path}` : `Ask User for the ROM, and add ${romVariable(id, '<REGION>')}=<path> to .env.local`}`,
        `3. ${pad(`npm run new ${id} ${region}`)}games/${id}, local/${id} (plan, requests, feedback, messages, mesen folders), first byte-exact test`,
        `4. ${pad(`npm start ${id}`)}checks the setup again and names your milestone: M0 Set up`,
        '5. Replace the ROM title with the proper title in game.json, package.json, README.md and NOTICE.md',
        `6. npm run commit ${id} -- "${id} ${region}: set up"`,
    ];
}
