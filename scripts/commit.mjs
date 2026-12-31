// Commits the work on one game, and nothing else. Agents and people use this instead of `git add` and `git commit`.
//
//   npm run commit <game> -- "<message>" ["<paragraph>" ...]    each further text is a paragraph, such as Co-Authored-By
//   npm run commit <game> -- --file=<message.txt>
//   npm run commit <game> -- "<message>" --change="<text>"        what people who use the map notice: for the changelog of the next release and the news
//   npm run commit <game> -- "<message>" --corrects="<what was wrong, how you found it>"   the step repairs work that was already committed: kept as a pitfall in plans/feedback.md
//   npm run commit <game> -- "<message>" --accept-wrong="<why>"   commit although a wrong count of audit --sanity went up
//   npm run commit <game> -- "<message>" --renamed-from=<old id>   after a rename of the game id: also commits the deletion of games/<old id>/ and metrics/<old id>/
//   npm run commit <game> -- "<message>" --accept-warning=<kind>:<key> "<reason>"   commit although the gate found a new warning (scripts/warnings.mjs)
//
// 1. Runs the gate for every region of the game whose ROM is set (without `compare`: `npm run gate` shows that).
//    Every step must pass. In a region that never passed its byte-exact test, a step may fail only if it also failed at
//    the last commit made with this command: what once worked must keep working. A metrics number that went down
//    (fewer bytes verified, more disputed, more Binary) is refused too, unless a new line "- Metrics <region>: <why>" of
//    games/<game>/CHANGELOG.md says why; when the tools changed since the last commit here, it only warns. So is a count of
//    level `wrong` of `audit --sanity` that went up since the last commit (terranigma-F4), unless --accept-wrong="<why>"
//    gives the reason, which then goes into the commit message as "Accepted wrong: <why>". A new warning fails the gate,
//    and so the commit, unless --accept-warning names it with a reason, or the tools changed since its baseline.
//    The baselines of the warnings (metrics/<game>/<region>.warnings.json) are written with the tools of this commit, and
//    the message gets a line "Warnings: <count per kind> (<change since the last commit>)".
// 2. Writes what the gate measured to metrics/<game>/, and commits games/<game>/ and metrics/<game>/ alone. Several agents share this folder and its index, so what others staged must stay out,
//    and what they stage while the pre-commit check runs as well. `git commit --only` builds the commit from HEAD and
//    these paths, and holds the lock of the index meanwhile. When another agent holds it, this waits.
// 3. Keeps the extract and the normal build that the gate made of each region as the base of the next compare, in the
//    truth repository of the region (refs/gaia/step-base, see truth.mjs): `npm run gate` then also shows what changed
//    since this commit, not only since User's last accept (brainlord-F5). The truth itself is not touched.
// 4. Commits local/<game>/ with the same message, when that is a Git repository of its own.
//
// First it refuses a change to plans/requests.md or plans/messages.md that goes backwards since their last commit (a
// status, a tick, a signed line): `npm run request` and `npm run message` commit each change of theirs at once, so such
// a change comes from an older copy of the file written back.
//
// It never pushes, and refuses to commit on main.
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { extractedDir } from './extracts.mjs';
import { localDir } from './local.mjs';
import * as analysis from '@gaialabs/analysis';
import { explained, readReport, setbacks, writeReport } from './metrics.mjs';
import { milestoneFor } from './milestone.mjs';
import { applyChange, planChange, planProblems } from './plans.mjs';
import { toolChanges } from './requests.mjs';
import { sanityLine, wrongGrowth } from './sanity.mjs';
import { toolBuilds, toolState } from './tools.mjs';
import { keepBase } from './truth.mjs';
import { acceptancesOf, baselinePath, countsLine, countsOf, unsettled, withoutReasons, writeBaseline } from './warnings.mjs';
import { childEnv, span, timedRun } from './timings.mjs';

const STATE = 'last-commit.json';
const wait = ms => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);

function git(cwd, args, { input, tries = 1 } = {}) {
    for (let n = 1; ; n++) {
        const run = spawnSync('git', args, { cwd, input, encoding: 'utf-8', maxBuffer: 1 << 28 });
        if (run.status === 0) return run.stdout;
        const why = `${run.stdout ?? ''}${run.stderr ?? ''}`.trim();
        // Another agent is staging or committing: its lock is gone in a few seconds
        if (n < tries && /index\.lock|cannot lock ref|Unable to create .*\.lock/.test(why)) { wait(500); continue; }
        throw new Error(`git ${args[0]} failed: ${why}`);
    }
}

/** What the last commit made with this command recorded in local/<game>/, or null */
export function lastCommit(root, id) {
    const path = join(localDir(root, id), STATE);
    if (!existsSync(path)) return null;
    try { return JSON.parse(readFileSync(path, 'utf-8')); } catch { return null; }
}

/** Why this gate result must not be committed: [] when it may. `gate.must` names the regions that passed their test before */
export function gateProblems(gate, before) {
    const problems = gate.check ? [] : ['npm run check fails'];
    for (const w of gate.warningsFailed ?? []) problems.push(w.startsWith('--') ? w : `a new warning: ${w}. Repair it, or say why it stays: --accept-warning=${w.replace(/^[\w-]+: /, '')} "<why>"`);
    if (!Object.keys(gate.regions).length) problems.push('no region was tested');
    for (const [region, steps] of Object.entries(gate.regions)) for (const [step, passed] of Object.entries(steps)) {
        if (passed) continue;
        // the checks read the extract: when the gate could not make one of this map, that is the first thing to repair
        const stale = step !== 'test' && gate.extracts?.[region] ? ` (${gate.extracts[region]})` : '';
        if (gate.must?.[region] !== false) problems.push(`${region}: ${step} fails${stale}`);
        else if (before?.regions?.[region]?.[step]) problems.push(`${region}: ${step} fails, and passed at the last commit${stale}`);
    }
    return problems;
}

/**
 * What became worse in a region's metrics since its last report, and is not explained by a new "- Metrics <region>: <why>"
 * line of the game's changelog: ["jp: 120 fewer bytes are verified ..."]. `changelog` is the file now, `older` at HEAD
 */
/**
 * The regions whose wrong counts of audit --sanity went up since the last commit, each with its counts before and after:
 * ["eu: runs-on 0 -> 2 (wrong at the last commit: none; now: 2 runs-on)"]
 */
export function wrongSetbacks(gate, before) {
    const found = [];
    for (const [region, now] of Object.entries(gate.sanity ?? {})) {
        const old = before?.sanity?.[region], grew = wrongGrowth(old, now);
        const wrong = counts => sanityLine(counts).split(';')[0].slice('wrong: '.length);
        if (grew.length) found.push(`${region}: ${grew.map(g => `${g.id} ${g.before} -> ${g.after}`).join(', ')} (wrong at the last commit: ${wrong(old)}; now: ${wrong(now)})`);
    }
    return found;
}

/**
 * Writes the baselines of the warnings that the gate settled, with the tools of this commit, and says what changed:
 * { line: "Warnings: 2 untyped-jump-table (-1)", lines: [per kind, for the console] }, or null when the gate had none
 */
export function keepWarnings(root, id, gate, tools, { atHead = () => null } = {}) {
    const regions = Object.entries(gate.warnings ?? {});
    if (!regions.length) return null;
    const all = [], before = [], lines = [], accepted = [];
    for (const [region, s] of regions) {
        const next = { ...s.next, tools: { core: tools.core, analysis: tools.analysis } };
        let old = null;
        try { old = JSON.parse(atHead(baselinePath(id, region)) ?? 'null'); } catch { /* not there */ }
        writeBaseline(root, next);
        all.push(...next.warnings); before.push(...(old?.warnings ?? []));
        const was = new Set((old?.warnings ?? []).filter(w => w.status === 'accepted').map(w => `${w.kind}:${w.key}`));
        for (const w of next.warnings) if (w.status === 'accepted' && !was.has(`${w.kind}:${w.key}`)) accepted.push(`${region} ${w.kind}:${w.key}: ${w.reason}`);
        const open = unsettled(next).length;
        lines.push(`${region}: ${countsLine(countsOf(next.warnings), old ? countsOf(old.warnings) : null)}${open ? `, ${open} not settled` : ''}`);
    }
    const now = countsOf(all), was = countsOf(before), kinds = [...new Set([...Object.keys(now), ...Object.keys(was)])].sort();
    const perKind = kinds.map(k => `${k} ${now[k] ?? 0}${(now[k] ?? 0) !== (was[k] ?? 0) ? ` (${(now[k] ?? 0) > (was[k] ?? 0) ? '+' : ''}${(now[k] ?? 0) - (was[k] ?? 0)})` : ''}`);
    return { line: `Warnings: ${countsLine(now, was)}${accepted.map(a => `\nAccepted warning: ${a}`).join('')}`, lines: [...lines, ...(perKind.length ? [`by kind: ${perKind.join(', ')}`] : [])] };
}

/** A paragraph added to a commit message, before its closing trailers (Co-Authored-By: ...) so that Git still sees them */
export function withParagraph(message, text) {
    const parts = message.split(/\n\n/), last = parts.at(-1);
    const trailers = parts.length > 1 && last.split('\n').every(l => /^[A-Za-z][\w-]*: \S/.test(l));
    return trailers ? [...parts.slice(0, -1), text, last].join('\n\n') : `${message}\n\n${text}`;
}

export function metricsSetbacks(root, id, reports, changelog, older) {
    const found = [];
    for (const report of reports) {
        const before = readReport(root, id, report.region);
        if (!before?.rom || before.rom.sha1 !== report.rom?.sha1 || !before.groups || !report.groups) continue;
        const worse = setbacks(before, report);
        if (worse.length && !explained(changelog, older, report.region)) found.push(`${report.region}: ${worse.join('; ')}`);
    }
    return found;
}

/**
 * Keeps what the gate of commit `made` extracted and built as the base of the next compare, for each region with an
 * accepted extract. A region whose extract is not of this map keeps its old base; one that did not build keeps no lists
 */
export function keepBases(root, id, gate, made, log = console.log) {
    const kept = [];
    for (const [region, steps] of Object.entries(gate.regions ?? {})) {
        if (gate.extracts?.[region]) continue;
        const rebuilt = join(localDir(root, id), 'rebuilt', region), names = ['layout.json', 'master-lookup.json', 'build.json'];
        const artifacts = steps.build ? Object.fromEntries(names.filter(n => existsSync(join(rebuilt, n))).map(n => [n, readFileSync(join(rebuilt, n), 'utf-8')])) : {};
        try {
            if (keepBase(join(localDir(root, id), 'truth', region), extractedDir(root, id, region), artifacts, `${id} ${region} at ${made.slice(0, 10)}`)) kept.push(region);
        } catch (error) { log(`The base of the next compare of ${region} was not kept: ${error.message.split('\n')[0]}`); }
    }
    if (kept.length) log(`The next gate also compares with this commit: ${kept.join(', ')}`);
    return kept;
}

/** A hash of everything Git sees below a path as it is on disk */
function fingerprint(root, path) {
    const hash = createHash('sha1');
    for (const file of git(root, ['ls-files', '-z', '--cached', '--others', '--exclude-standard', '--', path]).split('\0').filter(Boolean).sort()) {
        hash.update(file).update('\0');
        if (existsSync(join(root, file))) hash.update(readFileSync(join(root, file)));
    }
    return hash.digest('hex');
}

/** The folders of a game that are committed together; with the id it had before a rename, its folders too, which must be gone (demonscrest-F2) */
const pathsOf = (root, id, renamedFrom = null) => [`games/${id}`, `metrics/${id}`, ...(renamedFrom ? [`games/${renamedFrom}`, `metrics/${renamedFrom}`] : [])]
    .filter(path => existsSync(join(root, path)) || git(root, ['ls-files', '--', path]).trim());

/**
 * The problems of --renamed-from=<old>: it must be another id, tracked in Git, and all of its files must be gone from the
 * disk, so that the commit only deletes them. Returns the problems, empty when the rename may be committed.
 */
export function renameProblems(root, id, old) {
    if (old === id) return [`--renamed-from names the game itself (${id})`];
    if (!/^[a-z0-9][a-z0-9-]*$/.test(old)) return [`--renamed-from=${old} is no game id`];
    const olds = [`games/${old}`, `metrics/${old}`];
    if (!git(root, ['ls-files', '--', ...olds]).trim()) return [`Git has no files in games/${old}/ or metrics/${old}/: nothing to delete`];
    const left = git(root, ['status', '--porcelain', '--untracked-files=all', '--', ...olds]).split('\n').filter(Boolean).filter(line => !/^( D|D |R |AD)/.test(line));
    const kept = git(root, ['ls-files', '-z', '--', ...olds]).split('\0').filter(f => f && existsSync(join(root, f)));
    const files = [...new Set([...left.map(line => line.slice(3)), ...kept])];
    return files.length ? [`${files.length} file(s) of the old id are still there, such as ${files[0]}: move them to games/${id}/ and metrics/${id}/ first`] : [];
}

/**
 * "us: milestone M4 reached: Code reached" for each region whose report climbs a rung since the report on disk. A report
 * from before the milestones gets one computed from its numbers (with the counts of audit --sanity of the last commit),
 * so that the first commit with these tools does not announce every rung. It only reports: no step is refused for it
 */
export function milestoneNews(root, id, reports, last = null) {
    if (!analysis.milestoneReached) return [];
    const news = [];
    for (const report of reports) {
        if (!report.milestone) continue;
        const before = readReport(root, id, report.region);
        const was = before ? milestoneFor(root, id, report.region, undefined, last?.sanity?.[report.region] ?? null) : null;
        const line = analysis.milestoneReached(was, report.milestone);
        if (line) news.push(`${report.region}: ${line}`);
    }
    return news;
}

/** Commits games/<id>/ and metrics/<id>/, and nothing else (with `renamedFrom`, also the deletion of the folders of that id). Returns the commit, or null when nothing changed. */
export function commitGame(root, id, message, { tries = 240, renamedFrom = null } = {}) {
    if (renamedFrom) { const problems = renameProblems(root, id, renamedFrom); if (problems.length) throw new Error(`nothing committed: ${problems.join('; ')}`); }
    const paths = pathsOf(root, id, renamedFrom);
    if (!git(root, ['status', '--porcelain', '--', ...paths]).trim()) return null;
    try {
        git(root, ['add', '--all', '--', ...paths], { tries });   // for new files: `commit --only` knows only what the index knows
        git(root, ['commit', '--quiet', '--only', '--file=-', '--', ...paths], { input: message, tries });
    } catch (error) {
        try { git(root, ['reset', '--quiet', '--', ...paths], { tries }); } catch { /* the first error says more */ }
        throw error;
    }
    const commit = git(root, ['log', '-1', '--format=%H', '--', ...paths]).trim();
    const other = git(root, ['show', '--format=', '--name-only', '-z', commit]).split('\0').filter(f => f && !paths.some(path => f.startsWith(`${path}/`)));
    if (other.length) throw new Error(`commit ${commit.slice(0, 7)} also holds ${other.length} file(s) outside ${paths.join(' and ')}, such as ${other[0]}: stop and tell User`);
    return commit;
}

function runGate(root, id, extra = []) {
    const dir = mkdtempSync(join(tmpdir(), 'gaia-gate-')), json = join(dir, 'gate.json');
    try {
        span('gate', () => spawnSync(process.execPath, [join(root, 'scripts/gate.mjs'), id, '--no-compare', `--json=${json}`, ...extra], { cwd: root, stdio: 'inherit', env: childEnv() }));
        if (!existsSync(json)) throw new Error('the gate did not finish');
        return JSON.parse(readFileSync(json, 'utf-8'));
    } finally { rmSync(dir, { recursive: true, force: true }); }
}

export function commit(root, id, message, { gate = runGate, log = console.log, acceptWrong = null, changes = [], renamedFrom = null, acceptWarnings = [], corrects = [] } = {}) {
    if (renamedFrom) { const problems = renameProblems(root, id, renamedFrom); if (problems.length) throw new Error(`nothing committed: ${problems.join('; ')}`); }
    if (changes.length) message = withParagraph(message, changes.map(text => `Change-${id}: ${text.replace(/\s*\n\s*/g, ' ')}`).join('\n'));
    // a correction of committed work is said in the message, and kept where the tools agent and the auditor read mistakes
    if (corrects.length) message = withParagraph(message, corrects.map(text => `Corrects: ${text.replace(/\s*\n\s*/g, ' ')}`).join('\n'));
    const path = `games/${id}`, changed = () => git(root, ['status', '--porcelain', '--', ...pathsOf(root, id, renamedFrom)]).trim();
    const branch = git(root, ['branch', '--show-current']).trim();
    if (!branch || branch === 'main') throw new Error(`this is ${branch || 'not a branch'}: work is committed on dev`);
    const local = localDir(root, id), versioned = existsSync(join(local, '.git'));
    const plan = planProblems(local);
    if (plan.length) throw new Error(`nothing committed: a change to the plan files of local/${id} goes backwards, as when an older copy of the whole file was written back:\n  ${plan.join('\n  ')}\nPut back what is gone (git -C ${local} diff), and change requests and messages with npm run request and npm run message only`);
    let made = null, last, tools, result, news = [];
    if (changed()) {
        const before = fingerprint(root, path);
        last = lastCommit(root, id); tools = toolBuilds(toolState(root)); result = gate(root, id, acceptWarnings);
        const problems = gateProblems(result, last);
        // a number that went down is refused unless the changelog says why; after a change of the tools it only warns
        const file = `games/${id}/CHANGELOG.md`, changelog = existsSync(join(root, file)) ? readFileSync(join(root, file), 'utf-8') : '';
        let older = null;
        try { older = git(root, ['show', `HEAD:${file}`]); } catch { /* no changelog yet */ }
        const worse = metricsSetbacks(root, id, Object.values(result.metrics ?? {}), changelog, older);
        const toolsChanged = !!last?.tools && (last.tools.core !== tools.core || last.tools.analysis !== tools.analysis);
        if (worse.length && toolsChanged) log(`The metrics went down, and the tools changed since the last commit here: if your step did it, add a line to ${file}:\n  ${worse.join('\n  ')}`);
        else if (worse.length) problems.push(...worse.map(w => `${w}. Repair it; or, if the map was wrong before, say why in ${file} under "## Unreleased": "- Metrics ${w.split(':')[0]}: <why>"`));
        // a contradiction that the step added is refused like a setback; after a change of the tools it only warns
        const wrong = wrongSetbacks(result, last);
        if (wrong.length && toolsChanged) log(`A wrong count of audit --sanity went up, and the tools changed since the last commit here: if your step did it, settle it:\n  ${wrong.join('\n  ')}`);
        else if (wrong.length && acceptWrong) { log(`A wrong count went up, accepted with --accept-wrong: ${acceptWrong}\n  ${wrong.join('\n  ')}`); message = withParagraph(message, `Accepted wrong: ${wrong.join('; ')}. Why: ${acceptWrong}`); }
        else if (wrong.length) problems.push(...wrong.map(w => `${w}. Your step added contradictions to the map (npm run audit -- --sanity --game=${id} --region=${w.split(':')[0]} lists them): settle them in this step. Only if they must stay, commit with --accept-wrong="<why>"`));
        if (problems.length) throw new Error(`nothing committed:\n  ${problems.join('\n  ')}`);
        if (fingerprint(root, path) !== before) throw new Error(`nothing committed: ${path} changed while the gate ran. If that was not you, someone else works on this game: tell User`);
        news = milestoneNews(root, id, Object.values(result.metrics ?? {}), last);
        span('write reports', () => { for (const report of Object.values(result.metrics ?? {})) writeReport(root, report); });
        const kept = keepWarnings(root, id, result, tools, { atHead: path => { try { return git(root, ['show', `HEAD:${path}`]); } catch { return null; } } });
        if (kept) { log(`\n${kept.line}\n  ${kept.lines.join('\n  ')}`); message = withParagraph(message, kept.line); }
        made = span('git commit', () => commitGame(root, id, message, { renamedFrom }));
    }
    // Only a report was different, and measuring gave the committed one again: nothing is left to commit
    if (made) {
        mkdirSync(local, { recursive: true });
        // A region that was not tested this time (no ROM) keeps what is known about it
        writeFileSync(join(local, STATE), JSON.stringify({ commit: made, tools, changes: toolChanges(root)[0]?.heading ?? null, regions: { ...last?.regions, ...result.regions }, sanity: { ...last?.sanity, ...result.sanity } }, null, 2) + '\n');
        log(`\nCommitted ${path}${renamedFrom ? ` and the deletion of games/${renamedFrom} and metrics/${renamedFrom}` : ''}: ${made.slice(0, 7)} on ${branch}`);
        if (renamedFrom && existsSync(localDir(root, renamedFrom))) log(`local/${renamedFrom} is a repository of its own and stays as it is: move what you need from it to local/${id} by hand, or tell User`);
        for (const line of news) log(`${line}`);
        span('keep bases', () => keepBases(root, id, result, made, log));
        const subject = message.split('\n')[0];
        for (const text of corrects) {
            const entry = applyChange(local, 'feedback', planChange('feedback', 'new', ['pitfall', `corrected in ${made.slice(0, 7)}: ${subject}`, text.replace(/\s*\n\s*/g, ' ')], { topic: 'correction' }));
            log(`Kept as feedback ${entry} (pitfall): what was wrong and how you found it`);
        }
    } else if (corrects.length) log('The text of --corrects is not kept, because nothing was committed: give it again with the commit that repairs the map');
    if (!made) log(`${path}: nothing to commit${changes.length ? '. The text of --change is not in a commit: give it again with the next one' : ''}`);
    if (versioned && git(local, ['status', '--porcelain']).trim()) span('git commit local', () => {
        git(local, ['add', '--all'], { tries: 20 });
        git(local, ['commit', '--quiet', '--file=-'], { input: message, tries: 20 });
        log(`Committed local/${id}: ${git(local, ['rev-parse', '--short', 'HEAD']).trim()}`);
    }); else if (!versioned) log(`local/${id} has no history: npm run local ${id} -- --init`);
    const mine = changed();
    if (mine) log(`Left over in ${path}:\n${mine}`);
    return made;
}

if (import.meta.url === pathToFileURL(resolve(process.argv[1] ?? '')).href) {
    const root = resolve(import.meta.dirname, '..');
    if (existsSync(join(root, '.env.local'))) process.loadEnvFile(join(root, '.env.local'));
    try {
        const argv = process.argv.slice(2), accepted = acceptancesOf(argv), args = withoutReasons(argv), file = args.find(a => a.startsWith('--file='))?.slice(7), unknown = args.find(a => a.startsWith('--') && !a.startsWith('--file=') && !a.startsWith('--accept-wrong=') && !a.startsWith('--change=') && !a.startsWith('--renamed-from=') && !a.startsWith('--accept-warning=') && !a.startsWith('--corrects='));
        const acceptWarnings = [...accepted].flatMap(([key, reason]) => [`--accept-warning=${key}`, reason]);
        const acceptWrong = args.find(a => a.startsWith('--accept-wrong='))?.slice('--accept-wrong='.length).trim();
        if (acceptWrong === '') throw new Error('--accept-wrong needs the reason: --accept-wrong="<why the contradictions stay>"');
        const renamedFrom = args.find(a => a.startsWith('--renamed-from='))?.slice('--renamed-from='.length).trim();
        if (renamedFrom === '') throw new Error('--renamed-from needs the old id: --renamed-from=<old id>');
        const changes = args.filter(a => a.startsWith('--change=')).map(a => a.slice('--change='.length).trim());
        if (changes.includes('')) throw new Error('--change needs a text: --change="<what people who use the map notice>"');
        const corrects = args.filter(a => a.startsWith('--corrects=')).map(a => a.slice('--corrects='.length).trim());
        if (corrects.some(c => c.split(/\s+/).length < 6)) throw new Error('--corrects needs what was wrong and how you found it, in a sentence: --corrects="<what was wrong in the committed map, how you found it>"');
        const [id, ...texts] = args.filter(a => !a.startsWith('--'));
        if (unknown) throw new Error(`unknown option ${unknown}`);
        const message = (file ? readFileSync(file, 'utf-8') : texts.join('\n\n')).trim();
        if (!id || !existsSync(join(root, 'games', id, 'game.json')) || !message) throw new Error('usage: npm run commit <game> -- "<message>" ["<paragraph>" ...], or -- --file=<message.txt>');
        await timedRun(root, { command: 'commit', game: id }, () => commit(root, id, message, { acceptWrong: acceptWrong ?? null, changes, renamedFrom: renamedFrom ?? null, acceptWarnings, corrects }));
    } catch (error) { console.error(`\nError: ${error.message}`); process.exitCode = 1; }
}
