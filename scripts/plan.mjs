// The plan of a game: one path for every game, local/<game>/plans/mapping-plan.md, from one template with a section per
// milestone (core guide 04, "The plan"). `npm run new` writes it; `npm run new <game> -- --plan` moves an older plan
// into it, keeping its text; `npm start` checks it and compares its milestone lines with the numbers.
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import * as analysis from '@gaialabs/analysis';

export const PLAN = 'plans/mapping-plan.md';
/** The first line of a plan in the template. A later template gets another number */
export const PLAN_MARK = '<!-- mapping-plan: milestones 1 -->';
/** Plan files beside the plan that are no plan: their own commands write them */
const SHARED = new Set(['requests.md', 'messages.md', 'feedback.md', 'revisit.md']);

const BASE = ['M0', 'M1', 'M2', 'M3', 'M4', 'M5', 'M6', 'M7', 'M8', 'M9'], PORT = ['P1', 'P2'];
/** The rungs as the tools name them; a fallback for tools without milestones */
const info = id => analysis.MILESTONES?.[id] ?? { name: id, check: '' };
const check = (id, thresholds) => analysis.milestoneCheck ? analysis.milestoneCheck(id, thresholds) : info(id).check;
const RECORD = { M1: 'boots', M2: 'researched', P2: 'differences', M9: 'finished' };

/** One section of the template */
function section(level, id, { game, region, thresholds, items = [] }) {
    const kind = RECORD[id];
    return [
        `${'#'.repeat(level)} ${id} ${info(id).name}`,
        '',
        `Exit check: ${check(id, thresholds).replaceAll('<game>', game)}.`,
        `Evidence:${kind ? ` (record it: npm run milestone ${game} ${region} ${kind} -- --evidence="<what you saw, a path>")` : ''}`,
        '',
        ...(items.length ? ['Items:', ...items.map(i => `- [ ] ${i}`), ''] : []),
        'Open questions:',
        '',
    ].join('\n');
}

/**
 * The plan of a game in the template. `regions`: { us: {}, jp: { extends: 'us' } } as game.json has them. The base
 * regions get a section per milestone, each region that extends another a Port section with P1, P2 and M7 to M9
 */
export function planTemplate({ id, title, regions, thresholds }) {
    const names = Object.keys(regions), base = names.filter(r => !regions[r].extends), ports = names.filter(r => regions[r].extends);
    const first = base[0] ?? names[0];
    const lines = [
        PLAN_MARK,
        `# ${title}: mapping plan`,
        '',
        `The one plan of this game (core guide 04, "The plan"). \`npm start ${id}\` measures where each region stands; keep here what the numbers cannot: the evidence, the items under the milestone they serve, and the open questions. A finished milestone gets its date and commit: \`M4 (2026-12-28) ... 15619bb\`. Feedback, requests and messages have their own files and commands.`,
        '',
        ...names.map(r => `Milestone ${r}: M0 Set up`),
        '',
        `## Base region: ${base.join(', ') || first}`,
        '',
        ...BASE.map(id2 => section(3, id2, { game: id, region: first, thresholds, items: id2 === 'M0' ? [`Replace the ROM title with the proper title in game.json, package.json, README.md and NOTICE.md`, `npm run commit ${id} -- "${id} ${first}: set up"`] : id2 === 'M3' ? ['No code typed by reading before this log: census types what ran, and the boot code comes with it'] : [] })),
    ];
    for (const r of ports) lines.push(...portSection(id, r, regions[r].extends, thresholds));
    return `${lines.join('\n').trimEnd()}\n`;
}

/** The Port section of a region that extends another */
export function portSection(id, region, from, thresholds) {
    return ['', `## Port: ${region} (extends ${from})`, '', `Starts when ${from} reaches M6 (\`npm start ${id}\` says "ready to port").`, '',
        ...[...PORT, 'M7', 'M8', 'M9'].map(id2 => section(3, id2, { game: id, region, thresholds }))];
}

export const inTemplate = text => text.split(/\r?\n/, 1)[0].trim() === PLAN_MARK;

/** The milestone lines of a plan: { us: 'M3' } from "Milestone us: M3 Traced" */
export function planMilestones(text) {
    const found = {};
    for (const m of text.matchAll(/^Milestone ([a-z0-9-]+): (M\d|P\d)\b/gm)) found[m[1]] = m[2];
    return found;
}

/** Older plan files of a game: top-level *plan*.md files that are no plan in the template, and those of plans/mapping/ */
export function oldPlans(local) {
    const dir = join(local, 'plans'), found = [];
    if (!existsSync(dir)) return found;
    for (const f of readdirSync(dir, { withFileTypes: true })) {
        if (f.isFile() && /plan.*\.md$/i.test(f.name) && !SHARED.has(f.name) && !(f.name === 'mapping-plan.md' && inTemplate(readFileSync(join(dir, f.name), 'utf-8')))) found.push(join(dir, f.name));
        if (f.isDirectory() && f.name === 'mapping') for (const g of readdirSync(join(dir, 'mapping'))) if (/plan.*\.md$/i.test(g)) found.push(join(dir, 'mapping', g));
    }
    return found.sort();
}

/** The state of the plan: { path, exists, template, old: [paths] } */
export function planState(local) {
    const path = join(local, PLAN), exists = existsSync(path);
    return { path, exists, template: exists && inTemplate(readFileSync(path, 'utf-8')), old: oldPlans(local) };
}

/**
 * Writes the plan in the template and puts the text of the older plans below it, under "## Earlier plan", word for
 * word; moves those files to plans/archive/. Returns the files it moved, [] when the plan is in the template already
 */
export function migratePlan(local, { id, title, regions, thresholds, date = new Date().toISOString().slice(0, 10) }) {
    const { path, template, old } = planState(local);
    if (template && !old.length) return [];
    const kept = template ? readFileSync(path, 'utf-8').trimEnd() : planTemplate({ id, title, regions, thresholds }).trimEnd();
    const parts = old.map(file => `### From ${relative(local, file).replaceAll('\\', '/')}\n\n${readFileSync(file, 'utf-8').trimEnd()}\n`);
    const text = `${kept}\n\n## Earlier plan\n\nMoved here on ${date} by \`npm run new ${id} -- --plan\`, word for word; the files are in plans/archive/. Sort the open items under the milestones above, then shorten this part.\n\n${parts.join('\n')}`;
    const archive = join(local, 'plans', 'archive');
    mkdirSync(archive, { recursive: true });
    const moved = [];
    for (const file of old) {
        const name = relative(join(local, 'plans'), file).replaceAll('\\', '/').replaceAll('/', '-'), stem = name.replace(/\.md$/, '');
        let target = join(archive, name);
        for (let n = 2; existsSync(target); n++) target = join(archive, `${stem}-${date}${n > 2 ? `-${n}` : ''}.md`);
        renameSync(file, target);
        moved.push([file, target]);
    }
    writeFileSync(path, text);
    return moved;
}

/** Writes the plan of a new game, and empty requests, messages and feedback, and the Mesen folders. Returns what it wrote */
export function writeNewPlans(local, { id, title, regions, thresholds, headings }) {
    const wrote = [];
    mkdirSync(join(local, 'plans'), { recursive: true });
    const plan = join(local, PLAN);
    if (!existsSync(plan)) { writeFileSync(plan, planTemplate({ id, title, regions, thresholds })); wrote.push(PLAN); }
    for (const [file, text] of Object.entries(headings)) if (!existsSync(join(local, file))) { writeFileSync(join(local, file), text); wrote.push(file); }
    for (const dir of ['mesen/lib', 'mesen/raw']) if (!existsSync(join(local, dir))) { mkdirSync(join(local, dir), { recursive: true }); wrote.push(`${dir}/`); }
    return wrote;
}
