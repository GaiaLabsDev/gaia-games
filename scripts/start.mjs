// The first command of every session: is the setup complete, did the tools change, what is the state of a game, and
// what to read before the first change. Reads only.
//
//   npm start            the setup, and all games
//   npm start <game>     the setup, and the state of that game
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { lastCommit } from './commit.mjs';
import { localDir } from './local.mjs';
import { openMessages } from './messages.mjs';
import { metricsLine, readReport } from './metrics.mjs';
import { mustPass } from './results.mjs';
import { answeredRequests, newChanges, parseRequests, toolChanges } from './requests.mjs';
import { sanityLine } from './sanity.mjs';
import { describeTool, toolBuilds, toolState } from './tools.mjs';

const LINK = 'npm install --no-save --no-package-lock ../gaia-kit/packages/core ../gaia-kit/packages/analysis';
const variable = (id, region) => `${id}_${region}_ROM`.replaceAll('-', '_').toUpperCase();
const git = (cwd, ...args) => { const run = spawnSync('git', args, { cwd, encoding: 'utf-8' }); return run.status === 0 ? run.stdout.trimEnd() : ''; };

/** The open entries of a requests.md: lines that begin with "- [ ]", without that mark */
export const openRequests = text => parseRequests(text).filter(r => !r.done).map(r => r.text);

/** [{ ok, text, fix }] of the setup, for one game or for all */
export function setupChecks(root, ids, env = process.env) {
    const checks = [], add = (ok, text, fix) => checks.push({ ok, text, fix });
    const [major, minor] = process.versions.node.split('.').map(Number);
    add(major > 22 || (major === 22 && minor >= 18), `Node ${process.versions.node}`, 'install Node 22.18 or later');
    const tools = toolState(root);
    for (const name of ['core', 'analysis']) add(!!tools[name], describeTool(name, tools[name]), `in ../gaia-kit: npm install, npm run build. Then here: ${LINK}`);
    add(git(root, 'config', 'core.hooksPath') === '.githooks', 'Check before each commit', 'git config core.hooksPath .githooks');
    const branch = git(root, 'branch', '--show-current');
    add(branch !== '' && branch !== 'main', `Branch ${branch || '(none)'}`, 'git switch dev');
    for (const id of ids) {
        for (const [region, r] of Object.entries(JSON.parse(readFileSync(join(root, 'games', id, 'game.json'), 'utf-8')).regions)) {
            const name = variable(id, region), path = env[name];
            if (!path || !existsSync(path)) add(false, `ROM of ${id} ${region}: ${path ? 'file not found' : `${name} is not set`}`, `ask User for the ROM, and set ${name}=<path> in .env.local`);
            else add(createHash('sha1').update(readFileSync(path)).digest('hex') === r.sha1, `ROM of ${id} ${region}`, `${name} is another ROM than game.json names (SHA-1): ask User`);
        }
        add(existsSync(join(localDir(root, id, env), '.git')), `History for local/${id}`, `npm run local ${id} -- --init`);
    }
    return checks;
}

function games(root) {
    console.log('\nGames');
    for (const id of readdirSync(join(root, 'games'))) {
        if (!existsSync(join(root, 'games', id, 'game.json'))) continue;
        const { regions } = JSON.parse(readFileSync(join(root, 'games', id, 'game.json'), 'utf-8'));
        for (const [i, region] of Object.keys(regions).entries()) {
            const report = readReport(root, id, region);
            console.log(`  ${(i ? '' : id).padEnd(12)} ${region.padEnd(4)} ${report ? metricsLine(report) : 'not measured yet'}`);
        }
    }
    console.log('\nNext: npm start <game>. For a game that is not listed: npm run new <game> <region>');
}

function state(root, id) {
    const manifest = JSON.parse(readFileSync(join(root, 'games', id, 'game.json'), 'utf-8')), local = localDir(root, id), last = lastCommit(root, id);
    const show = path => relative(root, path).replaceAll('\\', '/');
    console.log(`\n${manifest.title}`);
    for (const region of Object.keys(manifest.regions)) {
        const report = readReport(root, id, region);
        const counts = last?.sanity?.[region];
        console.log(`  ${region.padEnd(4)} ${report ? metricsLine(report) : `not measured yet: npm run metrics ${id} ${region}`}`);
        console.log(`       ${mustPass(root, id, region) ? 'It passed the byte-exact test, and must pass every step of the gate' : 'It never passed the byte-exact test: that may fail, but nothing that worked may break'}`);
        console.log(`       ${counts ? `Map sanity at the last commit: ${sanityLine(counts)}` : `Map sanity: not counted yet. npm run audit -- --sanity --game=${id} --region=${region}`}`);
    }
    const messages = openMessages(local);
    if (messages.length) console.log(`\nMESSAGES for whoever works on this game (${show(join(local, 'plans/messages.md'))}). Do these before the next item of the plan, and tick [x] with a line on what you did\n${messages.map(m => `  ${m.title}\n${m.body.split('\n').map(l => `    ${l}`.trimEnd()).join('\n')}`).join('\n')}\n`);
    console.log(`  Last commit: ${git(root, 'log', '-1', '--format=%h %ad %s', '--date=short', '--', `games/${id}`) || 'none'}`);
    const changed = git(root, 'status', '--porcelain', '--', `games/${id}`).split('\n').filter(Boolean);
    if (changed.length) console.log(`  Not committed: ${changed.length} file(s) in games/${id}. If they are not yours, someone else is at work here: stop and ask User`);
    const now = toolBuilds(toolState(root));
    if (!last?.tools) console.log(`  Tools: no build recorded yet. Run the gate once before your first change: npm run gate ${id}`);
    else if (last.tools.core !== now.core || last.tools.analysis !== now.analysis) console.log(`  Tools CHANGED since the last commit here. Read what is new (git -C ../gaia-kit log --oneline -15 -- packages), and run the gate once before your first change: npm run gate ${id}`);
    else console.log('  Tools: the same as at the last commit');
    const changes = toolChanges(root), fresh = newChanges(changes, last?.changes).slice(0, 10);
    if (fresh.length) console.log(`\nNew in the tools since the last commit here (node_modules/@gaialabs/analysis/CHANGES.md)\n${fresh.map(c => `  ${c.heading}\n${c.body.split('\n').map(l => `    ${l}`).join('\n')}`).join('\n')}`);

    console.log('\nRead, in this order');
    console.log('  AGENTS.md                                            how to work here, and when to stop');
    console.log('  node_modules/@gaialabs/analysis/AGENTS.md            the mapping commands and their spec formats');
    const guide = 'node_modules/@gaialabs/core/docs/rom-mapping/';   // the npm package has no docs
    console.log(`  ${(existsSync(join(root, guide)) ? guide : 'https://github.com/GaiaLabsDev/gaia-kit/blob/main/packages/core/docs/rom-mapping/').padEnd(52)} README.md, then 04, 15 and the page of your topic`);
    const plans = join(local, 'plans');
    const found = existsSync(plans) ? readdirSync(plans, { recursive: true, withFileTypes: true }).filter(f => f.isFile() && /plan\.md$|^revisit\.md$/.test(f.name)).map(f => show(join(f.parentPath, f.name))).sort() : [];
    for (const f of found) console.log(`  ${f.padEnd(52)} plan and state of the work`);
    if (!found.length) console.log(`  No plan yet: start ${show(plans)}/mapping-action-plan.md with the order of work of guide 04`);
    const path = join(plans, 'requests.md'), requests = existsSync(path) ? parseRequests(readFileSync(path, 'utf-8')) : [];
    const answered = answeredRequests(requests, changes, id), open = requests.filter(r => !r.done && !answered.some(a => a.request === r));
    if (answered.length) console.log(`\nBuilt in the tools you run now: retest each with its Case, tick [x] in ${show(path)}, and unpark its plan item\n${answered.map(a => `  ${a.request.short} ${a.request.title}\n    ${a.change.heading}`).join('\n')}`);
    if (open.length) console.log(`\nParked, waiting for User or the tools (${show(path)})\n${open.map(r => `  ${r.short ? `${r.short} ` : ''}{${[r.status, ...r.words].join(' ')}} ${r.title}`).join('\n')}`);
    console.log(`\n${messages.length ? 'Do the messages above first. ' : ''}Then take the next item of the plan. After each step: npm run commit ${id} -- "${id} <region>: <what changed>"`);
}

if (import.meta.url === pathToFileURL(resolve(process.argv[1] ?? '')).href) {
    const root = resolve(import.meta.dirname, '..'), id = process.argv[2];
    if (existsSync(join(root, '.env.local'))) process.loadEnvFile(join(root, '.env.local'));
    if (id && !existsSync(join(root, 'games', id, 'game.json'))) { console.error(`Error: there is no games/${id}. npm start lists the games`); process.exit(1); }
    const checks = setupChecks(root, id ? [id] : []);
    console.log('Setup');
    for (const c of checks) console.log(`  ${c.ok ? 'ok  ' : 'FIX '} ${c.text}${c.ok ? '' : `\n         -> ${c.fix}`}`);
    if (id) state(root, id); else games(root);
    if (checks.some(c => !c.ok)) { console.log('\nThe setup is not complete: do each FIX above before you start.'); process.exitCode = 1; }
}
