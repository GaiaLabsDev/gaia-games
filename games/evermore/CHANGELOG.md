# Changelog

## Unreleased

- Metrics us: analysis 0.12.0 counts the bytes of a lump, a stored file that probably holds several things, as not verified (User decision 2027-01-01); the map did not change

## 0.5.0 (2026-12-29)

Reached M5 Typed in us.

- The US ROM rebuilds from the map to the exact original, and nearly all of it is mapped: code, event and object scripts, texts, map data, sprites, fonts, palettes and sound data
- Each of the 127 maps has its layers, block sets and tile lists as files of their own, and `docs/scenes.md` names the place of each scene
- Weapons, armor, characters, experience and stat curves and alchemy formulas are tables with named fields
- Most labels still have neutral names. `docs/sources.md` lists the pages and tools used as a reference

## Metrics

### 0.5.0

- Metrics us: documented 33.5 % -> 33.2 %. Bank $82's sound uploads are the file sound_uploads_82 (R15 fixed in the tools), chained with $81 and $83-$8A; the 45 labels inside counted as documented records. Mapped 94.5 -> 95.5 %.
- Metrics us: documented 33.5 % -> 33.4 %, accuracy 86.1 % -> 86.0 %. The two text fonts at $C4:0000 and $C4:0C82 are files of type Font (read from code_0C9DAF and the glyph drawer code_0CA5A2) without notes yet; the second is picked by the offset $0C82 in binary_0CE6E6, a number until R14, so nothing refers to it yet. Mapped 94.1 -> 94.3 %.
- Metrics us: documented 33.6 % -> 33.5 %. Three packed resources of the title sequence (code_00B406) now count as mapped files (PackedBitmap, PackedTilemap) and have no notes yet. Mapped 93.8 -> 94.1 %.
- Metrics us: documented 33.8 % -> 33.6 %. Three more runs of map tile pieces became MapTilePieces files ($98:496B-$98:8000, $91:CF13-$91:D000, $91:FE88-$92:0000); the 166 labels inside them counted as documented records. Mapped 93.4 -> 93.8 %.
- Metrics us: documented 37.3 % -> 33.8 %. The 254 packed resources of the map records now have file types that say what they hold (MapTileList, MapBlockSet), so they count as mapped units; they have no notes of their own yet. Mapped 84.4 -> 93.4 %. MapTilePieces is Bitmap: a piece unpacks to four 8x8 4bpp tiles of one 16x16 graphic.
- Metrics us: documented 41.9 % -> 37.3 %. The 6,400 packed BG tile map pieces behind map_tile_table became 78 files of type MapTilePieces, one per run at the end of a bank half; their labels inside Binary counted as documented records of the table and are now places inside files (rewrites). map_tile_table is one table again (variants MapTileRefHigh and MapTileRefLow by bit 6 of the bank byte), so its second half is reached. Mapped 75.3 -> 84.4 % (after the stricter count of the tools), accuracy up.
- Metrics us: documented 47.1 % -> 41.9 %. The sound data that the music lists send to the sound CPU (2,604 uploads in the upper halves of banks $81 and $83-$8A) became 10 files of type SoundUpload; their 2,565 labels inside Binary counted as documented records of the music lists and are now places inside files (rewrites). Mapped 67.0 -> 75.3 %, accuracy 47.0 -> 52.9 %.
- Metrics us: 11 bytes that handler tables name (opcode and mode handlers) were typed Code, but are $DB filler that would run as STP; now Binary, named and noted. Mapped drops by 11 bytes.
- Metrics us: accuracy 41.9 % -> 9.6 %, 645,815 bytes disputed. The 11,118 one-tile sprite files became 26 bank files whose codec needs the ROM to unpack (which tile is packed is only in the sprite directory). Extraction gives it the ROM, `metrics` does not, so it reports every bank as disputed. The bytes and the byte-exact test are unchanged. Request evermore-R9.
