# Changelog

## Unreleased

- Metrics us: analysis 0.12.0 counts the bytes of a lump, a stored file that probably holds several things, as not verified (User decision 2027-01-01); the map did not change

## 0.6.0 (2026-12-29)

The first version as @gaialabs/robotrek. Before, the map was published as @gaialabs/robotrek-baserom.

The byte-exact test does not pass yet: jp. The mapping is still in progress there.

- Version numbers start again under this name and now follow how far the map has come. This version holds everything listed under 1.1.0 below
- The US version rebuilds from the map to the exact original ROM, and nearly all of it is mapped
- Enemy stats, item definitions, treasure boxes, map exits, experience levels, growth curves and enemy drops are tables with named fields
- All handlers of the script commands are named after their command, and `docs/cop/index.md` describes the commands
- About a third of the US labels have names
- A normal build of the US version applies shared changes: uncompressed assets, faster music loading, dialog fixes and a boot logo

## 1.1.0 (2026-12-28)

The byte-exact test does not pass yet: jp. The mapping is still in progress there.

- Enemy stats, item definitions, treasure boxes, map exits, experience levels, growth curves and enemy drops of the US version are now tables with named fields, in place of plain numbers
- All 250 handlers of the script commands are named after their command and grouped into 63 families, each with a description
- Many routines have names and notes: the task scheduler, menus, text, map and battle enemy behavior, the Invention Machine and the credits
- Actors are sorted into the scenes they belong to, and all scenes have names
- Several tables that ran on into the code behind them now end where they should
- **Changed:** 554 labels of the US version have new names. `aliases.json` lists the old and new ones, to update a patch written for 1.0.0
- Needs `@gaialabs/core` 1.0.18 or later

## 1.0.0 (2026-12-24)

Unfinished: jp. The byte-exact test does not pass there yet.

- First release from this repository

## Metrics

### 1.1.0

- Metrics us: 30 packed files ran on over the leftover bytes behind their data up to the next 4 KB boundary; those 401 bytes are now filler files of their own, which count as Binary because they are not one value.
- Metrics jp: the enemy drop table of us is now typed as enemy-drop records; its twin in jp is still plain bytes, so those 630 bytes no longer count as verified by the twin until jp is ported.
