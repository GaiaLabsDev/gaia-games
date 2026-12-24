# Code and data blocks

Each block is one file in `extracted/<group>/[<scene>/]<block>.asm`. The list comes from `plans/mapping/specs/p9-blocks.json`; `regenerate-blocks.sh` cuts the ROM at these addresses. This page is printed by `scripts/analysis/blocks-doc.mjs`.

- The borders are places that no private reference crosses (`scripts/analysis/module-borders.mjs --fan=2 --reach=1500`), with a few set by hand between two handlers.
- Blocks are contiguous and stay at their original address, so the split does not change the ROM. Three blocks run over the end of a 32 KB page (`player_helpers`, `triggers`, `harpy`): they are marked `crossPage` and keep their place when the rest moves.
- A block is in an area's group when only rooms of that area use it, and has a scene when only one room does. "Type" is the object type of [object-types.md](object-types.md), "event" and "trigger" are the numbers of [room-loading.md](room-loading.md).
- Names say what the code was read to do. Numbered names (`event_0c`, `enemy_1f`) are not identified further.

130 of 184 blocks are marked `movable` ("yes" in the tables): a rebuild may place them in another bank, in the same half. The others keep their bank (`?BANK`). `scripts/analysis/find-movable.mjs` decides this from the listing and prints the reason for each pinned block:

- **vectors**, **mirror**: the interrupt code and the two sound blocks need a certain bank;
- **raw**: bytes no code is known to read;
- **short**: a 2-byte pointer goes to or comes from another block (enemies that share animations, speed tables);
- **runs on**, **branch**: code goes on in the next block over a 32 KB page border;
- **fixed bank**: the game keeps only two bytes of the address (room records, enemy records, speed tables), or code sets the address byte by byte.

A normal rebuild leaves unchanged movable blocks where they are, so the ROM stays byte-exact.

## system

Engine: boot, scenes, object lists, palettes, video, sound, text

| Start | Bytes | Block | Movable | Scene | What it holds |
|---|---|---|---|---|---|
| `$C0:0000` | 3454 | `title_sequence` | yes |  | attract demo and Mode 7 picture, title sequence steps, their frames |
| `$C0:0D7E` | 625 | `game_scene` | yes |  | loads and runs the game scene, spawns the first objects |
| `$C0:BCEF` | 1057 | `fades_and_vblank_queue` | yes |  | fades, VBlank queue |
| `$C0:C110` | 1875 | `object_lists` | yes |  | ObjectSpawn, ObjectDelete, the find routines |
| `$C0:F700` | 2224 | `interrupts_and_main_loop` |  |  | COP/BRK stub, IRQ, NMI, reset, main loop |
| `$C1:A000` | 2500 | `title_screen` | yes |  | title screen frames and code, shared with events 3C and 3D |
| `$C1:A9C4` | 551 | `event_3d` | yes | start | load event 3D |
| `$C1:ABEB` | 1526 | `event_3c` | yes | restaurant | load event 3C |
| `$C1:B1E1` | 849 | `event_3a` | yes | cutscene_house | load event 3A, with the staff roll |
| `$C1:B9E5` | 1201 | `event_3a_objects` | yes | cutscene_house | objects of load event 3A |
| `$C1:BE96` | 1469 | `palettes` | yes |  | palette queue and palette fades |
| `$C1:C453` | 4854 | `sprite_animation` |  |  | animation steps, sprite graphics, OAM |
| `$C1:D749` | 1271 | `vram_dma` | yes |  | VRAM upload queue, animated tiles |
| `$C2:0000` | 1291 | `scroll_effects` | yes |  | HDMA and line scroll effects (events 32 and 36) |
| `$C2:8003` | 217 | `room_music` |  |  | music change of a room |
| `$C2:982F` | 2128 | `status_display` | yes |  | HP and MP display, arena names |
| `$C2:A07F` | 5782 | `windows` | yes |  | window records, window drawing, cursor, dialogue box |
| `$C2:C49B` | 6972 | `text_engine` |  |  | text routine table, text commands, letters to VRAM |
| `$C2:DFD7` | 1016 | `number_text` | yes |  | numbers as text |
| `$C2:E3CF` | 958 | `new_game_and_flags` | yes |  | new game values, FlagSet, FlagClear, FlagTest |
| `$C2:FD3F` | 315 | `sound_queue` | yes |  | SoundQueuePush and the queue |
| `$C4:8000` | 2468 | `sound_upload` |  |  | upload to the sound CPU |
| `$C8:B800` | 2048 | `sound_manager` |  |  | sound uploads and sound CPU commands |
| `$C8:C000` | 2141 | `scene_loading` | yes |  | loads a room or a Mode 7 picture |
| `$C8:C85D` | 2767 | `map_scroll` | yes |  | camera and map drawing |
| `$C8:D32C` | 2956 | `map_tile_effects` | yes |  | animated tiles and later map changes |
| `$D0:0000` | 2139 | `staff_roll_texts` | yes | cutscene_house | the staff roll, read by code_01B342 of load event 3A |
| `$D4:0000` | 1710 | `save_data` | yes |  | save slots, checks, copies |
| `$D4:1315` | 543 | `return_points` | yes |  | return point after a load, warp |

## menus

Menus

| Start | Bytes | Block | Movable | Scene | What it holds |
|---|---|---|---|---|---|
| `$C0:0FEF` | 3812 | `menu_main` | yes |  | field menu: pages, magic list, message and key settings |
| `$C0:1ED3` | 1071 | `menu_status` | yes |  | status page |
| `$C0:2302` | 4396 | `menu_items` | yes |  | item, equipment and key lists: equip or use, copy, discard |
| `$C1:DC40` | 7360 | `debug_menu` | yes |  | debug menu and its warp list |
| `$C2:4C4E` | 1312 | `name_entry` | yes |  | letter grid for the name of a fairy or the player |
| `$C2:B715` | 3462 | `menu_windows` | yes |  | windows and icons of the field menu |
| `$D4:06AE` | 3175 | `save_menu` | yes |  | Continue, Beginning, Erase, Copy |

## player

The player, weapons, magic, jades

| Start | Bytes | Block | Movable | Scene | What it holds |
|---|---|---|---|---|---|
| `$C0:342E` | 9863 | `player_frames` | yes |  | frames and animations of the player |
| `$C0:5AB5` | 4401 | `player_actions` | yes |  | handlers of the player object |
| `$C0:6BE6` | 1120 | `player_magic` | yes |  | starts the spell object; table by magic id in spell_table_006D06 |
| `$C0:7046` | 3544 | `player_weapons` | yes |  | attack routine per weapon id, table weapon_attack_table_0072EB |
| `$C0:7E1E` | 497 | `player_helpers` |  |  | called every frame by most player handlers; runs on over the page end into $C0:800E |
| `$C0:800F` | 7143 | `player_collision` |  |  | tiles and objects around the player, attack boxes, magic charge |
| `$C0:9BF6` | 2130 | `item_use` | yes |  | animation tables of the player, then the use of an item chosen in the menu |
| `$C0:A448` | 5935 | `item_effects` | yes |  | effects of used items, started by the menu, and their animations |
| `$C0:BB77` | 152 | `player_hit_boxes` | yes |  | PlayerBodyBoxSet, PlayerShieldBoxSet (X = the player) |
| `$C2:050B` | 1417 | `player_shots` |  |  | the two objects at $0B00 and $0B80, which start in front of the player |
| `$C3:0000` | 7005 | `jade_objects` |  |  | the two objects at $0A00 and $0A80, one per equipped jade, table by jade id in jade_table_0300D1 |
| `$C3:C851` | 9707 | `spells` |  |  | one spell object per magic id |
| `$D0:085B` | 2893 | `jade_frames` |  |  | frames of the jade objects |
| `$D0:13A8` | 1676 | `jade_movement` |  |  | movement and animation of the jade objects |
| `$D4:F72C` | 200 | `weapon_object_14f72c` | yes |  | object started by the attack with weapon id 12 |

## functions

Helpers that many other blocks call

| Start | Bytes | Block | Movable | Scene | What it holds |
|---|---|---|---|---|---|
| `$C0:BC0F` | 224 | `hit_checks` | yes |  | BoxToWorld, HitPlayer |
| `$C2:0A94` | 411 | `object_records` | yes |  | objects described by a record |
| `$C2:0C2F` | 2515 | `item_functions` | yes |  | item records and list, equipment, experience |
| `$C2:1602` | 617 | `object_searches` | yes |  | finds objects near another one |
| `$C2:186B` | 879 | `spawn_lists` | yes |  | SpawnListLoad, tile under an object |
| `$C3:1B5D` | 6983 | `object_helpers` | yes |  | directions, movement, movement scripts, hits, enemy sounds |
| `$C3:36A4` | 756 | `enemy_common` | yes |  | EnemyInit, damage and death, graphics and palette tables |

## unknown

Bytes without a known reader

| Start | Bytes | Block | Movable | Scene | What it holds |
|---|---|---|---|---|---|
| `$C0:C863` | 11933 | `raw_00C863` |  |  | raw bytes, no reader known |
| `$C1:2000` | 1024 | `raw_012000` |  |  | raw bytes, no reader known |
| `$C1:4400` | 3072 | `raw_014400` |  |  | raw bytes, no reader known |
| `$C1:953D` | 2755 | `raw_01953D` |  |  | raw bytes, no reader known |
| `$C1:F900` | 1792 | `raw_01F900` |  |  | raw bytes, no reader known |
| `$C2:FE7A` | 390 | `raw_02FE7A` |  |  | raw bytes, no reader known |
| `$C3:EE3C` | 4548 | `raw_03EE3C` |  |  | raw bytes, no reader known |
| `$C5:7D1B` | 741 | `raw_057D1B` |  |  | raw bytes, no reader known |
| `$C6:78A0` | 1888 | `raw_0678A0` |  |  | raw bytes, no reader known |
| `$C8:F9F0` | 1552 | `raw_08F9F0` |  |  | raw bytes, no reader known |
| `$CB:D800` | 1024 | `raw_0BD800` |  |  | raw bytes, no reader known |
| `$D0:FE34` | 460 | `raw_10FE34` |  |  | raw bytes, no reader known |
| `$D2:FCAD` | 851 | `raw_12FCAD` |  |  | raw bytes, no reader known |
| `$D4:F7F4` | 2060 | `raw_14F7F4` |  |  | raw bytes, no reader known |
| `$D5:F64B` | 2485 | `raw_15F64B` |  |  | raw bytes, no reader known |
| `$D6:F881` | 1919 | `raw_16F881` |  |  | raw bytes, no reader known |

## tables

Data tables

| Start | Bytes | Block | Movable | Scene | What it holds |
|---|---|---|---|---|---|
| `$C1:6E00` | 325 | `object_type_table` |  |  | first routine of each object type |
| `$C1:6F45` | 399 | `character_records` | yes |  | 15 characters, 3 title demo starts |
| `$C1:70D4` | 312 | `arena_match_records` | yes |  | arena matches |
| `$C1:720C` | 112 | `jade_records` | yes |  | EXP table per jade |
| `$C1:727C` | 810 | `enemy_records` |  |  | enemy stats |
| `$C1:75A6` | 2650 | `arena_moves_a` | yes |  | moves of the arena fighters |
| `$C1:8000` | 962 | `arena_moves_b` | yes |  | moves of the arena fighters, after the page border |
| `$C1:83C2` | 1600 | `shop_lists` | yes |  | goods per shop, with flags |
| `$C1:8A02` | 2875 | `item_records` | yes |  | items, keys, jades, equipment, magic |
| `$C5:0000` | 646 | `inn_prices_and_text_tables` | yes |  | inn prices, text table |
| `$C5:0286` | 3901 | `character_looks` | yes |  | frames, animations and looks of people |
| `$C5:11C3` | 426 | `room_handlers` | yes |  | handler tables of load events and tile triggers |
| `$C5:136D` | 17285 | `room_events` |  |  | load event and tile trigger lists |
| `$C5:56F2` | 2377 | `tile_steps_and_moves` |  |  | tile changes, movement scripts, tile swaps |
| `$C5:603B` | 7392 | `spawn_list_data` |  |  | object lists of the rooms |
| `$C6:0000` | 1696 | `directories` | yes |  | item directory, category tables, enemy stats, dictionary table, arena tables |
| `$C6:06A0` | 17227 | `map_entry_data` | yes |  | 709 map entries |
| `$C6:49EB` | 7204 | `room_headers` |  |  | room headers, palette lists, more map entries, animated tiles |
| `$C8:2000` | 1536 | `icon_palettes` | yes |  | palettes of the item icons |
| `$D4:1534` | 3392 | `move_speeds` |  |  | speeds in 16 directions |
| `$D4:2274` | 5494 | `move_paths` | yes |  | paths of moving objects |
| `$D5:0000` | 256 | `status_display_tiles` | yes |  | tiles of the status display |

## platinum

Used only in this area

| Start | Bytes | Block | Movable | Scene | What it holds |
|---|---|---|---|---|---|
| `$C1:B532` | 1203 | `falling_objects` | yes | platinum_4 | object types 5A to 5D |
| `$C2:8458` | 56 | `event_3b` | yes | platinum_4 | load event 3B |
| `$D4:7CB7` | 568 | `magnet_sphere` | yes |  | type 09 |
| `$D4:A832` | 9745 | `boss_platinum_shrine` | yes | platinum_boss | type 37 |

## events

Load events, tile triggers and text routines used in several areas

| Start | Bytes | Block | Movable | Scene | What it holds |
|---|---|---|---|---|---|
| `$C2:1BDA` | 1219 | `inns_and_saving` | yes |  | text routines 01 to 13 |
| `$C2:209D` | 4839 | `shop_buy_trade_sell` | yes |  | text routines 15 to 1E, menu Buy, Trade, Sell, Quit |
| `$C2:3384` | 2349 | `shop_buy_sell` | yes |  | text routines 1F to 23, menu Buy, Sell, Quit |
| `$C2:3CB1` | 1458 | `shop_buy` | yes |  | text routines 24 to 28, menu Buy, Quit |
| `$C2:4263` | 2539 | `shop_jades` | yes |  | text routines 29 to 2D |
| `$C2:61D3` | 5568 | `text_events` | yes |  | text routines 4D to 79 |
| `$C2:7793` | 2160 | `triggers` |  |  | doors, tile changes, scene change, tile triggers 02 to 05 and 19 |
| `$C2:8490` | 1214 | `events_0a_0b_22_23` | yes |  | load events 0A, 0B, 22, 23 and triggers 0B, 23 |
| `$C2:894E` | 447 | `event_0c` | yes |  | load event 0C |
| `$C2:8B0D` | 557 | `events_0d_0f_1a` | yes |  | load events 0D, 0F, 1A |
| `$C2:8D3A` | 776 | `events_18_33` | yes |  | load events 18, 33 and triggers 25, 33 |
| `$C2:9042` | 192 | `event_26` | yes |  | load event 26 |
| `$C2:917A` | 232 | `event_29` | yes |  | load event 29 |
| `$C2:93F9` | 619 | `events_2b_34` | yes |  | load events 2B (desert) and 34 (droog, platinum) |
| `$C2:9742` | 237 | `events_24_to_3e` | yes |  | short load events 24, 2E, 2F, 30, 32, 36 to 38, 3E |
| `$D4:37EA` | 1295 | `events_07_31` | yes |  | load events 07, 31 |
| `$D4:3CF9` | 859 | `event_08` | yes |  | load event 08 |
| `$D4:4054` | 825 | `event_10` | yes |  | load event 10 |
| `$D4:438D` | 956 | `event_11` | yes |  | load event 11 |
| `$D4:4749` | 651 | `events_09_20` | yes |  | load events 09, 20 |
| `$D4:4C16` | 947 | `event_1f` | yes |  | load event 1F |
| `$D4:5E31` | 914 | `chests` | yes |  | load event 01 |
| `$D4:61C3` | 599 | `event_0e` | yes |  | load event 0E |
| `$D4:66FA` | 231 | `event_1d` | yes |  | load event 1D |

## toronto

Used only in this area

| Start | Bytes | Block | Movable | Scene | What it holds |
|---|---|---|---|---|---|
| `$C2:516E` | 4197 | `arena_betting` | yes | arena | arena counter: match list, stakes, result (text routines 2E to 46) |
| `$D4:E18A` | 4876 | `arena_fighters` |  | arena | types 3C to 47 |

## castle

Used only in this area

| Start | Bytes | Block | Movable | Scene | What it holds |
|---|---|---|---|---|---|
| `$C2:80DC` | 892 | `event_13` | yes |  | load event 13 |
| `$C2:9664` | 222 | `trigger_2d` | yes | castle_2 | tile trigger 2D |
| `$C3:537F` | 2067 | `giant_skeleton` | yes |  | type 15 |
| `$C3:9C83` | 612 | `pig_drummer_2` |  |  | type 22 |
| `$D4:4FC9` | 719 | `event_14` | yes |  | load event 14 |
| `$D4:5298` | 1131 | `event_15` | yes | castle_2 | load event 15 |
| `$D4:5703` | 629 | `event_12` | yes | castle_1 | load event 12 |
| `$D4:5978` | 435 | `events_1b_1c` | yes |  | load events 1B, 1C |
| `$D4:871E` | 420 | `boss_child_2c` | yes | castle_boss | type 2C |
| `$D4:88C2` | 562 | `pig_drummer_3` |  |  | type 2E |
| `$D4:95A5` | 4749 | `boss_ice_castle` |  | castle_boss | types 35, 3B |
| `$D4:F496` | 662 | `enemy_54` | yes |  | type 54: pedestal that fires red shots |

## droog

Used only in this area

| Start | Bytes | Block | Movable | Scene | What it holds |
|---|---|---|---|---|---|
| `$C2:9102` | 120 | `event_28` | yes |  | load event 28 |
| `$C2:9262` | 407 | `event_2a` | yes |  | load event 2A |
| `$C3:B828` | 886 | `stone_head` | yes |  | type 27 |
| `$C3:BB9E` | 1448 | `bomb_skull` | yes |  | type 28 |
| `$D4:5B2B` | 774 | `event_27` | yes |  | load event 27 |
| `$D4:CE43` | 4935 | `dragon` | yes | dragon | load events 35, 39 |

## actors

People and enemies used in several areas

| Start | Bytes | Block | Movable | Scene | What it holds |
|---|---|---|---|---|---|
| `$C2:E78D` | 5554 | `enemy_drops` | yes |  | EnemyDie, drops, their frames |
| `$C3:3998` | 844 | `enemy_01` | yes |  | type 01 |
| `$C3:3CE4` | 628 | `mouse` | yes |  | types 02, 0B |
| `$C3:4712` | 975 | `blue_bat` | yes |  | type 06 |
| `$C3:4AE1` | 1570 | `fire_ball` |  |  | type 07 |
| `$C3:6180` | 2224 | `pig_drummer` |  |  | type 17 |
| `$C3:6A30` | 2368 | `woodnor` |  |  | types 18, 29, 2F |
| `$C3:7370` | 1901 | `armored_giant` |  |  | types 19, 30 |
| `$C3:7ADD` | 1107 | `enemy_1a` | yes |  | type 1A |
| `$C3:8CF3` | 1008 | `enemy_1f` |  |  | type 1F |
| `$C3:90E3` | 1620 | `hunchback` |  |  | types 20, 2A |
| `$C3:9737` | 1356 | `ghost_warrior` |  |  | type 21 |
| `$C3:9EE7` | 1959 | `skeleton` | yes |  | types 23, 31 |
| `$C3:A68E` | 2616 | `mace_swinger` |  |  | types 24, 2B, 32 |
| `$C3:B404` | 1060 | `stone_statue` | yes |  | type 26 |
| `$D4:67E1` | 2125 | `persons` | yes |  | load event 06 |
| `$D4:76AF` | 1544 | `scorpion` | yes |  | types 08, 2D |

## tower

Used only in this area

| Start | Bytes | Block | Movable | Scene | What it holds |
|---|---|---|---|---|---|
| `$C3:3F58` | 1427 | `eye` | yes | tower_2 | type 03 |
| `$C3:44EB` | 551 | `skull` | yes | tower_1 | type 05 |
| `$C3:C146` | 1803 | `boss_tower_of_light` | yes | tower_boss | type 33 |
| `$D4:641A` | 736 | `event_17` | yes | tower_3 | load event 17 |

## worm

Used only in this area

| Start | Bytes | Block | Movable | Scene | What it holds |
|---|---|---|---|---|---|
| `$C3:5103` | 636 | `giant_beetle` |  | worm | type 0C |

## ruins

Used only in this area

| Start | Bytes | Block | Movable | Scene | What it holds |
|---|---|---|---|---|---|
| `$C3:5B92` | 1518 | `drag_queen` | yes |  | type 16 |
| `$C3:8281` | 1624 | `tetsujin` |  |  | type 1D |
| `$C3:88D9` | 1050 | `mimic_chest` | yes |  | type 1E |
| `$C3:B0C6` | 830 | `round_spinner` | yes |  | type 25 |
| `$D4:49D4` | 578 | `event_1e` | yes | ruins_1 | load event 1E |
| `$D4:82B0` | 1134 | `laser_turret` | yes |  | types 0E, 1C |
| `$D4:8AF4` | 2737 | `boss_abell_ruins` | yes | ruins_boss | type 34 |

## fields

Used only in this area

| Start | Bytes | Block | Movable | Scene | What it holds |
|---|---|---|---|---|---|
| `$C3:7F30` | 849 | `harpy` |  | field_5 | type 1B |
| `$D4:702E` | 1665 | `sand_worm` | yes | desert | type 04 |
| `$D4:7EEF` | 273 | `tornado` |  | desert | type 0D |
| `$D4:8000` | 688 | `tornado_b` |  | desert | type 0D, second half |

## texts

Texts

| Start | Bytes | Block | Movable | Scene | What it holds |
|---|---|---|---|---|---|
| `$C6:660F` | 4753 | `room_and_event_texts` | yes |  | texts and names |
| `$C8:DEB8` | 6968 | `item_texts` | yes |  | item names and descriptions |
| `$D2:0000` | 781 | `menu_texts_a` | yes |  | menu and message texts |
| `$D2:030D` | 538 | `names` | yes |  | names of fairies, places, fighters |
| `$D2:0527` | 902 | `menu_texts_b` | yes |  | menu texts |
| `$D7:0000` | 32768 | `dialogue_a` | yes |  | dialogue |
| `$D7:8000` | 32768 | `dialogue_b` | yes |  | dialogue, after the page border |
