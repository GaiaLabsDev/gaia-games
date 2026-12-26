// What a region has to pass, from what it passed before. Nobody marks a region as finished or unfinished.
import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const readJson = path => existsSync(path) ? JSON.parse(readFileSync(path, 'utf-8')) : null;

/** Git's ID of a game folder as it is on disk. The index of the user stays as it is. */
export function folderId(root, id) {
    const temp = mkdtempSync(join(tmpdir(), 'gaia-index-'));
    const git = (args, env = {}) => execFileSync('git', args, { cwd: root, encoding: 'utf-8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, ...env } }).trim();
    try {
        const index = resolve(root, git(['rev-parse', '--git-path', 'index'])), env = { GIT_INDEX_FILE: join(temp, 'index') };
        if (existsSync(index)) copyFileSync(index, env.GIT_INDEX_FILE);
        git(['add', '--all', '--', `games/${id}`], env);
        return git(['write-tree', `--prefix=games/${id}/`], env);
    } finally { rmSync(temp, { recursive: true, force: true }); }
}

/** The version in which a region first passed the byte-exact test, or null. A pass with another ROM does not count */
export function passedRelease(report, region, sha1) {
    const tested = report?.regions?.[region];
    if (!tested || tested.rom !== sha1) return null;
    return tested.passedSince ?? (tested.result === 'pass' ? report.version : null);
}

/**
 * Whether a region must pass the byte-exact test: it did in a release, or at the last commit with a metrics report.
 * Before that it may fail, so that a map can grow in the open.
 */
export function mustPass(root, id, region) {
    const sha1 = readJson(join(root, 'games', id, 'game.json'))?.regions?.[region]?.sha1;
    const report = readJson(join(root, 'metrics', id, `${region}.json`));
    return passedRelease(readJson(join(root, 'releases', `${id}.json`)), region, sha1) !== null || (report?.test === 'pass' && report.rom.sha1 === sha1);
}
