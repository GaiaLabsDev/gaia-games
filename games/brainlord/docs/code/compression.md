# Compression

Part of [How the program works](README.md).

Only the 49 room layer maps are compressed. Graphics, tile sets, palettes and sound are stored as they are; text uses a word dictionary ([text.md](text.md)).

## Room maps (`WordRLE`)

Reader: `MapRead` (`$C8:D055`), one cell per call. Callers: `MapUnpackLayer1` (layer 1), `MapUnpackLayer2` (layer 2).

| Bits of a word (little-endian) | Meaning |
|---|---|
| 0–8 | metatile id |
| 9–15 | how many more times it is repeated (0–127) |

There is no header and no end mark: the game stops after 64 × 64 = 4,096 cells. All 49 maps end exactly there, and all are packed with the longest possible run, 128 cells at most.

Example: `$0401` = id 1, 2 more times = three cells `$0001`.

gaia-core packs and unpacks them (`src/compression/WordRLE.ts`), chosen in `regions/us/fileTypes.json` by `"compression": "WordRLE"` of the type `RoomMap`. An extracted `.rmap` file is 8,192 bytes: 64 rows of 64 words, each a metatile id. A changed map may pack to another size; it is then placed in free space, and the room header follows because it refers to the file by name.

## See also

- [room-loading.md](room-loading.md): where the room maps are loaded
