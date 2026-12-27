# Code and data blocks

Each block is one file, `extracted/<group>/<scene>/<block>.asm`, listed here by scene. Assets (graphics, palettes, maps, audio) are files in `regions/jp/files.json` and are not listed. The note is the first sentence of the block note in `notes/jp/blockNotes/`, or else the purpose given in the block table of the plan. This page is printed by `plans/mapping/blocks-doc.mjs` from `regions/jp/blocks.json`.

- Phase 5 of the mapping audit cut the code by subject and named every block after what it holds (`docs/mapping-audit-plan.md`). Blocks stay at their original address, so the cuts do not change the ROM. A block cannot cross a 32 KB bank.
- Blocks named `unread_...` hold data with no reader found yet.
- The 227 map blocks of the 70 town and dungeon groups (`<scene>_map`) are not listed; each sits in its own scene.

## system/engine

Boot, NMI/IRQ, the bank entry points and shared helpers.

| Block | Range | Bytes | Parts | Note |
| --- | --- | ---: | --- | --- |
| `engine_entry_jumps` | $00:8000-$00:80FF | 256 | 6 (5 code) | Jump table 1 of bank $00 at $00:8000-$8032, one JMP per entry. |
| `engine_boot` | $00:8100-$00:82AB | 428 | 3 (3 code) | Reset, hardware setup, clearing RAM. |
| `engine_joypad` | $00:82AC-$00:831B | 112 | 1 (1 code) | Pads and button repeat. |
| `engine_ppu_setup` | $00:831C-$00:8487 | 364 | 1 (1 code) | Video registers, BG3 clear, blinking sprites. |
| `engine_vblank_nmi` | $00:8488-$00:8651 | 458 | 2 (2 code) | NMI, VRAM DMA, game clock, OAM. |
| `save_slots` | $00:8652-$00:887A | 553 | 1 (1 code) | Write, read and check the save slots. |
| `engine_random` | $00:887B-$00:88B7 | 61 | 1 (1 code) | Random number in a range. |
| `engine_frame_wait` | $00:88B8-$00:8AFF | 584 | 3 (2 code) | Run one frame, wait for a button, IRQ. |
| `scene_launch` | $00:9300-$00:94D5 | 470 | 2 (1 code) | Starts title, menus and message screens. |
| `engine_far_jumps` | $00:9800-$00:9847 | 72 | 11 (11 code) | Far jump table 2. |
| `runtime_library` | $02:C5CD-$02:CC01 | 1589 | 16 (10 code) | Bit helpers, square root, memory fill, find and copy, random. |
| `rom_end_padding` | $1F:FFC0-$1F:FFFF | 64 | 1 | The last 64 bytes of the ROM ($1F:FFC0-$FFFF): 63 zero bytes and one $80; no reader. |

## system/text

The command pool text banks, their indexes, the name tables and their reader.

| Block | Range | Bytes | Parts | Note |
| --- | --- | ---: | --- | --- |
| `window_hdma` | $00:8B00-$00:8CB3 | 436 | 1 (1 code) | Window shading and scrolling text. |
| `message_window` | $00:9848-$00:9F29 | 1762 | 2 (1 code) | Open, close and frame windows. |
| `text_script_engine` | $00:9F2A-$00:A171 | 584 | 5 (5 code) | Main loop of the text scripts. |
| `text_script_dispatch` | $00:A172-$00:A333 | 450 | 5 (5 code) | Command tables, GOTO, field command. |
| `text_glyph_draw` | $00:A334-$00:A605 | 722 | 1 (1 code) | Letters, kanji, text cursor. |
| `text_cmd_flags_inventory` | $00:A606-$00:AB0B | 1286 | 1 (1 code) | Story flags, bag, equipment. |
| `text_cmd_character_info` | $00:AB0C-$00:AE25 | 794 | 1 (1 code) | Names, class, sex, homeland. |
| `text_cmd_spell_params` | $00:AE26-$00:AF67 | 322 | 2 (2 code) | Spell targets, clearing the text. |
| `text_cmd_cursor_boxes` | $00:AF68-$00:B384 | 1053 | 1 (1 code) | Cursor moves, boxes, writes to RAM. |
| `text_cmd_flow` | $00:B385-$00:B54D | 457 | 1 (1 code) | Calls, tests, skips. |
| `text_cmd_numbers` | $00:B6AD-$00:B860 | 436 | 1 (1 code) | Numbers, calls by choice. |
| `text_cmd_window_colour` | $00:C245-$00:C291 | 77 | 1 (1 code) | Window colour. |
| `text_cmd_wait_clear` | $00:C500-$00:C7A3 | 676 | 2 (2 code) | Waits, closing and clearing windows. |
| `flag_nibbles_and_names` | $00:C7A4-$00:C82E | 139 | 1 (1 code) | 4-bit flags, printing names. |
| `system_stream_table` | $00:F000-$00:F0FF, $00:FF88-$00:FFAF | 296 | 3 | System text stream index (offsets from system_streams), 40 unused bytes, build stamp. |
| `system_text_streams` | $00:F100-$00:FF87 | 3720 | 2 | The 107 system text streams (PoolString) and 255 unused bytes. |
| `window_shape_data` | $03:9DF3-$03:AFFF | 4621 | 6 | Window data: window_shape_unwritten_tail (no reader found), balloon_styles (read by BalloonWindowOpen and BalloonWindowShape), unread_a110, the 13 window styles (window_shape_lists), their edge lists (window_style_00_rows) and window_shape_unread_a480 (no reader found). |
| `command_pool_a` | $1A:8000-$1A:FFFF | 32768 | 1 | The text pool, first bank ($1A). Its streams are shared by many scenes. |
| `command_pool_b` | $1B:8000-$1B:FFFF | 32768 | 1 | The text pool, second bank ($1B). |
| `command_pool_c` | $1C:8000-$1C:A61F | 9760 | 3 | The text pool, third bank ($1C:8000-$A61F), with a gap and the boundary word. |
| `command_pool_ab_index` | $1C:A620-$1C:ACF3 | 1748 | 1 | The stream pointers of the text pool banks $1A and $1B, read by TextStreamPointerSet and TextCmd_GotoAt. |
| `command_pool_c_index` | $1C:ACF4-$1C:AE21 | 302 | 2 | The stream pointers of the text pool bank $1C. |
| `item_technique_name_table` | $1C:CA20-$1C:DE1F | 5120 | 2 | item_technique_names: 10-byte names read by ItemNamePointer and ItemTechLinePrint, then 80 bytes of $FF. |
| `technique_name_table` | $1C:DE20-$1C:E13F | 800 | 1 | technique_names_80: 10-byte names; no reader found yet. |
| `unread_name_table_1` | $1C:E1F8-$1C:E33F | 328 | 1 | bank1c_name_table_1: no reader found yet. |
| `unread_name_table_2` | $1C:EAC0-$1C:ED3F | 640 | 1 | bank1c_name_table_2: no reader found yet. |
| `area_name_table` | $1C:ED40-$1C:F53F | 2048 | 2 | area_names: 8-byte names read by TextSys_AreaName and other text commands, then the unused slots. |
| `unread_name_tables_tail` | $1C:F540-$1C:FFFF | 2752 | 2 | The end of bank $1C after the area names: no reader found yet. |

## system/menus

Menus outside battle: choices, name entry, formation, party roster, items, party faces.

| Block | Range | Bytes | Parts | Note |
| --- | --- | ---: | --- | --- |
| `party_portraits` | $00:94D6-$00:97FF | 810 | 2 (1 code) | Party sprites in menus. |
| `name_entry_screen` | $00:B54E-$00:B6AC | 351 | 1 (1 code) | Name entry. |
| `menu_choice` | $00:B861-$00:BFA6 | 1862 | 2 (2 code) | Choices, cursor, list scrolling. |
| `formation_screen` | $00:BFA7-$00:C244 | 670 | 1 (1 code) | 3 x 3 formation. |
| `party_roster` | $00:C292-$00:C4FF | 622 | 4 (3 code) | Join, leave, character templates. |
| `screen_setup` | $00:C82F-$00:CB47 | 793 | 1 (1 code) | Save menu, menu screens, fonts. |
| `item_menu` | $00:CB48-$00:CCFE | 439 | 1 (1 code) | Item list, digits, record pointers. |
| `menu_helpers` | $00:DCC0-$00:DD7B | 188 | 4 (2 code) | Sounds, frame wait, field wait. |
| `template_name_table` | $1C:E140-$1C:E1F7 | 184 | 1 | template_names: the 8-byte names that MemberRecordFromTemplate copies into a party record. |
| `item_and_spell_tables` | $1D:D900-$1D:F33F | 6720 | 5 | Tables read by the item, equipment and spell code: event_record_table, event_aux_table, spell_entry_table, event_block_table and event_word_table (the event_ names are older guesses; renamed in phase 6). |
| `character_templates` | $1E:A208-$1E:B107 | 3840 | 1 | character_table: the character templates that MemberRecordFromTemplate copies into a party record. |

## system/battle

The battle command, item, spell and target menus.

| Block | Range | Bytes | Parts | Note |
| --- | --- | ---: | --- | --- |
| `battle_command_menu` | $00:CCFF-$00:D473 | 1909 | 3 (3 code) | Battle commands, items, weapons and techniques (one block since 2026-12-23: the item menu ends with BRA into the command menu). |
| `battle_spell_menu` | $00:D474-$00:D962 | 1263 | 1 (1 code) | Spell pages. |
| `battle_target_select` | $00:D963-$00:DCBF | 861 | 1 (1 code) | Picking a target. |
| `battle_status_display` | $03:B800-$03:BC76 | 1143 | 7 (5 code) | Battle status display, entered at $03:B800: status icons, number and label popups and the popup palettes. |
| `monster_name_table` | $1C:E340-$1C:EABF | 1920 | 1 | monster_names: 10-byte names read by TextSys_MonsterName. |

## system/events

The event interpreter and the event scripts.

| Block | Range | Bytes | Parts | Note |
| --- | --- | ---: | --- | --- |
| `event_interpreter` | $00:DD7C-$00:E017 | 668 | 3 (3 code) | EventExecute_Dispatch and the EventOp_* handlers. |
| `event_expressions` | $00:E018-$00:E5D4 | 1469 | 4 (4 code) | Event script arithmetic. |
| `event_scripts` | $1D:8000-$1D:D8FF | 22784 | 53 | The event scripts: the entry tables at $1D:8000 and $1D:801C, the script pool and the scripts the tables point to. |
| `event_tail_tables` | $1D:F340-$1D:FFEC | 3245 | 10 | The rest of bank $1D after the item and spell tables: tables that event scripts read with the variable bank $1D. |

## system/field

The field map engine, the map record index and the field tables.

| Block | Range | Bytes | Parts | Note |
| --- | --- | ---: | --- | --- |
| `field_main_loop` | $01:8000-$01:8266 | 615 | 11 (11 code) | Bank $01 entry points ($01:8000-$800A), the field start and the field frame: the frame mode, scroll and input handler tables, the event run and the Start and Y buttons. |
| `field_party_path` | $01:8267-$01:866E | 1032 | 9 (8 code) | Follower facing, X button, field objects, party path scripts. |
| `field_party_walk` | $01:866F-$01:8CE2 | 1652 | 7 (7 code) | Walking by pad. |
| `field_tile_checks` | $01:8CE3-$01:943B | 1881 | 1 (1 code) | Tile checks before a step, tiles that open and close. |
| `field_npc_checks` | $01:943C-$01:95FD | 450 | 1 (1 code) | Who stands on a cell. |
| `field_step_events` | $01:95FE-$01:994F | 850 | 1 (1 code) | Recorded tiles, step events, the A button. |
| `map_build` | $01:9950-$01:A898 | 3913 | 11 (9 code) | Interpreter that builds the maps. |
| `field_palettes_and_vram_queue` | $01:A899-$01:A9B7 | 287 | 4 (4 code) | Field palette loads (BG and sprite palettes) and the field VRAM queue step with its four send entries. |
| `map_rows_columns` | $01:A9B8-$01:AE34 | 1149 | 1 (1 code) | Rows and columns of the map. |
| `field_tile_upload` | $01:AE35-$01:B45A | 1574 | 7 (7 code) | Row, column and cell uploads. |
| `field_camera` | $01:B45B-$01:B535 | 219 | 3 (3 code) | Whole map, camera. |
| `field_screen_effects` | $01:B536-$01:BAD5 | 1440 | 10 (10 code) | Fade, tint, mosaic. |
| `map_load` | $01:BAD6-$01:BEAB | 982 | 2 (2 code) | Loads a map entry. |
| `field_commands` | $01:BEAC-$01:C1AC | 769 | 7 (7 code) | Field commands and their sub-commands. |
| `field_event_start` | $01:C1AD-$01:C383 | 471 | 8 (8 code) | Event start, facing. |
| `npc_movement` | $01:C384-$01:CEC9 | 2886 | 5 (5 code) | NPC path scripts: NpcPath_RunAll, npc_path_handlers and the NPC step routines. |
| `map_npc_loader` | $01:CECA-$01:D168 | 671 | 1 (1 code) | Which NPCs a map has, by story flag. |
| `field_tile_sheets` | $01:D169-$01:D2DB | 371 | 2 (2 code) | Tile sheet uploads, OAM buffer. |
| `field_leader_sprite` | $01:D2DC-$01:D835 | 1370 | 5 (4 code) | Leader sprite. |
| `field_npc_sprites` | $01:D836-$01:EC1D | 5096 | 1 (1 code) | NPC sprites. |
| `field_party_npcs` | $01:EC1E-$01:ED54 | 311 | 1 (1 code) | VehicleNpcsSetup. |
| `field_tile_animation` | $01:ED55-$01:FFFF | 4779 | 15 (9 code) | Water and other moving tiles. |
| `map_record_index` | $18:8000-$18:8227 | 552 | 1 | Map record index, $18:8000-$18:8227: 276 words, one per record index (the low 12 bits of $15E0, from the map-id table at $19:E800: map id $0500 + n -> word flags << 12 \| index, word start position). |
| `map_lookup_table` | $18:FE00-$18:FFFF | 512 | 1 | bank18_lookup_table at $18:FE00 (512 bytes). |
| `field_map_tables` | $19:A800-$19:FFFF | 22528 | 5 | Field tables: tile atlas descriptors and tile attributes (32 tilesets of 128 words each), map entrances, tilesets and single tile blocks. |

## system/world_map

The world map decoder and the map screen (Select) with its country and town labels.

| Block | Range | Bytes | Parts | Note |
| --- | --- | ---: | --- | --- |
| `world_map_decoder` | $00:8CB4-$00:92FF | 1612 | 2 (1 code) | Unpacks the world maps. |
| `map_screen` | $00:E5D5-$00:EC09 | 1589 | 1 (1 code) | MapScreen_Load and the country/town name writers. |
| `map_screen_labels` | $00:EC0A-$00:EFFF | 1014 | 4 (1 code) | Country and town names, side panel tiles, the border row tiles and an unread tail. |

## system/display_objects

Display objects (actors and sprites): their code, records and lookup tables.

| Block | Range | Bytes | Parts | Note |
| --- | --- | ---: | --- | --- |
| `display_object_far_jumps` | $02:8000-$02:805F | 96 | 9 (9 code) | Entry points of bank $02 at $02:8000-$805F, four bytes each: display engine start and stop, the IRQ wrapper, formation steps, the script queue and the actor slots. |
| `display_object_runtime` | $02:8060-$02:895B | 2300 | 4 (4 code) | The bank $02 heap (HeapInit, HeapAlloc, HeapFree), the display script records (alloc, step, free, spawn, place, attach) and the script queue. |
| `display_object_stack` | $02:895C-$02:8C06 | 683 | 2 (2 code) | Display script ops: node stack bytes and words, node and descriptor positions, call frames and position records. |
| `display_object_flow` | $02:8C07-$02:8E51 | 587 | 1 (1 code) | Calls, loops, waits, end. |
| `display_object_spawn` | $02:8E52-$02:9411 | 1472 | 1 (1 code) | Waits, hiding, spawning children. |
| `display_object_colour` | $02:9412-$02:97C9 | 952 | 3 (2 code) | Sound, fixed colour, palettes. |
| `display_object_motion` | $02:97CA-$02:9B37 | 878 | 1 (1 code) | Frames, moves, sprites, links. |
| `display_object_windows` | $02:9B38-$02:9DA3 | 620 | 3 (2 code) | Sprite windows. |
| `display_object_actors` | $02:9DA4-$02:A358 | 1461 | 2 (2 code) | Display script ops for actors: draw, hide, palettes, animation and the buffer commits. |
| `display_object_scroll` | $02:A359-$02:A5A4 | 588 | 1 (1 code) | BG1 scroll, fades. |
| `display_object_descriptors` | $02:A5A5-$02:A9FB | 1111 | 1 (1 code) | Graphics descriptors, blits. |
| `display_object_far_calls` | $02:A9FC-$02:AB06 | 267 | 7 (7 code) | Interrupt commit, stubs into bank $09. |
| `actor_slots` | $02:AB07-$02:B2FA | 2036 | 8 (5 code) | The actor slots (6 slots at $7F:81D2, rows 0-2): select, frame step, grid cells and positions, creation, rows and row scripts. |
| `formation_grid` | $02:B2FB-$02:BBB1 | 2231 | 9 (6 code) | Formation grid cells, rolls, compacting. |
| `display_irq` | $02:BBB2-$02:BD3D | 396 | 9 (9 code) | IRQ on and off, frame waits, three window row wrappers. |
| `display_engine_start` | $02:BD3E-$02:C38F | 1618 | 9 (6 code) | Display engine start and stop, start scripts, pools. |
| `sprite_far_calls` | $02:C390-$02:C5CC | 573 | 18 (18 code) | FrameDisplayUpdate and the far stubs into the bank $09 sprite, palette and display object code, with a few small helpers between them. |
| `window_tiles` | $02:CC02-$02:D64F | 2638 | 4 (4 code) | Window clipping, tile blits, map tile placing. |
| `window_objects` | $02:D650-$02:DE38 | 2025 | 3 (2 code) | Palettes, view slots, window images, fades, window objects. |
| `map_buffer` | $02:DE39-$02:E419 | 1505 | 1 (1 code) | Map buffer cells, parts, window writes, bounds. |
| `bg2_scroll` | $02:E41A-$02:E5DA | 449 | 1 (1 code) | BG2 scroll and map buffer shifts. |
| `palette_presets` | $02:E5DB-$02:E6BE | 228 | 1 (1 code) | Palette presets at $7F:820C. |
| `tilemap_rows` | $02:E6BF-$02:E894 | 470 | 3 (3 code) | Tilemap cells, row priority, scrolling. |
| `sprite_canvas` | $02:E895-$02:F196 | 2306 | 4 (4 code) | Sprite buffers, object slots, sprite chains and the sprite canvas cache: a frame is measured, drawn into a canvas and placed as a chain of sprites. |
| `sprite_descriptors` | $02:F197-$02:F398 | 514 | 2 (1 code) | Descriptor slots, sprite palettes, sprite reset. |
| `object_movement` | $02:F399-$02:FEE9 | 2897 | 5 (5 code) | Object movement: moving at an angle, setting a frame while moving, the move modes (16 directions, 16 turns, random, 9 wander modes and their table) and stepping toward a point. |
| `object_palettes` | $02:FEEA-$02:FF83 | 154 | 2 (2 code) | Object palette effects. |
| `display_far_entries` | $02:FF84-$02:FFCE | 75 | 3 (3 code) | Far stubs at the end of bank $02. |
| `sprite_frame_table` | $09:A875-$09:BFFF | 6027 | 2 | audio_end_unwritten_tail ($09:A875, 1931 bytes, read by event scripts from +$38B on), then sprite_frame_pointers: the pointer table of the sprite frames that ObjectLoadFrame and SpriteCanvasBuild read. |
| `tile_rows` | $09:C000-$09:C7E1 | 2018 | 4 (4 code) | Bank $09 tile rows: the tile row buffer, tile row uploads, tile pattern drawing and recording, the record dispatch and the VRAM upload queues at $4000 and $4400. |
| `bg1_scroll` | $09:C7E2-$09:C9F7 | 534 | 1 (1 code) | BG1 scroll steps. |
| `palette_buffers` | $09:C9F8-$09:CB13 | 284 | 2 (1 code) | Palettes at $7F:819A and $819C. |
| `tilemap_buffers` | $09:CB14-$09:CFE6 | 1235 | 2 (2 code) | Tilemap buffers: tile slots, tilemap blocks, tilemap addresses and regions. |
| `vram_transfer_queue` | $09:CFE7-$09:D409 | 1059 | 1 (1 code) | Transfer queue. |
| `sprite_windows` | $09:D40A-$09:D95D | 1364 | 2 (2 code) | Sprite windows: the window pool, node chains, tile records, open and close, layouts and the class 7 moves. |
| `oam_sprites` | $09:D95E-$09:DDA0 | 1091 | 1 (1 code) | Sprite pool, OAM shadow. |
| `palette_slots` | $09:DDA1-$09:E070 | 720 | 3 (2 code) | Sprite order table, palette slots. |
| `display_object_pool` | $09:E071-$09:E405 | 917 | 1 (1 code) | Object pool, palette upload. |
| `display_object_create` | $09:E406-$09:E975 | 1392 | 1 (1 code) | Create, draw, free objects. |
| `display_object_palettes` | $09:E976-$09:EB40 | 459 | 3 (2 code) | Palette effects, links. |
| `display_object_movement` | $09:EB41-$09:EED3 | 915 | 1 (1 code) | Moves, positions, animation tick. |
| `mem_copy_chunked` | $09:EED4-$09:EF4D | 122 | 3 (2 code) | Block copy (MVN) of the display engine, was vram_transfers. |
| `battle_units` | $09:EF4E-$09:FFFF | 4274 | 5 (1 code) | Battle units (party members and monsters at $7F:6000), sprite layouts; was tile_objects. |
| `formation_tables` | $1E:8000-$1E:8407 | 1032 | 4 | The tables of the formation choice (FormationSelect): roll and value thresholds, 16 formation groups, fixed formations. |
| `monster_data` | $1E:8408-$1E:A207 | 7680 | 7 | Formation cell and chance tables, monster records and gear lists, zero fill; was display_unread_data. |
| `battle_sprite_records` | $1E:B108-$1E:BDE7 | 3296 | 8 | Battle sprite records (a, b, c and the special one) and display_object_aux_views. |
| `display_object_tile_data` | $1E:BDE8-$1E:D0F7 | 4880 | 5 | Backdrop records, tile sets and blocks (BackdropLoad, BackdropDraw), display_object_descriptor_table (palette per type, CreateDisplayObject), backdrop_map_c6b8 (2624 bytes nothing reads). |
| `display_objects` | $1E:D0F8-$1E:FFFF | 12040 | 274 | The display object scripts: display_object_pointers and the do_script records they point to. |

## system/opening

The opening: the scenes before the title, run by the bank $03 opening code.

| Block | Range | Bytes | Parts | Note |
| --- | --- | ---: | --- | --- |
| `opening_sequence` | $03:8000-$03:820F | 528 | 2 (2 code) | Jump table of bank $03 at $03:8000-$8014 (title, opening, ending, the scene before the last battle, HDMA starts), then the opening run: OpeningRun and OpeningSequence. |
| `opening_scenes` | $03:85C5-$03:8D06 | 1858 | 3 (3 code) | Opening scenes, HDMA, fades, sprites. |
| `opening_gradient_hdma` | $03:99CD-$03:9A8E | 194 | 1 (1 code) | HDMA starts and the gradient of the opening. |

## system/ending

The ending and the scene before the last battle (text command $6F): bank $03 code and its tables.

| Block | Range | Bytes | Parts | Note |
| --- | --- | ---: | --- | --- |
| `ending_scenes` | $03:8D07-$03:99CC | 3270 | 3 (2 code) | The scene before the last battle and the ending. |
| `ending_screen` | $03:9A8F-$03:9DF2 | 868 | 3 (2 code) | Ending screen setup, shared title and ending uploads, palettes, bands. |
| `scene_tables` | $03:B000-$03:B7FF | 2048 | 11 | Opening script, scene objects (spawn script, 24 templates, frame lists, 24 sprite frames), ending tables (OAM script and its unread tail). |
| `ending_text` | $03:F0C0-$03:F8BF | 2048 | 1 | ending_text_data, read by EndingTextScrollSetup, EndingTextScrollStep, EndingTextRowBuild and EndingTextStart. |
| `ending_tiles` | $03:FDE0-$03:FF9F | 448 | 1 | ending_bg_tile_bytes ($03:FDE0): EndingSetup writes the low and high nibbles of $1C0 bytes to VMDATA. |

## system/audio

Shared audio.

| Block | Range | Bytes | Parts | Note |
| --- | --- | ---: | --- | --- |
| `audio_service` | $04:8000-$04:8601 | 1538 | 3 (2 code) | sound service and SPC700 upload (SoundDriverUpload). |
| `audio_tables` | $04:C74F-$04:D2BF | 2929 | 4 | Audio tables: the sequence and sample pointers and two byte tables. |

## title/title_screen

Title screen assets, loaded by the bank $03 title code.

| Block | Range | Bytes | Parts | Note |
| --- | --- | ---: | --- | --- |
| `title_screen` | $03:8210-$03:85C4 | 949 | 3 (2 code) | Title menu, save check. |
| `title_unread_table` | $03:BCB7-$03:BFFF | 841 | 1 | title_gap_bcb7 ($03:BCB7, 841 bytes): no reader found. |

## world_map/world_tables

The region table ($19:8000), town blocks and country symbols every region reads.

| Block | Range | Bytes | Parts | Note |
| --- | --- | ---: | --- | --- |
| `world_map_tables` | $19:8000-$19:85D1 | 1490 | 36 | The world map region table ($19:8000), the town blocks and the country symbols of each region. |
| `world_map_unused` | $19:A310-$19:A7FF | 1264 | 1 | What follows the last world-map stream (Jelton, region $04) up to the field tables at $19:A800. |
