# Brain Lord documentation

> Paths under `extracted/` are files that exist only on your computer, in `local/brainlord/extracted/us/`, after `npm run extract brainlord us`. Pages also name the reading aids in `local/brainlord/scripts/` (run them with `npm run local brainlord <script>`) and the guide tables in `local/brainlord/walkthrough/`. Git ignores `local/`, so they are not part of this repository: they live on the computer of whoever does the mapping. Commands that run a script start in the root of gaia-games.

What the mapping of the US ROM found out. Everything here was read from the code and data of the ROM or checked in the emulator, unless a page names a guide as its source. Things that are not known are marked as such.

## The ROM

HiROM, FastROM (map mode `$31`), 1.5 MiB in 24 banks `$C0`–`$D7`, 8 KB battery SRAM, licensee `$B4` (Enix). The US ROM has country code 1, the Japanese one 0; otherwise the headers are the same.

The vectors are the same in both ROMs. COP, BRK and ABORT point at `$C0:F700`, a bare `RTI`: unlike the Quintet games, Brain Lord has no COP script commands, and no script interpreter at all ([actor-system.md](code/actor-system.md#no-script-language)). NMI `$C0:F74A`, IRQ `$C0:F701`, reset `$C0:F7FA` ([main-loop.md](code/main-loop.md)).

The direct page stays at `$0000` (one `PHD`/`PLD` pair, no `TCD`). Object code keeps the slot in X, so `LDA $21, X` is a field of the object; the listing names those fields after the slot given by `index` in `regions/us/blocks.json` ([actor-system.md](code/actor-system.md)).

| Banks | What they hold |
|---|---|
| `$C0` | engine, player, menus, item effects; interrupts and main loop at `$F700` |
| `$C1` | palettes, demo inputs, item, character and enemy records, sprite animation and debug menu code |
| `$C2`, `$C3` | code: text engine, windows, shops, arena betting, object helpers, spells, jades, enemies |
| `$C4`–`$C8` | the sound package (driver, samples, songs, effects, upper bank halves) and its upload code; room events, spawn lists, map entries and room headers in `$C5`/`$C6`; item texts, map scrolling and scene loading in `$C8` |
| `$C9`–`$D3` | graphics, read raw; jade data and the staff roll in `$D0`; menu texts and names in `$D2` |
| `$D4` | code: bosses, events, arena fighters, save menu; movement paths and speeds |
| `$D5`, `$D6` | room maps (the only compressed data), metatiles, cell tiles and properties, the Mode 7 map |
| `$D7` | dialogue |

How far the map can be trusted: both regions pass the byte-exact test, and every byte is a file, code, typed data or listed in [unknown-data.md](code/unknown-data.md). Code was found from Mesen2 code/data logs of the attract demo and the start of the game (title, intro, first town), then followed through pointers, handler tables and text routines; 618 routines that no logged run reached were added under strict rules (every path ends in a return or known code). Names were read from the code; most labels inside routines still have generated names. The Japanese map was carried over from the US one by a script and is not yet checked by hand ([us-jp-differences.md](us-jp-differences.md#how-this-was-found)).

## The program

| Page | About |
|---|---|
| [main-loop.md](code/main-loop.md) | start, interrupts, one frame, the display queues, video memory |
| [room-loading.md](code/room-loading.md) | map entries, room headers, load events, triggers, spawn lists, tile sets, uploads |
| [compression.md](code/compression.md) | the run length code of the room maps, the only compressed data |
| [actor-system.md](code/actor-system.md) | objects: slots, fields, movement, hits |
| [object-types.md](code/object-types.md) | what each object type is, enemy records, drops, sprites |
| [items.md](code/items.md) | items, equipment, jades, magic |
| [shops-and-arena.md](code/shops-and-arena.md) | shop lists, the arena |
| [menus.md](code/menus.md) | windows, menus, the field menu |
| [text.md](code/text.md) | text codes, dictionary, where the texts are |
| [unknown-data.md](code/unknown-data.md) | free space, and data nobody reads |
| [saving.md](code/saving.md) | save files, checks, return points |
| [sound.md](code/sound.md) | the sound package, replacing samples and songs |
| [blocks.md](code/blocks.md) | list of all code and data blocks |

## Memory and flags

| Page | About |
|---|---|
| [wram-memory-map.md](wram-memory-map.md) | addresses in work RAM and their names |
| [event-flags.md](event-flags.md) | the 1,024 flags, who sets and tests them (partly generated) |

## The game

| Page | About |
|---|---|
| [areas-and-scenes.md](areas-and-scenes.md) | areas, scenes and how they connect (generated) |
| walkthrough.md | the way through the game (these six pages are in `local/brainlord/walkthrough/`: they are made from copyrighted guides) |
| route-and-systems.md | short route and rules of the game, from the guides |
| places.md | chests, people, texts and enemies by place (generated) |
| item-locations.md | where each thing is found or sold (generated) |
| reference-tables.md | tables of the guides |
| walkthrough-crosswalk.md | guide steps next to scenes and flags |

## The Japanese ROM

| Page | About |
|---|---|
| [us-jp-differences.md](us-jp-differences.md) | what differs between the US and the Japanese ROM |

## Notes in the listing

The extracted files carry notes too: a header for each block, a line above each named routine and comments in the code. They live in `notes/` and are changed only with `npm run merge`.
