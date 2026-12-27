# Changelog

## Unreleased

- Metrics us: documented 37.3 % -> 33.8 %. The 254 packed resources of the map records now have file types that say what they hold (MapTileList, MapBlockSet), so they count as mapped units; they have no notes of their own yet. Mapped 84.4 -> 93.4 %. MapTilePieces is Bitmap: a piece unpacks to four 8x8 4bpp tiles of one 16x16 graphic.
- Metrics us: documented 41.9 % -> 37.3 %. The 6,400 packed BG tile map pieces behind map_tile_table became 78 files of type MapTilePieces, one per run at the end of a bank half; their labels inside Binary counted as documented records of the table and are now places inside files (rewrites). map_tile_table is one table again (variants MapTileRefHigh and MapTileRefLow by bit 6 of the bank byte), so its second half is reached. Mapped 75.3 -> 84.4 % (after the stricter count of the tools), accuracy up.
- Metrics us: documented 47.1 % -> 41.9 %. The sound data that the music lists send to the sound CPU (2,604 uploads in the upper halves of banks $81 and $83-$8A) became 10 files of type SoundUpload; their 2,565 labels inside Binary counted as documented records of the music lists and are now places inside files (rewrites). Mapped 67.0 -> 75.3 %, accuracy 47.0 -> 52.9 %.
- Metrics us: 11 bytes that handler tables name (opcode and mode handlers) were typed Code, but are $DB filler that would run as STP; now Binary, named and noted. Mapped drops by 11 bytes.
- Metrics us: accuracy 41.9 % -> 9.6 %, 645,815 bytes disputed. The 11,118 one-tile sprite files became 26 bank files whose codec needs the ROM to unpack (which tile is packed is only in the sprite directory). Extraction gives it the ROM, `metrics` does not, so it reports every bank as disputed. The bytes and the byte-exact test are unchanged. Request evermore-R9.
