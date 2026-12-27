# Compression

[RS1 code](README.md). Which data the game stores packed, who unpacks it, and how the map rebuilds it.

| Class | Reader | Format | In the map |
|---|---|---|---|
| World maps (12 regions, bank $19) | world_map_decoder | 576 map cells per region: bit planes of the high bytes with run lengths, then the low bytes, one 0 byte after each map | file type WorldMap, core compression `PlaneRLE` |
| Battle backdrop maps (6, $1E:C6B8-$1E:D0F3) | BackdropMapExpand ($09:C16A), for backdrop records whose pattern routine is 0 (BackdropFarExpand) | Always $800 bytes out. A byte below $20 is a literal; any other copies ((bits 0-3) + 1) x 2 bytes from ((byte >> 3) - 2) AND $1E bytes back. No header, no end mark | file type BackdropMap, compression `BackdropLZ` of `types/index.mjs`. The packer works word by word (the longest copy of up to 16 words from 2 to 28 bytes back, the nearest on a tie, else two literal bytes) and gives back the bytes of all six maps |
| Map streams ($16-$17) | MapBuildRun | opcodes that build the field map, not a compression | file type MapStream (Binary) |
| Graphics, palettes, sound | the loaders read so far copy them as they are (DMA, the sound upload); not every loader checked | raw as far as read | Bitmap, Palette, Sound, Music, SoundProgram |

Not checked class by class yet: text (the pools are a byte code read by the text interpreter, see [text-scripts.md](text-scripts.md)), event scripts, and the display engine's own tables.
