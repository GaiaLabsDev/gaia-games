# gaia-games

Maps of SNES games for GaiaLabs. A map says what each address of a ROM holds: code, tables, text, graphics, with names and notes. With it, [`@gaialabs/core`](https://github.com/Azarem/gaia-core) turns your ROM into readable files and builds a ROM from them again.

**This repository contains no ROMs and nothing extracted from one.** You need your own copy of each game.

| Game | Folder | Regions |
|---|---|---|
| Brain Lord | [games/brainlord](games/brainlord) | USA, Japan |
| Illusion of Gaia | [games/iog](games/iog) | USA; Japan unfinished |
| Robotrek | [games/robotrek](games/robotrek) | USA; Japan unfinished |
| Romancing SaGa | [games/rs1](games/rs1) | Japan (Rev 1) |
| Soul Blazer | [games/blazer](games/blazer) | USA; Japan unfinished |
| Terranigma | [games/terranigma](games/terranigma) | Europe, Japan |

Questions, ideas or bug reports? Join the [GaiaLabs Discord](https://discord.com/invite/TbeN7YA2F7).

## A game folder

A game is data only, in format version 1. The format is a **draft**: it can still change without a new number.

```text
games/<id>/
  game.json          format, version, SHA-1 of each ROM, credits
  package.json       the npm package, with the same version
  NOTICE.md          what the license covers and what belongs to the rights holders
  regions/<region>/  the map: config, blocks, files, types, ... and names/bankNN.json
  notes/<region>/    blockNotes, partNotes, comments
  patches/<region>/  assembly added by a normal build, and its graphics as *.delta.json
  types/             only for a game that needs code; game.json must declare it
  docs/
```

All addresses are ROM file offsets in decimal. Files that would be empty are left out. [schema/v1](schema/v1) describes every file.

**Regions.** A region with `"extends": "eu"` starts from the `config`, `structs`, `stringTypes`, `fileTypes`, `groups`, `mnemonics` and `copdef` of that region, and its own files replace single entries. Block and part notes are shared the same way, because they go by name; names made from an address, such as `code_0080DF`, are left out. `"own": ["copdef"]` names files that it does not take over. Everything that depends on the addresses of one ROM is never taken over: `blocks`, `files`, `names`, `labels`, `overrides`, `rewrites`, `types`, `transforms`, comments and patches, and in `config` the vectors, `entryPoints` and `allowCrossBank`.

**Renames.** `aliases.json` maps old names to new ones per version, so that mods written for an older map can be updated. Renames since the last version are under `unreleased`.

**Graphics in patches.** An edited font is mostly the font of the game, so it is not stored as it is. `gfx_fonts.bin.delta.json` says which ranges to copy from the files you extracted from your own ROM, and holds only the new bytes; a piece of 16 bytes or more that is in your extract is never stored. This works for graphics, palettes, maps and sprites. `npm run rebuild` puts the files together in `local/<game>/unpacked/<region>/`. To change one, copy it from there to the same place in `local/<game>/patches/<region>/`, edit it, `rebuild` to try it, then `npm run pack <game> <region>`.

**Types of its own.** A game can define value types in `types/index.mjs`, a plain ES module that ships with it and that `game.json` names as `code`. Its default export gets the region and returns the types. The commands here load it by themselves. It may import only other files in `types/`.

## Work on a game

Needs Node 22.18 or later.

1. `npm install`
2. Link the tools. Game folders need a newer `@gaialabs/core` than 1.0.15; until it is on npm, clone and build [gaia-core](https://github.com/Azarem/gaia-core) and [gaia-analysis](https://github.com/Azarem/gaia-analysis) next to this repository and link them (Windows; elsewhere use `ln -s`). Repeat this after each `npm install`, which removes the links.

   ```powershell
   New-Item -ItemType Directory -Force node_modules\@gaialabs
   New-Item -ItemType Junction -Path node_modules\@gaialabs\core -Target ..\gaia-core
   New-Item -ItemType Junction -Path node_modules\@gaialabs\analysis -Target ..\gaia-analysis
   ```

3. Turn on the check before each commit: `git config core.hooksPath .githooks`
4. Create `.env.local` with the paths of your ROMs (without a copier header):

   ```
   TERRANIGMA_EU_ROM=C:/ROMs/Terranigma (Europe).sfc
   TERRANIGMA_JP_ROM=C:/ROMs/Tenchi Souzou (Japan).sfc
   ```

   The names are `<GAME>_<REGION>_ROM`, with the folder names of the game and region: `IOG_US_ROM`, `RS1_JP_ROM`.

| Command | What it does |
|---|---|
| `npm run extract terranigma eu` | Write the ROM as text and files, with address tags |
| `npm test terranigma eu` | Extract, rebuild with everything at its original place, compare with the ROM. Without names: every region whose ROM is set |
| `npm run rebuild terranigma eu` | The normal build, with `patches/` |
| `npm run pack iog us` | Store the edited graphics of `local/iog/patches/us/` in the game folder, as deltas |
| `npm run audit -- --game=terranigma --region=eu` | What is mapped, documented and referenced |
| `npm run names`, `merge`, `blocks` | Change names, notes and blocks from a JSON spec; same options |
| `npm run check` | Refuse files that must not be here, and validate the game folders |

`names`, `merge`, `blocks` and `audit` belong to `@gaialabs/analysis`. Its `AGENTS.md` is the guide, for people and for AI agents.

### Local work

Everything you make while working goes to `local/<game>/`, which Git ignores:

```text
local/terranigma/
  extracted/<region>/  rebuilt/<region>/  unpacked/<region>/    written by the commands above
  patches/<region>/                         graphics you are editing for a patch
  sources/  walkthrough/                    guides you saved, and what you or an AI made from them
  plans/  specs/  reports/  scripts/  artifacts/
```

- Search tools that follow `.ignore` (ripgrep and most AI agents) still find it.
- **Git does not back it up, and `git clean -fdx` deletes it.** To keep it elsewhere, set `GAIA_LOCAL=../gaia-local` in `.env.local`.
- When a finding is certain, move it into the map with `names`, `merge` or `blocks`, in your own words and with its source.

## What may be here

Only our own descriptions of the ROM. Never: ROMs, saves, extracted or rebuilt files, string tables, screenshots, converted audio, archives, copied guides or wiki pages, `.env.local`. `npm run check` enforces this by file name and content, before each commit (step 3) and on GitHub.

Docs and notes may name extracted files, such as `system/boot.asm`. Say that the reader has to extract them: they exist only in `local/`.

The check cannot recognize everything, such as a paragraph copied from a guide. That stays your responsibility.

## License

[MIT](LICENSE) for GaiaLabs' own work; patches are under MIT No Attribution. Game content belongs to its rights holders and is not covered. Each game has a `NOTICE.md` with the details.
