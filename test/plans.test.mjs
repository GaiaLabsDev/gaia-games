// Requests and messages change one entry at a time, each change a commit of its own in local/<game>.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { initLocal } from '../scripts/local.mjs';
import { applyChange, planChange, planProblems } from '../scripts/plans.mjs';

function local(run) {
    const root = mkdtempSync(join(tmpdir(), 'gaia-plans-')), env = { GAIA_LOCAL: join(root, 'local') };
    try {
        initLocal(root, 'one', env);
        const dir = join(root, 'local', 'one'), git = (...args) => execFileSync('git', args, { cwd: dir, stdio: 'pipe', encoding: 'utf-8' });
        git('config', 'user.name', 'Test'); git('config', 'user.email', 'test@example.invalid');
        const change = (kind, action, args, options = {}) => applyChange(dir, kind, planChange(kind, action, args, options, '2026-12-27'));
        return run({ dir, git, change, read: kind => readFileSync(join(dir, `plans/${kind === 'feedback' ? kind : `${kind}s`}.md`), 'utf-8') });
    } finally { rmSync(root, { recursive: true, force: true }); }
}

test('a request goes from new to done, each step a commit of that file alone', () => local(({ dir, git, change, read }) => {
    writeFileSync(join(dir, 'other.txt'), 'not mine');
    assert.equal(change('request', 'new', ['a cut keeps its name'], { topic: 'blocks', case: 'one us, a dry run', tested: 'raw bytes.' }), 'R1');
    assert.equal(change('request', 'kit', ['R1', 'built', 'tools/one-r1', 'a1b2c3d', 'Retest: the dry run.']), 'R1');
    change('request', 'kit', ['R1', 'released', 'f00ba12', 'in dev.']);
    change('request', 'done', ['R1', 'the dry run keeps the name.']);
    assert.equal(read('request').split('\n').slice(-7).join('\n'), [
        '- [x] R1 {released f00ba12} `blocks`: a cut keeps its name',
        '  Case: one us, a dry run',
        '  Tested: raw bytes.',
        '  Kit (2026-12-27, built): Retest: the dry run.',
        '  Kit (2026-12-27, released): in dev.',
        '  Done (2026-12-27): the dry run keeps the name.',
        '',
    ].join('\n'));
    assert.deepEqual(git('log', '--format=%s').trim().split('\n'), ['requests: R1 done', 'requests: R1 released f00ba12', 'requests: R1 built tools/one-r1 a1b2c3d', 'requests: request R1: a cut keeps its name']);
    assert.match(git('status', '--porcelain'), /\?\? other\.txt/);
}));

test('the asker and the tools agent each do only their part', () => local(({ change }) => {
    change('request', 'new', ['x'], { topic: 'json', case: 'c', tested: 't' });
    assert.throws(() => change('request', 'new', ['y'], { topic: 'json' }), /--case/);
    assert.throws(() => change('request', 'done', ['R1']), /tick it after the tools answered/);
    assert.throws(() => change('request', 'reopen', ['R1', 'still fails']), /reopen it when a retest/);
    assert.throws(() => change('request', 'kit', ['R1', 'built', 'a1b2c3d', 'text']), /<branch> <commit>/);
    assert.throws(() => change('request', 'kit', ['R1', 'open', 'text']), /sets accepted/);
    assert.throws(() => change('request', 'kit', ['R9', 'accepted', 'text']), /no R9; there are R1/);
    change('request', 'kit', ['R1', 'declined', 'use --keep.']);
    change('request', 'reopen', ['R1', '--keep does not keep the note.']);
    change('request', 'withdraw', ['R1', 'a types op did it.']);
    assert.throws(() => change('request', 'kit', ['R1', 'accepted', 'late']), /ticked already/);
}));

test('a message is written, noted and done', () => local(({ change, read }) => {
    assert.equal(change('message', 'new', ['dead entries', 'Remove them.', 'Then: audit is clean.']), 'M1');
    change('message', 'note', ['M1', 'two are not dead.']);
    assert.throws(() => change('message', 'done', ['M1']), /usage/);
    change('message', 'done', ['M1', 'removed 12.']);
    assert.match(read('message'), /- \[x\] M1 \(2026-12-27\): dead entries\n {2}Remove them\.\n {2}Then: audit is clean\.\n {2}Note \(2026-12-27\): two are not dead\.\n {2}Done \(2026-12-27\): removed 12\.\n$/);
}));

test('a copy of the file written back from before is found, a change made with the command is not', () => local(({ dir, change }) => {
    change('request', 'new', ['x'], { topic: 'json', case: 'c', tested: 't' });
    const old = readFileSync(join(dir, 'plans/requests.md'), 'utf-8');
    change('request', 'kit', ['R1', 'accepted', 'analysis only.']);
    assert.deepEqual(planProblems(dir), []);
    writeFileSync(join(dir, 'plans/requests.md'), old.replace('- [ ] R1 {open} `json`: x', '- [ ] R1 {open} `json`: x, narrowed'));
    assert.deepEqual(planProblems(dir), ['plans/requests.md: R1 went from {accepted} back to {open}', 'plans/requests.md: R1 lost 1 line(s): "Kit (2026-12-27, accepted): analysis only."']);
}));

test('a local folder without history gets the change, and nothing to check', () => {
    const dir = mkdtempSync(join(tmpdir(), 'gaia-plans-plain-'));
    try {
        mkdirSync(join(dir, 'plans'));
        applyChange(dir, 'message', planChange('message', 'new', ['a', 'b'], {}, '2026-12-27'));
        assert.match(readFileSync(join(dir, 'plans/messages.md'), 'utf-8'), /^# Messages\n\n.*\n\n- \[ \] M1 \(2026-12-27\): a\n {2}b\n$/);
        assert.deepEqual(planProblems(dir), []);
    } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('feedback is written by the mapping agent and answered by the tools agent', () => local(({ git, change, read }) => {
    assert.equal(change('feedback', 'new', ['pitfall', 'the dry run hid the lost label', 'I read 40 changed labels and missed the one lost.', 'Cost: a take-back.'], { region: 'jp', topic: 'blocks --dry-run' }), 'F1');
    assert.equal(change('feedback', 'new', ['works', 'npm run metrics lists', 'Saved an hour.']), 'F2');
    assert.throws(() => change('feedback', 'new', ['bug', 'x', 'y']), /no kind of feedback/);
    assert.throws(() => change('feedback', 'done', ['F1']), /closes feedback with its answer/);
    change('feedback', 'kit', ['F1', 'planned', 'lost labels first, in phase 4.']);
    change('feedback', 'kit', ['F2', 'noted', 'quoted in guide 04.']);
    assert.throws(() => change('feedback', 'kit', ['F2', 'done', 'again']), /closed already/);
    assert.match(read('feedback'), /- \[ \] F1 \(2026-12-27, jp, pitfall\) `blocks --dry-run`: the dry run hid the lost label\n {2}I read 40 changed labels and missed the one lost\.\n {2}Cost: a take-back\.\n {2}Kit \(2026-12-27, planned\): lost labels first, in phase 4\.\n- \[x\] F2 \(2026-12-27, all, works\) npm run metrics lists\n {2}Saved an hour\.\n {2}Kit \(2026-12-27, noted\): quoted in guide 04\.\n$/);
    assert.equal(git('log', '-1', '--format=%s').trim(), 'feedback: F2 noted');
}));

test('a concern is feedback; the tools agent may pass it on to User, and a note adds to it below its text', () => local(({ change, read }) => {
    assert.equal(change('feedback', 'new', ['concern', 'types.json may hold dead entries', 'I saw 40 entries the same as the default.', 'I would drop them after a gate.'], { region: 'us', topic: 'types' }), 'F1');
    change('feedback', 'note', ['F1', 'Also in jp.']);
    change('feedback', 'kit', ['F1', 'user', 'a choice for User: drop entries that change nothing?']);
    assert.throws(() => change('feedback', 'kit', ['F1', 'later', 'x']), /one of planned, request, user/);
    assert.match(read('feedback'), /- \[ \] F1 \(2026-12-27, us, concern\) `types`: types\.json may hold dead entries\n {2}I saw 40 entries the same as the default\.\n {2}I would drop them after a gate\.\n {2}Note \(2026-12-27\): Also in jp\.\n {2}Kit \(2026-12-27, user\): a choice for User: drop entries that change nothing\?\n$/);
    change('feedback', 'kit', ['F1', 'done', 'audit lists them now.']);
    assert.match(read('feedback'), /- \[x\] F1 /);
}));

test('a second open entry on the same topic is written, with a hint to add a note instead', () => local(({ dir }) => {
    applyChange(dir, 'feedback', planChange('feedback', 'new', ['friction', 'slow', 'a'], { topic: 'blocks' }, '2026-12-27'));
    const second = planChange('feedback', 'new', ['idea', 'faster', 'b'], { topic: 'blocks' }, '2026-12-27');
    assert.equal(applyChange(dir, 'feedback', second), 'F2');
    assert.deepEqual(second.warnings, ['F1 is open on the same topic (blocks): add to it with note F1 "<text>" instead of a new entry, unless this is another matter']);
    const other = planChange('feedback', 'new', ['idea', 'x', 'c'], { topic: 'names' }, '2026-12-27');
    applyChange(dir, 'feedback', other);
    assert.deepEqual(other.warnings, []);
    assert.throws(() => planChange('feedback', 'reopen', ['F1', 'x']), /feedback has no reopen/);
}));
