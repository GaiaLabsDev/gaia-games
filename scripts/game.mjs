// Extracts, tests and rebuilds a game folder with @gaialabs/core. Everything it writes goes to local/<game>/.
//
//   npm run extract <game> <region>     the ROM as text and files, with address tags
//   npm test [<game> [<region>]]        extract, then the byte-exact test; without names, every region
//   npm run rebuild <game> <region>     the normal build: the extract plus patches/<region>/
//     -- --move-test[=<block>,...] [--fill=FF]   a test build that moves every movable block (or those named) away
//                                       from its original place and fills the old ranges: move-test.sfc, move-test.json
//   npm run pack <game> <region>        put the graphics etc. of local/<game>/patches/<region>/ into the game folder, as deltas
//   npm run compare <game> <region>     what a changed map or gaia-core does to the asm, against the accepted extract;
//                                       first what changed since the last `npm run commit`, when it kept a base
//   npm run accept <game> <region>      make the compared extract the accepted one (-- --from=<commit>: that of an older map)
//
// The gate passes --keep-result to the test and the normal build of one region, and --reuse to its compare, which then
// takes over their extract and builds when the map is the same (scripts/reuse.mjs).
//
// npm test also reads each file that has a `view` (core guide 10, "Views") and writes it back.
// The ROM paths come from .env.local (TERRANIGMA_EU_ROM and so on).
import { createHash } from 'node:crypto';
import { existsSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mustPass, mustPassAt } from './results.mjs';
import { BASE, baseOf, commitTruth, differences, filesAtCommit, hasTruth, inputHash, lastState, putResult, writeDiff } from './truth.mjs';
import { span, timedRun } from './timings.mjs';
import { BUILD_RESULT, TEST_RESULT, dropResult, keepResult, reusable } from './reuse.mjs';

const root = resolve(import.meta.dirname, '..');
const args = process.argv.slice(2).filter(a => !a.startsWith('--'));
const [command, id, regionName] = args;
const resultsFile = process.argv.find(a => a.startsWith('--results='))?.slice('--results='.length);   // for release.mjs
const fromCommit = process.argv.find(a => a.startsWith('--from='))?.slice('--from='.length);
const moveTestArg = process.argv.find(a => a === '--move-test' || a.startsWith('--move-test='));
const fillArg = process.argv.find(a => a.startsWith('--fill='))?.slice('--fill='.length);
const keep = process.argv.includes('--keep-result'), reuse = process.argv.includes('--reuse');   // for the gate
if (existsSync(join(root, '.env.local'))) process.loadEnvFile(join(root, '.env.local'));

const core = await span('load core', () => import('@gaialabs/core')).catch(error => {
    if (error.code !== 'ERR_MODULE_NOT_FOUND') throw error;
    console.error('@gaialabs/core is not installed: see "Work on a game" in README.md');
    process.exit(1);
});
if (!core.loadGameFolder || !core.packPatchAssets) {
    console.error('This @gaialabs/core cannot load game folders yet: it needs a newer version.');
    process.exit(1);
}

const sha1 = data => createHash('sha1').update(data).digest('hex');

async function open(game, region) {
    const loaded = await core.loadGameFolder(join(root, 'games', game), region, { allowCode: true });   // the user's own checkout, like this script
    return { ...loaded, ...core.gameWorkspace(loaded.folder, region) };
}

function romOf(game) {
    const path = process.env[game.romVariable];
    if (!path) throw new Error(`set ${game.romVariable} in .env.local to the path of your ROM`);
    if (!existsSync(path)) throw new Error(`${game.romVariable}: there is no file ${path}`);
    const data = span('read ROM to check it', () => readFileSync(path)), expected = game.manifest.regions[game.region].sha1;
    if (span('SHA-1 of ROM', () => sha1(data)) !== expected) {
        const headered = data.length % 1024 === 512 && sha1(data.subarray(512)) === expected;
        throw new Error(`${path} is not the ROM of ${game.manifest.id} ${game.region}: ${headered ? 'it has a 512-byte copier header, remove it' : `its SHA-1 is not ${expected}`}`);
    }
    return path;
}

async function extract(game, rom = romOf(game)) {
    const db = core.DbRootUtils.fromGameModule(game.module);
    db.config.emitLineTracking = true;
    await core.extractWithSweep(game.extractedDir, 'tagged', () => core.DbRootUtils.extractAllContent(db, rom, game.extractedDir));
    console.log(`Extracted to ${game.extractedDir}`);
}

async function rebuild(game, moveTest = command === 'rebuild' ? moveTestArg : undefined) {
    core.assertExtractComplete(game.extractedDir, `npm run extract ${game.manifest.id} ${game.region}`);
    const db = core.DbRootUtils.fromGameModule(game.module);
    if (moveTest) {
        const only = moveTest.includes('=') ? moveTest.slice(moveTest.indexOf('=') + 1).split(',').filter(Boolean) : undefined;
        const fill = fillArg === undefined ? 0 : parseInt(fillArg, 16);
        if (!(fill >= 0 && fill <= 0xFF)) throw new Error(`--fill=${fillArg}: one byte in hex, such as FF`);
        return moveTestBuild(game, { only, fill });
    }
    const out = join(game.rebuiltDir, `${game.manifest.id}-${game.region}.sfc`);
    const record = command === 'rebuild', input = record && keep ? inputOf(game) : null;
    if (record) dropResult(game.rebuiltDir, BUILD_RESULT);
    const folders = [game.extractedDir];
    if (game.patchesDir) {
        folders.push(game.patchesDir);
        const unpacked = join(game.localDir, 'unpacked', game.region);
        if (core.unpackPatchAssets(game.patchesDir, game.extractedDir, unpacked)) folders.push(unpacked);
    }
    const edited = join(game.localDir, 'patches', game.region);
    if (existsSync(edited)) {   // graphics being edited
        folders.push(edited);
        console.log(`With the files in ${edited}`);
    }
    const result = await core.DbRootUtils.rebuildAllContent(db, folders, out);
    const hex = location => location.toString(16).toUpperCase().padStart(6, '0');
    const layout = result.files.sort((a, b) => a.location - b.location).map(f => JSON.stringify({ name: f.name, type: f.type.name, compressed: f.compressed, location: f.location, size: f.size }));
    const labels = Object.entries(result.masterLookup).filter(([name]) => !/[!+-]$/.test(name)).sort((a, b) => a[1].location - b[1].location || (a[0] < b[0] ? -1 : 1));
    const build = { sha1: sha1(result.romData), checksum: result.header.checksum, size: result.romData.length };
    const artifacts = {
        'layout.json': `[\n${layout.join(',\n')}\n]\n`,
        'master-lookup.json': `{\n${labels.map(([name, part]) => `${JSON.stringify(name)}: "${hex(part.location)}"`).join(',\n')}\n}\n`,
        'build.json': JSON.stringify(build, null, 2) + '\n',
    };
    span('write artifacts', () => { for (const [file, text] of Object.entries(artifacts)) writeFileSync(join(game.rebuiltDir, file), text); });
    if (input) keepResult(game.rebuiltDir, BUILD_RESULT, game.extractedDir, input);
    console.log(`ROM: ${out}\nSHA-1: ${build.sha1}\nSize: ${build.size} bytes, checksum: ${build.checksum}`);
    return artifacts;
}

/**
 * The move test (brainlord-R2, iog-R3): the build of the byte-exact test (no patches; every file keeps its size and
 * place), with every movable block (or those named) placed away from its original place and the old ranges filled.
 * Writes rebuilt/move-test.sfc and move-test.json (each block: its old ranges as file offsets and SNES addresses, and
 * where it went), and leaves the normal build's files alone. Watch the old ranges for reads in an emulator: a read
 * there is a fixed address the map does not know of.
 */
async function moveTestBuild(game, moveTest) {
    const out = join(game.rebuiltDir, 'move-test.sfc');
    const result = await core.buildMoveTest(game.module, {
        romPath: romOf(game), extractedPath: game.extractedDir, outPath: out, mapping: game.byteExact, moveTest,
    });
    const db = result.root;
    const hex = n => n.toString(16).toUpperCase().padStart(6, '0');
    const snes = at => { const a = core.Address.fromLocation(at, db.config.memoryMode, db.config.cpuMode, db.config.bankMirror); return `${hex(a.bank).slice(4)}:${hex(a.offset).slice(2)}`; };
    const blocks = result.moved.map(m => ({
        name: m.name, size: m.size, to: hex(m.to), toSnes: snes(m.to),
        from: m.from.map(([a, b]) => ({ start: hex(a), end: hex(b), snes: `${snes(a)}-${snes(b - 1)}` })),
    }));
    const report = { fill: hex(db.config.moveTest.fill).slice(4), sha1: sha1(result.romData), size: result.romData.length, blocks };
    writeFileSync(join(game.rebuiltDir, 'move-test.json'), JSON.stringify(report, null, 2) + '\n');
    const ranges = blocks.reduce((n, b) => n + b.from.length, 0);
    console.log(`Move test: ${blocks.length} block(s) moved, ${ranges} old range(s) filled with $${report.fill}\nROM: ${out}\nRanges: ${join(game.rebuiltDir, 'move-test.json')}`);
    return report;
}

/** The files stay in local/: this only writes the deltas. */
function pack(game) {
    const edited = join(game.localDir, 'patches', game.region);
    if (!existsSync(edited)) throw new Error(`there is no folder ${edited} with files to pack`);
    core.assertExtractComplete(game.extractedDir, `npm run extract ${game.manifest.id} ${game.region}`);
    for (const { file, size, added, comments } of core.packPatchAssets(edited, game.extractedDir, join(game.folder, 'patches', game.region))) {
        console.log(`patches/${game.region}/${file}: ${added === undefined ? 'as text' : `${added} new bytes of ${size}`}`);
        if (comments) console.log(`  its ${comments} comment(s) between the sprite data are not kept: put them at the top of the file`);
    }
}

const byteExactTest = (game, romPath) => core.testByteExact(game.module, {
    romPath, extractedPath: game.extractedDir, outPath: join(game.rebuiltDir, 'pinned-test.sfc'), mapping: game.byteExact,
});

const truthDir = game => join(game.localDir, 'truth', game.region);
const coreDist = dirname(realpathSync(fileURLToPath(import.meta.resolve('@gaialabs/core'))));
const coreVersion = () => JSON.parse(readFileSync(join(coreDist, '../package.json'), 'utf-8')).version;
const inputOf = game => inputHash(game.folder, join(game.localDir, 'patches', game.region), coreDist);

/** Extracts, tests and builds, and puts the result into the working copy of the truth */
async function produce(game, dir, must = mustPass(root, game.manifest.id, game.region)) {
    const input = inputOf(game), rom = romOf(game), mayFail = !must;
    await extract(game, rom);
    let passed = false, artifacts = {};
    try { passed = (await byteExactTest(game, rom)).passed; } catch (error) { console.log(`Byte-exact test: ${error.message}`); }
    try { artifacts = await rebuild(game); } catch (error) {
        if (!mayFail) throw error;
        console.log(`No artifacts, the region does not build yet: ${error.message}`);
    }
    span('put result in truth', () => putResult(dir, game.extractedDir, artifacts, { input, passed, mayFail }));
}

/** The sections of a comparison with `ref`: [title, lines] for the extracted files, then the lists of files and labels */
function changesSince(dir, ref) {
    const { files, lists, sections } = differences(dir, ref), asm = files.filter(f => f.to.startsWith('extracted/'));
    const lines = asm.map(f => {
        const path = f.to.slice('extracted/'.length);
        return `${f.status}  ${f.from === f.to ? path : `${f.from.slice('extracted/'.length)} -> ${path}`}  ${f.added === null ? '(binary)' : `+${f.added} -${f.removed}`}`;
    });
    const all = [...(asm.length ? [[`Extracted files: ${asm.length}, +${asm.reduce((n, f) => n + f.added, 0)} -${asm.reduce((n, f) => n + f.removed, 0)} lines`, lines]] : []), ...sections];
    const text = limit => all.map(([title, list]) => [title, ...list.slice(0, limit).map(l => `  ${l}`), ...(list.length > limit ? [`  ... and ${list.length - limit} more`] : []), ''].join('\n')).join('\n');
    return { files, lists, asm, all, text };
}

async function compare(game) {
    const dir = truthDir(game), name = `${game.manifest.id} ${game.region}`;
    if (!hasTruth(dir)) throw new Error(`${name} has no accepted extract yet. With an unchanged map: npm run accept ${name}. If you already changed it: npm run accept ${name} -- --from=<commit before the change>`);
    const input = reuse ? inputOf(game) : null, kept = reuse ? reusable(game.rebuiltDir, game.extractedDir, input) : null;
    if (kept && !kept.why) span('take over the test and the build', () => putResult(dir, game.extractedDir, kept.artifacts, { input, passed: kept.passed, mayFail: !mustPass(root, game.manifest.id, game.region) }));
    else {
        if (kept) console.log(`Extracts and builds once more: ${kept.why}`);
        await produce(game, dir);
    }
    const { passed, mayFail } = lastState(dir), base = baseOf(dir);
    // What this step did: since the build that `npm run commit` kept (brainlord-F5). The truth below stays User's checkpoint
    if (base) {
        const step = span('diff since commit', () => changesSince(dir, BASE)), report = join(game.localDir, 'truth', `${game.region}.step.txt`), patch = join(game.localDir, 'truth', `${game.region}.step.diff`);
        console.log(`\n${name} since your last commit (${base.message}):\n`);
        writeFileSync(report, step.all.length ? step.text(Infinity) : 'no difference\n');
        span('write diff since commit', () => writeDiff(dir, patch, BASE));
        if (!step.files.length) console.log('  no difference');
        else console.log(`${step.text(20)}${step.asm.length ? '' : 'The extracted files are the same\n'}\nAll changes:  ${report}\nAll lines:    ${patch}`);
    }
    const { files, lists, asm, all, text } = span('diff with accepted', () => changesSince(dir, 'HEAD'));
    const report = join(game.localDir, 'truth', `${game.region}.changes.txt`), patch = join(game.localDir, 'truth', `${game.region}.diff`);
    console.log(`\n${name} against the accepted extract${base ? ', all steps since User accepted it' : ''}:\n`);
    // Also without a difference, or the files of an older compare would stay
    writeFileSync(report, all.length ? text(Infinity) : 'no difference\n');
    span('write diff with accepted', () => writeDiff(dir, patch));
    if (!files.length) console.log('  no difference');
    else {
        console.log(text(20));
        if (!asm.length) console.log('The extracted files are the same');
        if (!lists.labels) console.log('No lists of files and labels to compare: the region does not build, or did not when it was accepted');
        console.log(`The ROM of the normal build ${files.some(f => f.to === 'artifacts/build.json') ? 'changed' : 'is the same'}`);
        console.log(`\nAll changes:  ${report}\nAll lines:    ${patch}\nIn an editor with Git, open ${dir}`);
        if (passed || mayFail) console.log(`To take it over: npm run accept ${name}`);
    }
    console.log(`Byte-exact test: ${passed ? 'PASS' : 'FAIL'}`);
    return passed || mayFail === true;
}

async function accept(game) {
    const dir = truthDir(game), name = `${game.manifest.id} ${game.region}`;
    let from = 'the working copy', temp;
    try {
        if (fromCommit !== undefined) {
            temp = mkdtempSync(join(tmpdir(), 'gaia-truth-'));
            const commit = filesAtCommit(root, fromCommit, `games/${game.manifest.id}`, temp);
            from = `commit ${commit.slice(0, 10)}`;
            const folder = join(temp, 'games', game.manifest.id);
            const old = { ...await core.loadGameFolder(folder, game.region, { allowCode: true }), localDir: join(temp, 'work'), extractedDir: join(temp, 'work/extracted'), rebuiltDir: join(temp, 'work/rebuilt'), romVariable: game.romVariable };
            await produce(old, dir, mustPassAt(root, commit, game.manifest.id, game.region, temp));
        } else if (!hasTruth(dir)) await produce(game, dir);
        else if (lastState(dir)?.input !== inputOf(game)) throw new Error(`the map, the patches or gaia-core changed since the last compare. Look at it first: npm run compare ${name}`);
        const { passed, mayFail } = lastState(dir);
        if (!passed && !mayFail) throw new Error('not accepted: the byte-exact test does not pass');
        const done = commitTruth(dir, `${name} ${game.manifest.version} from ${from}, gaia-core ${coreVersion()}`);
        console.log(done ? `Accepted ${name} from ${from}: ${dir}` : `Nothing to accept: ${name} is the accepted extract already`);
    } finally { if (temp) rmSync(temp, { recursive: true, force: true }); }
    return true;
}

async function testAll() {
    const all = readdirSync(join(root, 'games')).filter(g => existsSync(join(root, 'games', g, 'game.json')));
    if (id && !all.includes(id)) throw new Error(`there is no game '${id}' (there is ${all.join(', ')})`);
    const results = [];
    for (const name of id ? [id] : all) {
        const manifest = core.readGameManifest(join(root, 'games', name));
        for (const region of regionName ? [regionName] : Object.keys(manifest.regions)) {
            const game = await open(name, region);
            // Named regions must run; without a name, a region whose ROM is not set is reported as not tested
            if (!regionName && !process.env[game.romVariable]) { results.push([name, region, 'NOT TESTED', `${game.romVariable} is not set`]); continue; }
            const romPath = romOf(game);
            const failed = mustPass(root, name, region) ? 'FAIL' : 'MAY FAIL';   // it never passed so far
            try {
                dropResult(game.rebuiltDir, TEST_RESULT);
                const input = keep ? inputOf(game) : null;
                await extract(game, romPath);
                const result = await byteExactTest(game, romPath);
                if (input) keepResult(game.rebuiltDir, TEST_RESULT, game.extractedDir, input, { passed: result.passed });
                // a view never changes the build, but one that cannot give back its file would let an editor damage it
                const views = span('check views', () => core.checkViews?.(game.module, new Uint8Array(readFileSync(romPath))));
                if (views) {
                    const readOnly = Object.entries(views.readOnly).map(([codec, n]) => `${n} read only (${codec})`);
                    console.log(`Views: ${[`${views.checked} files`, ...readOnly].join(', ')}${views.errors.length ? `, ${views.errors.length} wrong` : ''}`);
                    for (const line of views.errors.slice(0, 20)) console.log(`  ${line}`);
                }
                const passed = result.passed && !views?.errors.length;
                results.push([name, region, passed ? 'PASS' : failed, passed ? result.sha1 : result.passed ? `${views.errors.length} view(s) wrong` : `${result.differing} bytes differ`]);
            } catch (error) {
                results.push([name, region, failed, error.message]);   // the other regions still run
            }
        }
    }
    console.log('');
    for (const [game, region, state, detail] of results) console.log(`${state.padEnd(11)} ${game} ${region}  ${detail}`);
    if (resultsFile) writeFileSync(resultsFile, JSON.stringify(results.map(([game, region, state]) => ({ game, region, state }))));
    return results.some(r => r[2] === 'PASS' || r[2] === 'MAY FAIL') && !results.some(r => r[2] === 'FAIL');
}

try {
    if (command === 'test') { if (!await timedRun(root, { command: 'test', game: id ?? 'all', region: regionName ?? 'all' }, testAll)) process.exitCode = 1; }
    else if (['extract', 'rebuild', 'pack', 'compare', 'accept'].includes(command) && id && regionName) {
        if (await span(command, async () => await { extract, rebuild, pack, compare, accept }[command](await open(id, regionName)), { game: id, region: regionName }) === false) process.exitCode = 1;
    }
    else { console.error('Usage: npm run extract|rebuild|pack|compare|accept <game> <region>, npm test [<game> [<region>]]'); process.exitCode = 1; }
} catch (error) {
    console.error(`Error: ${error.message}`);
    process.exitCode = 1;
}
