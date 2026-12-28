# Changelog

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
