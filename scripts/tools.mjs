// Which tools this repository runs: version, build and, when they are linked from a local gaia-kit, its commit.
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { existsSync, lstatSync, readFileSync, readdirSync, realpathSync } from 'node:fs';
import { join, resolve } from 'node:path';

/** { core, analysis }: { version, build, linked, commit, dirty } each, or null when the package or its build is missing */
export function toolState(root) {
    return Object.fromEntries(['core', 'analysis'].map(name => {
        const dir = join(root, 'node_modules/@gaialabs', name), dist = join(dir, 'dist');
        if (!existsSync(join(dir, 'package.json')) || !existsSync(dist)) return [name, null];
        const hash = createHash('sha1');
        for (const file of readdirSync(dist).filter(f => f.endsWith('.mjs')).sort()) hash.update(file).update(readFileSync(join(dist, file)));
        const state = { version: JSON.parse(readFileSync(join(dir, 'package.json'), 'utf-8')).version, build: hash.digest('hex').slice(0, 8), linked: null, commit: null, dirty: false };
        const real = realpathSync(dir);
        if (lstatSync(dir).isSymbolicLink() || real !== resolve(dir)) {
            const git = (...args) => spawnSync('git', args, { cwd: real, encoding: 'utf-8' }).stdout?.trim() ?? '';
            Object.assign(state, { linked: real, commit: git('rev-parse', '--short', 'HEAD') || null, dirty: git('status', '--short', '--', '.') !== '' });
        }
        return [name, state];
    }));
}

/** One line for people */
export const describeTool = (name, t) => t ? `${name} ${t.version}, build ${t.build}${t.linked ? `, linked from ${t.linked} at ${t.commit}${t.dirty ? ' with uncommitted changes' : ''}` : ', from npm'}` : `${name}: not installed`;

/** The builds alone: what a mapping step depends on */
export const toolBuilds = tools => ({ core: tools.core?.build ?? null, analysis: tools.analysis?.build ?? null });
