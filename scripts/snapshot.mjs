// Measures one commit of dev while others go on working, brings the reports back into dev, and leaves a branch for main.
//
//   npm run snapshot [-- "<paragraph>" ...]    each text goes below the message of the commits, such as Co-Authored-By
//     --dry-run          only says which games have an older report than their map
//     --ref=<commit>     another commit than the newest of dev
//     --base=<commit>    what it goes to: origin/main, which is fetched first
//     --all              measures every game, also those whose report is up to date: after a release of gaia-analysis
//     --jobs=<n>         how many games at a time (3)
//     --no-merge         leaves dev as it is. So does --ref
//
// Everything happens in a worktree in the temp folder, with a local/ of its own (only the committed plans of each game,
// for the P1 check) and the packages of package.json, which are those that main is tested with. So files that agents have not committed do not count, and their work stays as it is.
// It ends with a branch snapshot/<date>-<commit>, or with none when anything failed. The branch then goes into the local
// dev, so that both have the same numbers: dev moves forward in one step, to a commit made in the worktree, and Git
// refuses that step if it would touch a file that somebody is changing. It never pushes.
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { setTimeout as wait } from 'node:timers/promises';
import { toolBuilds, toolState } from './tools.mjs';
import { localDir } from './local.mjs';
import { childEnv, span, timedRun } from './timings.mjs';

function git(cwd, args, { input, may = false } = {}) {
    const run = spawnSync('git', args, { cwd, input, encoding: 'utf-8', maxBuffer: 1 << 28 });
    if (run.status !== 0 && !may) throw new Error(`git ${args[0]} failed: ${`${run.stdout ?? ''}${run.stderr ?? run.error?.message ?? ''}`.trim()}`);
    return run.status === 0 ? run.stdout.trimEnd() : null;   // `status` lines may begin with a space
}
const list = text => (text ?? '').split('\0').filter(Boolean);
const romVariable = (id, region) => `${id}_${region}_ROM`.replaceAll('-', '_').toUpperCase();

/**
 * The regions whose report does not belong to the map of `commit`: [{ id, region, why }]. Reads only what is committed.
 * With `core`, also those measured with another build of gaia-core: agents run the newest one, and a map can need what is
 * not published yet. The version alone does not say it.
 */
export function outdated(root, commit, { all = false, core = null } = {}) {
    const json = path => JSON.parse(git(root, ['show', `${commit}:${path}`], { may: true }) ?? 'null'), found = [];
    const files = path => list(git(root, ['ls-tree', '-z', '--name-only', commit, '--', path]));
    for (const id of files('games/').map(path => path.slice('games/'.length))) {
        const manifest = json(`games/${id}/game.json`);
        if (!manifest) continue;
        const folder = git(root, ['rev-parse', `${commit}:games/${id}`]), traces = files(`metrics/${id}/traces/`).filter(f => f.endsWith('.json'));
        for (const region of Object.keys(manifest.regions)) {
            const report = json(`metrics/${id}/${region}.json`), own = traces.filter(f => json(f).region === region).map(f => f.split('/').at(-1)).sort();
            const why = !report ? 'was never measured' : report.folder !== folder ? `its map changed after ${report.date}`
                : JSON.stringify(own) !== JSON.stringify([...report.traces ?? []].sort()) ? 'its traces changed' : core && report.core?.build !== core ? 'was measured with another build of gaia-core' : all ? 'measured again (--all)' : null;
            if (why) found.push({ id, region, why });
        }
    }
    return found;
}

/**
 * Copies the plans of each game, as committed in its own history (local/<game> is a repository), into `local`: the P1
 * check reads them for the differing code twins (User decision 2026-12-30). Only the .md files under plans/, not
 * audit/ or archive/ (the check skips them), and nothing that is not committed. A game without a history gets none,
 * and its check reads "not checked". Returns the ids that got plans.
 */
export function copyPlans(root, local, ids, env = process.env) {
    const copied = [];
    for (const id of ids) {
        const from = localDir(root, id, env);
        if (!existsSync(join(from, '.git'))) continue;
        const files = list(git(from, ['ls-tree', '-r', '-z', '--name-only', 'HEAD', '--', 'plans/'], { may: true }))
            .filter(f => f.endsWith('.md') && !/^plans\/(audit|archive)\//.test(f));
        for (const file of files) {
            const to = join(local, id, file);
            mkdirSync(dirname(to), { recursive: true });
            writeFileSync(to, git(from, ['show', `HEAD:${file}`]));
        }
        if (files.length) copied.push(id);
    }
    return copied;
}

/**
 * Merges `base` into the worktree. A report and its history are one thing: when both sides measured a region, those of
 * the worktree stay, and not a mixture of both.
 */
export function mergeBase(dir, base, message) {
    if (git(dir, ['merge-base', '--is-ancestor', base, 'HEAD'], { may: true }) !== null) return false;
    const from = git(dir, ['merge-base', base, 'HEAD']);
    git(dir, ['merge', '--quiet', '--no-ff', '--no-commit', base], { may: true });
    if (git(dir, ['rev-parse', '--verify', '--quiet', 'MERGE_HEAD'], { may: true }) === null) throw new Error(`cannot merge ${base}`);
    const reports = new Set(list(git(dir, ['diff', '-z', '--name-only', from, 'HEAD', '--', 'metrics'])).filter(f => /^metrics\/[^/]+\/[^/]+\.json$/.test(f)).map(f => f.replace(/(\.history)?\.json$/, '')));
    for (const name of reports) for (const path of list(git(dir, ['ls-tree', '-z', '--name-only', 'HEAD', '--', `${name}.json`, `${name}.history.json`]))) git(dir, ['checkout', 'HEAD', '--', path]);
    const left = list(git(dir, ['diff', '-z', '--name-only', '--diff-filter=U']));
    if (left.length) throw new Error(`${base} has changes that dev does not have, and they conflict: ${left.join(', ')}. Merge it into dev first`);
    git(dir, ['commit', '--quiet', '--file=-'], { input: message });
    return true;
}

/**
 * Brings `branch` into dev, wherever dev is checked out. `dir` is a worktree for the merge that is needed when dev moved on
 * meanwhile; reports that agents committed since then stay. Returns null, or why dev is as it was.
 */
export async function intoDev(root, dir, branch, message, { tries = 5, pause = 1000 } = {}) {
    let why = '';
    for (let n = 0; n < tries; n++) {
        if (n) await wait(pause);
        const tip = git(root, ['rev-parse', 'refs/heads/dev']), has = (commit, part) => git(root, ['merge-base', '--is-ancestor', part, commit], { may: true }) !== null;
        if (has(tip, branch)) return null;
        try {
            git(dir, ['switch', '--quiet', '--detach', has(branch, tip) ? branch : tip]);
            mergeBase(dir, branch, message);
            const commit = git(dir, ['rev-parse', 'HEAD']);
            const at = git(root, ['worktree', 'list', '--porcelain']).split('\n\n').find(w => w.split('\n').includes('branch refs/heads/dev'))?.split('\n')[0].slice('worktree '.length);
            // --ff-only fails when an agent committed since `tip` was read: then again, from the new one
            if (at) git(at, ['merge', '--quiet', '--ff-only', commit]); else git(root, ['update-ref', 'refs/heads/dev', commit, tip]);
            return null;
        } catch (error) {
            why = error.message;
            git(dir, ['reset', '--quiet', '--hard'], { may: true });   // a merge that stopped, in the temp worktree
        }
    }
    return why;
}

/** Runs a script of the worktree. { ok, out } */
const node = (dir, env, ...args) => new Promise(done => {
    const run = spawn(process.execPath, args, { cwd: dir, env: childEnv(env) });
    let out = '';
    for (const stream of [run.stdout, run.stderr]) stream.setEncoding('utf-8').on('data', text => { out += text; });
    run.on('error', error => done({ ok: false, out: error.message })).on('close', status => done({ ok: status === 0, out }));
});

const STEPS = {
    install(dir) {
        const run = spawnSync('npm install --ignore-scripts --no-package-lock --no-audit --no-fund', { cwd: dir, shell: true, encoding: 'utf-8' });
        if (run.status !== 0) throw new Error(`npm install failed: ${run.stdout}${run.stderr}`);
    },
    /** As `npm run test:check` on GitHub, so without what .env.local sets: the tests make folders of their own */
    test: dir => node(dir, Object.fromEntries(Object.keys(process.env).filter(name => /^GAIA_|_ROM$/.test(name)).map(name => [name, undefined])), '--test', '--test-reporter=tap', 'test/*.test.mjs'),
    measure: (dir, env, id) => node(dir, env, 'scripts/metrics.mjs', 'run', id, '--write'),
    check: (dir, env, base) => node(dir, env, 'scripts/metrics.mjs', 'check', `--base=${base}`, '--branch=main'),
};

/** Returns { branch, commit, measured, merged }, or null when `dryRun`. `steps` replaces what needs npm or a ROM */
export async function snapshot(root, { ref = 'dev', base = 'origin/main', all = false, dryRun = false, merge = ref === 'dev', jobs = 3, texts = [], steps = {}, retry, env = process.env, log = console.log } = {}) {
    const { install, test, measure, check } = { ...STEPS, ...steps }, started = Date.now(), commit = git(root, ['rev-parse', '--verify', `${ref}^{commit}`]), short = commit.slice(0, 7);
    git(root, ['rev-parse', '--verify', `${base}^{commit}`]);
    const show = regions => { for (const { id, region, why } of regions) log(`  ${`${id} ${region}`.padEnd(16)} ${why}`); if (!regions.length) log('  every report is up to date'); };
    log(`${ref} is at ${short}: ${git(root, ['log', '-1', '--format=%s', commit])}`);
    if (dryRun) {
        show(outdated(root, commit, { all }));
        log('A real run also measures what was measured with another gaia-core than the published one');
        return null;
    }

    const branch = `snapshot/${new Date().toISOString().slice(0, 10)}-${short}`;
    if (git(root, ['rev-parse', '--verify', '--quiet', `refs/heads/${branch}`], { may: true })) throw new Error(`there is a branch ${branch} already. To make it again: git branch -D ${branch}`);
    const temp = mkdtempSync(join(tmpdir(), 'gaia-snapshot-')), dir = join(temp, 'games'), local = join(temp, 'local'), message = text => [text, ...texts].join('\n\n');
    let done = false, added = false;
    try {
        git(root, ['worktree', 'add', '--quiet', '-b', branch, dir, commit]);
        added = true;
        mkdirSync(local);
        const planned = copyPlans(root, local, list(git(root, ['ls-tree', '-z', '--name-only', commit, '--', 'games/'])).map(f => f.slice('games/'.length)), env);
        if (planned.length) log(`Plans as committed in local/: ${planned.join(', ')}`);
        span('install', () => install(dir));   // before the first commit: its check needs a package
        if (mergeBase(dir, base, message(`Merge ${base} into the snapshot of ${ref} at ${short}`))) log(`Merged ${base}`);
        // Before the slow part. GitHub tests main with these packages, dev with the newest build of gaia-kit
        const tests = await span('test scripts', () => test(dir));
        if (!tests.ok) throw new Error(`the tests of the scripts fail with the published packages of package.json\n  ${tests.out.split(/\r?\n/).filter(l => /^not ok |^# \w*Error: /.test(l)).slice(0, 8).join('\n  ') || tests.out.trim().split('\n').slice(-6).join('\n  ')}\nIf they pass in this folder, the scripts need a gaia-kit that is not published yet: release that, and change package.json`);
        log('The tests of the scripts pass');
        const regions = outdated(dir, 'HEAD', { all, core: toolBuilds(toolState(dir)).core }), games = [...new Set(regions.map(r => r.id))];
        show(regions);
        const without = regions.filter(({ id, region }) => !env[romVariable(id, region)]);
        if (without.length) throw new Error(`these have to be measured, and their ROM is not set in .env.local: ${without.map(r => `${r.id} ${r.region}`).join(', ')}`);
        const failed = [], queue = [...games];
        await Promise.all(Array.from({ length: Math.min(jobs, queue.length) }, async () => {
            for (let id; (id = queue.shift());) {
                const from = Date.now(), { ok, out } = await span('measure', () => measure(dir, { GAIA_LOCAL: local }, id), { game: id });
                log(`  ${id}: ${ok ? 'measured' : 'FAILED'} in ${Math.round((Date.now() - from) / 1000)} s`);
                if (!ok) failed.push(`${id}: ${out.trim().split('\n').slice(-6).join('\n    ')}`);
            }
        }));
        if (failed.length) throw new Error(`could not measure with the published packages of package.json\n  ${failed.join('\n  ')}\nIf it passes in this folder, the map needs a gaia-kit that is not published yet: release that, and change package.json`);
        const changed = list(git(dir, ['status', '--porcelain', '-z', '--no-renames', '--untracked-files=all'])).map(line => line.slice(3)), other = changed.filter(f => !f.startsWith('metrics/'));
        if (other.length) throw new Error(`measuring changed more than the reports: ${other.join(', ')}`);
        if (changed.length) {
            git(dir, ['add', '--', 'metrics']);
            git(dir, ['commit', '--quiet', '--file=-'], { input: message(`Metrics of ${games.join(', ')}, measured at ${short}`) });
        }
        const result = await span('metrics check', () => check(dir, { GAIA_LOCAL: local }, base));
        log(`\nAs a pull request to main:\n${result.out.trimEnd()}`);
        if (!result.ok) throw new Error('main would refuse this. Repair it on dev, commit, and make a new snapshot');
        done = true;
        const made = git(dir, ['rev-parse', 'HEAD']), why = merge ? await intoDev(root, dir, branch, message(`Merge ${branch} into dev`), retry) : null, merged = merge && why === null;
        log(`\nReady after ${Math.round((Date.now() - started) / 1000)} s: ${branch}`);
        if (merged) log('dev has the same reports now, apart from those that somebody committed meanwhile');
        else if (merge) log(`dev stays as it was, and the next snapshot brings it the reports: ${why}`);
        log(`Nothing was pushed. To send it to main:\n  git push origin ${merged ? 'dev ' : ''}${branch}\n  then open a pull request from ${branch} to main`);
        return { branch, commit: made, measured: games, merged };
    } finally {
        // On Windows, `git worktree remove` follows a link to a package and deletes what it points to. rmSync only takes the link
        rmSync(join(dir, 'node_modules'), { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
        if (added && git(root, ['worktree', 'remove', '--force', dir], { may: true }) === null) log(`Could not remove the worktree ${dir}: close what uses it, then git worktree remove --force "${dir}"`);
        else rmSync(temp, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
        if (added && !done) git(root, ['branch', '--quiet', '-D', branch], { may: true });
    }
}

if (import.meta.url === pathToFileURL(resolve(process.argv[1] ?? '')).href) {
    const root = resolve(import.meta.dirname, '..'), args = process.argv.slice(2), value = name => args.find(a => a.startsWith(`--${name}=`))?.slice(name.length + 3);
    if (existsSync(join(root, '.env.local'))) process.loadEnvFile(join(root, '.env.local'));
    try {
        const unknown = args.find(a => a.startsWith('--') && !/^--(dry-run|all|no-merge|(ref|base|jobs)=.+)$/.test(a)), jobs = Number(value('jobs') ?? 3);
        if (unknown) throw new Error(`unknown option ${unknown}`);
        if (!Number.isInteger(jobs) || jobs < 1) throw new Error('--jobs= needs a number from 1');
        for (const [name, path] of Object.entries(process.env)) if (/_ROM$/.test(name) && path) process.env[name] = resolve(root, path);   // the worktree is elsewhere
        const dryRun = args.includes('--dry-run');
        if (!dryRun && !value('base') && git(root, ['fetch', '--quiet', 'origin', 'main'], { may: true }) === null) throw new Error('cannot fetch origin/main. Without a network: --base=origin/main takes the one that is here');
        await timedRun(root, { command: 'snapshot', game: 'all' }, () => snapshot(root, { ref: value('ref'), base: value('base'), all: args.includes('--all'), dryRun, ...(args.includes('--no-merge') ? { merge: false } : {}), jobs, texts: args.filter(a => !a.startsWith('--')) }));
    } catch (error) { console.error(`\nError: ${error.message}`); process.exitCode = 1; }
}
