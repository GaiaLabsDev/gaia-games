# Changelog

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
