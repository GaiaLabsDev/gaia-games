// Work in local/<game>/: run a script of your own, or make the folder a Git repository of its own.
//
//   npm run local <game> <script> [args]   runs local/<game>/scripts/<script> (or a path inside local/<game>/) with Node,
//                                          in the repository root, with .env.local loaded and these variables set:
//                                            GAIA_GAME       the game id
//                                            GAIA_GAME_DIR   games/<game>
//                                            GAIA_LOCAL_DIR  local/<game>, or <GAIA_LOCAL>/<game>
//                                          A script that builds its paths from them follows GAIA_LOCAL.
//   npm run local <game> -- --init         makes local/<game>/ a Git repository of its own (no remote), which
//                                          `git clean -fdx` here leaves alone, and the folders of its Mesen server
//                                          (mesen/lib, mesen/raw). `npm run new` does both for a new game.
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { join, relative, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';

/** local/<game>, or <GAIA_LOCAL>/<game> (gaia-core gameWorkspace) */
export function localDir(root, id, env = process.env) {
    return join(env.GAIA_LOCAL ? resolve(root, env.GAIA_LOCAL) : join(root, 'local'), id);
}

export const LOCAL_GITIGNORE = `# Written again by the gaia-games commands, or a Git repository of its own
/extracted/
/rebuilt/
/unpacked/
/truth/
/timings/
# ROM images and saves never go anywhere
*.sfc
*.smc
*.srm
*.mss
`;

/** Makes the local folder of a game a Git repository with that ignore list. Returns false when it already is one. */
export function initLocal(root, id, env = process.env) {
    const dir = localDir(root, id, env);
    if (existsSync(join(dir, '.git'))) return false;
    mkdirSync(dir, { recursive: true });
    if (!existsSync(join(dir, '.gitignore'))) writeFileSync(join(dir, '.gitignore'), LOCAL_GITIGNORE);
    const git = spawnSync('git', ['init', '-q', '-b', 'main'], { cwd: dir, encoding: 'utf-8' });
    if (git.status !== 0) throw new Error(`git init failed in ${dir}: ${git.stderr}`);
    return true;
}

if (import.meta.url === pathToFileURL(resolve(process.argv[1] ?? '')).href) {
    const root = resolve(import.meta.dirname, '..');
    if (existsSync(join(root, '.env.local'))) process.loadEnvFile(join(root, '.env.local'));
    const [id, script, ...rest] = process.argv.slice(2);
    try {
        if (!id || !existsSync(join(root, 'games', id, 'game.json'))) throw new Error(`usage: npm run local <game> <script> [args]: there is no games/${id ?? '<game>'}`);
        const dir = localDir(root, id);
        if (script === '--init') {
            console.log(initLocal(root, id) ? `${dir} is now a Git repository of its own (no remote): commit there after each step` : `${dir} is already a Git repository`);
            // the folders of the game's Mesen server (core guide 03)
            for (const sub of ['mesen/lib', 'mesen/raw']) if (!existsSync(join(dir, sub))) { mkdirSync(join(dir, sub), { recursive: true }); console.log(`Made ${join(dir, sub)}`); }
        } else {
            if (!script) throw new Error('name the script, such as import/copdef.mjs');
            const path = [join(dir, 'scripts', script), join(dir, script)].find(existsSync);
            if (!path || !(resolve(path) + sep).startsWith(dir + sep)) throw new Error(`there is no ${script} in ${relative(root, join(dir, 'scripts')) || dir}`);
            const env = { ...process.env, GAIA_GAME: id, GAIA_GAME_DIR: join(root, 'games', id), GAIA_LOCAL_DIR: dir };
            const run = spawnSync(process.execPath, [path, ...rest], { cwd: root, env, stdio: 'inherit' });
            process.exitCode = run.status ?? 1;
        }
    } catch (error) { console.error(`Error: ${error.message}`); process.exitCode = 1; }
}
