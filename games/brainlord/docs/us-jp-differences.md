# US and Japanese ROM

What differs between the US ROM and the Japanese ROM. Both have 1.5 MiB, the same bank layout and the same variables in work RAM: all 2,951 compared operands name the same address. The Japanese database (`jp/`) is made from the US one, see [How this was found](#how-this-was-found).

Unless a line says otherwise, addresses are those of the US ROM. "Seen in the code" means read from the listing, not tried in the emulator.

## Balance

The US game is harder: the player's weapons do about half as much, most armor protects less, and some enemies have more HP or attack. Prices are the same.

| Weapon | Attack US | Attack JP |
|---|---|---|
| Copper Sword | 1 | 2 |
| Iron Sword | 2 | 5 |
| Steel Buster | 5 | 10 |
| Gold Sword | 7 | 15 |
| Platinum Sword | 10 | 20 |
| Battle Ax | 5 | 10 |
| Tomahawk | 10 | 20 |
| Rock Breaker | 15 | 30 |
| Great Ax | 20 | 40 |
| Boomerang | 5 | 10 |
| Chuckler | 9 | 18 |
| Morning Star | 7 | 14 |
| Heavy Mall | 15 | 30 |
| Long Bow | 2 | 4 |
| Heavy Bow | 6 | 12 |
| Lightning Bow | 10 | 20 |
| Fire Sword | 5 | 10 |

The unnamed weapon records have 5 instead of 10.

| Armor | Defense US | Defense JP |
|---|---|---|
| Banded Mail | 5 | 7 |
| Bone Mail | 8 | 10 |
| Plate Armor | 10 | 13 |
| Royal Armor | 15 | 19 |
| unnamed record `$C1:9225` | 20 | 40 |

Helmets, shields and the other armor are the same. The enemy records are at the same addresses in both ROMs. Only these differ in HP or attack:

| Enemy id | Enemy | HP US | HP JP | Attack US | Attack JP |
|---|---|---|---|---|---|
| `0A` | not identified | 10 | 10 | 14 | 8 |
| `0E` | record of the laser turret; the game loads `1C` for it | 52 | 32 | 12 | 12 |
| `19` | Armored giant | 80 | 50 | 25 | 15 |
| `1B` | Harpy | 42 | 42 | 55 | 40 |
| `1C` | Laser turret | 52 | 32 | 12 | 12 |
| `1E` | Mimic chest | 52 | 12 | 42 | 42 |
| `29` | Woodnor, recolour | 162 | 82 | 80 | 80 |
| `2A` | Hunchback, recolour | 182 | 92 | 92 | 92 |
| `2B` | Mace swinger, recolour | 200 | 100 | 100 | 100 |
| `34` | Abell Ruins boss | 200 | 200 | 55 | 40 |
| `35` | Ice Castle boss | 200 | 200 | 80 | 60 |
| `37` | Platinum Shrine boss | 254 | 254 | 160 | 110 |

Seen in the code: a timer of the Abell Ruins boss runs to `$0140` in the US ROM and to `$0280` in the Japanese one. The code of the Abell Ruins and Platinum Shrine bosses clears bits 1 and 2 of the object's +`$38` in several more places in the US ROM. What that changes in the fight is not known.

Two bosses move differently. In the US game `BossAbellRuinsMove`, `BossAbellRuinsMoveBump`, `BossPlatinumShrineMove` and `BossPlatinumShrineFlee` first clear bits 1 and 2 of the object status; the Japanese routines do not.

Slow and Stop on bosses: the US bosses of the Abell Ruins and the Platinum Shrine clear status bits 1 and 2 (`AND #$FFF9`) before each move, so Slow and Stop wear off at once; the JP routines lack this (one place left in the Platinum Shrine boss), so both spells hold on these bosses in JP. Read from the code (`EnemyHitByMagicQuiet`, `ObjectSetSpeedAt`) and seen in Mesen2 (2026-12-25): with both bits set on the three Abell Ruins boss slots, US cleared them as soon as each slot started to move (main body after about 40 frames, its parts when their move step began); JP kept them for the whole 300 frames watched, through the same states.

Before the Ice Castle boss speaks, the game walks the hero by `boss_ice_castle_scene_steps`. The first walking step lasts 8 frames in the US ROM and 32 (`$0020`) in the Japanese one. Seen in the code.

## Menus and system

- **Sound setting.** The Japanese settings menu has a third line, サウンド, for stereo or mono. The US menu ends after two lines. Its routine is still in the US ROM (`MenuSoundModeOpen`), but no menu names it.
- **Selling equipment.** The US shops with a trade-in refuse an equipped item without a price ("I can't buy that…": `ShopBuyTradeSellChoseTrade` tests flag 3 and the equipped item, then `ShopBuyTradeSellCantBuy` and `ShopBuyTradeSellCantBuyText`). The Japanese `ShopBuyTradeSellChoseTrade` only shows its text, and the two routines after it do not exist.
- **Name entry.** The letter grid holds Latin letters instead of kana, with other layout tables. The US code also skips the input right after the grid is drawn (`$03A0`).
- **Status display.** The US ROM has one more copy routine to VRAM, `VramWrite9Words`; the Japanese ROM uses `GoldDrawStatusVram` there.
- **Objects made from a record.** The US code also clears `$090C` and `$090E`.

## Title

- One title frame (`frame_def_00002E`) has 51 pieces in the US ROM and 31 in the Japanese one.
- The US title sequence has one more step (`TitleSeqReloadScreenOn`) and other waiting times.

## Texts

| | US | Japanese |
|---|---|---|
| Texts | 1,751 | 1,763 |
| Where | `$C6`, `$C8`, `$D2` and `$D7` | all in `$D7:06A0`–`$D7:F534` |
| Staff roll | `$D0:0000`, 2,139 bytes | `$C1:BE96`, 1,709 bytes |
| Dictionary | 39 entries | 36 entries |

1,609 Japanese texts have a US partner (paired by a script of the first pass; the list is not kept). 154 Japanese and 142 US texts have none, or none that the scripts could find. The font at `$C7:4000` is drawn anew; the character codes are in [text.md](code/text.md#japanese-rom).

## Data

- The table `new_game_map_entries` has one entry more in the US ROM; the title leads to another entry.
- `$C5:484F` holds one more empty trigger list in the Japanese ROM.
- `cell_collapse_tiles` has four tile numbers more in the Japanese ROM.
- The last two of the twelve words of `defeat_text_flags` differ: `$FC00` and `$C606` in the US ROM, `$5C00` and `$C600` in the Japanese one. Which events use these two entries was not checked.
- `toronto_metatiles` is 32 bytes and `castle_6_map` 4 bytes smaller in the Japanese ROM. What the bytes change on the map was not looked at.

## How this was found

A byte alignment of the two ROMs (2026-12-22) lined them up. 1,479,710 of 1,572,864 US bytes have a counterpart, and 1,442,989 of these are equal. The first Japanese map was carried over from the US one along these runs, and its byte-exact test passes (SHA-1 `fa656abd8de72e139d2634dff5fb790949421b41`). That carried-over map is not verified by hand yet: from 2026-12-25 the Japanese region grows alongside the US one, and every block is checked against the Japanese code itself, also where it equals the US block.

The code differences come from comparing the two listings. On 2026-12-29 the 112 parts that `port` listed as similar were compared again, instruction by instruction with addresses set aside: apart from addresses, they differ only in the values named on this page, and the parts it listed as missing are the ones named here or texts. The balance tables come from the item and enemy records, all of which were compared.
