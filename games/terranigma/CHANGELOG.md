# Changelog

## 0.3.0 (2026-12-28)

- The European version is no longer a skeleton: most of its ROM is now split into code, scripts, texts, tables and files. Most labels still have neutral names, and naming them has begun
- About 2,300 texts can be read as text: dialogs, item names and descriptions, shops, menus and the staff credits
- 128 of the 233 script commands have names that say what they do, such as `GiveItem`, `SpendGems` or `BranchIfPlayerNear`
- Enemy data, level stats, doors, tile triggers, actor spawns, palette and tile animations are tables with named fields
- Packed graphics, tile maps, palettes, Mode 7 maps, music, the sound driver and all 57 sound samples are files of their own, unpacked with a codec for the game's own compression
- **Changed:** 1,774 labels have new names. `aliases.json` lists the old and new ones
- Needs `@gaialabs/core` 1.0.18 or later
- The Japanese version has only its header mapped, as before

## 0.2.0 (2026-12-24)

- First release from this repository
