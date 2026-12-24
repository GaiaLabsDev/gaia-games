// Extracts, tests and rebuilds a game folder with @gaialabs/core. Everything it writes goes to local/<game>/.
//
//   npm run extract <game> <region>     the ROM as text and files, with address tags
//   npm test [<game> [<region>]]        extract, then the byte-exact test; without names, every region
//   npm run rebuild <game> <region>     the normal build: the extract plus patches/<region>/
//   npm run pack <game> <region>        put the graphics etc. of local/<game>/patches/<region>/ into the game folder, as deltas
//
// The ROM paths come from .env.local (TERRANIGMA_EU_ROM and so on).
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const args = process.argv.slice(2).filter(a => !a.startsWith('--'));
const [command, id, regionName] = args;
if (existsSync(join(root, '.env.local'))) process.loadEnvFile(join(root, '.env.local'));

const core = await import('@gaialabs/core').catch(error => {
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
    const data = readFileSync(path), expected = game.manifest.regions[game.region].sha1;
    if (sha1(data) !== expected) {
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

async function rebuild(game) {
    core.assertExtractComplete(game.extractedDir, `npm run extract ${game.manifest.id} ${game.region}`);
    const db = core.DbRootUtils.fromGameModule(game.module);
    const out = join(game.rebuiltDir, `${game.manifest.id}-${game.region}.sfc`);
    const folders = [game.extractedDir];
    if (game.patchesDir) {
        folders.push(game.patchesDir);
        const unpacked = join(game.localDir, 'unpacked', game.region);
        if (core.unpackPatchAssets(game.patchesDir, game.extractedDir, unpacked)) folders.push(unpacked);
    }
    const edited = join(game.localDir, 'patches', game.region);
    if (existsSync(edited)) {
        folders.push(edited);
        console.log(`With the files in ${edited}`);
    }
    const result = await core.DbRootUtils.rebuildAllContent(db, folders, out);
    const layout = result.files.sort((a, b) => a.location - b.location).map(f => ({ name: f.name, type: f.type.name, compressed: f.compressed, location: f.location, size: f.size }));
    writeFileSync(join(game.rebuiltDir, 'layout.json'), JSON.stringify(layout, null, 2) + '\n');
    console.log(`ROM: ${out}\nSHA-1: ${sha1(result.romData)}\nSize: ${result.romData.length} bytes, checksum: ${result.header.checksum}`);
}

/** The files stay in local/: this only writes the deltas. */
function pack(game) {
    const edited = join(game.localDir, 'patches', game.region);
    if (!existsSync(edited)) throw new Error(`there is no folder ${edited} with files to pack`);
    core.assertExtractComplete(game.extractedDir, `npm run extract ${game.manifest.id} ${game.region}`);
    for (const { file, size, added } of core.packPatchAssets(edited, game.extractedDir, join(game.folder, 'patches', game.region))) {
        console.log(`patches/${game.region}/${file}: ${added} new bytes of ${size}`);
    }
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
            const failed = manifest.regions[region].unfinished === true ? 'UNFINISHED' : 'FAIL';
            try {
                await extract(game, romPath);
                const result = await core.testByteExact(game.module, {
                    romPath, extractedPath: game.extractedDir, outPath: join(game.rebuiltDir, 'pinned-test.sfc'), mapping: game.byteExact,
                });
                results.push([name, region, result.passed ? 'PASS' : failed, result.passed ? result.sha1 : `${result.differing} bytes differ`]);
            } catch (error) {
                results.push([name, region, failed, error.message]);   // the other regions still run
            }
        }
    }
    console.log('');
    for (const [game, region, state, detail] of results) console.log(`${state.padEnd(11)} ${game} ${region}  ${detail}`);
    return results.some(r => r[2] === 'PASS' || r[2] === 'UNFINISHED') && !results.some(r => r[2] === 'FAIL');
}

try {
    if (command === 'test') { if (!await testAll()) process.exitCode = 1; }
    else if (['extract', 'rebuild', 'pack'].includes(command) && id && regionName) await { extract, rebuild, pack }[command](await open(id, regionName));
    else { console.error('Usage: npm run extract|rebuild|pack <game> <region>, npm test [<game> [<region>]]'); process.exitCode = 1; }
} catch (error) {
    console.error(`Error: ${error.message}`);
    process.exitCode = 1;
}
