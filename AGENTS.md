# Working in gaia-games

Rules for AI agents, and for people. You are in the right place if you map a game: name, explain, type or regroup what is in a ROM. To change the tools themselves, go to gaia-kit and read its `AGENTS.md`.

## Start here

1. Run `npm start <game>` before anything else, in every session. It checks the setup, says whether the tools changed, shows the state of the game, and lists what to read. Do each `FIX` it prints first.
2. Read what it lists, in that order. The commands and the guide are the way to work: do not read the source of gaia-kit to find out how to map, and do not write a tool of your own for something a command does.
3. Take the next open item of the plan in `local/<game>/plans/`. If there is no plan, write one first.

## The loop

1. **Change** one kind of thing, with `names`, `merge`, `blocks` or `json` and a spec in `local/<game>/specs/`. Always pass `--game=<id> --region=<region>`, and `--dry-run` first. Read the whole output, also when it exits with 0.
2. **Look:** `npm run gate <game> [<region>]` runs the byte-exact test, the normal build and the checks, and shows with `compare` what the step did to the asm. Read its warnings: "Gate: passed" does not mean there were none. After names from another region or newly typed code, run `npm run audit -- --game=<game> --region=<region> --suspects` too: the byte-exact test cannot see a wrong name.
3. **Commit:** `npm run commit <game> -- "<game> <region>: <what changed>" "Co-Authored-By: ..."`. It runs the gate for every region of the game, commits `games/<game>/` alone, and `local/<game>/` with the same message.
4. **Note** the result in the plan, and take the next item. Do not wait for an answer: a finished step and a progress report are not reasons to stop.

Never use `git add`, `git commit`, `git stash`, `git reset` or `git switch` here. Other agents share this folder and its index, and a commit made by hand has already swept up another game's files, although its author had looked at the index first.

## Your folders

`games/<game>/` and `local/<game>/`. Change nothing else: `schema/`, `scripts/`, other games and gaia-kit belong to others. A tool agent may change the status tag of your requests and add `Kit` lines under them in `local/<game>/plans/requests.md` ("A request" below); nothing else of yours.

## When something is missing or wrong

| What you have | What you do |
|---|---|
| A question about the game | Look in the ROM, the emulator and cited sources. Still open: a neutral name, an open question in the plan, go on |
| A tool that lacks something | Test your premise first (below). Then the hand-edit list, or a request; park the item, go on |
| A tool that misbehaves, or a warning you cannot explain | Write a request with the command, the spec, what you expected and what happened. Do not work around it. Park what depends on it, go on |
| Tools that changed (`npm start` says so) | Read what is new (`npm start` prints it from `CHANGES.md`), run the gate once before your next change. Passes: go on. Fails: a request, park, go on |
| A name or note that is wrong or thin, in a block you work on | Fix it. What you cannot settle now goes into `local/<game>/plans/revisit.md`: the label, what is doubtful, what would settle it |
| A step that fails the gate | Repair it, or take back your own change with the same commands. Never loosen a check |

**Test your premise.** Most requests so far were not needed. Look at the raw bytes, the same place in the other region, and a similar case in this ROM. Is it padding? Is it a mistake in the game itself? Does the [list of existing features](https://github.com/GaiaLabsDev/gaia-kit/blob/main/packages/core/docs/rom-mapping/13-core-changes-and-regression.md#before-you-ask-for-a-feature) have it?

**The hand-edit list.** These have no command, or need one only once: `config.json`, `mnemonics.json`, `byteExact.json` (each entry with its reason in the plan), and single values in `files.json`, `labels.json` and `rewrites.json`. Never by hand: `blocks.json`, names, notes, `types.json`, `overrides.json`, `copdef.json`, `aliases.json`. Never any of them with a script that writes the JSON.

**A request** is an entry in `local/<game>/plans/requests.md`. `npm start` lists the open ones here and in gaia-kit, so User and the agents who work on the tools find them. Its status tag follows the id; write `{open}`, or none:

```markdown
- [ ] R3 {open} `blocks`: cut a part inside a chain
  Case: iog jp, `code_0A1B2C`. Tested: raw bytes, the US twin, a dry run (`local/iog/specs/r3.json`).
  Blocks: plan item 14. Smallest change that would do: ...
```

A tool agent answers in the entry: it changes the tag and adds `Kit (<date>, <status>):` lines under your text, and changes nothing else in `local/<game>/`. That is the one exception to "Your folders". The tags:

| Tag | Means | You |
|---|---|---|
| `{open}` | Not looked at yet | Wait, the item stays parked |
| `{accepted}` | A tool agent will build it | Wait |
| `{needs-user}` | User must decide; the `Kit` line holds the question | Wait |
| `{declined}` | Not needed: the `Kit` line says what to run instead | Try it. It works: tick `[x]`, unpark. It does not: write why under the entry, set `{open}` |
| `{built <branch> <commit>}` | Built, waiting for User to merge | Wait |
| `{released <commit>}` | In the tools you run | Retest |

**When the tools answer your request**, `npm start <game>` lists it under "Built in the tools you run now", with the entry of `CHANGES.md` that answers it. Retest with your Case. It works: tick `[x]` and unpark the plan item. It does not: write what you saw under the entry, set `{open}`, and go on. Only you tick `[x]` on your own requests.

## Stop and ask User only when

- the gate fails, you cannot repair it, and taking back your change does not help;
- a step would lose data, or needs a change outside your folders;
- someone else changed your folders;
- every remaining item is parked.

Say what you tried, what you found, and the one decision you need.

**Only User** pushes, merges, tags, releases (`npm run release`), runs `accept` unless asked to, and decides which build of gaia-kit the agents run. Never write `releases/*.json` or a version number by hand.

## Rules for the map

- **Game folders hold data only.** No ROM content, extracted text, screenshots, audio, plans, reports or scripts. All of that goes to `local/<game>/`.
- **Edit the region where the fact belongs.** A fact that holds for every region goes in the region that the others extend. One that belongs to a single ROM goes in that region.
- **Notes on blocks and routines are shared between regions**, comments are not. Write both in the main region; another region needs its own only where it differs.
- **A name from another region needs the same behavior, not the same position.** A script may list candidates with how sure each one is. Exact matches (the same instructions and constants, only addresses differ) may go in together, through a `names` spec. Read all others one by one.
- **Never invent game facts** (places, people, items, songs). Use the ROM's own text or a cited source, otherwise a neutral name and an open question.
- **A name says what a thing does or holds**, not where it stands in a sequence. How to name and how much to write: [guide 14](https://github.com/GaiaLabsDev/gaia-kit/blob/main/packages/core/docs/rom-mapping/14-naming-notes-docs.md).
- **`pinnedLayout`** may be `true` in the `config.json` of an unfinished region until its pointer tables are mapped, so that it boots. Never set it to make the test pass: the test sets it by itself.
- **Your scripts** live in `local/<game>/scripts/`. They read, or write a spec; they never write the map. Run them with `npm run local <game> <script>` and build paths from `GAIA_LOCAL_DIR`.
- **Graphics, palettes, maps and sprites of a patch** go in as `.delta.json` through `npm run pack`, never as they are and never encoded by hand. That includes assembly with only sprite data (`.sprite.asm`, `spriteset_*.asm`). Put comments of such a file at its top: others are lost.
- **Guides and wikis are copyrighted.** Saved copies and tables made from them stay in `local/`. In the repository write facts in your own words, with a link.
- **Compare the original ROM with a rebuilt one only through `npm test`.** A normal build may place data elsewhere; `layout.json` next to it says where.
