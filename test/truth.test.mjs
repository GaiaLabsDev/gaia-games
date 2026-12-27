// The accepted extract and what is different from it, without a ROM.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { artifactSections, compareArtifacts } from '../scripts/artifacts.mjs';
import { BASE, baseOf, commitTruth, differences, filesAtCommit, hasTruth, inputHash, keepBase, lastState, putResult, writeDiff } from '../scripts/truth.mjs';

const code = Array.from({ length: 30 }, (_, i) => `    LDA #${i} ; {${i}}`).join('\n') + '\n';

function workspace(t) {
    const root = mkdtempSync(join(tmpdir(), 'gaia-truth-test-'));
    t.after(() => rmSync(root, { recursive: true, force: true }));
    const write = (path, data) => { mkdirSync(dirname(join(root, path)), { recursive: true }); writeFileSync(join(root, path), data); };
    return { root, write, dir: join(root, 'truth/us'), extracted: join(root, 'extracted') };
}
const lookup = labels => ({ 'master-lookup.json': JSON.stringify(labels), 'build.json': '{}' });

test('compare shows changed, renamed, new, removed and binary files; accept makes them the truth', t => {
    const { root, write, dir, extracted } = workspace(t);
    write('extracted/.extract-state.json', '{"time":1}');
    write('extracted/a.bin.packed', 'packed');
    write('extracted/a.bin', Buffer.from([0, 1, 2]));
    for (const name of ['boot/main', 'boot/old', 'gone']) write(`extracted/${name}.asm`, name + ' {\n' + code.replaceAll('LDA', name === 'gone' ? 'STY' : 'LDA') + '}\n');
    putResult(dir, extracted, lookup({ MAIN: '008000', OLD: '008100', SAME: '008200' }), { input: 'x' });
    assert.equal(hasTruth(dir), false);
    assert.equal(commitTruth(dir, 'first'), true);
    assert.equal(hasTruth(dir), true);
    assert.deepEqual([differences(dir).files, differences(dir).sections], [[], []]);
    assert.equal(commitTruth(dir, 'again'), false);
    assert.equal(existsSync(join(dir, 'extracted/a.bin.packed')) || existsSync(join(dir, 'extracted/.extract-state.json')), false);

    write('extracted/.extract-state.json', '{"time":2}');
    write('extracted/a.bin', Buffer.from([0, 1, 3]));
    write('extracted/boot/main.asm', 'boot/main {\n' + code.replace('LDA #3 ', 'LDX #3 ') + '}\n');
    write('extracted/menu/new name.asm', readFileSync(join(extracted, 'boot/old.asm')));
    write('extracted/added.asm', 'added {\n  RTS\n}\n');
    rmSync(join(extracted, 'boot/old.asm'));
    rmSync(join(extracted, 'gone.asm'));
    putResult(dir, extracted, lookup({ MAIN: '008002', NEW: '008100', SAME: '008200' }), { input: 'y', passed: true });
    const { files, sections } = differences(dir);
    const of = path => files.find(f => f.to === `extracted/${path}`);
    assert.deepEqual(of('boot/main.asm'), { from: 'extracted/boot/main.asm', to: 'extracted/boot/main.asm', added: 1, removed: 1, status: 'M' });
    assert.deepEqual([of('menu/new name.asm').from, of('menu/new name.asm').status], ['extracted/boot/old.asm', 'R']);
    assert.deepEqual([of('added.asm').status, of('gone.asm').status, of('a.bin').added], ['A', 'D', null]);
    assert.deepEqual(sections, [['Labels renamed: 1', ['OLD -> NEW  $008100']], ['Labels moved: 1', ['MAIN  $008000 -> $008002 (+$2)']]]);
    writeDiff(dir, join(root, 'us.diff'));
    assert.match(readFileSync(join(root, 'us.diff'), 'utf-8'), /-    LDA #3 ; \{3\}\n\+    LDX #3 ; \{3\}[\s\S]*master-lookup\.json[\s\S]*008002/);
    assert.equal(lastState(dir).input, 'y');

    assert.equal(commitTruth(dir, 'second'), true);
    assert.deepEqual(differences(dir).files, []);
    assert.equal(execFileSync('git', ['log', '--format=%s'], { cwd: dir, encoding: 'utf-8' }), 'second\nfirst\n');
});

test('the base of a step: compare shows what changed since the last commit, and the truth stays as it is (brainlord-F5)', t => {
    const { root, write, dir, extracted } = workspace(t);
    const asm = (name, from, to) => write(`extracted/${name}.asm`, name + ' {\n' + code.replace(from, to) + '}\n');
    asm('main', '', ''); asm('menu', '', '');
    write('extracted/x.packed', 'packed');
    assert.equal(keepBase(dir, extracted, lookup({ MAIN: '008000' }), 'no truth yet'), null, 'without a truth there is nothing to keep it in');
    putResult(dir, extracted, lookup({ MAIN: '008000', MENU: '009000' }), { input: 'accepted' });
    commitTruth(dir, 'accepted');
    const head = () => execFileSync('git', ['rev-parse', 'HEAD'], { cwd: dir, encoding: 'utf-8' }).trim(), accepted = head();
    assert.equal(baseOf(dir), null);

    // the first step is committed: npm run commit keeps its build as the base
    asm('main', 'LDA #3 ', 'LDX #3 ');
    const first = lookup({ MAIN: '008000', MENU: '009002' });
    const kept = keepBase(dir, extracted, first, 'demo us at 1234567');
    assert.deepEqual(baseOf(dir), { commit: kept, message: 'demo us at 1234567' });
    assert.equal(head(), accepted, 'the truth did not move');
    assert.equal(execFileSync('git', ['status', '--porcelain'], { cwd: dir, encoding: 'utf-8' }), '', 'nor did its working copy or index');
    assert.equal(lastState(dir).input, 'accepted', 'nor the state that accept reads');
    assert.deepEqual(execFileSync('git', ['ls-tree', '-r', '--name-only', BASE], { cwd: dir, encoding: 'utf-8' }).trim().split('\n'),
        ['artifacts/build.json', 'artifacts/master-lookup.json', 'extracted/main.asm', 'extracted/menu.asm'], 'the same files as the truth: no .packed');

    // the second step: the truth shows both steps, the base only this one
    asm('menu', 'LDA #7 ', 'LDY #7 ');
    putResult(dir, extracted, lookup({ MAIN: '008000', MENU: '009004' }), { input: 'second' });
    assert.deepEqual(differences(dir).files.map(f => f.to), ['artifacts/master-lookup.json', 'extracted/main.asm', 'extracted/menu.asm']);
    const step = differences(dir, BASE);
    assert.deepEqual(step.files.map(f => f.to), ['artifacts/master-lookup.json', 'extracted/menu.asm']);
    assert.deepEqual(step.sections, [['Labels moved: 1', ['MENU  $009002 -> $009004 (+$2)']]]);
    writeDiff(dir, join(root, 'step.diff'), BASE);
    assert.doesNotMatch(readFileSync(join(root, 'step.diff'), 'utf-8'), /LDX #3/);

    // accept is what it was: it takes the working copy, and the base stays where the last commit put it
    assert.equal(commitTruth(dir, 'accepted again'), true);
    assert.equal(execFileSync('git', ['log', '--format=%s'], { cwd: dir, encoding: 'utf-8' }), 'accepted again\naccepted\n');
    assert.equal(baseOf(dir).commit, kept);
});

test('the lists of files and labels: renames are found even when what follows moved', () => {
    const file = (name, location, size, type = 'Assembly') => ({ name, type, location, size });
    const old = { layout: [file('a', 0x100, 16), file('b', 0x110, 16), file('c', 0x120, 16), file('gone', 0x200, 4), file('note', 0, 0, 'Patch')], labels: { A: '000100', B: '000110', B_LOOP: '000114', C: '000120', X: '000200' } };
    const now = { layout: [file('a', 0x100, 20), file('better', 0x114, 16), file('c', 0x124, 16), file('fresh', 0x300, 8), file('memo', 0, 0, 'Patch')], labels: { A: '000100', A_END: '000110', B: '000114', B_AGAIN: '000118', C: '000124' } };
    const sections = Object.fromEntries(artifactSections(compareArtifacts(old, now), old, now));
    assert.deepEqual(sections['Labels renamed: 1'], ['B_LOOP -> B_AGAIN  $000118  in better']);
    assert.deepEqual(sections['Labels new: 1'], ['A_END  $000110  in a']);
    assert.deepEqual(sections['Labels gone: 1'], ['X  was at $000200  in gone']);
    assert.deepEqual(sections['Labels moved: 2'], ['B  $000110 -> $000114 (+$4)  in better', 'C  $000120 -> $000124 (+$4)  in c']);
    assert.deepEqual(sections['Files with another size: 1'], ['a (Assembly)  16 -> 20 bytes']);
    assert.deepEqual(sections['Files moved: 1'], ['c (Assembly)  $000120 -> $000124 (+$4)']);
    assert.deepEqual(sections['Files renamed: 1'], ['b (Assembly) -> better (Assembly)  $000114, 16 bytes']);
    assert.deepEqual([sections['Files gone: 2'].length, sections['Files new: 2'].length], [2, 2]);
    assert.deepEqual(compareArtifacts({}, now), { files: null, labels: null });
});

test('the files of a commit, and what counts as a change', t => {
    const { root, write } = workspace(t);
    const git = (...args) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@localhost', '-c', 'commit.gpgsign=false', ...args], { cwd: root, stdio: 'pipe', encoding: 'utf-8' });
    git('init', '-q');
    write('games/demo/game.json', 'old');
    write('games/demo/docs/page.md', 'text');
    git('add', '.');
    git('commit', '-q', '-m', 'old');
    const before = inputHash(join(root, 'games/demo'));
    write('games/demo/docs/page.md', 'other text');
    assert.equal(inputHash(join(root, 'games/demo')), before);
    write('games/demo/game.json', 'new');
    assert.notEqual(inputHash(join(root, 'games/demo')), before);
    const target = mkdtempSync(join(root, 'at-'));
    filesAtCommit(root, 'HEAD', 'games/demo', target);
    assert.equal(readFileSync(join(target, 'games/demo/game.json'), 'utf-8'), 'old');
    assert.equal(git('diff', '--cached', '--name-only'), '');   // the user's index is as it was
    assert.throws(() => filesAtCommit(root, 'no-such-commit', 'games/demo', target));
});
