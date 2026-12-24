// The accepted extract of a region ("truth"), and what a change to the map or to gaia-core does to it.
//
// local/<game>/truth/<region>/ is a Git repository of its own that is never pushed. Its last commit is the truth; its
// files are the newest extract and artifacts. So every Git tool shows the difference, and accepting is a commit.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { artifactSections, compareArtifacts } from './artifacts.mjs';

const STATE = '.git/gaia-compare.json';   // of the last compare; not part of the truth

/** Git in the truth repository, without the user's hooks, signing, line-end settings or name */
function git(dir, ...args) {
    const settings = ['core.hooksPath=.git/no-hooks', 'commit.gpgsign=false', 'core.autocrlf=false', 'core.safecrlf=false', 'core.quotePath=false',
        'core.excludesFile=', 'core.attributesFile=', 'core.longpaths=true', 'gc.autoDetach=false', 'diff.renameLimit=0', 'user.name=gaia-games', 'user.email=gaia-games@localhost'];
    const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => !/^GIT_(DIR|WORK_TREE|INDEX_FILE|PREFIX)$/.test(key)));
    return execFileSync('git', [...settings.flatMap(s => ['-c', s]), ...args], { cwd: dir, env, encoding: 'utf-8', maxBuffer: 1 << 30, stdio: ['ignore', 'pipe', 'pipe'] });
}

const filesIn = (dir, skip = () => false) => !existsSync(dir) ? [] : readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter(e => e.isFile()).map(e => join(e.parentPath, e.name).slice(dir.length + 1).replaceAll('\\', '/')).filter(f => !skip(f)).sort();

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
    // .packed is a second form of the file next to it, .extract-state.json only has times
    mirror(extractedDir, join(dir, 'extracted'), file => file.endsWith('.packed') || file === '.extract-state.json');
    const folder = join(dir, 'artifacts');
    mkdirSync(folder, { recursive: true });
    for (const file of filesIn(folder)) if (!(file in artifacts)) rmSync(join(folder, file));
    for (const [file, text] of Object.entries(artifacts)) if (!existsSync(join(folder, file)) || readFileSync(join(folder, file), 'utf-8') !== text) writeFileSync(join(folder, file), text);
    git(dir, 'add', '--all', '--intent-to-add', '.');   // so that a diff shows new files too
    writeFileSync(join(dir, STATE), JSON.stringify(state));
}

export const lastState = dir => existsSync(join(dir, STATE)) ? JSON.parse(readFileSync(join(dir, STATE), 'utf-8')) : null;

/** What differs from the truth: changed files with their added and removed lines, and the lists of files and labels */
export function differences(dir) {
    const fields = git(dir, 'diff', '-M', '--numstat', '-z', 'HEAD', '--').split('\0'), files = [];
    for (let i = 0; i < fields.length - 1; i++) {
        const [added, removed, path] = fields[i].split('\t');
        const binary = added === '-';
        // A rename has an empty path here, then the old and the new one
        const [from, to] = path ? [path, path] : [fields[++i], fields[++i]];
        files.push({ from, to, added: binary ? null : +added, removed: binary ? null : +removed });
    }
    const status = new Map(git(dir, 'diff', '-M', '--name-status', '-z', 'HEAD', '--').match(/[AMDT]\0[^\0]+|R\d+\0[^\0]+\0[^\0]+/g)?.map(e => [e.split('\0').at(-1), e[0]]) ?? []);
    for (const file of files) file.status = status.get(file.to) ?? 'M';

    const read = text => { try { return JSON.parse(text()); } catch { return undefined; } };
    const artifacts = load => ({ layout: read(() => load('artifacts/layout.json')), labels: read(() => load('artifacts/master-lookup.json')) });
    const old = artifacts(file => git(dir, 'show', `HEAD:${file}`)), now = artifacts(file => readFileSync(join(dir, file), 'utf-8'));
    const lists = compareArtifacts(old, now);
    return { files, lists, sections: artifactSections(lists, old, now) };
}

/** Every changed line: the asm first, then the lists of files and labels */
export const writeDiff = (dir, file) => writeFileSync(file, git(dir, 'diff', '-M', 'HEAD', '--', 'extracted') + git(dir, 'diff', 'HEAD', '--', 'artifacts'));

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
