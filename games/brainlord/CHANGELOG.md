# Changelog

## Unreleased

- Metrics us: analysis 0.12.0 counts the bytes of a lump, a stored file that probably holds several things, as not verified (User decision 2027-01-01); the map did not change
- Metrics jp: analysis 0.12.0 counts the bytes of a lump, a stored file that probably holds several things, as not verified (User decision 2027-01-01); the map did not change

## 0.6.0 (2026-12-29)

Reached M6 Linked in us and P1 Ported in jp.

- Both the US version and the Japanese original rebuild from the map to the exact original ROM, and nearly all of each is mapped
- Code, texts, graphics, room maps, 32 songs, 77 sound effects and 54 sound samples are mapped in both versions
- Items, characters, enemies, shops, jades and room headers are tables with named fields
- About seven in ten labels of the US version have names, and most of its routines and tables have a note that says what they do
- The Japanese map follows the US one, and more than half of its labels have names
- The documentation explains the main loop, rooms and their compression, objects, items, shops and the arena, menus, text, saving, sound, event flags, RAM, and what differs between the two versions
