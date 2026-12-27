// Timings of a run (scripts/timings.mjs): one file per run in local/<game>/timings/, with the spans of child processes
// below the span that started them, a format that schema/v1/timings.schema.json describes, and never in a commit.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { schemaChecker } from '../scripts/check.mjs';
import { initLocal } from '../scripts/local.mjs';
import { cpuOf, graft, repeated, startups, summarize, timingsDir } from '../scripts/timings.mjs';

const root = resolve(import.meta.dirname, '..');
const timings = pathToFileURL(join(root, 'scripts/timings.mjs')).href;

/** A run of `npm run gate`, made up: a parent that spawns two children, each of which "extracts" */
function run(temp, env = {}) {
    const child = join(temp, 'child.mjs'), parent = join(temp, 'parent.mjs');
    writeFileSync(child, `import { span } from '${timings}';\nspan('extract', () => span('analyze', () => { let x = 0; for (let i = 0; i < 1e6; i++) x += i; return x; }));\n`);
    writeFileSync(parent, `import { spawnSync } from 'node:child_process';
import { childEnv, span, timedRun } from '${timings}';
await timedRun(${JSON.stringify(root)}, { command: 'gate', game: 'demo', region: 'us' }, () => {
    for (const label of ['byte-exact test', 'compare']) span(label, () => spawnSync(process.execPath, [${JSON.stringify(child)}], { env: childEnv() }), { region: 'us' });
    console.log('the output of the gate');
});\n`);
    const out = spawnSync(process.execPath, [parent], { encoding: 'utf-8', env: { ...process.env, GAIA_LOCAL: join(temp, 'local'), GAIA_TIMINGS: '', GAIA_TIMINGS_FILE: '', GAIA_TIMINGS_PARENT: '', ...env } });
    assert.equal(out.status, 0, out.stderr);
    return out.stdout;
}

const names = s => [s.name, ...s.children.map(names)];

test('a run writes one file, with each child below the span that started it and its start-up first', () => {
    const temp = mkdtempSync(join(tmpdir(), 'gaia-timings-'));
    try {
        assert.equal(run(temp), 'the output of the gate\n');
        const dir = join(temp, 'local/demo/timings'), files = readdirSync(dir).filter(f => f.endsWith('.json'));
        assert.equal(files.length, 1);
        assert.match(files[0], /^\d{4}-\d\d-\d\dT\d\d-\d\d-\d\d-gate-us\.json$/);
        assert.deepEqual(readdirSync(dir).filter(f => f.endsWith('.parts')), []);
        const data = JSON.parse(readFileSync(join(dir, files[0]), 'utf-8'));
        assert.deepEqual(schemaChecker(root)(`local/demo/timings/${files[0]}`, data), []);
        assert.deepEqual([data.command, data.game, data.region, data.ok, data.format], ['gate', 'demo', 'us', true, 1]);
        assert.ok(data.machine.cores > 0 && data.node === process.versions.node);
        const [gate] = data.tree.children;
        assert.deepEqual(names(gate).slice(1).map(([label, [proc, ...inner]]) => [label, proc.replace(/^node (\S+).*/, '$1'), inner.map(n => n[0])]),
            [['byte-exact test', 'child.mjs', ['start-up', 'extract']], ['compare', 'child.mjs', ['start-up', 'extract']]]);
        const proc = gate.children[0].children[0];
        assert.equal(typeof proc.pid, 'number');
        assert.ok(proc.children[0].wall > 0, 'start-up takes time');
        assert.ok(cpuOf(gate.children[0]) >= proc.cpu, 'the CPU of a step counts that of its child');
        assert.equal(startups(data.tree).processes, 2);
        const again = repeated(data.tree);
        assert.deepEqual(again.map(r => [r.name, r.region, r.times]), [['extract', 'us', 2]], 'analyze inside the second extract is part of it');
        const text = summarize([data]).join('\n');
        assert.match(text, /^gate demo us: 1 run\(s\)/);
        assert.match(text, /Work done more than once in one run .*\n {2}extract \[us\] x2/);
    } finally { rmSync(temp, { recursive: true, force: true }); }
});

test('GAIA_TIMINGS=0 records nothing', () => {
    const temp = mkdtempSync(join(tmpdir(), 'gaia-timings-'));
    try {
        assert.equal(run(temp, { GAIA_TIMINGS: '0' }), 'the output of the gate\n');
        assert.throws(() => readdirSync(join(temp, 'local/demo/timings')));
    } finally { rmSync(temp, { recursive: true, force: true }); }
});

test('Git never sees the timings in local/<game>, so npm run commit leaves them out', () => {
    const temp = mkdtempSync(join(tmpdir(), 'gaia-timings-'));
    try {
        const env = { GAIA_LOCAL: join(temp, 'local') };
        initLocal(root, 'demo', env);
        const dir = join(temp, 'local/demo');
        // a local folder made before the timings: its .gitignore does not name them
        writeFileSync(join(dir, '.gitignore'), '/extracted/\n');
        const old = process.env.GAIA_LOCAL;
        process.env.GAIA_LOCAL = env.GAIA_LOCAL;
        try { writeFileSync(join(timingsDir(root, 'demo'), 'run.json'), '{}'); } finally { if (old === undefined) delete process.env.GAIA_LOCAL; else process.env.GAIA_LOCAL = old; }
        assert.equal(execFileSync('git', ['status', '--porcelain', '--untracked-files=all'], { cwd: dir, encoding: 'utf-8' }), '?? .gitignore\n');
    } finally { rmSync(temp, { recursive: true, force: true }); }
});

test('a child whose parent span is unknown goes below the root', () => {
    const span = (name, id, start, children = []) => ({ name, id, start, wall: 10, cpu: 5, rss: 1, children });
    const root = span('node gate.mjs', '1-a.0', 0, [span('gate', '1-a.1', 1)]);
    graft(root, [{ parent: '9-z.4', pid: 2, tree: span('node game.mjs', '2-b.0', 3, [span('test', '2-b.1', 5)]) }]);
    assert.deepEqual(names(root), ['node gate.mjs', ['gate'], ['node game.mjs', ['start-up'], ['test']]]);
});

test('npm start names a gate that took much longer than the ones before it', async () => {
    const { slowerGateLine } = await import('../scripts/timings.mjs');
    const gate = (s, region = 'us') => ({ command: 'gate', region, ok: true, tree: { wall: s * 1000 } });
    assert.equal(slowerGateLine([gate(20), gate(22), gate(21)], 'iog', 'us'), null);
    assert.match(slowerGateLine([gate(20), gate(22), gate(21), gate(40)], 'iog', 'us'), /last gate took 40 s, the ones before it 21 s/);
    assert.equal(slowerGateLine([gate(2), gate(2), gate(2), gate(4)], 'iog', 'us'), null, '2 s more is noise');
    assert.equal(slowerGateLine([gate(20), gate(22), gate(21), gate(40, 'jp')], 'iog', 'us'), null, 'another region');
});
