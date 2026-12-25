# How the program works

Back to [the documentation](../README.md). These pages explain the systems of the game from its code: what each one does in the game, what starts it and how it connects to the others. The listing itself, with a note on every block and named routine, comes from `npm run extract brainlord us`.

## How the pages fit together

The main loop ([main-loop.md](main-loop.md)) runs one frame at a time: it reads the pad, runs the objects and queues what video memory needs for the next interrupt. A scene change loads a room ([room-loading.md](room-loading.md)): its map, decompressed from the only compressed data in the ROM ([compression.md](compression.md)), its tiles, its load events and triggers, and the spawn lists whose records start objects.

Everything that moves is an object ([actor-system.md](actor-system.md)). The object type in a spawn record picks its handler; [object-types.md](object-types.md) lists the types, the enemy records and the drops. The player is an object too, and the things it carries, equips and casts are on [items.md](items.md).

Texts ([text.md](text.md)) run as a small byte code with function codes that call routines: a shop, the arena ([shops-and-arena.md](shops-and-arena.md)), a movement list for people, the inn and saving ([saving.md](saving.md)). Menus and windows ([menus.md](menus.md)) open from the field or from a text. Sound ([sound.md](sound.md)) is a package uploaded to the sound processor, driven by a queue of commands.

[blocks.md](blocks.md) lists every block of code and data with its page; [unknown-data.md](unknown-data.md) lists what is still not worked out.

## Pages

| Page | About |
|---|---|
| [main-loop.md](main-loop.md) | start, interrupts, one frame, the display queues, video memory, banks |
| [room-loading.md](room-loading.md) | map entries, room headers, load events, triggers, spawn lists, tile sets, uploads |
| [compression.md](compression.md) | the run length code of the room maps |
| [actor-system.md](actor-system.md) | objects: slots, fields, movement, hits |
| [object-types.md](object-types.md) | what each object type is, enemy records, drops, sprites |
| [items.md](items.md) | items, equipment, jades, magic |
| [shops-and-arena.md](shops-and-arena.md) | shop lists, the arena |
| [menus.md](menus.md) | windows, menus, the field menu |
| [text.md](text.md) | text codes, dictionary, where the texts are |
| [saving.md](saving.md) | save files, checks, return points |
| [sound.md](sound.md) | the sound package, replacing samples and songs |
| [blocks.md](blocks.md) | list of all code and data blocks |
| [unknown-data.md](unknown-data.md) | free space, and data nobody reads |

## Shared by all pages

- Work RAM: [wram-memory-map.md](../wram-memory-map.md) names every known address; the fields of an object slot are on [actor-system.md](actor-system.md).
- Banks: the code uses the `$C0`–`$D7` mirror; how bank numbers are written and which blocks may move is in [main-loop.md](main-loop.md#banks).
- Flags: the 1,024 game flags and who sets and tests them are in [event-flags.md](../event-flags.md).
