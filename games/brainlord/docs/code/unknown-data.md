# Data nobody reads, or not worked out

Part of [How the program works](README.md).

What is still `Binary` in `regions/us/blocks.json` without a known purpose, or typed but without a reader. Everything else that is `Binary` is read by code whose name says what it is (cell palettes, arena moves, a blank tile).

## Free space

Only zeros; the code never reads it. Room for additions. The ranges between blocks belong to no block: the byte-exact test writes them as they were, and the normal build packs other data into them.

| Address | Bytes | Where |
|---|---|---|
| `$C0:C863` | 11,933 | between blocks |
| `$C1:953D` | 2,755 | between blocks |
| `$C1:F900` | 1,792 | between blocks |
| `$C2:FE7A` | 390 | between blocks |
| `$C3:EE3C` | 4,548 | between blocks |
| `$C5:7D1B` | 741 | between blocks |
| `$C6:78A0` | 1,888 | between blocks |
| `$C8:AB72` | 3,214 | between blocks |
| `$C8:BA6C` | 1,428 | in `sound_manager` |
| `$C8:F9F0` | 1,552 | between blocks |
| `$D0:FE34` | 460 | between blocks |
| `$D2:FCAD` | 851 | between blocks |
| `$D4:F7F4` | 2,060 | between blocks |
| `$D5:F64B` | 2,485 | between blocks |
| `$D6:F881` | 1,919 | between blocks |
| `$D7:FACA` | 1,334 | in `dialogue_b` |

## Data without a reader

No instruction with this address was found, and no logged play read it. A Mesen2 read watch on 2026-12-25 (US, from power-on through the title, intro, first town, menus and 20,000 frames of random play; its control on `$CA`–`$CB` counted 49,152 reads) saw no read of `$C1:2000`, `$C1:4400` or `$CB:D800`. A second watch on 2026-12-25 warped to every 31st map entry (25 rooms from the first to the last record, walking and talking 500 frames in each), with the palette table `$C1:0000` as control (2,688 reads), and also watched the `$41` mirror: again no read of the three pieces. Bosses that need a fight to start were not reached.

| Address | Bytes | What it looks like |
|---|---|---|
| `$C1:2000` | 1,024 | words 0, 4, 8, … `$18C`, then the same with `$6000` added: tile numbers |
| `$C1:4400` | 3,072 | the same table again; the last 2,048 bytes are zeros |
| `$CB:D800` | 1,024 | between two graphics files, looks like tiles |
| `$C4:8002` | 16 | the text "dboot ver1.03r" |
| `$C8:B848` | 30 | the text "sndmnger (c)1993 OPUS corp." |
| `$C0:FF28` | 136 | zeros in front of the header |
| `$C6:4F82`, `$C6:5758` | 55 each | two room headers that no map entry has, with their palette lists |

Read on 2026-12-26: `$C6:6365` is `room_buffer_routine_sets`, two records for room header +48 that no room uses ([room-loading.md](room-loading.md)); `$C8:CC59` is the first 4 bytes of the uncalled routine `MapRandomCellChange`.

## Pieces of one to four bytes

Zeros behind the end of a list (`$C1:ADA9`, `$D4:9ECC`, `$D4:9FB1`, `$D4:A07A`, `$D4:A133`, `$D4:A207`), `$C0:058C` (two zeros in front of `title_logo_zoom_scales`), `$C6:6079` and `$C6:60FB` (a `tile_anim_loop` entry behind the `tile_anim_end` of a list, never reached). Each has a part note on what reads it.

The instructions that cross a 32 KB page (`$C0:7FFF`, `$C2:7FFF`, `$C3:7FFF`) are code: their blocks are `crossPage`.

## See also

- [blocks.md](blocks.md): all blocks
- [main-loop.md](main-loop.md#banks): which blocks may move
