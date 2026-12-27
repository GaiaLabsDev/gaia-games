# Room loading (map entry records and room headers)

Part of [How the program works](README.md).

Status: read from the code 2026-12-21 (`RoomLoad`, `$C8:C000`); map entry +0 and +5 on 2026-12-25. Analysis script: `local/brainlord/scripts/walk-map-entries.mjs` (the room maps themselves are extracted unpacked, see [Layer map compression](#layer-map-compression-wordrle)).

## Scene change

A scene change is requested by writing a 24-bit pointer to a **map entry record** into `$03A8`–`$03AA` and setting `$03AC` = 1. Exit objects do this from their exit record (7 bytes: x, y, w, h, then the destination entry pointer at +4; `SceneChangeFromRecord`). `GameSceneRun` sees `$03AC`, `GameSceneReload` sends slot `$0400` back to `GameSceneLoad`, which calls the room loader `RoomLoad`.

## Map entry record (23 bytes, bank `$C6`)

793 records: `$C6:06A0` + 23·n (n = 0…748), `$C6:57E1` + 23·n (n = 0…39), `$C6:6535`, `$C6:654C`, `$C6:65A2`, `$C6:65F8`. Each is one way into a room (a door, stair or warp arrival point).

| Offset | Size | Stored in | Meaning |
|---|---|---|---|
| +0 | 1 | `$0399` `arrival_direction` | the way the player faces on arrival: 0 up, 1 right, 2 down, 3 left (`PlayerStart`; only 0–3 occur) |
| +1 | 2 | `$0152`, `$0154` | start X |
| +3 | 2 | `$0158`, `$015A` | start Y |
| +5 | 3 | `$03A5` `map_entry_fall` | map entry to go to when the player falls through the floor (`PlayerFallingStep` → `FallSceneChangeStart`), unless a trigger of type `$21` at the player's cell gives its own (record +4); bank `$C6` (602 distinct) |
| +8 | 3 | | room header pointer, bank `$C6` (64 distinct rooms) |
| +11 | 3 | `$018E` | object spawn list, bank `$C5` (280 distinct), read by `SpawnListLoad` (see Spawn lists) |
| +14 | 3 | `$B6` | tile-trigger list, bank `$C5` (41 distinct): 7-byte records ending with `$FFFF`; word 0 = tile position (compared with `$76 & $FEFC`), byte 2 = type, an index into the handler table `$C5:1287` (3-byte code pointers; types 0–51 seen) (`TriggerFindStep`, `TriggerFindType`) |
| +17 | 3 | `$B9` | room-load event list, bank `$C5` (328 distinct): 7-byte records ending with `$FFFF`; byte 2 = type, an index into the handler table `$C5:11C4` (types 0–62 seen), each handler called with X = `$0880` at load (`RoomEventsRun`) |
| +20 | 1 | `$03B3`–`$03B6` | flags: bit 0 no magic (the charge does not start, `PlayerMagicCharge`; all 42 entries of `castle_3` and `castle_3_b`); bit 1 stored in `$03B3`, never read; bit 2 the X-Ray Glasses (item `$11`, "See a floor of the Dungeon") answer "You can't use it here!" (`ItemUse`; towns, fields and houses); bit 3 changes how the cells that push the player work (`PlayerPushCell`): with it, the push only centres them on the cell. Not set in 11 entries |
| +21 | 2 | `$038F` | music track; `$FFFF` = keep the current one (`MusicPlay` plays it) |

## Room header (55 bytes, bank `$C6`)

64 room headers are reached from the 793 entries.

| Offset | Size | Stored in | Meaning |
|---|---|---|---|
| +0 | 3 | `$D2` | layer 1 map (RLE, below), banks `$D5`/`$D6` |
| +3 | 3 | `$D5` | layer 1 metatiles: 4 cell-type words per metatile (8 bytes; the 2 × 2 cells of a 16 × 16 metatile) |
| +6 | 3 | `$D8` | layer 1 cell tiles: one BG tilemap word per cell type (written to VRAM by `MapDrawCell`/`MapDrawCellNow`) |
| +9 | 3 | `$DB` | layer 2 map (RLE) |
| +12 | 3 | `$DE` | layer 2 metatiles |
| +15 | 3 | `$E1` | layer 2 cell tiles |
| +18 | 12 | | 4 graphics pointers (banks `$CA`–`$D2`), each DMA'd raw, $2000 bytes, to VRAM words `$0000`, `$1000`, `$2000`, `$3000` (`UploadRoomGraphics` / `UploadRoomGraphicsFile`); 47 distinct, windows overlap |
| +30 | 3 | `$B3` | layer 1 cell properties: one byte per cell type (the field code reads `[$B3]` with the cell type found in the WRAM grid `[$BC]`; low nibble 8 and bits `$8F` ≥ 2 are tested, e.g. `PlayerPushCell`) |
| +33 | 3 | | background palette list, bank `$C6`: 8 bytes, one palette id per CGRAM slot (`PalettesSetBg` → `PaletteSet` queues them; `PaletteUpdateBg` copies palette id × 32 bytes from `$C1:0000`; sprite palettes use `$C1:2400`, `PaletteUpdateSprite`) |
| +36 | 3 | | room init code, bank `$C8` (called through `JumpIndirect82`) |
| +39 | 3 | | optional list of animated background tiles (`tile_anim`, bank `$C6`), started by `TileAnimStart`; see Animated tiles |
| +42 | 3 | | optional routine run after loading. Only `ShowConnectedCells` is used, in 46 headers, all dungeons: a flood fill from the arrival point over the cells; every cell not connected to it is blanked, so only the room the player is in appears, although the map holds the whole floor |
| +45 | 3 | `$0E80` | handler of object slot `$0E80`, bank `$C8` |
| +48 | 3 | | optional pointer, 0 in all 64 headers. When set, `RoomLoad` calls `RoomBufferRoutinesStart`: the record starts with a pointer to `$800` bytes that are copied to `$7E:9800`, and `RoomBufferRoutinesObject` then calls, each frame without a tile pause or a sprite upload, the routines named by the next pointers of the record with targets `$7E:9800`, `$9840`, `$9C00` …; read from the code, never seen running. Two such records exist, `room_buffer_routine_sets` (struct `room_buffer_routines`: source, four routines, VRAM word), with the four `TileWords…`/`TileBits…` routines of `map_tile_effects`; no header points to them |
| +51 | 1 | `$03B0`–`$03B2` | flags: bit 0 skips `CellTimersStart2`, bit 2 skips `CellTimersStart1` |
| +52 | 3 | `$0191` | door list (`door_list`): Word cell, Word new cell, Word sound (`$FFFF` = none), ended by `$FFFF`. When the player walks into such a cell it is replaced and the sound plays (`DoorCheck`). 5 lists with 58 doors, all with sound `$3B`; the dungeons share an empty list |

## Structs

`regions/us/structs.json` types these records, so their pointers are labels in the extracted source:

| Struct | Where | Layout |
|---|---|---|
| `map_entry` | `$C6`, 793 records | Byte, Word X, Word Y, `@map_entry` (+5), `@room_header`, `@spawn_list` (+11), `@trigger_list` (+14), `@event_list` (+17), Byte flags, Word music |
| `room_header` | `$C6`, 64 records | 11 `@Binary` (maps, tile sets, graphics, cell properties), `@palette_list`, `@Code` init, `@tile_anim` (+39), `@Code` optional routine (+42), `@Code` slot handler, 3 zero bytes, Byte flags, `@door_list` (+52) |
| `palette_list` | `$C6` | 8 palette ID bytes |
| `spawn_list` | `$C5` | 6-byte records (tile X, tile Y, object type, drop, flags, id), end word `$FFFF`; see Spawn lists |
| `trigger_list`, `event_list` | `$C5` | 7-byte records: Word tile position, then a body (`trigger_body` / `event_body`) whose first byte is the type; end word `$FFFF` |

Record type byte → handler: tile triggers through the table at `$C5:1287`, load events through `$C5:11C4` (3-byte long pointers; `RoomRecordNothing` is the shared empty handler). The body is a discriminated struct, typed per type where the argument is a pointer:

| Type | List | Body after the type byte | What the handler does |
|---|---|---|---|
| `03` `trigger_scene_change` | trigger | Byte, `@map_entry` | `SceneChangeTrigger` → `TriggerStartSceneChange` puts `SceneChangeFromRecord` in slot `$0F00`, which copies body +4 to `$03A8` and sets `$03AC`. 514 records |
| `04` | trigger | Byte, `@map_entry` | `OpenDoorTrigger`: plays sound `$30`, steps through the tile changes of the list `$C5:56F2`[argument] (3-byte pointers), then the scene change |
| `05` | trigger | Byte, `@map_entry` | `LockedDoorTrigger`: scene change if flag 500 + argument is set, otherwise `$A9` = `$0204` |
| `19` | trigger | Byte, `@map_entry` | `FlagTileStepTrigger`: as `05`, with the flag number read from the byte table `$C5:5D12` (argument × 2), then like `04` |
| `0B` `23` | trigger | Byte, `@map_entry` | `SwitchDoorTrigger`, `OnceSwitchDoorTrigger`: scene change if `$80` = 0, otherwise `$A9` = `$0205` / `$0204` (`$80` is the search mode: 0 the player stands on the cell, `TriggerFindAt`; `$FFFF` the player walks against the cell ahead, `TriggerFindStep`; 1 the X button is pressed facing it, `TriggerFindType`) |
| `2D` | trigger | Byte, `@map_entry` | `TileStepTrigger`: `$80` = 0 scene change, `$FFFF` sets `$A9` = `$0204`, 1 spawns an object |
| `25` | trigger | Byte, `@map_entry` | `QuakeSceneChange`: once (`$08F3`), waits `$40` frames in slot `$0F00`, then the scene change |
| `33` | trigger | Byte, `@map_entry` | `QuakeSceneChangeIfFlag`: as `25`, only if flag argument is set |
| `21` | trigger | Byte, `@map_entry` | the shared empty handler: 5 records, no effect |
| `02` | trigger | Byte, `@Binary` | 125 records, all pointing into the `$D7` text bank (`TextTrigger`, not read yet) |
| `05` | event | Byte, `@map_entry` | `ShowOpenDoor`: only if flag 500 + argument is set; reads the list `$C5:5759`[argument] |
| `0B` `19` `23` | event | Byte, `@map_entry` | spawn an object that keeps the record pointer in +`$60` |
| `33` | event | Byte, `@map_entry` | `SpriteIfFlag`: spawns an object if flag argument is set |
| `2E` `event_set_flag` | event | Byte, Word flag, Byte | `RoomFlagSet`: `FlagSet` |
| `2F` `event_music_unless_flag`, `30` `event_music_if_flag` | event | Byte flag, Word music, Byte | `MusicUnlessFlag`, `MusicIfFlag`: if the flag is clear / set, changes the music (`$038F`, `$038C`, `MusicPlay`), the same word as map entry +21 |
| `38` `event_spawn_list_if_flag` | event | Byte flag, `@spawn_list` | `SpawnListIfFlag`: if the flag is set, replaces the room's spawn list (`$018E`). 2 records |
| `3E` | event | five raw bytes | `RoomLoadWait`: waits argument × 64 frames of the counter `$033C` |
| `0F` `1A` | event | Byte, Word flag, Byte | `FloorItem`, `FloorAccessory`: spawn an object unless the flag is set |
| `06` `event_person` | event | Byte direction, Byte person number, Word | `PersonEvent`: spawns a person; the number selects text and look ([text.md](text.md)). 200 records |
| `1D` `29` `0E` `18` | event | Byte, `@Text` | a text; zero in most `0E` and `18` records |
| `02` | trigger | Byte, `@Text` | a text (signs, books). 125 records |

Player action `$0204` shows `text_it_is_locked` ("It is locked.") and `$0205` shows `text_chest_is_locked`: the high byte picks text table 2 of `text_tables_050007`, the low byte the entry (`MenuFieldTalkStart`).

Other types keep five raw bytes (`trigger_body`, `event_body`). Trigger type `2C` (20 records) has the empty handler in the trigger table.

In the ROM the end of a list is a full record, not only the word `$FFFF`: 7 bytes (`FFFF 000000`…) for triggers and events, 6 bytes of `$FF` for spawn lists. The bytes after the word belong to the list: `event_list < [ event < … > … ], #FF, #FF, #00, #00, #00 >`, and `spawn_list`, `trigger_list`, `door_list` in the same way. A pointer to a later record of a list is written as the list + offset. A few lists between them are complete but no map entry names them.

When spawns appear: `SpawnListLoad` copies the list to `$7E:81D8` (at most `$700` bytes) with one more byte per record for its state. Every frame the records are compared with the screen: a record whose tile lies in the visible part, plus one tile around it, is spawned through the handler table and its state bit `$80` is set, so it does not spawn twice.

- id (+5) not 0 and flag 700 + id set: with bit `$80` in the flags byte (+4) the record does not spawn any more; without it, it does.
- A killed enemy is deleted without clearing its state bit (`EnemyDie`, `EnemyDropsDelete`), so it stays away until the list is copied again, that is, until the room is loaded again.
- An object far off the screen is removed (`ObjectDespawnFar`), unless bit `$40` of the flags byte is set. This way out clears the state bit (`EnemyLeave`, `SpawnRecordReopen`), so the object is there again when the player comes back.
- Load event `38` can put another list in place of the room's list if a flag is set; the arena builds its own from the two fighters.
- There are no random encounters and no formation tables: these lists, the timed spawns of event handlers and the arena are the only sources.

Entry +5 usually points at the entry itself. Both handler tables have 65 entries and are typed `@Code`.

### Tile changes

Doors and the like open in steps. The argument of a record picks a list of words, each the offset of an 8-byte metatile in the room's set (`$D5`); `MapSetBlock` copies that metatile into the map at the record's position. A list ends with 0.

| Table | Entries | Read by |
|---|---|---|
| `tile_steps_table_0556F2` | 17 pointers | trigger `04` |
| `tile_steps_table_055759` | 64 pointers | trigger and event `05`; the event shows the last step at once |
| `tile_steps_table_055889`, `0558B9`, `0558E9` | 8, 8, 2 pointers | `$C2:8A35`, `$C2:89C9`, `$C2:7889` |
| `flag_tile_steps` + `tile_step_sequences` | 8 pairs (flag, list), 10 pointers | trigger and event `19` |
| `tile_words_055839` – `055879` | 5 × 8 single words | `055879`: `$C2:882B`, `$C2:891A` |

`tile_rotation_blocks` (4 records: address, video memory address) is for moving tiles: `TileGfxRotate4` and `TileGfxRotate2` copy 64 tiles out of a room graphics file to `$7E:3980`, shift their bits a little each time and send them to video memory.

## Spawn lists

`SpawnListLoad` copies the list at `$018E` to WRAM `$7E:81D8` and inserts a run-time byte before the last one (7 bytes per record there). `ListLoadRecords` then looks at every record against the camera (`$0152`, `$0158`, in 16-pixel tiles) and spawns the ones in view.

| Offset | Meaning | Evidence |
|---|---|---|
| +0 | tile X | compared with `$0152` / 16 |
| +1 | tile Y | compared with `$0158` / 16 |
| +2 | object type | index into the handler table `$C1:6E01` (`spawn_handlers_016E01`, 100 long code pointers); the code hangs on purpose for types from `$63` |
| +3 | drop | passed in `$7C`; for enemies the id of the drop (table `$C2:E78D`, 9 bytes each), for types `5A`–`5D` a delay (× 64 frames) |
| +4 | flags | passed in `$7D`; bit 7: never spawn again once the record's flag is set; bit `$40`: stays active off-screen; bit `$20`: does not come back after death; bits 0–4: how many enemies of this kind may exist at once, 0 = any number (`EnemyLimit`) |
| +5 | id | 0 = none; otherwise the record owns flag 700 + id |

280 lists, 905 records, 49 types used. Bit 7 of the run-time byte marks a record already spawned, bit `$40` a drop already taken. What each type is: [object-types.md](object-types.md).

For the two map entries `$C6:46DD` and `$C6:46F4`, `SpawnListLoad` builds the list from a pointer at `$0110` instead: they are the arena, and the fighters are filled in at run time ([object-types.md](object-types.md), The arena).

## Flags

One bit array at `$7E:8158`: `FlagSet`, `FlagClear` and `FlagTest` (carry) take the flag number in A. Flags 500 + n belong to trigger/event type `05`, 700 + n to spawn records.

## Animated tiles

`TileAnimRun` reads a list of 3-byte entries. If the bank byte is `$C0` or higher, the entry points to a `tile_upload` (source address, video memory address) and one block is copied per frame: 128 bytes, or 64 if bit 15 of the video memory address is set. Otherwise the bank byte is a command with a word:

| Command | Struct | Effect |
|---|---|---|
| 0 | `tile_anim_wait` | waits that many frames |
| 1 | `tile_anim_loop` | back to the start |
| 2 / 3 | `tile_anim_set_03A3` / `tile_anim_clear_03A3` | sets / clears `fall_cells_on` (`$03A3`): the player falls on cells with the property `$4B` |
| 6 | `tile_anim_sound` | plays sound `$32` |
| 7 / 8 | `tile_anim_set_03B7` / `tile_anim_clear_03B7` | sets / clears `$03B7`: pushing cells of property 2 also take 1 HP |
| 15 | `tile_anim_end` | the object ends |

Commands 4, 5 and 9 to 14 exist in the code (`$03A4`, `$03B8`–`$03BA`) but no list uses them. The room headers use 14 lists and 110 uploads. Four short pieces between them are not reached from any header (`$C6:5DF6`, `6079`, `60FB`, `61BE`).

## Return points and place names

`return_point_table`: 65 records of a map entry and a name. `PlayerReturn` halves the gold and enters the map entry of record `$037E`; this is probably what happens after a defeat (not checked in play). The names are the game's own: Arcs, House, Tower1–4, Field 2, Ruins1–4, Field 3, Toronto, Desert, Castle1–4, Field 5, Droog1–4, Worm, Platinum1–4, Fairy, Weapon 1, Arena, Weapon 2, Boss 1–3, Dragon (twice), Boss 5, Restaurant. The last 26 records have empty names and lead to House. There is no "Boss 4": that record is one of the two called Dragon.

The two inns set record 0 (Arcs, 100 gold, `$C5:0000`) and 12 (Toronto, 200 gold); the numbers are the two bytes at `$C6:5B79`.

## The first screen

`Mode7ScreenLoad` loads a Mode 7 screen instead of a room. `mode7_screen_06578F` is the only record: a map of 64 × 64 cells (`title_mode7_map`), 16 KB of 8-bit graphics from `$CD:7000`, a palette list and the music word.

## Uploads

`local/brainlord/scripts/upload-routines.mjs` lists the routines that write video memory, palettes, sprites or sound ports; `fixed-pointers.mjs <bank>` lists the fixed addresses the code loads. Apart from the RLE room maps, every source in ROM is copied raw, so no known graphics are compressed. One 1 KB piece, `$CB:D800`–`DBFF`, still has no known loader.

| Routine | What it copies |
|---|---|
| `DmaVramQueueEntry` | 1 KB sprite sheet from the queue at `$0318` |
| `UploadRoomGraphicsFile` | 8 KB room graphics |
| `UploadInterfaceGraphics` | 6 KB of interface graphics from `$C8:0000` to `$5000` |
| `UploadIcons` | rows of icons from `$C8:0000` / `$C8:1000` |
| `UploadTileBlock` | one block of an animated or moving tile (`$0330`–`$033A`) |
| `UploadMode7Graphics`, `UploadMode7Map` | Mode 7 graphics and map |
| `DmaCgramBuffer`, `DmaOamBuffer` | the palette and sprite buffers in RAM |
| `UploadTextBlocks` | a list of blocks built at `$7E:3280` (length, video memory address, data) |

`interface_gfx` starts with the small 8 × 8 font of menus and status display (same order as the text codes, so a menu text is written to the screen as it is), then the ornaments of the status display and icons. `status_display_tiles_150000` ($D5:0000) is the frame of the status display, 4 rows of 32 tiles for `$5F80` (`StatusDisplayTilesCopy`).

Item icons are 2-bit, 16 × 16 pixels: 8 sheets `icongfx_070000`–`073000`, listed in `icon_gfx_table`. `icon_palette_table` lists their palette numbers (`icon_palette_numbers_082200`–`082500`, one byte per tile) in the same order. Bits 8–11 of an icon number pick the sheet, the low byte the icon (`IconsUpload`).

`title_sequence_gfx` is 9 KB that `TitleSeqStartObject` sends in 9 blocks for the title sequence (`TitleSeqStart`). `staff_roll_100000` is the text of the staff roll, read by `StaffRollObject2` of load event `3A` (`cutscene_house`), plain ASCII with `.` at `[` and `,` at `\`; its font (`cutscene_house_gfx`, one character per 32 bytes, character = byte − `$40`) also has composite glyphs: `$5D` ©, `$5E` 1, `$5F` 9, `$7B` 4 (written `©¹⁹⁹⁴` in `StaffText`, so that they do not clash with the digits at `$30`).

`debug_warp_list` lists 757 map entries for the debug menu's Warp (`DebugWarp`, number in `$01C6`).

`item_graphics_0097DA` (16 records: address, two numbers for the upload, one stored in `$08B1`) is picked by `$08D5`. Its sheets show weapon effects and digits (`$C9:0000`) and shields and helmets (`$C8:2600`); what `$08D5` stands for is not confirmed.

## Tile sets

In banks `$D5`/`$D6` each tile set is three adjacent tables: metatiles (4 cell-type words each), cell tiles (one tilemap word per cell type) and cell properties (one byte per cell type). The number of cell types is the largest cell-type word in the metatiles + 1, and it sizes both per-type tables: for all 11 layer-1 sets the property table ends exactly where the next map starts. The 4 sets used only by layer 2 have the same three tables (no header points at their property table); the set at `$D5:D1B2` is followed by a 4,096-byte table not yet identified (`$D5:D61A`).

## Layer map compression (`WordRLE`)

Only the 49 room layer maps are compressed. Graphics, tile sets, palettes and sound are stored as they are; text uses a word dictionary ([text.md](text.md)).

`MapRead` (`$C8:D055`) reads one cell per call, for `MapUnpackLayer1` (layer 1) and `MapUnpackLayer2` (layer 2). Each little-endian word holds a metatile id in bits 0–8 and, in bits 9–15, how many more times it repeats (0–127). Example: `$0401` = id 1, two more times, so three cells `$0001`. A layer is 64 × 64 metatiles, expanded into a 128 × 128 tile map in WRAM (`[$BC]`) through the metatile definitions.

There is no header and no end mark: the game stops after 4,096 cells. All 49 maps end exactly there (`decode-room-maps.mjs`), and all are packed with the longest possible run, 128 cells.

gaia-core packs and unpacks them (`WordRLE`), chosen in `regions/us/fileTypes.json` by `"compression": "WordRLE"` of the type `RoomMap`. An extracted `.rmap` file is 64 rows of 64 words, each a metatile id. A changed map may pack to another size; it is then placed in free space, and the room header follows because it refers to the file by name.

## Palettes

Background palettes are 32-byte records at `$C1:0000` + id × 32, sprite palettes at `$C1:2400` + id × 32. Ids are one byte, so each table has 256.

`$7E:4180` holds 16 slots of 8 bytes, one per palette of the screen (0–7 background, 8–15 sprites): palette id, speed, threshold, change flag (bit 0), offset in the buffer at `$7E:2800`. `PaletteSet` fills a slot. While the flag is set, `PalettesUpdate` works on it:

- Fade (`PaletteFade`): each red, green and blue part moves toward the new color. Parts that are farthest away start first (threshold). Speed selects step and pace from `bytes_01C403`.
- At the end (`PaletteCopy`), the palette is copied as it is. If `$D1` is not zero, all colors except those of slots 0 and 1 are inverted.

`DmaCgramBuffer` sends the buffer to the screen. No other palette data was found; there are no tables for color cycling. `$C1:2000` and `$C1:4400` hold the same 1 KB list of rising tile numbers; nothing that reads it is known.

## Graphics windows

The 47 distinct room graphics pointers merge into 13 ranges, one or more per bank (`$CA:0000`–`$CA:D400`, `$CB:0000`–`$CB:8000`, `$CB:9800`–`$CB:D800`, `$CC:0000`–`$CC:6000`, `$CC:9C00`–`$CC:DC00`, `$CD:0000`–`$CD:8000`, `$CD:F000`–`$CE:0000` (wraps to `$CD:0000`), `$CE:3000`–`$CE:E400`, `$CF:0000`–`$CF:8000`, `$D0:1A34`–`$D0:DA34`, `$D1:0000`–`$D1:6000`, `$D2:08AD`–`$D2:68AD`, `$D2:BCAD`–`$D2:FCAD`). A DMA source does not cross a bank: the window at `$CD:F000` continues at `$CD:0000`.

## Routines

| Routine | What it does |
|---|---|
| `GameSceneRun` | Slot `$0400` while a room is shown; when `$03AC` is set it hands over to `GameSceneReload` |
| `GameSceneLoad` | Clears the scene state and the queues, spawns the objects of the scene, then `GameSceneRun` again |
| `SceneChangeFromRecord` | An exit object: copies the map entry pointer at record +4 to `$03A8` and sets `$03AC` |
| `FallSceneChangeStart` | The player falls through a hole: stops the tile animation and fades out to the entry in `map_entry_fall` |
| `RoomLoad` | Loads the room of the map entry in this order: screen off and old lists cleared, the four graphics files, layer 2 unpacked and drawn, layer 1 unpacked, palettes, the init routine (+36), the animated tiles (+39), the second routine (+42), the cell timers, the load events, the spawn list, layer 1 drawn, the song |
| `UploadRoomGraphics` | The four graphics files of 8 KB named at room header +18 |
| `RoomDrawBg1`, `RoomDrawBg2` | Draw the 24 × 24 cells of layer 1 around the camera, and the 32 × 32 cells of layer 2 |
| `RoomEventsRun` | Calls the handler of every load event of the room (`event_handlers_0511C4`); an event may replace parts of what was loaded |
| `SpawnListLoad` | Copies the spawn list to `$7E:81D8`, inserting a run-time flag byte before each id |
| `TileAnimStart`, `TileAnimRun` | Start the room's list of animated tiles and run it: one upload a frame, or a command |
| `RoomBufferRoutinesStart` | Room header +48, used by no room: copies `$800` bytes to `$7E:9800` and starts an object with the rest of the record |
| `MapDrawBlock` | Draws one 2 × 2 block of layer 1 through the word queue: how events, triggers, items and a boss change a cell during play |

## See also

- [actor-system.md](actor-system.md): the objects spawned
- [../areas-and-scenes.md](../areas-and-scenes.md): areas and scenes
