# Object types and enemy data

Part of [How the program works](README.md).

A spawn list record (see [room-loading.md](room-loading.md), Spawn lists) names an object type. The type indexes the handler table `spawn_handlers_016E01` (`$C1:6E01`, 100 long pointers). For enemies the same number is also the enemy id that selects graphics, palette and stats.

Evidence marks used below:

- **S**: spawned in the emulator and seen on screen (the screenshots of the first pass are not kept).
- **G**: the gold value in the ROM equals the one in the walkthrough (reference-tables.md).
- **R**: identified by the room it stands in or by the text shown there.
- Names in *italics* are descriptions of ours; the guides do not name that object.

## Enemy setup

`EnemyInit` (`$C3:36A4`, A = enemy id, 56 callers together with its variant `EnemyInitShared`) stores the id in object +`$34`, takes the graphics from `enemy_graphics_03375E` (`$C3:375E`, 72 long pointers), the palette id from `enemy_palettes_033836` (`$C3:3836`, 72 bytes; sprite palettes, `$C1:2400` + id × 32), and calls `EnemyLoadStats` (`$C3:1B5D`).

Stat pointers: `enemy_stat_table_060084` (`$C6:0084`, 81 long pointers, entry 0 is not a stat record). Records: `enemy_stats`, 80 × 10 bytes from `$C1:7286`, ids `$01`–`$50`; ids from `$48` have no spawn handler. Each record is named after the spawn handler of its id (`hunchback_stats` for `$20`) where that handler calls `EnemyInit` with the same id; the others are `enemy_<id>_stats`. Laser turret A (`$0E`) uses the stats of id `$1C`.

| Offset | Size | Meaning | Goes to |
|---|---|---|---|
| +0 | Byte | hit points (confirmed in RAM) | object +`$42` and +`$44` |
| +1 | Byte | attack: divided by the player's defense on a hit; in the arena subtracted from the opponent's +`$42` | object +`$48` |
| +2 | Word | gold, added by `GoldAdd` to the 24-bit total at `$0374` (cap 9,999,999) | read at death |
| +4 | Byte | which cell properties stop it (`$D0`, `$10` or 0) | object +`$71` |
| +5 | Byte | not known | object +`$7C` |
| +6 | low nibble | hit sound, an index into `enemy_hit_sounds_032CA3` | object +`$3E`, high nibble |
| +7 | low nibble | death sound, an index into `enemy_death_sounds_032C92` | object +`$3E`, low nibble |
| +8 | Word | speed table in bank `$D4`: 16 directions × X and Y speed ([actor-system.md](actor-system.md)); 2 in unused records | object +`$7A` |

`EnemyDie` (`$C2:F226`) plays the death (graphics `$D3:0400`), then the spawn record's drop byte decides: 0, or a drop whose flag 700 + id is already set, gives the gold only.

## Drops

`drop_records` (`$C2:E78D`): 74 records of 9 bytes, indexed by the drop byte: graphics pointer, animation pointer, palette id, one word that is always 0 and that the two readers do not use. Only 12 records differ from the default record (id 0). Picking a drop up sets flag 700 + id, so each is given once. Enemy records in the map lists use these:

| Drop | Records | What it is | Evidence |
|---|---|---|---|
| 0 | 713 (149 of them type `00`) | no drop | code |
| 4 | 117 | picked up only by the two companion objects (slots `$0A00`, `$0A80`), not by the player; fits the guide's blue spheres that level up the fairies | code; name from [PG] |
| `1E` | 13 | heart icon; has its own pick-up code (`DropHeart`) | code, tiles |
| 1, 2, 3, 6, `22`, `23` | 21 | Apple, Cheese, Warp Gate, Antidote Herb, Mushroom, Meat: the drop byte is the item id, put into the item list by `ItemListAdd` ([items.md](items.md)) | code, ROM text |

Cells hit with the weapon (triggers of type `$2C`, `DoorCheck`) give drops too: byte +3 of the trigger is a byte offset into `door_drop_ids`. They give 1–6, `$0A`, `1E`, `22` and `23`; `$0A` is the item Heart, which raises the HP meter (`arcs_interiors_b_events`, cell `$18C4`). Drops 7, 8 and 9 (Dragon Scale, Barrier Capsule, Power Capsule) have records but nothing gives them.

## Sprite graphics

Sprite tiles are not loaded per room. Each frame of an animation names the one sheet it needs, and that sheet is sent to VRAM when the frame starts: always `$400` bytes (4bpp, 16 × 2 tiles), at most two per frame, into the object's VRAM slot (`$6000` + `$200` × slot).

- Animation (`anim_def`): one byte frame count, then per frame an `anim_step`: long pointer to the frame, one byte duration (`$FE` = stay). Read by `AnimStart`.
- Frame (`frame_def`): one byte piece count, then per piece a `frame_piece` of 5 bytes, drawn by `AnimDrawPieces`:

| Offset | Meaning |
|---|---|
| +0 | X offset from the object, signed |
| +1 | Y offset from the object, signed |
| +2 | tile number |
| +3 | bits 6–7: flips; bit 5: fixed tile and palette, the piece names no sheet; bit 0: OAM size bit |
| +4 | bits 2–7: sheet number; sheet address = graphics pointer (object +`$1A`) + number × `$400`; bits 0–1 always 0 |

671 animations and 1,931 frames are typed (3,113 steps). They were found by format in the first pass. Checks: no two records overlap; bits 0–1 of the sheet byte are 0 in every piece; all 52 animation pointers known from the code and the drop table are among them. The count bytes are plain data: after adding a step or a piece, the count must be raised by hand.

The graphics are 50 files, `spritegfx_<address>` (`BitmapRaw`). Six enemy graphics starts land inside a room graphics window instead and appear as `<area>_gfx+offset` or `shared_gfx_<address>+offset`. Files start where the code points and run to the next start, so a file can still hold more than one object. `local/brainlord/scripts/sprite-graphics-refs.mjs` lists each start with the enemy, drop or routine that uses it; `render-tiles.mjs` draws any range.

## Types in the map lists

"Records" counts spawn list records and the number of lists that hold them.

| Type | Handler | HP | Attack | Gold | Records | What it is | Evidence |
|---|---|---|---|---|---|---|---|
| `00` | empty (`RTL`) | – | – | – | 149 in 149 | empty record | code |
| `01` | `SpawnType01` | 30 | 4 | 100 | 24 in 9 | *orange orb with an eye*; `03` fits the guide's Eye better, so not named | S |
| `02` | `SpawnMouse` | 1 | 4 | 100 | 5 in 1 | Mouse | S G |
| `03` | `SpawnEye` | 18 | 5 | 100 | 10 in 2 | Eye: an eyeball, invisible until the player is straight below it | S G |
| `04` | `SpawnSandWorm` | 32 | 41 | 100 | 30 in 1 | Sand worm | S G |
| `05` | `SpawnSkull` | 6 | 4 | 100 | 18 in 2 | Skull | S G |
| `06` | `SpawnBlueBat` | 12 | 5 | 100 | 16 in 5 | Blue bat | S G |
| `07` | `SpawnFireBall` | 12 | 6 | 100 | 9 in 3 | *glowing ball that passes through walls*; perhaps the guide's Lightning goblin (100 gold, same place) | S |
| `08` | `SpawnScorpion` | 32 | 12 | 200 | 22 in 4 | Giant scorpion | S G |
| `09` | `SpawnMagnetSphere` | 82 | 32 | 300 | 20 in 6 | Magnet sphere | S G |
| `0B` | `SpawnMouse2` | 1 | 12 | 100 | 10 in 1 | second Mouse handler, uses enemy id `02` | S |
| `0C` | `SpawnGiantBeetle` | 42 | 36 | 100 | 20 in 3 | Giant beetle | S G |
| `0D` | `SpawnTornado` | 12 | 12 | 100 | 10 in 1 | *tornado in the Barren Land* | S |
| `0E` | `SpawnLaserTurretA` | 52 | 12 | 100 | 1 in 1 | Laser turret, uses enemy id `1C` | S G |
| `15` | `SpawnGiantSkeleton` | 72 | 60 | 800 | 8 in 5 | Giant skeleton | S G |
| `16` | `SpawnDragQueen` | 20 | 12 | 600 | 6 in 4 | Drag queen (robed caster in Abell; name by gold and place) | S G |
| `17` | `SpawnPigDrummer` | 52 | 10 | 100 | 32 in 6 | Pig drummer (name by gold and place) | S G |
| `18` | `SpawnWoodnor` | 12 | 6 | 200 | 25 in 11 | Woodnor (archer) | S G |
| `19` | `SpawnArmoredGiant` | 80 | 25 | 400 | 7 in 5 | Armored giant | S G |
| `1B` | `SpawnHarpy` | 42 | 55 | 200 | 22 in 1 | Harpy | S G |
| `1C` | `SpawnLaserTurretB` | 52 | 12 | 100 | 13 in 3 | Laser turret, other direction | S G |
| `1D` | `SpawnTetsujin` | 50 | 14 | 200 | 21 in 8 | Tetsujin | S G |
| `1E` | `SpawnMimicChest` | 52 | 42 | 200 | 3 in 3 | Mimic chest | S G |
| `1F` | `SpawnKnifeFighter` | 56 | 47 | 100 | 31 in 5 | *knife fighter*; probably the guide's Ouk (100 gold, road to Toronto), not named | S |
| `20` | `SpawnHunchback` | 7 | 3 | 200 | 33 in 4 | Hunchback | S G |
| `21` | `SpawnGhostWarrior` | 120 | 88 | 300 | 31 in 6 | Ghost warrior | S G |
| `22` | `SpawnPigDrummer2` | 66 | 40 | 200 | 33 in 7 | recolour of `17` | S |
| `23` | `SpawnSkeleton` | 10 | 8 | 200 | 46 in 10 | Skeleton | S G |
| `24` | `SpawnMaceSwinger` | 30 | 14 | 300 | 27 in 9 | Mace swinger | S G |
| `25` | `SpawnRoundSpinner` | 20 | 10 | 100 | 34 in 5 | Round spinner | S G |
| `26` | `SpawnStoneStatue` | 200 | 18 | 500 | 2 in 2 | Stone statue | S G |
| `27` | `SpawnStoneHead` | 52 | 96 | 400 | 21 in 5 | Stone head | S G |
| `28` | `SpawnBombSkull` | 32 | 192 | 200 | 9 in 4 | Bomb skull | S G |
| `29` | `SpawnWoodnor2` | 162 | 80 | 300 | 7 in 4 | recolour of `18` | S |
| `2A` | `SpawnHunchback2` | 182 | 92 | 300 | 6 in 3 | recolour of `20` | S |
| `2B` | `SpawnMaceSwinger2` | 200 | 100 | 300 | 10 in 5 | recolour of `24` | S |
| `2D` | `SpawnScorpion2` | 72 | 72 | 400 | 32 in 13 | recolour of `08` | S |
| `2E` | `SpawnPigDrummer3` | 100 | 50 | 400 | 19 in 7 | recolour of `17` | S |
| `2F` | `SpawnWoodnor3` | 77 | 88 | 400 | 21 in 1 | recolour of `18` | S |
| `31` | `SpawnSkeleton2` | 95 | 100 | 200 | 8 in 2 | recolour of `23` | S |
| `32` | `SpawnMaceSwinger3` | 82 | 80 | 400 | 8 in 5 | recolour of `24` | S |
| `33` | `SpawnBossTowerOfLight` | 180 | 20 | 10,000 | 1 in 1 | Tower of Light boss, a giant insect ([GF] The Big Bug, [PG] Giant Cockroach) | S R |
| `34` | `SpawnBossAbellRuins` | 200 | 55 | 10,000 | 1 in 1 | Abell Ruins boss, a machine ([GF] Gravity Machine, [PG] Gran Slam) | S R |
| `35` | `SpawnBossIceCastle` | 200 | 80 | 10,000 | 1 in 1 | Ice Castle boss ([GF] Ramus, [PG] Ghost Trio) | R |
| `37` | `SpawnBossPlatinumShrine` | 254 | 160 | 10,000 | 1 in 1 | final boss ([GF] Demon King, [PG] Bellstorm) | R |
| `38` | empty (`RTL`) | 12 | 12 | 100 | 1 in 1 | nothing; stands in the Fire Drake's room | code |
| `54` | `SpawnType54` | – | – | – | 5 in 3 | *pedestal that fires red shots*, Ice Castle | S |
| `5A` | `SpawnType5ATileChange` | – | – | – | 13 in 1 | *timed change of map tiles*; the drop byte is the delay (× 64 frames) | code |
| `5D` | `SpawnType5DFallingObject` | – | – | – | 23 in 1 | *timed falling object*; the drop byte is the delay (× 64 frames) | S, code |

HP and attack are the record with the type's own number. `0B` and `0E` load the record of another id, so their real values are those of `02` and `1C`.

## Types in no map list

| Type | Handler | What it is |
|---|---|---|
| `1A` | `SpawnType1A` | 182 HP, 400 gold; nothing visible when spawned alone |
| `2C` | `SpawnType2C` | child object of boss `35` |
| `30` | `SpawnArmoredGiant2` | recolour of `19` |
| `3B` | `SpawnType3B` | nothing visible when spawned alone |
| `3C`–`47` | `SpawnArena…A` / `B` | arena fighters, below |
| `5B`, `5C` | `SpawnType5BFallingObject`, `SpawnType5CFallingObject` | *falling objects* like `5D` |

All other types up to `62` point at the empty handler `SpawnNothing`.

## The arena

The game's own names of the twelve fighters, the matches and the payouts: [shops-and-arena.md](shops-and-arena.md).

`IsArenaEntry` is true for the map entries `$C6:46DD` and `$C6:46F4`. There `SpawnListLoad` does not use the room's list. It copies 32 bytes from the pointer at `$0110` (set to `$C5:7BA7` by `ArenaMatchStart`) to `$7E:88E8` and overwrites the types of the first two records with `$3C` + `$0114` and `$3C` + `$0116`. Checked in the emulator: with 0 and 1 there, fighters `3C` and `3D` appear in the arena.

| Type | Fighter | HP | Attack | Gold field |
|---|---|---|---|---|
| `3C` / `3D` | Pig drummer, yellow / purple | 122 / 132 | 6 / 8 | 500 / 1000 |
| `3E` / `3F` | knife fighter (as `1F`), two colours | 150 / 142 | 12 / 14 | 1400 / 1300 |
| `40` / `41` | Hunchback, red / cyan | 132 / 140 | 10 / 10 | 1200 / 1400 |
| `42` / `43` | Ghost warrior, white / orange | 176 / 182 | 16 / 18 | 1000 / 1800 |
| `44` / `45` | Mace swinger, two colours | 148 / 152 | 11 / 12 | 2000 / 2400 |
| `46` / `47` | Armored giant, silver / gold | 180 / 185 | 12 / 10 | 3400 / 4000 |


## Looks of the people

`character_looks_050B79`: 230 records (`character_look`, 7 bytes) of graphics address, animation set and sprite palette. An object of this kind keeps the number of its look, which is also the number of its text ([text.md](text.md)), in +`$5D` and its direction in +`$5C` (`PersonSpawnObject`). An animation set is 8 pointers, two groups of four directions in the order up, right, down, left (`PersonsAnimByDirection`): the first four animations have several steps (walking), the last four a single one (standing). There are 10 sets and 17 different combinations of graphics, set and palette. The looks drawn so far, at least one per set, are people with a shadow under them (drawn with `local/brainlord/scripts/render-look.mjs`), so the sets are named by their frame layout: *wide* sets draw the up and down views from four 16 × 16 pieces (32 pixels wide, the shadow included), *narrow* ones from two; *mirrored* sets draw the left view as the right one flipped, the others have their own left frames; *stand* sets have one held frame per direction, for people who never walk. Six sets walk alike (eight steps per walk): `character_anims_wide_mirrored` (80 looks), `character_anims_wide`, `character_anims_narrow_mirrored` (55), `character_anims_narrow_mirrored_alt` (the same views packed in other places of the sheets), `character_anims_narrow` and `character_anims_narrow_pose` (one look, `5E`, with the graphics of look `03`; standing to the right turns into a second pose after 9 frames). The three stand sets are `character_anims_stand_wide_mirrored`, `character_anims_stand_narrow` and `character_anims_stand_narrow_mirrored`; `character_anims_050B61` uses the animations of the boss child `2C`.

## See also

- [actor-system.md](actor-system.md): slots, fields, movement and hits
- [room-loading.md](room-loading.md): spawn lists
