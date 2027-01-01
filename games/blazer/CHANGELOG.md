# Changelog

## Unreleased

- Metrics us: analysis 0.12.0 counts the bytes of a lump, a stored file that probably holds several things, as not verified (User decision 2027-01-01); the map did not change
- Metrics jp: analysis 0.12.0 counts the bytes of a lump, a stored file that probably holds several things, as not verified (User decision 2027-01-01); the map did not change

## 0.8.0 (2026-12-29)

The first version as @gaialabs/blazer. Before, the map was published as @gaialabs/blazer-baserom.

- Version numbers start again under this name and now follow how far the map has come. This version holds everything listed under 1.1.0 below
- Both the US version, Soul Blazer, and the Japanese one, Soul Blader, rebuild from the map to the exact original ROM
- In the US version nearly every routine, table, text and asset file has a name of its own and a note that says what it does
- The documentation describes the code, the COP commands, the worlds, the sound engine and the RAM
- In the Japanese version nearly all of the ROM is mapped, and about a third of the labels have names

## 1.1.0 (2026-12-28)

- The US version is documented from end to end: nearly every routine, table, text and asset file has a name of its own and a note that says what it does, and longer routines have comments
- The Japanese version, Soul Blader, now rebuilds to the exact original ROM. Its code is sorted into the same blocks as the US version, and about a third of its labels have names
- The Japanese version can be rebuilt with code and data moved to new places, so patches can make things longer there too
- Graphics are named after the scenes that load them, songs after their track number, and texts after who says them or what they say
- **Changed:** about 4,200 labels of the US version and 2,100 of the Japanese one have new names. `aliases.json` of each region lists the old and new ones, to update a patch written for 1.0.0
- Needs `@gaialabs/core` 1.0.18 or later

## 1.0.0 (2026-12-24)

Unfinished: jp. The byte-exact test does not pass there yet.

- First release from this repository
