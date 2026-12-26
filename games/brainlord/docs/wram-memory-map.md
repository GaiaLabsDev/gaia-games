# WRAM memory map

Addresses in bank `$7E` (`$0000`–`$1FFF` is also visible in the banks `$00`–`$3F`). `regions/us/mnemonics.json` holds the rows that have a name. A name is given only where the code that writes and reads the address shows what it is; the last column names that code.

## Direct page

| Address | Size | Use | Seen in |
|---|---|---|---|
| `$72`–`$7F` | | arguments and scratch values | everywhere |

## Named addresses

| Address | Name | Size | Use | Seen in |
|---|---|---|---|---|
| `$0000` | `body_box_left` | 2 | body box of the player in the room, +`$1000` (`HitPlayer` tests boxes against it) | `PlayerBodyBoxSet`, `BodyBoxOverlapTest` |
| `$0002` | `body_box_right` | 2 |  | `PlayerBodyBoxSet` |
| `$0004` | `body_box_top` | 2 |  | `PlayerBodyBoxSet` |
| `$0006` | `body_box_bottom` | 2 |  | `PlayerBodyBoxSet` |
| `$0008` | `body_box_owner` | 2 | slot that owns the body box; 0 = the player cannot be hit this frame | `PlayerBodyBoxSet`, `MainLoopObjects` |
| `$0014` | `shield_box_left` | 2 | box of the raised shield in the room, +`$1000` | `PlayerShieldBoxSet`, `BoxTouchesShield` |
| `$0016` | `shield_box_right` | 2 |  | `PlayerShieldBoxSet` |
| `$0018` | `shield_box_top` | 2 |  | `PlayerShieldBoxSet` |
| `$001A` | `shield_box_bottom` | 2 |  | `PlayerShieldBoxSet` |
| `$001C` | `shield_box_owner` | 2 | slot that owns the shield box | `PlayerShieldBoxSet`, `EnemyHitByShieldQuiet` |
| `$0064` | `box_left` | 2 | box of the calling object in the room (`BoxToWorld`) | `BoxToWorld`, `BoxTouches` |
| `$0066` | `box_right` | 2 |  | `BoxToWorld` |
| `$0068` | `box_top` | 2 |  | `BoxToWorld` |
| `$006A` | `box_bottom` | 2 |  | `BoxToWorld` |
| `$0082` | `arg_ptr1` | 3 | first long pointer given to a routine | everywhere |
| `$0085` | `arg_ptr2` | 3 | second long pointer | everywhere |
| `$0088` | `arg_ptr3` | 3 | third long pointer | everywhere |
| `$008B` | `arg_ptr4` | 3 | fourth long pointer | everywhere |
| `$0097` | `record_ptr` | 3 | record found by `ItemRecordFind`, `JadeRecordFind`, `ArenaMatchFind` | `item_functions` |
| `$0094` | `jade_stats_ptr` | 3 | record of a jade in the ROM, found by `JadeStatsFind` | `JadeStatsFind`, `EnemyDropsJadeAdd50` |
| `$009E` | `anim_ended` | 1 | `$FF` when the animation went back to its first frame in this call, else 0 | `sprite_animation` |
| `$009F` | `anim_new_frame` | 1 | `$FF` when a new frame was set up in this call, else 0 | `sprite_animation` |
| `$00A1` | `random_seed` | 2 | seed of `RandomNext` | `RandomNext`, `emulation_reset_00F7FA` |
| `$00A5` | `nmi_flag` | 1 | bit 0: set by the NMI, the main loop waits for it | `native_nmi_00F74A`, `MainLoop` |
| `$00A9` | `player_action` | 2 | what the player's action does (number of an entry in a routine table) | [room-loading.md](code/room-loading.md) |
| `$00AC` | `text_speed` | 1 | text speed | `TextStep` |
| `$00AD` | `text_speed_count` | 1 | countdown of the text speed | `TextStep` |
| `$00B3` | `cell_props_ptr` | 3 | cell properties of the room | `PlayerCellUnderTest` |
| `$00BC` | `buffer_7f_ptr` | 3 | bank `$7F` buffer (cell map; also the stack of the flood fill) | `emulation_reset_00F7FA`, `ShowConnectedFill` |
| `$00C5` | `object_running` | 2 | slot of the object that is running | `MainLoopObjects` |
| `$00C7` | `sprite_buffer_full` | 1 | bit 7 set: the sprite buffer is full, nothing more is drawn this frame | `AnimDraw`, `AnimDrawBufferFull` |
| `$00C8` | `sprite_buffer_full_prev` | 1 | sprite_buffer_full of the frame before | `code_01DAD4` |
| `$00C9` | `sprite_buffer2_ptr` | 3 | where the next sprite goes in the second sprite buffer (`$7E:2400` at the start of a frame) | `SpriteLayer2ListInit`, `SpriteLayer2Add` |
| `$00CC` | `sprite_buffer_ptr` | 3 | where the next sprite goes in the sprite buffer (`$7E:2480` at the start of a frame) | `SpriteLayerListInit`, `AnimDraw` |
| `$00CF` | `sheets_queued` | 1 | sprite sheets queued for upload in this frame, at most 2 | `AnimStart`, `SpriteUploadFull` |
| `$0120` | `sprite_palette_ids` | 1 | 6 places of 2 bytes: palette id, then its number of users | `SpritePaletteAlloc` |
| `$0121` | `sprite_palette_users` | 1 |  | `SpritePaletteAlloc`, `SpritePaletteFree` |
| `$0130` | `sprite_sheet_users` | 1 | 6 places of 5 bytes: number of users, then the pointer to the graphics | `SpriteSheetShare`, `SpriteSheetFree` |
| `$0150` | `room_width` | 2 | always `$0800` | `RoomLoad` |
| `$0152` | `camera_x` | 2 | left edge of the screen in the room | `PlayerCameraFollow`, `ObjectToScreen` |
| `$0154` | `camera_x_prev` | 2 | last value, to see when a new column is needed | `CameraScrollX` |
| `$0156` | `room_height` | 2 | always `$0800` | `RoomLoad` |
| `$0158` | `camera_y` | 2 | top edge of the screen in the room | `PlayerCameraFollow`, `ObjectToScreen` |
| `$015A` | `camera_y_prev` | 2 | | `CameraScrollY` |
| `$015C` | `vblank_queue_read` | 2 | ring `$7E:4380`, `$11` bytes per entry (routine, two pointers, four words), run in vertical blank | `VBlankQueuePush` |
| `$015E` | `vblank_queue_write` | 2 | | `VBlankQueuePush` |
| `$0164` | `vram_word_queue_read` | 2 | ring `$7E:4C00`, 8 bytes per entry (VRAM address, value, VMAIN), at most 6 per frame | `VramWordQueueRun` |
| `$0166` | `vram_word_queue_write` | 2 | | `VramWordPush` |
| `$0168` | `joy_lock_timer` | 2 | frames for which the buttons read as 0 | `JoypadUpdate` |
| `$016A` | `joy_held` | 2 | buttons held | `JoypadEdges` |
| `$016C` | `joy_pressed` | 2 | buttons that went down this frame | `JoypadEdges` |
| `$016E` | `joy_prev` | 2 | held in the frame before | `JoypadEdges` |
| `$0170` | `joy_released` | 2 | buttons that went up this frame | `JoypadEdges` |
| `$0176` | `button_attack` | 2 | button mask, from the key menu | `ButtonsFromKeys` |
| `$0178` | `button_jump` | 2 | | `ButtonsFromKeys` |
| `$017A` | `button_defense` | 2 | | `ButtonsFromKeys` |
| `$017C` | `button_enter` | 2 | | `ButtonsFromKeys` |
| `$017E` | `button_cancel` | 2 | | `ButtonsFromKeys` |
| `$0180` | `button_enter_cancel` | 2 | both together | `ButtonsFromKeys` |
| `$0182` | `key_attack` | 1 | choice in the key menu: 0 A, 1 B, 2 X, 3 Y (`key_button_bits`); starts as B | `KeysDefault` |
| `$0183` | `key_jump` | 1 | starts as A | `KeysDefault` |
| `$0184` | `key_defense` | 1 | starts as Y | `KeysDefault` |
| `$0186` | `key_enter` | 1 | starts as B | `KeysDefault` |
| `$0187` | `key_cancel` | 1 | starts as A | `KeysDefault` |
| `$0188` | `sound_queue_write` | 2 | ring `$7E:5540`, 64 bytes | `SoundQueuePush` |
| `$018A` | `sound_queue_read` | 2 | | `SoundQueueRun` |
| `$018E` | `room_spawn_list` | 3 | pointer to the spawn list | `RoomLoad`, `SpawnListIfFlag` |
| `$0191` | `room_door_list` | 3 | pointer to the door list | `DoorCheck` |
| `$0194` | `player_no_damage` | 2 | while set, `HitPlayer` does nothing; cleared when the button lock ends | `HitPlayer`, `JoypadUpdate` |
| `$0196` | `equipment_changed` | 1 | not 0: the weapon graphics and the values of the equipment are loaded again | `MenuItemEquip`, `PlayerAnimDraw` |
| `$0197` | `m7a_shadow` | 2 | mode 7 matrix; `$0199` B, `$019B` C, `$019D` D | `WriteScrollRegisters` |
| `$0199` | `m7b_shadow` | 2 | | `WriteScrollRegisters` |
| `$019B` | `m7c_shadow` | 2 | | `WriteScrollRegisters` |
| `$019D` | `m7d_shadow` | 2 | | `WriteScrollRegisters` |
| `$019F` | `m7a_split` | 2 | matrix for the lines below the split of a Mode 7 screen | `native_irq_00F701` |
| `$01A5` | `m7d_split` | 2 |  | `native_irq_00F701` |
| `$01A7` | `m7x_offset` | 2 | added to the scroll value for `M7X` | `WriteScrollRegisters` |
| `$01A9` | `m7y_offset` | 2 | added to the scroll value for `M7Y` | `WriteScrollRegisters` |
| `$01AB` | `hdma_table0_end` | 2 | where the next entry of the HDMA table of channel 0 goes, in `$7E` (`$8C00` or `$9200` at the start of a frame) | `HdmaTableSwap`, `HdmaTable0Add` |
| `$01AD` | `hdma_table1_end` | 2 | the same for channel 1 (`$8E00` or `$9400`) | `HdmaTable1Add` |
| `$01AF` | `hdma_table2_end` | 2 | the same for channel 2 (`$9000` or `$9600`) | `HdmaTable2Add` |
| `$01B1` | `hdma_enable_next` | 1 | channels for the next frame, cleared when taken | `HdmaTableSwap` |
| `$01B4` | `hdma_enable` | 1 | value written to `HDMAEN` | `HdmaTableSwap` |
| `$01B5` | `hdma_tables_fixed` | 1 | not 0: the tables are not swapped each frame and `HdmaTable0Add` does not end the table | `HdmaTableSwap`, `ScrollEffectsHdmaChannels` |
| `$01B8` | `debug_unlocked` | 1 | `$56` = the debug menu can be opened | `DebugFrameInput` |
| `$01B9` | `debug_time` | 1 | switched by the debug page Time | `DebugTimeOn`, `DebugTimeOff` |
| `$01BC` | `debug_slow` | 1 | switched by the debug page Slow | `DebugSlowOn`, `DebugSlowOff` |
| `$01BD` | `debug_set` | 1 | switched by the debug page Set | `DebugSetOn`, `DebugSetOff` |
| `$01BE` | `debug_memory_address` | 2 | address the debug page Memory shows | `DebugMenuMemory` |
| `$01C0` | `debug_escape` | 1 | switched by the debug page Escape | `DebugEscapeOn`, `DebugEscapeOff` |
| `$01C1` | `debug_flag` | 2 | flag number on the Flag page of the debug menu | `DebugFlagToggle` |
| `$01C3` | `debug_task` | 1 | switched by the debug page Task | `DebugTaskOn`, `DebugTaskOff` |
| `$01C4` | `debug_music` | 1 | music number on the Sound page | `DebugMusicPlay` |
| `$01C5` | `debug_sound` | 1 | sound number on the Sound page | `DebugSoundPlay` |
| `$01C6` | `debug_warp` | 2 | place number on the Warp page | `DebugWarp` |
| `$0330` | `sprite_upload_vram` | 2 | one sprite upload per frame: VRAM address | `UploadTileBlock` |
| `$0334` | `sprite_upload_row_size` | 2 | `$0040` = 2 rows of 2 tiles, `$0080` = 4 rows of 4 tiles | `UploadTileBlock` |
| `$0338` | `sprite_upload_source` | 3 | 0 = nothing to do | `UploadTileBlock` |
| `$033A` | `sprite_upload_source_bank` | 1 | bank of `sprite_upload_source` | `UploadTileBlock` |
| `$033C` | `nmi_counter` | 2 | counted by the NMI | `native_nmi_00F74A` |
| `$033E` | `frame_counter` | 2 | counted once per pass of the main loop | `MainLoopObjects` |
| `$0340` | `sprite_layer2_next` | 2 | next free entry of the second draw order list (`$1D10`-`$1D40`, 8 bytes each) | `SpriteLayer2Add` |
| `$0342` | `sprite_layer_next` | 2 | next free entry of the draw order list (`$1D50`-`$1E80`, 8 bytes each) | `SpriteLayerAdd` |
| `$0344` | `camera_step_x` | 2 | camera movement of this frame | `CameraScrollX` |
| `$0346` | `camera_step_y` | 2 | | `CameraScrollY` |
| `$035C` | `map_draw_vram` | 2 | video memory address of the map corner the next row or column goes to | `MapDrawVramBg1`, `MapDrawVramBg2` |
| `$035E` | `scroll_new_edges` | 2 | edges to draw: bit 0 left, 1 right, 2 top, 3 bottom | `CameraScrollX`, `CameraScrollY` |
| `$0362` | `bg1_scroll_x` | 2 | | `WriteScrollRegisters` |
| `$0364` | `bg1_scroll_y` | 2 | | `WriteScrollRegisters` |
| `$0366` | `bg1_scroll_x_split` | 2 | scroll value for the lines below the split of a Mode 7 screen | `native_irq_00F701` |
| `$0368` | `bg2_scroll_x` | 2 | | `WriteScrollRegisters` |
| `$036A` | `bg2_scroll_y` | 2 | | `WriteScrollRegisters` |
| `$036C` | `bg3_scroll_y` | 2 | | `WriteScrollRegisters` |
| `$036E` | `bg3_window_offset_y` | 2 | added to it; moves the windows in and out | `MenuFieldWatch`, `MenuFieldTalkStart` |
| `$0370` | `shake_x` | 2 | added to the BG1 scroll | `WriteScrollRegisters`, `ItemWarpGateShake` |
| `$0372` | `shake_y` | 2 | | `WriteScrollRegisters`, `BlockDropLandShake` |
| `$0374` | `gold` | 3 | at most 9,999,999 | `GoldAdd`, `GoldPay` |
| `$0376` | `gold_high` | 1 | third byte of `gold` | `GoldAdd`, `GoldPay` |
| `$0378` | `play_time_ticks` | 1 | play time: 225 ticks of 16 frames are one minute | `native_nmi_00F74A` |
| `$0379` | `play_time_minutes` | 1 | | `native_nmi_00F74A` |
| `$037A` | `play_time_hours` | 1 | goes back to 0 at 99 | `native_nmi_00F74A` |
| `$037B` | `after_fade_in` | 1 | number of the thing to do after the fade-in (texts, the end of an arena match), 0 = nothing; the main menu stays closed until then | `FadeInAfterUploadsStep`, `MenuFieldWatch` |
| `$037C` | `save_slot` | 2 | file in use, 0 or 1 | `SaveLoad`, `SaveGame` |
| `$037E` | `return_point` | 1 | number of the return point used after a defeat | `PlayerReturn` |
| `$037F` | `return_fade_in_text` | 1 | copied to `after_fade_in` when the player is brought back to a return point | `PlayerReturn` |
| `$0382` | `gold_to_add` | 2 | gold that is still counted up in the status display | `ItemMagicWalletObject` |
| `$0384` | `object_free_read` | 2 | ring `$7E:8000` of free object slots | `ObjectSpawn` |
| `$0386` | `object_free_write` | 2 | | `ObjectUnlink` |
| `$0388` | `object2_free_read` | 2 | the same for the second list | `ObjectSpawnList2` |
| `$038A` | `object2_free_write` | 2 | | `ObjectDeleteList2` |
| `$038C` | `music_current` | 2 | music word that plays, `$FFFF` = none | `MusicIfFlag`, `RoomLoad` |
| `$038F` | `music_next` | 2 | music word that was asked for | `MusicStopIfChanged`, `RoomLoad` |
| `$0392` | `demo_number` | 1 | which of the three title demos comes next | `TitleSeqAttractDemo` |
| `$0393` | `title_start_allowed` | 1 | set once the Push Start screen has run its time; then Start also works during the demo | `TitleSeqPushStartTest`, `TitleStartPressed` |
| `$0394` | `pause_a` | 1 | pause counters. While one is set most objects stand still; `pause_a` also stops the display queue | `MainLoopObjects` |
| `$0395` | `pause_a_change` | 1 | added to it at the end of the frame | `MainLoopObjects` |
| `$0396` | `pause_b` | 1 | | `MainLoopObjects` |
| `$0397` | `pause_b_change` | 1 | | `MainLoopObjects` |
| `$0398` | `effect_count` | 1 | effects that exist | `ObjectInitEffect`, `EffectDelete` |
| `$0399` | `arrival_direction` | 1 | map entry +0: the way the player faces on arrival, 0 up, 1 right, 2 down, 3 left | `RoomLoad`, `PlayerStart` |
| `$039B` | `object_count` | 1 | objects in the first list | `ObjectSpawn`, `MainLoopObjects` |
| `$039C` | `object_deleted_count` | 1 | subtracted from it once per frame | `MainLoopObjects` |
| `$039D` | `object2_count` | 1 | objects in the second list | `ObjectSpawnList2`, `MainLoopObjects` |
| `$039E` | `object2_deleted_count` | 1 | | `MainLoopObjects` |
| `$039F` | `hp_shown` | 1 | HP the meter was last drawn for | `PlayerAndCompanionsRun`, `HpDraw` |
| `$03A0` | `vblank_queue_wait` | 1 | set to 1 by the menus, shops and `ArenaMatchStart` after a window was sent; `VBlankQueueRunOne` lowers it when it finds the display queue empty | `VBlankQueueRunOne`, menu and shop windows, `ArenaMatchStart` |
| `$03A1` | `dark_room` | 1 | not 0: layer 2 darkens the room and is moved so that its bright spot follows the Jade of Light | `RoomDarkStart`, `JadeLightBg2Follow` |
| `$03A2` | `map_random_cells` | 1 | set by load event `$28`: cells of two kinds are changed at random while the map is drawn | `RandomCellChanges`, `MapRandomCellAt` |
| `$03A3` | `fall_cells_on` | 1 | not 0: the player falls on cells with the property `$4B` | `PlayerControl`, `PlayerFall` |
| `$03A4` | `floor_trap_on` | 1 | 1 = cells of kind 8 hurt; switched by the commands 4 and 5 of a tile animation, so that the damage follows the picture | `TileAnimRun`, `PlayerCellUnderTestSub` |
| `$03A5` | `map_entry_fall` | 3 | map entry +5: where the player goes after falling through the floor | `RoomLoad`, `PlayerFallingStep`, `FallSceneChangeStart` |
| `$03A7` | `map_entry_fall_bank` | 1 | bank of `map_entry_fall` | `FallSceneChangeStart` |
| `$03A8` | `map_entry_next` | 3 | pointer to the map entry to load | `RoomLoad` |
| `$03AA` | `map_entry_next_bank` | 1 | bank of `map_entry_next` | `SceneChangeFromRecord` |
| `$03AB` | `return_point_here` | 1 | return point of this place; saving and staying at an inn use it | `SaveGame`, `TextFn08InnArcs` |
| `$03AC` | `scene_reload` | 1 | not 0: load the room of `map_entry_next` | `GameSceneReload` |
| `$03AE` | `text_box_low` | 1 | not 0: the dialogue box stands 32 lines lower | `TextFn44BoxPlaceLower`, `MenuFieldWatch` |
| `$03AF` | `scroll_effect_on` | 1 | set by `BandScrollEffectObject` and load event `$24`; no reader found | `BandScrollEffectObject` |
| `$03B0` | `room_no_cell_timers2` | 1 | room header +51 bit 0: `CellTimersStart2` is not run | `RoomLoad`, `SpellPhaserCellChange` |
| `$03B2` | `room_no_cell_timers1` | 1 | room header +51 bit 2: `CellTimersStart1` is not run | `RoomLoad`, `SpellIceCellChange` |
| `$03B3` | `room_no_warp_gate` | 1 | room header +20 bit 1: the Warp Gate cannot be used, and the main menu has 4 entries, not 5 | `ItemUse`, `MenuMainOpen` |
| `$03B4` | `room_no_magic` | 1 | room header +20 bit 0: no magic here | `PlayerMagicCharge` |
| `$03B5` | `room_no_xray_glasses` | 1 | room header +20 bit 2: the X-Ray Glasses cannot be used | `ItemUse` |
| `$03B6` | `room_push_cells` | 1 | room header +20 bit 3: pushing cells works as in `PlayerPushFromCell` | `PlayerCellUnderTest` |
| `$03B7` | | 4 | one byte for each kind of pushing cell (property 2 to 5): not 0, that cell also takes 1 HP; $03B7 is switched by the commands 7 and 8 of a tile animation, the other three by commands no list uses | `TileAnimRun`, `PlayerCellUnderTest` |
| `$03BD` | `nmitimen_shadow` | 1 | registers are written once per frame from these copies | `MainLoop` |
| `$03BE` | `htime_shadow` | 2 | | `MainLoop` |
| `$03C0` | `vtime_shadow` | 2 | | `MainLoop` |
| `$03C2` | `tm_shadow` | 1 | written with `TM`, never read | `Mode7ScreenLoad` |
| `$03C3` | `ts_shadow` | 1 | written with `TS`, never read | `Mode7ScreenLoad` |
| `$03C4` | `inidisp_shadow` | 1 | brightness, bit 7 = screen off | `MainLoop`, `ScreenOffWait` |
| `$03C5` | `fade_step` | 1 | signed step for the brightness, 0 = no fade | `FadeStep` |
| `$03C7` | `joy1_raw` | 2 | controller as read; the demos write their recording here | `ReadJoypad1`, `TitleSeqAttractDemo` |
| `$03C8` | `joy1_raw_high` | 1 | high byte of `joy1_raw` | `ReadJoypad1` |
| `$03C9` | `joy1_raw_pressed` | 2 | | `ReadJoypad1` |
| `$03CB` | `cgwsel_shadow` | 1 | written with `CGWSEL`, never read | `Mode7ScreenLoad` |
| `$03CC` | `cgadsub_shadow` | 1 | | `MainLoop` |
| `$03CD` | `coldata_shadow` | 1 | | `MainLoop` |
| `$03CE` | `shop_list` | 3 | pointer to the shop's list | `ShopListBuild` |
| `$03D0` | `shop_list_bank` | 1 | bank of `shop_list` | `ShopListBuild` |
| `$03D1` | `list_count` | 1 | lines in the list that is shown | `ShopListBuild`, `ItemWarpGateList` |
| `$03D2` | `person_list_length` | 1 | bytes in the movement list of a person at `$7E:8058` | `TextFn59PersonListNew` |
| `$03D3` | `player_list_length` | 1 | bytes in the movement list of the player at `$7E:8078` | `TextFn66PlayerListNew` |
| `$03D4` | `text_pointer` | 3 | next character of the text | `TextStep` |
| `$03D5` | `text_pointer_high` | 1 | second byte of `text_pointer`; written together with the bank | `PersonTalkStartStep` |
| `$03D6` | `text_pointer_bank` | 1 | bank of `text_pointer` | `TextStep` |
| `$03D7` | `text_column` | 1 | | `TextCharAddress` |
| `$03D8` | `text_line` | 1 | 0–3 | `TextCharAddress`, `TextNewLine` |
| `$03DB` | `text_state` | 1 | bit 0: the text has ended; bit 1: it waits for a routine called with `$F6` | `TextEnd`, `TextCallRoutine` |
| `$03DC` | `text_word_pos` | 1 | place inside a dictionary word | `TextDictionary` |
| `$03DD` | `text_word_pos_inner` | 1 | place inside a word that stands in another word | `TextDictionary` |
| `$03DE` | `text_word_is_inner` | 1 | not 0: such an inner word is being drawn | `TextDictionary` |
| `$03DF` | `text_wait` | 1 | steps left while the box scrolls or closes; bit 0 = the Yes / No box is open | `TextJump`, `TextYesNo` |
| `$03E0` | `text_highlight` | 1 | switched by character `$82` | `TextHighlight` |
| `$03E1` | `text_routine_state` | 1 | 1 = the routine called with `$F6` runs, 2 = the text ends with it | `TextCallRoutine` |
| `$03E2` | `typing_sound_on` | 1 | not 0 while the typing sound plays | `TypingSoundStart`, `TypingSoundStop` |
| `$0460` | `status_display_off` | 1 | not 0: HP, gold and jades are not drawn | `StatusDisplayOff`, `PlayerAndCompanionsRun` |
| `$046A` | `camera_lock` | 2 | not 0: the camera does not follow the player | `PlayerCameraFollow` |
| `$0470` | `attract_mode` | 2 | title sequence object (slot 0) +`$70`: `$FFFF` on the title screen and during the attract demo; then the buttons are not read, `Random` gives 0 and the inns do nothing | `TitleSeqToDemo`, `TitleSeqAttractDemo` |
| `$0474` | `player_step_x` | 2 | added once to the position of the player | `PlayerStart` |
| `$0476` | `player_step_y` | 2 |  | `PlayerStart` |
| `$0480` | `menu_handler` | 3 | menu slot +`$00` (first menu slot; `$nn, X` in menu code is named here): handler | [menus.md](code/menus.md) |
| `$04B0` | `menu_window` | 3 | menu slot +`$30`: window record | `MenuInit` |
| `$04B3` | `menu_answer` | 1 | menu slot +`$33`: answer of the menu opened from here: 0 = went back, 2 = this menu ends too, 4 = as set by `MenuLeave4` | `MenuBack`, `MenuLeave2`, `MenuLeave4` |
| `$04BA` | `menu_lines` | 3 | menu slot +`$3A`: lines | `MenuInit` |
| `$04BD` | `menu_line_handlers` | 3 | menu slot +`$3D`: handlers of the lines | `MenuInit` |
| `$088F` | `player_hit_timer` | 1 | field +`$0F`: time during which the player cannot be hit | `HitPlayer` |
| `$0890` | `player_screen_x` | 2 | field +`$10`: position on the screen | `ObjectToScreen` |
| `$0892` | `player_sort_y` | 2 | field +`$12`: the line that decides what is in front | `ObjectToScreen` |
| `$0894` | `player_screen_y` | 2 | field +`$14` | `ObjectToScreen` |
| `$0896` | `barrier_capsule_on` | 1 | player +`$16`: the Barrier Capsule works | `ItemBarrierCapsule` |
| `$0897` | `power_capsule_on` | 1 | player +`$17`: the Power Capsule works | `ItemPowerCapsule` |
| `$089F` | `player_flags` | 1 | field +`$1F`: bits of the player's state; bit 6 is set by things that push the player | `PlayerAndCompanionsRun` |
| `$08A1` | `player_x` | 2 | field +`$21` of the player's slot | `PlayerFollowObject` |
| `$08A4` | `player_y` | 2 | field +`$24` | `PlayerFollowObject` |
| `$08AB` | `player_jump_y` | 1 | field +`$2B`: height above the ground, negative in the air | `PowerCapsuleEffect`, `FireBallPlayerNearGround` |
| `$08B2` | `player_body_box` | 3 | field +`$32`: the player's body box | `PlayerBodyBoxSet` |
| `$08B8` | `player_shield_box` | 3 | field +`$38`: the box of the raised shield | `PlayerShieldBoxSet` |
| `$08BB` | `player_guard` | 1 | field +`$3B`; raised by the Drop of Protect | `ItemDropOfProtect`, `PlayerDefensePower` |
| `$08C2` | `player_hp` | 2 | field +`$42` | `HitPlayer`, `HpDraw` |
| `$08C4` | `player_hp_max` | 2 | field +`$44` | `HpAddOne`, `HpDraw` |
| `$08CA` | `player_power` | 2 | field +`$4A`; raised by the Source of Power | `ItemSourceOfPower`, `PlayerAttackPower` |
| `$08D1` | `magic_count` | 1 | field +`$51`: magics owned | `MagicAdd` |
| `$08DC` | `player_condition` | 2 | field +`$5C`: bit 15 poisoned, 14 numbed (cured by the two herbs), 13 defense doubled, 12 attack doubled | `PlayerAttackPower`, `PlayerDefensePower` |
| `$08E2` | `player_direction` | 1 | field +`$62`: bits 0–1 = up, right, down, left | `PlayerReachesObject` |
| `$08E4` | `player_push_block` | 1 | field +`$64`: not 0 = the player pushes a block; the blocks of the events `$08`, `$11`, `$12`, `$14` move then | `BoulderPushWait` |
| `$08E7` | `player_push_flags` | 1 | field +`$67`: bit 0 = keep `player_push_x` and `player_push_y` for the next frame | `PlayerAndCompanionsRun` |
| `$08E8` | `player_carrier` | 2 | field +`$68`: slot of the object the player stands on | `PlayerAndCompanionsRun` |
| `$08EA` | `player_push_x` | 2 | field +`$6A`: speed given to the player by that object or a push | `PlayerAndCompanionsRun` |
| `$08EC` | `player_push_y` | 2 | field +`$6C` | `PlayerAndCompanionsRun` |
| `$08EE` | `player_object_flags` | 2 | field +`$6E`: the flags every object has | `PlayerReachesObject` |
| `$08F2` | `tile_anim_pause` | 1 | not 0: the animated background tiles stand still | `TileAnimRun` |
| `$0900` | `jade_1` | 1 | number of the jade in slot `$0A00`, 0 = none | `JadeSlot1Start` |
| `$0901` | `jade_2` | 1 | number of the jade in slot `$0A80`, 0 = none | `JadeSlot2Start` |
| `$0F00` | `obj_handler` | 3 | object slot +`$00` (first slot of the list; `$nn, X` in object code is named here): handler | [actor-system.md](code/actor-system.md) |
| `$0F03` | `obj_priority` | 1 | object +`$03`: priority | `ObjectSpawn` |
| `$0F04` | `obj_prev` | 2 | object +`$04`: previous slot in the list | `ObjectUnlink` |
| `$0F06` | `obj_next` | 2 | object +`$06`: next slot in the list | `ObjectUnlink` |
| `$0F08` | `obj_anim` | 3 | object +`$08`: animation | `sprite_animation` |
| `$0F0B` | `obj_anim_steps` | 1 | object +`$0B`: step count of the animation | `sprite_animation` |
| `$0F0C` | `obj_anim_step` | 1 | object +`$0C`: step of the animation | `sprite_animation` |
| `$0F0D` | `obj_anim_time` | 1 | object +`$0D`: time left of the step | `sprite_animation` |
| `$0F0E` | `obj_oam_attr` | 1 | object +`$0E`: bits added to the sprite attribute byte; `$30` = priority 3, `$20` = priority 2 | `AnimDraw` |
| `$0F0F` | `obj_hit_timer` | 1 | object +`$0F`: time during which it cannot be hit | `HitPlayer` |
| `$0F10` | `obj_screen_x` | 2 | object +`$10`: position on the screen | `ObjectToScreen` |
| `$0F12` | `obj_sort_y` | 2 | object +`$12`: the line that decides what is in front | `ObjectToScreen` |
| `$0F14` | `obj_screen_y` | 2 | object +`$14` | `ObjectToScreen` |
| `$0F16` | `obj_spawn_record` | 2 | object +`$16`: its record in the copy of the spawn list, 0 = none | `spawn_lists` |
| `$0F18` | `obj_stats` | 2 | object +`$18`: enemy stats record | `EnemyLoadStats` |
| `$0F1A` | `obj_gfx` | 3 | object +`$1A`: graphics | `SpriteSheetShare` |
| `$0F1D` | `obj_vram_slot` | 1 | object +`$1D`: VRAM slot | `SpriteSheetShare` |
| `$0F1E` | `obj_palette_slot` | 1 | object +`$1E`: palette slot | `SpritePaletteAlloc` |
| `$0F1F` | `obj_palette_id` | 1 | object +`$1F`: palette id | `SpritePaletteAlloc` |
| `$0F20` | `obj_x_frac` | 1 | object +`$20`: X in 1/256 pixel | `ObjectMoveCollide` |
| `$0F21` | `obj_x` | 2 | object +`$21`: X in whole pixels | `ObjectMoveCollide` |
| `$0F23` | `obj_y_frac` | 1 | object +`$23`: Y in 1/256 pixel | `ObjectMoveCollide` |
| `$0F24` | `obj_y` | 2 | object +`$24`: Y in whole pixels | `ObjectMoveCollide` |
| `$0F26` | `obj_speed_x` | 2 | object +`$26`: speed X, 1/256 pixel per frame | `ObjectSetSpeed4` |
| `$0F28` | `obj_speed_y` | 2 | object +`$28`: speed Y | `ObjectSetSpeed4` |
| `$0F2A` | `obj_move_script` | 3 | object +`$2A`: movement script | `MoveScriptStart` |
| `$0F2D` | `obj_path_pos` | 1 | object +`$2D`: position in the path | `MoveScriptStep` |
| `$0F2E` | `obj_step_set` | 1 | object +`$2E`: step set | `MoveScriptStep` |
| `$0F2F` | `obj_move_dir` | 1 | object +`$2F`: direction and repeat count | `MoveScriptStep` |
| `$0F34` | `obj_enemy_id` | 1 | object +`$34`: enemy id | `EnemyInit` |
| `$0F38` | `obj_status` | 1 | object +`$38`: status: bit 1 half speed (the Slow spell), bit 2 stopped (the Stop spell). `EnemyHitByMagicQuiet` ORs in the spell object's +`$36` (`SpellSlow` `$02`, `SpellStop` `$04`); `ObjectSetSpeedAt` halves or zeroes the speed, `EnemySlowAnim` slows the animation; the spell clears its bit when it ends (`SpellOnTargetStart`, `SpellStopFly`). In US the bosses of the Abell Ruins and the Platinum Shrine clear both bits before each move, so the two spells do not hold on them; JP does that only once in the Platinum Shrine boss (see `us-jp-differences.md`) | `enemy_common` |
| `$0F3E` | `obj_sounds` | 1 | object +`$3E`: sounds: high nibble hit, low nibble death | `EnemyLoadStats` |
| `$0F42` | `obj_hp` | 2 | object +`$42`: hit points | `EnemyLoadStats` |
| `$0F44` | `obj_hp_max` | 2 | object +`$44`: most hit points | `EnemyLoadStats` |
| `$0F48` | `obj_attack` | 2 | object +`$48`: attack | `EnemyLoadStats` |
| `$0F5C` | `obj_direction` | 1 | object +`$5C`: direction | `ObjectSetSpeed4` |
| `$0F6E` | `obj_flags` | 2 | object +`$6E`: `$4000` = enemy (cleared at death), `$8000` = its turn of this frame is still to come | `MainLoopObjects` |
| `$0F70` | `obj_cell_props` | 1 | object +`$70`: properties of the cell it stands on | `ObjectMoveCollide` |
| `$0F71` | `obj_cell_stop` | 1 | object +`$71`: which cell properties stop it | `ObjectMoveCollide` |
| `$0F7A` | `obj_speed_table` | 3 | object +`$7A`: speed table, bank `$D4` | `ObjectSetSpeed4` |
| `$0F7D` | `obj_tile_box` | 3 | object +`$7D`: tile box | `ObjectMoveCollide` |
| `$7E5540` | `sound_queue_ring` | 1 | ring of 64 sound numbers (`SoundQueuePush`, `SoundQueueRun`) | `SoundQueuePush` |
| `$7E8158` | `event_flags` | 1 | event flags, bit array ([event-flags.md](event-flags.md)) | `FlagSet` |
| `$7E81D8` | `spawn_list_copy` | 1 | copy of the room's spawn list, 7 bytes per record | `ListLoadRecords` |
| `$7EFD80` | `sound_set_song_places` | 1 | 128 bytes: place in the sound set by song number, `$FF` = not in the set | `SoundSetTablesClear` |
| `$7EFE00` | `sound_set_effect_places` | 1 | 128 bytes: place in the sound set by effect number | `SoundSetTablesClear` |
| `$7EFE80` | `sound_set_instrument_places` | 1 | 128 bytes: place in the sound set by instrument number | `SoundSetTablesClear` |
| `$7EFF00` | `sound_set_sample_places` | 1 | 128 bytes: place in the sound set by sample number | `SoundSendInstrumentsNext` |
| `$7EFF80` | `sound_sample_list` | 1 | 128 bytes: the samples to send, in order | `SoundSendSamplesNext` |

## Objects and items

| Address | Use |
|---|---|
| `$0400`, `$0480`–`$0800` | nine fixed object slots of `$80` bytes ([actor-system.md](code/actor-system.md)) |
| `$0880` | the player's slot |
| `$0910` | 16 bytes: magic owned |
| `$0920` | 48 words: items owned ([items.md](code/items.md)) |
| `$0A00`, `$0A80`, `$0B00`, `$0B80` | companions and their helpers |
| `$0C00`–`$0E00`, `$0E80` | more fixed slots |
| from `$0F00` | object list, 28 slots |
| from `$2A00` | second object list |

## Buffers

| Address | Use |
|---|---|
| `$0300`, `$0318` | sprite piece queue of this frame and the next (`CommitVramDmaQueue`) |
| `$2800` | palette buffer |
| `$4180` | palette slots ([room-loading.md](code/room-loading.md)) |
| `$4380` | queue of routines for the vertical blank, `$880` bytes |
| `$4C00` | queue of single VRAM words, `$800` bytes |
| `$5540` | sound queue, 64 bytes |
| `$8000` | ring of free object slots |
| `$8158` | event flags, bit array ([event-flags.md](event-flags.md)) |
| `$81D8` | copy of the room's spawn list, 7 bytes per record |
| `$8C00`–`$97FF` | tables for HDMA, two sets used in turn (`HdmaTableSwap`) |
| `$A000` | tile map of the text layer, `$800` bytes |

## Used, but not named

`$0470` `attract_mode`: while it is not 0, the buttons are not read, `Random` gives 0, the inns do nothing and track `$3030` plays. It is field +$70 of the object in slot 0 (`$0400`), the title sequence object: `TitleSeqPushStart` and `TitleSeqToDemo` set it to `$FFFF`, `TitleSeqAttractDemo` clears it when the demo ends (`STA $70, X`, which is why no instruction names `$0470`; Mesen2 write log). `$08D5`: the chosen companion.
