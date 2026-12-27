# Start, interrupts and the main loop

Part of [How the program works](README.md).

Code: `interrupts_and_main_loop` (`$C0:F701`–`$C0:FFFF`), `fades_and_vblank_queue`, `vram_dma`.

## Start

`emulation_reset_00F7FA` clears the memory, sends the sound driver to the sound chip and goes on in the part shared with the soft restart: registers, stereo, empty queues and object lists, the start values of the random numbers. The slot `$0400` gets `TitleSeqStart` as its handler, the interrupts go on, and `MainLoop` begins. The soft restart (`code_00F7A1`) skips the sound driver and keeps `$7E:FD80`–`$FFFF`, where the number tables of the loaded sound set are.

## Interrupts

| Interrupt | What it does |
|---|---|
| NMI, `native_nmi_00F74A` | sets bit 0 of `$A5` (a new frame), counts `nmi_counter`, runs the play time: 225 ticks of 16 frames are a minute, after 98:59 the clock starts again at 0 |
| IRQ, `native_irq_00F701` | Mode 7 screens only: scroll and matrix for the lower part of the picture |

The NMI writes nothing to video memory. All uploads are at the top of the main loop.

## One frame

`MainLoop` waits for `$A5` and then works in this order. The first part must fit into the vertical blank.

1. Screen off; scroll registers (`WriteScrollRegisters`), colors (`DmaCgramBuffer`), sprites (`DmaOamBuffer`).
2. Sprite sheets of the animations (`RunVramDmaQueue`), one block of animated tiles (`UploadTileBlock`), single tilemap words (`VramWordQueueRun`), one routine of the display queue (`VBlankQueueRunOne`), sound (`SoundQueueRun`).
3. Screen on. If a queue is nearly full, the frame ends here so that it can empty.
4. `MainLoopObjects`: joypad, the slot of the scene, the slots of menus and windows, the player and companions, the room's own routines, the two object lists ([actor-system.md](actor-system.md)).
5. Sprites: the objects have entered themselves in two draw lists sorted by their position on the screen; the lists become the sprite buffer.
6. Fades and palettes; `MainLoopEndFrame` clears `$A5`.

While `pause_a` or `pause_b` is set, step 4 leaves out the player, the fixed slots and all objects of the first list between two priorities (`$10`–`$EF` and `$20`–`$DF`).

## Display queues

| Queue | Entries | Filled by | Sent |
|---|---|---|---|
| `$7E:4380`, display queue | 128 × 17 bytes: routine, two pointers, four words | `VBlankQueuePush` | one per frame |
| `$7E:4C00`, single words | 256 × 8 bytes: address, value, `VMAIN` | `VramWordPush` | up to 6 per frame |
| `$0300`, sprite sheets | place in video memory and source | `AnimStart` | next frame, up to 2 of 1 KB |
| `$0330`–`$033A` | one block of tiles | animated and moving tiles | next frame |
| `$7E:5540` | 64 sound numbers | `SoundQueuePush` | one per frame |

A full queue drops the new entry without a sign.

## Video memory in rooms

Word addresses, as the upload routines use them:

| Address | Content |
|---|---|
| `$0000`–`$3FFF` | the four graphics files of the room (`UploadRoomGraphics`) |
| `$4000` | tilemap of layer 1 (`MapDrawBlock`) |
| `$4800` | tiles of the dialogue text (`TextCharAddress`) |
| `$5000` | interface graphics and icons |
| `$5C00` | tilemap of layer 3: windows and status display (`ClearLayer3`) |
| `$6000`, `$7000` | sprites |

`RoomLoad` sets mode 1 with 16 × 16 tiles for layers 1 and 2 and layer 3 in front.

## Banks

A ROM bank can be read through several mirrors. The game uses `$C0`–`$D7` nearly everywhere, so `config.json` has `"bankMirror": "C0"`, and only the 53 references with another mirror carry it in the listing (41 `.b00`, 12 `.b80`).

Bank numbers in the code are written as references: `#$^label` (a byte) or `#$*label` (a word). They follow the label when it moves. Blocks that may move are marked `movable`; [blocks.md](blocks.md) lists them and why the others stay. What decides it:

- Where the code picks an address from a table of 2-byte pointers, the bank names one of the things in the table. All of them must stay in one bank. The places, found in the first pass by reading where each bank number is loaded, and checked again on 2026-12-25 (the readers now have names):

  | Bank of | What the code picks | Read at |
  |---|---|---|
  | `$C1:7286` (`enemy_01_stats`) | the enemy record of an object (object +`$18`) | `ArenaOpponentRandom`, `DropHeart` (`EnemyGoldAdd`), `EnemyDropsGold` |
  | `$C5:136D` (`event_list_empty`) | the load event or trigger record of an object (object +`$16`) | `FlagRemovedObjectWait`, `ChestClosedWait`, `ChestOpening`, `ReadSpotObject`, `ReadSpotText`, `SavePointWait`, `HealSpotGfxShare`, `HealSpotActWait` |
  | `$D4:1534` (`speeds_none`) | a speed table | `ObjectSetSpeedAt`, `JadeObjectsTargetInBoxes`, `JadeLightSub2`, `JadeSpeedTable`, `HarpyBTargetInBoxes`, `SteerToTargetBySpeedBoxes`, `LaserTurretPatrol`, `TetsujinWander` |
  | `$C2:0511`, `$C3:6634`, `$C3:76EA`, `$C3:84BD`, `$C3:8E07`, `$C3:939A`, `$C3:9993`, `$C3:AC4B` | an animation from a table | `WoodnorSpawnShotObject`, `PigDrummer3AnimByDirection`, `ArenaPigDrummerAnim`, `ArenaArmoredGiantAnim`, `ArenaKnifeFighterAnim`, `ArenaHunchbackAnim`, `ArenaGhostWarriorAnim`, `ArenaMaceSwingerAnim`, `SpellAnimByDirection` |
  | `$D0:1010`, `$D0:19EC`, `$D1:0000` | an animation list, an animation, graphics | `JadeResetPosition` |
  | `$D4:8AF4` (`boss_abell_ruins_start_tile_frames`) | a tile list | `BossAbellRuinsWalk` |
  | `PlayerStart` | compared with an object's handler | `ObjectHitBySwordSwing` (`breakable_ice_block`) |
- Five DMA uploads (`UploadInterfaceGraphics`, `SpriteBufferClear`, `UploadTextBlocks`, `TextScrollClearLast` twice) load all three bytes of their source as references (`#$<`, `#$>`, `#$^`), so the address follows the label. Two of the sources are in blocks (`sprite_buffer_init` in `sprite_animation`, `text_fill_tiles` in `text_engine`); the first pass pinned those two blocks because the low and high bytes were plain numbers then. `sprite_animation` is `movable` since 2026-12-25, after a move test (`npm run rebuild brainlord <region> -- --move-test=sprite_animation`, the old place watched in Mesen2: no read). `text_engine` is `movable` too since the same day (after R3): its move test read the old place only one byte past `flag_bit_masks`, whose 16-bit read never uses that byte.
- An address below `$8000` in a 2-byte pointer or a short `JSR`/`JMP` comes out of gaia-core as a plain number, because it could be RAM. The parts name their bank (`&anim_def$C3`) and the 18 short calls have an entry in `labels.json`, so both are references now.
- `sound_upload` must run in a bank that shows the hardware registers (`$00`–`$3F`, `$80`–`$BF`). The interrupt code must stay where the vectors reach it, in bank `$00`.

## Routines

| Routine | What it does |
|---|---|
| `MainLoop` | Waits for the NMI's bit in `$A5`, then runs the frame in the order above |
| `MainLoopObjects` | Step 4 (a place inside `MainLoop`): reads the joypad, then runs the fixed slots from `$0400` and the object lists, each through the handler in its first three bytes (`JumpIndirect82`) |
| `MainLoopEndFrame` | Clears `$A5` and goes back to `MainLoop` |
| `WriteScrollRegisters` | Scroll of layers 1-3 and the Mode 7 matrix, from their copies in RAM |
| `DmaCgramBuffer`, `DmaOamBuffer` | Colors (`$7E:2800`, `$200` bytes) and sprites (`$7E:2000`, `$220` bytes), by DMA |
| `CommitVramDmaQueue` | Hands the sprite sheets queued in this frame (`$0300`) to the next vertical blank (`$0318`); not while the game is paused, so the last sheets stay |
| `RunVramDmaQueue` | Sends the committed sprite sheets, 1 KB each (`DmaVramQueueEntry`) |
| `UploadTileBlock` | Sends the block of animated or moving tiles described at `$0330`–`$033A` |
| `VramWordPush`, `VramWordQueueRun` | Queue a single tilemap word, and write up to 6 of them a frame |
| `VBlankQueuePush`, `VBlankQueueRunOne` | Queue a routine with its arguments for the vertical blank, and run one of them a frame |
| `HdmaTableSwap` | Once a frame: takes over the HDMA channels set up for the next frame and points the writers at the other set of tables |

## See also

- [actor-system.md](actor-system.md): the objects run by the loop
- [room-loading.md](room-loading.md): what a scene change loads
- [blocks.md](blocks.md): the list of blocks
