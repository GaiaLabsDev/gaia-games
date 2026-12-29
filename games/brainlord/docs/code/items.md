# Items, equipment, jades and magic

Part of [How the program works](README.md).

All item data hangs off one directory of 44 long pointers, `data_directory` (`$C6:0000`). `local/brainlord/scripts/item-tables.mjs` prints every record with its name, description and price as text.

Where items are sold: [shops-and-arena.md](shops-and-arena.md).

An item the player owns is a word: category in the high byte, id in the low byte (bit 7 of the id is set for equipped items). The item list is at `$0920`, 48 words, 0 = free. `ItemListFindFree` looks for a free place and `ItemListAdd` stores the item.

| Directory entry | Category | Table | Records | Record type |
|---|---|---|---|---|
| `00`–`02` | | the starts of the three title screen demos, chosen by `$0392` (`DemoPlayerInit`) | 3 from `$C1:7053` | `demo_start` |
| `03` | 0 | items `$C6:0177` | 41 from `$C1:8A02` | `item` |
| `04` | 1 | weapons `$C6:0348` | 31 from `$C1:909F` | `equipment` |
| `05` | 2 | helmets `$C6:03C3` | 10 from `$C1:929D` | `equipment` |
| `06` | 3 | armor `$C6:03A5` | 10 from `$C1:91D5` | `equipment` |
| `07` | 4 | shields `$C6:03E1` | 10 from `$C1:9301` | `equipment` |
| `08` | 5 | accessories `$C6:01F2` | 10 from `$C1:9365` | `equipment` |
| `09` | 6 | jades `$C6:02D0` | 40 from `$C1:8E97` | `item` |
| `0A` | 7 | keys `$C6:0210` | 64 from `$C1:8C17` | `key_item` |
| `0B` | 8 | magic `$C6:03FF` | 31 from `$C1:93C9` | `magic` |
| `0C`–`1C` | | jade records, by jade id (0 and 1 share one) | 16 from `$C1:720C` | `jade_stats` |
| `1D`–`2B` | | characters: Remeer, Rein, Ferris, Barness, Kashian, then ten fairies | 15 from `$C1:6F45` | `character` |

Categories 1 to 4 are read in the code (`DemoPlayerInit` stores the category byte next to each equipped item). The other category numbers follow from the order of the directory.

## Records

| Offset | `item` (13 bytes) | `equipment`, `key_item` (10) | `magic` (12) |
|---|---|---|---|
| +0 | name pointer | name pointer | name pointer |
| +3 | description pointer | description pointer | description pointer |
| +6 | price, Word | price, Word | price, Word |
| +8 | Byte, 0 in every record | weapons: attack; armor and helmets: defense; shields: hits taken | power, becomes the attack (+`$48`) of the spell object (`MagicAttackSet`) |
| +9 | Byte, 1 in every record but the empty first one; no reader found | equipment `$1F`, keys 0, in every record; no reader found | Byte, 0 in every record |
| +10 | optional pointer | | MP cost, copied to player +`$47` |
| +11 | | | cell properties that stop the spell, copied to +`$71` |

`jade_stats`: Word EXP per level, byte start value of record +`$10` (`JadeRecordsInit`), byte added to record +`$10` at each level up (at most 99), one pointer.

## Jade records in RAM

`JadeRecordFind` gives the record of a jade at `$7E:4200`, 18 bytes each (ids from `$14` on count again from 0). `JadeStatsFind` gives its `jade_stats` in the ROM.

| Offset | Value |
|---|---|
| +`$0A` | level: one more at each level up; its low 5 bits pick the animation of the Crimson, Lightning and Anger jades' attacks ([object-types.md](object-types.md)) |
| +`$0B` | EXP, Word, at most 9999 |
| +`$0E` | EXP since the last level, Word: at `jade_stats` +0 the jade goes up a level and the rest stays |
| +`$10` | attack of the jade's attack objects: the start value of `jade_stats`, plus its +3 at each level up, at most 99 |

When one of the two jades with the player (`$0A00`, `$0A80`) touches a drop whose spawn record has 4 at +3, that jade gets 50 EXP (`EnemyDropPickupWait`, `EnemyDropsJadeAdd50`; not during the attract mode). Reaching 9999 EXP is a level up too. A level up shows a text with the new level and sets the player action `$0207`.

## Characters and demo starts

`character` (18 bytes), written to the player object at `$0880` by `NewGamePlayerInit`:

| Offset | Value | Goes to |
|---|---|---|
| +0 | hit points | +`$42`, +`$44` |
| +1 | base attack power (Remeer 2; `PlayerAttackPower` starts from it) | +`$4A` `player_power` |
| +2 | base defense (Remeer 1; `PlayerDefensePower` starts from it) | +`$3B` `player_guard` |
| +3, +4, +5, +6 | weapon, shield, armor, helmet id (0 = none), also put into the item list as equipped | +`$52`, +`$55`, +`$54`, +`$53` |
| +7–+14 | eight magic ids (0 = none), counted in +`$51` | +`$90`–+`$97` |
| +15 | name pointer | |

A new game always reads the first record (Remeer: 6 HP, weapon 1, armor 1, helmet 1) and sets the gold to 5,000. No code that reads the other 14 records has been found: `NewGamePlayerInit` computes the index from a byte it has just cleared.

`demo_start` (43 bytes) begins with the same 18 bytes, then:

| Offset | Value |
|---|---|
| +18, +19 | first jade id (`$0900`) and its level |
| +20, +21 | second jade id (`$0901`) and its level |
| +22 | gold, Word (`$0374`): 1000, 2000, 3000 |
| +24 | eight item words, added to the item list |
| +40 | map entry pointer (`$03A8`) |

`$0392` goes 0, 1, 2, 0 … each time a demo ends or is left (`TitleSeqReloadAfterDemo` and the block before it, `loc_000BC5`). A pointer table at `$C0:0BED`, read with the same index, points to the recorded button presses of the demos: `attract_demo_input_1`, `attract_demo_input_2` and `attract_demo_input_3`, one word per frame for `$500` frames, copied to `$03C7` (`TitleSeqAttractDemo`).

## Checks against the walkthrough

- Attack of every weapon, defense of every helmet and armor, and the hits of every shield equal the values in reference-tables.md.
- MP cost of all 13 spells and EXP per level of all ten jades are equal too.
- Two prices differ. Great Ax: 60,000 here, 62,000 in the guide. Cape: 55,000 here, 27,500 in the guide.

## Item names used by the drops

The drop byte of a spawn record ([object-types.md](object-types.md), Drops) is the item id of category 0:

| Drop | Item | Description in the ROM |
|---|---|---|
| 1 | Apple | recovers 3 HP |
| 2 | Cheese | recovers 6 HP |
| 3 | Warp Gate | travel to any place already visited |
| 6 | Antidote Herb | counteracts poison |
| `22` | Mushroom | recovers 10 HP |
| `23` | Meat | restores HP completely |

## Routines

| Routine | What it does |
|---|---|
| `ItemRecordFind` | The ROM record of an item word: the table of its category, then the id |
| `ItemListFindFree`, `ItemListAdd` | Find a free place in the item list at `$0920`, and store an item word there |
| `EquipmentStats` | Attack and defense from the four equipped things |
| `PlayerAttackPower`, `PlayerDefensePower` | The attack and defense in use: base value and equipment, changed by an illness, a capsule, and the Power or Foundation Jade |
| `MagicAttackSet`, `MagicCostSet` | Copy a spell's power and wall mask to the spell object, and its MP cost to the player |
| `ItemUse` | Tests the room flags (no Warp Gate, no X-Ray Glasses) and calls the routine of the item |
| `JadeRecordFind`, `JadeStatsFind` | The RAM record and the ROM stats of a jade |
| `JadeRecordsInit` | Gives the 16 jade records their first-level values |
| `EnemyDropsJadeAdd50` | 50 EXP to a jade, with the level up described above |
| `NewGamePlayerInit`, `DemoPlayerInit` | Set the player up from the first character record, or from the start record of a demo |

## See also

- [shops-and-arena.md](shops-and-arena.md): where items are sold
- [menus.md](menus.md): the item and equipment menus
- [text.md](text.md): item names and texts
