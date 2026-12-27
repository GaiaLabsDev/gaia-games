# Battle menus

[RS1 code](README.md). The menus a party member uses in battle to choose an action: the command page, the item page with each item's techniques, the spell page, and the pick of a target. The battle itself (turn order, damage, enemy actions) is not in these blocks; where it runs is open.

Blocks: battle_command_menu, battle_spell_menu, battle_target_select, battle_status_display, monster_name_table.

## Overview

The battle menu is a text stream like the menus outside battle ([menus.md](menus.md)): it starts with system command $30 (TextSys_BattleMenu) and uses the same choice and menu commands for the cursor. TextSys_BattleMenu keeps the stream's return address in $127A, selects the acting unit's actor slot in the display engine (ActorSlotSelect_Far), resets the menu state and falls into BattleMenuDispatch.

Each battle unit is a record of $100 bytes at $7F:6000 (the party units are the first ones). BattleUnitPointer points at the acting unit. The menu reads and writes these bytes of it:

| Offset | Meaning |
|---|---|
| +$0C-$0D | Status word, as party record +$0C (`event_unit_status_get` copies it to $137D). Bits 7 to 0 of +$0C: blind, curse, paralysis, sleep, transform, poison, meditation, illusion; of +$0D: death, petrification, faint, marionette, escaped, possession, temptation, panic (the label lists that event_status_low_label_scan and event_status_high_label_scan show, decoded with the NameString map) |
| +$0E-$0F | Current HP (`event_unit_hp_subtract`) |
| +$45-$62 | 15 item slots (item, count) |
| +$6C-$6D | Screen position in tiles, column then row: StatusIconAdd takes the low 5 bits of each, times 8; `event_member_places_set` sets the place +$70 to (column - $12) / 4 at battle start |
| +$70 | Place in the formation (low 4 bits; BattleUnitPlace) |
| +$71-$74 | The action being chosen: command or item, technique, target, page or slot |
| +$7B-$7D | A saved action, copied back for commands $7B and $7C |

records.json names these bytes as the record `battleUnit` (itemSlots, place, action, actionTechnique, actionTarget, actionSlot, savedAction, savedTechnique, savedTarget, and since r232 status, hp, screenTile). Where the code sets the low byte of the pointer $1C or loads Y right after BattleUnitPointer, the operand prints as the field (`LDA #$RB_battleUnit_action`). Code that first copies the pointer to $123E or $1241 and adds the offset (`ADC #$72`) still shows the number.

```mermaid
flowchart TD
  Sys[TextSys_BattleMenu, system command $30] --> Dispatch[BattleMenuDispatch: by +$71]
  Dispatch -->|below $7B| Items[Item page]
  Dispatch -->|$7E or $7F| Commands[Command page]
  Dispatch -->|$80 and up| Spells[Spell page]
  Items --> Target[BattleTargetByKind]
  Commands --> Target
  Spells --> Target
  Target --> Finish[BattleMenuFinish: BattleActionStore]
```

## Pages

BattleMenuDispatch opens the page that matches the unit's current action byte +$71: an item number (below $7B) opens the item page, $80 and up (a spell group + $80) the spell page, and $7E or $7F the command page. For $7B and $7C it first copies the last action (+$7B-$7D) back into +$71-$73 and dispatches again.

Every page leaves its result in $12F9: 1 picked, 2 previous page, 3 next page, 4 and 5 jump to another page (BattlePageJump). The paging buttons are choice results $FC-$FF.

- **Command page** (BattleCommandMenu): four commands whose names are entries $7E, $7D, $7C and $7B of item_technique_names. A pick of 0-3 sets command $7E, $7D, $7C or $7B; $7C and $7B depend on the unit's place (BattleCommandChosen), otherwise the page opens again. What each command does is open.
- **Item page** (BattleItemMenu, BattleItemPage): one usable item at a time, starting at the slot and cursor saved in the unit, with its techniques listed under it (ItemTechListPrint; the count comes from event_word_table). A technique that costs more than the unit has cannot be picked (BattleItemResult). Item usable in battle: bit 7 of byte 0 of its event_record_table entry (ItemUsableCheck).
- **Spell page** (BattleSpellMenu): one spell group at a time with the group's two values and the spells usable now, each with its uses left (SpellGroupPage, SpellListPrint, SpellLinePrint). A spell is usable in battle when byte 0 of its spell_entry_table entry has bit 7 ($16B7 = $80 in battle; SpellUsableNow). Without enough points the target becomes $FF (BattleSpellChosen).

## Targets

The chosen command, technique or spell carries a target kind (for spells, byte +7 of the spell entry). BattleTargetByKind reads it: some kinds need no pick; otherwise bit 0 picks among the party (PickPartyTarget) and clear picks an enemy (PickEnemyTarget). The list holds only units in reach of the acting unit, compared by place (TargetEntryAdd), and only units without bits 3-7 of +$0D set. While a spell target is picked, the targets' colours change (TargetColorsLoad, TargetColorsApply, TargetColorsRestore).

BattleMenuFinish stores the action (BattleActionStore: $55-$58 into +$71-$74, and for every command except $7B/$7C also into +$7B-$7D of the unit and the party record), clears the text layer and returns to the caller whose address was kept in $127A.

## Status display

battle_status_display is entered through $03:B800 (BattleStatusFarJump). It draws:

- status icons above the party, one per set bit of each unit's status word (partyBattleStatusFlags and the same word of the other units) into the sprite buffer at $7F:5350 (StatusIconsBuild); StatusIconsInit, run when the battle scene starts, puts the upper font in VRAM at $6000;
- popups of numbers (up to 32, listed at $7F:6F00) and of six-character labels (up to 32, at $7F:6F40), which bounce for 60 frames and go away (NumberPopupsShow, LabelPopupsShow, PopupSpritesBounce);
- the popup palettes (PopupPaletteLoad, PopupPaletteRestore).

monster_names (monster_name_table) holds the 10-byte enemy names that the text system command TextSys_MonsterName prints.

## Routines

| Routine | Block | What it does |
|---|---|---|
| TextSys_BattleMenu | battle_command_menu | System command $30: starts the battle menu |
| BattleMenuDispatch | battle_command_menu | Opens the page that fits the unit's action byte |
| BattleCommandMenu | battle_command_menu | The four commands |
| BattleItemMenu, BattleItemPage | battle_command_menu | Items and their techniques |
| BattleSpellMenu | battle_spell_menu | Spell groups and spells |
| BattleTargetByKind | battle_command_menu | Decides whether and among whom to pick a target |
| PickPartyTarget, PickEnemyTarget | battle_target_select | The target list and pick |
| BattleActionStore, BattleMenuFinish | battle_command_menu | Writes the action to the unit, back to the battle |
| StatusIconsBuild, NumberPopupsShow, LabelPopupsShow | battle_status_display | Icons and popups |

## Open

- Where the battle runs: the code that reads the action at +$71-$74 and plays the turn.
- What the four commands $7B-$7E are, and why $7B and $7C reuse the saved action at +$7B-$7D.
- The meaning of the target kind bits beyond reach and side, and of the unit bytes +$0D and +$70 in full.
- LabelPopupsShow reads its characters through a label printed as world_map_decoder.world_map_decoder_ff_fill+181, which looks like a table that has no name of its own yet.

## See also

- [menus.md](menus.md): the choice and menu commands.
- [text-scripts.md](text-scripts.md): system commands.
- [display-engine.md](display-engine.md): actor slots and the formation grid.
- [README.md](README.md).
