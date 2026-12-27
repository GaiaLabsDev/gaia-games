# Event scripts

[RS1 code](README.md). A small byte-code language in bank $1D that sets and tests game variables, branches, calls other scripts and calls 65816 routines, among them the display engine.

Blocks: event_interpreter, event_expressions, event_scripts.

## Overview

EventScriptRun starts event script A: it reads the script's address from event_scripts.event_script_table (one word per script, bank $1D) into eventPc and runs it until an op byte with the low 5 bits $1F. Three places start scripts: the field commands of kinds 9, $0A, $0C (FieldCmd_Event) and $0E (FieldCmd_EventReload, which reloads the field afterwards), through EventScriptRun_Bank00,, which run the script numbered by the high byte of the command word $15F0, the text command $1E (TextCmd_Event), and the jump table entry EventScriptRun_Jump. The table at $1D:8000 holds 13 scripts and a zero word; event_script_secondary_table follows it at $1D:801C, so script numbers from $0E on read the second table (inferred from the layout: EventScriptRun does not check the number).

Each op byte carries the op in its low 5 bits and a size or operand kind in its top 3 bits. Variables are addressed by one byte in page $13 (work RAM $13xx) or by a word in the bank set with `ev_bank`. Ops 0 and $0A copy a value into a variable and then evaluate an expression (event_expressions); the others change the flow.

```mermaid
flowchart LR
  Run[EventScriptRun] --> Step[EventInterpreter_Step]
  Step -->|op 0, 1, $0A| Expr[EventExecute_Dispatch: sub-ops in event_op_handlers]
  Step -->|op 2, 5, 6, 9| Flow[jump, call, return]
  Step -->|op 3| Native[JSL through the stub at $16B2]
  Step -->|op 7, 8| IncDec[raise or lower a variable]
  Step -->|op $1F| End[return to the caller]
  Expr --> Step
  Flow --> Step
  Native --> Step
  IncDec --> Step
```

## Ops

The op table is event_command_handlers in event_interpreter. The script names are the struct names in `regions/jp/structs.json`; a suffix `_1` to `_7` gives the top 3 bits of the op byte (`ev_copy_3` is op $0A with 3 in the top bits).

| Op | Script name | What it does |
|---|---|---|
| $00 | `ev_set` | Sets the variable at $13xx (1 to 3 bytes, or indirect for kinds 3-4, or with its own bank for kind 5 and up), then evaluates the expression that follows (EventInterpreter_CopyOpcode) |
| $01 | `ev_setc` | Like $00, but sets $164D first, so the expression runs as a condition (EventOp_01_SetExecuteFlag) |
| $02 | `ev_goto` | Jumps to a script address in bank $1D |
| $03 | `ev_call` | Calls a 65816 routine: writes `JSL address` and `RTS` into RAM at $16B2 and calls it, keeping all registers (EventOp_03_CallCode). 75 calls in the scripts: popups, the display engine starts, field commands, sound, SoftReset |
| $04 | `ev_bank` | Sets the bank of the variables addressed by words ($1648) |
| $05 | `ev_jsr` | Calls a script: pushes eventPc on the script stack at $165A ($1658 points at its top) and jumps |
| $06 | `ev_return` | Returns from a script call |
| $07, $08 | `ev_inc`, `ev_dec` | Raise or lower a variable of 1 to 3 bytes by one, with carry (EventInterpreter_IncrementOpcode) |
| $09 | `ev_jtable` | Calls the script whose address is in the word variable $13xx named by the op byte (read as $1D:13xx, the work RAM mirror) |
| $0A | `ev_copy` | Copies a value into a variable in bank $7F, then evaluates the expression |
| $0B, $0C | `ev_mirror_up`, `ev_mirror_down` | Copies $80 bytes from $7F:0000 + word to $7F:0080 + word, or back |
| $1F | `ev_end` | Ends the script |

## Expressions

After ops 0, 1 and $0A the interpreter runs sub-ops through event_op_handlers (EventExecute_Dispatch) until sub-op $1F. A sub-op takes an operand: a constant, a variable, or a random number below a bound (EventOperandRandom). The operations are compare, add and subtract, multiply (EventMultiply, with the hardware multiplier) and divide (EventDivide16). When a condition is false, EventSubopSkip skips the rest of the condition list without running it.

### Tables read through a variable

Scripts read ROM tables the same way they read variables. An expression computes an address into a variable of page $13 (`ev_set_1 < #96, [ index, ex_mul_imm < #0C >, ex_add_imm16 < table > ]`), and a later sub-op of kind 3 or 4 (`ex_var0c_p3 < #96 >`, one or two bytes) reads through it, in the bank that `ev_bank` set ($1648, $1D when a script starts). So the 16-bit words of these expressions are table addresses in that bank. The labels in `regions/jp/labels.json` turn 95 of them into `&part+N`: event_record_table, spell_entry_table, event_block_table, event_word_table and event_tail_tables in bank $1D, monster_records in $1E, map_entrances in $19, and two tables in bank $09 (audio_end_unwritten_tail from +$38B, city_warp_commands). Words read through `ex_var7f_p3` or `ev_copy` are work RAM in bank $7F. Masks and marks such as $FFFF stay numbers.

### Action records and effect scripts

Battle actions run an effect script chosen by their record. event_action_record_load copies the 12-byte record of action $73/$74 to $13C9-$13D4: an item below $80 from event_record_table, a spell (group $73 - $80, spell $74) from spell_entry_table, or a technique from event_block_table. Byte 9 of that record lands in $13D2, and event_action_effect_run calls entry $13D2 of event_script_jump_table (86 entries; byte 9 is at most 77 in all three tables). Seen in the emulator: in the battle state claudia_O6_11 the copy wrote $13D2 = 4 and the interpreter read entry 4. Bytes 1 and 2 of the record ($13CA, $13CB) are parameters of the effect (event_effect_hp_restore_percent heals max HP x byte 1 / 100 + byte 2), byte 3 ($13CC) the status bits an effect adds (event_status_low_add, event_status_high_add). Byte 7 ($13D0) says whom the action reaches: bits 0-1 the side (0 the other side, 1 allies such as the salves and healing spells, 2 the actor itself as ぼうぎょ and the shields, 3 the whole field as ライト and ダークネス), bits 2-3 how many (0 one, 1 a whole side as most attack spells, 2 a row as the walls, かまいたち and 睡魔剣), bits 4-5 the reach (1 the swords, 2 the spears, 3 anyone: spells, bows and most techniques); event_action_target_scope and event_target_side_set turn them into the target word $1375, and bit 6 marks an action with uses (event_action_uses_spend). Named effects so far: entry 0 hp_restore_percent, 1 status_cure, 3 and 4 none, 5 flee, $23 stat_raise; misses end in event_action_missed (label ミス). The copy loops are event_copy_rom_loop (from the ev_bank bank) and event_copy_7f_loop (from bank $7F).

| Entry | Script | Users (record byte 9) |
|---|---|---|
| 0 | event_effect_hp_restore_percent | salves (きずぐすり ...) |
| 1 | event_effect_status_cure | せきかをとく, ばんのうやく |
| 2 | event_effect_drain | ちをすう, ドレイン (the のもと items carry 2 too, but only for the field) |
| 2 | event_effect_drain | ちをすう, ドレイン (the のもと items carry 2 too, but only for the field) |
| 3, 4 | event_effect_none_3, event_effect_none_4 | なにもしない; ぼうぎょ, リフレッシュドリンク (bare ev_return) |
| 5 | event_effect_flee | にげる, マジカルシェルター |
| 6 | event_effect_heal_spell | healing spells (いやしの…, ヒールライト, マジックヒール) |
| 7-$0B | event_effect_weapon_attack, rapier, axe, mace, bow | the weapons by kind, monster body parts |
| $0C | event_effect_guard | shields, ぼうぎょ (bare ev_return) |
| $0D | event_effect_element_attack | breaths, attack spells |
| $0E, $0F | event_effect_status_high_attack, event_effect_status_low_attack | glares, scents, pollens |
| $10, $11, $12 | event_effect_area_attack, event_effect_wall, event_effect_line_attack | group spells (every unit of a side), walls (a band from the chosen place), and $12 used by no record (a line through the chosen target) |
| $13-$2E | stat_lower ($26), buff ($18), burn_up, elemental, weapon_enchant, poison_cure, rain_call, earth_heal, weapon_bless, armor_bless, javelin, simulacrum, light_darkness, mist, star_dark_sword, stat_raise ($23), holy_grail, animate, earthquake, life_drain, death_hand, injury, phantom_warrior, dispel_illusion, party_merge ($2D: the party becomes one monster of monster_records, its members saved in the upper half of their battle records until もどす ($48, return_form) or 破幻術 restores them), quick | spells and items with these names (see each note) |
| $2F-$43 | status_strike, leg_sweep, kings_sword, area_stun_attack ($32), sweep_attack, pierce_attack, power_strike, petrify_sword, dream_sword, frenzy_slash, burst_sword, stat_drain_strike ($3B), side_attack ($3C), annihilate, ichimonji, frenzy_strike, fell_sweep_attack ($40), shell_breaker, earth_vitality ($42, the actor heals by the battle conditions), slayer (and sweep_status_attack, $38, used by no record) | the weapon techniques (睡魔剣, 足ばらい, 王者の剣, 円舞剣, くしざし, 必殺衝, せきか剣 ...) |
| $44-$4D | multi_attack, step_forward, step_back, sleep_paralysis, cling, invisible_sword, dream_bow, attack_bonus, miracle_water | battle commands, monster attacks, techniques |
| $4E-$54 | event_field_effect_hp_restore, status_cure, spell_points, stat_book, refresh, shelter, heal_spell | the field effects: event_field_use_effect_run (script 1 of event_script_table) calls entry $4E + byte 9 for the items and spells with bit 6 of byte 0 (event_field_use_check), whose byte 9 is always 0-6 |
| $55 | event_effect_text_0188 | entry $4E + 7; no field-usable record has 7 |

The names come from the item, spell and technique names that point at each entry (item_technique_names: items at +0, spells at +$A00, techniques at +$D20, 10 bytes each, as the extract decodes them with the rs1-kana-kanji codec); the notes say which scripts were read and which carry only their users' names.

### Unit records seen by the effect scripts

The battle records at $7F:6000 + unit x $100 and the party records at $7E:0000 + member x $80 begin alike: +0 the name, +$0A and +$0B (for party members the template and byte 0 of character_table), +$0C the status word, +$0E the HP, +$10 the maximum HP, then eight stats twice: the base at +$16-+$1D (the stat books raise it with the current value) and the current at +$1E-+$25 (battle effects raise it). The stats follow the names in event_tail_status_text: わんりょく, たいりょく, きようさ, すばやさ, ちりょく, せいしん, あい, みりょく. Further on: +$26-+$2F the current spell points of the ten groups and +$30-+$39 their maximum; from +$45 the action slots, two bytes each; the second byte (+$46 + 2 x slot) is the level of a weapon (0-15) or the uses left of an item with uses, and for the actor it becomes $13D5, which the hit, status and damage formulas read; +$66 the defense; +$68 the resist mask and +$6A the weak mask; +$71-+$72 the chosen action (below $80 an item, $80 and up a spell group, else a technique) and +$74 the slot it came from; +$75-+$76 the buff. During an action $1300 holds the acting unit and $1302 a copy of its record from +0, so $1320 is its current わんりょく and $1324 its current ちりょく. Getters: event_unit_strength_get, event_unit_vitality_get, event_unit_agility_net_get, event_unit_intelligence_get, event_unit_spirit_get.

Buffs: event_effect_buff writes +$75 (kind in the low nibble, level in the high nibble) and +$76. Kind 0 (力の水) adds level x 2 to the attacker's わんりょく in event_damage_roll_buffed; kinds 1 (カモフラージュ), 4 (ウインドバリア), 5 (インビジ) and 6 (夢想法) lower the hit chance $13D6 in event_buff_hit_modify; kind 7 (スペルエンハンス) adds level x 2 to the spell power in event_spell_power_get; kind 3 (アースヒール) adds level x 5 to the regeneration of event_turn_regen_loop; kind 2 (セルフバーニング) answers hits with event_stance_self_burning_counter. Stat lowering (event_effect_stat_lower) reads byte 3 of the action record as a mask of the eight stats, bit 7 first.

Stances: before a hit, event_target_action_record_load copies the record of the action the target has chosen this turn to $13A1-$13AC. Its byte 8 ($13A9) is a stance: bit 0 guard (shields, ぼうぎょ, からにはいる; event_damage_guard_halve halves the damage), bit 1 クロスカウンター, bit 4 邪剣波 and 撃剣波, bit 6 the monsters' ぼうぎょ, bit 7 ハヤブサ斬り and ふどう剣. event_target_stance_react branches on it. A hit also ends the hiding buffs インビジ and カモフラージュ (event_target_hiding_buff_end).

Hit chance (event_hit_chance_compute): 100 + the attacker's きようさ, halved when the attacker is blind, plus 2 x $13D5, less the target's すばやさ (net of +$67) unless the target sleeps or is paralysed, less byte 2 of the item at the target's +$51, less the hiding buffs, plus or minus 10 by the battle conditions in $13DA (event_battle_condition_hit_modify); the attack misses when a roll below 100 is above it.

### A battle turn

1. Turn keys: each party unit gets its current すばやさ plus a random value below 20 (event_turn_keys_build), each enemy its すばやさ plus a random value below that (event_turn_enemy_keys_build); a set bit in the words at $7F:6640-$6646 forces the key to $FF or 0. Each side is sorted largest first (event_pairs_sort_desc) and the two lists are merged into the turn order at $7F:6650, ties to the party (event_turn_order_merge).
2. Actions: event_turn_action_loop takes each unit of the turn order, counts its buff timer +$76 down, copies its record to $1302 and runs its action; event_action_effect_run comes back to the loop.
3. End of turn, in this order: poison costs max HP / 8 when a roll below 100 is above 40 (event_turn_poison_loop); bit 0 of +$7A costs max HP / 8 when a roll is above 20 (event_turn_flag7a_damage_loop); when battle conditions hold ($13DA not 0), a unit weak to one of them loses max HP / 16 unless the other condition of its pair holds too (event_turn_condition_damage_loop); regeneration gives max HP / 16, plus level x 5 under アースヒール (event_turn_regen_loop).
4. Result: no party left goes to event_battle_party_down ($10B5 = 4, or 2 when a member fled), no enemy left to event_battle_won ($10B5 = 1).

### Growth after a battle

Every action counts toward growth: event_action_growth_tally adds one to the tally named by byte 5 of the action record and takes one from the tally named by byte 6, in 40 bytes per unit at $7F:6700 (tallies 1-8 the stats, from 9 the spell groups, from $14 the item slots). After the battle event_growth_run tries, for each member, HP and then the eight stats in turn (event_growth_stat_try). A stat grows by one point when a roll of 0-255 is not above

    (tally x 2 + $13B1 + weight - 3) x 8 - 8 x base stat x 10 / 34

so a stat used often grows, and a high one grows more slowly; the base stat stops at 99. The weight of each stat comes from three bytes of the character record, +$13, +$14 and +$15, alone or as the mean of two; あい and みりょく use how far the three are from 3. HP grows by about max HP / 10 at most, up to 999. A member that escaped grows only from すばやさ on; the dead, petrified and fainted do not grow. Each battle also lets one character outside the party grow, the one picked by the battle counter $1123 (event_growth_reserve_member), with every tally counted as 16. The maximum spell points of each known group grow the same way, by せいしん and the tally of the group. A weapon slot used in the battle can gain a level (at most 15): the chance rises with the tally, with $13B1 and with how far a weapon of the same class in another slot is ahead, and falls with the level; after 100 battles without a gain (+$44) the next roll cannot fail. Each level gained raises the maximum technique points +$63 by the new level / 2 + 1. The constants are in event_tail_runs_f680.

## Routines

| Routine | Block | What it does |
|---|---|---|
| EventScriptRun | event_interpreter | Starts script A from event_script_table and runs it to the end |
| EventInterpreter_Step | event_interpreter | Reads the next op and jumps to its handler |
| EventExecute_Dispatch | event_interpreter | Runs the sub-op of an expression |
| EventOp_03_CallCode | event_interpreter | Calls a 65816 routine through the stub at $16B2 |
| EventOperandRead | event_expressions | Reads a 1 to 3 byte operand, directly or through an address |
| EventSubopSkip | event_expressions | Skips the sub-ops of a condition that does not run |

## Open

- What each script does in the game. The scripts of event_script_table carry neutral names (`event_script_*_overlay`, `event_script_unreferenced_*`), listed in `local/rs1/plans/revisit.md`; reading them is phase 7.
- Field commands $09xx and $0Axx start scripts 9 and $0A, so the names `event_script_unreferenced_9` and `_10` are wrong in their word "unreferenced" (inferred from FieldCmd_Event; whether maps use these commands is open).

## See also

- [text-scripts.md](text-scripts.md): text command $1E starts an event script.
- [main-loop.md](main-loop.md): the field loop, whose commands start event scripts.
- [README.md](README.md).
