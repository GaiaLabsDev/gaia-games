# Shops and the arena

Part of [How the program works](README.md).

## Shop lists

25 lists at `$C1:83C2`, 64 bytes each: 16 entries (`shop_entry`) of an item word (category and id, see [items.md](items.md)) and a flag number. A text opens a list with a code such as `[ShopWeapons1]` ([text.md](text.md)). `local/brainlord/scripts/shop-lists.mjs` prints them (`25 0183C2` for all).

| Kind | Text codes | Lists | In use |
|---|---|---|---|
| items | `1F`–`23` | `$C1:83C2`–`84C2` | 4 |
| weapons | `15`–`19` | `$C1:8502`–`8602` | 4 |
| armor, shields, helmets | `1A`–`1E` | `$C1:8642`–`8742` | 3 |
| magic | `24`–`28` | `$C1:8782`–`8882` | 2 |
| jades | `29`–`2D` | `$C1:88C2`–`89C2` | 2 |

The lists are named after their text code: `shop_weapons_1_list` is opened by `[ShopWeapons1]`, and so on.

"In use" counts the lists that look like a real shop; the others hold only the same repeated filler goods.

`ShopListBuild` copies the entries whose flag is set to `$0100`. Flag 2 is set and flag 1 cleared by `BaseFlagsSet`, which every shop calls before it builds its list, so 2 means "always" and 1 "never". Other numbers are story flags: the first weapon list adds Morning Star, Steel Buster and Tomahawk with flag `$0E`; the jade lists offer Foundation, Crimson, Light and Life with flags `$C9`, `$ED`, `$F8`, `$21`. Magic is also left out when flag `$26C` + id is set (`ShopListBuildMagic`), probably because it is already known.

Paying is `GoldPay` (`$72` from the gold at `$0374`, carry set if there is not enough). Selling pays half of the price; for a shield the half price is scaled by its remaining endurance (`ShieldSellPrice`).

Checks against the walkthrough:

- `[ShopMagic1]` sells Magic Shield 6000, Impulse 8000, Bound 7000 and Slow 5000: the magic shop of Arcs.
- `[ShopMagic2]` adds Flame Ring, Fire Ball, Lightning and Ghost: the magic shop of Toronto.
- `[ShopJades1]` has the five jades of the jade merchant and their prices.

The Arcs and Toronto inns: see Return points in [room-loading.md](room-loading.md).

Which room each other list belongs to needs the dialogue text.

## The table of text routines

`text_call_routines`: 140 long code pointers. Unused numbers point to the shared empty routine `TextFnNothing`. The routines from `$C2:1BDA` to `$C2:77..` are inns, shops, the arena and events; most were never run in a logged play and are decoded from this table and the menu tables (`MenuInit`, handler list in `$88`).

## The arena

52 matches, table `$C6:05AC`, records from `$C1:70D4` (`arena_match`, 6 bytes). `ArenaMatchStart` picks the match at random (0 to `$33`).

| Offset | Meaning |
|---|---|
| +0, +1 | the two fighters, 0–11 |
| +2 Word | payout for the first fighter × 100 (`$00D2` = 2.10) |
| +4 Word | payout for the second fighter × 100 |

Each record and each move table is named after its fighters (`arena_match_king_bull_vs_iron_bear`, `arena_moves_morguai`), with the names of `arena_fighter_names`.

`ArenaPayoutFind` takes +2 or +4 by the fighter the player backed and multiplies it by the two-digit stake (`+$52` × 10 + `+$50` of the menu object), so one stake unit is worth 100 gold at 1.00.

| Fighter | Object type | Name (`$C6:0658`) | Fighter | Object type | Name |
|---|---|---|---|---|---|
| 0 | `3C` | Morguai | 6 | `42` | Dragonite |
| 1 | `3D` | BlustOwk | 7 | `43` | Gr.Lance |
| 2 | `3E` | Bug-Aug | 8 | `44` | Bachoff |
| 3 | `3F` | Sabarri | 9 | `45` | Ball Man |
| 4 | `40` | Dk.Hirai | 10 | `46` | Iron Bear |
| 5 | `41` | Chocoff | 11 | `47` | King Bull |

`$C6:067C` points to one table of 301 bytes per fighter (`arena_moves_…`, found by `ArenaMovesFind` from the object type − `$3C`): three groups of 100 move numbers and a last byte `$81` + fighter. `ArenaMoveChoose` takes one of the 100 at random (`Random` with 100), so each number's share of a group is its chance in percent. The first group gives the opening move (`ArenaFighterInit`), the second the move when the opponent comes within reach and no delay of 0 to 4 turns is left (`ArenaMoveStep`), the third the move after a move ends (`ArenaMoveChoose2`, called by the move routines and by move `$0C`). `arena_move_routines` holds 13 moves: a routine run every frame for moves 0–`$0C`, then the start routine of each (`ArenaMoveRun` calls entry + 13). The tables use only `$00`–`$0A`: group 1 `$00` (and `$01` for two fighters), group 2 `$04`/`$05`, group 3 `$06`–`$09` (and `$0A` for one fighter).

| Move | What the fighter does |
|---|---|
| `00` | walks down a fixed distance (`ArenaMoveWalkDown`) |
| `01`, `06` | walks towards the opponent, aiming again now and then (`ArenaMoveChase`) |
| `02` | faces the opponent; three animation runs, each with sound `$14`, then move `0B` (`ArenaMoveFace3`) |
| `03`, `08` | walks in a random direction until it bumps into something or `$C0` frames pass (`ArenaMoveWander`) |
| `04`, `09` | walks away from the opponent, as long (`ArenaMoveFlee`) |
| `05`, `07` | faces the opponent; one animation run with sound `$14`, then move `0B` (`ArenaMoveFace1`) |
| `0A` | holds still `$40` frames (`ArenaMoveHold`) |
| `0B` | holds still for a random time (`ArenaMoveHoldRandom`) |
| `0C` | picks the next move at once |

## Routines

| Routine | What it does |
|---|---|
| `BaseFlagsSet` | Run before every shop, inn, arena text, talk and menu, and at each room load; sets the flags the texts test: 2 (always), 1 cleared (never), 600 + jade and 620 + magic for those the player owns, 8 and 9 for the two illnesses, 67 when the item list is full |
| `ShopListBuild` | Copies the entries of a shop list whose flag is set to `$0100` |
| `GoldPay` | Takes the price from the gold; carry set when there is not enough |
| `ShieldSellPrice` | Half the price of a shield, scaled by the endurance left |
| `ArenaMatchStart` | Picks one of the 52 matches and sets the two fighters up |
| `ArenaPayoutFind` | The payout of the fighter the player backed, times the stake |
| `ArenaMovesFind`, `ArenaMoveChoose` | Find the move table of a fighter, and pick one of its 100 moves at random |

## See also

- [items.md](items.md): what is sold
- [text.md](text.md): the text codes that open a shop
- [menus.md](menus.md): the windows of the shops
