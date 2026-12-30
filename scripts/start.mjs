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
import * as analysis from '@gaialabs/analysis';
import { lastCommit } from './commit.mjs';
import { localDir } from './local.mjs';
import { openMessages } from './messages.mjs';
import { accuracyBase, metricsLine, readHistory, readReport } from './metrics.mjs';
import { mustPass } from './results.mjs';
import { dueLines, gamesIn } from './release.mjs';
import { answeredRequests, newChanges, parseRequests, toolChanges } from './requests.mjs';
import { sanityLine } from './sanity.mjs';
import { countsOf, readBaseline, unsettled } from './warnings.mjs';
import { readRuns, slowerGateLine } from './timings.mjs';
import { describeTool, toolBuilds, toolState } from './tools.mjs';
import { PLAN, planMilestones, planState } from './plan.mjs';
import { nameClash, packageName } from './packages.mjs';
import { milestoneFor } from './milestone.mjs';
import { sharedBundlesLine } from './bundles-fetch.mjs';
import { candidateLine, firmwareHint, headerOf, mesenDirs, mesenDll, newGameSteps, romCandidates, romVariable, SERVER_CHECK, SERVER_DOWNLOAD, serverEntry, versions } from './setup.mjs';
import { toolkitLines } from './toolkit.mjs';

const LINK = 'npm install --no-save --no-package-lock ../gaia-kit/packages/core ../gaia-kit/packages/analysis';
const variable = (id, region) => `${id}_${region}_ROM`.replaceAll('-', '_').toUpperCase();
const git = (cwd, ...args) => { const run = spawnSync('git', args, { cwd, encoding: 'utf-8' }); return run.status === 0 ? run.stdout.trimEnd() : ''; };

/** The open entries of a requests.md: lines that begin with "- [ ]", without that mark */
export const openRequests = text => parseRequests(text).filter(r => !r.done).map(r => r.text);

/** [{ ok, text, fix }] of the setup, for one game or for all */
export function setupChecks(root, ids, env = process.env) {
    const checks = [], add = (ok, text, fix) => checks.push({ ok, text, fix }), info = (text, more = []) => checks.push({ ok: true, info: true, text, more });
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
            else {
                const rom = readFileSync(path), header = headerOf(rom), sha1 = createHash('sha1').update(rom).digest('hex');
                add(sha1 === r.sha1, `ROM of ${id} ${region}${header && !header.copier ? `: ${header.map}, chipset ${header.chipset}${header.coprocessor ? ` (${header.coprocessor})` : ''}` : ''}`, `${name} is another ROM than game.json names: SHA-1 ${sha1}, game.json has ${r.sha1}${r.rom?.size ? ` (${r.rom.size} bytes, CRC32 ${r.rom.crc32})` : ''}. Ask User for that dump`);
                const hint = firmwareHint(header);
                if (hint) info(`${hint}`);
            }
        }
        const local = localDir(root, id, env), show = p => relative(root, p).replaceAll('\\', '/');
        add(existsSync(join(local, '.git')), `History for local/${id}`, `npm run local ${id} -- --init`);
        const dirs = mesenDirs(root, id, env);
        add(existsSync(dirs.lib) && existsSync(dirs.raw), `Mesen folders ${show(dirs.lib)} and raw`, `npm run local ${id} -- --init   (makes them; core guide 03, "Configure it, one server per game")`);
        const plan = planState(local), others = plan.old.filter(p => p !== plan.path).map(show).join(', ');
        add(plan.template && !plan.old.length, `Plan ${show(plan.path)}${plan.template ? '' : plan.exists ? ' is not in the milestone template' : ' is missing'}${others ? `; older plan files: ${others}` : ''}`,
            `npm run new ${id} -- --plan   writes the template at ${show(plan.path)}, keeps the old text word for word below it under "Earlier plan", and moves the old files to plans/archive/. Then sort the open items under the milestones (core guide 04, "The plan")`);
        info(`GaiaMesen: npm start does not read the MCP client config. The server entry for ${id}, to ask User for when this session has no tools of it (core guide 03):`, [...serverEntry(root, id, env), SERVER_CHECK, SERVER_DOWNLOAD]);
    }
    return checks;
}

const readJson = path => existsSync(path) ? JSON.parse(readFileSync(path, 'utf-8')) : null;
const share = (part, of) => of ? 100 * part / of : 0;

/** "Trend over 7 changes since 2026-12-24: Mapped 91.1 -> 94.4, accuracy 14.7 -> 29.3, named 1.5 -> 1.4", or null */
/** What npm start says of the warnings of a region at the last commit: unsettled ones first, with what to do; null without a baseline */
export function warningsLine(id, region, baseline) {
    if (!baseline) return null;
    const open = unsettled(baseline), kinds = list => Object.entries(countsOf(list)).map(([k, n]) => `${n} ${k}`).join(', ');
    if (!open.length) return `Warnings at the last commit: ${baseline.warnings.length ? `${baseline.warnings.length}, each accepted with a reason` : 'none'}`;
    return `Warnings at the last commit: ${open.length} not settled (${kinds(open)}). Repair each, or accept it with a reason: npm run gate ${id} ${region} lists them, with the command`;
}

export function trendLine(entries, last = 10) {
    const list = entries.filter(e => e.stage !== 'setup').slice(-last);
    if (list.length < 2) return null;
    const [a, b] = [list[0], list.at(-1)], both = a.documentedOf !== undefined && b.documentedOf !== undefined;
    const pts = e => [share(e.mapped, e.of), share(e.verified, e.mapped), share(e.named, e.labels), ...(both ? [share(e.documented, e.documentedOf)] : [])];
    const [x, y] = [pts(a), pts(b)], flat = x.every((v, i) => Math.abs(v - y[i]) < 0.05);
    return `Trend over ${list.length - 1} change(s) since ${a.date}: ${['Mapped', 'accuracy', 'named', 'documented'].slice(0, x.length).map((n, i) => `${n} ${x[i].toFixed(1)} -> ${y[i].toFixed(1)}`).join(', ')}${flat ? '. Flat: try another kind of work (guide 04, "Mapped, accuracy, named")' : ''}`;
}

/** The thresholds of metrics/settings.json for a region that others may be ported from */
export const portThresholds = settings => ({ mapped: 95, accuracy: 90, disputed: 0, wrong: 0, ...settings?.port });

/** What still keeps a base region from being ported: [] when it is ready */
export function portGaps(report, sanity, limits) {
    if (!report || report.stage === 'setup') return ['not measured'];
    const gaps = [], mapped = share(report.mapped.bytes, report.mapped.of), accuracy = share(report.verified.bytes, accuracyBase(report));
    const wrong = sanity ? Object.entries(sanity.counts).filter(([id, n]) => n && sanity.levels[id] === 'wrong').reduce((s, [, n]) => s + n, 0) : null;
    if (mapped < limits.mapped) gaps.push(`Mapped ${mapped.toFixed(1)} % of ${limits.mapped}`);
    if (accuracy < limits.accuracy) gaps.push(`accuracy ${accuracy.toFixed(1)} % of ${limits.accuracy}`);
    if (report.verified.disputed > limits.disputed) gaps.push(`${report.verified.disputed} bytes disputed`);
    if (wrong === null) gaps.push('sanity not counted');
    else if (wrong > limits.wrong) gaps.push(`${wrong} wrong in audit --sanity`);
    return gaps;
}

/** Lines of the plans that name a request as what they wait for: "parked on R4", "R4 blocks ..." */
export function parkedOn(plans, short) {
    const id = new RegExp(`\\b${short}\\b`), waits = /park|block|wait/i, found = [];
    for (const [file, text] of plans) for (const line of text.split(/\r?\n/)) if (id.test(line) && waits.test(line) && !/^\s*- \[x\]/i.test(line)) found.push(`${file}: ${line.trim().slice(0, 160)}`);
    return found;
}

/** What the numbers say to do next in one region: a trace, the disputed bytes, the largest links that are missing */
export function nextByNumbers(id, region, report) {
    if (!report || report.stage === 'setup') return [];
    const out = [], name = f => `${f.name} (${f.bytes} bytes)`;
    if (report.verified.disputed) out.push(`${report.verified.disputed} bytes disputed: settle them first (npm run metrics ${id} ${region})`);
    if (!report.traces?.length) out.push('No trace: record a play-through as a Mesen2 code/data log and keep it with npm run trace (guide 03). Code that ran counts as verified, with all it leads to');
    const lost = report.lists?.unreferencedData ?? [];
    if (lost.length) out.push(`Largest data nothing refers to, mostly a missing link: ${lost.slice(0, 3).map(name).join(', ')}`);
    return out;
}

const KIT_LINE = /^Kit \((\d{4}-\d{2}-\d{2}), ([^)]+)\)/;

/**
 * The Feedback block of a game: its open entries, and the answers of the tools (`Kit (<date>, <answer>)` lines) dated on or
 * after `since` (the day of the game's last commit; every answer when it is null), also those that closed an entry
 */
export function feedbackLines(text, since) {
    const fresh = line => { const m = KIT_LINE.exec(line); return m && (!since || m[1] >= since); };
    return analysis.parseFeedback(text).flatMap(f => {
        const answers = f.body.filter(fresh);
        if (f.done && !answers.length) return [];
        const head = `  ${f.short ?? '?'} ${f.done ? 'closed, ' : ''}${f.kind ?? '?'}${f.region && f.region !== 'all' ? ` ${f.region}` : ''}: ${f.title}`;
        return [head, ...answers.map(a => `    ${a}`)];
    });
}

/** The closing line of npm start <game>: commit after each step; feedback before you stop and after a take-back */
export function closingLine(id, messages) {
    return `${messages ? 'Do the messages above first. ' : ''}Then take the next item of the plan. After each step: npm run commit ${id} -- "${id} <region>: <what changed>"
Before you stop, and after you took back a change of your own: write feedback, one entry per topic (AGENTS.md, "Feedback"):
  npm run feedback ${id} -- new <works|friction|pitfall|idea> "<title>" "<what happened, what it cost, what would have helped>"
  npm run feedback ${id} -- note F<n> "<text>"     adds to an entry that is there
A concern, something you think is wrong or risky and cannot settle yourself, goes there too, not only in chat:
  npm run feedback ${id} -- new concern "<title>" "<what you saw, what you would do>"     and name its id in your answer`;
}

const newer = (a, b) => {   // whether version a is newer than b: "1.0.23" and "1.0.21"
    const [x, y] = [a, b].map(v => String(v).replace(/^[^\d]*/, '').split(/[.+-]/).slice(0, 3).map(Number));
    for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0);
    return false;
};

/**
 * The reports on main measured with an older @gaialabs/core or @gaialabs/analysis than package.json pins, as one line, or
 * null. Reads `ref` as it is here (no fetch); a missing ref or a report without the version is no error.
 */
export function mainVersionsLine(root, ref = 'origin/main') {
    const pins = JSON.parse(readFileSync(join(root, 'package.json'), 'utf-8')), deps = { ...pins.devDependencies, ...pins.dependencies };
    if (!git(root, 'rev-parse', '--verify', '--quiet', `${ref}^{commit}`)) return null;
    const oldest = {};
    for (const path of git(root, 'ls-tree', '-r', '--name-only', ref, '--', 'metrics').split('\n').filter(p => /^metrics\/[^/]+\/[^/.]+\.json$/.test(p))) {
        let report;
        try { report = JSON.parse(git(root, 'show', `${ref}:${path}`)); } catch { continue; }
        for (const name of ['core', 'analysis']) {
            const version = report?.[name]?.version;
            if (version && (!oldest[name] || newer(oldest[name], version))) oldest[name] = version;
        }
    }
    const old = ['core', 'analysis'].filter(name => oldest[name] && deps[`@gaialabs/${name}`] && newer(deps[`@gaialabs/${name}`], oldest[name]));
    if (!old.length) return null;
    return `The reports on ${ref.replace(/^origin\//, '')} were measured with ${old.map(name => `@gaialabs/${name} ${oldest[name]}`).join(' and ')}, package.json pins ${old.map(name => deps[`@gaialabs/${name}`]).join(' and ')}: npm run snapshot -- --all, then a pull request to main (README, "Send dev to main while agents work")`;
}

/** The lines of the setup checks: ok, FIX with its command, or -- for what the command only says */
export function checkLines(checks) {
    return checks.flatMap(c => [
        `  ${c.info ? '--  ' : c.ok ? 'ok  ' : 'FIX '} ${c.text}`,
        ...(c.more ?? []).map(l => `         ${l}`),
        ...(c.ok ? [] : [`         -> ${c.fix}`]),
    ]);
}

/**
 * M0 for an id with no games/<id>: the environment, the ROM candidates next to the other ROMs, the Mesen server entry,
 * and the steps to make the game. Writes nothing
 */
export function newGameSetup(root, id, env = process.env, { lookup } = {}) {
    const out = [`Setup for a new game: ${id} (there is no games/${id} yet)`], checks = setupChecks(root, [], env);
    const add = (ok, text, fix, more) => checks.push({ ok, text, fix, more }), info = (text, more) => checks.push({ ok: true, info: true, text, more });
    checks[0] = { ...checks[0], text: versions(env) };
    if (!/^[a-z0-9][a-z0-9-]*$/.test(id)) add(false, `"${id}" is no id: small letters, digits and - only`, `choose another id, such as ${id.toLowerCase().replace(/[^a-z0-9-]+/g, '-')}`);
    else {
        // The id is also the npm name of the game, @gaialabs/<id>: it must not be one that something else has there
        const { clash, warning } = nameClash(root, id, { lookup });
        if (clash) add(false, `The id ${id}: ${clash}`, `choose another id; npm run new refuses this one`);
        else if (warning) info(`The id ${id}: ${warning}`);
        else add(true, `The id ${id}: ${packageName(id)} is free on npm`);
    }
    const set = Object.entries(env).filter(([key, value]) => key.startsWith(`${romVariable(id, '')}`) && value);
    let candidate = null;
    if (set.length) for (const [key, value] of set) {
        if (!existsSync(value)) { add(false, `${key}: file not found`, `correct the path in .env.local`); continue; }
        const rom = readFileSync(value), header = headerOf(rom);
        add(!!header && !header.copier, `${key}=${value}: ${rom.length.toLocaleString('en-US')} bytes, SHA-1 ${createHash('sha1').update(rom).digest('hex')}${header && !header.copier ? `, "${header.title}", ${header.map}, chipset ${header.chipset}` : ''}`, header?.copier ? 'remove the 512-byte copier header first' : 'no SNES header found: is it the ROM of this game?');
        candidate ??= { path: value, region: key.slice(romVariable(id, '').length).replace(/_ROM$/, '').toLowerCase(), header };
        const hint = firmwareHint(header);
        if (hint) info(hint);
    } else {
        const found = romCandidates(id, env);
        candidate = found.find(c => c.matches) ?? null;
        add(false, `No ${romVariable(id, '<REGION>')} in .env.local. ${found.length ? `ROM files found next to the other ROMs${found.some(c => c.matches) ? '' : ' (none has the id in its name or title)'}:` : 'No ROM file next to the ROMs that .env.local names.'}`,
            candidate ? `add this line to .env.local (region ${candidate.region}):  ${romVariable(id, candidate.region)}=${candidate.path}` : `ask User for the ROM, then add ${romVariable(id, '<region>')}=<path> to .env.local`,
            found.map(candidateLine));
        const hint = firmwareHint(candidate?.header);
        if (hint) info(hint);
    }
    info(`GaiaMesen: npm start does not read the MCP client config. Ask User for this entry (core guide 03, "Configure it, one server per game"), then start a new session:`, [...serverEntry(root, id, env), SERVER_CHECK, SERVER_DOWNLOAD]);
    out.push(...checkLines(checks), '', 'Make the game, in this order', ...newGameSteps(id, candidate).map(l => `  ${l}`));
    out.push(`Then read: AGENTS.md, then the guide: README, 01 (setup), 03 (emulator), 04 (milestones), and your plan local/${id}/${PLAN}`);
    return out;
}

/** Which rung a line of nextByNumbers serves: disputed bytes M5 (P1 in a port), a missing trace M3, missing links M6 */
const servesRung = (line, ladder) => /disputed/.test(line) ? (ladder === 'port' ? 'P1' : 'M5') : /^No trace/.test(line) ? 'M3' : 'M6';

/** The milestone block of a region in npm start: the milestone, the next exit check with its number, the steps and tools */
export function milestoneBlock(id, region, m, report, settings) {
    if (!m) return nextByNumbers(id, region, report).map(l => `Next: ${l}`);
    const fill = text => text.replaceAll('<game>', id).replaceAll('<region>', region), title = analysis.milestoneTitle;
    const out = [`Milestone: ${title(m.reached)}${m.since ? ` (since ${m.since})` : ''}${m.next ? ` -> next: ${title(m.next)}` : ', the ladder is done'}${m.estimated ? '. Estimated from a report older than the milestones: the next npm run commit measures it' : ''}`];
    if (m.unknown?.length) out.push(`  Not known in this report, counted as passed: ${m.unknown.join(', ')}`);
    const numbers = nextByNumbers(id, region, report).map(text => ({ text, rung: servesRung(text, m.ladder) }));
    if (m.next) {
        const rung = m.rungs.find(r => r.id === m.next);
        out.push(`Exit check: ${analysis.milestoneCheck(m.next, analysis.thresholdsOf(settings))}. Now: ${fill(rung.now)}`);
        const steps = [...numbers.filter(n => n.rung === m.next).map(n => n.text), ...analysis.milestoneSteps(m.next, id, region)];
        out.push('Next steps:', ...steps.map((s, i) => `  ${i + 1}. ${s}`));
        out.push(`Tools for this milestone: ${analysis.MILESTONES[m.next].tools.join(', ')} (core guide 03, "Which tool at which milestone")`);
    }
    const later = numbers.filter(n => n.rung !== m.next);
    for (const n of later) out.push(`Also, for ${n.rung}: ${n.text}`);
    const implied = m.rungs.filter(r => r.implied);
    if (implied.length) out.push(`${implied.map(r => r.id).join(' and ')} not recorded, counted because ${implied[0].implied}`);
    return out;
}

/** "Plan: local/x/plans/mapping-plan.md says us M3, the numbers say us M3" */
export function planLine(path, said, numbers) {
    const regions = Object.keys(numbers), differ = regions.filter(r => (said[r] ?? null) !== (numbers[r] ?? null));
    const list = values => regions.map(r => `${r} ${values[r] ?? '-'}`).join(', ');
    return `Plan: ${path} says ${list(said)}, the numbers say ${list(numbers)}${differ.length ? `. Correct the line "Milestone <region>:" of the plan where they differ (${differ.join(', ')}), or reach what the plan says` : ''}`;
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
    const versions = mainVersionsLine(root);
    if (versions) console.log(`\n${versions}`);
    const due = dueLines(root, gamesIn(root));
    if (due.length) console.log(`\nFor User and the kit agent (gaia-kit AGENTS.md, "Prepare a release"), not for mapping agents\n${due.map(l => `  ${l}`).join('\n')}`);
    console.log('\nNext: npm start <game>. For a game that is not listed: npm run new <game> <region>');
}

/** The database files of a region that are not in the layout of their name (analysis AGENTS.md, json), or null */
export function layoutLine(rows, id, region) {
    if (!rows?.length) return null;
    return `Not in their layout: ${rows.map(r => `${r.file} (${r.before} -> ${r.after} lines)`).join(', ')}. Before other changes: npm run json -- --format --game=${id} --region=${region}, then commit that alone`;
}

function state(root, id) {
    const manifest = JSON.parse(readFileSync(join(root, 'games', id, 'game.json'), 'utf-8')), local = localDir(root, id), last = lastCommit(root, id);
    const show = path => relative(root, path).replaceAll('\\', '/');
    console.log(`\n${manifest.title}`);
    const runs = readRuns(root, id), regionMilestones = {};
    for (const region of Object.keys(manifest.regions)) {
        const report = readReport(root, id, region);
        const counts = last?.sanity?.[region];
        console.log(`  ${region.padEnd(4)} ${report ? metricsLine(report) : `not measured yet: npm run metrics ${id} ${region}`}`);
        console.log(`       ${mustPass(root, id, region) ? 'It passed the byte-exact test, and must pass every step of the gate' : 'It never passed the byte-exact test: that may fail, but nothing that worked may break'}`);
        console.log(`       ${counts ? `Map sanity at the last commit: ${sanityLine(counts)}` : `Map sanity: not counted yet. npm run audit -- --sanity --game=${id} --region=${region}`}`);
        const warned = warningsLine(id, region, readBaseline(root, id, region));
        if (warned) console.log(`       ${warned}`);
        const layout = layoutLine(analysis.layoutDifferences?.(join(root, 'games', id, 'regions', region)), id, region);
        if (layout) console.log(`       ${layout}`);
        const trend = trendLine(readHistory(root, id, region));
        if (trend) console.log(`       ${trend}`);
        const slower = slowerGateLine(runs, id, region);
        if (slower) console.log(`       ${slower}`);
        const m = milestoneFor(root, id, region, manifest, counts);
        regionMilestones[region] = m?.reached ?? null;
        for (const line of milestoneBlock(id, region, m, report, readJson(join(root, 'metrics/settings.json')))) console.log(`       ${line}`);
        const base = manifest.regions[region].extends, limits = portThresholds(readJson(join(root, 'metrics/settings.json')));
        if (base) {
            const gaps = portGaps(readReport(root, id, base), last?.sanity?.[base], limits);
            console.log(`       ${gaps.length ? `Port only: ${base} is not ready (${gaps.join(', ')}). Work on ${base} first; here only what ${base} cannot have` : `${base} is ready to port: npm run port -- --game=${id} --region=${region} (guide 04, "Second region")`}`);
        } else if (Object.values(manifest.regions).some(r => r.extends === region) && !portGaps(report, counts, limits).length) console.log(`       Ready to port: write "ready to port" in the plan with today's numbers, then port the regions that extend ${region}`);
    }
    const plan = planState(local);
    if (plan.template) console.log(`  ${planLine(show(plan.path), planMilestones(readFileSync(plan.path, 'utf-8')), regionMilestones)}`);
    else console.log(`  Plan: ${plan.exists ? 'not in the milestone template yet' : `none at ${show(plan.path)}`}: see the Plan line of the setup`);
    console.log(`  ${sharedBundlesLine(local, id, show)}`);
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

    console.log(`\nTools beyond this milestone\n${toolkitLines({ dll: mesenDll(), local, show }).map(l => `  ${l}`).join('\n')}`);
    console.log('\nRead, in this order');
    console.log('  AGENTS.md                                            how to work here, and when to stop');
    console.log('  node_modules/@gaialabs/analysis/AGENTS.md            the mapping commands and their spec formats');
    const guide = 'node_modules/@gaialabs/core/docs/rom-mapping/';   // the npm package has no docs
    console.log(`  ${(existsSync(join(root, guide)) ? guide : 'https://github.com/GaiaLabsDev/gaia-kit/blob/main/packages/core/docs/rom-mapping/').padEnd(52)} README.md, then 04, 15 and the page of your topic`);
    const plans = join(local, 'plans');
    // the plan at its one path, the older plan files that are not moved yet, and revisit.md; not those in plans/archive/
    const found = [...new Set([plan.path, ...plan.old, join(plans, 'revisit.md')])].filter(existsSync).map(show);
    for (const f of found) console.log(`  ${f.padEnd(52)} plan and state of the work`);
    if (!plan.exists) console.log(`  No plan yet at ${show(plan.path)}: npm run new ${id} -- --plan writes it from the template`);
    const path = join(plans, 'requests.md'), requests = existsSync(path) ? parseRequests(readFileSync(path, 'utf-8')) : [];
    const answered = answeredRequests(requests, changes, id), open = requests.filter(r => !r.done && !answered.some(a => a.request === r));
    const planTexts = found.map(f => [f, readFileSync(join(root, f), 'utf-8')]);
    if (answered.length) console.log(`\nBuilt in the tools you run now: retest each with its Case, tick [x] in ${show(path)}, and unpark its plan item\n${answered.map(a => `  ${a.request.short} ${a.request.title}\n    ${a.change.heading}${parkedOn(planTexts, a.request.short).slice(0, 5).map(l => `\n    Parked on it: ${l}`).join('')}`).join('\n')}`);
    if (open.length) console.log(`\nParked, waiting for User or the tools (${show(path)})\n${open.map(r => `  ${r.short ? `${r.short} ` : ''}{${[r.status, ...r.words].join(' ')}} ${r.title}`).join('\n')}`);
    const feedbackPath = join(plans, 'feedback.md'), since = git(root, 'log', '-1', '--format=%ad', '--date=short', '--', `games/${id}`) || null;
    const feedback = existsSync(feedbackPath) ? feedbackLines(readFileSync(feedbackPath, 'utf-8'), since) : [];
    console.log(feedback.length ? `\nFeedback (${show(feedbackPath)}): your open entries, and the answers of the tools${since ? ` since ${since}` : ''}\n${feedback.join('\n')}` : `\nFeedback: no open entries${since ? `, no answers of the tools since ${since}` : ''} (${show(feedbackPath)})`);
    console.log(`\n${closingLine(id, messages.length)}`);
}

if (import.meta.url === pathToFileURL(resolve(process.argv[1] ?? '')).href) {
    const root = resolve(import.meta.dirname, '..'), id = process.argv[2];
    if (existsSync(join(root, '.env.local'))) process.loadEnvFile(join(root, '.env.local'));
    if (id && !existsSync(join(root, 'games', id, 'game.json'))) { console.log(newGameSetup(root, id).join('\n')); process.exit(0); }
    const checks = setupChecks(root, id ? [id] : []);
    console.log('Setup');
    for (const line of checkLines(checks)) console.log(line);
    if (id) state(root, id); else games(root);
    if (checks.some(c => !c.ok)) { console.log('\nThe setup is not complete: do each FIX above before you start.'); process.exitCode = 1; }
}
