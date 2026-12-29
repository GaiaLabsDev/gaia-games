// The npm names of the games, and the ids that may not take one (scripts/packages.mjs). npm is never asked here.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { nameClash, packageName, RESERVED } from '../scripts/packages.mjs';
import { newGameSetup } from '../scripts/start.mjs';

test('a game is @gaialabs/<id>; the kit packages are reserved', () => {
    assert.equal(packageName('blazer'), '@gaialabs/blazer');
    assert.deepEqual(RESERVED, ['core', 'view', 'analysis']);
});

test('a new id may not take a name under @gaialabs that is not its own; offline only warns', t => {
    const root = mkdtempSync(join(tmpdir(), 'gaia-packages-'));
    t.after(() => rmSync(root, { recursive: true, force: true }));
    const asked = [], lookup = answer => name => { asked.push(name); return answer; };
    for (const id of RESERVED) assert.match(nameClash(root, id, { lookup: lookup('free') }).clash, new RegExp(`@gaialabs/${id} is a package of gaia-kit`));
    assert.deepEqual(asked, [], 'a kit name needs no question to npm');
    assert.match(nameClash(root, 'zelda', { lookup: lookup('taken') }).clash, /@gaialabs\/zelda is on npm already, and is not this game's/);
    assert.deepEqual(nameClash(root, 'zelda', { lookup: lookup('free') }), { clash: null, warning: null });
    assert.deepEqual(asked, ['@gaialabs/zelda', '@gaialabs/zelda']);
    const offline = nameClash(root, 'zelda', { lookup: lookup('unknown') });
    assert.equal(offline.clash, null);
    assert.match(offline.warning, /could not ask npm whether @gaialabs\/zelda is free .*npm view @gaialabs\/zelda name/);
    // The game's own package, once published, is no clash: the game is here, or its release report is
    mkdirSync(join(root, 'games/zelda'), { recursive: true }); writeFileSync(join(root, 'games/zelda/game.json'), '{}');
    assert.deepEqual(nameClash(root, 'zelda', { lookup: lookup('taken') }), { clash: null, warning: null });
    mkdirSync(join(root, 'releases')); writeFileSync(join(root, 'releases/metroid.json'), '{}');
    assert.deepEqual(nameClash(root, 'metroid', { lookup: lookup('taken') }), { clash: null, warning: null });

    // npm start <new game> says it before anything is made
    const setup = (id, answer) => newGameSetup(root, id, {}, { lookup: () => answer }).join('\n');
    assert.match(setup('view', 'free'), /FIX {2}The id view: @gaialabs\/view is a package of gaia-kit: choose another id for the game\n {9}-> choose another id; npm run new refuses this one/);
    assert.match(setup('mario', 'taken'), /FIX {2}The id mario: @gaialabs\/mario is on npm already/);
    assert.match(setup('mario', 'unknown'), /-- {3}The id mario: could not ask npm/);
    assert.match(setup('mario', 'free'), /ok {3}The id mario: @gaialabs\/mario is free on npm/);
});
