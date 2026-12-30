// What npm start <game> says about the tools beyond the milestone: the Mesen recipes of the server and of the game, with
// what each writes, how many scripts of its own the game keeps, and the commands that now do what some of them do.
// Toolkit proposal (plans/toolkit-and-maps-proposal.md), D4 and D5. Reads only.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';

/**
 * Scripts that a kit command or a server tool replaced: a pattern on the file name, and what to run instead. It grows
 * as the kit takes over scripts that several games wrote (contribution rule of the proposal).
 */
export const REPLACED = [
    { pattern: /^audit-counts\.[cm]?[jt]s$/, command: 'npm run audit -- --counts' },
    { pattern: /^audit-sample\.[cm]?[jt]s$/, command: 'npm run audit -- --sample=<seed> [--sheet]' },
    { pattern: /^audit-port-compare\.[cm]?[jt]s$/, command: 'npm run audit -- --port=<base>' },
    { pattern: /^(show|show-code|show-routines|show-notes|routine-at|routine-dump|body-dump)\.[cm]?[jt]s$/, command: 'npm run show <game> <region> <label | offset | address>' },
    { pattern: /^(find-refs|find-pointer-bytes|ram-uses|dp_refs|gap_refs|b5_crossrefs|[a-z]+-users)\.[cm]?[jt]s$/, command: 'npm run refs <game> <region> <target> [-- --raw]' },
    { pattern: /^(?!.*spc).*disasm/i, command: 'disassemble or trace_code of the Mesen server' },   // 65816 code, not the sound CPU
];

/** What a recipe writes, from its header line `-- writes:`; null when it has none, which counts as writing (D4) */
export function recipeHeader(text) {
    const head = {};
    for (const line of text.split(/\r?\n/)) {
        const m = /^--\s*(description|writes):\s*(.*)$/.exec(line);
        if (m) head[m[1]] = m[2].trim();
        else if (!/^--/.test(line)) break;
    }
    return { description: head.description ?? '', writes: head.writes ?? null };
}

/** [{ name, writes }] of the .lua recipes of a folder, by name; [] when the folder is not there */
export function readRecipes(dir) {
    if (!dir || !existsSync(dir)) return [];
    return readdirSync(dir).filter(f => f.endsWith('.lua')).sort()
        .map(f => ({ name: basename(f, '.lua'), ...recipeHeader(readFileSync(join(dir, f), 'utf-8')) }));
}

const SCRIPT = /\.(mjs|cjs|js|ts|mts|lua)$/;

/** The script files under a folder, as paths relative to it; not those in retired/ or node_modules/ */
export function scriptFiles(dir, prefix = '') {
    if (!existsSync(dir)) return [];
    const found = [];
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
        if (entry.isDirectory()) {
            if (entry.name !== 'retired' && entry.name !== 'node_modules' && !entry.name.startsWith('.')) found.push(...scriptFiles(join(dir, entry.name), `${prefix}${entry.name}/`));
        } else if (SCRIPT.test(entry.name)) found.push(`${prefix}${entry.name}`);
    }
    return found.sort();
}

/** "read-only" when a recipe says it writes nothing, else what it writes */
const writesOf = r => r.writes === null ? 'writes: not stated, counts as writing' : /^(none|nothing)$/i.test(r.writes) ? 'read-only' : `writes ${r.writes}`;

/** "dma_census (writes: not stated, ...), warp (writes memory)": recipes grouped by what they write */
export function recipeList(recipes) {
    const groups = new Map();
    for (const r of recipes) groups.set(writesOf(r), [...groups.get(writesOf(r)) ?? [], r.name]);
    return [...groups].map(([writes, names]) => `${names.join(', ')} (${writes})`).join('; ');
}

/**
 * The lines of npm start <game>: recipes of the server (in lua/lib/recipes next to its DLL) and of the game
 * (local/<game>/mesen/lib/recipes), the number of scripts in local/<game>/scripts, and the commands that replace some.
 */
export function toolkitLines({ dll, local, show = p => p }) {
    const out = [], serverDir = dll && !dll.includes('<') ? join(dirname(dll), 'lua/lib/recipes') : null;
    const server = readRecipes(serverDir), own = readRecipes(join(local, 'mesen/lib/recipes'));
    out.push(server.length ? `Recipes of the server: ${recipeList(server)}` : `Recipes of the server: not found${serverDir ? ` in ${serverDir}` : ''}; list_recipes in the session shows them`);
    if (own.length) out.push(`Recipes of this game (${show(join(local, 'mesen/lib/recipes'))}): ${recipeList(own)}`);
    out.push('A writing recipe never runs during a mapping session, and what it reaches is a test, not evidence (core guide 03)');
    const dir = join(local, 'scripts'), files = scriptFiles(dir);
    const replaced = REPLACED.map(r => ({ ...r, files: files.filter(f => r.pattern.test(basename(f))) })).filter(r => r.files.length);
    out.push(`Your scripts: ${files.length} in ${show(dir)}${files.length ? ' (not counting retired/)' : ''}. Before you write one, look for a command; a script that another game needs too is a request (--topic=tools or mesen), not a copy`);
    if (replaced.length) {
        out.push('  A command now does what these do: use it, and move the script to scripts/retired/');
        for (const r of replaced) out.push(`    ${r.files.join(', ')} -> ${r.command}`);
    }
    return out;
}
