// Every region of every game loads with the published gaia-core. This finds mistakes that a schema cannot, without a ROM.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import * as core from '@gaialabs/core';

const games = resolve(import.meta.dirname, '../games');
for (const id of readdirSync(games).filter(id => existsSync(join(games, id, 'game.json')))) {
    for (const region of Object.keys(core.readGameManifest(join(games, id)).regions)) {
        test(`${id} ${region} loads`, async () => {
            const { module } = await core.loadGameFolder(join(games, id), region, { allowCode: true });
            assert.ok(Object.keys(core.DbRootUtils.fromGameModule(module).blocks).length > 0);
        });
    }
}
