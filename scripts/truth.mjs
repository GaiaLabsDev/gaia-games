// The accepted extract of a region ("truth"), and what a change to the map or to gaia-core does to it.
//
// local/<game>/truth/<region>/ is a Git repository of its own that is never pushed. Its last commit is the truth; its
// files are the newest extract and artifacts. So every Git tool shows the difference, and accepting is a commit.
//
// The base of a step (brainlord-F5): `npm run commit` keeps the extract and artifacts of each commit as a commit of
// their own under refs/gaia/step-base, beside the truth and never on its branch. `compare` also shows what changed
// since then, so an agent sees what its step did while the truth stays User's checkpoint: HEAD, the working copy, the
// index and the state of the last compare are not touched, and accept works as before.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { artifactSections, compareArtifacts } from './artifacts.mjs';

const STATE = '.git/gaia-compare.json';   // of the last compare; not part of the truth
export const BASE = 'refs/gaia/step-base';   // the build of the last `npm run commit`; not part of the truth

/** Git in the truth repository, without the user's hooks, signing, line-end settings or name */
const git = (dir, ...args) => gitWith(dir, {}, ...args);

/** The same with an index of its own (`index`), text on stdin (`input`), or run in another folder (`cwd`) */
function gitWith(dir, { index = null, input = null, cwd = dir }, ...args) {
    const settings = ['core.hooksPath=.git/no-hooks', 'commit.gpgsign=false', 'core.autocrlf=false', 'core.safecrlf=false', 'core.quotePath=false',
        'core.excludesFile=', 'core.attributesFile=', 'core.longpaths=true', 'gc.autoDetach=false', 'diff.renameLimit=0', 'user.name=gaia-games', 'user.email=gaia-games@localhost'];
    const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => !/^GIT_(DIR|WORK_TREE|INDEX_FILE|PREFIX)$/.test(key)));
    if (index) env.GIT_INDEX_FILE = index;
    return execFileSync('git', [...settings.flatMap(s => ['-c', s]), ...args], { cwd, env, encoding: 'utf-8', maxBuffer: 1 << 30, input: input ?? undefined, stdio: [input === null ? 'ignore' : 'pipe', 'pipe', 'pipe'] });
}

const filesIn = (dir, skip = () => false) => !existsSync(dir) ? [] : readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter(e => e.isFile()).map(e => join(e.parentPath, e.name).slice(dir.length + 1).replaceAll('\\', '/')).filter(f => !skip(f)).sort();

/** What putResult leaves out of an extract: .packed is a second form of the file next to it, .extract-state.json only has times */
const notKept = file => file.endsWith('.packed') || file === '.extract-state.json';

/** Makes `to` hold the files of `from`. Files that stay the same are not touched. */
function mirror(from, to, skip) {
    const wanted = new Set(filesIn(from, skip));
    for (const file of filesIn(to)) if (!wanted.has(file)) rmSync(join(to, file));
    for (const file of wanted) {
        const data = readFileSync(join(from, file)), target = join(to, file);
        if (existsSync(target) && readFileSync(target).equals(data)) continue;
        mkdirSync(dirname(target), { recursive: true });
        writeFileSync(target, data);
    }
}

export const hasTruth = dir => existsSync(join(dir, '.git')) && (() => { try { git(dir, 'rev-parse', '--verify', '-q', 'HEAD'); return true; } catch { return false; } })();

/** Puts a new extract and its artifacts into the working copy. `artifacts` is file name -> text. */
export function putResult(dir, extractedDir, artifacts, state) {
    mkdirSync(dir, { recursive: true });
    if (!existsSync(join(dir, '.git'))) git(dir, 'init', '-q', '-b', 'truth');
    git(dir, 'config', 'core.autocrlf', 'false');   // for the user's own Git tools, which would warn about every file
    mirror(extractedDir, join(dir, 'extracted'), notKept);
    const folder = join(dir, 'artifacts');
    mkdirSync(folder, { recursive: true });
    for (const file of filesIn(folder)) if (!(file in artifacts)) rmSync(join(folder, file));
    for (const [file, text] of Object.entries(artifacts)) if (!existsSync(join(folder, file)) || readFileSync(join(folder, file), 'utf-8') !== text) writeFileSync(join(folder, file), text);
    git(dir, 'add', '--all', '--intent-to-add', '.');   // so that a diff shows new files too
    writeFileSync(join(dir, STATE), JSON.stringify(state));
}

export const lastState = dir => existsSync(join(dir, STATE)) ? JSON.parse(readFileSync(join(dir, STATE), 'utf-8')) : null;

/**
 * Keeps an extract and its artifacts (file name -> text) as the base of the next step, in the truth repository `dir`
 * when there is one. Returns the commit, or null without a truth
 */
export function keepBase(dir, extractedDir, artifacts, message) {
    if (!hasTruth(dir)) return null;
    const temp = mkdtempSync(join(tmpdir(), 'gaia-base-')), index = join(temp, 'index');
    try {
        const files = filesIn(extractedDir, notKept);
        gitWith(dir, { index, input: files.join('\0'), cwd: extractedDir }, `--git-dir=${join(dir, '.git')}`, '--work-tree=.', 'update-index', '--add', '-z', '--stdin');
        const extracted = gitWith(dir, { index }, 'write-tree').trim();
        rmSync(index);
        gitWith(dir, { index }, 'read-tree', '--prefix=extracted/', extracted);
        for (const [file, text] of Object.entries(artifacts)) {
            const blob = gitWith(dir, { input: text }, 'hash-object', '-w', '--stdin').trim();
            gitWith(dir, { index }, 'update-index', '--add', '--cacheinfo', `100644,${blob},artifacts/${file}`);
        }
        const tree = gitWith(dir, { index }, 'write-tree').trim(), commit = gitWith(dir, {}, 'commit-tree', tree, '-p', 'HEAD', '-m', message).trim();
        git(dir, 'update-ref', BASE, commit);
        return commit;
    } finally { rmSync(temp, { recursive: true, force: true }); }
}

/** The base of this step: { commit, message }, or null when `npm run commit` has not kept one yet */
export function baseOf(dir) {
    if (!existsSync(join(dir, '.git'))) return null;
    try { return { commit: git(dir, 'rev-parse', '--verify', '-q', BASE).trim(), message: git(dir, 'log', '-1', '--format=%s', BASE).trim() }; } catch { return null; }
}

/** What differs from the truth (or from `ref`): changed files with their added and removed lines, and the lists of files and labels */
export function differences(dir, ref = 'HEAD') {
    const fields = git(dir, 'diff', '-M', '--numstat', '-z', ref, '--').split('\0'), files = [];
    for (let i = 0; i < fields.length - 1; i++) {
        const [added, removed, path] = fields[i].split('\t');
        const binary = added === '-';
        // A rename has an empty path here, then the old and the new one
        const [from, to] = path ? [path, path] : [fields[++i], fields[++i]];
        files.push({ from, to, added: binary ? null : +added, removed: binary ? null : +removed });
    }
    const status = new Map(git(dir, 'diff', '-M', '--name-status', '-z', ref, '--').match(/[AMDT]\0[^\0]+|R\d+\0[^\0]+\0[^\0]+/g)?.map(e => [e.split('\0').at(-1), e[0]]) ?? []);
    for (const file of files) file.status = status.get(file.to) ?? 'M';

    const read = text => { try { return JSON.parse(text()); } catch { return undefined; } };
    const artifacts = load => ({ layout: read(() => load('artifacts/layout.json')), labels: read(() => load('artifacts/master-lookup.json')) });
    const old = artifacts(file => git(dir, 'show', `${ref}:${file}`)), now = artifacts(file => readFileSync(join(dir, file), 'utf-8'));
    const lists = compareArtifacts(old, now);
    return { files, lists, sections: artifactSections(lists, old, now) };
}

/** Every changed line: the asm first, then the lists of files and labels */
export const writeDiff = (dir, file, ref = 'HEAD') => writeFileSync(file, git(dir, 'diff', '-M', ref, '--', 'extracted') + git(dir, 'diff', ref, '--', 'artifacts'));

/** Makes the working copy the truth. Returns false when it already is. */
export function commitTruth(dir, message) {
    git(dir, 'add', '--all', '.');
    if (hasTruth(dir) && !git(dir, 'status', '--porcelain')) return false;
    git(dir, 'commit', '-q', '-m', message);
    return true;
}

/** One value for everything the extract depends on, to see whether something changed since the last compare */
export function inputHash(...folders) {
    const hash = createHash('sha1');
    for (const folder of folders) for (const file of filesIn(folder, f => /(^|\/)(docs|README\.md)(\/|$)|\.(d\.[cm]?ts|map)$/.test(f))) hash.update(file).update('\0').update(readFileSync(join(folder, file)));
    return hash.digest('hex');
}

/** The files of `path` in `root` as they were at a commit, below `target` */
export function filesAtCommit(root, ref, path, target) {
    const commit = execFileSync('git', ['rev-parse', '--verify', '--end-of-options', `${ref}^{commit}`], { cwd: root, encoding: 'utf-8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
    const env = { ...process.env, GIT_INDEX_FILE: join(target, 'index') };
    execFileSync('git', ['read-tree', `${commit}:${path}`], { cwd: root, env, stdio: 'pipe' });
    execFileSync('git', ['checkout-index', '-a', `--prefix=${join(target, path).replaceAll('\\', '/')}/`], { cwd: root, env, stdio: 'pipe' });
    return commit;
}
