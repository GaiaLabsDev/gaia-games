# gaia-games

Maps of SNES games for GaiaLabs. A map says what each address of a ROM holds: code, tables, text, graphics, with names and notes. With it, [`@gaialabs/core`](https://github.com/GaiaLabsDev/gaia-kit) turns your ROM into readable files and builds a ROM from them again.

**This repository contains no ROMs and nothing extracted from one.** You need your own copy of each game.

> **AI agents:** read [AGENTS.md](AGENTS.md) and run `npm start <game>` before you do anything else.

| Game | Folder | Regions |
|---|---|---|
| Brain Lord | [games/brainlord](games/brainlord) | USA, Japan |
| Harvest Moon | [games/harvestmoon](games/harvestmoon) | USA |
| Illusion of Gaia | [games/iog](games/iog) | USA, Japan |
| Robotrek | [games/robotrek](games/robotrek) | USA, Japan |
| Romancing SaGa | [games/rs1](games/rs1) | Japan (Rev 1) |
| Secret of Evermore | [games/evermore](games/evermore) | USA |
| Soul Blazer | [games/blazer](games/blazer) | USA, Japan |
| Terranigma | [games/terranigma](games/terranigma) | Europe, Japan |

How far each one is: `npm start`, or the reports in [metrics/](metrics) ("How far a map is" below).

Questions, ideas or bug reports? Join the [GaiaLabs Discord](https://discord.com/invite/TbeN7YA2F7).

## A game folder

A game is data only, in format version 1. The format is a **draft**: it can still change without a new number.

```text
games/<id>/
  game.json          format, version, SHA-1 of each ROM, credits
  package.json       the npm package @gaialabs/<id>, with the same version
  NOTICE.md          what the license covers and what belongs to the rights holders
  regions/<region>/  the map: config, blocks, files, types, ... and names/bankNN.json
  notes/<region>/    blockNotes, partNotes, comments
  patches/<region>/  assembly added by a normal build, and its graphics as *.delta.json
  types/             only for a game that needs code; game.json must declare it
  docs/              how the game works, in Markdown; goes to npm with the map, so no link into local/
```

All addresses are ROM file offsets in decimal. Files that would be empty are left out. [schema/v1](schema/v1) describes every file.

**Regions.** A region with `"extends": "eu"` starts from the `config`, `structs`, `stringTypes`, `fileTypes`, `groups`, `mnemonics` and `copdef` of that region, and its own files replace single entries. Block and part notes are shared the same way, because they go by name; names made from an address, such as `code_0080DF`, are left out. `"own": ["copdef"]` names files that it does not take over. Everything that depends on the addresses of one ROM is never taken over: `blocks`, `files`, `names`, `labels`, `overrides`, `rewrites`, `types`, `transforms`, comments and patches, and in `config` the vectors, `entryPoints` and `allowCrossBank`.

**Renames.** `aliases.json` maps old names to new ones per version, so that mods written for an older map can be updated. Renames since the last version are under `unreleased`.

**Graphics in patches.** An edited font is mostly the font of the game, so it is never stored as it is. The repository holds a delta, `gfx_fonts.bin.delta.json`: which ranges to copy from the files you extracted from your own ROM, and the bytes that are new. A brand-new graphic has no source, and its delta holds all of it. This works for graphics, palettes, maps and any other binary file. Assembly that holds only sprite data is compared as binary too, so renamed labels or new notes in the map never break it. Other assembly is stored as text. [How it works](https://github.com/GaiaLabsDev/gaia-kit/blob/main/packages/core/docs/rom-mapping/17-game-folders.md#graphics-in-patches).

1. `npm run rebuild <game> <region>` puts the finished files into `local/<game>/unpacked/<region>/`.
2. Copy the one you want to change to the same place in `local/<game>/patches/<region>/`, or put a new file there, and edit it. `rebuild` uses it from there.
3. `npm run pack <game> <region>` writes the deltas, and copies assembly with code as it is. Then delete your copy in `local/<game>/patches/<region>/`, or it keeps winning over the delta.

**Types of its own.** A game can define value types in `types/index.mjs`, a plain ES module that ships with it and that `game.json` names as `code`. Its default export gets the region and returns the types. Exports `compression` and `codecs` hold the compression and the view codecs of the game: a view codec turns a file into pixels, colours or map cells, and back, for programs such as the ROM explorer (core guides 10 and 17). The commands here load it by themselves. It may import only other files in `types/`.

### What is made from a map

The game folders are the one source. Everything else is made from them by a command, and nothing made is edited by hand. A program that needs the map in another shape gets a command that writes that shape, not a reader of its own for the database files: a second reader goes out of step with the format without anyone noticing.

| Output | Made by | Read by | Kept in |
|---|---|---|---|
| `metrics/<game>/<region>.json`, `.history.json`, `.warnings.json` | `npm run commit`, `npm run snapshot` | `npm start`, the website, `npm run release` | this repository |
| `metrics/<game>/traces/<region>.json` | `npm run trace` | `npm run metrics` | this repository |
| `mapping/index.json` | `npm run mapping:index` (checked by the pre-commit hook) | GaiaMesen, to find the pack of a ROM | this repository |
| `games/<game>/regions/<region>/mapping.json` | by hand; `npm run check` warns when a label of it is not in `mnemonics.json` | GaiaMesen, during a mapping session | this repository |
| The `scenes` export of `games/<game>/types/` | by hand, tested by `test/scenes.test.mjs` | `@gaialabs/library`, which builds the scene maps of the sites in the browser | this repository |
| `maps/<game>/<region>/module.json` and `maps/<game>/code.js` of a site | `buildMaps` of `@gaialabs/library`, in the build of the site; `test/maps.test.mjs` runs the same build here for every game (skipped where the package is not installed) | the ROM explorer and the mapper, in the browser | the site, never here |
| Labels of a region (names, RAM names, comments) | `npm run labels -- --game=<game> --region=<region>` | an emulator, a debugger or a viewer that does not read the database | `local/<game>/reports/labels/` |
| The extract (`asm/`, files) and the rebuilt ROM | `npm run extract`, `npm run rebuild` | every check, `show`, `refs`, GaiaMesen `get_gaia_asm` | `local/<game>/` |
| Pictures and sound | `npm run render`, `npm run audio` | people and agents | `local/<game>/reports/` |
| `releases/<game>.json`, the npm package `@gaialabs/<game>` | `npm run release` | the website, the sites, mods | this repository, npm |

## Work on a game

Needs Node 22.18 or later.

1. `npm install`. This also installs `@gaialabs/core` and `@gaialabs/analysis`, so the build commands (`extract`, `test`, `rebuild`, `compare`) and the mapping commands (`audit`, `names`, `merge`, `blocks`, `metrics`) work.
2. To map with the newest tools, or to work on the tools themselves, clone [gaia-kit](https://github.com/GaiaLabsDev/gaia-kit) next to this repository, run `npm install` and `npm run build` there, and link its two packages here:

   ```powershell
   npm install --no-save --no-package-lock ../gaia-kit/packages/core ../gaia-kit/packages/analysis
   ```

   To test with your own gaia-core, link it. A release always needs the one from npm.

3. Turn on the check before each commit: `git config core.hooksPath .githooks`
4. Create `.env.local` with the paths of your ROMs (without a copier header):

   ```
   TERRANIGMA_EU_ROM=C:/ROMs/Terranigma (Europe).sfc
   TERRANIGMA_JP_ROM=C:/ROMs/Tenchi Souzou (Japan).sfc
   ```

   The names are `<GAME>_<REGION>_ROM`, with the folder names of the game and region: `IOG_US_ROM`, `RS1_JP_ROM`.

5. To read the playthrough bundles that GaiaMesen players send, add the read-only R2 token that User gives you to `.env.local`. Only User makes it, in Cloudflare: R2, Manage API tokens, a token with "Object Read only" for the bucket `gmap-bundles` alone.

   ```
   GMAP_R2_ACCOUNT_ID=<the Cloudflare account ID>
   GMAP_R2_ACCESS_KEY_ID=<Access Key ID of the token>
   GMAP_R2_SECRET_ACCESS_KEY=<Secret Access Key of the token>
   ```

   `GMAP_R2_BUCKET` (default `gmap-bundles`) and `GMAP_R2_ENDPOINT` (default `https://<account>.r2.cloudflarestorage.com`) are optional. Without the token everything else works; only `npm run bundles:fetch` says that it is missing.

`npm start <game>` then says whether the setup is complete.

To start a new game, set its ROM and run `npm run new <game> <region>`. The id is also the name of its npm package, `@gaialabs/<game>`: `npm start <game>` and `npm run new` refuse one that something else has there, the packages of gaia-kit (`core`, `view`, `analysis`, listed in `scripts/packages.mjs`) or any other package that npm has under `@gaialabs`. Offline, they only warn. The [mapping guide](https://github.com/GaiaLabsDev/gaia-kit/blob/main/packages/core/docs/rom-mapping/README.md) goes on from there.

| Command | What it does |
|---|---|
| `npm start terranigma` | The first command of a session: checks the setup, says whether the tools changed, shows the state of the game and what to read |
| `npm run new mygame us` | Start a game folder from the header of its ROM, with every byte mapped as binary, its database files in their layout. The line in the table of games here is added by whoever merges |
| `npm run extract terranigma eu` | Write the ROM as text and files, with address tags |
| `npm test terranigma eu` | Extract, rebuild with everything at its original place, compare with the ROM. Without names: every region whose ROM is set |
| `npm run rebuild terranigma eu` | The normal build, with `patches/` |
| `npm run rebuild brainlord us -- --move-test` | A test build with every movable block moved and its old range filled (`--move-test=<block>,...`, `--fill=FF`): `move-test.sfc` and `move-test.json` in `local/<game>/rebuilt/<region>/`. Core guide 08, "Move test" |
| `npm run pack iog us` | Store the edited graphics of `local/iog/patches/us/` in the game folder, as deltas |
| `npm run compare iog us` | What your change does to the extracted files: since the last `npm run commit`, and against the accepted ones |
| `npm run accept iog us` | Make the compared files the accepted ones |
| `npm run gate terranigma eu` | The gate after a mapping step: test, normal build, `merge --check`, `names --check`, `audit --sanity`, `metrics`, `compare`, `check`, one line each plus any warnings. Without a region: every region whose ROM is set |
| `npm run metrics terranigma eu` | How much is mapped, supported, named and documented, and the places to work on. `-- --write` also writes the reports; `-- --json=<file>` also writes each report there (`<file>` with the region before `.json` for several regions) |
| `npm run metrics:check` | What GitHub checks about the reports. `-- --base=origin/main --branch=main` as for a pull request to `main` |
| `npm run snapshot` | Measure the newest commit of `dev` while others work, bring the reports into `dev`, and leave a branch for `main`. `-- --dry-run` only says what is outdated |
| `npm run timings iog` | Where the time of the last runs went: the slowest steps, their share, CPU against wall time, the start-up of child processes and work done twice in one run. `npm run gate`, `commit`, `npm test` and `snapshot` record each run in `local/<game>/timings/` (`local/all/` for a snapshot or `npm test` without a game), print nothing more and never commit it; `GAIA_TIMINGS=0` turns that off. `-- --runs=N --command=gate --region=us` |
| `npm run new terranigma us -- --extends=eu` | Set up a region from its ROM; also for a game that is here. `-- --facts` only writes the facts of a ROM into `game.json` |
| `npm run commit terranigma -- "<message>"` | Run the gate for every region, then commit `games/terranigma/` with its reports in `metrics/terranigma/` and nothing else, and `local/terranigma/` with it. Safe while others work in this folder. Refuses a step that raises a `wrong` count of `audit --sanity`, unless `--accept-wrong="<why>"`. `--change="<text>"` adds a line for the changelog of the next release |
| `npm run local terranigma import/copdef.mjs` | Run a script of yours from `local/terranigma/scripts/`, in this folder, with `GAIA_GAME`, `GAIA_GAME_DIR` and `GAIA_LOCAL_DIR` set |
| `npm run local terranigma -- --init` | Make `local/terranigma/` a Git repository of its own. `npm run new` does it for a new game |
| `npm run audit -- --game=terranigma --region=eu` | What is mapped, documented and referenced |
| `npm run audit -- --sanity --game=terranigma --region=eu` | Where the map contradicts itself or says less than it knows, with reasons and remedies. The gate cannot see this |
| `npm run names`, `merge`, `blocks` | Change names, notes and blocks (and label types, M/X, COP definitions) from a JSON spec; same options |
| `npm run census -- <log.cdl> --out=<spec.json>` | Turn a Mesen2 code/data log into a `blocks` spec; same options |
| `npm run bundles:fetch iog us` | Copy the playthrough bundles (`.gmap`) that players sent for iog us from the private R2 store into `local/iog/sessions/shared/us/`. Without a region: every region. A bundle that is there with the same size is skipped; `-- --dry-run` only lists. Needs the token of step 5. It prints the `bundles` and `trace` commands to read them |
| `npm run review`, `trace` | Record what you read and checked, and what an emulator ran, as evidence; same options |
| `npm run release iog` | Prepare a release with the version its milestones give, see below. `-- --dry-run` changes nothing in the end, but rewrites files while it runs |
| `npm run release:versions` | Which version each game would get now, and why. Changes nothing |
| `npm run release:notes` | What the changelog of the next release of each game would say, and how many commits have no note. With a game: only that one |
| `npm run release:check` | Which packages would be published, and what keeps the others from it |
| `npm run check` | Refuse files that must not be here, and validate the game folders. With a game: only that one |
| `npm run test:check` | The tests of the scripts, as GitHub runs them. Also the metrics guard: a report of the installed tools must pass `schema/v1` (below) |

`names`, `merge`, `blocks`, `census`, `audit`, `review`, `trace` and what `metrics` measures belong to `@gaialabs/analysis`. Its `AGENTS.md` is the guide, for people and for AI agents.

### How far a map is

The byte-exact test says that nothing was lost, not that the map is right: a ROM that is one `Binary` part passes it. Three numbers say more. They are never added up.

| | |
|---|---|
| **Mapped** | Bytes with a type that says what they are, of the whole ROM. `Binary` does not count |
| **Accuracy** | Of those, the bytes that something else supports: code that the CPU vectors or a trace lead to, data that such code uses and that fits its type |
| **Named** | Labels with a name of their own |

`npm run commit` writes them to `metrics/<game>/<region>.json`, and to `<region>.history.json` when a number changed. Nobody writes these by hand, and nobody marks a region as finished: it is "set up" until its map says more than the header, and "started" from then on. It must pass the byte-exact test from the first time it did.

GitHub has no ROM. It computes Mapped again from the map, which has to match, and finds reports that are older than their map: a warning on `dev`, an error in a pull request to `main`. There, fewer verified bytes, more disputed or more `Binary` bytes are an error too, unless `games/<game>/CHANGELOG.md` says why, in a line `- Metrics <region>: <why>` under `## Unreleased`. [metrics/settings.json](metrics/settings.json) says what fails where, and from which day.

The pre-commit hook validates the reports against [schema/v1](schema/v1/metrics.schema.json), so a build of gaia-analysis that writes a field the schema lacks makes every `npm run commit` fail after its gate passed. `npm run test:check` guards against that ([test/metrics-schema.test.mjs](test/metrics-schema.test.mjs)): it measures a made-up game, which needs no ROM and also runs on GitHub, and, where `BLAZER_US_ROM` is set, blazer us, whose full lists show a new field inside an entry too. Both write to the temp folder only, and validate the report and its history as `npm run commit` would write them. Run it with a linked gaia-kit build before that build is merged; when it fails, extend the schema in the same merge.

A report belongs to one state of its game folder, so a merge, or a commit made without `npm run commit`, leaves it outdated. When a merge stops at files in `metrics/<game>/`, keep either side (`git checkout --ours -- metrics/<game>`), finish the merge, and then run `npm run metrics <game> -- --write`.

### Send dev to main while agents work

`main` takes only reports that belong to their map, and `dev` does not stand still. `npm run snapshot` takes the newest commit of `dev` into a worktree in the temp folder, with a `local/` of its own and the published packages of `package.json`, merges `main` into it, runs the tests of the scripts, measures the games whose report is outdated or was made with another build of gaia-core, and checks the result as GitHub does for `main`. Files that are not committed do not count and stay as they are, so nobody has to stop.

It ends with a branch `snapshot/<date>-<commit>` and merges it into the local `dev`, so that `dev` and `main` have the same numbers. A report that somebody committed meanwhile is newer and stays. Then push both, and open a pull request from the snapshot branch to `main`, because `dev` may have moved on. Merge it with a merge commit, not a squash. When something fails, no branch stays: repair it on `dev` and run it again. If somebody is writing one of the reports, `dev` stays as it was, and the next snapshot brings it the numbers. `-- --no-merge` leaves `dev` alone.

After a release of gaia-kit, pin the new versions in `package.json`, commit that on `dev`, and run `npm run snapshot -- --all`: it measures every game with them, also those whose report is up to date. `npm start` (without a game) says when the reports on `main` were measured with an older `@gaialabs/core` or `@gaialabs/analysis` than `package.json` pins. It reads `origin/main` as it was last fetched.

### See what a change does to the asm

The asm is not in this repository, so a pull request shows changes to the map, not their effect. To see that, keep an accepted extract (the "truth") on your computer and compare with it:

1. `npm run accept iog us`, once, with an unchanged map. It extracts, tests, builds and stores the result. It takes only a map that passes the byte-exact test, unless the region never passed it.
2. Change the map with `names`, `merge` or `blocks`, or build another gaia-core.
3. `npm run compare iog us` does all of that again (it reads the ROM twice: once for the asm you see, once in memory for the exact asm that the byte-exact test needs) and shows what changed:
   - the extracted files: changed, renamed, new and removed, with line counts;
   - the list of files in the normal build (`layout.json`): renamed, new, gone, moved or with another size;
   - the list of labels (`master-lookup.json`): renamed, new, gone or moved, with the file they are in;
   - whether the built ROM changed, and the result of the byte-exact test.

   The screen shows the first 20 of each. `local/iog/truth/us.changes.txt` has all of them, and `us.diff` next to it has every changed line, of the asm and of both lists.
4. `npm run accept iog us` makes it the new truth. It refuses if something changed since you compared.

**What one step did.** Only User accepts, so the truth stays where User last looked, and the comparison with it grows with every step. So `npm run commit` keeps the extract and the normal build of each commit as the base of the next step (`refs/gaia/step-base` in the truth repository, beside the truth and never on its branch). `compare`, and so `npm run gate`, then shows first what changed since the last commit, in the same form (`us.step.txt` and `us.step.diff`), and then the comparison with the truth. The base changes neither the truth nor what `accept` takes. It needs an accepted extract: without one there is nothing to keep it in.

Changed the map before accepting anything? `npm run accept iog us -- --from=origin/dev` builds the truth from the map at that commit, with the gaia-core you have now. For a change to gaia-core, accept with the old build first.

`local/<game>/truth/<region>/` is a Git repository of its own: its last commit is the truth, its files are what you compared. Open it in an editor or any Git tool for the usual side-by-side view, and use `git log` there for earlier states. It holds the extract (`extracted/`) and the artifacts of the normal build (`artifacts/`: `layout.json` with every file, `master-lookup.json` with every label, `build.json` with the SHA-1). **It holds game content: never push it to a public place.**

### Local work

Everything you make while working goes to `local/<game>/`, which Git ignores:

```text
local/terranigma/
  extracted/<region>/  rebuilt/<region>/  unpacked/<region>/    written by the commands above
  truth/<region>/                           the accepted extract, see above
  patches/<region>/                         graphics you are editing for a patch
  sources/  walkthrough/                    guides you saved, and what you or an AI made from them
  sessions/                                 your .gmap bundles; sessions/shared/<region>/ those of players (bundles:fetch)
  plans/  specs/  reports/  scripts/  artifacts/
```

- Search tools that follow `.ignore` (ripgrep and most AI agents) still find it.
- **Git does not back it up, and `git clean -fdx` deletes it**, unless the folder of a game is a Git repository of its own (`npm run local <game> -- --init`; `npm run new` does it): Git leaves those alone. That is history, not a backup on another disk. To keep it elsewhere, set `GAIA_LOCAL=../gaia-local` in `.env.local`; scripts that build their paths from `GAIA_LOCAL_DIR` (run them with `npm run local`) follow it.
- When a finding is certain, move it into the map with `names`, `merge` or `blocks`, in your own words and with its source.

## Release a game

The tools agent of gaia-kit prepares a release and runs steps 1 to 3 in a worktree of its own ("Prepare a release" in [its AGENTS.md](https://github.com/GaiaLabsDev/gaia-kit/blob/main/AGENTS.md#prepare-a-release)): `npm run release` rewrites files of the game and of the kit while it runs, also with `-- --dry-run`. User merges and approves (step 4). Mapping agents never release. `npm start` lists the games that are due: a region passes the byte-exact test for the first time, 5 change notes, a note older than 14 days, or a text that is ready under `## Unreleased`.

Every game is an npm package of its own, and the version in its `game.json` and `package.json` decides: a version that is not on npm yet gets published. GitHub has no ROMs, so the test runs on your computer and GitHub checks its report.

1. Commit your work on `dev`. Run `npm run release:notes <game>`: it shows what the changelog would say, from the notes that `npm run commit -- --change="<text>"` put into the commits since the last release. To say it differently, write the whole text under `## Unreleased` in `games/<game>/CHANGELOG.md` and commit that: it is then used in place of the notes. The `- Metrics` lines there do not count as text; the release moves them to `## Metrics` at the end of the file. The website shows the section of each version as [news](https://gaialabsdev.github.io/news/).
2. `npm run release <game>`. Without a step it takes the version of the rule ([Versions](#versions)) and prints why; `patch`, `minor`, `major` or a version still work, with a warning when they differ from the rule. It extracts and tests every region again, sets the version, writes the changelog and `releases/<game>.json`, and commits. If a region that passed before does not pass, nothing changes. Without a note and without a text under `## Unreleased` it stops at once; when nothing changes for users, add `-- --internal`.
3. Push `dev` and open a pull request to `main`. The "Release check" lists what will be published.
4. Merge. The workflow Publish checks the games and lists what is ready; with nothing ready it ends there. Otherwise its job `publish` waits in the GitHub environment `npm`: GitHub sends a mail, and the run shows **Review deployments**. Tick `npm` and click **Approve and deploy** (GitHub keeps it waiting for up to 30 days). The job then publishes each ready game on npm with provenance, and the Git tag (`<game>@<version>`, such as `blazer@0.8.0`; the tags `<game>-v<version>` are of the former `-baserom` packages) and GitHub release follow in the same run. Nothing is approved on npmjs.com.

   If npm refuses, the summary of the run says why and what to run. Fallback: Actions, Publish, Run workflow on `main` with `stage` sends the ready games to npm's staging area instead, to be approved on npmjs.com; Tag releases then adds the tag once a day, or at once with Run workflow.

The report holds Git's ID of the game folder, so any later change to the folder makes it invalid: run step 2 again with the version of the report (`npm run release <game> <x.y.z>`); without a step the rule gives that same version as long as no note and no milestone came in since, and while npm does not have that version and `## Unreleased` is empty its section in `CHANGELOG.md` stays as it is. It also names the exact build of gaia-core. That must be the one on npm, because others cannot use the package with a build that only you have: publish gaia-core first. A region may fail until it passed in one release (`passedSince` in the report); the changelog says so. The report is a record and not proof, so only maintainers make releases.

### Versions

The version of a game follows its milestones, measured by `npm run commit` into `metrics/<game>/<region>.json` (`milestone.reached`), not claimed (User decision 2026-12-28). `npm run release:versions [<game>]` prints what each game would get today and why; `npm run release:notes` and the due lines of `npm start` show it too.

| The game is | It gets |
|---|---|
| below 1.0.0 | 0.<n>.0, where n is the milestone of the base region (the one that extends no other): M3 Traced → 0.3.0, M5 Typed → 0.5.0. **1.0.0** at M9 Finished. Renamed labels: minor. Anything else with change notes: patch |
| 1.0.0 or later (1.x means "byte-exact and usable") | **minor** for a milestone reached in any region since the last release, P1 Ported and P2 Differences of a port included, and for a new region; **major** for renamed labels (`aliases.json` lists them under `unreleased`); **patch** for anything else with change notes |

**A new package name starts again.** Versions belong to a package name: a name that was never released from here starts from its milestones, whatever `game.json` says. The games were renamed from `@gaialabs/<game>-baserom` to `@gaialabs/<game>` (User decision 2026-12-29), so blazer, iog, robotrek and terranigma, which were at 1.1.0 and 0.3.0 under the old names, start again below 1.0.0 (blazer at M8: 0.8.0). A release report says which package it was made for (`package` in `releases/<game>.json`; one without it, from before the rename, the `package.json` of its commit), and only those of the current name count for the version. What passed the byte-exact test under the old name must still pass. The first changelog entry under the new name says what the package was called before.

The milestones of the last release are those of the reports in its commit. A version never goes down: a game that is ahead of its milestone (0.7.0 at M6) goes on with patches until the milestone passes it. The largest step wins. When a release reached a milestone, the first line of its changelog says which, generated: "Reached M5 Typed in us."

**Once per package** (maintainers): npm trusts a workflow only for a package that exists (`npm help trust`: "Package must exist"), so Publish skips a game whose `@gaialabs/<game>` npm does not have yet, and its run says so (`BY HAND`). Since the rename of 2026-12-29 that is every game. After the merge of its first release, publish that version by hand: `npm publish --access public` in `games/<game>/` of a checkout of `main`. Then, right before the next release of that game, connect it: `npm trust github @gaialabs/<game> --file publish.yml --repo GaiaLabsDev/gaia-games --env npm --allow-publish --allow-stage-publish`. npm drops a connection that has published nothing within 48 hours, so that release must then be published within 48 hours. A package has one trusted publisher: if it has one already, `npm trust list <name>` shows its id, and `npm trust revoke <name> --id=<id>` removes it first. The old packages `@gaialabs/<game>-baserom` are deprecated with a pointer to the new name, and get no versions any more.

**Once per repository:** Settings, Environments, New environment `npm`: required reviewers User, deployment branches "Selected branches" with `main` only.

## What may be here

Only our own descriptions of the ROM. Never: ROMs, saves, extracted or rebuilt files, string tables, screenshots, converted audio, archives, copied guides or wiki pages, `.env.local`. `npm run check` enforces this by file name and content, before each commit (step 3) and on GitHub.

Docs and notes may name extracted files, such as `system/boot.asm`. Say that the reader has to extract them: they exist only in `local/`.

The check cannot recognize everything, such as a paragraph copied from a guide. That stays your responsibility.

## Support

GaiaLabs is free. If you would like to help it along: [GitHub Sponsors](https://github.com/sponsors/GaiaLabsDev), [Patreon](https://www.patreon.com/GaiaLabs) or [Ko-fi](https://ko-fi.com/gaialabs).

## License

[MIT](LICENSE) for GaiaLabs' own work; patches are under MIT No Attribution. Game content belongs to its rights holders and is not covered. Each game has a `NOTICE.md` with the details.
