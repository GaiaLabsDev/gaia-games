# Compression

[RS1 code](README.md). Which data the game stores packed, who unpacks it, and how the map rebuilds it.

| Class | Reader | Format | In the map |
|---|---|---|---|
| World maps (12 regions, bank $19) | world_map_decoder | 576 map cells per region: bit planes of the high bytes with run lengths, then the low bytes, one 0 byte after each map | file type WorldMap, core compression `PlaneRLE` |
| Battle backdrop maps (6, $1E:C6B8-$1E:D0F3) | BackdropMapExpand ($09:C16A), for backdrop records whose pattern routine is 0 (BackdropFarExpand) | Always $800 bytes out. A byte below $20 is a literal; any other copies ((bits 0-3) + 1) x 2 bytes from ((byte >> 3) - 2) AND $1E bytes back. No header, no end mark | file type BackdropMap, compression `BackdropLZ` of `types/index.mjs`. The packer works word by word (the longest copy of up to 16 words from 2 to 28 bytes back, the nearest on a tie, else two literal bytes) and gives back the bytes of all six maps |
| Map streams ($16-$17) | MapBuildRun | drawing commands that build a field map layer, not a compression (below) | file type MapStream, type Tilemap |
| Graphics, palettes, sound | the loaders read so far copy them as they are (DMA, the sound upload); not every loader checked | raw as far as read | Bitmap, Palette, Sound, Music, SoundProgram |

Not checked class by class yet: text (the pools are a byte code read by the text interpreter, see [text-scripts.md](text-scripts.md)), event scripts, and the display engine's own tables.

## Map streams

Each field map has two streams, one for the layer at $7E:6000 and one for the layer at $7E:2000. Their addresses are the first two words of the map record. An address with bit 15 clear is in bank $16, any other in bank $17. MapBuildRun reads a stream byte by byte up to a 0 byte. In each command byte:

- The high nibble picks the op in map_build_ops: 0 a setting, 1 a point, 2 a line, 3 a rectangle outline, 4 a filled rectangle, 5 a circle, 6 a fill downward, 7 a line from the last end point, 8 to B copies of a rectangle (9, A and B add 1, 2 and 3 to each tile number), C to F blocks of 2x1, 1x2, 2x2 and 4x4 tiles.
- Bits 0-1 pick how each tile is written (map_plot_modes): plain, plain with a record of its place, by the 4x4 pattern of $96, or by the pattern with a record.
- Bit 3: a new start point (x, y) follows. Bit 2: a new tile follows.

Op 0 uses its low nibble instead: 4, 5 and 6 set the tile $94, the second tile $95 and the pattern word $96; 7 and 8 fill the whole layer; 1 skips the next command unless a nibble of storyFlags is in the range that the next byte gives. The notes of the MapOp routines in map_build.asm give the operands of each op.
