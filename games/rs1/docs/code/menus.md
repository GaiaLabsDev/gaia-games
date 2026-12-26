# Menus

[RS1 code](README.md). The menus outside battle: the field menu of the Y and Start buttons, item and equipment lists, the formation editor, joining and leaving the party, name entry, save and load. All of them are text streams; the code here gives those streams a cursor and a result.

Blocks: menu_choice, item_menu, formation_screen, party_roster, screen_setup, name_entry_screen, menu_helpers, party_portraits.

## Overview

A menu is drawn by a text stream like any other text. While it prints, the stream marks each entry with text command $18 (TextCmd_Choice): ChoiceSlotAdd records the cursor position of the entry in the table at $7F:0608. Command $17 (TextCmd_Menu) then waits for the player in MenuInput. When the player picks, the stream goes on with the entry number in $1614 and $1615 = 0; a cancel with B sets $1615 = $FF. Command $19 (TextCmd_OnChoice) and the skip commands let the stream branch on the result. Every window has its own copy of these bytes ($1600 is the top window, $1620 the bottom one; Y points at it).

The field opens the menus: the Y button fades the field out and runs system stream $0400, then reloads the field (FieldButtonY); the Start button runs stream $040C over the running field (FieldButtonStart). FieldButtonStart and FieldButtonSelect put the clock word $119E back as it was after the stream. What those two streams show is open. Screens that need more than text, such as the full menu screen with faces, are switched on by system commands (TextSys_MenuScreenOn, MenuScreenSetup: BG mode 1, the font in VRAM, the menu palette).

## The cursor

MenuInput blinks the cursor every 10 frames after a first wait of 20. A ends the menu with the current entry, B cancels unless $1685 is set, L and R step to the previous and next entry, the cross moves to the nearest entry in that direction (MenuCursorRowMove looks for the entry in the next row nearest in column), and Start returns $FE when $1684 bit 1 is set. MenuCursorSet makes an entry current: it redraws the cursor, scrolls the window so the row shows, and plays sound $81. A scrolling list (command $34, MenuScrollRun) shows only some rows and stores the address of the picked list entry in $161C.

## Lists and editors

- **Items and weapons** (item_menu): TextSys_ItemList and TextSys_WeaponList print one name per entry with its count, and record each as a menu entry. Names come from item_technique_names, 10 bytes each.
- **Equipment and the bag** are changed by text system commands in text_cmd_flags_inventory (TextSys_Equip, TextSys_Unequip, TextSys_StoreItem, TextSys_RemoveItem). InventoryStoreItem refuses an item whose type bits do not fit.
- **Formation** (formation_screen): the player moves each member on a 3x3 grid with the cross (FormationCursorRight and the others change the low nibble of formationPending, 0 to 8); TextSys_FormationStore and TextSys_FormationClear keep or drop the result.
- **Party roster** (party_roster): TextSys_Join and TextSys_Leave move characters in and out of the party; TextSys_ResetRoster rebuilds the 23 character records at $7E:0300 from their templates.
- **Name entry** (name_entry_screen): two pages of characters (keyboard tables at $00:F139 and $F249); NameKeyEnter stores the character under the cursor at $1640 + position, 8 positions.
- **Save and load** (screen_setup): TextSys_Save and TextSys_Load read a slot number from the stream and call SaveGame or LoadGame; the result of a load goes to loadResult.
- **Faces** (party_portraits): FaceSlotsReset and FacesCreateParty make one display object per party member for the screens that show faces.

## Routines

| Routine | Block | What it does |
|---|---|---|
| TextCmd_Choice, ChoiceSlotAdd | menu_choice, item_menu | Marks the cursor position as the next menu entry |
| TextCmd_Menu, MenuStart, MenuInput | menu_choice | Runs the menu until a pick or a cancel |
| MenuCursorSet | menu_choice | Moves the cursor to an entry and shows its row |
| MenuScrollRun | menu_choice | A list that scrolls, with the picked entry's address in $161C |
| TextCmd_OnChoice | text_cmd_flow | Branches on the result of the last menu |
| FieldButtonY, FieldButtonStart | field_main_loop | Open the field menus (system streams $0400 and $040C) |
| MenuScreenSetup | screen_setup | The full menu screen: BG mode, font, palette |
| TextSys_Save, TextSys_Load | screen_setup | Save and load from a text stream |

## Open

- What the streams $0400 (Y button) and $040C (Start button) show.

## See also

- [text-scripts.md](text-scripts.md): the commands that draw the menus.
- [main-loop.md](main-loop.md): the field loop that reads the Y and Start buttons.
- [README.md](README.md).
