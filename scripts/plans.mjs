// Requests, messages and feedback of a game, changed one entry at a time: the only way agents change
// local/<game>/plans/requests.md, plans/messages.md and plans/feedback.md. Each call locks the file, reads it as it is now, changes its own entry and no other line, and
// commits that file at once in local/<game>/ (when that is a Git repository), so that no edit is lost to an older copy.
//
//   npm run request <game> -- new "<title>" --topic=<command> --case="..." --tested="..." [--blocks="..."] [--smallest="..."]
//   npm run request <game> -- note R4 "<text>"                    a line under the entry, such as what a narrower case showed
//   npm run request <game> -- reopen R4 "<what the retest saw>"   back to {open}, from {declined} or {released}
//   npm run request <game> -- done R4 ["<what the retest saw>"]   tick [x], from {declined} or {released}
//   npm run request <game> -- withdraw R4 "<why>"                 tick [x]: not needed after all
//   npm run request <game> -- kit R4 <status> [<words>] "<text>"  the tools agent: tag and Kit line, such as
//                                                                 kit R4 built tools/blazer-r4 a1b2c3d "Retest: ..."
//   npm run request <game> [-- list]                              the open entries
//
//   npm run message <game> -- new "<title>" "<what to do, and how to see that it is done>"
//   npm run message <game> -- note M2 "<text>"
//   npm run message <game> -- done M2 "<what you did>"
//   npm run message <game> [-- list]
//
//   npm run feedback <game> -- new <works|friction|pitfall|idea|concern> "<title>" "<what happened, what it cost, what would have helped>"
//                               [--region=<region>] [--topic=<command>]   for the tools agent: how the tools and the process work.
//                               A concern: something you think is wrong or risky and cannot settle yourself; what you saw, what you would do
//   npm run feedback <game> -- note F3 "<text>"                   adds to an entry, below its text: one entry per topic
//   npm run feedback <game> -- kit F3 <planned|request|user|noted|no-change|done> "<text>"   the tools agent's answer; all but
//                                                                 planned, request and user (passed on to User) close the entry
//   npm run feedback <game> [-- list]
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { pathToFileURL } from 'node:url';
import * as analysis from '@gaialabs/analysis';
import { addLines, appendEntry, FEEDBACK_KINDS, nextId, parseFeedback, parseMessages, parseRequests, planRegressions, setDone, setStatus, statusProblem, today, updatePlanFile } from '@gaialabs/analysis';
import { localDir } from './local.mjs';

const FILES = { request: 'plans/requests.md', message: 'plans/messages.md', feedback: 'plans/feedback.md' };
const PARSE = { request: parseRequests, message: parseMessages, feedback: parseFeedback }, LETTER = { request: 'R', message: 'M', feedback: 'F' };
/** The answers of the tools agent to feedback, and those that leave it open: from the tools, this list when they are older */
const ANSWERS = analysis.FEEDBACK_ANSWERS ?? ['planned', 'request', 'user', 'noted', 'no-change', 'done'];
const PENDING = analysis.FEEDBACK_OPEN_ANSWERS ?? ['planned', 'request', 'user'];
export const HEADINGS = {
    request: '# Requests\n\nTool gaps and misbehavior found while mapping. Change them with `npm run request`, never by hand.\n',
    message: '# Messages\n\nFor whoever works on this game next. Change them with `npm run message`, never by hand.\n',
    feedback: '# Feedback\n\nFor the tools agent: what works, what slows you down, mistakes, ideas and concerns. Write it with `npm run feedback`, never by hand.\n',
};
/** Statuses the tools agent sets, and those the asker may leave to tick or reopen */
const KIT = ['accepted', 'needs-user', 'declined', 'built', 'released'], ANSWERED = ['declined', 'released'];

function git(cwd, args) {
    for (let n = 1; ; n++) {
        const run = spawnSync('git', args, { cwd, encoding: 'utf-8' });
        if (run.status === 0) return run.stdout;
        const why = `${run.stdout ?? ''}${run.stderr ?? ''}`.trim();
        if (n < 20 && /index\.lock|Unable to create .*\.lock/.test(why)) { Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 500); continue; }
        throw new Error(`git ${args[0]} failed in ${cwd}: ${why}`);
    }
}

/** The one entry with this id, or an error that says what there is */
function entryOf(entries, short) {
    const found = entries.filter(e => e.short === short);
    if (found.length !== 1) throw new Error(found.length ? `${short} is there ${found.length} times` : `there is no ${short}; there are ${entries.map(e => e.short).filter(Boolean).join(', ') || 'none'}`);
    return found[0];
}

/**
 * The change of one call: { edit(text) -> text, summary } for `kind` (request or message), or throws with what is wrong.
 * `say` names the entry for the commit message once the edit knows its id.
 */
export function planChange(kind, action, args, options, date = today()) {
    const need = (n, usage) => { if (args.length < n) throw new Error(`usage: npm run ${kind} <game> -- ${usage}`); };
    const parse = PARSE[kind], letter = LETTER[kind];
    const one = text => entryOf(parse(text), args[0]);
    switch (action) {
        case 'new': {
            if (kind === 'feedback') {
                need(3, `new <${FEEDBACK_KINDS.join('|')}> "<title>" "<what happened, what it cost, what would have helped>" [--region=<region>] [--topic=<command>]`);
                const [what, title, ...body] = args;
                if (!FEEDBACK_KINDS.includes(what)) throw new Error(`"${what}" is no kind of feedback: ${FEEDBACK_KINDS.join(', ')}`);
                const change = {
                    summary: id => `feedback ${id} (${what}): ${title}`,
                    warnings: [],
                    edit(text) {
                        const entries = parse(text), id = nextId(entries, letter);
                        // one entry per topic: an open one on the same command gets a note instead
                        const same = options.topic ? entries.filter(e => !e.done && e.title.startsWith(`\`${options.topic}\`:`)) : [];
                        for (const e of same) change.warnings.push(`${e.short} is open on the same topic (${options.topic}): add to it with note ${e.short} "<text>" instead of a new entry, unless this is another matter`);
                        return { id, text: appendEntry(text, `${id} (${date}, ${options.region ?? 'all'}, ${what}) ${options.topic ? `\`${options.topic}\`: ` : ''}${title}`, body) };
                    },
                };
                return change;
            }
            if (kind === 'request') {
                need(1, 'new "<title>" --topic=<command> --case="..." --tested="..."');
                if (!options.topic || !options.case || !options.tested) throw new Error('a request needs --topic=<command>, --case="<game> <region>, what you ran, what happened" and --tested="<what you tried before asking>"');
                return {
                    summary: id => `request ${id}: ${args[0]}`,
                    edit(text) {
                        const id = nextId(parse(text), letter);
                        const body = [`Case: ${options.case}`, `Tested: ${options.tested}`, ...(options.blocks ? [`Blocks: ${options.blocks}`] : []), ...(options.smallest ? [`Smallest change that would do: ${options.smallest}`] : [])];
                        return { id, text: appendEntry(text, `${id} {open} \`${options.topic}\`: ${args[0]}`, body) };
                    },
                };
            }
            need(2, 'new "<title>" "<what to do, and how to see that it is done>"');
            return {
                summary: id => `message ${id}: ${args[0]}`,
                edit(text) { const id = nextId(parse(text), letter); return { id, text: appendEntry(text, `${id} (${date}): ${args[0]}`, args.slice(1)) }; },
            };
        }
        case 'note':
            need(2, `note ${letter}<n> "<text>"`);
            return { summary: () => `${args[0]} note`, edit: text => (one(text), { id: args[0], text: addLines(text, args[0], [`Note (${date}): ${args.slice(1).join(' ')}`]) }) };
        case 'done': {
            if (kind === 'feedback') throw new Error('the tools agent closes feedback with its answer: kit F<n> <answer> "<text>"');
            need(kind === 'message' ? 2 : 1, kind === 'message' ? 'done M<n> "<what you did>"' : 'done R<n> ["<what the retest saw>"]');
            return {
                summary: () => `${args[0]} done`,
                edit(text) {
                    const e = one(text);
                    if (e.done) throw new Error(`${args[0]} is ticked already`);
                    if (kind === 'request' && !ANSWERED.includes(e.status)) throw new Error(`${args[0]} is {${e.status}}: tick it after the tools answered ({released} or {declined}), or withdraw it`);
                    const ticked = setDone(text, args[0], true);
                    return { id: args[0], text: args.length > 1 ? addLines(ticked, args[0], [`Done (${date}): ${args.slice(1).join(' ')}`]) : ticked };
                },
            };
        }
        case 'reopen':
        case 'withdraw': {
            if (kind !== 'request') throw new Error(`${kind === 'feedback' ? 'feedback' : 'a message'} has no ${action}`);
            need(2, `${action} R<n> "<${action === 'reopen' ? 'what the retest saw' : 'why it is not needed'}>"`);
            return {
                summary: () => `${args[0]} ${action === 'reopen' ? 'reopened' : 'withdrawn'}`,
                edit(text) {
                    const e = one(text), line = args.slice(1).join(' ');
                    if (e.done) throw new Error(`${args[0]} is ticked already`);
                    if (action === 'withdraw') return { id: args[0], text: addLines(setDone(text, args[0], true), args[0], [`Withdrawn (${date}): ${line}`]) };
                    if (!ANSWERED.includes(e.status)) throw new Error(`${args[0]} is {${e.status}}: reopen it when a retest of {released} or {declined} fails`);
                    return { id: args[0], text: addLines(setStatus(text, args[0], 'open'), args[0], [`Retest (${date}): ${line}`]) };
                },
            };
        }
        case 'kit': {
            if (kind === 'feedback') {
                need(3, `kit F<n> <${ANSWERS.join('|')}> "<text>"`);
                const [short, answer, ...rest] = args;
                if (!ANSWERS.includes(answer)) throw new Error(`the answer to feedback is one of ${ANSWERS.join(', ')}, not "${answer}"`);
                return {
                    summary: () => `${short} ${answer}`,
                    edit(text) {
                        const e = one(text);
                        if (e.done) throw new Error(`${short} is closed already`);
                        const lined = addLines(text, short, [`Kit (${date}, ${answer}): ${rest.join(' ')}`]);
                        return { id: short, text: PENDING.includes(answer) ? lined : setDone(lined, short, true) };
                    },
                };
            }
            if (kind !== 'request') throw new Error('kit is for requests and feedback');
            need(3, 'kit R<n> <status> [<words>] "<Kit line>"');
            const [short, status, ...rest] = args, line = rest.pop(), words = rest;
            if (!KIT.includes(status)) throw new Error(`the tools agent sets ${KIT.join(', ')}, not "${status}"`);
            const problem = statusProblem(status, words);
            if (problem) throw new Error(problem);
            return {
                summary: () => `${short} ${[status, ...words].join(' ')}`,
                edit(text) {
                    const e = one(text);
                    if (e.done) throw new Error(`${short} is ticked already: the asker closed it`);
                    return { id: short, text: addLines(setStatus(text, short, status, words), short, [`Kit (${date}, ${status}): ${line}`]) };
                },
            };
        }
        default: throw new Error(`"${action}" is no action of ${kind}: ${{ request: 'new, note, done, reopen, withdraw, kit', message: 'new, note, done', feedback: 'new, note, kit' }[kind]}, list`);
    }
}

/** Makes the change in local/<game>/<file> and commits that file alone. Returns the id it changed */
export function applyChange(local, kind, change, { commit = true } = {}) {
    const path = join(local, FILES[kind]), versioned = commit && existsSync(join(local, '.git'));
    let id = null;
    updatePlanFile(path, text => {
        const result = change.edit(text || HEADINGS[kind]);
        id = result.id;
        return result.text;
    }, changed => {
        if (!changed || !versioned) return;
        git(local, ['add', '--', FILES[kind]]);
        git(local, ['commit', '--quiet', '--only', '-m', `${kind === 'request' ? 'requests' : kind === 'feedback' ? 'feedback' : 'messages'}: ${change.summary(id)}`, '--', FILES[kind]]);
    });
    return id;
}

/** What `npm run commit` refuses in the plan files of a local folder: their changes since the last commit that go backwards */
export function planProblems(local) {
    if (!existsSync(join(local, '.git'))) return [];
    return Object.entries(FILES).flatMap(([kind, file]) => {
        const path = join(local, file);
        if (!existsSync(path)) return [];
        const head = spawnSync('git', ['show', `HEAD:${file}`], { cwd: local, encoding: 'utf-8' });
        if (head.status !== 0) return [];
        return planRegressions(head.stdout, readFileSync(path, 'utf-8'), kind === 'request' ? 'requests' : kind === 'feedback' ? 'feedback' : 'messages').map(p => `${file}: ${p}`);
    });
}

function list(local, kind) {
    const path = join(local, FILES[kind]);
    const entries = existsSync(path) ? PARSE[kind](readFileSync(path, 'utf-8')).filter(e => !e.done) : [];
    if (!entries.length) console.log(`No open ${kind}s in ${path}`);
    for (const e of entries) console.log(`- [ ] ${e.text}${e.body.length ? `\n${e.body.map(b => `  ${b}`).join('\n')}` : ''}`);
}

if (import.meta.url === pathToFileURL(resolve(process.argv[1] ?? '')).href) {
    const root = resolve(import.meta.dirname, '..');
    if (existsSync(join(root, '.env.local'))) process.loadEnvFile(join(root, '.env.local'));
    try {
        const { values, positionals } = parseArgs({ args: process.argv.slice(2), allowPositionals: true, options: { region: { type: 'string' }, topic: { type: 'string' }, case: { type: 'string' }, tested: { type: 'string' }, blocks: { type: 'string' }, smallest: { type: 'string' } } });
        const [kind, id, action = 'list', ...args] = positionals;
        if (!FILES[kind]) throw new Error('usage: node scripts/plans.mjs request|message|feedback <game> [<action> ...]');
        if (!id || !existsSync(join(root, 'games', id, 'game.json'))) throw new Error(`usage: npm run ${kind} <game> -- <action> ...: there is no games/${id ?? '<game>'}`);
        const local = localDir(root, id);
        if (action === 'list') list(local, kind);
        else {
            const change = planChange(kind, action, args, values), changed = applyChange(local, kind, change);
            for (const w of change.warnings ?? []) console.log(`Note: ${w}`);
            console.log(`${kind === 'message' ? changed : `${id}-${changed}`}: ${action === 'new' ? 'written' : 'changed'} in ${join(local, FILES[kind])}${existsSync(join(local, '.git')) ? ', and committed there' : ''}`);
        }
    } catch (error) {
        console.error(`Error: ${error.message}`);
        process.exitCode = 1;
    }
}
