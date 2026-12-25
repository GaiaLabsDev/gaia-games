# Working in gaia-games

Rules for AI agents, and for people. Read [README.md](README.md) first for the layout and commands, then `node_modules/@gaialabs/analysis/AGENTS.md` for the mapping tools and their spec formats. If `local/<game>/plans/` exists, it holds the plan and the state of the work.

- **Game folders hold data only.** No ROM content, extracted text, screenshots, audio, plans, reports or scripts. All of that goes to `local/<game>/`. Run `npm run check` before you say you are done.
- **Names, notes and blocks change only through `names`, `merge` and `blocks`**, with `--dry-run` first. Always pass `--game=<id> --region=<region>`. These commands also record renames in `aliases.json`. If a command cannot do what is needed, stop and describe what is missing.
- **After each step run the gate:** `npm run gate <game> <region>` (the byte-exact test must pass, the normal build must build, `merge --check`, `names --check` and `check` must pass; it shows `compare`). Never set `pinnedLayout` to make the test pass.
- **Types, M/X overrides and COP definitions** change through `blocks` too (`types`, `overrides`, `copdef` operations), never with a script that writes the JSON.
- **Your scripts** live in `local/<game>/scripts/`; run them with `npm run local <game> <script>` and build paths from `GAIA_LOCAL_DIR`. If `local/<game>/` is a Git repository, commit there after each step.
- **Look at the effect:** `npm run compare <game> <region>` shows what a change does to the asm. Report it. Only User runs `accept`, unless asked to; if there is no accepted extract yet, say so.
- **Edit `regions/<region>/` where the fact belongs.** A fact that holds for every region goes in the region that the others extend. One that belongs to a single ROM goes in that region.
- **Graphics, palettes, maps and sprites of a patch** go in as `.delta.json` through `npm run pack`, never as they are and never encoded by hand. That includes assembly with only sprite data (`.sprite.asm`, `spriteset_*.asm`). Put comments of such a file at its top: others are lost.
- **Notes on blocks and routines are shared between regions**, comments are not. Write both in the main region; another region needs its own only where it differs.
- **Never invent game facts** (places, people, items, songs). Use the ROM's own text or a cited source, otherwise a neutral name and an open question in `local/<game>/plans/`.
- **Guides and wikis are copyrighted.** Saved copies and tables made from them stay in `local/`. In the repository write facts in your own words, with a link.
- **Compare the original ROM with a rebuilt one only through `npm test`.** A normal build may place data elsewhere; `layout.json` next to it says where.
- `game.json` and `package.json` carry the same version. Only `npm run release` raises it, and only User runs that. Never write or edit `releases/*.json` by hand.
- Agents do not commit, push or publish unless User asks.
