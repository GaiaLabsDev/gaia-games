// Prepares a release of one game on a computer with its ROMs, and checks and publishes it on GitHub, which has none.
//
//   npm run release <game> [patch|minor|major|x.y.z]   test every region, write the report, commit (-- --dry-run: change nothing)
//                                                      without a step: the version that the milestones give (versions.mjs)
//   npm run release:versions [<game>]                  which version each game would get now, and why (changes nothing)
//   npm run release:notes [<game>]                     what the changelog of the next release would say, and which commits have no note
//   npm run release:check                              what would be published, and what keeps it from it
//
// `release.mjs due` lists the games whose next release is due: npm start here and in gaia-kit show it.
//
// On GitHub: `release.mjs publish` publishes what is ready on npm, after User approved the run in the environment `npm`.
// `release.mjs stage` is the fallback: it sends what is ready to npm's staging area, where User approves it on npmjs.com.
// The first version of a new game is published by hand, by User: npm trusts no workflow for a package it does not know.
// `release.mjs tag [--wait=<minutes>] [--published=<name>@<version>,...]` adds the Git tag and GitHub release of versions
// that are on npm; `--published` names those that this run just published, which npm may not show for a moment.
//
// The changelog is for people who use the map. It comes from the notes that `npm run commit -- --change` put into the commit
// messages since the last release, or from `## Unreleased` when that is written by hand. Without either, a release stops,
// unless `-- --internal` says that nothing changes for them. The website shows these texts as news.
//
// releases/<game>.json is the report: which regions passed with which gaia-core, and Git's ID of the tested folder. If a
// file of the game changes later, the ID is another one and the report no longer counts. A region that never passed may
// fail; `passedSince` is the version in which it first passed, and from then on it must.
import { execFileSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { appendFileSync, copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { historyPath, measure, readReport, reportPath as metricsPath, writeReport } from './metrics.mjs';
import { folderId, passedRelease } from './results.mjs';
import { RULED, collect, countsOf, idOf, merge, readBaseline, warningsOf } from './warnings.mjs';
import { bump, gameVersion, headline, milestonesOf, overruled, renamedLabels, stepBetween } from './versions.mjs';
import { formerName } from './packages.mjs';

const CORE = '@gaialabs/core', REPO = 'GaiaLabsDev/gaia-games';
const readJson = path => JSON.parse(readFileSync(path, 'utf-8'));
const git = (root, args, env = {}) => execFileSync('git', args, { cwd: root, encoding: 'utf-8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, ...env } }).trim();
/** npm is a script on Windows and needs a shell there, so nothing with spaces or quotes may go in */
const npm = (args, options = {}) => {
    if (args.some(a => !/^[\w@/.:=^-]+$/.test(a))) throw new Error(`unexpected argument for npm: ${args.join(' ')}`);
    return spawnSync(`npm ${args.join(' ')}`, { encoding: 'utf-8', shell: true, ...options });
};

export { folderId };
export const gamesIn = root => readdirSync(join(root, 'games')).filter(id => existsSync(join(root, 'games', id, 'game.json'))).sort();
const reportPath = id => `releases/${id}.json`;
const packageOf = (root, id) => readJson(join(root, 'games', id, 'package.json')).name;
const shown = (root, rev, path) => { try { return JSON.parse(git(root, ['show', `${rev}:${path}`])); } catch { return null; } };
const lastCommit = (root, path) => { try { return git(root, ['log', '-1', '--format=%H', '--', path]); } catch { return ''; } };

/**
 * The package a release report was made for: its `package` (written since 2026-12-29), or else the name in package.json of
 * the commit that wrote it. Before 2026-12-29 the games were released as @gaialabs/<game>-baserom (packages.mjs), so those
 * reports name another package than the one of today, and count for nothing that concerns the current name.
 */
export function reportName(root, id, report, commit = lastCommit(root, reportPath(id))) {
    // Git is needed for an older report: the workflows check out the whole history (fetch-depth: 0). Without the
    // commit that wrote it, such a report is of the former name
    return report?.package ?? (commit ? shown(root, commit, `games/${id}/package.json`)?.name : null) ?? formerName(id);
}

/** Every release of a game in this branch, the newest first: [{ commit, version, name }], `name` as reportName gives it */
export function releasesOf(root, id) {
    let log = '';
    try { log = git(root, ['log', '--format=%H', '--', reportPath(id)]); } catch { return []; }
    return log.split('\n').filter(Boolean).flatMap(commit => {
        const report = shown(root, commit, reportPath(id));   // null in the commit that removed it
        return report?.version ? [{ commit, version: report.version, name: reportName(root, id, report, commit) }] : [];
    });
}

export function nextVersion(version, step) {
    if (step === undefined) return version;
    if (/^\d+\.\d+\.\d+$/.test(step)) return step;
    const [major, minor, patch] = version.split('.').map(Number);
    const next = { major: [major + 1, 0, 0], minor: [major, minor + 1, 0], patch: [major, minor, patch + 1] }[step];
    if (!next) throw new Error(`'${step}' is not patch, minor, major or a version`);
    return next.join('.');
}

/** The versions on npm, or [] for a package that npm does not know */
function npmVersions(name) {
    const run = npm(['view', name, 'versions', '--json', '--prefer-online']);
    if (run.status === 0) { const versions = JSON.parse(run.stdout); return Array.isArray(versions) ? versions : [versions]; }
    if (/E404/.test(run.stdout + run.stderr)) return [];
    throw new Error(`npm view ${name} failed: ${run.stderr.trim()}`);
}

/** gaia-core as everybody gets it from npm, in a folder of its own */
function installCore(version, into) {
    if (!/^\d+\.\d+\.\d+$/.test(version)) throw new Error(`'${version}' is not a version`);
    writeFileSync(join(into, 'package.json'), '{"private":true}');
    const run = npm(['install', '--ignore-scripts', '--no-audit', '--no-fund', '--prefer-online', `${CORE}@${version}`], { cwd: into });
    if (run.status !== 0) throw new Error(`${CORE} ${version} cannot be installed from npm`);
    return join(into, 'node_modules', CORE, 'dist');
}
/** Two builds can carry one version number, so the report names the build too */
const localCore = () => { const dist = dirname(realpathSync(fileURLToPath(import.meta.resolve(CORE)))); return { version: readJson(join(dist, '../package.json')).version, build: buildOf(dist) }; };
const buildOf = dist => createHash('sha1').update(readFileSync(join(dist, 'index.mjs'))).digest('hex');

/** What is wrong with the report of a game that is about to be published. `coreProblem(report)` looks at gaia-core. */
export async function reportProblems(root, id, coreProblem = async () => null) {
    const manifest = readJson(join(root, 'games', id, 'game.json')), again = `run: npm run release ${id}`;
    if (!existsSync(join(root, reportPath(id)))) return [`has no test report; ${again}`];
    const report = readJson(join(root, reportPath(id))), problems = [];
    if (report.format !== 1 || report.game !== id) return [`${reportPath(id)} is not a report of ${id}`];
    const name = packageOf(root, id), was = reportName(root, id, report);
    if (was !== name) return [`was released as ${was} ${report.version}, and has no release as ${name} yet; ${again}`];
    if (report.version !== manifest.version) problems.push(`was tested as ${report.version}, but is ${manifest.version} now; ${again}`);
    if (report.folder !== folderId(root, id)) problems.push(`has changed since it was tested; ${again}`);
    for (const [region, { sha1 }] of Object.entries(manifest.regions)) {
        const tested = report.regions?.[region];
        if (!tested || tested.rom !== sha1) problems.push(`${region} was not tested with the ROM of game.json; ${again}`);
        else if (tested.result === 'not tested') problems.push(`${region} was not tested; ${again}`);
        else if (tested.result !== 'pass' && tested.passedSince) problems.push(`${region} does not pass the byte-exact test, and did in ${tested.passedSince}`);
    }
    if (!Object.values(report.regions ?? {}).some(r => r.result === 'pass')) problems.push('has no region that passes the byte-exact test');
    if (!problems.length) { const problem = await coreProblem(report); if (problem) problems.push(problem); }
    return problems;
}

/** Loads every region with the gaia-core of the report, from npm: works without a ROM */
async function checkCore(root, { game, core, regions }, cache) {
    let dist = cache.get(core.version);
    if (!dist) {
        const into = mkdtempSync(join(tmpdir(), 'gaia-core-'));
        cache.set('folders', [...(cache.get('folders') ?? []), into]);
        try { dist = installCore(core.version, into); } catch (error) { return error.message; }
        cache.set(core.version, dist);
    }
    if (buildOf(dist) !== core.build) return `was tested with another build of ${CORE} ${core.version} than the one on npm`;
    const { loadGameFolder } = await import(pathToFileURL(join(dist, 'index.mjs')).href);
    if (!loadGameFolder) return `${CORE} ${core.version} cannot load game folders`;
    for (const region of Object.keys(regions)) {
        try { await loadGameFolder(join(root, 'games', game), region, { allowCode: true }); } catch (error) { return `${region} does not load: ${error.message}`; }
    }
    return null;
}

/**
 * The note for a package that npm does not know yet. npm trusts a workflow only for a package that exists ("Package must
 * exist", npm help trust), so Publish skips it, and User publishes its first version by hand.
 */
/** What User does by hand for a game npm does not know yet, once */
export const byHandSteps = `once its release is on main, npm publish --access public in games/<game> of main; right before its next release, npm trust github @gaialabs/<game> --file publish.yml --repo ${REPO} --env npm --allow-publish --allow-stage-publish (npm drops a connection that publishes nothing within 48 hours)`;
export const firstByHand = (id, name, ready) => `${ready ? 'skipped by Publish: ' : ''}npm has no ${name} yet, and trusts no workflow for it. ${ready ? 'User publishes this version by hand' : 'Its first version, once released, User publishes by hand'}: npm publish --access public in games/${id} of main. Right before the release after that: npm trust github ${name} --file publish.yml --repo ${REPO} --env npm --allow-publish --allow-stage-publish (npm drops a connection that publishes nothing within 48 hours)`;

/** state: `published`, `ready`, `blocked` (a report that no longer fits), `waiting` (no report: nobody asked for a release) */
export async function releaseStates(root, { versionsOf = npmVersions, coreProblem, base } = {}) {
    const states = [];
    for (const id of gamesIn(root)) {
        const { name, version } = readJson(join(root, 'games', id, 'package.json')), known = await versionsOf(name);
        const state = { id, name, version, isNew: !known.length, notes: [] };
        if (known.includes(version)) {
            state.state = 'published';
            if (base && spawnSync('git', ['diff', '--quiet', `${base}...HEAD`, '--', `games/${id}`], { cwd: root }).status === 1) state.notes.push('changed, but has no new version: not publishing');
        } else {
            state.notes = await reportProblems(root, id, coreProblem);
            const report = existsSync(join(root, reportPath(id))) ? readJson(join(root, reportPath(id))) : null;
            // A report of the package under its old name is no release of this one: nobody asked for one yet
            state.state = !state.notes.length ? 'ready' : report && reportName(root, id, report) === name ? 'blocked' : 'waiting';
            const failing = state.state === 'ready' ? Object.entries(readJson(join(root, reportPath(id))).regions).filter(([, r]) => r.result !== 'pass').map(([r]) => r) : [];
            if (failing.length) state.notes.push(`${failing.join(', ')} does not pass the byte-exact test yet`);
            if (state.isNew) state.notes.push(state.state === 'ready' ? 'skipped by Publish: npm has no such package yet, User publishes this version by hand (see the end)' : 'npm has no such package yet: its first version is published by hand (see the end)');
        }
        states.push(state);
    }
    return states;
}

/**
 * npm's own reason, for people who cannot see the log, and what to do about the usual one. A package has one trusted
 * publisher on npm: one that allows only `npm stage publish` must be replaced (npm trust list, npm trust revoke).
 */
export function refusal(output, name, command = 'publish') {
    const reason = output.split('\n').filter(l => /^npm (error|ERR!)/.test(l) && !/complete log|^npm (error|ERR!)\s*$/.test(l)).slice(0, 4).map(l => l.replace(/^npm (error|ERR!) /, '').trim()).join(' ');
    const allow = command === 'stage' ? 'stage publish' : 'publish', flags = command === 'stage' ? '--allow-stage-publish' : '--allow-publish --allow-stage-publish';
    const login = /ENEEDAUTH|E401|E403|E404|OIDC|trusted/i.test(output) ? `. If npm does not trust this repository to ${allow} yet: npm trust github ${name} --file publish.yml --repo ${REPO} --env npm ${flags} (first npm trust list ${name}, and npm trust revoke ${name} --id=<id> for the one it has)` : '';
    return `npm refused it: ${reason || 'see the log'}${login}`;
}

export const WORDS = { published: 'on npm', ready: 'READY', byHand: 'BY HAND', sent: 'PUBLISHED', staged: 'STAGED', blocked: 'NOT READY', waiting: 'no release', failed: 'FAILED' };

/**
 * Sends each ready game to npm, except a new one (isNew), whose first version User publishes by hand. `publish` makes it
 * public at once (with provenance: npm shows that this workflow built it), `stage` puts it into npm's staging area,
 * where User approves it on npmjs.com. The games do not depend on each other: a refusal holds back none of the others.
 */
export function send(root, states, command, { run = npm, say = console.log } = {}) {
    const args = command === 'stage' ? ['stage', 'publish', '--access', 'public', '--ignore-scripts'] : ['publish', '--access', 'public', '--provenance', '--ignore-scripts'];
    for (const state of states) {
        if (state.state !== 'ready' || state.isNew) continue;
        const out = run(args, { cwd: join(root, 'games', state.id) });
        say(out.stdout + out.stderr);
        if (out.status === 0) state.state = command === 'stage' ? 'staged' : 'sent';
        else { state.state = 'failed'; state.notes.push(refusal(out.stdout + out.stderr, state.name, command)); say(`::error title=${state.name}::${state.notes.at(-1)}`); }
    }
    return states;
}

/** `check` lists, `publish` or `stage` also sends. On GitHub it tells the workflow what is ready and what was published */
async function check(root, command) {
    const cache = new Map();
    try {
        const states = await releaseStates(root, { base: process.env.RELEASE_BASE || undefined, coreProblem: report => checkCore(root, report, cache) });
        if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `ready=${states.filter(s => s.state === 'ready' && !s.isNew).map(s => s.id).join(' ')}\n`);
        if (command !== 'check') send(root, states, command);
        if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `published=${states.filter(s => s.state === 'sent').map(s => `${s.name}@${s.version}`).join(',')}\n`);
        const word = s => (s.state === 'ready' && s.isNew ? WORDS.byHand : WORDS[s.state]);
        for (const s of states) console.log(`${word(s).padEnd(10)} ${s.name}@${s.version}${s.notes.map(n => `\n             ${n}`).join('')}`);
        const fresh = states.filter(s => s.isNew);
        const byHand = fresh.length ? `By hand, once for each of ${fresh.map(s => s.id).join(', ')}: ${byHandSteps}` : '';
        if (byHand) console.log(`\n${byHand}`);
        if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY,
            `| Package | Version | | |\n|---|---|---|---|\n${states.map(s => `| ${s.name} | ${s.version} | ${word(s)} | ${s.notes.join('<br>').replaceAll('|', '\\|')} |`).join('\n')}\n${byHand ? `\n${byHand}\n` : ''}`);
        return !states.some(s => ['blocked', 'failed'].includes(s.state));
    } finally { for (const folder of cache.get('folders') ?? []) rmSync(folder, { recursive: true, force: true }); }
}

/** The notes for a game in a commit message: `Change-iog: <text>`, and indented lines that go on with it. `npm run commit` writes
 * them (--change); they count anywhere in the message, not only where Git looks for trailers */
export function changeNotes(message, id) {
    return [...message.replace(/\r\n/g, '\n').matchAll(/^Change-([\w-]+):[ \t]*(.*(?:\n[ \t]+\S.*)*)/gm)]
        .filter(([, name]) => name === id).map(([, , text]) => text.replace(/\s*\n\s*/g, ' ').trim()).filter(Boolean);
}

/** What the commits since the last release of a game say about it: { first, notes, silent }. `silent` are those that change
 * its folder and have no note, the newest first; `first` is true when it was never released from here; `oldest` is the date of the oldest note */
export function notesSince(root, id) {
    const last = git(root, ['log', '-1', '--format=%H', '--', reportPath(id)]), notes = new Set(), silent = [];
    let oldest = null;
    if (!last) return { first: true, notes: [], silent };
    const touching = new Set(git(root, ['log', '--format=%H', '--no-merges', `${last}..HEAD`, '--', `games/${id}`]).split('\n'));
    for (const entry of git(root, ['log', '--format=%H%x00%cI%x00%B%x01', `${last}..HEAD`]).split('\x01')) {
        const [hash, date, message] = entry.trim().split('\x00');
        if (!message) continue;
        for (const note of changeNotes(message, id)) { notes.add(note); if (!oldest || Date.parse(date) < Date.parse(oldest)) oldest = date; }
        const subject = message.split('\n')[0];
        if (touching.has(hash) && !/^Release [\w-]+ \d/.test(subject) && !changeNotes(message, id).length) silent.push(`${hash.slice(0, 7)} ${subject}`);
    }
    return { first: false, notes: [...notes], silent, oldest };
}

const UNRELEASED = /^## Unreleased[ \t]*\n([\s\S]*?)(?=^## |$(?![\s\S]))/m;
/** What is under `## Unreleased`: { text, metrics }. The lines "- Metrics <region>: <why>" explain a number to the checks, not
 * to the people who use the map, so they are kept apart from the text */
export function unreleased(changelog) {
    const text = [], metrics = [];
    let list = text;
    for (const line of (UNRELEASED.exec((changelog ?? '').replace(/\r\n/g, '\n'))?.[1] ?? '').split('\n')) {
        if (/^- Metrics \w+: /.test(line)) list = metrics;
        else if (!/^[ \t]+\S/.test(line)) list = text;   // an indented line goes on with the one before
        list.push(line);
    }
    return { text: text.join('\n').trim(), metrics };
}

/** The changelog with the section of a version: the text of `## Unreleased` as it is, or else the notes. When the version is
 * there already (released again after a change, before npm had it), they are added to its section. The "- Metrics" lines go
 * to `## Metrics` at the end: main looks for them in this file, and the news on the website takes only the versions. */
export function changelogWith(text, version, date, notes, failing, first = '') {
    const old = (text ?? '# Changelog\n').replace(/\r\n/g, '\n'), found = unreleased(old), body = found.text || notes.map(n => `- ${n}`).join('\n');
    let out = old.replace(UNRELEASED, '');
    const start = out.indexOf(`\n## ${version} (`);
    if (start >= 0) {
        const next = out.indexOf('\n## ', start + 1), end = next < 0 ? out.length : next;
        if (body) out = `${out.slice(0, end).trimEnd()}\n${body}\n${out.slice(end)}`;
    } else {
        const note = failing.length ? `The byte-exact test does not pass yet: ${failing.join(', ')}. The mapping is still in progress there.\n\n` : '';
        const entry = `## ${version} (${date})\n\n${first ? `${first}\n\n` : ''}${note}${body}\n`, at = out.search(/^## /m);
        out = at < 0 ? `${out.trimEnd()}\n\n${entry}` : `${out.slice(0, at)}${entry}\n${out.slice(at)}`;
    }
    if (!found.metrics.length) return out;
    const lines = `### ${version}\n\n${found.metrics.join('\n')}\n`, head = /^## Metrics[ \t]*\n\n?/m;
    return head.test(out) ? out.replace(head, () => `## Metrics\n\n${lines}\n`) : `${out.trimEnd()}\n\n## Metrics\n\n${lines}`;
}

const MOST = 10;
/** A list of commits without a note, not all of them: a game has hundreds */
const listed = (silent, indent) => silent.slice(0, MOST).map(s => `\n${indent}${s}`).join('') + (silent.length > MOST ? `\n${indent}and ${silent.length - MOST} more` : '');

/** Words of the mapping work that the public news must not carry: [{ line, word }]. Milestone ids, audit counts, requests, feedback, the gate */
const PLAN_WORDS = [/\b[MP]\d\b/, /\baudit\b/i, /\bsanity\b/i, /`wrong`|\bwrong (?:is|was|count|counts) \d/i, /\brequest R\d+|\b[a-z]+-[RF]\d+\b|\bR\d+\b/, /\bF\d+\b/, /\bgate\b/i];
export function planWords(text) {
    const found = [];
    for (const line of (text ?? '').split(/\r?\n/)) {
        const hits = PLAN_WORDS.map(re => re.exec(line)?.[0]).filter(Boolean);
        if (hits.length) found.push({ line: line.trim(), word: hits.join(', ') });
    }
    return found;
}

/** The text that goes out as news: ## Unreleased, or else the change notes */
const newsText = (changelog, notes) => unreleased(changelog).text || notes.map(n => `- ${n}`).join('\n');

/** The error for plan words in the news, or null */
export function planWordsError(id, changelog, notes) {
    const found = planWords(newsText(changelog, notes));
    return found.length ? `the news of ${id} has words of the mapping work, which readers of the website do not know (milestones, audit, requests, feedback, the gate). Say what people can do or read now instead:\n${found.map(f => `  ${f.word}: ${f.line}`).join('\n')}` : null;
}

/** The notes of a release, or an error that says what to do when there are none */
export function notesFor(id, version, text, { first, notes, silent }, internal) {
    if (notes.length || unreleased(text).text || (text ?? '').includes(`\n## ${version} (`)) return notes;
    if (first) return ['First release from this repository'];
    if (internal) return ['Maintenance: nothing changes for users'];
    throw new Error(`no release: nothing says what changes in ${id} for the people who use it.${silent.length ? `\n  ${silent.length} commits, none with a note:${listed(silent, '    ')}` : ''}
  Write it under "## Unreleased" in games/${id}/CHANGELOG.md and commit that. If nothing changes for them: npm run release ${id} ... -- --internal`);
}

/** When a release is due: this many change notes, or one that has waited this many days */
const DUE = { notes: 5, days: 14 };

/** Why the next release of a game is due, or null: [reasons]. A script says when, so that no agent has to judge it. A release that
 * was never made from here is not proposed: the first one is by hand. @param now milliseconds, for tests */
export function releaseDue(root, id, now = Date.now()) {
    const path = join(root, 'games', id, 'CHANGELOG.md'), { first, notes, oldest } = notesSince(root, id), reasons = [];
    if (first) return null;
    const { regions } = readJson(join(root, reportPath(id)));
    for (const region of Object.keys(readJson(join(root, 'games', id, 'game.json')).regions)) if (readReport(root, id, region)?.test === 'pass' && regions?.[region]?.result !== 'pass') reasons.push(`${region} passes the byte-exact test for the first time`);
    if (unreleased(existsSync(path) ? readFileSync(path, 'utf-8') : '').text) reasons.push('its text is ready');
    if (notes.length >= DUE.notes) reasons.push(`${notes.length} change notes`);
    else if (notes.length && now - Date.parse(oldest) > DUE.days * 86_400_000) reasons.push(`a change note from ${oldest.slice(0, 10)}`);
    return reasons.length ? reasons : null;
}

/** "blazer 1.1.0 → 1.2.0: release due (5 change notes); minor: reached P2 Differences in jp" for each that is due */
export const dueLines = (root, ids, now) => ids.flatMap(id => {
    const reasons = releaseDue(root, id, now);
    if (!reasons) return [];
    const v = versionFor(root, id);
    return [`${fromText(id, v)} → ${v.version}: release due (${reasons.join('; ')})${v.step ? `; ${v.fresh ? v.why : `${v.step}: ${v.why}`}` : ''}`];
});

/**
 * The version the next release of a game gets by the rule: { current, name, fresh, was, version, step, why, reached }
 * (versions.mjs). A package name that no release of this branch used (`fresh`) starts from 0.0.0, whatever game.json
 * says: the version of a game renamed on npm is computed afresh from its milestones, and `was` names the last release
 * under the old name ("@gaialabs/blazer-baserom 1.1.0"). The milestones reached are still counted from that release.
 */
export function versionFor(root, id) {
    const name = packageOf(root, id), path = join(root, 'games', id, 'CHANGELOG.md'), releases = releasesOf(root, id);
    const fresh = !releases.some(r => r.name === name), current = fresh ? '0.0.0' : readJson(join(root, 'games', id, 'game.json')).version;
    const last = releases[0]?.commit, { notes } = notesSince(root, id), was = fresh && releases[0] ? `${releases[0].name} ${releases[0].version}` : null;
    const text = unreleased(existsSync(path) ? readFileSync(path, 'utf-8') : '').text;
    const rule = gameVersion({ current, before: last ? milestonesOf(root, id, last) : null, now: milestonesOf(root, id), renamed: renamedLabels(root, id), notes: !!(notes.length || text) });
    // A first version needs a number even when nothing moved since the release under the old name
    const first = fresh && !rule.step ? { version: '0.0.1', step: 'patch', why: `the first version of ${name}` } : {};
    return { current, name, fresh, was, ...rule, ...first };
}

/** "blazer 1.1.0" or, for a name never released, "blazer (first version of @gaialabs/blazer; before: @gaialabs/blazer-baserom 1.1.0)" */
const fromText = (id, v) => (v.fresh ? `${id} (first version of ${v.name}${v.was ? `; before: ${v.was}` : ''})` : `${id} ${v.current}`);
/** "minor, us reached M5 Typed", without the step for a first version, whose step from 0.0.0 says nothing */
const whyText = v => (v.fresh ? v.why : `${v.step}, ${v.why}`);

/** The version a release takes: the rule without a step, else the step, with a warning when it differs from the rule */
export function chooseVersion(root, id, step, { internal = false, warn = console.log } = {}) {
    const computed = versionFor(root, id);
    if (step === undefined) {
        if (computed.step) warn(`Version ${computed.version}: ${computed.step}, ${computed.why}`);
        return { ...computed, version: computed.step ? computed.version : internal ? bump(computed.current, 'patch') : computed.current };
    }
    const version = nextVersion(computed.current, step), warning = overruled(computed.current, computed, version);
    if (warning) warn(`Warning: ${warning}`);
    return { ...computed, version };
}

/** `npm run release:versions`: what each game would get now. Reads only */
export const versionLines = (root, ids) => ids.map(id => {
    const v = versionFor(root, id);
    return v.step ? `${fromText(id, v)} → ${v.version}: ${whyText(v)}` : `${fromText(id, v)}: ${v.why}, no release`;
});

/** `npm run release:notes`: the text of the next release of each game as it stands, to read before a release */
export function showNotes(root, ids, say = console.log) {
    for (const id of ids) {
        const path = join(root, 'games', id, 'CHANGELOG.md'), { text, metrics } = unreleased(existsSync(path) ? readFileSync(path, 'utf-8') : ''), { first, notes, silent } = notesSince(root, id);
        const list = notes.map(n => `- ${n}`).join('\n');
        say(`\n${id}${text ? ', from ## Unreleased' : ''}\n${text || list || (first ? '- First release from this repository' : silent.length ? '(no notes)' : '(nothing new)')}`);
        if (text && list) say(`\n  Not used, because ## Unreleased is there. Notes of the commits:\n${list.replace(/^/gm, '    ')}`);
        const v = versionFor(root, id);
        if (v.step) say(`\n  Version: ${fromText(id, v).slice(id.length + 1)} → ${v.version} (${v.fresh ? v.why : `${v.step}: ${v.why}`})${v.reached.length ? `. First line: ${headline(v.reached)}` : ''}`);
        if (metrics.length) say(`\n  ${metrics.filter(l => l.startsWith('- ')).length} "- Metrics" lines go to ## Metrics, not into the news`);
        if (silent.length) say(`\n  ${silent.length} commits without a note:${listed(silent, '    ')}`);
        const wording = planWordsError(id, existsSync(path) ? readFileSync(path, 'utf-8') : '', notes);
        if (wording) { say(`\n  ERROR: ${wording.replace(/\n/g, '\n  ')}`); process.exitCode = 1; }
    }
}

/** The text of an aliases.json with its `unreleased` renames under the version, or null when it has none */
export function releasedAliases(text, version) {
    const { unreleased, ...released } = JSON.parse(text);
    if (!unreleased) return null;
    // The same version again, after a change: a name it renamed already leads on to the newest one
    const { [version]: before = {}, ...older } = released;
    const names = { ...Object.fromEntries(Object.entries(before).map(([old, name]) => [old, unreleased[name] ?? name])), ...unreleased };
    const renames = Object.fromEntries(Object.entries(names).filter(([old, name]) => old !== name).sort(([a], [b]) => (a < b ? -1 : 1)));
    const out = JSON.stringify({ [version]: renames, ...older }, null, 2) + '\n';
    return text.includes('\r\n') ? out.replaceAll('\n', '\r\n') : out;
}

/**
 * Tests every region of a game with its ROMs, one at a time. A list of { region, state, warnings }: the warnings of the
 * extraction and the test, as data; the output itself is not passed through, only a summary by kind
 */
function runTests(root, id, file, say = console.log) {
    const results = [];
    for (const region of Object.keys(readJson(join(root, 'games', id, 'game.json')).regions)) {
        const one = `${file}.${region}.json`, run = spawnSync(process.execPath, [join(root, 'scripts/game.mjs'), 'test', id, region, `--results=${one}`], { cwd: root, encoding: 'utf-8', maxBuffer: 1 << 28 });
        const found = existsSync(one) ? readJson(one) : [];
        if (!found.length) { say(`${id} ${region}: the test did not run\n${`${run.stdout ?? ''}${run.stderr ?? ''}`.trim().split(/\r?\n/).slice(-10).join('\n')}`); continue; }
        const warnings = collect(warningsOf(run.stdout ?? '', run.stderr ?? ''), 'byte-exact test');
        for (const r of found) results.push({ ...r, warnings });
        say(`${found.map(r => `${r.state.padEnd(9)} ${id} ${r.region}`).join('\n')}${warnings.length ? `  warnings: ${Object.entries(countsOf(warnings)).map(([k, n]) => `${n} ${k}`).join(', ')}` : ''}`);
    }
    return results;
}

/**
 * The warnings of the tests that are neither in the baseline of their region nor accepted: ["us untyped-jump-table:008485"].
 * A region that does not pass and has no baseline is left out: the gate keeps none for a region whose build fails (robotrek
 * jp), and its warnings come from a ROM that is not the original anyway. One that passes without a baseline counts in full.
 */
export function unknownWarnings(root, id, results) {
    const out = [];
    for (const { region, state, warnings = [] } of results) {
        const baseline = readBaseline(root, id, region);
        if (!baseline && state !== 'PASS') continue;
        const known = new Set((baseline?.warnings ?? []).map(idOf));
        for (const w of merge([], warnings)) if (!RULED.has(w.kind) && !known.has(idOf(w))) out.push(`${region} ${idOf(w)}: ${w.text}`);
    }
    return out;
}

/** A release of the version that this branch released last, with nothing new to say (## Unreleased is empty): its changelog has the section already */
export const sameVersionAgain = (changelog, version, chosen) => version === chosen.current && !chosen.step && !unreleased(changelog ?? '').text && new RegExp(`^## ${version.replaceAll('.', '\\.')} \\(`, 'm').test(changelog ?? '');

/** The last parameter is for tests, which have no ROM and no npm */
export async function release(root, id, step, dryRun, { versionsOf = npmVersions, coreHere = localCore, publishedBuild = (version, into) => buildOf(installCore(version, into)), test = runTests, measureRegion = measure, internal = false, log: say = console.log } = {}) {
    if (!id || !gamesIn(root).includes(id)) throw new Error(`there is no game '${id ?? ''}' (there is ${gamesIn(root).join(', ')})`);
    if (git(root, ['diff', '--cached', '--name-only'])) throw new Error('there are staged changes: commit or unstage them first');
    if (git(root, ['status', '--porcelain', '--', `games/${id}`, `metrics/${id}`, reportPath(id)])) throw new Error(`games/${id} or metrics/${id} has changes: commit them first`);
    const folder = join(root, 'games', id), manifest = readJson(join(folder, 'game.json')), chosen = chooseVersion(root, id, step, { internal, warn: say }), version = chosen.version;
    const name = readJson(join(folder, 'package.json')).name;
    // A version never goes down, under the same package name: on npm and in the releases of this branch (chosen.current)
    const parts = v => v.split('.').map(Number), older = parts(version).map((n, i) => n - parts(chosen.current)[i]).find(Boolean) < 0;
    if (older) throw new Error(`${version} is older than ${chosen.current}`);
    const onNpm = versionsOf(name), ahead = onNpm.filter(v => stepBetween(version, v));
    if (onNpm.includes(version)) throw new Error(`${name} ${version} is on npm already: npm run release ${id} patch (or minor, major)`);
    if (ahead.length) throw new Error(`${name} has ${ahead.join(', ')} on npm, newer than ${version}: name a newer version (npm run release ${id} x.y.z)`);
    // Before the tests, which take minutes
    const log = join(folder, 'CHANGELOG.md'), changelog = existsSync(log) ? readFileSync(log, 'utf-8') : undefined;
    // The same version again, while npm does not have it: the folder changed after its release (such as its package.json),
    // so it is tested again, and its text in the changelog stays as it is
    const again = sameVersionAgain(changelog, version, chosen);
    if (again) say(`${name} ${version} is not on npm yet: tested again, with its text in CHANGELOG.md as it is`);
    const notes = again ? [] : notesFor(id, version, changelog, notesSince(root, id), internal);
    const wording = again ? null : planWordsError(id, changelog, notes);
    if (wording) throw new Error(`no release: ${wording}`);

    // Everybody must be able to use the gaia-core that the game was tested with
    const core = coreHere();
    const temp = mkdtempSync(join(tmpdir(), 'gaia-release-'));
    const aliases = Object.keys(manifest.regions).map(region => join(folder, 'regions', region, 'aliases.json')).filter(existsSync);   // each region has its own
    const files = ['game.json', 'package.json', 'CHANGELOG.md'].map(f => join(folder, f)).concat(aliases, Object.keys(manifest.regions).flatMap(region => [join(root, metricsPath(id, region)), join(root, historyPath(id, region))]), join(root, reportPath(id)));
    const before = new Map(files.map(f => [f, existsSync(f) ? readFileSync(f) : null]));
    let done = false;
    try {
        let problem = null;
        try { if (publishedBuild(core.version, temp) !== core.build) problem = `the ${CORE} here is not the ${core.version} on npm`; } catch (error) { problem = error.message; }
        if (problem && !dryRun) throw new Error(`${problem}. Publish gaia-core under a new version first, then release the game`);
        if (problem) say(`A real release would stop here: ${problem}`);

        const date = new Date().toISOString().slice(0, 10), previous = existsSync(join(root, reportPath(id))) ? readJson(join(root, reportPath(id))) : null;
        // A region that passed under the old name must still pass; under the new one it passes since this version
        const renamed = previous && reportName(root, id, previous) !== name;
        for (const file of ['game.json', 'package.json']) {
            const text = readFileSync(join(folder, file), 'utf-8');
            writeFileSync(join(folder, file), text.replace(/^(\s*"version":\s*")[^"]+"/m, (_, start) => `${start}${version}"`));
        }
        for (const file of aliases) {
            const text = releasedAliases(readFileSync(file, 'utf-8'), version);
            if (text) writeFileSync(file, text);
        }

        const results = test(root, id, join(temp, 'results.json'));
        const strange = unknownWarnings(root, id, results);
        if (strange.length) throw new Error(`no release: ${strange.length} warning(s) that the last commit of the game did not have and nobody accepted:\n  ${strange.join('\n  ')}\nThe mapping agent of the game repairs them, or accepts each with npm run gate ${id} <region> -- --accept-warning=<kind>:<key> "<why>", and commits`);
        const regions = Object.fromEntries(Object.entries(manifest.regions).map(([region, { sha1 }]) => {
            const state = results.find(r => r.region === region)?.state;
            const result = { PASS: 'pass', 'MAY FAIL': 'fail', FAIL: 'fail' }[state] ?? 'not tested', carried = passedRelease(previous, region, sha1);
            const passedSince = (renamed && result === 'pass' ? null : carried) ?? (result === 'pass' ? version : null);
            return [region, { rom: sha1, result, ...(passedSince ? { passedSince } : {}) }];
        }));
        // `npm test` knows more than the last release: a region that passed at a commit since then says FAIL, not MAY FAIL
        const lost = results.filter(r => r.state === 'FAIL' && regions[r.region] && !regions[r.region].passedSince).map(r => r.region);
        if (lost.length) throw new Error(`no release: ${lost.join(', ')} does not pass, and did at an earlier commit`);
        const missing = Object.entries(regions).filter(([, r]) => r.result === 'not tested' || (r.result !== 'pass' && r.passedSince));
        if (missing.length) throw new Error(`no release: ${missing.map(([region, r]) => `${region} ${r.result === 'not tested' ? 'was not tested or has no ROM' : `does not pass, and did in ${r.passedSince}`}`).join(', ')}`);

        const firstLine = [chosen.fresh && chosen.was ? `The first version as ${name}. Before, the map was published as ${chosen.was.split(' ')[0]}.` : '', headline(chosen.reached)].filter(Boolean).join(' ');
        if (!again) writeFileSync(log, changelogWith(changelog, version, date, notes, Object.keys(regions).filter(r => regions[r].result !== 'pass'), firstLine));
        // The version and the changelog are part of the folder: the metrics of the last commit no longer name this one
        for (const region of Object.keys(regions)) {
            const { report, out } = measureRegion(root, id, region, { test: regions[region].result });
            if (!report) throw new Error(`no release: the metrics of ${region} failed: ${out.trim()}`);
            writeReport(root, report);
        }

        const report = { format: 1, game: id, package: name, version, date, folder: folderId(root, id), core, regions };
        mkdirSync(join(root, 'releases'), { recursive: true });
        writeFileSync(join(root, reportPath(id)), JSON.stringify(report, null, 2) + '\n');
        const problems = await reportProblems(root, id);
        if (problems.length) throw new Error(`no release: ${problems.join('; ')}`);
        say(`\n${readFileSync(join(root, reportPath(id)), 'utf-8')}`);
        if (dryRun) { say(`Dry run: ${name} ${version} could be released. Nothing was changed.`); return true; }
        git(root, ['add', '--', `games/${id}`, `metrics/${id}`, reportPath(id)]);
        git(root, ['commit', '-m', `Release ${id} ${version}`]);
        done = true;
        say(`Committed: Release ${id} ${version}\nNext: push dev, then open a pull request from dev to main. Merging it publishes the package on npm, once User approves the run.`);
        return true;
    } finally {
        if (!done) {
            git(root, ['reset', '-q', '--', `games/${id}`, ...(before.get(files.at(-1)) ? [reportPath(id)] : []), ...(git(root, ['ls-files', '--', `metrics/${id}`]) ? [`metrics/${id}`] : [])]);
            for (const [file, data] of before) data ? writeFileSync(file, data) : rmSync(file, { force: true });
        }
        rmSync(temp, { recursive: true, force: true });
    }
}

/** Each version of the package `name` that a commit of this branch released: [{ version, commit }], the oldest first. Releases
 * under an older name of the game are left out: their versions belong to another package */
function releasedVersions(root, id, name) {
    const found = new Map();
    for (const { commit, version, name: of } of releasesOf(root, id)) if (of === name && !found.has(version)) found.set(version, commit);   // tested twice: the later one was published
    return [...found].map(([version, commit]) => ({ version, commit })).reverse();
}

const gh = (root, args) => execFileSync('gh', args, { cwd: root, encoding: 'utf-8', stdio: ['ignore', 'pipe', 'pipe'] });

/**
 * Tag and GitHub release for every version that is on npm and has none, not only the newest: two versions can be released
 * before this runs. `published` lists the `<name>@<version>` that this workflow has just published: they count as on npm
 * even when npm does not show them yet. A staged version appears only once User approved it on npmjs.com, and npm tells
 * nobody, so `wait` looks again every minute for that many minutes while the newest one is missing. GitHub refuses a new tag on a commit whose workflow files differ
 * from those of main; then the error says how to push the tag by hand, and the next run adds the release to it.
 */
export async function tag(root, { wait = 0, published = [], versionsOf: npmHas = npmVersions, github = gh, pause = 60_000, log: say = console.log } = {}) {
    const versionsOf = name => [...npmHas(name), ...published.filter(p => p.startsWith(`${name}@`)).map(p => p.slice(name.length + 1))];
    const ids = gamesIn(root).filter(id => existsSync(join(root, reportPath(id)))), refused = new Set();
    for (let minute = 0; ; minute++) {
        const tags = new Set(git(root, ['tag', '--list']).split('\n')), releases = new Set(JSON.parse(github(root, ['release', 'list', '--limit', '1000', '--json', 'tagName'])).map(r => r.tagName)), missing = [];
        for (const id of ids) {
            const { name } = readJson(join(root, 'games', id, 'package.json')), onNpm = versionsOf(name), all = releasedVersions(root, id, name), newest = all.at(-1)?.version;
            if (newest && !onNpm.includes(newest)) missing.push(`${name} ${newest}`);
            for (const { version, commit } of all) {
                const label = `${id}@${version}`;   // since 2026-12-29; the tags <game>-v<version> of the former -baserom packages stay
                if (releases.has(label) || refused.has(label) || !onNpm.includes(version)) continue;
                if (tags.has(label) && git(root, ['rev-list', '-n', '1', label]) !== commit) {
                    refused.add(label);
                    say(`The tag ${label} is there already, on another commit than the release of ${name} ${version}: the game was released under another package name with that version. Nothing added; User decides how to tag it`);
                    continue;
                }
                const log = git(root, ['show', `${commit}:games/${id}/CHANGELOG.md`]), start = log.indexOf(`## ${version} (`), end = log.indexOf('\n## ', start + 1);
                const notes = start < 0 ? '' : log.slice(log.indexOf('\n', start), end < 0 ? undefined : end).trim();
                try {
                    github(root, ['release', 'create', label, ...(tags.has(label) ? ['--verify-tag'] : ['--target', commit]), ...(version === newest ? [] : ['--latest=false']), '--title', `${name} ${version}`, '--notes', notes]);
                    say(`Released ${label}`);
                } catch (error) {
                    refused.add(label);
                    say(`GitHub refused ${label}: ${`${error.stderr ?? ''}`.trim() || error.message}\n  To add the tag by hand: git push origin ${commit}:refs/tags/${label}`);
                }
            }
        }
        if (!missing.length || minute >= wait) {
            if (missing.length) say(`Not on npm yet: ${missing.join(', ')}`);
            return !refused.size;
        }
        if (!minute) say(`Waiting up to ${wait} minutes for npm to show: ${missing.join(', ')}`);
        await sleep(pause);
    }
}

if (import.meta.url === pathToFileURL(resolve(process.argv[1] ?? '')).href) {
    const root = resolve(import.meta.dirname, '..'), [command, id, step] = process.argv.slice(2).filter(a => !a.startsWith('--'));
    const option = key => process.argv.find(a => a.startsWith(`--${key}=`))?.slice(key.length + 3);
    try {
        const run = { prepare: () => release(root, id, step, process.argv.includes('--dry-run'), { internal: process.argv.includes('--internal') }), versions: () => { if (id && !gamesIn(root).includes(id)) throw new Error(`there is no game '${id}' (there is ${gamesIn(root).join(', ')})`); for (const line of versionLines(root, id ? [id] : gamesIn(root))) console.log(line); return true; }, notes: () => { if (id && !gamesIn(root).includes(id)) throw new Error(`there is no game '${id}' (there is ${gamesIn(root).join(', ')})`); showNotes(root, id ? [id] : gamesIn(root)); return true; }, due: () => { for (const line of dueLines(root, gamesIn(root))) console.log(line); return true; }, check: () => check(root, 'check'), publish: () => check(root, 'publish'), stage: () => check(root, 'stage'), tag: () => tag(root, { wait: Number(option('wait') ?? 0), published: (option('published') ?? '').split(',').filter(Boolean) }) }[command];
        if (!run) throw new Error('usage: npm run release <game> [patch|minor|major|x.y.z], npm run release:notes, npm run release:check');
        if (!await run()) process.exitCode = 1;
    } catch (error) {
        console.error(`Error: ${error.message}${error.stderr ? `\n${error.stderr}` : ''}`);
        process.exitCode = 1;
    }
}
