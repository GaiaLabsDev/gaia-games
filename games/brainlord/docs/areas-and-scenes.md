# Areas and scenes

The game has no room id. It has 64 room headers ([room-loading.md](code/room-loading.md)), and 793 map entries that lead into them; one scene here is one header. The id is the position of the header in the ROM, counted from 1. This file and `regions/us/groups.json` were first written by a script; `groups.json` now changes only through `blocks` and `json`.

How the names were chosen:

- 39 arrival points carry a name in the ROM (`return_point_table`), shown here with their tile position. Scenes follow these names.
- A header without a name of its own belongs to the area whose map it shares; `_b`, `_c`, `_d` mark further headers on the same map (what sets them apart is not worked out for each).
- `arcs` and `toronto` are the town maps: they carry no name, but their exits lead to the interiors that hold "Arcs" and "Toronto" (the return points of the inns) and to the fields, as in the guides.
- The names Tower of Light, Abell Ruins, Ice Castle, Droog Volcano and Platinum Shrine come from the guides. The floors agree with them: Tower 4, Ice Castle 6 with its boss on the sixth.
- `castle_5` and `castle_6` follow the order of the exits; the ROM names only Castle1–4.
- The boss scenes follow "Boss 1", "Boss 2", "Boss 3", "Dragon" and "Boss 5".
- `start`, `cutscene_065` and `cutscene_house` are set by code only. `start` is used at power-on and new game (`$C0:0331`, `$C0:0C2F`); its exact role is open.

In the map, each header is labeled `<scene>_room`; a palette list, event list, trigger list or spawn list that only one scene uses is `<scene>_palettes`, `_events`, `_triggers` or `_spawns`.

The files of a room (`regions/us/files.json`, `extracted/<area>/<scene>`) are sorted the same way: under a scene if only that scene, or headers on the same map, use them; under the area if several scenes do; under `system` with the name `shared_…` if several areas do. Scenes entered only by code do not count. `map` is the main layer, `map_layer2` the second one. The four `cellprops` files of the boss scenes are not used by any header; they are placed with the tile set they follow.

"Leads to" lists the scenes named by the exit records of the lists its entries use, most frequent first. Entries often share a list, so not every exit can be reached from every scene.

## Entered by code, not through a door

| Scene | Id | Header | Map | Ways in | Named arrival points | Leads to | Music |
|---|---|---|---|---|---|---|---|
| `start` | 1 | `$C6:49F3` | `tower_1_map` | 4 | – | arcs_interiors, arcs, field_2_b, arcs_interiors_b | $181F, $3030, $0A0A |
| `cutscene_065` | 59 | `$C6:57AA` | `house_interior_map` | 1 | – | – | $1519 |
| `cutscene_house` | 63 | `$C6:6563` | `house_field_map` | 1 | – | arcs_interiors, house_field, field_3 | $171E |
| `restaurant` | 64 | `$C6:65C1` | `house_interior_map` | 1 | Restaurant(24,86) | – | $181F |

## Arcs

| Scene | Id | Header | Map | Ways in | Named arrival points | Leads to | Music |
|---|---|---|---|---|---|---|---|
| `arcs` | 51 | `$C6:5578` | `arcs_map` | 9 | – | arcs_interiors, house_field, field_3 | $0808 |
| `arcs_interiors` | 53 | `$C6:55FE` | `arcs_interiors_map` | 26 | Arcs(88,92)  Fairy(108,66)  Weapon 1(66,10) | arcs, field_2_b, arcs_interiors_b | $0808, $0A0A, $0303, $0E10 |
| `arcs_interiors_b` | 54 | `$C6:5635` | `arcs_interiors_map` | 1 | – | arcs_interiors, arcs, field_2_b | unchanged |

## Fields between the places

| Scene | Id | Header | Map | Ways in | Named arrival points | Leads to | Music |
|---|---|---|---|---|---|---|---|
| `house_field` | 44 | `$C6:53CF` | `house_field_map` | 4 | House(26,6) | arcs, house_interior, tower_1 | $0000 |
| `house_interior` | 55 | `$C6:566C` | `house_interior_map` | 3 | – | house_field | $0606 |
| `field_2` | 45 | `$C6:5406` | `field_2_map` | 13 | Field 2(58,56) | arcs_interiors, field_2_b, ruins_1 | $0202 |
| `field_2_b` | 46 | `$C6:543D` | `field_2_map` | 2 | – | field_2, arcs_interiors, ruins_1 | $0202 |
| `field_3` | 47 | `$C6:547C` | `field_3_map` | 4 | Field 3(62,8) | toronto, arcs | $0B0B |
| `desert` | 48 | `$C6:54BB` | `desert_map` | 3 | Desert(14,34) | toronto_interiors, castle_1 | $0C0C |
| `field_5` | 49 | `$C6:54FA` | `field_5_map` | 3 | Field 5(94,14) | droog_1 | $1113 |

## Tower of Light

| Scene | Id | Header | Map | Ways in | Named arrival points | Leads to | Music |
|---|---|---|---|---|---|---|---|
| `tower_1` | 2 | `$C6:4A32` | `tower_1_map` | 11 | Tower1(50,94) | tower_2, house_field | $0101 |
| `tower_2` | 3 | `$C6:4A69` | `tower_2_map` | 40 | Tower2(66,16) | tower_1, tower_3 | $0101 |
| `tower_3` | 4 | `$C6:4AA0` | `tower_3_map` | 47 | Tower3(32,58) | tower_3_b, tower_2, tower_4 | $0101 |
| `tower_3_b` | 5 | `$C6:4AD7` | `tower_3_map` | 2 | – | tower_3, tower_2, tower_4 | $0101 |
| `tower_4` | 6 | `$C6:4B0E` | `tower_4_map` | 11 | Tower4(22,12) | tower_boss, tower_3 | $0101 |
| `tower_boss` | 60 | `$C6:62A8` | `tower_4_map` | 2 | Boss 1(56,56) | tower_4, tower_3 | unchanged |

## Abell Ruins

| Scene | Id | Header | Map | Ways in | Named arrival points | Leads to | Music |
|---|---|---|---|---|---|---|---|
| `ruins_1` | 7 | `$C6:4B5D` | `ruins_1_map` | 27 | Ruins1(44,98) | ruins_1_b, ruins_2, field_2 | $0606 |
| `ruins_1_b` | 8 | `$C6:4B94` | `ruins_1_map` | 12 | – | ruins_1, ruins_2, field_2 | $0606 |
| `ruins_2` | 9 | `$C6:4BCB` | `ruins_2_map` | 36 | Ruins2(96,20) | ruins_2_b, ruins_3, ruins_1_b, ruins_1 | $0606 |
| `ruins_2_b` | 10 | `$C6:4C02` | `ruins_2_map` | 6 | – | ruins_2, ruins_3, ruins_1_b, ruins_1 | $0606 |
| `ruins_3` | 12 | `$C6:4C70` | `ruins_3_map` | 12 | Ruins3(66,20) | ruins_3_b, ruins_2, ruins_4, ruins_3_c | $0606 |
| `ruins_3_b` | 11 | `$C6:4C39` | `ruins_3_map` | 18 | – | ruins_3, ruins_2, ruins_4, ruins_3_c | $0606 |
| `ruins_3_c` | 13 | `$C6:4CA7` | `ruins_3_map` | 1 | – | ruins_3_b, ruins_3, ruins_2, ruins_4 | $0606 |
| `ruins_4` | 14 | `$C6:4CDE` | `ruins_4_map` | 29 | Ruins4(108,6) | ruins_3_b, ruins_boss | $0606 |
| `ruins_boss` | 61 | `$C6:62E7` | `ruins_4_map` | 2 | Boss 2(54,56) | ruins_4, ruins_3_b | unchanged |

## Toronto

| Scene | Id | Header | Map | Ways in | Named arrival points | Leads to | Music |
|---|---|---|---|---|---|---|---|
| `toronto` | 52 | `$C6:55B7` | `toronto_map` | 15 | – | weapon_shop, worm, field_3, toronto_interiors | unchanged |
| `toronto_interiors` | 56 | `$C6:56AB` | `toronto_interiors_map` | 48 | Toronto(10,10) | toronto, desert | unchanged |
| `weapon_shop` | 57 | `$C6:56E2` | `weapon_shop_map` | 22 | Weapon 2(36,12) | toronto, arena | unchanged |
| `arena` | 58 | `$C6:5719` | `arena_map` | 14 | Arena(0,6) | weapon_shop | $0A0A, $0D0D, $1214 |

## Ice Castle

| Scene | Id | Header | Map | Ways in | Named arrival points | Leads to | Music |
|---|---|---|---|---|---|---|---|
| `castle_1` | 15 | `$C6:4D1D` | `castle_1_map` | 18 | Castle1(60,90) | castle_1_c, castle_1_b, castle_2, desert | $0909 |
| `castle_1_b` | 16 | `$C6:4D54` | `castle_1_map` | 6 | – | castle_1, castle_1_c, castle_2, desert | $0909 |
| `castle_1_c` | 17 | `$C6:4D8B` | `castle_1_map` | 13 | – | castle_1, castle_1_b, castle_2, desert | $0909 |
| `castle_2` | 18 | `$C6:4DC2` | `castle_2_map` | 29 | Castle2(100,20) | castle_2_d, castle_2_c, castle_2_b, castle_3, castle_1, castle_1_c, castle_3_b | $0909 |
| `castle_2_b` | 19 | `$C6:4DF9` | `castle_2_map` | 4 | – | castle_2, castle_2_d, castle_2_c, castle_3, castle_1, castle_1_c, castle_3_b | $0909 |
| `castle_2_c` | 20 | `$C6:4E30` | `castle_2_map` | 4 | – | castle_2, castle_2_d, castle_2_b, castle_3, castle_1, castle_1_c, castle_3_b | $0909 |
| `castle_2_d` | 21 | `$C6:4E67` | `castle_2_map` | 13 | – | castle_2, castle_2_c, castle_2_b, castle_3, castle_1, castle_1_c, castle_3_b | $0909 |
| `castle_3` | 22 | `$C6:4E9E` | `castle_3_map` | 43 | Castle3(84,96) | castle_3_b, castle_2, castle_3_c, castle_2_d, castle_4, castle_4_b | $0909 |
| `castle_3_b` | 23 | `$C6:4ED5` | `castle_3_map` | 7 | – | castle_3, castle_2, castle_3_c, castle_2_d, castle_4, castle_4_b | $0909 |
| `castle_3_c` | 24 | `$C6:4F0C` | `castle_3_map` | 4 | – | castle_3, castle_2, castle_3_b, castle_2_d, castle_4, castle_4_b | $0909 |
| `castle_4` | 25 | `$C6:4F4B` | `castle_4_map` | 11 | Castle4(56,36) | castle_3, castle_5 | $0909 |
| `castle_4_b` | 26 | `$C6:4FB9` | `castle_4_map` | 2 | – | castle_4, castle_3, castle_5 | $0909 |
| `castle_5` | 27 | `$C6:4FF0` | `castle_5_map` | 6 | – | castle_4, castle_6 | $0909 |
| `castle_6` | 28 | `$C6:5027` | `castle_6_map` | 3 | – | castle_boss, castle_5 | $0909 |
| `castle_boss` | 29 | `$C6:505E` | `castle_6_map` | 3 | Boss 3(50,60) | castle_6, castle_5 | $0909 |

## Droog Volcano

| Scene | Id | Header | Map | Ways in | Named arrival points | Leads to | Music |
|---|---|---|---|---|---|---|---|
| `droog_1` | 32 | `$C6:510B` | `droog_1_map` | 13 | Droog1(54,90) | droog_1_b, droog_2, droog_2_b, field_5, droog_3 | $1012 |
| `droog_1_b` | 33 | `$C6:5142` | `droog_1_map` | 8 | – | droog_1, droog_2, droog_2_b, field_5, droog_3 | $1012 |
| `droog_2` | 30 | `$C6:509D` | `droog_2_map` | 9 | Droog2(28,10) | droog_2_b, droog_1, droog_1_b | $1012 |
| `droog_2_b` | 31 | `$C6:50D4` | `droog_2_map` | 6 | – | droog_2, droog_1, droog_1_b | $1012 |
| `droog_3` | 34 | `$C6:5179` | `droog_3_map` | 15 | Droog3(76,34) | droog_3_b, droog_4, droog_1 | $1012 |
| `droog_3_b` | 35 | `$C6:51B0` | `droog_3_map` | 3 | – | droog_3, droog_4, droog_1 | $1012 |
| `droog_4` | 36 | `$C6:51E7` | `droog_4_map` | 9 | Droog4(34,96) | droog_3, dragon | $1012 |
| `dragon` | 37 | `$C6:521E` | `droog_4_map` | 3 | Dragon(38,34)  Dragon(38,6) | droog_4, droog_3 | $1519, $1D1C |

## Worm tunnel

| Scene | Id | Header | Map | Ways in | Named arrival points | Leads to | Music |
|---|---|---|---|---|---|---|---|
| `worm` | 50 | `$C6:5539` | `worm_map` | 11 | Worm(64,50) | toronto, platinum_1 | $1214 |

## Platinum Shrine

| Scene | Id | Header | Map | Ways in | Named arrival points | Leads to | Music |
|---|---|---|---|---|---|---|---|
| `platinum_1` | 38 | `$C6:526D` | `platinum_1_map` | 23 | Platinum1(38,56) | platinum_1_b, worm, platinum_2 | $0707 |
| `platinum_1_b` | 39 | `$C6:52A4` | `platinum_1_map` | 9 | – | platinum_1, worm, platinum_2 | $0707 |
| `platinum_2` | 40 | `$C6:52DB` | `platinum_2_map` | 26 | Platinum2(44,38) | platinum_3, platinum_1, platinum_1_b | $0707 |
| `platinum_3` | 41 | `$C6:5312` | `platinum_3_map` | 35 | Platinum3(56,2) | platinum_2, platinum_4, platinum_3_b | $0707 |
| `platinum_3_b` | 42 | `$C6:5349` | `platinum_3_map` | 3 | – | platinum_3, platinum_2, platinum_4 | $0707 |
| `platinum_4` | 43 | `$C6:5380` | `platinum_4_map` | 22 | Platinum4(106,2) | platinum_3_b, platinum_boss, platinum_3 | $0707, $1D1C |
| `platinum_boss` | 62 | `$C6:6326` | `platinum_4_map` | 2 | Boss 5(52,28) | platinum_4, platinum_3_b, platinum_3 | unchanged |

## Actors per scene

Every map entry names one spawn list ([object-types.md](code/object-types.md) for the types, [room-loading.md](code/room-loading.md) for the records) and one event list. Each list counts once per scene; records whose type has an empty handler (`$00`, `$38`) do not count. 280 lists hold 755 actors. The arena replaces its list by the two fighters of the match, types `$3C` + fighter ([shops-and-arena.md](code/shops-and-arena.md)). A type without a name is shown by its number. "People" are the `event_person` records.

| Scene | Spawn lists | with actors | Most in one list | Actors in all lists | People |
|---|---|---|---|---|---|
| `start` | 1 | 0 | 0 | none | – |
| `cutscene_065` | 1 | 0 | 0 | none | 2 |
| `cutscene_house` | 1 | 0 | 0 | none | – |
| `restaurant` | 1 | 0 | 0 | none | 5 |
| `arcs` | 1 | 0 | 0 | none | 9 |
| `arcs_interiors` | 1 | 0 | 0 | none | 47 |
| `arcs_interiors_b` | 1 | 1 | 10 | Mouse2 10 | – |
| `house_field` | 1 | 1 | 23 | Hunchback 20, BlueBat 3 | – |
| `house_interior` | 2 | 1 | 3 | Hunchback 3 | – |
| `field_2` | 6 | 3 | 20 | PigDrummer 18, Scorpion 12 | 2 |
| `field_2_b` | 1 | 0 | 0 | none | – |
| `field_3` | 1 | 1 | 21 | $1F 19, Woodnor 2 | – |
| `desert` | 1 | 1 | 50 | SandWorm 30, Scorpion 10, Tornado 10 | – |
| `field_5` | 1 | 1 | 43 | Harpy 22, Woodnor3 21 | – |
| `tower_1` | 6 | 5 | 21 | Skull 18, Skeleton 18 | 1 |
| `tower_2` | 18 | 9 | 11 | Eye 10, Skeleton 9, Hunchback 5, Woodnor 5, Mouse 5, $01 3, StoneStatue 1 | 4 |
| `tower_3` | 21 | 7 | 5 | Woodnor 6, Hunchback 5, FireBall 2, ArmoredGiant 1, Skeleton 1 | 7 |
| `tower_3_b` | 1 | 1 | 6 | Skeleton 4, Woodnor 2 | – |
| `tower_4` | 4 | 2 | 21 | Skeleton 14, Woodnor 6, $01 1, BossTowerOfLight 1 | 2 |
| `tower_boss` | 1 | 1 | 1 | BossTowerOfLight 1 | – |
| `ruins_1` | 13 | 5 | 13 | RoundSpinner 13, MaceSwinger 7, Tetsujin 2, DragQueen 1 | 8 |
| `ruins_1_b` | 6 | 3 | 5 | Tetsujin 5, BlueBat 5, LaserTurretB 4, LaserTurretA 1 | 2 |
| `ruins_2` | 18 | 6 | 13 | RoundSpinner 9, Tetsujin 9, PigDrummer 5, MaceSwinger 3, ArmoredGiant 2, MimicChest 1 | 3 |
| `ruins_2_b` | 2 | 1 | 4 | PigDrummer 4 | – |
| `ruins_3` | 3 | 3 | 14 | MaceSwinger 9, RoundSpinner 8, PigDrummer 5, Tetsujin 2, BlueBat 2, Woodnor 1 | – |
| `ruins_3_b` | 9 | 2 | 7 | LaserTurretB 7, MimicChest 1 | 1 |
| `ruins_3_c` | 1 | 1 | 1 | DragQueen 1 | – |
| `ruins_4` | 15 | 9 | 11 | FireBall 7, DragQueen 4, RoundSpinner 4, $01 4, BlueBat 4, Woodnor 3, Tetsujin 3, LaserTurretB 2, MaceSwinger 2, MimicChest 1 | 2 |
| `ruins_boss` | 1 | 1 | 1 | BossAbellRuins 1 | – |
| `toronto` | 1 | 0 | 0 | none | 5 |
| `toronto_interiors` | 1 | 0 | 0 | none | 36 |
| `weapon_shop` | 1 | 0 | 0 | none | 24 |
| `arena` | 2 | 1 | 1 | ArmoredGiant 1 | 14 |
| `castle_1` | 8 | 2 | 2 | $1F 2, GiantSkeleton 2 | 3 |
| `castle_1_b` | 3 | 0 | 0 | none | – |
| `castle_1_c` | 6 | 3 | 14 | PigDrummer2 13, $1F 5, PigDrummer3 3, GiantSkeleton 1 | 1 |
| `castle_2` | 16 | 4 | 3 | MaceSwinger 5, $54 2, ArmoredGiant 1 | 13 |
| `castle_2_b` | 1 | 0 | 0 | none | – |
| `castle_2_c` | 2 | 1 | 2 | GiantSkeleton 2 | – |
| `castle_2_d` | 4 | 3 | 9 | PigDrummer2 12, $1F 3, MaceSwinger 1 | – |
| `castle_3` | 19 | 9 | 6 | Scorpion2 10, PigDrummer3 7, $1F 2, ArmoredGiant 2, GiantSkeleton 2, MaceSwinger3 1 | 8 |
| `castle_3_b` | 3 | 3 | 8 | PigDrummer2 8, $01 4, StoneStatue 1 | – |
| `castle_3_c` | 1 | 1 | 4 | Scorpion2 2, $54 2 | – |
| `castle_4` | 5 | 3 | 4 | PigDrummer3 4, MaceSwinger3 3, GiantSkeleton 1, $54 1 | – |
| `castle_4_b` | 1 | 0 | 0 | none | – |
| `castle_5` | 3 | 3 | 6 | PigDrummer3 5, MaceSwinger3 4, Scorpion2 3 | – |
| `castle_6` | 2 | 0 | 0 | none | 1 |
| `castle_boss` | 1 | 1 | 1 | BossIceCastle 1 | – |
| `droog_1` | 4 | 2 | 5 | StoneHead 5, Scorpion2 3 | – |
| `droog_1_b` | 2 | 1 | 8 | Skeleton2 3, Scorpion2 2, $01 2, BombSkull 1 | – |
| `droog_2` | 6 | 2 | 7 | StoneHead 7, Scorpion2 2 | – |
| `droog_2_b` | 1 | 1 | 10 | Skeleton2 5, $01 4, Scorpion2 1 | – |
| `droog_3` | 6 | 4 | 6 | StoneHead 9, BombSkull 8 | – |
| `droog_3_b` | 2 | 0 | 0 | none | – |
| `droog_4` | 4 | 0 | 0 | none | – |
| `dragon` | 1 | 0 | 0 | none | – |
| `worm` | 3 | 3 | 19 | GiantBeetle 20, Scorpion2 9 | – |
| `platinum_1` | 13 | 3 | 9 | MaceSwinger2 6, Hunchback2 5, Woodnor2 3 | 2 |
| `platinum_1_b` | 3 | 2 | 5 | GhostWarrior 8 | – |
| `platinum_2` | 10 | 3 | 12 | MagnetSphere 6, GhostWarrior 6, Woodnor2 3, MaceSwinger2 2, Hunchback2 1 | 1 |
| `platinum_3` | 11 | 4 | 5 | MagnetSphere 5, GhostWarrior 5, MaceSwinger2 2, Woodnor2 1 | 1 |
| `platinum_3_b` | 1 | 1 | 4 | MagnetSphere 4 | – |
| `platinum_4` | 11 | 4 | 36 | $5D 23, $5A 13, GhostWarrior 12, $01 6, MagnetSphere 5, BlueBat 2 | 2 |
| `platinum_boss` | 1 | 1 | 1 | BossPlatinumShrine 1 | – |
