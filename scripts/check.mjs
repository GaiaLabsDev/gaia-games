// Blocks what must not be in this repository: ROMs, extracted files, string tables, screenshots, converted audio,
// archives, local settings. Also validates every game folder against schema/v1.
//
//   npm run check                 every file Git has or would add, and everything npm would pack
//   npm run check <game>          the same for one game: what other agents are writing in theirs does not matter
//   npm run check -- --staged     the content that the next commit would hold (used by .githooks/pre-commit)
//
// Only file kinds that belong here pass (`allowed`), and their content is looked at too: a renamed ROM still fails.
import { createHash } from 'node:crypto';
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, lstatSync, readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import Ajv from 'ajv/dist/2020.js';
import { packageName, RESERVED } from './packages.mjs';
import { span } from './timings.mjs';

const MAX_SIZE = 2 * 1024 * 1024;
const GAME = 'games/[a-z0-9][a-z0-9-]*';
const REGION = '[a-z0-9][a-z0-9-]*';

/** Every path that may be in the repository */
const allowed = [
    /^(README|AGENTS|CLAUDE)\.md$/, /^LICENSE$/, /^\.(gitignore|gitattributes|ignore)$/, /^package\.json$/,
    /^schema\/v\d+\/[\w-]+\.schema\.json$/, /^releases\/[a-z0-9-]+\.json$/, /^scripts\/[\w-]+\.mjs$/, /^test\/[\w.-]+\.test\.mjs$/,
    /^\.github\/(FUNDING|workflows\/[\w-]+)\.yml$/, /^\.githooks\/[\w-]+$/,
    new RegExp(`^${GAME}/(game\\.json|package\\.json|LICENSE|(README|NOTICE|AGENTS|CHANGELOG)\\.md)$`),
    new RegExp(`^${GAME}/regions/${REGION}/([A-Za-z]+|names/bank[0-9A-F]{2})\\.json$`),
    new RegExp(`^${GAME}/notes/${REGION}/(blockNotes|partNotes|comments)/bank[0-9A-F]{2}\\.json$`),
    new RegExp(`^${GAME}/patches/(LICENSE|README\\.md|${REGION}/([\\w-]+/)*[\\w-]+(\\.[\\w-]+)*(\\.asm|\\.delta\\.json))$`),
    new RegExp(`^${GAME}/types/([\\w-]+/)*[\\w-]+\\.mjs$`),
    new RegExp(`^${GAME}/notes/${REGION}/(reviews|inlineTables)\\.json$`),
    /^mapping\/index\.json$/,
    /^metrics\/settings\.json$/, new RegExp(`^metrics/[a-z0-9][a-z0-9-]*/(${REGION}(\\.history|\\.warnings)?|traces/${REGION})\\.json$`),
    new RegExp(`^${GAME}/docs/([\\w-]+/)*[\\w-]+\\.md$`),
];

/** Names with a better message than "does not belong here" */
const forbidden = [
    [/(^|\/)\.env(\.|$)/i, 'local settings'],
    [/(^|\/)local\//i, 'local work (local/ is never part of the repository)'],
    [/\.(sfc|smc|fig|swc|rom|srm|mss|cdl)(\.|$)/i, 'a ROM, save or trace'],
    [/(^|\/)(extracted|rebuilt)(-[\w-]+)?\//i, 'an extracted or rebuilt folder'],
    [/(^|\/)payload\.zip$/i, 'a payload'],
    [/\.(zip|7z|rar|gz|tgz|tar|xz|bz2)$/i, 'an archive'],
    [/\.(png|jpe?g|gif|bmp|webp|tiff?|ico|mp4|webm|mkv|avi)$/i, 'a screenshot or video'],
    [/\.(wav|mp3|ogg|flac|m4a|opus|spc|brr|midi?|it|xm|sf2)$/i, 'converted audio'],
    [/\.(tbl|table)$/i, 'a string table'],
    [/\.(ips|bps|ups|xdelta)$/i, 'a binary patch'],
];

const MAGIC = [
    ['89504e47', 'a PNG image'], ['ffd8ff', 'a JPEG image'], ['47494638', 'a GIF image'], ['424d', 'a BMP image'],
    ['504b0304', 'a ZIP archive'], ['1f8b', 'a gzip archive'], ['377abcaf', 'a 7z archive'], ['52617221', 'a RAR archive'],
    ['52494646', 'a RIFF file (WAV, WebP or AVI)'], ['4f676753', 'an Ogg file'], ['494433', 'an MP3 file'], ['664c6143', 'a FLAC file'],
    ['534e45532d535043', 'an SPC file'], ['4d546864', 'a MIDI file'],
];

/** The internal header of a SNES ROM: a checksum and its complement, with or without a 512-byte copier header */
function hasSnesHeader(data) {
    return [0, 512].some(skip => [0x7fdc, 0xffdc, 0x40ffdc].some(at =>
        data.length >= skip + at + 4 && (data.readUInt16LE(skip + at) ^ data.readUInt16LE(skip + at + 2)) === 0xffff));
}

/** Edited graphics and the like: what to copy from the user's own extract, and the new bytes (`npm run pack`) */
const isAssetDelta = path => path.endsWith('.delta.json') && /\/patches\//.test(path);

const count = (text, pattern) => (text.match(pattern) ?? []).length;

/**
 * The modules a JavaScript file loads: the specifiers of its `import` and `export ... from` statements and of `import(...)`,
 * and `require` for each call of it. The source is read as tokens, so a string or a comment that holds the word
 * `from` or `import` is not taken for one (evermore-F3: a word list with 'from', 'the' was).
 */
export function moduleSpecifiers(source) {
    const tokens = [];
    // after one of these a `/` starts a regular expression, after any other token it divides
    const beforeRegex = /^(?:[-+*%=<>!&|^~?:;,([{}]|=>|return|typeof|instanceof|in|of|new|delete|void|throw|case|do|else|yield|await)$/;
    const braces = [];   // per open `{`: whether it opened `${` of a template literal
    let i = 0;
    const templateRest = () => {
        // from just after ` or }: to the closing ` (pushes the template) or to `${` (opens code)
        while (i < source.length) {
            const c = source[i];
            if (c === '\\') { i += 2; continue; }
            if (c === '`') { i++; tokens.push({ type: 'template' }); return; }
            if (c === '$' && source[i + 1] === '{') { i += 2; braces.push(true); tokens.push({ type: 'punct', value: '${' }); return; }
            i++;
        }
    };
    while (i < source.length) {
        const c = source[i];
        if (/\s/.test(c)) { i++; continue; }
        if (c === '/' && source[i + 1] === '/') { while (i < source.length && source[i] !== '\n') i++; continue; }
        if (c === '/' && source[i + 1] === '*') { const end = source.indexOf('*/', i + 2); i = end < 0 ? source.length : end + 2; continue; }
        if (c === '"' || c === "'") {
            let value = '';
            for (i++; i < source.length && source[i] !== c && source[i] !== '\n'; i++) value += source[i] === '\\' ? source[++i] : source[i];
            i++;
            tokens.push({ type: 'string', value });
            continue;
        }
        if (c === '`') { i++; templateRest(); continue; }
        if (c === '{') { braces.push(false); tokens.push({ type: 'punct', value: c }); i++; continue; }
        if (c === '}') { i++; if (braces.pop()) templateRest(); else tokens.push({ type: 'punct', value: c }); continue; }
        if (c === '/') {
            const prev = tokens.at(-1);
            if (!prev || (prev.type === 'punct' || prev.type === 'name') && beforeRegex.test(prev.value)) {
                let inClass = false;
                for (i++; i < source.length && source[i] !== '\n'; i++) {
                    if (source[i] === '\\') { i++; continue; }
                    if (source[i] === '[') inClass = true;
                    else if (source[i] === ']') inClass = false;
                    else if (source[i] === '/' && !inClass) break;
                }
                i++;
                while (/[a-z]/i.test(source[i] ?? '')) i++;
                tokens.push({ type: 'regex' });
                continue;
            }
        }
        const word = /^[A-Za-z_$][\w$]*|^\d[\w.]*/.exec(source.slice(i, i + 200));
        if (word) { tokens.push({ type: 'name', value: word[0] }); i += word[0].length; continue; }
        const punct = /^(?:=>|\?\.|\.\.\.|[^\w\s])/.exec(source.slice(i, i + 3));
        tokens.push({ type: 'punct', value: punct[0] });
        i += punct[0].length;
    }

    const found = [];
    tokens.forEach((t, k) => {
        if (t.type !== 'name') return;
        const next = tokens[k + 1], after = tokens[k + 2], prev = tokens[k - 1];
        if (prev?.type === 'punct' && (prev.value === '.' || prev.value === '?.')) return;   // a property: x.import, x.from
        if (t.value === 'from' && next?.type === 'string') found.push(next.value);
        else if (t.value === 'import' && next?.type === 'string') found.push(next.value);
        else if (t.value === 'import' && next?.value === '(') found.push(after?.type === 'string' ? after.value : '(computed)');
        else if (t.value === 'require' && next?.value === '(') found.push('require');
    });
    return found;
}

/** What is wrong with the content of a file, or null */
export function contentProblem(path, data, romHashes = new Set()) {
    if (romHashes.has(createHash('sha1').update(data).digest('hex'))) return 'is a ROM named in a game.json';
    if (data.length >= 0x8000 && data.includes(0) && hasSnesHeader(data)) return 'looks like a SNES ROM';
    const hex = data.subarray(0, 8).toString('hex');
    const magic = MAGIC.find(([m]) => hex.startsWith(m) && (m.length > 4 || data.includes(0)));
    if (magic) return `is ${magic[1]}`;
    let text;
    try { text = new TextDecoder('utf-8', { fatal: true }).decode(data); } catch { return 'is a binary file'; }
    if (/[\0-\x08\x0e-\x1f]/.test(text)) return 'is a binary file';
    if (data.length > MAX_SIZE) return `has ${data.length} bytes (at most ${MAX_SIZE})`;
    if (/[A-Za-z0-9+/]{1000}/.test(text) && !isAssetDelta(path)) return 'holds a long run of encoded data';
    if (/(?:[0-9A-Fa-f]{2}[\s,]+){400}/.test(text)) return 'holds a long run of encoded data';
    if (count(text, /^\s*(?:\/|\*|\$)?[0-9A-Fa-f]{2,6}\s*=.{0,40}$/gm) >= 24) return 'looks like a string table';
    if (count(text, /^\s*\$?[0-9A-Fa-f]{4,6}:?\s+(?:[0-9A-Fa-f]{2}\s+){1,4}[A-Z][A-Z0-9]{1,4}\b/gm) >= 60) return 'looks like a disassembly listing';
    // Text the extractor writes: address tags, or a whole file with its bank and labels by address
    if (count(text, /;\s*\{\d+\}/g) >= 3) return 'looks like extracted assembly (address tags)';
    if (!path.startsWith('scripts/') && /^\?BANK\s/m.test(text) && count(text, /^\w+_[0-9A-F]{6}\s*[:{[]/gm) >= 8) return 'looks like extracted assembly';
    return null;
}

export function pathProblem(path) {
    const known = forbidden.find(([pattern]) => pattern.test(path));
    if (known) return `is ${known[1]}`;
    return allowed.some(pattern => pattern.test(path)) ? null : 'does not belong here (see `allowed` in scripts/check.mjs)';
}

const compile = root => {
    const ajv = new Ajv({ allErrors: true, strict: true, strictTypes: false, strictRequired: false, strictTuples: false });
    const dir = join(root, 'schema/v1');
    for (const file of readdirSync(dir)) ajv.addSchema(JSON.parse(readFileSync(join(dir, file), 'utf-8')));
    return name => ajv.getSchema(`gaia-games:v1/${name}`);
};

export function schemaOf(path) {
    if (/^local\/[^/]+\/timings\/[^/]+\.json$/.test(path)) return 'timings';   // never committed: for the test of the format
    if (path === 'mapping/index.json') return 'mapping-index';
    if (path.startsWith('metrics/')) return path === 'metrics/settings.json' ? 'metrics-settings' : path.includes('/traces/') ? 'metrics-trace' : path.endsWith('.history.json') ? 'metrics-history' : path.endsWith('.warnings.json') ? 'metrics-warnings' : 'metrics';
    const file = path.match(new RegExp(`^${GAME}/(.*)\\.json$`))?.[1];
    if (file === undefined || file === 'package') return null;
    if (file === 'game') return 'game';
    if (isAssetDelta(path)) return 'assetDelta';
    if (/^notes\/[^/]+\/(reviews|inlineTables)$/.test(file)) return file.split('/').at(-1);
    if (file.startsWith('notes/')) return file.includes('/comments/') ? 'notes-by-address' : 'notes-by-name';
    if (/^regions\/[^/]+\/names\//.test(file)) return 'names';
    return file.split('/').at(-1);
}

/**
 * The schema check of the pre-commit hook for one file, as a function: (path, value) => problems, [] when it passes or
 * has no schema. The metrics guard (test/metrics-schema.test.mjs) runs it on a report the linked tools just wrote.
 */
export function schemaChecker(root) {
    const schema = compile(root);
    return (path, value) => {
        const name = schemaOf(path);
        if (name === null) return [];
        const validate = schema(name);
        if (!validate) return [`${path}: is not a file of the format`];
        return validate(value) ? [] : validate.errors.slice(0, 5).map(e => `${path}: ${e.instancePath || '/'} ${e.message}${e.params?.additionalProperty ? ` ('${e.params.additionalProperty}')` : ''}`);
    };
}

/** Rules between the files of one game */
function gameProblems(game, read, paths) {
    const problems = [], bad = (file, message) => problems.push(`${game}/${file}: ${message}`);
    for (const file of ['game.json', 'package.json', 'NOTICE.md', 'LICENSE', 'README.md']) if (!paths.has(`${game}/${file}`)) bad(file, 'is missing');
    if (problems.length) return problems;
    let manifest, pkg;
    try { manifest = JSON.parse(read(`${game}/game.json`)); pkg = JSON.parse(read(`${game}/package.json`)); } catch { return problems; }   // reported as invalid JSON
    if (game !== `games/${manifest.id}`) bad('game.json', `id is '${manifest.id}', which is not the folder name`);
    if (pkg.name !== packageName(manifest.id)) bad('package.json', `name is '${pkg.name}': a game is published as ${packageName(manifest.id)}, named by its id`);
    if (RESERVED.includes(manifest.id)) bad('game.json', `id '${manifest.id}' is the name of a package of gaia-kit (@gaialabs/${manifest.id}): choose another id`);
    if (pkg.version !== manifest.version) bad('package.json', `version ${pkg.version} differs from ${manifest.version} in game.json`);
    for (const key of ['dependencies', 'devDependencies', 'peerDependencies', 'optionalDependencies', 'scripts', 'main', 'bin']) if (pkg[key]) bad('package.json', `must not have ${key}: the package is data`);
    if (!Array.isArray(pkg.files)) bad('package.json', "needs 'files'");
    else if (!pkg.files.includes('docs')) bad('package.json', "'files' needs docs: the documentation goes to npm with the map (decided 2026-12-29)");
    const regions = Object.keys(manifest.regions ?? {});
    for (const region of regions) if (!paths.has(`${game}/regions/${region}/config.json`)) bad(`regions/${region}`, 'has no config.json');
    for (const path of paths) {
        const region = path.match(new RegExp(`^${game}/(?:regions|notes|patches)/([^/]+)/`))?.[1];
        if (region && !regions.includes(region)) problems.push(`${path}: '${region}' is not a region of game.json`);
        if (path.startsWith(`${game}/types/`) && moduleSpecifiers(read(path)).some(m => !/^\.\.?\//.test(m))) problems.push(`${path}: may import only files of types/, because the package has no dependencies and also runs in a browser`);
        if (path.startsWith(`${game}/types/`) && !manifest.code) problems.push(`${path}: code is only allowed when game.json declares it`);
    }
    if ([...paths].some(p => p.startsWith(`${game}/patches/`)) && !paths.has(`${game}/patches/LICENSE`)) bad('patches', 'needs its own LICENSE (MIT-0)');
    if (manifest.code && !paths.has(`${game}/${manifest.code}`)) bad('game.json', `code: ${manifest.code} does not exist`);
    return problems;
}

/** The targets of Markdown links in `text` that lead into local/ or to a path on one computer (C:/..., file:, /Users/...) */
export const localLinks = text => [...text.matchAll(/\]\(<?([^)\s>]+)/g)].map(m => m[1]).filter(href => /(^|\/)local\/|^[a-z]:[\\/]|^file:|^\/(users|home)\//i.test(href));

/**
 * Not errors, but worth a look: a region that owns a file (`own`) it does not have reads none of it; the README and docs,
 * which go to npm and the website, link into local/ or to a path on one computer.
 */
export function gameWarnings(game, read, paths) {
    let manifest;
    try { manifest = JSON.parse(read(`${game}/game.json`)); } catch { return []; }
    const warnings = [];
    for (const [region, r] of Object.entries(manifest.regions ?? {})) for (const file of r.own ?? []) {
        if (!paths.has(`${game}/regions/${region}/${file}.json`)) warnings.push(`${game}/regions/${region}: owns ${file} but has no ${file}.json, so it has none (and does not take that of '${r.extends}')`);
    }
    warnings.push(...packWarnings(game, manifest, read, paths));
    const docs = [...paths].filter(p => p === `${game}/README.md` || (p.startsWith(`${game}/docs/`) && p.endsWith('.md'))).sort();
    const local = docs.map(path => [path, localLinks(read(path))]).filter(([, links]) => links.length);
    if (local.length) warnings.push(`${game}: ${local.reduce((n, [, l]) => n + l.length, 0)} link(s) in ${local.length} file(s) of its README and docs lead into a folder that exists only on a user's computer, such as ${local[0][1][0]} in ${local[0][0]}: name the routine or file instead`);
    return warnings;
}

/**
 * A mapping pack (regions/<region>/mapping.json) is written by hand next to the map, and nothing else reads its labels:
 * an entry whose `label` mnemonics.json of the region does not have, or has at another address, went stale with a rename.
 */
export function packWarnings(game, manifest, read, paths) {
    const warnings = [], number = v => (typeof v === 'number' ? v : parseInt(String(v).replace(/^(0x|\$)/, ''), 16));
    for (const region of Object.keys(manifest.regions ?? {})) {
        const pack = `${game}/regions/${region}/mapping.json`;
        if (!paths.has(pack)) continue;
        // the region's own mnemonics, else those of the region it extends
        let from = region, mnemonics = null;
        for (const seen = new Set(); from && !seen.has(from); from = manifest.regions[from]?.extends) {
            seen.add(from);
            if (paths.has(`${game}/regions/${from}/mnemonics.json`)) { try { mnemonics = JSON.parse(read(`${game}/regions/${from}/mnemonics.json`)); } catch { /* reported as invalid JSON */ } break; }
        }
        let entries;
        try { const p = JSON.parse(read(pack)); entries = [...(p.segments ?? []), ...(p.events ?? []), ...(p.watches ?? [])]; } catch { continue; }
        if (!mnemonics) continue;
        const at = new Map(Object.entries(mnemonics).map(([address, name]) => [name, Number(address)]));
        for (const e of entries) {
            if (!e.label) continue;
            const ram = number(e.ram), has = at.get(e.label);
            if (has === undefined) warnings.push(`${pack}: '${e.id}' has the label ${e.label}, which mnemonics.json of ${from} does not have: it was renamed or removed. Give the name the map has now, and raise "version"`);
            else if (has !== ram && has !== 0x7E0000 + ram) warnings.push(`${pack}: '${e.id}' watches $${ram.toString(16).toUpperCase()}, but ${e.label} is at $${has.toString(16).toUpperCase()} in mnemonics.json of ${from}`);
        }
    }
    return warnings;
}

/** What npm would publish. Its `files` list can bring in files that Git ignores. */
function packedFiles(root, game) {
    const run = spawnSync('npm pack --dry-run --json --ignore-scripts', { cwd: join(root, game), encoding: 'utf-8', shell: true });
    if (run.status !== 0) throw new Error(`npm pack failed in ${game}: ${run.stderr}`);
    const result = JSON.parse(run.stdout);
    return (Array.isArray(result) ? result : Object.values(result)).flatMap(p => p.files.map(f => `${game}/${f.path}`));
}

/** Files of the index by path, read with one Git process: the pre-commit hook must be quick */
export function readIndex(root, paths) {
    if (!paths.length) return new Map();
    const out = execFileSync('git', ['cat-file', '--batch'], { cwd: root, input: paths.map(p => `:${p}\n`).join(''), maxBuffer: 1 << 30 });
    const files = new Map();
    let at = 0;
    for (const path of paths) {
        const end = out.indexOf(10, at), size = Number(/^[0-9a-f]+ blob (\d+)$/.exec(out.toString('utf-8', at, end))?.[1] ?? NaN);
        if (Number.isNaN(size)) throw new Error(`Git cannot read ${path} from the index`);
        files.set(path, out.subarray(end + 1, end + 1 + size));
        at = end + 1 + size + 1;
    }
    return files;
}

export function checkRepository(root, { staged = false, game: only = null } = {}) {
    const git = (...args) => execFileSync('git', args, { cwd: root, maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'pipe'] });
    const scope = only ? ['--', `games/${only}`, `metrics/${only}`] : [];
    const listed = git('ls-files', '-z', ...(staged ? ['--cached'] : ['--cached', '--others', '--exclude-standard']), ...scope).toString('utf-8').split('\0').filter(Boolean);
    if (only && !listed.length) throw new Error(`there is no games/${only}`);
    const tracked = new Set(git('ls-files', '-z', '--cached', ...scope).toString('utf-8').split('\0').filter(Boolean));
    const cache = staged ? readIndex(root, listed) : new Map();
    const bytes = path => {
        if (!cache.has(path)) cache.set(path, staged || !existsSync(join(root, path)) ? git('show', `:${path}`) : readFileSync(join(root, path)));
        return cache.get(path);
    };
    const text = path => bytes(path).toString('utf-8').replace(/^\uFEFF/, '');

    // A file that is gone from the disk but still in the index is about to be removed: only --staged looks at it
    const paths = new Set(listed.filter(p => staged || existsSync(join(root, p))));
    const games = [...new Set([...paths].map(p => p.match(/^games\/[^/]+(?=\/)/)?.[0]).filter(Boolean))].sort();
    if (!staged) for (const game of games) if (paths.has(`${game}/package.json`)) for (const p of span('npm pack --dry-run', () => packedFiles(root, game))) paths.add(p);

    const problems = [], hashes = new Set();
    for (const game of games) {
        try { for (const r of Object.values(JSON.parse(text(`${game}/game.json`)).regions)) hashes.add(r.sha1); } catch { /* reported below */ }
    }
    const schemaProblems = span('load schemas', () => schemaChecker(root));
    span('check files', () => { for (const path of [...paths].sort()) {
        if (!staged && lstatSync(join(root, path)).isSymbolicLink()) { problems.push(`${path}: is a link`); continue; }
        const data = bytes(path);
        const problem = pathProblem(path) ?? contentProblem(path, data, hashes);
        const content = contentProblem(path, data, hashes);
        if (problem) { problems.push(`${path}: ${problem}${content && content !== problem ? `; it also ${content}` : ''}`); continue; }
        if (!path.endsWith('.json')) continue;
        let value;
        try { value = JSON.parse(text(path)); } catch (error) { problems.push(`${path}: is not valid JSON (${error.message})`); continue; }
        problems.push(...schemaProblems(path, value));
    } });
    for (const game of games) problems.push(...gameProblems(game, text, paths));
    for (const path of paths) {   // a report of a region that is not there would show up on the site
        const [, id, name] = /^metrics\/([^/]+)\/((?:traces\/)?[^/]+)\.json$/.exec(path) ?? [];
        if (!id) continue;
        let regions = [];
        try { regions = Object.keys(JSON.parse(text(`games/${id}/game.json`)).regions); } catch { /* there is no such game */ }
        const known = name.startsWith('traces/') ? regions.some(r => name.startsWith(`traces/${r}-`)) : regions.includes(name.replace(/\.(history|warnings)$/, ''));
        if (!known) problems.push(`${path}: is about a region that games/${id} does not have`);
    }
    const warnings = games.flatMap(game => gameWarnings(game, text, paths));
    return { problems, warnings, files: paths.size, games, tracked: tracked.size };
}

if (import.meta.url === pathToFileURL(resolve(process.argv[1] ?? '')).href) {
    const staged = process.argv.includes('--staged'), game = process.argv.slice(2).find(a => !a.startsWith('--')) ?? null;
    const { problems, warnings, files, games } = span('check repository', () => checkRepository(resolve(import.meta.dirname, '..'), { staged, game }));
    for (const p of problems) console.error(`  X ${p}`);
    for (const w of warnings) console.log(`  ! ${w}`);
    console.log(problems.length ? `Check: ${problems.length} problem(s)` : `Check: OK (${files} files, ${games.length} game(s)${staged ? ', staged content' : ''})`);
    if (problems.length) process.exitCode = 1;
}
