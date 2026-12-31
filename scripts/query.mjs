// Read-only questions to the extract of a region, in the form of the other read commands (User decision 2026-12-30):
//
//   npm run show <game> <region> <target>... [-- --bare] [--lines=N] [--refs] [--json] [--fresh]
//   npm run refs <game> <region> <target>... [-- --raw] [--top=N] [--json] [--fresh]
//
// A target is a label, a file offset, a CPU address (03:8426), a range of offsets (refs) or RAM (refs). `--fresh`
// extracts the region first, as `npm run extract <game> <region>` does. gaia-analysis AGENTS.md, "show" and "refs".
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

/** { command, id, region, targets, options, fresh } of the arguments, or { error } */
export function parseQuery(args) {
    const [command, ...rest] = args;
    if (command !== 'show' && command !== 'refs') return { error: `unknown query ${command}` };
    const words = rest.filter(a => !a.startsWith('--')), options = rest.filter(a => a.startsWith('--') && a !== '--fresh');
    const [id, region, ...targets] = words;
    if (!id || !region || !targets.length) return { error: `Usage: npm run ${command} <game> <region> <target>... (gaia-analysis help ${command})` };
    return { command, id, region, targets, options, fresh: rest.includes('--fresh') };
}

if (import.meta.url === pathToFileURL(resolve(process.argv[1] ?? '')).href) {
    const root = resolve(import.meta.dirname, '..'), query = parseQuery(process.argv.slice(2));
    if (query.error) { console.error(query.error); process.exit(1); }
    if (!existsSync(join(root, 'games', query.id, 'game.json'))) { console.error(`There is no games/${query.id}: npm start lists the games`); process.exit(1); }
    if (query.fresh) {
        const extract = spawnSync(process.execPath, [join(root, 'scripts/game.mjs'), 'extract', query.id, query.region], { cwd: root, stdio: 'inherit' });
        if (extract.status !== 0) process.exit(extract.status ?? 1);
    }
    const cli = join(root, 'node_modules/@gaialabs/analysis/dist/cli.mjs');
    const run = spawnSync(process.execPath, [cli, query.command, `--game=${query.id}`, `--region=${query.region}`, ...query.targets, ...query.options], { cwd: root, stdio: 'inherit' });
    process.exit(run.status ?? 1);
}
