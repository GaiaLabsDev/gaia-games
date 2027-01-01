# Changelog

## Unreleased

- Metrics us: analysis 0.12.0 counts the bytes of a lump, a stored file that probably holds several things, as not verified (User decision 2027-01-01); the map did not change
- Metrics jp: analysis 0.12.0 counts the bytes of a lump, a stored file that probably holds several things, as not verified (User decision 2027-01-01); the map did not change

## 0.6.0 (2026-12-29)

The first version as @gaialabs/iog. Before, the map was published as @gaialabs/iog-baserom.

- Version numbers start again under this name and now follow how far the map has come. This version holds everything listed under 1.1.0 below
- Both the US version, Illusion of Gaia, and the Japanese one, Gaia Gensouki, rebuild from the map to the exact original ROM, and nearly all of both is mapped
- About three quarters of the US labels and two thirds of the Japanese ones have names
- The documentation covers every code bank, the COP commands, event flags, the sound engine and the RAM, and `docs/us-jp-differences.md` says what differs between the two versions
- A normal build of the US version applies shared changes: an options menu, a run button, equipment icons, new game plus and more

## 1.1.0 (2026-12-28)

- The Japanese version, Gaia Gensouki, now rebuilds to the exact original ROM. Its code and data are cut and grouped like the US version, and about two thirds of its labels have names
- A new page, `docs/us-jp-differences.md`, describes what differs between the two versions
- In the US version, all 60 sound effect samples are linked to the code that loads them. In both versions the Mode 7 routines are named for what they do, and the revival points of bosses are readable records
- Several tables that ran on into the code behind them now end where they should, in both versions
- **Changed:** about 4,200 labels of the Japanese version have new names, most of them the US ones. `aliases.json` lists the old and new ones. Only 8 changed in the US version
- Needs `@gaialabs/core` 1.0.20 or later

## 1.0.0 (2026-12-24)

Unfinished: jp. The byte-exact test does not pass there yet.

- First release from this repository

## Metrics

### 1.1.0

- Metrics us: the scene-tour trace was redone with the server's warp recipe, which hands back as soon as the player has control; 284 bytes in diamond_mine that the longer first run reached are no longer shown by a trace.
- Metrics jp: the same redo; 8640 bytes in system that the longer first run reached are no longer shown by a trace.
