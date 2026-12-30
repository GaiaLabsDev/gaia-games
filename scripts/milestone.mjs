// Records the evidence of a milestone that no report measures (core guide 04, "Order of work"), into the metrics report
// of the region: M1 Boots, M2 Researched, P2 Differences and M9 Finished. gaia-analysis computes every other rung.
//
//   npm run milestone <game> [<region>]                                       each region's milestone and its evidence
//   npm run milestone <game> <region> <boots|researched|differences|finished> -- --evidence="<what was seen, a screenshot, log or page path>"
//   npm run milestone <game> <region> <kind> -- --remove                      takes a recording back
//
// It writes metrics/<game>/<region>.json and an entry of its history, nothing else. `npm run commit <game>` commits it
// with the next step (or alone: the gate measures again, and the new report keeps the evidence), and every later report
// keeps it. A report from before the milestones gets its milestone computed first, from its numbers.
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import * as analysis from '@gaialabs/analysis';
import { lastSanity, readReport, reportPath, writeReport } from './metrics.mjs';
import { localDir } from './local.mjs';
import { openMessages } from './messages.mjs';

const readJson = path => existsSync(path) ? JSON.parse(readFileSync(path, 'utf-8')) : null;
export const KINDS = ['boots', 'researched', 'differences', 'finished'];

/** A message of the auditor that passes on a finding of severity 1 or 2: its title starts with [wrong] or [misleading] */
const SERIOUS = /^\[(wrong|misleading)\]/i;

/**
 * The open messages of the auditor marked wrong or misleading that concern a region (User decision D12, 2026-12-30: M9
 * Finished waits for the audit while such a finding is open). A message concerns the region whose audit folder it names
 * (plans/audit/<date>-<region>), and every region when it names none. [{ id, title }]
 */
export function openAuditFindings(local, region) {
    const out = [];
    let n = 0;
    for (const m of openMessages(local)) {
        const title = m.title.replace(/^M(\d+) \([^)]*\):\s*/, (_, id) => { n = Number(id); return ''; });
        if (!SERIOUS.test(title)) continue;
        const regions = [...(m.title + '\n' + m.body).matchAll(/audit\/\d{4}-\d{2}-\d{2}-([a-z0-9]+)/g)].map(x => x[1]);
        if (regions.length === 0 || regions.includes(region)) out.push({ id: `M${n}`, title });
    }
    return out;
}

/**
 * The milestone of a region: the one of its report, or, for a report from before the milestones, one computed from it
 * with the counts of audit --sanity of the last commit (`estimated: true`). Null without a report, or with tools that
 * have no milestones
 */
export function milestoneFor(root, id, region, manifest = readJson(join(root, 'games', id, 'game.json')), sanity = lastSanity(root, id, region)) {
    const report = readReport(root, id, region);
    if (!report) return null;
    if (report.milestone) return report.milestone;
    if (!analysis.milestoneOf) return null;
    const thresholds = analysis.thresholdsOf(readJson(join(root, 'metrics/settings.json')));
    const from = manifest.regions[region]?.extends;
    const base = from ? { region: from, reached: milestoneFor(root, id, from, manifest)?.reached ?? null } : null;
    const m = analysis.milestoneOf(analysis.factsOf(report, { sanity: sanity ? analysis.sanityFacts(sanity) : null, base }), { ladder: from ? 'port' : 'base', thresholds, previous: null, date: report.date });
    return { ...m, since: null, estimated: true };
}

/** Records (or with `evidence` null removes) one kind of evidence in the report of a region, and writes it. Returns the report */
export function recordMilestone(root, id, region, kind, evidence, date = new Date().toISOString().slice(0, 10), local = localDir(root, id)) {
    if (!KINDS.includes(kind)) throw new Error(`${kind} is no milestone to record: ${KINDS.join(', ')}`);
    const manifest = readJson(join(root, 'games', id, 'game.json'));
    if (!manifest?.regions?.[region]) throw new Error(`${region} is not a region of ${id}`);
    const port = !!manifest.regions[region].extends;
    if (port && (kind === 'boots' || kind === 'researched')) throw new Error(`${id} ${region} extends ${manifest.regions[region].extends}: its ladder is M0, P1, P2, M7 to M9. Record ${kind} in ${manifest.regions[region].extends}`);
    if (!port && kind === 'differences') throw new Error(`differences is P2 of a region that extends another; ${region} extends none`);
    const report = readReport(root, id, region);
    if (!report) throw new Error(`there is no ${reportPath(id, region)} yet: npm run commit ${id} writes it`);
    if (evidence !== null && !evidence.trim()) throw new Error('say what was seen: --evidence="<what you saw, the screenshot or log path>"');
    const findings = kind === 'finished' && evidence !== null ? openAuditFindings(local, region) : [];
    if (findings.length) throw new Error(`M9 Finished of ${id} ${region} waits for the audit: ${findings.length} message(s) of the auditor marked wrong or misleading are open (${findings.map(f => `${f.id} ${f.title}`).join('; ')}). Settle each and close it with npm run message ${id} -- done M<n> \"<what you did>\", then record finished again (User decision D12)`);
    const m = milestoneFor(root, id, region, manifest);
    if (!m) throw new Error('these tools have no milestones: run npm install, or link a gaia-kit with them');
    const { estimated: _e, ...milestone } = m;
    const now = analysis.withEvidence(milestone, kind, evidence === null ? null : { date, evidence: evidence.trim() }, date);
    // writeReport keeps evidence that the report before holds: a removal goes past it
    const next = { ...report, milestone: now };
    if (evidence === null) writeReport(root, { ...next, milestone: { ...now } }, { drop: kind });
    else writeReport(root, next);
    return next;
}

/** The lines of `npm run milestone <game> [<region>]` */
export function milestoneLines(root, id, only, local = localDir(root, id)) {
    const manifest = readJson(join(root, 'games', id, 'game.json')), out = [];
    for (const region of Object.keys(manifest.regions).filter(r => !only || r === only)) {
        const m = milestoneFor(root, id, region, manifest);
        if (!m) { out.push(`${region}: not measured yet`); continue; }
        out.push(`${region}: ${analysis.milestoneTitle(m.reached)}${m.since ? ` since ${m.since}` : ''}${m.next ? `, next ${analysis.milestoneTitle(m.next)}` : ', the ladder is done'}${m.estimated ? ' (estimated from a report older than the milestones)' : ''}`);
        for (const r of m.rungs) out.push(`  ${r.ok === false ? '  ' : r.ok === null ? '? ' : 'ok'} ${analysis.milestoneTitle(r.id).padEnd(18)} ${r.now.replaceAll('<game>', id).replaceAll('<region>', region)}${r.implied ? ` (${r.implied})` : ''}`);
        const findings = openAuditFindings(local, region);
        if (findings.length) out.push(`  !  M9 Finished waits for the audit: ${findings.map(f => `${f.id} ${f.title}`).join('; ')}`);
    }
    return out;
}

if (import.meta.url === pathToFileURL(resolve(process.argv[1] ?? '')).href) {
    const root = resolve(import.meta.dirname, '..'), args = process.argv.slice(2);
    if (existsSync(join(root, '.env.local'))) process.loadEnvFile(join(root, '.env.local'));
    try {
        const [id, region, kind] = args.filter(a => !a.startsWith('--')), unknown = args.find(a => a.startsWith('--') && a !== '--remove' && !a.startsWith('--evidence='));
        const evidence = args.find(a => a.startsWith('--evidence='))?.slice('--evidence='.length);
        if (unknown) throw new Error(`unknown option ${unknown}`);
        if (!id || !existsSync(join(root, 'games', id, 'game.json'))) throw new Error('usage: npm run milestone <game> [<region> <boots|researched|differences|finished> -- --evidence="<what was seen, a path>" | --remove]');
        if (!kind) { console.log(milestoneLines(root, id, region).join('\n')); }
        else {
            if (args.includes('--remove') === (evidence !== undefined)) throw new Error('give --evidence="<what was seen, a path>", or --remove');
            const report = recordMilestone(root, id, region, kind, args.includes('--remove') ? null : evidence);
            console.log(`${args.includes('--remove') ? 'Removed' : 'Recorded'} ${kind} of ${id} ${region} in ${reportPath(id, region)}. Milestone: ${analysis.milestoneTitle(report.milestone.reached)}${report.milestone.next ? `, next ${analysis.milestoneTitle(report.milestone.next)}` : ''}`);
            console.log(`Commit it with the next step: npm run commit ${id} -- "${id} ${region}: <what changed>" (or alone: "${id} ${region}: ${kind} recorded")`);
        }
    } catch (error) { console.error(`Error: ${error.message}`); process.exitCode = 1; }
}
