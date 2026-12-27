# Event flags

One bit array at `$7E:8158`. `FlagSet`, `FlagClear` and `FlagTest` (result in carry) take the number in A; bit = number & 7, byte = number >> 3. In texts the codes `$FB`–`$FE` test, clear and set them ([code/text.md](code/text.md)).

## Special numbers and ranges

| Number | Meaning | Code |
|---|---|---|
| 0 | the answer to "Yes / No": set for Yes | [code/text.md](code/text.md) |
| 1, 2 | constants: 2 is set and 1 is cleared before a shop list is built, so 2 means always | `BaseFlagsSet` |
| 200 + n | container n is empty; `chest_contents` holds its item word (treasure chests, going by the behaviour; not checked in play) | `ChestSpawn` tests, `ChestOpen` sets |
| 500 + n | list n of changed cells is done (trigger and event `05`) | `ItemUseKey`, `ShowOpenDoor` |
| 600 + n | jade n is owned; rebuilt from the item list when a shop needs it | `JadeFlagsSet`, `ShopListBuildJades` |
| 620 + n | magic n is owned; rebuilt from `$0910` | `MagicFlagsSet`, `ShopListBuildMagic` |
| 640 + n | return point n was visited, so the Warp Gate offers it; 640 is always set | `SaveGame` sets, `ItemWarpGateList` tests |
| 700 + n | spawn record with id n is done | `DropSpawn`, `SpawnRecord` |
| 960 + n | set by `code_02FCE9` for the object of an event record; what the object is has not been worked out | `code_02FCE9`, `DoorCheck` |

## Story flags

What sets the flag, in the order of the numbers. Basis: the text or routine named in the table below; the people and scenes come from the place list in `local/brainlord/walkthrough/places.md`. Read from the ROM, not checked in play. "Seen" means the text was shown once.

| Flag | Set when |
|---|---|
| 11 | the boss of the Tower of Light is beaten |
| 12 | the woman in Arcs (person 7) was promised help with the mice; cleared by 13 |
| 13 | she was told that the mice are gone |
| 14, 31 | the boss of the Abell Ruins is beaten; 31 is also set by the Silver Plaque talk and cleared when Rein leaves the library |
| 16 | the first Dragon Scale was sold to Marlon |
| 17 | Marlon's request for Dragon Scales seen |
| 20 | an event list of `tower_1` is loaded: the Tower of Light was entered |
| 24 | the boss of the Ice Castle is beaten |
| 25, 32, 112 | the Silver Plaque was shown to the old man in Arcs (person 53); he names Reubens in Toronto. The same text clears 33, 36, 37 and 40–42 |
| 28 | the first greeting of the Toronto inn seen |
| 33, 40 | the Silver Plaque was traded for the Life Jade |
| 35, 86–89 | the welcome of Ramus in the Ice Castle seen |
| 36, 37 | set together with 32 and 40–42 by the scene in `cutscene_065`; what they stand for alone is open |
| 41 | the arms dealer in Toronto (person 82) spoke of his broken chest key |
| 48 | the news about Marlon seen, or a weapon shop visited |
| 49 | an event list of `ruins_1` is loaded: the Abell Ruins were entered |
| 50 | the arena keeper let the player in |
| 51–57 | the children of Arcs, one step after the other: 51, 52 school; 53 the friend waits; 54 the weapon shop; 55 the tunnel; 56 the innkeeper misses his son; 57 the children were found in `field_2` |
| 58, 59, 62, 63 | the talks about Roun: the request to help him, Roun has left, the regret about Ranel |
| 68, 106 | the meeting with Rein in the Toronto inn after the dragon; clears 82 and 91 |
| 71 | an event list of `ruins_1` is loaded |
| 74 | Rein left the library to look for Ramus |
| 75, 91 | Ferris brought the player to the meeting in the Toronto hotel |
| 78 | the hint that Roun knows about dragons seen |
| 79 | the Sapphire was given |
| 81, 82, 105 | the Fire Drake was met; 81 also changes the music and people of Toronto |
| 84, 130 | which armor seller stands where: 84 Tower of Light, 130 Abell Ruins; each clears the other |
| 85, 135 | the Phaser was given by Barness |
| 90, 114–116 | the Stop Medallion was given in the Ice Castle |
| 96, 97, 100 | the two switches on the third floor of the tower: Barness asked for help, Rein agreed |
| 102 | an event list of `toronto` is loaded: Toronto was entered |
| 104 | the boss of the Platinum Shrine is beaten |
| 107, 108 | the two poisoned books of the Toronto library were touched |
| 109 | the locksmith offered the Duplicate Key |
| 110, 111 | Rein was met at the gate of Arcs on the way to Toronto; clears 112 |
| 113 | the talk with Rein about Vanessa in the library seen |

The numbers without a row are "text seen once" flags or not worked out; the parts in the table below lead to their texts.

<!-- generated -->
## Every fixed number

183 numbers. Numbers that the code computes (the ranges above) are not listed one by one.

| Flag | Set by | Cleared by | Tested by |
|---|---|---|---|
| 0 (`$000`) | `TextYesNo` | – | `text_shop_buy_sell_price_ask`, `text_shop_buy_sell_sell_offer`, `text_trade_shop_lower_offer`, `text_trade_shop_trade_shop_pays` and 48 more |
| 1 (`$001`) | – | `BaseFlagsSet` | `shop_items_1_list`, `shop_items_2_list`, `shop_items_3_list`, `shop_items_4_list` and 11 more |
| 2 (`$002`) | `BaseFlagsSet` | – | `shop_items_1_list`, `shop_items_2_list`, `shop_items_3_list`, `shop_items_4_list` and 67 more |
| 3 (`$003`) | `text_170263`, `text_17029F`, `text_1702D7`, `text_170326` and 2 more | `text_1707B5`, `text_170C0E`, `text_170C95` | `ShopBuyTradeSellChoseTrade`, `text_trade_shop_buy_intro`, `text_equip_attack_raised`, `text_equip_attack_same` and 16 more |
| 4 (`$004`) | `text_171462`, `text_171527` | – | `text_171434`, `text_1715F4` |
| 5 (`$005`) | `text_171434`, `text_171462`, `text_171527` | `text_jade_shop_leaving_soon` | `text_name_ok`, `text_name_the_fairy` |
| 6 (`$006`) | `text_17DFB2`, `text_17F381`, `Type3BStart` | `RoomLoad` | `ferris_waaah_a_mouse_a`, `BossIceCastleObject`, `DragonFlag6Wait` |
| 8 (`$008`) | `IllnessFlagsSet` | `IllnessFlagsSet` | – |
| 9 (`$009`) | `IllnessFlagsSet` | `IllnessFlagsSet` | – |
| 10 (`$00A`) | `text_171FC9` | – | `text_171F4C` |
| 11 (`$00B`) | `BossTowerOfLightPlayerHold` | – | `event_list_051A58`, `text_170C95`, `text_173943`, `text_173A36` and 9 more |
| 12 (`$00C`) | `text_1744F9` | `text_174609` | `text_173230`, `text_174442` |
| 13 (`$00D`) | `text_174609` | – | `SpawnMouse2`, `arcs_interiors_b_events`, `text_173043`, `text_174442` and 1 more |
| 14 (`$00E`) | `BossAbellRuinsDeath` | – | `event_list_052580`, `shop_weapons_1_list`, `text_170214`, `text_171434` and 12 more |
| 15 (`$00F`) | `text_17687E` | – | `text_17687E` |
| 16 (`$010`) | `text_174801` | – | `text_170214`, `text_1746B7`, `text_1749A7`, `text_174E09` |
| 17 (`$011`) | `text_1746B7` | – | `text_174C1F`, `text_174C73` |
| 18 (`$012`) | `text_17627F` | – | `text_17636C` |
| 19 (`$013`) | – | – | `text_172EC1`, `text_1746B7`, `text_174CCC` |
| 20 (`$014`) | `tower_1_events_a` | – | `kashian_hey_dont_look`, `kashian_you_are_very_rude`, `rein_strange_isnt_it_there`, `ferris_what_you_came_here` and 2 more |
| 21 (`$015`) | `text_177823` | – | `kashian_did_you_see_what`, `barness_maybe_this_building_was`, `text_177803`, `text_177823` |
| 22 (`$016`) | `text_inn_morning_record_ask`, `text_1710AB`, `text_171109` | – | `rein_strange_isnt_it_there`, `barness_its_said_that_long` |
| 23 (`$017`) | `text_17E129` | – | `text_17BF59`, `text_17DFED`, `SpawnType3B` |
| 24 (`$018`) | `BossIceCastleObject` | – | `castle_boss_events`, `text_inn_morning_record_ask`, `text_172EC1`, `text_1736E3` and 23 more |
| 25 (`$019`) | `text_1742A4` | – | `text_17405D`, `text_177A19` |
| 27 (`$01B`) | `text_170F8C` | `text_inn_welcome` | – |
| 28 (`$01C`) | `text_170F8C` | – | `text_170F8C` |
| 29 (`$01D`) | `text_1715F4` | – | `text_1715F4` |
| 30 (`$01E`) | `BossTowerOfLightPlayerHold` | – | – |
| 31 (`$01F`) | `text_1742A4`, `BossAbellRuinsDeath` | `text_172E5E`, `text_177AFB` | `text_1729BF`, `text_172A31` |
| 32 (`$020`) | `text_171AF6`, `text_1742A4` | `text_177AFB` | `ferris_name_line`, `text_172E5E` |
| 33 (`$021`) | `text_17BE28` | `text_1742A4` | `shop_jades_1_list`, `shop_jades_2_list`, `text_inn_morning_record_ask`, `text_174CCC` and 3 more |
| 34 (`$022`) | – | `PlayerDie` | `TextFn31ArenaBetResultObject`, `ArenaBetResultText`, `ArenaMatchEnd`, `TextFn30ArenaFightResultObject` and 1 more |
| 35 (`$023`) | `text_17DDE0` | – | `text_17DDE0` |
| 36 (`$024`) | `text_171AF6`, `text_17AFAB` | `text_1742A4` | `text_179259`, `text_17AC6A`, `text_17AF4A`, `text_17AF75` |
| 37 (`$025`) | `text_171AF6` | `text_1742A4` | `text_17AC12`, `text_17ACFD`, `text_17ADFD`, `text_17AF75` |
| 38 (`$026`) | `text_arena_fight_won` | `text_arena_fight_lost` | `text_17AC95`, `text_17AF75` |
| 39 (`$027`) | `text_17DED6` | – | `text_17DED6` |
| 40 (`$028`) | `text_171AF6`, `text_17BE28` | `text_1742A4` | `text_17B1CC` |
| 41 (`$029`) | `text_171AF6`, `text_17B2E5` | `text_1742A4` | `text_17B222`, `text_17BB70` |
| 42 (`$02A`) | `text_171AF6`, `text_17BD01` | `text_1742A4` | `text_17BD01` |
| 43 (`$02B`) | `text_17DB13` | `text_17DF5F` | `text_17DBAB` |
| 44 (`$02C`) | `text_17DBE2` | `text_17DF5F` | `text_17DB13` |
| 45 (`$02D`) | `text_17DB68` | `text_17DF5F` | `text_17DBAB` |
| 46 (`$02E`) | `text_17DC1B` | `text_17DF5F` | `text_17DB13` |
| 47 (`$02F`) | `text_17DB81` | `text_17DF5F` | `text_17DB13`, `text_17DBAB` |
| 48 (`$030`) | `text_170214`, `text_17029F`, `text_174E09` | – | `text_170263`, `text_173C98` |
| 49 (`$031`) | `ruins_1_common_events`, `ruins_1_events_c` | – | `text_170C51`, `text_170C95`, `text_173943` |
| 50 (`$032`) | `text_17B132` | – | `text_17B1CC`, `text_17B1FA`, `text_17BD01` |
| 51 (`$033`) | `text_173D0C` | – | `text_173A66`, `text_173C98`, `text_173D94`, `text_1751CC` |
| 52 (`$034`) | `text_173D0C` | `text_173D21` | `text_173AEA`, `text_173D21` |
| 53 (`$035`) | `text_173D21` | `text_173E87` | `text_173AF2`, `text_173E32` |
| 54 (`$036`) | `text_173E87` | `text_173B4E` | `text_173AFA`, `text_173B4E`, `text_174E09`, `text_174F26` |
| 55 (`$037`) | `text_173B4E` | `text_173474` | `text_1733A9`, `text_173E32` |
| 56 (`$038`) | `text_173474` | `text_173C2C`, `text_173C50` | `text_1733A9`, `text_173C2C`, `text_173C50`, `text_173E32` and 1 more |
| 57 (`$039`) | `text_173C2C`, `text_173C50` | – | `text_1733A9`, `text_173BAC`, `text_173BCF`, `text_173E32` and 1 more |
| 58 (`$03A`) | `text_1753BE` | – | `text_1734E3`, `text_1736E3`, `text_1753BE` |
| 59 (`$03B`) | `text_17353F` | `text_175644`, `text_175768`, `text_175D60` | `text_17405D`, `text_175644` |
| 61 (`$03D`) | `text_17477F`, `text_1753BE`, `text_1765C0` | – | `text_173906` |
| 62 (`$03E`) | `text_17353F` | – | `text_1734E3` |
| 63 (`$03F`) | `text_175644` | – | `text_1751CC`, `text_1753BE`, `text_175559`, `text_1755DC` and 1 more |
| 64 (`$040`) | `text_17477F`, `text_175644`, `text_1765C0` | `text_17E129` | `text_175BE0` |
| 65 (`$041`) | `text_17847C` | `text_17E129` | – |
| 66 (`$042`) | `text_176666` | – | `text_176666` |
| 67 (`$043`) | `BagFullFlagSet` | `BagFullFlagSet` | `text_1757D9`, `text_175B94`, `kashian_i_got_the_x` |
| 68 (`$044`) | `text_178D85` | – | `text_174F6A` |
| 69 (`$045`) | `text_1775D0`, `text_177803` | – | `kashian_oh_you_suprised_me`, `text_1775D0`, `kashian_it_really_smells_good` |
| 70 (`$046`) | `text_1775D0` | `text_177803` | `text_177649`, `text_1776E8` |
| 71 (`$047`) | `ruins_1_events_b`, `text_177775` | `text_1776B0` | `text_17774B` |
| 72 (`$048`) | `text_1776E8` | `text_177803` | `text_17770B` |
| 73 (`$049`) | `text_17770B` | `text_177803` | `text_177729` |
| 74 (`$04A`) | `text_177AFB` | `text_177DE1` | `text_177DBE`, `text_177DE1` |
| 75 (`$04B`) | `text_177DE1` | `text_17847C` | `text_177E9D`, `text_178610`, `text_1786B1`, `text_17876E` |
| 76 (`$04C`) | `text_17B3EF`, `text_17B49A`, `text_17B566` | – | `text_17AF75`, `text_17B2E5` |
| 77 (`$04D`) | `text_17E129` | `text_178776` | `text_178776`, `text_178CAA`, `text_178CB3`, `text_178CDE` and 1 more |
| 78 (`$04E`) | `text_17C146` | – | `text_1734E3`, `text_1750BD`, `text_175291`, `text_1753BE` and 2 more |
| 79 (`$04F`) | `text_175A23` | – | `text_175291`, `text_1757D9`, `text_17BF59`, `text_17ED74` |
| 80 (`$050`) | `text_17ED74` | – | `text_17ED74` |
| 81 (`$051`) | `text_17F0AD` | – | `toronto_events`, `toronto_interiors_events_a`, `toronto_interiors_events_b`, `toronto_interiors_events_c` and 43 more |
| 82 (`$052`) | `text_17F0AD` | `text_178D85` | `text_178D85`, `text_178E33`, `text_178E62`, `text_178EBD` |
| 83 (`$053`) | `text_17D389` | `text_17130D` | `text_1712A9`, `text_1712EE`, `text_shop_buy_which`, `text_shop_buy_price_ask` and 9 more |
| 84 (`$054`) | `text_170C95` | `text_1707B5`, `text_170C0E` | `text_170806`, `text_17083B`, `text_17086A`, `text_1708A1` and 16 more |
| 85 (`$055`) | `text_17F757` | – | `text_17F757`, `text_17F972`, `rein_i_cant_believe_i` |
| 86 (`$056`) | `text_17DDE0` | `text_17DCD9`, `text_17EAE5` | `text_17DCD9` |
| 87 (`$057`) | `text_17DDE0` | `text_17DD16` | `text_17DD16` |
| 88 (`$058`) | `text_17DD16`, `text_17DDE0` | `text_17E471`, `text_17EAE5` | `text_17DD8F`, `text_17E413` |
| 89 (`$059`) | `text_17DDE0`, `text_17E471` | `text_17E897` | `text_17E897` |
| 90 (`$05A`) | `text_17EAE5` | – | `text_177BCF`, `text_177C95`, `text_177D04`, `text_179153` and 4 more |
| 91 (`$05B`) | `text_177DE1`, `text_17E129`, `text_17F0AD` | `text_177E9D`, `text_178776`, `text_178D85` | `toronto_interiors_events_b` |
| 92 (`$05C`) | `text_17E4BF` | – | `text_17E4BF` |
| 93 (`$05D`) | `text_177A19`, `text_17E4BF`, `text_17E543` | `text_17E687` | `text_shop_buy_sell_buy_intro`, `text_shop_buy_sell_price_ask`, `text_shop_buy_sell_no_money`, `text_shop_buy_sell_sell_intro` and 6 more |
| 94 (`$05E`) | `text_17E770` | – | `text_17E770` |
| 95 (`$05F`) | `text_anti_magic_field_ahead` | – | `text_anti_magic_field_ahead`, `text_anti_magic_field_left` |
| 96 (`$060`) | `text_176C06` | – | `text_17627F`, `text_17636C`, `text_176C06` |
| 97 (`$061`) | `text_176D3C` | – | `text_17627F`, `text_17636C` |
| 98 (`$062`) | `text_176E78` | `text_176F56`, `text_177052` | `text_176C06` |
| 99 (`$063`) | `text_176E78` | – | `text_176C06`, `text_176D96` |
| 100 (`$064`) | `text_176D3C` | `text_176F56`, `text_177052` | `text_176D96` |
| 101 (`$065`) | `text_176E78` | `text_176F56`, `text_177052` | `text_176ED7`, `text_176FA8` |
| 102 (`$066`) | `toronto_events` | – | `text_170C0E`, `text_174B79` |
| 103 (`$067`) | `text_176B35` | – | `kashian_i_got_the_x` |
| 104 (`$068`) | `BossPlatinumShrineSpawnPair` | – | `platinum_boss_events`, `SpawnBossPlatinumShrine` |
| 105 (`$069`) | `text_17F0AD` | – | `toronto_events` |
| 106 (`$06A`) | `text_178D85` | – | `toronto_events` |
| 107 (`$06B`) | `text_17CA0E` | – | `text_17C9B9` |
| 108 (`$06C`) | `text_17CE0E` | – | `text_17CDB9` |
| 109 (`$06D`) | `text_17BBEA` | – | `text_17BCA7` |
| 110 (`$06E`) | `text_172A95` | – | – |
| 111 (`$06F`) | `text_172A95` | – | `text_174A58`, `text_174B79` |
| 112 (`$070`) | `text_1742A4` | `text_172A95` | `text_172A95`, `text_17461D` |
| 113 (`$071`) | `text_177AFB` | – | `kashian_hello_its_good_to`, `text_177AFB` |
| 114 (`$072`) | `text_17EAE5`, `text_17EBAA` | – | `text_17EBAA` |
| 115 (`$073`) | `text_17EAE5`, `text_17EC5A` | – | `text_17EC5A` |
| 116 (`$074`) | `text_17EAE5`, `text_17ECCA` | – | `text_17ECCA` |
| 117 (`$075`) | `text_17037D` | `text_170465` | `text_trade_shop_goodbye` |
| 118 (`$076`) | `barness_gasp_gasp_thats_ok`, `kashian_dont_worry_i_sent` | – | – |
| 119 (`$077`) | `text_0668F1` | – | – |
| 120 (`$078`) | `text_173474` | `text_173BF3`, `text_173C2C`, `text_173C50` | `text_173BF3` |
| 121 (`$079`) | `text_1757D9` | – | `text_1757D9` |
| 122 (`$07A`) | `text_066744` | – | `text_066744` |
| 123 (`$07B`) | `text_0667FB` | – | `text_0667FB` |
| 124 (`$07C`) | `text_17F9C5` | – | `text_17F9C5` |
| 125 (`$07D`) | `ferris_every_200_years` | – | `ferris_every_200_years` |
| 126 (`$07E`) | `text_176460`, `text_177052` | – | `text_176460` |
| 127 (`$07F`) | `text_176927`, `text_177052` | – | `ferris_waaah_a_mouse_a` |
| 128 (`$080`) | `text_176C06` | – | `barness_take_a_break_the` |
| 129 (`$081`) | `text_177932` | `text_17E4BF`, `text_17E70D` | `text_17E687` |
| 130 (`$082`) | `text_170C0E` | `text_1707B5`, `text_170C95` | `text_170806`, `text_17083B`, `text_17086A`, `text_1708A1` and 16 more |
| 131 (`$083`) | `text_1765C0` | – | `text_1734E3`, `text_1736E3`, `text_1751CC`, `text_175291` and 4 more |
| 132 (`$084`) | `text_1765C0` | `text_174801` | `text_1727C9`, `text_17283A`, `text_1728AC`, `text_1728ED` |
| 133 (`$085`) | `text_1765C0` | – | `rein_anyway_this_scale_doesnt` |
| 135 (`$087`) | `text_17F757`, `text_17F972` | – | `barness_meeting_the_dragon_was` |
| 201 (`$0C9`) | – | – | `shop_jades_1_list`, `shop_jades_2_list` |
| 223 (`$0DF`) | – | `text_177052` | `text_176ED7`, `rein_come_quickly_look_at`, `text_176FA8`, `text_177052` |
| 237 (`$0ED`) | – | – | `shop_jades_1_list`, `shop_jades_2_list` |
| 238 (`$0EE`) | – | – | `text_17BBEA` |
| 239 (`$0EF`) | – | – | `text_17B2E5`, `text_17BBEA` |
| 248 (`$0F8`) | – | – | `shop_jades_1_list`, `shop_jades_2_list` |
| 261 (`$105`) | – | – | `ferris_is_this_a_weapon` |
| 285 (`$11D`) | – | – | `text_17405D`, `text_174CCC` |
| 311 (`$137`) | – | – | `text_17E413` |
| 325 (`$145`) | – | – | `text_17DF36` |
| 501 (`$1F5`) | – | – | `text_176666` |
| 535 (`$217`) | – | – | `text_17EBE1`, `text_17EBFC`, `text_17EC17`, `text_17EC81` and 1 more |
| 546 (`$222`) | – | `text_17F0AD` | – |
| 562 (`$232`) | – | `text_17B0E3` | – |
| 601 (`$259`) | – | `JadeFlagsSet` | – |
| 602 (`$25A`) | – | `JadeFlagsSet` | – |
| 603 (`$25B`) | – | `JadeFlagsSet` | – |
| 604 (`$25C`) | – | `JadeFlagsSet` | – |
| 605 (`$25D`) | – | `JadeFlagsSet` | – |
| 606 (`$25E`) | – | `JadeFlagsSet` | – |
| 607 (`$25F`) | – | `JadeFlagsSet` | – |
| 608 (`$260`) | – | `JadeFlagsSet` | – |
| 609 (`$261`) | – | `JadeFlagsSet` | – |
| 610 (`$262`) | – | `JadeFlagsSet` | – |
| 611 (`$263`) | – | `JadeFlagsSet` | – |
| 612 (`$264`) | – | `JadeFlagsSet` | – |
| 613 (`$265`) | – | `JadeFlagsSet` | – |
| 614 (`$266`) | – | `JadeFlagsSet` | – |
| 615 (`$267`) | – | `JadeFlagsSet` | – |
| 616 (`$268`) | – | `JadeFlagsSet` | – |
| 621 (`$26D`) | – | `MagicFlagsSet` | – |
| 622 (`$26E`) | – | `MagicFlagsSet` | – |
| 623 (`$26F`) | – | `MagicFlagsSet` | – |
| 624 (`$270`) | – | `MagicFlagsSet` | – |
| 625 (`$271`) | – | `MagicFlagsSet` | – |
| 626 (`$272`) | – | `MagicFlagsSet` | – |
| 627 (`$273`) | – | `MagicFlagsSet` | – |
| 628 (`$274`) | – | `MagicFlagsSet` | – |
| 629 (`$275`) | – | `MagicFlagsSet` | – |
| 630 (`$276`) | – | `MagicFlagsSet` | – |
| 631 (`$277`) | – | `MagicFlagsSet` | – |
| 632 (`$278`) | – | `MagicFlagsSet` | – |
| 633 (`$279`) | – | `MagicFlagsSet` | – |
| 634 (`$27A`) | – | `MagicFlagsSet` | – |
| 635 (`$27B`) | – | `MagicFlagsSet` | – |
| 636 (`$27C`) | – | `MagicFlagsSet` | – |
| 640 (`$280`) | `ItemWarpGateList` | – | – |
| 654 (`$28E`) | – | `text_178776` | – |
| 655 (`$28F`) | – | `text_178776` | – |
| 656 (`$290`) | – | `text_178776` | – |
| 657 (`$291`) | – | `text_178776` | – |

Tested or cleared, but set by no fixed number found: 1, 19, 34, 201, 223, 237, 238, 239, 248, 261, 285, 311, 325, 501, 535, 546, 562, 601, 602, 603, 604, 605, 606, 607, 608, 609, 610, 611, 612, 613, 614, 615, 616, 621, 622, 623, 624, 625, 626, 627, 628, 629, 630, 631, 632, 633, 634, 635, 636, 654, 655, 656, 657.

Set or cleared, but not tested by a fixed number: 8, 9, 27, 30, 65, 110, 118, 119, 546, 562, 601, 602, 603, 604, 605, 606, 607, 608, 609, 610, 611, 612, 613, 614, 615, 616, 621, 622, 623, 624, 625, 626, 627, 628, 629, 630, 631, 632, 633, 634, 635, 636, 640, 654, 655, 656, 657.
