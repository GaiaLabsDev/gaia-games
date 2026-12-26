# Objects (actors)

Part of [How the program works](README.md).

Everything that moves is an object: the player, the companions, people, enemies, shots, effects. An object is a slot of `$80` bytes in WRAM whose first three bytes are the address of its handler; the handler runs once per frame and replaces itself to change state. Read from the code; see [object-types.md](object-types.md) for what the types are and [room-loading.md](room-loading.md) for the lists in the map data.

## No script language

There is no script interpreter for events, people or cutscenes. The CPU code has three indirect jumps: `JumpIndirect82`, `JumpIndirect85`, and one inside the sound driver. All dispatch goes through tables of code addresses: load events `$C5:11C4`, tile triggers `$C5:1287`, spawn handlers `$C1:6E01`, text routines `[F6:n]` `$C2:C49B`, menus. The only small byte code is the movement script below.

## Slots

`MainLoop` runs the slots in this order:

| Slots | Use |
|---|---|
| `$0400`, `$0480`–`$0800` | fixed slots, no list |
| `$0880` | player |
| `$0A00`, `$0A80` | the two companion objects |
| `$0B00`, `$0B80` | fixed slots |
| `$0C00`–`$0E00` | five effect slots; free while the handler is `ObjectEmpty` (`EffectSpawn`, `EffectDelete`, count `$0398`) |
| `$1E80` | handler from `$03E4` |
| `$0E80` | the room's own handler (room header +45) |
| from `$0F00` | linked list, sorted by priority |
| from `$7E:2A00` | second linked list (`ObjectSpawnList2`, `ObjectDeleteList2`) |

`ObjectSpawn` (`$C0:C280`) takes the handler in `$72`/`$74` and the priority in `$75`. It takes a slot from the ring `$7E:8000` (28 entries, read index `$0384`, write index `$0386`), clears it, puts it into the list by priority and copies the position from the calling object. Carry clear: Y is the new slot. Carry set: none was free, Y is `$1E80`. Priority 0 asks for an effect slot instead. The second list has its own ring (`$7E:8038`, 16 entries, `$0388`/`$038A`).

`ObjectDelete` only changes the handler; on its next turn `ObjectUnlink` takes the slot out of the list and gives it back to the ring.

`$0394`–`$0397` are pause counters: while one is set, only objects at the two ends of the priority range run.

`ObjectFindByHandler` and `ObjectFindByFlags` search the list (carry clear: Y is the object); the `Next` versions go on from Y.

## Fields

In the listing the fields have the names of the first slot of the list, `$0F00` (`$D_obj_x, X` is +`$21`); in the player's own code the names of the player's slot `$0880` (`$D_player_x, X`). Which slot a file's X stands for is set per block in `regions/us/blocks.json` (`index`).

| Offset | Meaning |
|---|---|
| +`$00` | handler, 3 bytes |
| +`$03` | priority |
| +`$04`, +`$06` | previous and next slot |
| +`$08` | animation, 3 bytes; +`$0B` step count, +`$0C` step, +`$0D` time left |
| +`$0F` | time during which it cannot be hit |
| +`$10`, +`$12`, +`$14` | position on the screen (`ObjectToScreen`) |
| +`$16` | its record in the copy of the spawn list, 0 = none |
| +`$18` | enemy stats record |
| +`$1A` | graphics, 3 bytes; +`$1D` VRAM slot, +`$1E` palette slot, +`$1F` palette id |
| +`$20`–`$22` | X in 1/256 pixel (whole pixels at +`$21`) |
| +`$23`–`$25` | Y in 1/256 pixel (whole pixels at +`$24`) |
| +`$26`, +`$28` | speed X and Y, 1/256 pixel per frame |
| +`$2A`–`$2C` | movement script; +`$2D` position in the path, +`$2E` step set, +`$2F` direction and repeat count |
| +`$34` | enemy id |
| +`$38` | status: bit 1 half speed (the Slow spell), bit 2 stopped (the Stop spell). `EnemyHitByMagicQuiet` ORs in the spell object's +`$36` (`SpellSlow` `$02`, `SpellStop` `$04`); `ObjectSetSpeedAt` halves or zeroes the speed, `EnemySlowAnim` slows the animation; the spell clears its bit when it ends (`SpellOnTargetStart`, `SpellStopFly`). In US the bosses of the Abell Ruins and the Platinum Shrine clear both bits before each move, so the two spells do not hold on them; JP does that only once in the Platinum Shrine boss (see `us-jp-differences.md`) |
| +`$3E` | sounds: high nibble hit, low nibble death |
| +`$42`, +`$44` | hit points, most hit points |
| +`$48` | attack |
| +`$5C` | direction |
| +`$6E` | flags; `$4000` = enemy (cleared at death), `$8000` = its turn of this frame is still to come (set on every enemy before the list runs, cleared after its handler) |
| +`$70` | properties of the cell it stands on |
| +`$71` | which cell properties stop it |
| +`$7A` | speed table, bank `$D4`. `EnemyLoadStats` writes enemy stats +5 to +`$7C`; that byte is 0 in all 80 records, and no enemy code reads it. People and the laser turret use +`$7A`–+`$7C` for their own values (an animation pointer, a direction) |
| +`$7D` | tile box, 3 bytes |

+`$50` and above, where not listed, belong to the handler: the same offset means different things in different objects.

## Movement

- **Speed.** `ObjectSetSpeed4` and `ObjectSetSpeed8` take a direction and read the speed from the object's table. The 51 tables `speed_table_…` (`$D4:1534`–`$D4:21F3`) hold 16 directions of X and Y speed each, from standing still to 16 pixels per frame.
- **Walls.** `ObjectMoveCollide` moves by the speed and tests the four corners of the tile box against the cell properties. A `tile_box` is eight words: the reach to the right, left, bottom and top (1/256 pixel), then the four positions to snap to.
- **Movement script** (`MoveScriptStart`, `MoveScriptStep`). Bytes: `$00`–`$7F` one path (the byte is the path number); `$80` + address = go on there; `$81`–`$BF` low nibble = repeat count; `$C0` and up, low three bits = step set. The step sets are the eight tables `move_paths_…` (`$D4:228C`–`$D4:288B`, 64 paths each); a `path_…` is a list of signed X and Y steps, ended by `$80`. `MoveLoopSelect` picks one of 16 endless scripts for "straight on in this direction"; most shots use it.
- **Direction to another object.** `DirectionTo4`, `DirectionTo8`, `DirectionTo16` (from object X to object Y).
- **Random numbers.** `Random` returns a word from the seed `$A1`; it returns 0 while `$0470` is set.

## Hits

A `box` is four signed words around the object: left, right, top, bottom. `BoxToWorld` puts it into `$64`–`$6A`; `HitPlayer` tests it against the body box of the player (`PlayerBodyBoxSet`, `$00`–`$06`). The player loses attack / defense hit points; the remainder of the division is kept in +`$58` and costs one more point when it reaches a full defense value. `IsInBox` asks if another object stands in a box; enemies use it to see the player. Weapon swings and shots (`AttackBoxAdd`, at most two per frame) and magic (`AttackBoxAdd2`, at most five) are collected in lists every frame, and enemies test themselves against them with `EnemyHitByAttack` and `EnemyHitByMagic`; they lose the owner's +`$48`. `EnemyHitByShield` tests the raised shield: the enemy loses the player's attack without weapon (+`$4E`) and the shield uses up one of its hits. A hit enemy is pushed for 12 frames and cannot be hit for 32. `EnemyHitSound` and `EnemyDeathSound` choose the sounds from +`$3E`.

## Setting up an enemy

The spawn handler of the type calls `EnemyInit` with the enemy id. It takes the graphics from `$C3:375E`, the palette from `$C3:3836` and calls `EnemyLoadStats`, which fills hit points, attack, wall mask, sounds and speed table from the stats record. All these tables are typed, so there is no separate actor definition record in the ROM: the handler table plus these three tables are the definition.

## Routines

| Routine | What it does |
|---|---|
| `ObjectSpawn` | Takes a slot from the free ring, clears it, sets handler and priority and links it into the list by priority; priority 0 goes to `EffectSpawn` instead |
| `ObjectSpawnList2`, `ObjectDeleteList2` | The same for the second list at `$7E:2A00` (16 slots) |
| `ObjectDelete`, `ObjectUnlink` | Delete in two steps: the handler becomes `ObjectUnlink`, which on the next turn joins the neighbours and gives the slot back |
| `EffectSpawn` | Takes the first of the five effect slots whose handler is still the free mark |
| `ObjectFindByHandler`, `ObjectFindByFlags` | Search the list from `$0F00` for a handler, or for a bit of +`$6E` (leaving out object X) |
| `ObjectSetSpeed4`, `ObjectSetSpeedAt` | Read the speed for a direction from the table at +`$7A`, halved by Slow and zero under Stop (+`$38`) |
| `ObjectMoveCollide` | Moves the object by its speed and stops it at cells its wall mask forbids, testing the corners of the tile box |
| `MoveScriptStart`, `MoveScriptStep` | Start a movement script with a step set, and move one step of it a frame |
| `DirectionTo4`, `DirectionTo8`, `DirectionTo16` | Direction from object X to object Y |
| `ObjectToScreen`, `ObjectScreenTest` | Position on the screen from the camera, and whether the object is on screen (with a margin of about 32 pixels) |
| `BoxToWorld`, `HitPlayer` | Put a box around the object, and hit the player when it touches the player's body box |
| `EnemyInit`, `EnemyLoadStats` | Set up an enemy from its id: graphics, palette, and hit points, attack, wall mask, sounds and speed table from its stats record |
| `Random` | A random word from the seed `$A1`; 0 while `attract_mode` (`$0470`) is set |

## Not known

- the exact order of fields the individual handlers keep above +`$50`

## See also

- [object-types.md](object-types.md): what each object type is and its handler
- [room-loading.md](room-loading.md#spawn-lists): spawn lists, which start objects
- [main-loop.md](main-loop.md): where the object lists run each frame
