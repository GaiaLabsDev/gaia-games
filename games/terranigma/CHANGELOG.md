# Changelog

## Unreleased

- Metrics eu: analysis 0.12.0 counts the bytes of a lump, a stored file that probably holds several things, as not verified (User decision 2027-01-01); the map did not change

## 0.6.0 (2026-12-29)

The first version as @gaialabs/terranigma. Before, the map was published as @gaialabs/terranigma-baserom.

- Version numbers start again under this name and now follow how far the map has come. This version holds everything listed under 0.3.0 below
- Most of the European version is mapped: code, actor scripts, dialogs and other texts, tables, graphics, music and samples, and it rebuilds from the map to the exact original ROM
- About 2,300 texts can be read as text, and 128 of the 233 script commands have names that say what they do
- Packed graphics, tile maps, palettes, music and all 57 sound samples are files of their own, unpacked with a codec for the game's own compression
- Most labels still have neutral names. The Japanese version, Tenchi Souzou, has only its header mapped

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
