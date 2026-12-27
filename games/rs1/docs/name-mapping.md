# Name mapping: rs1-baserom to this repository

This page maps every name of the original research repository (rs1-baserom) to its current name here and to a proposed new name. It belongs to the mapping audit plan. **Applied so far (2026-12-22):** phase 4 started: the handlers of the text, field and path command tables, the bank $02 runtime routines, and the first part of the display engine (palettes, BG2 scroll, map buffer, sprite buffers and the `_Far` stubs), then the sprite frame, canvas and object routines (`r4-sprites.json`), then the window, map buffer and palette fade routines (`r4-windows.json`), then the engine start sequences and display script runners (`r4-engine-start.json`), then the formation grid (`r4-formation.json`), then the actor slots (`r4-actors.json`), then the bank $00 frame wait, joypad and random routines (`r4-bank00-core.json`), then the bank $03 title screen, HDMA, VRAM and CGRAM helpers (`r4-bank03-title.json`), the bank $03 battle status icons and popups (`r4-bank03-status.json`), the bank $03 scene objects and the ending (`r4-bank03-scenes.json`), the ending helpers (`r4-bank03-ending.json`), the bank $01 NPC steps and field tile loading (`r4-bank01-npc.json`), the field scroll, fades and color math (`r4-bank01-field-screen.json`), the map streaming and leader steps (`r4-bank01-field-vram.json`), the field frame, buttons and party steps (`r4-bank01-field-main.json`), the leader and NPC sprites (`r4-bank01-sprites.json`), the tile animation handlers, text stream runner and map screen entry (`r4-bank01-tile-anim.json`), the map drawing commands (`r4-bank01-map-build.json`, `r4-bank01-map-ops.json`), the step events and tile checks (`r4-bank01-step-events.json`), the field frame modes and input handlers (`r4-bank01-field-modes.json`), the field command dispatch and map tile queue (`r4-bank01-field-map-rest.json`), the map tile changes and map record load (`r4-bank01-map-tiles.json`), the rest of bank $01 (`r4-bank01-rest.json`), the bank $00 map screen (`r4-bank00-map-screen.json`), the event interpreter helpers, menu cursor and formation grid (`r4-bank00-events-menus.json`), the text window, number, font and sound helpers (`r4-bank00-text-helpers.json`), the battle command, item, spell and target menus (`r4-bank00-battle-menus.json`), the engine start, save/load and jump table entries (`r4-bank00-engine-boot.json`), the text streams, windows and glyphs (`r4-bank00-engine-text.json`), the rest of bank $00 (`r4-bank00-rest.json`, with the offset fix `r4-fix-event-offsets.json`), the bank $02 tail (`r4-bank02-tail.json`), the bank $03 opening and title (`r4-bank03-opening.json`), the bank $02 display records and queue (`r4-bank02-display-rest.json`), the last routines (`r4-rest.json`), data tables (`r4-data-tables.json`, `r4-fix-field-object-slots.json`), see the specs `plans/mapping/specs/r4-*.json`. Before that: the text commands and sub-commands (sections 1, 2 and 4), the text labels (`text_000` to `text_3FE`, the number of the stream), and the false labels `binary_`, `FUN_` and `BankNN_Thunk_` (section 10, column "Label now"). Everything else is still a proposal.

How sure a proposed name is:

| Mark | Meaning |
|---|---|
| read | The routine was read and does what the name says |
| derived | The name comes from the command or jump table the code belongs to |
| probable | The effect was only partly read. Confirm it before the rename |
| kept | The original word is good enough. Only the `BankNN_` prefix goes away. It was not checked again |
| open | No evidence yet. The neutral name `sub_BBAAAA` states the true bank and address |

Every name except the marks "read" and "kept" needs one more look at the code when it is applied. No name here was confirmed in a running game.

Contents: 1 text commands, 2 field commands, 3 path steps, 4 text sub-commands, 5 event scripts, 6 display objects, 7 regions and tables, 8 files and labels, 9 RAM, 10 routines.

## 1. Text commands

The old names came from the original opcode numbers. "0 uses" means that the command has a handler but does not occur in the text.

A new command name must not consist only of the letters A to F and digits, because the rebuild reads such a name as a hex value.

| Was | Handler | Name | Operands | Meaning | Sure |
|---|---|---|---|---|---|
| `SW0-SW3` | $A190 | `GOTO0-GOTO3` | stream low byte | Continue in pool stream (id << 8 or byte). After a test or a choice it is the skipped or picked entry, not the end of the text | read |
| `ENT4` | $A176 | `FIELD4` | entry | Field transition, kind 4: returns to the field after a scene change | derived |
| `ENT5-ENT8` | $A176 | `MAP5-MAP8` | map low byte | Load the map entry (id << 8 or byte), $0500-$08FF | read |
| `ENT9, ENTA, ENTC` | $A176 | `FIELD_EVENT9 / A / C` | byte | Runs an event script. 0 uses | read |
| `ENTB` | $A176 | `FIELD_SOUND` | sound | Plays a sound. 0 uses in correctly read text | read |
| `ENTD` | $A176 | `WORLD_BROWSER` | byte | Opens the world map browser. 0 uses in correctly read text | read |
| `ENTE` | $A176 | `FIELD_TINT` | byte | Screen tint commands $E2-$E5. 0 uses in correctly read text | read |
| `ENTF` | $A176 | `FIELD` | sub-command | Field sub-command, see the next table | read |
| `OP10` | $BEA3 | `TOP` |  | Speak in the top window (row 2). When it is already the current one: new line | derived |
| `OP11` | $BEBD | `BOTTOM` |  | Speak in the bottom window (row 18). When it is already the current one: new line | derived |
| `OP12` | $C634 | `WAIT` |  | Wait for a button, with the prompt | read |
| `OP13` | $C666 | `BALLOON` | window style | Speech window at the place set by BALLOON_AT. The style is a record of $03:A000 ($1282) | read |
| `OP14` | $C695 | `PAUSE` | frames / 2 | Wait operand x 2 frames | read |
| `OP15` | $C6DB | `CLOSE` |  | Close the active text window and restore the screen | read |
| `OP16` | $BE9B | `GLYPH_PALETTE2` |  | Sets $1296 to $28 (TextCmd_GlyphPalette2). 0 uses | read |
| `OP17` | $B9A9 | `MENU` |  | Run the choices added so far, cursor on the first | read |
| `OP18` | $B91E | `CHOICE` |  | Add a choice at the text cursor | read |
| `OP19` | $B427 | `ON_CHOICE` | (table of GOTO follows) | Take the GOTO entry of the picked choice; cancel falls through | read |
| `RST` | $A151 | `END` |  | End this stream and return to the caller | read |
| `JOB` | $B385 | `CALL` | stream, high byte first | Call a pool stream and come back | read |
| `OP1C` | $B86A | `CALL_CHOICE` | (choices + 1) x GOTO entry | Call the stream of the picked choice; the first entry is cancel. The entries print as GOTO commands, as after ON_CHOICE | read |
| `OP1D` | $B726 | `NUM16` | address, high byte first | Print the 16-bit number at that address (TextStreamReadWord). Was read as no operand until 2026-12-27 | read |
| `EVT` | $AF5A | `EVENT` | script | Run a bank $1D event script | read |
| `OP1F` | $AF7B | `SETVAR` | offset, value | Write a byte in the script page $13xx | read |
| `OP20` | $B059 | `DRAWBOX` | width, height | Draw a frame box. 0 uses in correctly read text | read |
| `OP21` | $AFD4 | `CURSOR_ORIGIN` | column, row | Move the origin of the cursor (TextCmd_CursorOrigin). Was LINESPACE with one operand until 2026-12-27, which misread the system streams | read |
| `OP22` | $AF8D | `COL` | column | Set the text column from the left margin | read |
| `OP23` | $AF9A | `UP` |  | Cursor one line up. 0 uses | read |
| `OP24` | $AFAC | `DOWN` |  | Cursor one line down. 0 uses | read |
| `OP25` | $AFBE | `LEFT` |  | Cursor one column left. 0 uses | read |
| `OP26` | $AFC9 | `RIGHT` |  | Cursor one column right. 0 uses | read |
| `OP27` | $ADE1 | `REDRAW` |  | Clear and rebuild the text screen. 0 uses | derived |
| `OP28` | $A65F | `SKIP_IF_FLAG_IN` | flag, low/high nibbles | Skip the next 2-byte command when the 4-bit flag is inside the range | read |
| `OP29` | $A69B | `SET_FLAG` | flag, value | Set a 4-bit story flag ($109D block) | read |
| `OP2A` | $A6AA | `INC_FLAG` | flag | Add 1 to a story flag, up to 15 | read |
| `OP2B` | $A6C4 | `DEC_FLAG` | flag | Subtract 1 from a story flag, down to 0 | read |
| `OP2C` | $A6DC | `PARTY_NAME` | party slot | Print the name of a party member | read |
| `OP2D` | $ADC8 | `ITEM_NAME` | name id | Print a 10-character entry of the item and technique name table | read |
| `OP2E` | $C5AF | `HALF_LINE` |  | New line of half height ($12E8). 0 uses | read |
| `OP2F` | $C5A0 | `PUT_RAW` | glyph | Sets $12E9 and draws one glyph. 0 uses | derived |
| `OP30` | $C58B | `BALLOON_AT` | tile X, tile Y (nibbles) | Screen tile the next speech window points at ($1293, $1294). 87 is the middle of the screen. The first audit took it for a character id: wrong | read |
| `OP31` | $C578 | `DRAW_CHAR` | pose | Draw the character sprite at the cursor. 0 uses in correctly read text | derived |
| `OP32` | $B6AD | `NUM2` | address, high byte first | Print the number at that address with 2 digits | read |
| `OP33` | $B6C5 | `NUM3` | address, high byte first | Print the word at that address with 3 digits, up to 999 | read |
| `OP34` | $B938 | `MENU_SCROLL` |  | Scroll the menu until the choice is visible. 1 use | read |
| `OP35` | $B9D1 | `MENU_KEEP` |  | Run the menu with the cursor where it was. 0 uses | read |
| `OP36` | $B9DB | `PUSH_CHOICE` |  | Push the choice. 0 uses | read |
| `OP37` | $B9E6 | `POP_CHOICE` |  | Pop the choice. 0 uses | read |
| `OP38` | $BA36 | `SET_CHOICE` | choice | Set the choice. 0 uses | read |
| `OP39` | $B9F4 | `TOGGLE_UNREAD_BIT` |  | Toggles $12EF (TextCmd_ToggleUnreadBit). 0 uses | probable |
| `OP3A` | $A606 | `SKIP_IF_FLAG_BITS` | flag, mask | Skip the next command by the bits of a flag; bit 7 picks the mode | read |
| `OP3B` | $A632 | `MASK_FLAG` | flag, mask | AND a flag with the mask, or OR it when bit 7 is set | read |
| `OP3C` | $B990 | `MENU_NO_CANCEL` |  | Run the menu without cancel: $1685 makes the menu loop ignore B | read |
| `OP3D` | $B8B7 | `CALL_FLAG` | flag, range, streams | Call the stream picked by a flag value. 0 uses | read |
| `OP3E` | $ADD7 | `WINDOW_SCROLL` |  | Inverts $1290 (TextCmd_WindowScrollToggle). 0 uses | probable |
| `K (3F)` | $A443 | `K` | kanji index | Kanji prefix; keep | read |
| `S (40)` | $A227 | `SYS` | sub-command, ... | Sub-command prefix, see the $40 table | read |
| `OP41` | $B007 | `CLEARBOX` | width, height | Fill a box with blanks. 0 uses | read |
| `OP42` | $A9C4 | `SELECT_MEMBER` | party slot | Set the current party member $12F2. 0 uses | read |
| `OP43` | $A68C | `TOGGLE_UNREAD_BYTE` |  | Toggles $1686 and waits a frame (TextCmd_ToggleUnreadByte) | probable |
| `OP44` | $AE0F | `CLEAR_TEXT` |  | Clear the text screen, cursor home. 0 uses | read |
| `OP45` | $B203 | `DIALOGFRAME` |  | Draw the fixed dialog frame. 0 uses | derived |
| `OP46` | $C5E0 | `WAIT_TIMED` |  | Wait for a button or the message speed time | read |
| `OP47` | $AF68 | `POKE` | address high, low, value | Write a byte in low RAM. 11xx addresses are the event object records | read |
| `OP48` | $AE03 | `CLEAR_SPRITES` |  | Clear the OAM shadow and the portrait slots. 0 uses | read |
| `OP49` | $B2FB | `GOTO_AT` | address in the pool, high byte first | Go on inside a stream, at this address | read |
| `OP4A` | $B2BA | `MOVE` | slot, count, count x step | Load a walking path for an NPC slot ($7E:A400 + 16 x slot), or for the party when the slot is $20 ($7E:A300). The count is stored too, as the number of steps to walk; PATH_COUNT changes it | read |
| `OP4B` | $B2A5 | `SKIP_IF_PARTY_LE` |  | Skip the next command when the current slot is past the party | derived |
| `N (FF)` | $A4B9 | `N` |  | New line; keep | read |
| `FE (raw)` | $A4B9 | character "　" |  | Space. The font tile is blank, and the build stamp routine at $00:B4F1 turns an ASCII space into $FE | read |

## 2. Field commands (`[FIELD:nn]`, was `[ENTF:nn]`)

The byte is a sub-command, dispatched at $01:BEFC by its high nibble. `MAP5` to `MAP8` load a map entry instead. Named values print as one word, such as `[RUN_PATH]`.

| Sub | Name | Meaning | Sure |
|---|---|---|---|
| 01 | `RUN_PATH` | Walk the party along the path that MOVE 20 loaded | read |
| 04 | `FIELD_BIT40_OFF` | Clears bit 6 of the facing byte, redraws the party | derived |
| 05 | `FIELD_BIT40_ON` | Sets bit 6 of the facing byte, redraws the party | derived |
| 0A | `FIELD_NOP` | Has no handler and does nothing | read |
| 0B | `FACE_PARTY` | Turn the talking NPC to the party | read |
| 0C | `FACE_RESTORE` | Turn the NPC back | read |
| 90 | `VEHICLE_OFF` | Sets $10FC to 0 and steps the party off | derived |
| 91 | `VEHICLE_1` | Sets $10FC to the number and steps the party on. 3 is used after paying for a passage | derived |
| 92 | `VEHICLE_2` | Sets $10FC to the number and steps the party on. 3 is used after paying for a passage | derived |
| 93 | `VEHICLE_3` | Sets $10FC to the number and steps the party on. 3 is used after paying for a passage | derived |
| C0 | `PARTY_SPEED0` | Bits 2-3 of $11A0 | derived |
| C1 | `PARTY_SPEED1` | Bits 2-3 of $11A0 | derived |
| C2 | `PARTY_SPEED2` | Bits 2-3 of $11A0 | derived |
| C3 | `PARTY_SPEED3` | Bits 2-3 of $11A0 | derived |
| E2 | `TINT_OFF` | No tint | read |
| E3 | (number kept) | Same as F3: the added colour fades in | read |
| E4 | (number kept) | Same as E5 | read |
| E5 | `TINT_SUB` | Subtract the colour in $15F6 at once | read |
| F0 | `FADE_IN` | Brightness 0 to 15 | read |
| F1 | `FADE_OUT` | Brightness 15 to 0 | read |
| F2 | `TINT_ADD_OUT` | Added colour $15F6 fades out | read |
| F3 | `TINT_ADD_IN` | Added colour $15F6 fades in | read |
| F4 | `TINT_SUB_OUT` | Subtracted colour $15F6 fades out | read |
| F5 | `TINT_SUB_IN` | Subtracted colour $15F6 fades in | read |
| F8 | `MOSAIC_IN` | Mosaic 15 to 0 | read |
| F9 | `MOSAIC_OUT` | Mosaic 0 to 15 | read |
| FE | `MOSAIC_DARKEN` | Mosaic grows while the picture darkens | read |
| FF | `FLASH_WHITE` | 64 frames of white flashes, then a fade from white | read |
| 1n-8n | (number kept) | Walk or turn the party one path step (section 3) | read |
| FA, FB | (number kept) | Screen shake on and off (bit 7 of $11AD): BG1/BG2 move 2 pixels sideways every 4 frames | read |

## 3. Path steps (operands of `[MOVE]`)

`[MOVE]` (was `OP4A`) has the operands slot, count, and then count step bytes. Slots $00 to $1F are NPCs ($7E:A400 + 16 x slot), $20 is the party ($7E:A300). Steps are run at $01:C384.

| Step | New | Meaning | Sure |
|---|---|---|---|
| 00 | `path_end` | End of the path | read |
| 02 x y | `path_warp` | Set the tile position | read |
| 1n | `path_down` | Face and walk n steps, Y+ | read |
| 2n | `path_up` | Face and walk n steps, Y- | read |
| 3n | `path_left` | Face and walk n steps, X- | read |
| 4n | `path_right` | Face and walk n steps, X+ | read |
| 5n-8n | `path_slide_down / _up / _left / _right` | Move without turning | read |
| An | `path_forward` | Walk n steps in the current direction | read |
| F0 | `path_random` | Random step | read |
| F1 | `path_wander` | Random step, often straight on | read |
| F2 | `path_patrol` | Straight on, turn when blocked | read |
| F3 | `path_wander_or_chase` | F1 or F4 at random | read |
| F4 | `path_chase` | Step toward the party | read |
| En (party slot $20) | open | The party slot has its own table at $01:83A6; read it before naming $E0-$EF | probable |

## 4. Text sub-commands (`[SYS:nn]`, was `[S:nn]`)

The table at $00:A238 has 122 entries. A named one prints as one word, such as `[JOIN:8]`. An unproven one keeps its number.

| Sub (hex) | Handler | New | Meaning | Sure |
|---|---|---|---|---|
| 00,02 | $CB7B | `ITEM_LIST`, `ITEM_LIST_2` | Shared item list and menu | derived |
| 01,03 | $CB5F | `WEAPON_LIST`, `WEAPON_LIST_2` | Weapon list of the current member | derived |
| 04 | $CB48 | `MARK_CHOICE` | Toggle the highlight of the choice | derived |
| 05 | $C91D | `MENU_SCREEN_ON` | Set up the menu screen with portraits | derived |
| 06 | $C915 | `SET_128F` | Sets $128F to $FF | probable |
| 07 | $C8BB | `WINDOW` | Open a window: x, y, height, width | derived |
| 08-0F,20,53,5A | $A223 | (number kept) | No effect | derived |
| 10 | $CE57 | `TECH_LIST` | Technique list of the current member | derived |
| 11 | $C89D | `SAVE` | Write a save slot | derived |
| 12 | $C8AB | `LOAD` | Load a save slot; the result decides ON_LOAD | derived |
| 13 | $D579 | `SPELL_LIST` | Spell pages of the current member | derived |
| 14 | $C8E3 | (number kept; `TEXT_AREA` not proven) | Text area without a window | probable |
| 15 | $C8DC | `TEXT_AREA_END` | End the text area | derived |
| 16 | $C86D | `SPELL_NAMES` | Print the spell names of one element | derived |
| 17 | $C82F | `WORLD_MAP` | Open the world map screen | derived |
| 18 | $C83D | `WORLD_MAP_END` | Leave the world map screen | derived |
| 19 | $B44F | `SKIP_IF_ITEM` | Skip the next command when a member or the bag has the item | read |
| 1A | $B9BB | `MENU_AT_TOP` | Run the menu from the first entry | derived |
| 1B | $B59B | `NAME_KEY` | Handle one key of the name entry | derived |
| 1C | $B594 | `NAME_CURSOR` | Draw the name entry cursor | derived |
| 1D | $B54E | `NAME_EDIT` | Start or store the name entry | derived |
| 1E | $B4DC | `PRINT_NAME8` | Print 8 characters at an address | derived |
| 1F | $AD66 | `EQUIP_NAME` | Name of an equipped item | derived |
| 21 | $A9CD | `MEMBER_NUM2` | 2-digit value of the member record | derived |
| 22 | $A9CD | `MEMBER_NUM3` | 3-digit value of the member record | derived |
| 23 | $AB31 | `MEMBER_NAME` | Name of the current member | derived |
| 24 | $AD3A | `MEMBER_HP` | HP and maximum HP | derived |
| 25 | $C566 | `DRAW_POSE` | Draw the member with a pose | derived |
| 26 | $C227 | `FORMATION_DRAW` | Draw the formation screen | derived |
| 27 | $BFD8 | `FORMATION_PICK` | Pick up a member | derived |
| 28 | $C0D2 | `FORMATION_PLACE` | Place a member | derived |
| 29 | $B3CD | `SKIP_IF_CHOSEN` | Skip by cancel or choice | derived |
| 2A | $C0B0 | `FORMATION_STORE` | Store the formation | derived |
| 2B | $C0C7 | `FORMATION_CLEAR` | Start the formation screen | derived |
| 2C | $A70D | `PUSH_RAM` | Copy the party block to $7F | derived |
| 2D | $A725 | `POP_RAM` | Copy the party block back | derived |
| 2E | $B412 | `ON_LOAD` | GOTO table for the result of LOAD | derived |
| 2F | $B817 | `CALL_ON_LOAD` | Call table for the result of LOAD | derived |
| 30 | $D1A8 | `BATTLE_MENU` | Battle command menu | derived |
| 31 | $AA5B | `EDIT_BYTE` | Debug: edit a byte with the pad | derived |
| 32 | $A9FE | `EDIT_PTR_BYTE` | Debug: edit a byte through a pointer | derived |
| 33 | $C549 | (number kept; `DRAW_CHARACTER` not proven) | Draw a character sprite | probable |
| 34 | $C245 | (number kept; `WINDOW_COLOUR` not proven) | Set the window colour | probable |
| 35 | $C941 | `MENU_SCREEN_ON2` | Menu screen without portraits | derived |
| 36 | $AB8F | `TERM_NAME` | Print a word of the $1C:EFC0 table | derived |
| 37 | $AB52 | (number kept; `CLASS_LOW` not proven) | Word for the low nibble of record +$12 | probable |
| 38 | $AB6D | (number kept; `CLASS_HIGH` not proven) | Word for the high nibble of record +$12 | probable |
| 39 | $ABB4 | `SEX` | Word for bit 7 of record +$0B | derived |
| 3A | $ABE7 | `HAND` | Word for bit 6 of record +$0B | derived |
| 3B | $AC1A | (number kept; `HOMELAND` not proven) | Word for record +$0A | probable |
| 3C | $AD0B | `SET_SEX` | Store the choice in bit 7 of +$0B | derived |
| 3D | $AC4D | (number kept; `SET_CLASS_LOW` not proven) | Store the choice in +$12 low | probable |
| 3E | $AC7A | (number kept; `SET_CLASS_HIGH` not proven) | Store the choice in +$12 high | probable |
| 3F | $ACA8 | `SET_HAND` | Store the choice in bit 6 of +$0B | derived |
| 40 | $ACE1 | (number kept; `SET_HOMELAND` not proven) | Store the choice in +$0A | probable |
| 41 | $C292 | `CLEAR_120F` | Clears $120F | probable |
| 42 | $B4BC | `VAR_NAME` | Print the name a script variable points to | derived |
| 43 | $B542 | (number kept; `TOGGLE_POOL` not proven) | Switch between the ROM and the WRAM text pool | probable |
| 44 | $C500 | `SAVE_FACES` | Draw the members of the three save slots | derived |
| 45 | $C3F2 | `RESET_ROSTER` | Build all 23 character records again | derived |
| 46 | $C378 | `JOIN` | A character joins the party | derived |
| 47 | $C2CB | `LEAVE` | A character leaves the party | derived |
| 48 | $AEBE | (number kept; `TARGET_SETUP` not proven) | Set up the target variables of an item | probable |
| 49 | $AF3C | `TARGET_STORE` | Store the picked target | derived |
| 4A | $AE26 | (number kept; `SPELL_PICK` not proven) | Resolve the picked spell | probable |
| 4B | $B861 | `END_ALL` | End all text and return to the game | derived |
| 4C | $BFB1 | `SKIP_IF_SPELLS` | Skip when the member knows a spell | derived |
| 4D | $BFA7 | (number kept; `SCREEN_MODE` not proven) | Set $16B8 | probable |
| 4E | $C680 | `TEXT_SPEED` | Frames per character | derived |
| 4F | $C68B | `TEXT_FAST` | No delay per character | derived |
| 50 | $C283 | `WINDOW_COLOUR_DEF` | Default window colour | derived |
| 51 | $A87F | `STORE_WEAPON` | Move the picked item to a free weapon slot | derived |
| 52 | $A8AE | `STORE_ITEM` | Move the picked item to the bag | derived |
| 54 | $A86D | `REMOVE_ITEM` | Clear the picked slot | derived |
| 55 | $A767 | `UNEQUIP` | Move equipment to the bag | derived |
| 56 | $A7F2 | `EQUIP` | Equip the picked item | derived |
| 57 | $C692 | `PAUSE_SHORT` | Wait frames | derived |
| 58 | $B77E | `NUM16_BLANK` | 16-bit number, blank padded | derived |
| 59 | $B3A1 | (number kept; `SKIP_IF_16BE` not proven) | Skip by $16BE | probable |
| 5B | $BA4E | `LOAD_CHOICE` | Load the choice from memory | derived |
| 5C | $BA5D | `SAVE_CHOICE` | Save the choice to memory | derived |
| 5D | $BA69 | `MESSAGE_SOUND` | Play sound $84 plus $11A2 | derived |
| 5E | $D15B | `PICK_TARGET` | Pick a battle target | derived |
| 5F | $A9B2 | `PUSH_MEMBER` | Keep the current member | derived |
| 60 | $A9BB | `POP_MEMBER` | Take it back | derived |
| 61 | $C6B9 | `REDRAW_FACES` | Draw the portraits again | derived |
| 62 | $C6B0 | `SCREEN_BLACK` | Brightness 0 | derived |
| 63 | $BA43 | `PATH_COUNT` | Set the number of steps the loaded party path runs ($7E:A300) | read |
| 64 | $B3E6 | (number kept; `SKIP_BIT5_0B` not proven) | Test bit 5 of +$0B | probable |
| 65 | $B3FC | (number kept; `SKIP_BIT4_0B` not proven) | Test bit 4 of +$0B | probable |
| 66 | $AB0C | `AREA_NAME` | Name of the area $11A3 | derived |
| 67 | $AAF5 | (number kept; `MUSIC_STOP` not proven) | Sound command 01 with 0F, 4F | probable |
| 68 | $B525 | `PRINT_TEXT` | Print n characters at an address | derived |
| 69 | $C2BD | `LEAVE_SLOT` | The member of a slot leaves | derived |
| 6A | $C299 | (number kept; `CLEAR_LEVELS` not proven) | Resets +$71 to +$74 of six records | probable |
| 6B | $C6CD | `HIDE_SPRITES` | Clear the OAM shadow | derived |
| 6C | $B6B9 | `NUM2_ZERO` | 2-digit number with zeros | derived |
| 6D | $B4F1 | `BUILD_STAMP` | Print the build text at $00:FF88 | derived |
| 6E | $C5BE | `WAIT_FIELD` | Wait for Start while the field runs | derived |
| 6F | $A32C | `BANK03_SCENE1` | Leaves the text for a scene in bank $03 and then starts scene $010F. Used once, before the last battle | probable |
| 70 | $A330 | `SCENE_ENDING` | Ending with the staff roll, 8 uses | read |
| 71 | $AA17 | `EDIT_SPEED` | Edit the message speed | derived |
| 72 | $D56F | `SPELL_PAGE_RESET` | First spell page | derived |
| 73 | $ADAB | `MONSTER_NAME` | Print a monster name | derived |
| 74 | $A704 | `SET_16D5` | Sets $16D5 to $10 | probable |
| 75 | $A7C5 | `SKIP_IF_EQUIPPED` | Skip when the slot has an item | derived |
| 76 | $A6FD | `CLEAR_16D5` | Clears $16D5 | probable |
| 77 | $B9FE | `STORE_MENU` | Store the choice in a window record | derived |
| 78 | $BA15 | `LOAD_MENU` | Load it, limited to the menu | derived |
| 79 | $B3AB | (number kept; `SKIP_BIT6_0D` not proven) | Test bit 6 of +$0D | probable |

## 5. Event scripts (bank $1D)

The opcode names (`ev_*`) are good words, but every one exists eight times, with a bare number that means the length field. The expression names (`ex_*`) hide the operator behind a code.

| Now | New | Meaning |
|---|---|---|
| `ev_set`, `ev_set_1` ... `_7` | `ev_set_byte`, `ev_set_word` ... by the length field | Store an expression. Read $00:DF02 for the width of each field value before the rename |
| `ev_setc` | `ev_load_accumulator` | Expression without a target; sets the flag at $164D |
| `ev_goto` | keep | Jump inside bank $1D |
| `ev_jsr` | `ev_call` | Call a script routine |
| `ev_call` | `ev_call_code` | Call 65816 code through the stub at $16B2 |
| `ev_return`, `ev_inc`, `ev_dec`, `ev_copy`, `ev_end` | keep |  |
| `ev_bank` | `ev_set_bank` | Bank byte for increment and decrement |
| `ev_jtable` | `ev_call_table` | Call through $1D:13xx |
| `ev_mirror_up`, `ev_mirror_down` | `ev_copy_buffer_up`, `ev_copy_buffer_down` | 128 bytes between $7F:00xx and $7F:0080+xx |
| `ex_push` | keep |  |
| `ex_mul`, `ex_div`, `ex_add`, `ex_sub`, `ex_and`, `ex_or`, `ex_xor`, `ex_not`, `ex_shr`, `ex_shl` | keep |  |
| `ex_andnot` | keep | a and not b |
| `ex_subz` | `ex_sub_min0` | Subtract, not below 0 |
| `ex_var0c` | `ex_load` | Load the operand. The most used operator |
| `ex_var0d` ... `ex_var10`, `ex_push15` ... `ex_push1e` | `ex_load_0d` ... | They run the same default handler. Keep the code in the name so that the bytes stay the same |
| `ex_randvar` | `ex_random_var` | Random value up to a script variable |
| `ex_varabs` | `ex_load_address` | Load from a 16-bit address |
| `ex_var7f` | `ex_load_7f` | Load from bank $7F |
| suffix `_v0`, `_v1`, `_v2` | `_byte`, `_word`, `_long` | Script variable of that width. Confirm at $00:E42A |
| suffix `_p3`, `_p4` | `_ptr_byte`, `_ptr_word` | Through a pointer variable. Confirm at $00:E42A |
| suffix `_rnd`, `_imm`, `_imm16` | keep |  |

Script variables (`$13xx`):

| Offset | rs1-baserom | New |
|---|---|---|
| 0x00 | `pageSel` | `scriptPageSel` |
| 0x73 | `cellValue` | `scriptCellValue` |
| 0x74 | `cellOffset` | `scriptCellOffset` |
| 0x75 | `cellAlt` | `scriptCellAlt` |
| 0x76 | `cellSpan` | `scriptCellSpan` |
| 0x7F | `mask` | `scriptMask` |
| 0x80 | `range` | `scriptRange` |
| 0x96 | `copyDest` | `scriptCopyDest` |
| 0x98 | `workPtr` | `scriptWorkPtr` |
| 0x9A | `workIndex` | `scriptWorkIndex` |
| 0x9C | `workPtr2` | `scriptWorkPtr2` |

## 6. Display objects (bank $1E)

"Display object" is the research name for the scripted battle and effect sprites. Keep it. These command names need a change:

| Now | New | Note |
|---|---|---|
| 129 `do_nop_1_XX`, `do_nop_2_XX` | one family `do_unused_XX` | None is used by a decoded script |
| `do_blit_a`, `_b`, `_c`, `_d` | `do_draw_..` with what differs | Used 240, 3, 4 and 1 times. Read $02:A708, $A7DD, $A74F and $A796 side by side |
| `do_descriptor_load_a`, `_b`, `do_descriptor_clear_and_load` | `do_sheet_add`, `do_sheet_add_b`, `do_sheets_reset_add` | Done (r138) |
| `do_palette_a`, `_b` | `do_rebuild_frame`, `do_rebuild_shown_frame` | Done (r138): op $00 rebuilds the hidden frame and shows it next pass, op $01 the shown frame at once |
| `do_class_2_call_c579_a_00`, `_11`, `_12` | `do_set_pose_00`, `_11`, `_12` | Done (r138); they call DisplayObjectPoseSet |
| `do_class_2_call_c55b`, `_c560`, `do_toggle_class_2_flag` | `do_free_display_object`, `do_unload`, `do_reload` | Done (r138) |
| `do_actor_call_XXXX`, `do_buffer_call_XXXX`, `do_timed_...XXXX` | named after their handlers | Done (r138), with the BG1/BG2 scroll, shake and map-shift ops |
| `do_call_sub_script_9c7d`, `_9cb3` | `do_call_window_open_script`, `do_call_window_close_script` | Done (r138) |
| `display_object_NN` (101 script labels) | `effect_NN_<what it shows>` | Needs the spell or technique that requests the id. Until then keep the number, which is the script id |
| `do_script_XXXXXX` (287 labels) | `effect_NN_part_M` | Number them below the script that spawns them |

## 7. Regions and tables

All 102 regions of the original. "=" means that the name stays.

| rs1-baserom | File offset | Block now | New |
|---|---|---|---|
| `bank00_code` | 0x000000 | `engine_entry_jumps` | split, see the module table |
| `snes_header` | 0x007FC0 |  | = |
| `vectors` | 0x007FE0 |  | = |
| `bank01_code` | 0x008000 | `field_main_loop` | split, see the module table |
| `bank02_code` | 0x01000C | `display_object_far_jumps` | split, see the module table |
| `bank03_code` | 0x018000 | `opening_sequence` | split, see the module table |
| `bank04_code` | 0x020000 | `audio_service` | sound_driver_upload |
| `bank05_audio` | 0x028000 |  | bgm_XX and smp_XX files |
| `bank06_audio` | 0x030000 |  | bgm_XX and smp_XX files |
| `bank07_audio` | 0x038000 |  | bgm_XX and smp_XX files |
| `bank08_audio` | 0x040000 |  | bgm_XX and smp_XX files |
| `bank09_code` | 0x04C000 | `sprite_frame_table` | split, see the module table |
| `bank0a_field_tile_atlas` | 0x050000 |  | gfx_field_tiles_0a |
| `bank0b_field_tile_atlas` | 0x058000 |  | gfx_field_tiles_0b |
| `bank0c_graphics_8000` | 0x060000 |  | gfx_0c_8000, open |
| `bank0c_tiles_c000` | 0x064000 |  | gfx_0c_c000, open |
| `bank0d_tile_blocks` | 0x068000 |  | gfx_sprite_sheet_XX |
| `bank0e_tile_blocks_low` | 0x070000 |  | gfx_sprite_sheet_XX |
| `bank0e_tile_b400` | 0x073400 |  | gfx_sprite_common |
| `bank0e_tile_blocks_high` | 0x073600 |  | gfx_sprite_sheet_XX |
| `bank0f_graphics` | 0x078000 |  | gfx_battle_XXX |
| `bank10_graphics` | 0x080000 |  | gfx_battle_XXX |
| `bank11_graphics` | 0x088000 |  | gfx_battle_XXX |
| `bank13_graphics` | 0x098000 |  | gfx_battle_XXX |
| `bank14_graphics` | 0x0A0000 |  | gfx_field_objects_14 |
| `bank15_palette_8000` | 0x0A8000 |  | pal_battle_sprites |
| `bank15_palette_b160` | 0x0AB160 |  | pal_battle_status_icons |
| `bank15_palette_b180` | 0x0AB180 |  | pal_15_b180, open |
| `bank15_palette_b840` | 0x0AB840 |  | pal_tile_animation |
| `bank15_palette_ba40` | 0x0ABA40 |  | pal_15_ba40, open |
| `bank15_palette_c840` | 0x0AC840 |  | pal_ending_sprites |
| `bank15_palette_c940` | 0x0AC940 |  | pal_15_c940, open |
| `bank15_tiles_ca40` | 0x0ACA40 |  | gfx_15_ca40, open |
| `bank15_palette_cbe0` | 0x0ACBE0 |  | pal_title |
| `bank15_palette_cce0` | 0x0ACCE0 |  | pal_15_ccc0, open (was bank15_palette_ccc0 at 0x0ACCC0 until 2026-12-25) |
| `bank15_tiles_cdc0` | 0x0ACDC0 |  | gfx_15_cdc0, open |
| `bank15_tiles_cfc0` | 0x0ACFC0 |  | gfx_15_cfc0, open |
| `bank15_tiles_d7c0` | 0x0AD7C0 |  | gfx_15_d7c0, open |
| `bank15_tiles_efc0` | 0x0AEFC0 |  | gfx_battle_font (F0C0 is uploaded by UploadBattleFont) |
| `bank15_tiles_f7c0` | 0x0AF7C0 |  | gfx_15_f7c0, open |
| `bank16_tilemap_streams` | 0x0B0000 |  | map_XXXX, by map entry |
| `bank17_tilemap_streams` | 0x0B8000 |  | map_XXXX, by map entry |
| `bank18_pointer_table` | 0x0C0000 | `map_record_index` | map_stream_pointers |
| `bank18_records` | 0x0C0228 | `crystal_city_01_map` | map_records |
| `bank18_lookup_table` | 0x0C7E00 | `map_lookup_table` | map_number_lookup |
| `town_blocks` | 0x0C8040 | `world_map_tables` | world_map_place_names |
| `command_pool_1a` | 0x0D0000 | `command_pool_a` | text_XXX (stream index) |
| `command_pool_1b` | 0x0D8000 | `command_pool_b` | text_XXX (stream index) |
| `command_pool_1c` | 0x0E0000 | `command_pool_c` | text_XXX (stream index) |
| `command_pool_gap_1c_a614` | 0x0E2614 | `command_pool_c` | text_pool_gap |
| `command_pool_boundary` | 0x0E261E | `command_pool_c` | text_stream_pointers |
| `command_pool_graphics_1c` | 0x0E2E22 |  | gfx_text_1c, open |
| `item_technique_names` | 0x0E4A20 | `item_technique_name_table` | item_technique_names |
| `command_pool_gap_1c_e5dd0` | 0x0E5DD0 | `item_technique_name_table` | item_names_padding |
| `technique_names_80` | 0x0E5E20 | `technique_name_table` | technique_names |
| `template_names` | 0x0E6140 | `template_name_table` | character_template_names |
| `bank1c_name_table_1` | 0x0E61F8 | `unread_name_table_1` | name_table_1c_e1f8, open |
| `monster_names` | 0x0E6340 | `monster_name_table` | = |
| `bank1c_name_table_2` | 0x0E6AC0 | `unread_name_table_2` | name_table_1c_eac0, open |
| `area_names` | 0x0E6D40 | `area_name_table` | = |
| `area_names_tail_data` | 0x0E70A0 | `area_name_table` | area_names_unused_slots |
| `bank1c_tail_7540` | 0x0E7540 | `unread_name_tables_tail` | data_1c_f540, open |
| `bank1c_tail_padding` | 0x0E7F80 | `unread_name_tables_tail` | bank_1c_padding |
| `event_script_table` | 0x0E8000 | `event_scripts` | = |
| `event_script_secondary_table` | 0x0E801C | `event_scripts` | = |
| `event_script_pool` | 0x0E8050 | `event_scripts` | event_scripts |
| `event_record_table` | 0x0ED900 | `item_and_spell_tables` | technique_records, open: check the reader $00:D00D |
| `event_aux_table` | 0x0EDF00 | `item_and_spell_tables` | weapon_or_item_records, open |
| `spell_entry_table` | 0x0EE180 | `item_and_spell_tables` | spell_records |
| `event_block_table` | 0x0EE540 | `item_and_spell_tables` | = |
| `event_word_table` | 0x0EF140 | `item_and_spell_tables` | = |
| `event_tail_flags_f340` | 0x0EF340 | `unread_tables_after_items` | = |
| `event_tail_ramp_f450` | 0x0EF450 | `unread_tables_after_items` | = |
| `event_tail_rows_f470` | 0x0EF470 | `unread_tables_after_items` | = |
| `event_tail_zero_f4b0` | 0x0EF4B0 | `unread_tables_after_items` | event_tail_padding_1 |
| `event_tail_lead_f550` | 0x0EF550 | `unread_tables_after_items` | = |
| `event_tail_flags_f650` | 0x0EF650 | `unread_tables_after_items` | = |
| `event_tail_runs_f680` | 0x0EF680 | `unread_tables_after_items` | = |
| `event_tail_arrays_f740` | 0x0EF740 | `unread_tables_after_items` | = |
| `event_tail_records_fac0` | 0x0EFAC0 | `unread_tables_after_items` | = |
| `event_tail_status_text` | 0x0EFF30 | `unread_tables_after_items` | battle_status_words |
| `event_tail_zero_ffed` | 0x0EFFED | `unread_tables_after_items` | event_tail_padding_2 |
| `formation_roll_thresholds` | 0x0F0000 | `formation_tables` | = |
| `formation_cell_tables` | 0x0F0408 | `monster_data` | data_1e_8408, open |
| `bank1e_20a3_zero` | 0x0F20A3 | `monster_data` | data_1e_padding_1 |
| `character_table` | 0x0F2208 | `character_templates` | character_templates |
| `bank1e_b108_table` | 0x0F3108 | `display_objects` | data_1e_b108, open |
| `display_object_aux_views` | 0x0F3208 | `battle_sprite_records` | = |
| `bank1e_b3e8_data` | 0x0F33E8 | `display_objects` | data_1e_b3e8, open |
| `backdrop_records` | 0x0F3DE8 | `display_object_tile_data` | = |
| `backdrop_tile_sets` | 0x0F3E68 | `display_object_tile_data` | data_1e_be68, open |
| `bank1e_c668_zero` | 0x0F4668 | `display_object_tile_data` | data_1e_padding_2 |
| `display_object_descriptor_table` | 0x0F4678 | `display_object_tile_data` | = |
| `display_object_pointers` | 0x0F50F8 | `display_objects` | = |
| `display_object_scripts` | 0x0F52FA | `display_objects` | = |
| `display_object_pool_overhang` | 0x0F7EF7 | `display_objects` | = |
| `display_object_tail_pad` | 0x0F7F00 | `display_objects` | display_object_tail |
| `bank1f_tiles_8000` | 0x0F8000 |  | gfx_title_opening_tiles |
| `bank1f_tiles_c000` | 0x0FC000 |  | gfx_title_opening_tiles_2 |
| `bank1f_tiles_f900` | 0x0FF900 |  | gfx_1f_f900, open |
| `bank1f_tiles_fc80` | 0x0FFC80 |  | gfx_1f_fc80, open |
| `bank1f_tail` | 0x0FFFC0 | `rom_end_padding` | bank_1f_tail |

The 28 table ids of the original:

| rs1-baserom | File offset | Part now | New |
|---|---|---|---|
| `character-table` | 0x0F2208 | `character_table` | `character_templates` |
| `item-technique-names` | 0x0E4A20 | `item_technique_names` | `item_technique_names` |
| `monster-names` | 0x0E6340 | `monster_names` | `monster_names` |
| `town-blocks` | 0xC8040 | `town_blocks` | `world_map_place_names` |
| `country-town-symbols` | 0xC8060 | `country_symbol_pointers` | `world_map_country_symbols` |
| `technique-names-80` | 0x0E5E20 | `technique_names_80` | `technique_names` |
| `template-names` | 0x0E6140 | `template_names` | `character_template_names` |
| `area-names` | 0x0E6D40 | `area_names` | `area_names` |
| `command-pool-boundary` | 0x0E261E | `command_pool_boundary` | `text_stream_pointers` |
| `display-object-lookup-thresholds` | 0x0F0000 | `formation_roll_thresholds` | `display_object_class_limits` |
| `display-object-lookup-buckets` | 0x0F0008 | `formation_value_thresholds` | `display_object_bucket_offsets` |
| `display-object-lookup-blocks` | 0x0F0028 | `formation_groups` | `formation_groups` |
| `display-object-lookup-words` | 0x0F0308 | `formation_fixed` | `formation_fixed` |
| `display-object-attr` | 0x0F3208 | `display_object_aux_views` | `display_object_attr` |
| `display-object-descriptor` | 0x0F4678 | `display_object_descriptor_table` | `display_object_descriptor` |
| `display-object-byte-map` | 0x0F32E8 |  | `display_object_byte_map` |
| `display-object-pointer-table` | 0x0F50F8 | `display_object_pointers` | `display_object_pointer_table` |
| `display-object-extra-pointer` | 0x0F52F8 |  | `display_object_pointer_100` |
| `display-object-script-pool` | 0x0F52FA | `display_object_scripts` | `display_object_scripts` |
| `display-object-tile-records` | 0x0F3DE8 | `backdrop_records` | `display_object_tile_records` |
| `event-script-table` | 0x0E8000 | `event_script_table` | `event_script_table` |
| `event-script-secondary-table` | 0x0E801C | `event_script_secondary_table` | `event_script_secondary_table` |
| `event-script-pool` | 0x0E8050 | `event_script_pool` | `event_scripts` |
| `event-record-table` | 0x0ED900 | `event_record_table` | open, see the region |
| `event-aux-table` | 0x0EDF00 | `event_aux_table` | open, see the region |
| `spell-entry-table` | 0x0EE180 | `spell_entry_table` | `spell_records` |
| `event-block-table` | 0x0EE540 | `event_block_table` | `event_block_table` |
| `event-word-table` | 0x0EF140 | `event_word_table` | `event_word_table` |

## 8. Files and generated labels

These names are made by rule, so the rule is the mapping.

| Now | Count | New | Where the name comes from |
|---|---|---|---|
| `map_stream_16_XXXX`, `map_stream_17_XXXX` | 356 | `map_<entry id>_<layer>`, or `map_shared_NN` | The map records that point to it |
| `tile_block_XX` | 80 | `gfx_sprite_sheet_XX`, then the character | The sprite sheet table at $19:F800 and $19:FE00 |
| `battle_sprite_aXX`, `bXX`, `cXX` | about 145 | `gfx_battle_<monster>` | The monster name table and the sprite records |
| `field_sprite_sheet_XX` | 18 | `gfx_field_sprites_XX` | Pointer from $09:E204 |
| `audio_seq_XX` | 30 | `bgm_XX_<scene>` | The scene that starts it. Keep the number, it is the sound id |
| `audio_samples_XX` | 20 | `smp_XX` | Used by the sequence with the same number, to be checked |
| `poolstring_XXXXXX` | 2,595 | `text_XXX` for the 1,021 real streams | The stream index in hex: `[SW0:40]` then points to `text_040`. The other 1,574 labels are not real starts, see the plan |
| `map_record_XXXX` | 230 | `map_<scene>` | The scene that already owns the record |
| `event_script_XXXXXX` | 695 | `event_NN_<label>` | The script number of the entry, then what the routine does |
| `code_XXXXXX`, `loc_XXXXXX` |  | Name entry points only | Local branch targets stay numbered |

### RAM names that were removed

`regions/jp/mnemonics.json` named the addresses $0000 to $01FF as fields of party records 0 to 3 (`party_record0_strength` and so on). 528 of 533 uses were indexed, mostly into display object records at $7E:81D2, so the names were wrong there. They were removed; the party record becomes a struct in phase 7.

## 9. RAM

The guide asks for camelCase. The four party records repeat the same fields every $80 bytes, and most code reads them with an index. So one field name per offset is enough: `partyStrength` at record 0, with `+$80` for the next member.

| Address | rs1-baserom | New | Evidence there |
|---|---|---|---|
| $7E:0000 | `party_record0_name_lo` | partyName | observed |
| $7E:0004 | `party_record0_name_hi` | partyName (+4) | observed |
| $7E:0008 | `party_record0_header_08_09` | partyUnused08 | observed |
| $7E:000A | `party_record0_character_id` | partyCharacterId | observed |
| $7E:000B | `party_record0_sex_hand` | partySexHand | confirmed |
| $7E:000C | `party_record0_status_flags` | partyStatus | reported |
| $7E:000E | `party_roster_hp` | partyHp | observed |
| $7E:0014 | `party_record0_state_gate` | partyStateGate | observed |
| $7E:0016 | `party_record0_strength` | partyStrength | observed |
| $7E:0017 | `party_record0_vitality` | partyVitality | observed |
| $7E:0018 | `party_record0_dexterity` | partyDexterity | observed |
| $7E:0019 | `party_record0_agility` | partyAgility | observed |
| $7E:001A | `party_record0_intelligence` | partyIntelligence | observed |
| $7E:001B | `party_record0_willpower` | partyWillpower | observed |
| $7E:001C | `party_record0_compassion` | partyCompassion | observed |
| $7E:001D | `party_record0_charisma` | partyCharisma | observed |
| $7E:001E | `party_record0_stats_mirror_lo` | partyLiveStats | confirmed |
| $7E:0022 | `party_record0_stats_mirror_hi` | partyLiveStats (+4) | confirmed |
| $7E:003A | `party_record0_spell_masks_fire_wind` | partySpellMasks | observed |
| $7E:003E | `party_record0_spell_masks_light_spirit` | partySpellMasks (+4) | observed |
| $7E:0042 | `party_record0_spell_masks_sorcery_mirage` | partySpellMasks (+8) | observed |
| $7E:0053 | `party_weapon_slot_1` | partyWeapons | confirmed |
| $7E:0080 | `party_record1_name_lo` | same as record 0, + $80: partyName | observed |
| $7E:0084 | `party_record1_name_hi` | same as record 0, + $80: partyName (+4) | observed |
| $7E:0088 | `party_record1_header_08_09` | same as record 0, + $80: partyUnused08 | observed |
| $7E:008A | `party_record1_character_id` | same as record 0, + $80: partyCharacterId | observed |
| $7E:008B | `party_record1_sex_hand` | same as record 0, + $80: partySexHand | confirmed |
| $7E:008C | `party_record1_status_flags` | same as record 0, + $80: partyStatus | reported |
| $7E:0096 | `party_record1_strength` | same as record 0, + $80: partyStrength | observed |
| $7E:0097 | `party_record1_vitality` | same as record 0, + $80: partyVitality | observed |
| $7E:0098 | `party_record1_dexterity` | same as record 0, + $80: partyDexterity | observed |
| $7E:0099 | `party_record1_agility` | same as record 0, + $80: partyAgility | observed |
| $7E:009A | `party_record1_intelligence` | same as record 0, + $80: partyIntelligence | observed |
| $7E:009B | `party_record1_willpower` | same as record 0, + $80: partyWillpower | observed |
| $7E:009C | `party_record1_compassion` | same as record 0, + $80: partyCompassion | observed |
| $7E:009D | `party_record1_charisma` | same as record 0, + $80: partyCharisma | observed |
| $7E:009E | `party_record1_stats_mirror_lo` | same as record 0, + $80: partyLiveStats | confirmed |
| $7E:00A2 | `party_record1_stats_mirror_hi` | same as record 0, + $80: partyLiveStats (+4) | confirmed |
| $7E:00B1 | `party_level_water` | partyMagicLevelsMax (+1, record 1) | observed |
| $7E:0026 | `party_record0_levels_fire_wind` | partyMagicLevels | confirmed |
| $7E:002A | `party_record0_levels_light_spirit` | partyMagicLevels (+4) | confirmed |
| $7E:002E | `party_record0_levels_sorcery_mirage` | partyMagicLevels (+8) | confirmed |
| $7E:0030 | `party_record0_levels_max_fire_wind` | partyMagicLevelsMax | confirmed |
| $7E:0034 | `party_record0_levels_max_light_spirit` | partyMagicLevelsMax (+4) | confirmed |
| $7E:0038 | `party_record0_levels_max_sorcery_mirage` | partyMagicLevelsMax (+8) | confirmed |
| $7E:00BA | `party_record1_spell_masks_fire_wind` | same as record 0, + $80: partySpellMasks | observed |
| $7E:00BE | `party_record1_spell_masks_light_spirit` | same as record 0, + $80: partySpellMasks (+4) | observed |
| $7E:00C2 | `party_record1_spell_masks_sorcery_mirage` | same as record 0, + $80: partySpellMasks (+8) | observed |
| $7E:0100 | `party_record2_name_lo` | same as record 0, + $100: partyName | observed |
| $7E:0104 | `party_record2_name_hi` | same as record 0, + $100: partyName (+4) | observed |
| $7E:0108 | `party_record2_header_08_09` | same as record 0, + $100: partyUnused08 | observed |
| $7E:010A | `party_record2_character_id` | same as record 0, + $100: partyCharacterId | observed |
| $7E:010B | `party_record2_sex_hand` | same as record 0, + $100: partySexHand | confirmed |
| $7E:010C | `party_record2_status_flags` | same as record 0, + $100: partyStatus | reported |
| $7E:0116 | `party_record2_strength` | same as record 0, + $100: partyStrength | observed |
| $7E:0117 | `party_record2_vitality` | same as record 0, + $100: partyVitality | observed |
| $7E:0118 | `party_record2_dexterity` | same as record 0, + $100: partyDexterity | observed |
| $7E:0119 | `party_record2_agility` | same as record 0, + $100: partyAgility | observed |
| $7E:011A | `party_record2_intelligence` | same as record 0, + $100: partyIntelligence | observed |
| $7E:011B | `party_record2_willpower` | same as record 0, + $100: partyWillpower | observed |
| $7E:011C | `party_record2_compassion` | same as record 0, + $100: partyCompassion | observed |
| $7E:011D | `party_record2_charisma` | same as record 0, + $100: partyCharisma | observed |
| $7E:011E | `party_record2_stats_mirror_lo` | same as record 0, + $100: partyLiveStats | confirmed |
| $7E:0122 | `party_record2_stats_mirror_hi` | same as record 0, + $100: partyLiveStats (+4) | confirmed |
| $7E:0180 | `party_record3_name_lo` | same as record 0, + $180: partyName | observed |
| $7E:0184 | `party_record3_name_hi` | same as record 0, + $180: partyName (+4) | observed |
| $7E:0188 | `party_record3_header_08_09` | same as record 0, + $180: partyUnused08 | observed |
| $7E:018A | `party_record3_character_id` | same as record 0, + $180: partyCharacterId | observed |
| $7E:018B | `party_record3_sex_hand` | same as record 0, + $180: partySexHand | confirmed |
| $7E:018C | `party_record3_status_flags` | same as record 0, + $180: partyStatus | reported |
| $7E:0196 | `party_record3_strength` | same as record 0, + $180: partyStrength | observed |
| $7E:0197 | `party_record3_vitality` | same as record 0, + $180: partyVitality | observed |
| $7E:0198 | `party_record3_dexterity` | same as record 0, + $180: partyDexterity | observed |
| $7E:0199 | `party_record3_agility` | same as record 0, + $180: partyAgility | observed |
| $7E:019A | `party_record3_intelligence` | same as record 0, + $180: partyIntelligence | observed |
| $7E:019B | `party_record3_willpower` | same as record 0, + $180: partyWillpower | observed |
| $7E:019C | `party_record3_compassion` | same as record 0, + $180: partyCompassion | observed |
| $7E:019D | `party_record3_charisma` | same as record 0, + $180: partyCharisma | observed |
| $7E:019E | `party_record3_stats_mirror_lo` | same as record 0, + $180: partyLiveStats | observed |
| $7E:01A2 | `party_record3_stats_mirror_hi` | same as record 0, + $180: partyLiveStats (+4) | observed |
| $7E:1006 | `gold` | gold | observed |
| $7E:1008 | `jewels` | jewels | observed |
| $7E:1009 | `global_map_id` | mapEntryId | observed |
| $7E:100A | `global_unknown_100a` | mapEntryIdHigh | observed |
| $7E:100B | `global_coord_x` | partyX | observed |
| $7E:100C | `global_coord_y` | partyY | observed |
| $7E:100D | `global_unknown_100d` | vehiclePlaces | observed |
| $7E:101D | `party_inventory_slot_1` | bagItems | observed |
| $7E:1097 | `party_inventory_slot_62` | bagItemsLast | observed |
| $7E:109D | `region_unlock_word` | storyFlags | observed |
| $7E:109F | `area_condition_109f` | storyFlags + $2 | confirmed |
| $7E:10A0 | `area_condition_10a0` | storyFlags + $3 | confirmed |
| $7E:10A1 | `area_condition_10a1` | storyFlags + $4 | confirmed |
| $7E:10A2 | `area_condition_10a2` | storyFlags + $5 | confirmed |
| $7E:10A3 | `area_condition_10a3` | storyFlags + $6 | confirmed |
| $7E:10A4 | `area_condition_10a4` | storyFlags + $7 | confirmed |
| $7E:10A5 | `area_condition_10a5` | storyFlags + $8 | confirmed |
| $7E:10A6 | `area_condition_10a6` | storyFlags + $9 | confirmed |
| $7E:10A7 | `area_condition_10a7` | storyFlags + $a | confirmed |
| $7E:10A8 | `area_condition_10a8` | storyFlags + $b | confirmed |
| $7E:10FA | `saved_scenario_mirror` | savedScenario | observed |
| $7E:1125 | `event_rank` | eventRank | observed |
| $7E:1133 | `symbol_coords_01_02` | npcX+C | confirmed |
| $7E:115F | `symbol_coords_23_24` | npcX+38 | confirmed |
| $7E:11A0 | `field_facing_speed` | partyFacingSpeed | confirmed |
| $7E:1681 | `map_number` | worldMapNumber | confirmed |
| $7E:1687 | `party_placement_member_1` | formationPending + (1 - 1) | observed |
| $7E:1688 | `party_placement_member_2` | formationPending + (2 - 1) | observed |
| $7E:1689 | `party_placement_member_3` | formationPending + (3 - 1) | observed |
| $7E:168A | `party_placement_member_4` | formationPending + (4 - 1) | observed |
| $7E:168B | `party_placement_member_5` | formationPending + (5 - 1) | observed |
| $7E:168C | `party_placement_member_6` | formationPending + (6 - 1) | observed |
| $7E:16B2 | `script_call_stub` | eventCallStub | confirmed |
| $7E:1712 | `battle_mode` | `sound_pointer_b`, applied (`r6-ram-sound-pointers.json`): the audio code reads it as a pointer byte with D = $1700, not a mode; rs1 proposed soundSceneMode | confirmed (as a mode, from live values) |
| $7E:1EE9 | `countdown_timer` | unknown1EE9 | confirmed |
| $7F:600E | `party_battle_hp` | partyBattleHp | confirmed |
| $7F:600C | `party_battle_status_flags` | partyBattleStatusFlags | observed |
| $7F:8000 | `display_object_request_array` | displayObjectRequestArray | observed |
| $7F:8180 | `display_object_array_ptr` | displayObjectArrayPtr | observed |
| $7F:9E00 | `display_object_pool` | `displayObjectPool`, applied by hand in mnemonics.json (2026-12-25): the block of bank $09 had the same name, and both tools rename by word | observed |

`region_unlock_word` and the `area_condition_*` bytes are one array of 4-bit story flags. The text commands `[OP28]` to `[OP2B]`, `[OP3A]` and `[OP3B]` address it by nibble number.

Applied in phase 6 (2026-12-23): the rs1 names above, in camelCase (`r6-ram-camel.json`); a `+ n` row is the name with a hex offset, as core reads it (`storyFlags+2`). `display_object_pool` became `displayObjectPool` by a hand edit of mnemonics.json on 2026-12-25 (the block of bank $09 keeps `display_object_pool`). The direct page variables are named in `r6-ram-dp-main.json`, `r6-ram-dp-field.json` and `r6-ram-dp-audio.json` and listed in `docs/ram/ram-map.md` under Direct page.

Variables that the code uses all the time and that have no name yet:

| Address | New | Meaning |
|---|---|---|
| $1000 | `partyFormation` | 6 cells, one per member (text command $40 2A) |
| $10FC | `vehicle` | 0 on foot; set by field command $9n |
| $1122 | `messageSpeed` | Edited by $40 71, read by WAIT_TIMED |
| $1127 | `npcTileXY` | 2 bytes per NPC: tile X, tile Y |
| $1165 | `npcPathState` | Low nibble: path cursor; bit 6: inactive |
| $119D | `partyCount` | Members in the party |
| $119E | `gameClock` | Ticked at $00:856E |
| $11A2 | `messageSound` | Added to $84 by $40 5D |
| $11AD | `fadeRequest` | Bits 0-3: fade out, fade in, tint up, tint down |
| $1202 | `joyPressed` (applied; `joyPressed+1` is $1203) | Taken and cleared by $82F8 |
| $1203 | `joyPressed+1` (applied) | Taken and cleared by $8305 |
| $1204 | `vblankDmaRequest` (applied) | DMA channels started in the next vblank |
| $1207 | `randomMin` (applied) | Input of RandomInRange |
| $1208 | `randomMax` (applied) | Input of RandomInRange |
| $1210 | `randomSeed` (applied) | Generator state |
| $128C | `textWindow` (applied) | 0 top, 1 bottom |
| $129A | `textLeftColumn` (applied) | Left margin of the text cursor |
| $129B | `textCallDepth` (applied) | Depth of the stream stack |
| $129C | `textStreamPointer` (applied) | 5 bytes per level: pointer (3) and `textStreamEnd` (2), read with X |
| $12CE | `textDigits` | Number and name buffer |
| $12E4 | `spriteBufferOffset` (applied; the guess `windowHdmaRows` was wrong) | Write offset of FaceSpritesWrite into the sprite set |
| $12F2 | `currentMember` (applied) | Party slot most $40 commands use |
| $12F7 | `loadResult` (applied) | Result of $40 12 |
| $143E | `npcFacing` | Bits 0-1: facing; bits 2-3: motion mode |
| $145D | `npcSprite` | Sprite sheet id and flags |
| $14BA | `npcGlideY` | 2 bytes per NPC: up, down |
| $14F8 | `npcGlideX` | 2 bytes per NPC: left, right |
| $15F0 | `fieldCommandArgument` | Second byte of commands $04-$0F |
| $15F1 | `fieldCommandKind` | First byte of commands $04-$0F |
| $1600 | `windowState` | $20 bytes per window, two windows |
| $1607 | `windowCursorX` | Column |
| $1608 | `windowCursorY` | Row |
| $1614 | `windowChoice` | Picked entry |
| $1615 | `windowCancelled` | Not 0 after cancel |
| $1616 | `windowLastChoice` | Last entry |
| $161A | `windowListPointer` | List behind an item menu |
| $164E | `eventValue` | Current value of an expression |
| $1651 | `eventOperand` | Decoded operand |
| $1658 | `eventStackPointer` | Return stack of event scripts |
| $166C | `textWithoutWindow` | Not 0: no message window |
| $1672 | `menuFirstChoice` | Start position of the cursor |
| $167F | `kanjiPending` | Next byte is a kanji index |
| $1684 | `textFlags` | Bit 0: WRAM text pool; bit 1: name entry; bit 2: spell target |
| $16BC | `glyphDelay` | Frames per character |
| $1700 | `soundCommand` | 4 bytes read by $04:8139 |
| $1A00 | `oamBuildBuffer` | 512 bytes |
| $1C00 | `oamShadowHigh` | 32 bytes |
| $7E:A300 | `partyPath` | Written by MOVE $20 |
| $7E:A400 | `npcPaths` | 16 bytes per NPC: count, steps |
| $7F:6000 | `battleUnits` | $100 bytes per unit |

## 10. Routines

**Correction (phase 4):** the routines the original called "tile row" (`TileRowShiftBuffer`, `TileRowSaveBackup`, `TileRowRestoreBackup` and the A/B variants) work on 32-byte palettes in the palette shadow at $7F:81F4, and `AllocDisplaySlot`, `MarkSlotUsed` and `QueueSlotUpload` allocate, free and upload those palettes. `MarkSlotUsed` frees a palette, the opposite of its name. They are now `Palette*`.

1144 rows: all named routines of the original, the text command handlers, and the unnamed routines that now have evidence. 462 read, 169 derived, 151 probable, 330 kept, 32 open.

Two rules make most of the bank $02 and $09 names. A stub that only calls another routine takes the name of its target plus `_Entry` (bank $09) or `_Far` (other banks). The prefix `FUN_00` in the original is wrong: the code is not in bank $00.

### Bank $00

| Address | rs1-baserom | Label now | New | Sure |
|---|---|---|---|---|
| $8000 | `Bank00_EntryJumps` | `EntryJumps` | `EntryJumps` | read |
| $8100 | `Bank00_BootInit_8100` | `SoftReset` | `SoftReset` | read |
| $811B | `Bank00_Reset` | `emulation_reset_00811B` | `Reset` | read |
| $813E | `Bank00_Init_813E` | `InitHardware` | `InitHardware` | read |
| $8191 | `GameOver_ClearBlock` | same | `ClearWorkRam` | read |
| $81CB | `Bank00_Routine_81CB` |  | `ClearOamShadow` | read |
| $8220 | `Bank00_Routine_8220` |  | `InitFieldPpu` | read |
| $82AC | `Bank00_Routine_82AC` |  | `RepeatButtons` | read |
| $82CF | `Bank00_Routine_82CF` |  | `ReadJoypads` | read |
| $82EB | `Bank00_BootInit_82EB` | `SoftRestart` | `SoftRestart` | read |
| $82F8 | `Bank00_Routine_82F8` |  | `TakePressedLow` | read |
| $8305 | `Bank00_Routine_8305` |  | `TakePressedHigh` | read |
| $8312 | `Bank00_Routine_8312` |  | `Multiply` | read |
| $831C | `Bank00_Init_831C` | `InitPpuRegisters` | `InitPpuRegisters` | read |
| $84AC | `Nmi_VramDma_Service` | same | `VblankDmaService` | read |
| $856E | `Clock_Tick` | same | `TickGameClock` | probable |
| $862E | `Bank00_Routine_862E` |  | `QueueOamDma` | read |
| $8654 | `SaveSlot_Write` | same | `WriteSaveSlot` | read |
| $8702 | `Bank00_Routine_8702` |  | `PackMagicLevels` | read |
| $874D | `Bank00_Routine_874D` |  | `UnpackMagicLevels` | read |
| $8866 | `Bank00_Routine_8866` |  | `SaveSlotChecksum` | read |
| $887B | `Bank00_Routine_887B` |  | `RandomInRange` | read |
| $88B8 | `Bank00_Routine_88B8` |  | `WaitForButton` | read |
| $88E7 | `Bank00_Shared_88E7` | `RunFrameExit` | `RunFrameExit` | read |
| $88F3 | `Bank00_Routine_88F3` |  | `RunFrame` | read |
| $8964 | `Bank00_Routine_8964` |  | `RunEventScriptFar` | read |
| $897B | `Bank00_Thunk_897B` | `ClearOamShadow_Far` | `ClearOamShadow_Far` | read |
| $897F | `Bank00_Thunk_897F` | `ClearWorkRam_Far` | `ClearWorkRam_Far` | read |
| $8983 | `Bank00_Thunk_8983` | `sub_008413_Far` | `sub_008413_Far` | open |
| $8987 | `Bank00_Thunk_8987` | `sub_008797_Far_8987` | `sub_008797_Far_008987` | open |
| $898B | `Bank00_Thunk_898B` | `SaveSlotChecksum_Far` | `SaveSlotChecksum_Far` | read |
| $898F | `Bank00_IrqVector` | `native_irq_00898F` | `IrqHandler` | read |
| $8B00 | `Bank00_Routine_8B00` | `code_000B00` | `StartWindowHdma` | read |
| $8B74 | `Bank00_Routine_8B74` |  | `ScrollWindowDown` | read |
| $8BD7 | `Bank00_Routine_8BD7` |  | `ScrollWindowUp` | read |
| $8C97 | `Bank00_Routine_8C97` |  | `ClearScrollHdma` | read |
| $8CB4 | `Bank00_Routine_8CB4` |  | `DecodeWorldMap` | read |
| $9345 | `Bank00_Thunk_9345` | `FarJumpStub_9345` | `FarJumpStub_9345` | read |
| $9356 | `Bank00_Thunk_9356` | `sub_00935E_Far` | `sub_00935E_Far` | open |
| $935A | `Bank00_Thunk_935A` | `sub_00938A_Far` | `sub_00938A_Far` | open |
| $9415 | `Bank00_Shared_9415` | `NoOpFar` | `NoOpFar` | read |
| $944A | `Bank00_Thunk_944A` | `CloseAllWindows_Far` | `CloseAllWindows_Far` | read |
| $944E | `Bank00_Thunk_944E` | `UploadFont_Far` | `UploadFont_Far` | read |
| $9452 | `Bank00_Thunk_9452` | `Number16ToDigits_Far` | `Number16ToDigits_Far` | read |
| $94D6 | `Bank00_Routine_94D6` | `code_0014D6` | `ClearPortraitSprites` | read |
| $94F5 | `Bank00_Routine_94F5` |  | `DrawPartyPortraits` | read |
| $953D | `Bank00_Routine_953D` |  | `DrawCharacterSprite` | read |
| $9800 | `Bank00_SecondJumps` | `FarJumps` | `FarJumps` | read |
| $9848 | `Bank00_Sub_9848` | same | `CloseAllWindows` | read |
| $986D | `Bank00_Routine_986D` |  | `CloseWindow` | read |
| $98AF | `Bank00_Routine_98AF` |  | `WindowIndexToOffset` | read |
| $98BC | `Bank00_Routine_98BC` |  | `OpenMessageWindow` | read |
| $9A5E | `Bank00_Routine_9A5E` |  | `ClearWindowHdma` | read |
| $9AAA | `Bank00_Routine_9AAA` |  | `OpenMenuWindow` | read |
| $9D20 | `Bank00_Routine_9D20` |  | `ExpandWindowFrame` | read |
| $9DAB | `Bank00_Routine_9DAB` |  | `OpenWindowAt` | read |
| $9F2A | `Bank00_Routine_9F2A` | `code_001F2A` | `RunTextScript` | read |
| $9FC1 | `Bank00_Routine_9FC1` |  | `ResetTextCursor` | read |
| $9FF7 | `Bank00_Routine_9FF7` |  | `PushTextStream` | read |
| $A01A | `Bank00_Routine_A01A` |  | `LoadTextStream` | read |
| $A0A5 | `Bank00_Routine_A0A5` |  | `TextScriptLoop` | read |
| $A151 | (handler op_1A) |  | `TextCmd_End` | derived |
| $A16B | `Bank00_Routine_A16B` |  | `NextTextByte` | read |
| $A176 | `Bank00_Routine_A176` |  | `TextCmd_FieldCommand` | derived |
| $A190 | `Bank00_Routine_A190` |  | `TextCmd_Goto` | derived |
| $A223 | `Bank00_Routine_A223` | `TextSys_Nop` | `TextSys_Nop` | derived |
| $A227 | `Bank00_Routine_A227` |  | `TextCmd_Sys` | derived |
| $A32C | `Bank00_Routine_A32C` | `TextSys_Scene1` | `TextSys_Scene1` | read |
| $A330 | `Bank00_Routine_A330` |  | `TextSys_SceneEnding` | derived |
| $A334 | `Bank00_Routine_A334` |  | `UploadTextTilemap` | read |
| $A3C6 | `Bank00_Routine_A3C6` |  | `ReadTextByte` | read |
| $A3D3 | `Bank00_Routine_A3D3` |  | `AdvanceTextPointer` | read |
| $A443 | `Bank00_Routine_A443` |  | `PutChar` | read |
| $A498 | `Bank00_Routine_A498` |  | `EnsureWindowOpen` | read |
| $A4B9 | `Bank00_Routine_A4B9` |  | `DrawGlyph` | read |
| $A59A | `Bank00_Routine_A59A` |  | `TextCursorToTilemap` | read |
| $A606 | `Bank00_Routine_A606` |  | `TextCmd_SkipIfFlagBits` | derived |
| $A632 | `Bank00_Routine_A632` |  | `TextCmd_MaskFlag` | derived |
| $A65F | `Bank00_Routine_A65F` |  | `TextCmd_SkipIfFlagIn` | derived |
| $A68C | `Bank00_Routine_A68C` |  | `TextCmd_ToggleUnreadByte` | derived |
| $A69B | `Bank00_Routine_A69B` |  | `TextCmd_SetFlag` | derived |
| $A6AA | `Bank00_Routine_A6AA` |  | `TextCmd_IncFlag` | derived |
| $A6C4 | `Bank00_Routine_A6C4` |  | `TextCmd_DecFlag` | derived |
| $A6DC | `Bank00_Routine_A6DC` |  | `TextCmd_PartyName` | derived |
| $A6FD | `Bank00_Routine_A6FD` |  | `TextSys_TopWindowShiftClear` | derived |
| $A704 | `Bank00_Routine_A704` |  | `TextSys_TopWindowShiftSet` | derived |
| $A70D | `Bank00_Routine_A70D` |  | `TextSys_PushRam` | derived |
| $A725 | `Bank00_Routine_A725` |  | `TextSys_PopRam` | derived |
| $A749 | `Bank00_Routine_A749` |  | `FindBagSlot` | read |
| $A767 | `Bank00_Routine_A767` |  | `TextSys_Unequip` | derived |
| $A7C5 | `Bank00_Routine_A7C5` |  | `TextSys_SkipIfEquipped` | derived |
| $A7F2 | `Bank00_Routine_A7F2` |  | `TextSys_Equip` | derived |
| $A86D | `Bank00_Routine_A86D` |  | `TextSys_RemoveItem` | derived |
| $A87F | `Bank00_Routine_A87F` |  | `TextSys_StoreWeapon` | derived |
| $A8AE | `Bank00_Routine_A8AE` |  | `TextSys_StoreItem` | derived |
| $A8DA | `Bank00_Routine_A8DA` |  | `FindFreeBagSlot` | read |
| $A9B2 | `Bank00_Routine_A9B2` |  | `TextSys_PushMember` | derived |
| $A9BB | `Bank00_Routine_A9BB` |  | `TextSys_PopMember` | derived |
| $A9C4 | `Bank00_Routine_A9C4` |  | `TextCmd_SelectMember` | derived |
| $A9CD | `Bank00_Routine_A9CD` |  | `TextSys_MemberNum2` | derived |
| $A9FE | `Bank00_Routine_A9FE` |  | `TextSys_EditPtrByte` | derived |
| $AA17 | `Bank00_Routine_AA17` |  | `TextSys_EditSpeed` | derived |
| $AA5B | `Bank00_Routine_AA5B` |  | `TextSys_EditByte` | derived |
| $AAF5 | `Bank00_Routine_AAF5` |  | `TextSys_MusicStop` | derived |
| $AB0C | `Bank00_Routine_AB0C` |  | `TextSys_AreaName` | derived |
| $AB31 | `Bank00_Routine_AB31` |  | `TextSys_MemberName` | derived |
| $AB52 | `Bank00_Routine_AB52` |  | `TextSys_ClassLow` | derived |
| $AB6D | `Bank00_Routine_AB6D` |  | `TextSys_ClassHigh` | derived |
| $AB8F | `Bank00_Routine_AB8F` |  | `TextSys_TermName` | derived |
| $ABB4 | `Bank00_Routine_ABB4` |  | `TextSys_Sex` | derived |
| $ABE7 | `Bank00_Routine_ABE7` |  | `TextSys_Hand` | derived |
| $AC1A | `Bank00_Routine_AC1A` |  | `TextSys_Homeland` | derived |
| $AC4D | `Bank00_Routine_AC4D` |  | `TextSys_SetClassLow` | derived |
| $AC7A | `Bank00_Routine_AC7A` |  | `TextSys_SetClassHigh` | derived |
| $ACA8 | `Bank00_Routine_ACA8` |  | `TextSys_SetHand` | derived |
| $ACE1 | `Bank00_Routine_ACE1` |  | `TextSys_SetHomeland` | derived |
| $AD0B | `Bank00_Routine_AD0B` |  | `TextSys_SetSex` | derived |
| $AD3A | `Bank00_Routine_AD3A` |  | `TextSys_MemberHp` | derived |
| $AD66 | `Bank00_Routine_AD66` |  | `TextSys_EquipName` | derived |
| $ADAB | `Bank00_Routine_ADAB` |  | `TextSys_MonsterName` | derived |
| $ADC8 | `Bank00_Routine_ADC8` |  | `TextCmd_ItemName` | derived |
| $ADD7 | `Bank00_Routine_ADD7` |  | `TextCmd_WindowScrollToggle` | derived |
| $ADE1 | `Bank00_Routine_ADE1` |  | `TextCmd_Redraw` | derived |
| $AE03 | `Bank00_Routine_AE03` |  | `TextCmd_ClearSprites` | derived |
| $AE0F | `Bank00_Routine_AE0F` |  | `TextCmd_ClearText` | derived |
| $AE26 | `Bank00_Routine_AE26` |  | `TextSys_SpellPick` | derived |
| $AEBE | `Bank00_Routine_AEBE` |  | `TextSys_TargetSetup` | derived |
| $AF3C | `Bank00_Routine_AF3C` |  | `TextSys_TargetStore` | derived |
| $AF5A | `Bank00_Routine_AF5A` |  | `TextCmd_Event` | derived |
| $AF68 | `Bank00_Routine_AF68` |  | `TextCmd_Poke` | derived |
| $AF7B | `Bank00_Routine_AF7B` |  | `TextCmd_Setvar` | derived |
| $AF8D | `Bank00_Routine_AF8D` |  | `TextCmd_Col` | derived |
| $AF9A | `Bank00_Routine_AF9A` |  | `TextCmd_Up` | derived |
| $AFAC | `Bank00_Routine_AFAC` |  | `TextCmd_Down` | derived |
| $AFBE | `Bank00_Routine_AFBE` |  | `TextCmd_Left` | derived |
| $AFC9 | `Bank00_Routine_AFC9` |  | `TextCmd_Right` | derived |
| $AFD4 | `Bank00_Routine_AFD4` |  | `TextCmd_CursorOrigin` | derived |
| $B007 | `Bank00_Routine_B007` |  | `TextCmd_Clearbox` | derived |
| $B059 | `Bank00_Routine_B059` |  | `TextCmd_Drawbox` | derived |
| $B19E | `Bank00_Routine_B19E` |  | `UploadFrameTilemap` | read |
| $B203 | `Bank00_Routine_B203` |  | `TextCmd_Dialogframe` | derived |
| $B2A5 | `Bank00_Routine_B2A5` |  | `TextCmd_SkipIfPartyLe` | derived |
| $B2BA | `Bank00_Routine_B2BA` |  | `TextCmd_Move` | derived |
| $B2FB | `Bank00_Routine_B2FB` |  | `TextCmd_JumpPart` | derived |
| $B385 | `Bank00_Routine_B385` |  | `TextCmd_Call` | derived |
| $B3A1 | `Bank00_Routine_B3A1` |  | `TextSys_SkipIf16be` | derived |
| $B3AB | `Bank00_Routine_B3AB` |  | `TextSys_SkipBit60d` | derived |
| $B3CD | `Bank00_Routine_B3CD` |  | `TextSys_SkipIfChosen` | derived |
| $B3E6 | `Bank00_Routine_B3E6` |  | `TextSys_SkipBit50b` | derived |
| $B3FC | `Bank00_Routine_B3FC` |  | `TextSys_SkipBit40b` | derived |
| $B412 | `Bank00_Routine_B412` |  | `TextSys_OnLoad` | derived |
| $B427 | `Bank00_Routine_B427` |  | `TextCmd_OnChoice` | derived |
| $B44F | `Bank00_Routine_B44F` |  | `TextSys_FindItem` | derived |
| $B4BC | `Bank00_Routine_B4BC` |  | `TextSys_VarName` | derived |
| $B4DC | `Bank00_Routine_B4DC` |  | `TextSys_PrintName8` | derived |
| $B4F1 | `Bank00_Routine_B4F1` |  | `TextSys_BuildStamp` | derived |
| $B525 | `Bank00_Routine_B525` |  | `TextSys_PrintText` | derived |
| $B542 | `Bank00_Routine_B542` |  | `TextSys_TogglePool` | derived |
| $B54E | `Bank00_Routine_B54E` |  | `TextSys_NameEdit` | derived |
| $B594 | `Bank00_Routine_B594` |  | `TextSys_NameCursor` | derived |
| $B59B | `Bank00_Routine_B59B` |  | `TextSys_NameKey` | derived |
| $B6AD | `Bank00_Routine_B6AD` |  | `TextCmd_Num2` | derived |
| $B6B9 | `Bank00_Routine_B6B9` |  | `TextSys_Num2Zero` | derived |
| $B6C5 | `Bank00_Routine_B6C5` |  | `TextCmd_Num3` | derived |
| $B726 | `Bank00_Routine_B726` |  | `TextCmd_Num16` | derived |
| $B77E | `Bank00_Routine_B77E` |  | `TextSys_Num16Blank` | derived |
| $B7D8 | `Bank00_Routine_B7D8` |  | `DecimalDigit` | read |
| $B7F0 | `Bank00_Routine_B7F0` |  | `Number16ToDigits` | read |
| $B817 | `Bank00_Routine_B817` |  | `TextSys_CallOnLoad` | derived |
| $B861 | `Bank00_Routine_B861` |  | `TextSys_EndAll` | derived |
| $B86A | `Bank00_Routine_B86A` |  | `TextCmd_CallChoice` | derived |
| $B8B7 | `Bank00_Routine_B8B7` |  | `TextCmd_CallFlag` | derived |
| $B91E | `Bank00_Routine_B91E` |  | `TextCmd_Choice` | derived |
| $B925 | `Bank00_Routine_B925` |  | `ChoiceToOffset` | read |
| $B938 | `Bank00_Routine_B938` | `TextCmd_MenuScroll` | `TextCmd_MenuValue` | derived |
| $B990 | `Bank00_Routine_B990` |  | `TextCmd_MenuNoCancel` | derived |
| $B9A9 | `Bank00_Routine_B9A9` |  | `TextCmd_Menu` | derived |
| $B9BB | `Bank00_Routine_B9BB` |  | `TextSys_MenuAtTop` | derived |
| $B9D1 | `Bank00_Routine_B9D1` |  | `TextCmd_MenuKeep` | derived |
| $B9DB | `Bank00_Routine_B9DB` |  | `TextCmd_PushChoice` | derived |
| $B9E6 | `Bank00_Routine_B9E6` |  | `TextCmd_PopChoice` | derived |
| $B9F4 | `Bank00_Routine_B9F4` |  | `TextCmd_ToggleUnreadBit` | derived |
| $B9FE | `Bank00_Routine_B9FE` |  | `TextSys_StoreMenu` | derived |
| $BA15 | `Bank00_Routine_BA15` |  | `TextSys_LoadMenu` | derived |
| $BA36 | `Bank00_Routine_BA36` |  | `TextCmd_SetChoice` | derived |
| $BA43 | `Bank00_Routine_BA43` |  | `TextSys_StepParty` | derived |
| $BA4E | `Bank00_Routine_BA4E` |  | `TextSys_LoadChoice` | derived |
| $BA5D | `Bank00_Routine_BA5D` |  | `TextSys_SaveChoice` | derived |
| $BA69 | `Bank00_Routine_BA69` |  | `TextSys_MessageSound` | derived |
| $BA7A | `Bank00_Routine_BA7A` |  | `RunMenu` | read |
| $BADA | `Bank00_Routine_BADA` |  | `MenuInputLoop` | read |
| $BD5E | `Bank00_Routine_BD5E` |  | `ScrollMenu` | read |
| $BDBD | `Bank00_Routine_BDBD` |  | `HighlightChoice` | read |
| $BE9B | `Bank00_Routine_BE9B` |  | `TextCmd_Op16` | probable |
| $BEA3 | `Bank00_Routine_BEA3` |  | `TextCmd_Top` | derived |
| $BEBD | `Bank00_Routine_BEBD` |  | `TextCmd_Bottom` | derived |
| $BFA7 | `Bank00_Routine_BFA7` |  | `TextSys_ScreenMode` | derived |
| $BFB1 | `Bank00_Routine_BFB1` |  | `TextSys_SkipIfSpells` | derived |
| $BFD8 | `Bank00_Routine_BFD8` |  | `TextSys_FormationPick` | derived |
| $C038 | `Bank00_Routine_C038` |  | `DrawFormation` | read |
| $C0B0 | `Bank00_Routine_C0B0` |  | `TextSys_FormationStore` | derived |
| $C0C7 | `Bank00_Routine_C0C7` |  | `TextSys_FormationClear` | derived |
| $C0D2 | `Bank00_Routine_C0D2` |  | `TextSys_FormationPlace` | derived |
| $C227 | `Bank00_Routine_C227` |  | `TextSys_FormationDraw` | derived |
| $C235 | `Bank00_Routine_C235` |  | `InitFormationScreen` | read |
| $C245 | `Bank00_Routine_C245` |  | `TextSys_WindowColour` | derived |
| $C283 | `Bank00_Routine_C283` |  | `TextSys_WindowColourDef` | derived |
| $C292 | `Bank00_Routine_C292` |  | `TextSys_MenuScreenOff` | derived |
| $C299 | `Bank00_Routine_C299` |  | `TextSys_ClearLevels` | derived |
| $C2BD | `Bank00_Routine_C2BD` |  | `TextSys_LeaveSlot` | derived |
| $C2CB | `Bank00_Routine_C2CB` |  | `TextSys_Leave` | derived |
| $C378 | `Bank00_Routine_C378` |  | `TextSys_Join` | derived |
| $C3F2 | `Bank00_Routine_C3F2` | `TextSys_ResetRoster` | `TextSys_ResetRoster` | derived |
| $C412 | `Bank00_Routine_C412` |  | `BuildCharacterRecord` | read |
| $C500 | `Bank00_Routine_C500` |  | `TextSys_SaveFaces` | derived |
| $C549 | `Bank00_Routine_C549` |  | `TextSys_DrawCharacter` | derived |
| $C566 | `Bank00_Routine_C566` |  | `TextSys_DrawPose` | derived |
| $C578 | `Bank00_Routine_C578` |  | `TextCmd_DrawChar` | derived |
| $C58B | `Bank00_Routine_C58B` |  | `TextCmd_NpcSprite` | derived |
| $C5A0 | `Bank00_Routine_C5A0` |  | `TextCmd_PutRaw` | derived |
| $C5AF | `Bank00_Routine_C5AF` |  | `TextCmd_Set12e8` | derived |
| $C5BE | `Bank00_Routine_C5BE` |  | `TextSys_WaitField` | derived |
| $C5E0 | `Bank00_Routine_C5E0` |  | `TextCmd_WaitTimed` | derived |
| $C634 | `Bank00_Routine_C634` |  | `TextCmd_Wait` | derived |
| $C666 | `Bank00_Routine_C666` |  | `TextCmd_Portrait` | derived |
| $C680 | `Bank00_Routine_C680` |  | `TextSys_TextSpeed` | derived |
| $C68B | `Bank00_Routine_C68B` |  | `TextSys_TextFast` | derived |
| $C692 | `Bank00_Routine_C692` |  | `TextSys_PauseShort` | derived |
| $C695 | `Bank00_Routine_C695` |  | `TextCmd_Pause` | derived |
| $C6B0 | `Bank00_Routine_C6B0` |  | `TextSys_ScreenBlack` | derived |
| $C6B9 | `Bank00_Routine_C6B9` |  | `TextSys_RedrawFaces` | derived |
| $C6CD | `Bank00_Routine_C6CD` |  | `TextSys_HideSprites` | derived |
| $C6DB | `Bank00_Routine_C6DB` |  | `TextCmd_Close` | derived |
| $C708 | `Bank00_Routine_C708` | `code_004708` | `ClearTextScreen` | read |
| $C744 | `Bank00_Routine_C744` |  | `ClearTextWindow` | read |
| $C7A4 | `Bank00_Routine_C7A4` |  | `GetStoryFlag` | read |
| $C7BD | `Bank00_Routine_C7BD` |  | `SetStoryFlag` | read |
| $C7E9 | `Bank00_Routine_C7E9` |  | `PrintName10` | read |
| $C7F2 | `Bank00_Routine_C7F2` |  | `PrintName8` | read |
| $C7F9 | (not in the original index) |  | `PrintNameN` | read |
| $C82F | `Bank00_Routine_C82F` |  | `TextSys_WorldMap` | derived |
| $C83D | `Bank00_Routine_C83D` |  | `TextSys_WorldMapEnd` | derived |
| $C86D | `Bank00_Routine_C86D` |  | `TextSys_SpellNames` | derived |
| $C89D | `Bank00_Routine_C89D` |  | `TextSys_Save` | derived |
| $C8AB | `Bank00_Routine_C8AB` |  | `TextSys_Load` | derived |
| $C8BB | `Bank00_Routine_C8BB` |  | `TextSys_Window` | derived |
| $C8DC | `Bank00_Routine_C8DC` |  | `TextSys_TextAreaEnd` | derived |
| $C8E3 | `Bank00_Routine_C8E3` |  | `TextSys_TextArea` | derived |
| $C915 | `Bank00_Routine_C915` |  | `TextSys_WindowSkipRedraw` | derived |
| $C91D | `Bank00_Routine_C91D` |  | `TextSys_MenuScreenOn` | derived |
| $C941 | `Bank00_Routine_C941` |  | `TextSys_MenuScreenOn2` | derived |
| $C95C | `Bank00_Routine_C95C` |  | `SetupMenuScreen` | read |
| $CA8C | `Bank00_Routine_CA8C` |  | `UploadFont` | read |
| $CAC5 | `Bank00_Routine_CAC5` |  | `UploadFontFar` | read |
| $CB48 | `Bank00_Routine_CB48` |  | `TextSys_MarkChoice` | derived |
| $CB5F | `Bank00_Routine_CB5F` |  | `TextSys_WeaponList` | derived |
| $CB7B | `Bank00_Routine_CB7B` |  | `TextSys_ItemList` | derived |
| $CBB5 | `Bank00_Routine_CBB5` |  | `BuildItemList` | read |
| $CC20 | `Bank00_Routine_CC20` |  | `AddMenuChoice` | read |
| $CC46 | `Bank00_Routine_CC46` |  | `PrintNumber2` | read |
| $CC79 | `Bank00_Routine_CC79` |  | `PrintNumber2Zero` | read |
| $CC97 | `Bank00_Routine_CC97` |  | `ItemNamePointer` | read |
| $CCD2 | `Bank00_Routine_CCD2` |  | `BattleUnitPointer` | read |
| $CCDE | `Bank00_Routine_CCDE` |  | `PartyRecordPointer` | read |
| $CE57 | `Bank00_Routine_CE57` |  | `TextSys_TechList` | derived |
| $CEF7 | `Bank00_Routine_CEF7` |  | `WeaponTechniqueMenu` | read |
| $D15B | `Bank00_Routine_D15B` |  | `TextSys_PickTarget` | derived |
| $D1A8 | `Bank00_Routine_D1A8` | `TextSys_BattleMenu` | `TextSys_BattleMenu` | derived |
| $D474 | `Bank00_Routine_D474` |  | `BattleSpellMenu` | read |
| $D56F | `Bank00_Routine_D56F` |  | `TextSys_SpellPageReset` | derived |
| $D579 | `Bank00_Routine_D579` |  | `TextSys_SpellList` | derived |
| $DA75 | `Bank00_Routine_DA75` |  | `PickBattleTarget` | read |
| $DCC0 | `Bank00_Routine_DCC0` |  | `ClearNewCharacterFields` | read |
| $DCF1 | `Bank00_Routine_DCF1` |  | `WaitForButtonInField` | read |
| $DD34 | `Bank00_Routine_DD34` | `code_005D34` | `PlayErrorSound` | read |
| $DD3B | `Bank00_Routine_DD3B` |  | `PlayCursorSound` | read |
| $DD42 | `Bank00_Routine_DD42` |  | `PlayConfirmSound` | read |
| $DD5B | `Bank00_Routine_DD5B` |  | `WaitFrame` | read |
| $DD7C | `Bank00_Routine_DD7C` | `code_005D7C` | `RunEventScript` | read |
| $DDA2 | `EventInterpreter_Step` | same | `EventStep` | read |
| $DDC1 | `EventExecute_Dispatch` | same | `EventExprStep` | read |
| $DDE9 | `EventOp_0B_MirrorLowToHigh` | same | `EventOp_MirrorUp` | read |
| $DE12 | `EventOp_0C_MirrorHighToLow` | same | `EventOp_MirrorDown` | read |
| $DE3B | `EventInterpreter_IncrementOpcode` | same | `EventOp_IncDec` | read |
| $DEBA | `EventOp_0A_CopyBlock` | same | `EventOp_Copy` | read |
| $DF02 | `EventInterpreter_CopyOpcode` | same | `EventOp_Set` | read |
| $DF4A | `EventOp_01_SetExecuteFlag` | same | `EventOp_SetC` | read |
| $DF52 | `EventOp_09_JumpScriptTable` | same | `EventOp_JumpTable` | read |
| $DF6E | `EventOp_05_CallScriptLocal` | same | `EventOp_Jsr` | read |
| $DFAB | `EventOp_06_ReturnScript` | same | `EventOp_Return` | read |
| $DFBB | (not in the original index) |  | `EventReturnPop` | probable |
| $DFC6 | `EventOp_02_JumpScript` | same | `EventOp_Goto` | read |
| $DFD4 | `EventOp_03_CallScript` | `EventOp_03_CallCode` | `EventOp_CallCode` | read |
| $E007 | `Bank00_Thunk_E007` | `EventStep_Far` | `EventStep_Far` | read |
| $E00A | `EventOp_04_SetOperandBank` | same | `EventOp_SetBank` | read |
| $E058 | `EventExpr_Store` | same | `EventExpr_Store` | read |
| $E0BB | `EventInterpreter_CopyHandler` | same | `EventInterpreter_CopyHandler` | kept |
| $E13E | `Bank00_Routine_E13E` |  | `AdvanceEventPointer1_Far_00E13E` | read |
| $E174 | `Bank00_Routine_E174` |  | `AdvanceEventPointer1_Far_00E174` | read |
| $E177 | `Bank00_Routine_E177` |  | `AdvanceEventPointer1_Far_00E177` | read |
| $E17D | `EventExpr_Load` | same | `EventExpr_Load` | read |
| $E18F | `EventExpr_Mul` | same | `EventExpr_Mul` | read |
| $E223 | `EventExpr_Div` | same | `EventExpr_Div` | read |
| $E274 | `EventExpr_Add` | same | `EventExpr_Add` | read |
| $E291 | `EventExpr_Sub` | same | `EventExpr_Sub` | read |
| $E29A | `EventExpr_SubClampZero` | same | `EventExpr_SubClampZero` | read |
| $E2AE | `EventExpr_And` | same | `EventExpr_And` | read |
| $E2CA | `EventExpr_Or` | same | `EventExpr_Or` | read |
| $E2E6 | `EventExpr_Nand` | same | `EventExpr_Nand` | read |
| $E307 | `EventExpr_Xor` | same | `EventExpr_Xor` | read |
| $E323 | `EventExpr_Not` | same | `EventExpr_Not` | read |
| $E33E | `EventExpr_Shr` | same | `EventExpr_Shr` | read |
| $E357 | `EventExpr_Shl` | same | `EventExpr_Shl` | read |
| $E36D | `EventExecute_Default` | same | `EventExpr_Variable` | read |
| $E42A | `EventOperand_Decode` | same | `ReadEventOperand` | read |
| $E4A9 | `Bank00_Routine_E4A9` |  | `ReadEventByte` | read |
| $E4B8 | `Bank00_Routine_E4B8` |  | `EventRandom` | read |
| $E4CE | `Bank00_Routine_E4CE` |  | `AdvanceEventPointer1` | read |
| $E4D5 | `Bank00_Routine_E4D5` |  | `AdvanceEventPointer2` | read |
| $E4DE | `Bank00_Routine_E4DE` |  | `Compare24` | read |
| $E4FC | `Bank00_Routine_E4FC` |  | `Multiply16` | read |
| $E572 | `Bank00_Routine_E572` |  | `Divide16` | read |
| $E59D | `Bank00_Routine_E59D` |  | `Subtract24` | read |
| $E5D5 | `MapScreen_Load` | same | `WorldMapScreen` | read |
| $E5EE | `Bank00_Routine_E5EE` |  | `WorldMapBrowse` | read |
| $E612 | `Bank00_Routine_E612` |  | `WorldMapPickDestination` | read |
| $E655 | `Bank00_Routine_E655` |  | `InitWorldMapPpu` | read |
| $E732 | `Bank00_Routine_E732` |  | `BuildWorldMap` | read |
| $E7F7 | `Bank00_Routine_E7F7` |  | `ConfirmDestination` | read |
| $E836 | `Bank00_Routine_E836` |  | `WorldMapInput` | read |
| $E924 | `Bank00_Routine_E924` |  | `OpenWorldMapCurtain` | read |
| $E94B | `Bank00_Routine_E94B` |  | `CloseWorldMapCurtain` | read |
| $EC0A | `WriteCountryString` | same | `DrawCountryName` | read |
| $ECC5 | `ProcessMapText` | same | `QueuePlaceLabels` | read |
| $ED33 | `Bank00_Routine_ED33` |  | `FlushPlaceLabels` | read |
| $ED5A | `WriteTownString` | same | `DrawPlaceLabel` | read |
| $EDEE | `Bank00_Routine_EDEE` |  | `ClearLabelSprites` | read |
| $EE13 | `Bank00_Routine_EE13` |  | `ClearBg3Tilemap` | read |

### Bank $01

| Address | rs1-baserom | Label now | New | Sure |
|---|---|---|---|---|
| $8000 | `Bank01_Entry_8000` | `FieldFarJumps` | `FieldFarJumps` | read |
| $8002 | `Bank01_Thunk_8002` | `FieldMainLoop_Far` | `FieldMainLoop_Far` | read |
| $8005 | `Bank01_Thunk_8005` | `RunFieldCommand_Far` | `RunFieldCommand_Far` | read |
| $8008 | `Bank01_Thunk_8008` | `RunFieldFrame_Far` | `RunFieldFrame_Far` | read |
| $8016 | `Bank01_Routine_8016` | `code_008016` | `StartField` | read |
| $802F | `Bank01_Routine_802F` |  | `ResetFieldState` | read |
| $80AF | `Bank01_Routine_80AF` | `code_0080AF` | `FieldMainLoop` | read |
| $814D | `Bank01_Routine_814D` |  | `ReturnToFieldIdle` | read |
| $815D | `Bank01_Routine_815D` |  | `TickWalkAnimation` | read |
| $8181 | `Bank01_Routine_8181` | `code_008181` | `RunFieldFrame` | read |
| $8267 | `Bank01_Routine_8267` |  | `SyncEventObject` | read |
| $8298 | `Bank01_Routine_8298` | `code_008298` | `ExamineTile` | read |
| $838A | `Bank01_Routine_838A` |  | `StepEventObject` | read |
| $866F | `Bank01_Routine_866F` |  | `ReadWalkInput` | read |
| $86C4 | `Bank01_Routine_86C4` | `code_0086C4` | `ReadActionButtons` | read |
| $8722 | `Bank01_Routine_8722` |  | `ReadMenuButtons` | read |
| $8CE3 | `Bank01_Routine_8CE3` |  | `LoadTargetCellCollision` | read |
| $943C | `Bank01_Routine_943C` |  | `FindObjectAtCell` | probable |
| $9661 | `Bank01_Routine_9661` |  | `CheckNpcDestination` | read |
| $9978 | `Bank01_Routine_9978` | `code_009978` | `RunTilemapStream` | read |
| $A0C7 | `Bank01_Routine_A0C7` |  | `GetMapCell` | read |
| $A20E | `Bank01_Routine_A20E` | `code_00A20E` | `SetMapCell` | read |
| $A899 | `Bank01_Routine_A899` | `code_00A899` | `LoadFieldPalettes` | read |
| $A8FC | `Bank01_Routine_A8FC` | `code_00A8FC` | `UpdateFieldScroll` | read |
| $A9B8 | `Bank01_Routine_A9B8` |  | `DrawMapRowBg1` | read |
| $A9C4 | `Bank01_Routine_A9C4` |  | `DrawMapRowBg2` | read |
| $A9D1 | `Bank01_Routine_A9D1` |  | `DrawMapColumnBg1` | read |
| $A9DE | `Bank01_Routine_A9DE` |  | `DrawMapColumnBg2` | read |
| $AA01 | `Bank01_Routine_AA01` |  | `DrawBg1RowTileLow` | read |
| $AA8E | `Bank01_Routine_AA8E` |  | `DrawBg1RowTileHigh` | read |
| $AB1C | `Bank01_Routine_AB1C` |  | `DrawBg2RowTileLow` | read |
| $ABA2 | `Bank01_Routine_ABA2` |  | `DrawBg2RowTileHigh` | read |
| $AC2B | `Bank01_Routine_AC2B` |  | `DrawBg1ColumnTileLow` | read |
| $ACB5 | `Bank01_Routine_ACB5` |  | `DrawBg1ColumnTileHigh` | read |
| $AD40 | `Bank01_Routine_AD40` |  | `DrawBg2ColumnTileLow` | read |
| $ADC3 | `Bank01_Routine_ADC3` |  | `DrawBg2ColumnTileHigh` | read |
| $AE35 | `FUN_00ae35` | `UploadBg2Row` | `UploadBg2Row` | read |
| $AEA1 | `Bank01_Routine_AEA1` |  | `UploadBg1Column` | read |
| $AF0D | `Bank01_Routine_AF0D` |  | `UploadBg1RowDirect` | read |
| $AF36 | `Bank01_Routine_AF36` |  | `UploadBg2RowDirect` | read |
| $AF5F | `Bank01_Routine_AF5F` |  | `BuildMapTiles` | read |
| $B053 | `Bank01_Routine_B053` |  | `TileIndexToAddress` | read |
| $B077 | `Bank01_Routine_B077` | `code_00B077` | `TileIndexToRowOffset` | read |
| $B088 | `Bank01_Routine_B088` |  | `UploadMapTiles` | read |
| $B32B | `Bank01_Routine_B32B` |  | `CellToBg2Address` | read |
| $B343 | `Bank01_Routine_B343` |  | `CellToBg1Address` | read |
| $B35B | `Bank01_Routine_B35B` |  | `RowToBg2Address` | read |
| $B369 | `Bank01_Routine_B369` |  | `RowToBg1Address` | read |
| $B377 | `Bank01_Routine_B377` |  | `ColumnToBg2Address` | read |
| $B381 | `Bank01_Routine_B381` |  | `ColumnToBg1Address` | read |
| $B38B | `Bank01_Routine_B38B` |  | `QueueCellDma0` | read |
| $B3BF | `Bank01_Routine_B3BF` |  | `QueueCellDma1` | read |
| $B3F3 | `Bank01_Routine_B3F3` |  | `QueueCellDma2` | read |
| $B427 | `Bank01_Routine_B427` |  | `QueueCellDma3` | read |
| $B45B | `Bank01_Routine_B45B` |  | `DrawWholeMap` | read |
| $B536 | `Bank01_Routine_B536` |  | `UpdateFade` | read |
| $B605 | `Bank01_Routine_B605` | `code_00B605` | `WriteBgScroll` | read |
| $B665 | `Bank01_Routine_B665` | `code_00B665` | `StepFadeOut` | read |
| $B679 | `Bank01_Routine_B679` |  | `StepFadeIn` | read |
| $B68F | `Bank01_Routine_B68F` |  | `StepTintUp` | read |
| $B6A0 | `Bank01_Routine_B6A0` |  | `StepTintDown` | read |
| $B6DD | `Bank01_Routine_B6DD` |  | `StartFadeOut` | read |
| $B6EE | `Bank01_Routine_B6EE` |  | `StartFadeIn` | read |
| $B716 | `Bank01_Routine_B716` |  | `FadeOutNow` | read |
| $B78D | `Bank01_Routine_B78D` | `Field_TintSubNow` | `SetSubtractTint` | probable |
| $B9A2 | `Bank01_Routine_B9A2` | `code_00B9A2` | `RestoreColourMath` | read |
| $BAD6 | `Bank01_Routine_BAD6` | `FieldCmd_Map` | `LoadMap` | read |
| $BAF1 | `Bank01_Routine_BAF1` |  | `LoadMapRecord` | read |
| $BDC5 | `Bank01_Routine_BDC5` |  | `SetFieldBgMode` | read |
| $BDD9 | `Bank01_Routine_BDD9` |  | `SetMapColourMath` | read |
| $BEAC | `Bank01_Routine_BEAC` | `code_00BEAC` | `RunFieldCommand` | read |
| $C056 | `Bank01_Routine_C056` | `FieldSub_Vehicle` | `ChangeVehicle` | probable |
| $C07D | `Bank01_Routine_C07D` |  | `StepPartyForward` | read |
| $C0C4 | `Bank01_Routine_C0C4` | `FieldCmd_Kind0to3` | `RunObjectTextScript` | probable |
| $C1AD | `Bank01_Routine_C1AD` |  | `ChangeFieldScene` | probable |
| $C384 | `Bank01_Routine_C384` | `NpcPath_RunAll` | `UpdateNpcs` | read |
| $C38D | (not in the original index) |  | `UpdateNextNpc` | read |
| $C3DB | `Bank01_Routine_C3DB` |  | `RunNpcPathCommand` | read |
| $C797 | `Bank01_Routine_C797` | `NpcPath_Random` | `NpcPath_Random` | read |
| $C81D | `Bank01_Routine_C81D` |  | `NpcPath_Chase` | read |
| $C979 | `Bank01_Routine_C979` |  | `NpcPath_Patrol` | read |
| $CA8B | `Bank01_Routine_CA8B` |  | `NpcGlideAllowsUp` | probable |
| $CAA6 | `Bank01_Routine_CAA6` |  | `NpcGlideAllowsDown` | probable |
| $CAC1 | `Bank01_Routine_CAC1` |  | `NpcGlideAllowsLeft` | probable |
| $CADC | `Bank01_Routine_CADC` |  | `NpcGlideAllowsRight` | probable |
| $CAF7 | `Bank01_Routine_CAF7` |  | `StepNpcTowardParty` | read |
| $CECA | `Bank01_Routine_CECA` | `code_00CECA` | `InitNpcObjects` | read |
| $CF0D | `Bank01_Routine_CF0D` |  | `LoadMapObjects` | read |
| $D148 | `Bank01_Shared_D148` | same | `LoadMapObjects_Next` | read |
| $D169 | `Bank01_Routine_D169` |  | `UploadSpriteTiles` | read |
| $D18E | `Bank01_Routine_D18E` |  | `LoadNpcSpriteSheets` | read |
| $D1EB | `Bank01_Routine_D1EB` |  | `LoadPartySpriteSheet` | read |
| $D24C | `Bank01_Routine_D24C` |  | `LoadCommonSpriteSheet` | read |
| $D299 | `Bank01_Routine_D299` |  | `ClearFieldOam` | read |
| $D2DC | `Bank01_Routine_D2DC` | `code_00D2DC` | `DrawPartySprite` | read |
| $D34D | `Bank01_Routine_D34D` | `code_00D34D` | `CompareScrollPhase` | probable |
| $D39D | `Bank01_Routine_D39D` | `code_00D39D` | `HidePartySprite` | read |
| $D7AA | `Bank01_Routine_D7AA` |  | `AnimatePartySprite` | probable |
| $D836 | `Bank01_Routine_D836` | `code_00D836` | `DrawNpcSprites` | read |
| $D850 | `Bank01_Routine_D850` |  | `DrawNpcSprite` | read |
| $DB2E | `Bank01_Routine_DB2E` |  | `IsAnimationFrameSet` | read |
| $E3E4 | `Bank01_Routine_E3E4` |  | `HideNpcSprite` | read |
| $EC1E | `Bank01_Routine_EC1E` |  | `InitVehicleObjects` | probable |
| $ED55 | `Bank01_Routine_ED55` |  | `SetTileAnimationStatic` | read |
| $ED74 | `Bank01_Routine_ED74` |  | `SetTileAnimationA` | probable |
| $EE2B | `Bank01_Routine_EE2B` |  | `SetTileAnimationB` | probable |
| $EEF4 | `Bank01_Routine_EEF4` |  | `DarkenColour` | read |
| $EF27 | `Bank01_Routine_EF27` |  | `UpdateTileAnimations` | read |
| $F9DE | `Bank01_Routine_F9DE` | `code_00F9DE` | `QueueAnimatedTilesDma4` | read |
| $FA15 | `Bank01_Routine_FA15` |  | `QueueAnimatedTilesDma5` | read |

### Bank $02

| Address | rs1-baserom | Label now | New | Sure |
|---|---|---|---|---|
| $800C | `Bank02_IrqWrapper` | `IrqWrapper` | `IrqWrapper` | read |
| $8010 | `Bank02_Thunk_8010` | `DisplayEngineInitPools_Far` | `DisplayEngineInitPools_Far` | read |
| $8014 | `Bank02_Thunk_8014` | `CreateDisplayObjectWait_Far` | `CreateDisplayObjectWait_Far` | read |
| $8020 | `Bank02_Thunk_8020` | `sub_02C27D_Far` | `sub_02C27D_Far` | open |
| $8030 | `Bank02_Thunk_8030` | `sub_0288C4_Far` | `sub_0288C4_Far` | open |
| $8034 | `Bank02_Thunk_8034` | `sub_02891B_Far` | `sub_02891B_Far` | open |
| $8040 | `Bank02_Thunk_8040` | `ActorSlotSelect_Far` | `ActorSlotSelect_Far` | read |
| $8044 | `Bank02_Thunk_8044` | `sub_02C2B3_Far` | `sub_02C2B3_Far` | open |
| $8048 | `Bank02_Thunk_8048` | `ActorSlotDeselect_Far` | `ActorSlotDeselect_Far` | read |
| $8182 | `Bank02_Thunk_8182` | `HeapAlloc_Far` | `AdvanceScriptPointer_Far` | probable |
| $8186 | `Bank02_Routine_8186` |  | `AdvanceScriptPointer` | probable |
| $81AE | `Bank02_Thunk_81AE` | `HeapFree_Far` | `HeapFree_Far` | open |
| $895C | `Bank02_DisplayObject_PushByte` | `DisplayRecordPushByte` | `PushByte` | kept |
| $8984 | `Bank02_DisplayObject_PopByte` | `DisplayRecordPopByte` | `PopByte` | kept |
| $89A5 | `Bank02_DisplayObject_PushWord` | `DisplayRecordPushWord` | `PushWord` | kept |
| $89CC | `Bank02_DisplayObject_PopWord` | `DisplayRecordPopWord` | `PopWord` | kept |
| $89F6 | `Bank02_DisplayObject_SetNodeXYFromAux` | `DisplayRecordCenterOnLinked` | `SetNodeXYFromAux` | kept |
| $8A22 | `Bank02_DisplayObject_CopyNodeXYFromDescriptor` | `DisplayRecordPosFromObject` | `CopyNodeXYFromDescriptor` | kept |
| $8A3E | `Bank02_DisplayObject_SetAuxXYFromNode` | `DisplayObjectPosFromRecord` | `SetAuxXYFromNode` | kept |
| $8A71 | `Bank02_DisplayObject_StoreNodeXYToDescriptor` | `DisplayRecordPosToObject` | `StoreNodeXYToDescriptor` | kept |
| $8A8D | `Bank02_DisplayObject_PushCallFrameAndSwitch` | `DisplayRecordCallScript` | `PushCallFrameAndSwitch` | kept |
| $8ACC | `Bank02_DisplayObject_PopCallFrameAndReturn` | `DisplayRecordReturn` | `PopCallFrameAndReturn` | kept |
| $8B09 | `Bank02_DisplayObject_ReadNodeStackByte` | `DisplayRecordPeekByte` | `ReadNodeStackByte` | kept |
| $8B35 | `Bank02_DisplayObject_PushPositionRecord` | `DisplayRecordPushPos` | `PushPositionRecord` | kept |
| $8B64 | `Bank02_DisplayObject_PopPositionRecord` | `DisplayRecordPopPos` | `PopPositionRecord` | kept |
| $8B94 | `Bank02_DisplayObject_Nop1` | `DisplayObjectOp_Nop1` | `DisplayObjectOp_Nop1` | probable |
| $8BA9 | `Bank02_DisplayObject_Nop2` | `DisplayObjectOp_Nop2` | `DisplayObjectOp_Nop2` | probable |
| $8BBF | `Bank02_DisplayObject_ReturnDataPlus3` | `DisplayObjectOp_Nop3` | `DisplayObjectOp_Nop3` | kept |
| $8BD6 | `Bank02_DisplayObject_ReturnDataPlus4` | `DisplayObjectOp_Nop4` | `DisplayObjectOp_Nop4` | kept |
| $8BEE | `Bank02_DisplayObject_ReturnDataPlus5` | `DisplayObjectOp_Nop5` | `DisplayObjectOp_Nop5` | kept |
| $8C07 | `Bank02_DisplayObject_CallSelector` | `DisplayObjectOp_Call` | `DisplayObjectOp_Call` | kept |
| $8C39 | `Bank02_DisplayObject_ReturnFromSelector` | `DisplayObjectOp_Return` | `DisplayObjectOp_Return` | kept |
| $8C63 | `Bank02_DisplayObject_PushNodePosition` | `DisplayObjectOp_PushPos` | `PushNodePosition` | kept |
| $8C7C | `Bank02_DisplayObject_PopNodePosition` | `DisplayObjectOp_PopPos` | `PopNodePosition` | kept |
| $8C95 | `Bank02_DisplayObject_RepeatStart` | `DisplayObjectOp_RepeatStart` | `DisplayObjectOp_RepeatStart` | kept |
| $8CCA | `Bank02_DisplayObject_RepeatEnd` | `DisplayObjectOp_RepeatEnd` | `DisplayObjectOp_RepeatEnd` | kept |
| $8D02 | `Bank02_DisplayObject_PushReturnAndContinue` | `DisplayObjectOp_LoopMark` | `DisplayObjectOp_LoopMark` | kept |
| $8D2F | `Bank02_DisplayObject_LoopToFrame1C` | `DisplayObjectOp_LoopBack` | `DisplayObjectOp_LoopBack` | kept |
| $8D4C | `Bank02_DisplayObject_WaitForChildren` | `DisplayObjectOp_WaitForChildren` | `DisplayObjectOp_WaitForChildren` | kept |
| $8D70 | `Bank02_DisplayObject_WaitOnAB02` | `DisplayObjectOp_WaitTransfers` | `DisplayObjectOp_WaitTransfers` | read |
| $8D9D | `Bank02_DisplayObject_TailJump` | `DisplayObjectOp_Jump` | `DisplayObjectOp_Jump` | kept |
| $8DB0 | `Bank02_DisplayObject_ClassGate` | `DisplayObjectOp_JumpUnlessKind2` | `DisplayObjectOp_JumpUnlessKind2` | kept |
| $8DDC | `Bank02_DisplayObject_CallSubScript` | `DisplayObjectOp_CallFar` | `DisplayObjectOp_CallFar` | kept |
| $8DFC | `Bank02_DisplayObject_PopCallFrame` | `DisplayObjectOp_ReturnFar` | `PopCallFrame` | kept |
| $8E15 | `Bank02_DisplayObject_SpawnChildAliasFE` | `DisplayObjectOp_SpawnChildHere` | `DisplayObjectOp_SpawnChildHere` | kept |
| $8E40 | `Bank02_DisplayObject_EndFreeNode` | `DisplayObjectOp_End` | `DisplayObjectOp_End` | kept |
| $8E52 | `Bank02_DisplayObject_ScaledBusyCounter` | `DisplayObjectOp_WaitRandom` | `DisplayObjectOp_WaitRandom` | kept |
| $8E8C | `Bank02_DisplayObject_BusyArg` | `DisplayObjectOp_BusyArg` | `DisplayObjectOp_BusyArg` | kept |
| $8EC3 | `Bank02_DisplayObject_Busy1` | `DisplayObjectOp_Busy1` | `DisplayObjectOp_Busy1` | kept |
| $8EE2 | `Bank02_DisplayObject_Busy2` | `DisplayObjectOp_Busy2` | `DisplayObjectOp_Busy2` | kept |
| $8F01 | `Bank02_DisplayObject_ClearHideBit` | `DisplayRecordsWakeAtTarget` | `DisplayRecordsWakeAtTarget` | kept |
| $8F4A | `Bank02_DisplayObject_ShowAllNodes` | `DisplayObjectOp_WakeAll` | `DisplayObjectOp_WakeAll` | kept |
| $8F84 | `Bank02_DisplayObject_HideUnlessSoleNode` | `DisplayObjectOp_WaitUnlessAlone` | `DisplayObjectOp_WaitUnlessAlone` | kept |
| $8FD4 | `Bank02_DisplayObject_ScrollCompare` | `DisplayObjectOp_SlotMoveToward` | `DisplayObjectOp_SlotMoveToward` | kept |
| $9008 | `Bank02_DisplayObject_Spawn6Children` | `DisplayObjectOp_SpawnOnParty` | `DisplayObjectOp_SpawnOnParty` | kept |
| $906F | `Bank02_DisplayObject_Spawn6Or1Child` | `DisplayObjectOp_SpawnOnPartyOrUnit0` | `DisplayObjectOp_SpawnOnPartyOrUnit0` | kept |
| $9110 | `Bank02_DisplayObject_Spawn32Children` | `DisplayObjectOp_SpawnOnListedUnits` | `DisplayObjectOp_SpawnOnListedUnits` | kept |
| $9173 | `Bank02_DisplayObject_Spawn16Children` | `DisplayObjectOp_SpawnOnFallenMonsters` | `DisplayObjectOp_SpawnOnFallenMonsters` | kept |
| $91E1 | `Bank02_DisplayObject_SpawnChild` | `DisplayObjectOp_SpawnChild` | `DisplayObjectOp_SpawnChild` | kept |
| $9219 | `Bank02_DisplayObject_FlushSpawnRequests` | `DisplayObjectOp_SpawnAtListedUnits` | `DisplayObjectOp_SpawnAtListedUnits` | kept |
| $9298 | `Bank02_DisplayObject_SpawnCenteredChild` | `DisplayObjectOp_SpawnChildInRect` | `DisplayObjectOp_SpawnChildInRect` | kept |
| $9307 | `Bank02_DisplayObject_SpawnFixedOffsetChild` | `DisplayObjectOp_SpawnChildRandomX` | `DisplayObjectOp_SpawnChildRandomX` | kept |
| $936D | `Bank02_DisplayObject_SpawnRectangleChildren` | `DisplayObjectOp_SpawnChildInArea` | `DisplayObjectOp_SpawnChildInArea` | kept |
| $9412 | `Bank02_DisplayObject_CallBank04_8004` | `DisplayObjectSoundCommand` | `DisplayObjectSoundCommand` | read |
| $9425 | `Bank02_DisplayObject_Bank04Command` | `DisplayObjectOp_PlaySong` | `DisplayObjectOp_PlaySong` | read |
| $946D | `Bank02_DisplayObject_SetFixedColor` | `DisplayObjectOp_SetFixedColor` | `DisplayObjectOp_SetFixedColor` | kept |
| $948D | `Bank02_DisplayObject_AdjustBrightness` | `DisplayObjectOp_AdjustBrightness` | `DisplayObjectOp_AdjustBrightness` | kept |
| $94D0 | `Bank02_DisplayObject_ResetFixedColor` | `DisplayObjectOp_ResetFixedColor` | `DisplayObjectOp_ResetFixedColor` | kept |
| $9502 | `Bank02_DisplayObject_TimedSpawnLoop` | `DisplayObjectOp_TimedSpawnLoop` | `DisplayObjectOp_TimedSpawnLoop` | kept |
| $9551 | `Bank02_DisplayObject_PaletteB` | `DisplayObjectOp_RebuildShownFrame` | `DisplayObjectOp_RebuildShownFrame` | probable |
| $9584 | `Bank02_DisplayObject_PaletteA` | `DisplayObjectOp_RebuildFrame` | `DisplayObjectOp_RebuildFrame` | probable |
| $95DB | `Bank02_DisplayObject_AnimationTick` | `DisplayObjectOp_MoveToward` | `DisplayObjectOp_MoveToward` | kept |
| $961E | `Bank02_DisplayObject_MultiplyCounter` | `DisplayObjectOp_BusyArgKind2` | `DisplayObjectOp_BusyArgKind2` | kept |
| $9661 | `Bank02_DisplayObject_Class2CallC579_11` | `DisplayObjectOp_SetPose11` | `DisplayObjectOp_SetPose11` | read |
| $968F | `Bank02_DisplayObject_Class2CallC579_12` | `DisplayObjectOp_SetPose12` | `DisplayObjectOp_SetPose12` | read |
| $96BD | `Bank02_DisplayObject_Class2CallC579_00` | `DisplayObjectOp_SetPose00` | `DisplayObjectOp_SetPose00` | read |
| $96EB | `Bank02_DisplayObject_TwoPhasePaletteOp` | `DisplayObjectOp_ChangeLook` | `DisplayObjectOp_ChangeLook` | kept |
| $975D | `Bank02_DisplayObject_TwoPhasePaletteOpB` | `DisplayObjectOp_RestoreLook` | `DisplayObjectOp_RestoreLook` | probable |
| $97CA | `Bank02_DisplayObject_SetFrame` | `DisplayObjectOp_FlagsUpdate` | `DisplayObjectOp_FlagsUpdate` | kept |
| $97FE | `Bank02_DisplayObject_MoveUp` | `DisplayObjectOp_MoveUp` | `DisplayObjectOp_MoveUp` | kept |
| $9842 | `Bank02_DisplayObject_MoveDown` | `DisplayObjectOp_MoveRight` | `DisplayObjectOp_MoveRight` | kept |
| $9886 | `Bank02_DisplayObject_MoveRight` | `DisplayObjectOp_MoveDown` | `DisplayObjectOp_MoveDown` | kept |
| $98CA | `Bank02_DisplayObject_MoveLeft` | `DisplayObjectOp_MoveLeft` | `DisplayObjectOp_MoveLeft` | kept |
| $990E | `Bank02_DisplayObject_BlitSprite` | `DisplayObjectOp_FrameMoveByKind2` | `DisplayObjectOp_FrameMoveByKind2` | kept |
| $9961 | `Bank02_DisplayObject_Wait` | `DisplayObjectOp_PaletteFlash` | `DisplayObjectOp_PaletteFlash` | kept |
| $99BD | `Bank02_DisplayObject_DrawSprite` | `DisplayObjectOp_PaletteCopy` | `DisplayObjectOp_PaletteCopy` | kept |
| $99F1 | `Bank02_DisplayObject_QueueAnimation` | `DisplayObjectOp_PaletteCycle` | `DisplayObjectOp_PaletteCycle` | kept |
| $9A6E | `Bank02_DisplayObject_DetachChildren` | `DisplayObjectOp_SyncObjectPos` | `DisplayObjectOp_SyncObjectPos` | kept |
| $9AAD | `Bank02_DisplayObject_LinkSprite` | `DisplayObjectOp_UnitRefresh` | `DisplayObjectOp_UnitRefresh` | kept |
| $9B38 | `Bank02_DisplayObject_ToggleClass2Flag` | `DisplayObjectOp_Reload` | `DisplayObjectOp_Reload` | probable |
| $9B86 | `Bank02_DisplayObject_Class2CallC55B` | `DisplayObjectOp_FreeDisplayObject` | `DisplayObjectOp_FreeDisplayObject` | read |
| $9BB3 | `Bank02_DisplayObject_Class2CallC560` | `DisplayObjectOp_Unload` | `DisplayObjectOp_Unload` | read |
| $9BE0 | `Bank02_DisplayObject_TimedToggleA4` | `DisplayObjectOp_Hop4` | `DisplayObjectOp_Hop4` | kept |
| $9C3F | `Bank02_DisplayObject_DisplayDataCall` | `DisplayObjectOp_ActorsSetup` | `DisplayObjectOp_ActorsSetup` | kept |
| $9CCB | `Bank02_DisplayObject_CallSubScript9C7D` | `DisplayObjectOp_CallWindowOpenScript` | `DisplayObjectOp_CallWindowOpenScript` | probable |
| $9CEF | `Bank02_DisplayObject_OpenSpriteWindow` | `DisplayObjectOp_OpenSpriteWindow` | `DisplayObjectOp_OpenSpriteWindow` | kept |
| $9D1D | `Bank02_DisplayObject_WindowLayoutParams` | `DisplayObjectOp_SpriteWindowPlace` | `DisplayObjectOp_SpriteWindowPlace` | kept |
| $9D5B | `Bank02_DisplayObject_CloseSpriteWindow` | `DisplayObjectOp_CloseSpriteWindow` | `DisplayObjectOp_CloseSpriteWindow` | kept |
| $9D81 | `Bank02_DisplayObject_CallSubScript9CB3` | `DisplayObjectOp_CallWindowCloseScript` | `DisplayObjectOp_CallWindowCloseScript` | probable |
| $9DA4 | `Bank02_DisplayObject_ActorDraw` | `DisplayObjectOp_MonsterToFront` | `DisplayObjectOp_MonsterToFront` | kept |
| $9DD6 | `Bank02_DisplayObject_ActorHide` | `DisplayObjectOp_MonsterPaletteRestoreB` | `DisplayObjectOp_MonsterPaletteRestoreB` | kept |
| $9E0F | `Bank02_DisplayObject_ActorPaletteA` | `DisplayObjectOp_MonsterPaletteSet` | `DisplayObjectOp_MonsterPaletteSet` | probable |
| $9E50 | `Bank02_DisplayObject_ActorPaletteClear` | `DisplayObjectOp_MonsterPaletteRestore` | `DisplayObjectOp_MonsterPaletteRestore` | kept |
| $9E89 | `Bank02_DisplayObject_ActorAnimC` | `DisplayObjectOp_MapLayerPaletteCycle` | `DisplayObjectOp_MapLayerPaletteCycle` | probable |
| $9ECE | `Bank02_DisplayObject_ActorPaletteLoop` | `DisplayObjectOp_MonsterFlash` | `DisplayObjectOp_MonsterFlash` | kept |
| $9F4D | `Bank02_DisplayObject_Class4TimedActorSequence` | `DisplayObjectOp_MonsterSink` | `DisplayObjectOp_MonsterSink` | probable |
| $9FF9 | `Bank02_DisplayObject_CommitBuffer` | `DisplayObjectOp_MapUpload` | `DisplayObjectOp_MapUpload` | kept |
| $A010 | `Bank02_DisplayObject_CommitBufferHelper` | `DisplayObjectOp_MapUploadScrollReset` | `DisplayObjectOp_MapUploadScrollReset` | kept |
| $A02D | `Bank02_DisplayObject_BufferCallE44E` | `DisplayObjectOp_Bg2ScrollAddY` | `DisplayObjectOp_Bg2ScrollAddY` | read |
| $A049 | `Bank02_DisplayObject_BufferCallE4B1` | `DisplayObjectOp_Bg2ScrollSubX` | `DisplayObjectOp_Bg2ScrollSubX` | read |
| $A065 | `Bank02_DisplayObject_BufferCallE46F` | `DisplayObjectOp_Bg2ScrollSubY` | `DisplayObjectOp_Bg2ScrollSubY` | read |
| $A081 | `Bank02_DisplayObject_BufferCallE490` | `DisplayObjectOp_Bg2ScrollAddX` | `DisplayObjectOp_Bg2ScrollAddX` | read |
| $A09D | `Bank02_DisplayObject_BufferCallE4D2` | `DisplayObjectOp_MapBufferShiftUp` | `DisplayObjectOp_MapBufferShiftUp` | read |
| $A0B9 | `Bank02_DisplayObject_BufferCallE506` | `DisplayObjectOp_MapBufferShiftRight` | `DisplayObjectOp_MapBufferShiftRight` | read |
| $A0D5 | `Bank02_DisplayObject_BufferCallE53A` | `DisplayObjectOp_MapBufferShiftDown` | `DisplayObjectOp_MapBufferShiftDown` | read |
| $A0F1 | `Bank02_DisplayObject_BufferCallE56E` | `DisplayObjectOp_MapBufferShiftLeft` | `DisplayObjectOp_MapBufferShiftLeft` | read |
| $A10D | `Bank02_DisplayObject_FinalizeBuffer` | `DisplayObjectOp_MapAllToFront` | `DisplayObjectOp_MapAllToFront` | kept |
| $A131 | `Bank02_DisplayObject_TimedPlusMinus4Adjustment` | `DisplayObjectOp_ShakeBg2Y` | `DisplayObjectOp_ShakeBg2Y` | kept |
| $A17D | `Bank02_DisplayObject_ActorCallD7AF` | `DisplayObjectOp_WindowAllocAndDraw` | `DisplayObjectOp_WindowAllocAndDraw` | read |
| $A1A7 | `Bank02_DisplayObject_TimedActorCallD832` | `DisplayObjectOp_WindowDissolve` | `DisplayObjectOp_WindowDissolve` | read |
| $A221 | `Bank02_DisplayObject_ActorCallD8F2` | `DisplayObjectOp_WindowFreeImage` | `DisplayObjectOp_WindowFreeImage` | read |
| $A24B | `Bank02_DisplayObject_ActorCallDC04` | `DisplayObjectOp_ObjectPaletteFade` | `DisplayObjectOp_ObjectPaletteFade` | read |
| $A2A6 | `Bank02_DisplayObject_ActorAnimA` | `DisplayObjectOp_StripPaletteCycle` | `DisplayObjectOp_StripPaletteCycle` | probable |
| $A2EB | `Bank02_DisplayObject_ActorAnimB` | `DisplayObjectOp_BackdropPaletteCycle` | `DisplayObjectOp_BackdropPaletteCycle` | probable |
| $A330 | `Bank02_DisplayObject_LazyCounterInit` | `DisplayObjectOp_LazyCounterInit` | `LazyCounterInit` | kept |
| $A359 | `Bank02_DisplayObject_BG1ScrollYAdd` | `DisplayObjectOp_BG1ScrollYAdd` | `DisplayObjectOp_BG1ScrollYAdd` | kept |
| $A375 | `Bank02_DisplayObject_BG1ScrollXSub` | `DisplayObjectOp_BG1ScrollXSub` | `DisplayObjectOp_BG1ScrollXSub` | kept |
| $A391 | `Bank02_DisplayObject_BG1ScrollYSub` | `DisplayObjectOp_BG1ScrollYSub` | `DisplayObjectOp_BG1ScrollYSub` | kept |
| $A3AD | `Bank02_DisplayObject_BG1ScrollXAdd` | `DisplayObjectOp_BG1ScrollXAdd` | `DisplayObjectOp_BG1ScrollXAdd` | kept |
| $A3C9 | `Bank02_DisplayObject_BG1ScrollYAddGated` | `DisplayObjectOp_BG1ScrollYAddGated` | `DisplayObjectOp_BG1ScrollYAddGated` | kept |
| $A3E5 | `Bank02_DisplayObject_BG1ScrollXSubGated` | `DisplayObjectOp_BG1ScrollXSubGated` | `DisplayObjectOp_BG1ScrollXSubGated` | kept |
| $A401 | `Bank02_DisplayObject_BG1ScrollYSubGated` | `DisplayObjectOp_BG1ScrollYSubGated` | `DisplayObjectOp_BG1ScrollYSubGated` | kept |
| $A41D | `Bank02_DisplayObject_BG1ScrollXAddGated` | `DisplayObjectOp_BG1ScrollXAddGated` | `DisplayObjectOp_BG1ScrollXAddGated` | kept |
| $A439 | `Bank02_DisplayObject_TimedAlternateGatedYScroll` | `DisplayObjectOp_BG1ScrollYCountdownGated` | `DisplayObjectOp_BG1ScrollYCountdownGated` | kept |
| $A476 | `Bank02_DisplayObject_TimedAlternateYScroll` | `DisplayObjectOp_ShakeBg1Y` | `DisplayObjectOp_ShakeBg1Y` | kept |
| $A4C2 | `Bank02_DisplayObject_Bank09TwoWordCall` | `DisplayObjectOp_BackdropLoad` | `DisplayObjectOp_BackdropLoad` | kept |
| $A4E6 | `Bank02_DisplayObject_FadeOut` | `DisplayObjectOp_FadeOut` | `DisplayObjectOp_FadeOut` | kept |
| $A52B | `Bank02_DisplayObject_FadeIn` | `DisplayObjectOp_FadeIn` | `DisplayObjectOp_FadeIn` | kept |
| $A56D | `Bank02_DisplayObject_TileRowUpload_819A` | `DisplayObjectOp_StripPaletteLoad` | `DisplayObjectOp_StripPaletteLoad` | probable |
| $A589 | `Bank02_DisplayObject_TileRowUpload_819C` | `DisplayObjectOp_BackdropPaletteLoad` | `DisplayObjectOp_BackdropPaletteLoad` | probable |
| $A5A5 | `Bank02_DisplayObject_VramTilemapUpload` | `DisplayObjectOp_PaletteLoadPreset` | `DisplayObjectOp_PaletteLoadPreset` | kept |
| $A5C9 | `Bank02_DisplayObject_DescriptorHide` | `DisplayObjectOp_SpriteFree` | `DisplayObjectOp_SpriteFree` | kept |
| $A5E9 | `Bank02_DisplayObject_DescriptorRelease` | `DisplayObjectOp_CenterOnLinked` | `DisplayObjectOp_CenterOnLinked` | kept |
| $A61C | `Bank02_DisplayObject_DescriptorLoadB` | `DisplayObjectOp_SheetAddB` | `DisplayObjectOp_SheetAddB` | probable |
| $A642 | `Bank02_DisplayObject_DescriptorLoadA` | `DisplayObjectOp_SheetAdd` | `DisplayObjectOp_SheetAdd` | probable |
| $A668 | `Bank02_DisplayObject_DescriptorClearAndLoad` | `DisplayObjectOp_SheetsResetAdd` | `DisplayObjectOp_SheetsResetAdd` | kept |
| $A691 | `Bank02_DisplayObject_DescriptorCopy` | `DisplayObjectOp_MoveStep` | `DisplayObjectOp_MoveStep` | kept |
| $A6BB | `Bank02_DisplayObject_DescriptorRefresh` | `DisplayObjectOp_SpriteRefresh` | `DisplayObjectOp_SpriteRefresh` | kept |
| $A6E3 | `Bank02_DisplayObject_ActorCallF510` | `DisplayObjectOp_ObjectSetFrame` | `DisplayObjectOp_ObjectSetFrame` | read |
| $A708 | `Bank02_DisplayObject_BlitA` | `DisplayObjectOp_FrameMoveBy` | `DisplayObjectOp_FrameMoveBy` | probable |
| $A74F | `Bank02_DisplayObject_BlitC` | `DisplayObjectOp_FrameMoveXSetY` | `DisplayObjectOp_FrameMoveXSetY` | probable |
| $A796 | `Bank02_DisplayObject_BlitD` | `DisplayObjectOp_FrameSetXMoveY` | `DisplayObjectOp_FrameSetXMoveY` | probable |
| $A7DD | `Bank02_DisplayObject_BlitB` | `DisplayObjectOp_FrameAt` | `DisplayObjectOp_FrameAt` | probable |
| $A824 | `Bank02_DisplayObject_BlitACentered` | `DisplayObjectOp_FrameMoveByDownHalf` | `DisplayObjectOp_FrameMoveByDownHalf` | kept |
| $A873 | `Bank02_DisplayObject_BlitBCentered` | `DisplayObjectOp_FrameSetXMoveYDownHalf` | `DisplayObjectOp_FrameSetXMoveYDownHalf` | kept |
| $A8C2 | `Bank02_DisplayObject_BlitAMirrored` | `DisplayObjectOp_FrameMoveByUpHalf` | `DisplayObjectOp_FrameMoveByUpHalf` | kept |
| $A914 | `Bank02_DisplayObject_BlitBMirrored` | `DisplayObjectOp_FrameSetXMoveYUpHalf` | `DisplayObjectOp_FrameSetXMoveYUpHalf` | kept |
| $A966 | `Bank02_DisplayObject_TimedEffectA6` | `DisplayObjectOp_Palette6Cycle` | `DisplayObjectOp_Palette6Cycle` | kept |
| $A9B1 | `Bank02_DisplayObject_TimedEffectA7` | `DisplayObjectOp_Palette7Cycle` | `DisplayObjectOp_Palette7Cycle` | kept |
| $A9FC | `Bank02_DisplayObject_CommitDisplayShadows` | `DisplayShadowsWrite` | `DisplayShadowsWrite` | kept |
| $AA31 | `Bank02_FarCall_C000` | `BackdropBuffersInit_Far` | `BackdropBuffersInit_Far` | read |
| $AA36 | `Bank02_FarCall_C6C6` | `BackdropLoad_Far` | `BackdropLoad_Far` | read |
| $AA3B | `Bank02_FarCall_C736` | `TilePatternUpload4000_Far` | `TilePatternUpload4000_Far` | read |
| $AA40 | `Bank02_FarCall_C77D` | `TilePatternUpload4400_Far` | `TilePatternUpload4400_Far` | read |
| $AA45 | `Bank02_FarCall_C7C4` | `WindowPriorityAllowedGet_Far` | `WindowPriorityAllowedGet_Far` | read |
| $AA4A | `Bank02_FarCall_C7E2` | `BG1ScrollDeltaDirect_Far` | `BG1ScrollDeltaDirect_Far` | read |
| $AA4F | `Bank02_FarCall_C85F` | `BG1ScrollYAdd_Far` | `BG1ScrollYAdd_Far` | read |
| $AA54 | `Bank02_FarCall_C884` | `BG1ScrollYSub_Far` | `BG1ScrollYSub_Far` | read |
| $AA59 | `Bank02_FarCall_C8A9` | `BG1ScrollXAdd_Far` | `BG1ScrollXAdd_Far` | read |
| $AA5E | `Bank02_FarCall_C8CE` | `BG1ScrollXSub_Far` | `BG1ScrollXSub_Far` | read |
| $AA63 | `Bank02_FarCall_C8F3` | `BG1ScrollYAddGated_Far` | `BG1ScrollYAddGated_Far` | read |
| $AA68 | `Bank02_FarCall_C925` | `BG1ScrollYSubGated_Far` | `BG1ScrollYSubGated_Far` | read |
| $AA6D | `Bank02_FarCall_C957` | `BG1ScrollXAddGated_Far` | `BG1ScrollXAddGated_Far` | read |
| $AA72 | `Bank02_FarCall_C989` | `BG1ScrollXSubGated_Far` | `BG1ScrollXSubGated_Far` | read |
| $AA77 | `Bank02_FarCall_C9BB` | `BG1ScrollFlush_Far` | `BG1ScrollFlush_Far` | read |
| $AA7C | `Bank02_FarCall_C9F8` | `StripPalette_Rotate_Far` | `StripPalette_Rotate_Far` | read |
| $AA81 | `Bank02_FarCall_CA1F` | `StripPalette_Save_Far` | `StripPalette_Save_Far` | read |
| $AA86 | `Bank02_FarCall_CA40` | `StripPalette_Restore_Far` | `StripPalette_Restore_Far` | read |
| $AA8B | `Bank02_FarCall_CA67` | `BackdropPalette_Rotate_Far` | `BackdropPalette_Rotate_Far` | read |
| $AA90 | `Bank02_FarCall_CA8E` | `BackdropPalette_Save_Far` | `BackdropPalette_Save_Far` | read |
| $AA95 | `Bank02_FarCall_CAAF` | `BackdropPalette_Restore_Far` | `BackdropPalette_Restore_Far` | read |
| $AA9A | `Bank02_FarCall_CAD6` | `StripPalette_LoadObject_Far` | `StripPalette_LoadObject_Far` | read |
| $AA9F | `Bank02_FarCall_CAF4` | `BackdropPalette_LoadObject_Far` | `BackdropPalette_LoadObject_Far` | read |
| $AAA4 | `Bank02_FarCall_CB14` | `VramTileOwnersInit_Far` | `VramTileOwnersInit_Far` | read |
| $AAAE | `Bank02_FarCall_CD9E` | `VramTilesAlloc_Far` | `VramTilesAlloc_Far` | read |
| $AAB3 | `Bank02_FarCall_CE8E` | `VramTilesFree_Far` | `VramTilesFree_Far` | read |
| $AAB8 | `Bank02_FarCall_CEC1` | `VramTilesUpload_Far` | `VramTilesUpload_Far` | read |
| $AABD | `Bank02_FarCall_CFC1` | `VramAddrToTile_Far` | `VramAddrToTile_Far` | read |
| $AADF | `Bank02_FarCall_CFE7` | `InitTransferQueue_Far` | `InitTransferQueue_Far` | read |
| $AAE9 | `Bank02_FarCall_D056` | `AllocTransferEntry_Far` | `AllocTransferEntry_Far` | read |
| $AAF3 | `Bank02_FarCall_D0B8` | `CommitTransferEntry_Far` | `CommitTransferEntry_Far` | read |
| $AAF8 | `Bank02_FarCall_D1D5` | `ProcessTransferQueue_Far` | `ProcessTransferQueue_Far` | read |
| $AAFD | `Bank02_FarCall_D351` | `ReleaseTransferEntries_Far` | `ReleaseTransferEntries_Far` | read |
| $AB02 | `FUN_00ab02` | `TransferPendingCount_Far` | `TransferPendingCount_Far` | kept |
| $AF20 | `FUN_00af20` | `ActorSlotsClear` | `ActorSlotsClear` | read |
| $B0DA | `FUN_00b0da` | `ActorSlotIndex` | `ActorSlotIndex` | read |
| $B133 | `FUN_00b133` | `sub_02B133` | `sub_02B133` | open |
| $BBB2 | `FUN_00bbb2` | `sub_02BBB2` | `sub_02BBB2` | open |
| $BBF6 | `FUN_00bbf6` | `sub_02BBF6` | `sub_02BBF6` | open |
| $BCC0 | `Bank02_IrqFrameHandler` | `IrqFrameHandler` | `IrqFrameHandler` | read |
| $BCFE | `Bank02_Thunk_BCFE` | `WaitIrqFrame_Far` | `WaitIrqFrame_Far` | open |
| $BED8 | `Bank02_EventRankReader` | `DisplayEngineInitRoll` | `DisplayEngineInitRoll` | read |
| $C390 | `FUN_00c390` | `FrameDisplayUpdate` | `FrameDisplayUpdate` | read |
| $C3B7 | `Bank02_FarCall_D40A` | `InitSpriteWindowPool_Far` | `InitSpriteWindowPool_Far` | read |
| $C3C1 | `FUN_00c3c1` | `SpriteWindowOpen_Far` | `SpriteWindowOpen_Far` | kept |
| $C3C6 | `FUN_00c3c6` | `SpriteWindowClose_Far` | `SpriteWindowClose_Far` | kept |
| $C3CB | `FUN_00c3cb` | `SpriteWindowPlace_Far` | `SpriteWindowPlace_Far` | kept |
| $C3D0 | `FUN_00c3d0` | `SpriteWindowGetSize_Far` | `SpriteWindowGetSize_Far` | kept |
| $C3D5 | `FUN_00c3d5` | `SpriteWindowMoveUp_Far` | `SpriteWindowMoveUp_Far` | probable |
| $C3DA | `FUN_00c3da` | `SpriteWindowMoveDown_Far` | `SpriteWindowMoveDown_Far` | probable |
| $C3DF | `FUN_00c3df` | `SpriteWindowMoveLeft_Far` | `SpriteWindowMoveLeft_Far` | probable |
| $C3E4 | `FUN_00c3e4` | `SpriteWindowMoveRight_Far` | `SpriteWindowMoveRight_Far` | probable |
| $C3E9 | `Bank02_FarCall_D95E` | `InitSpritePool_Far` | `InitSpritePool_Far` | read |
| $C3EE | `Bank02_FarCall_DCEE` | `RebuildOamShadow_Far` | `RebuildOamShadow_Far` | read |
| $C3F3 | `Bank02_FarCall_DC71` | `RefreshAllSpriteRecords_Far` | `RefreshAllSpriteRecords_Far` | read |
| $C3F8 | `Bank02_FarCall_DC15` | `OamBuildCopy_Far` | `OamBuildCopy_Far` | read |
| $C3FD | `FUN_00c3fd` | `SetSpriteAttr_Far` | `SetSpriteAttr_Far` | kept |
| $C402 | `FUN_00c402` | `CommitSpriteRecord_Far` | `CommitSpriteRecord_Far` | kept |
| $C407 | `Bank02_FarCall_DB90` | `FreeSpriteRecord_Far` | `FreeSpriteRecord_Far` | read |
| $C411 | `FUN_00c411` | `AllocSpriteRecord_Far` | `AllocSpriteRecord_Far` | kept |
| $C455 | `Bank02_Thunk_C455` | `sub_02C459_Far` | `sub_02C459_Far` | open |
| $C4C0 | `Bank02_Thunk_C4C0` | `FindFreeRecord_Far` | `FindFreeRecord_Far` | open |
| $C4FC | `FUN_00c4fc` | `PaletteRestore_Far` | `PaletteRestore_Far` | read |
| $C501 | `Bank02_FarCall_DDA1` | `PaletteShadowInit_Far` | `PaletteShadowInit_Far` | read |
| $C50B | `Bank02_FarCall_DE09` | `PaletteAlloc_Far` | `PaletteAlloc_Far` | read |
| $C510 | `Bank02_FarCall_DE88` | `PaletteFree_Far` | `PaletteFree_Far` | read |
| $C515 | `Bank02_FarCall_DEAB` | `PaletteQueueUpload_Far` | `PaletteQueueUpload_Far` | read |
| $C51A | `Bank02_FarCall_DF00` | `PaletteUploadSlot15_Far` | `PaletteUploadSlot15_Far` | read |
| $C51F | `FUN_00c51f` | `PaletteUploadMono_Far` | `PaletteUploadMono_Far` | read |
| $C524 | `FUN_00c524` | `PaletteRotate_Far` | `PaletteRotate_Far` | read |
| $C529 | `Bank02_FarCall_DFF2` | `PaletteIndexOf_Far` | `PaletteIndexOf_Far` | read |
| $C52E | `FUN_00c52e` | `PaletteSave_Far` | `PaletteSave_Far` | read |
| $C533 | `Bank02_FarCall_E071` | `InitDisplayObjectPool_Far` | `InitDisplayObjectPool_Far` | read |
| $C53D | `FUN_00c53d` | `ObjectPaletteCopy_Far` | `ObjectPaletteCopy_Far` | kept |
| $C542 | `Bank02_FarCall_E406` | `CreateDisplayObject_Far` | `CreateDisplayObject_Far` | read |
| $C547 | `FUN_00c547` | `RebuildDisplayObjectPair_Far` | `RebuildDisplayObjectPair_Far` | kept |
| $C54C | `Bank02_FarCall_E7A9` | `UpdateDisplayObject_Far` | `UpdateDisplayObject_Far` | read |
| $C55B | `FUN_00c55b` | `FreeDisplayObject_Far` | `FreeDisplayObject_Far` | kept |
| $C560 | `FUN_00c560` | `DisplayObjectUnload_Far` | `DisplayObjectUnload_Far` | kept |
| $C565 | `FUN_00c565` | `DisplayObjectReload_Far` | `DisplayObjectReload_Far` | probable |
| $C56A | `Bank02_FarCall_E939` | `FindDisplayObject_Far` | `FindDisplayObject_Far` | read |
| $C56F | `FUN_00c56f` | `DisplayFrameShownRebuild_Far` | `DisplayFrameShownRebuild_Far` | probable |
| $C574 | `FUN_00c574` | `ObjectSpriteRebuild_Far` | `ObjectSpriteRebuild_Far` | probable |
| $C579 | `FUN_00c579` | `DisplayObjectPoseSet_Far` | `DisplayObjectPoseSet_Far` | probable |
| $C57E | `FUN_00c57e` | `DisplayObjectPoseShow_Far` | `DisplayObjectPoseShow_Far` | kept |
| $C583 | `FUN_00c583` | `DisplayObjectPoseShowB_Far` | `DisplayObjectPoseShowB_Far` | kept |
| $C588 | `Bank02_FarCall_EAF1` | `ActorRowForward_Far` | `ActorRowForward_Far` | read |
| $C58D | `Bank02_FarCall_EB19` | `ActorRowBack_Far` | `ActorRowBack_Far` | read |
| $C592 | `FUN_00c592` | `Class2MoveUp_Far` | `Class2MoveUp_Far` | probable |
| $C597 | `FUN_00c597` | `Class2MoveDown_Far` | `Class2MoveDown_Far` | probable |
| $C59C | `FUN_00c59c` | `Class2MoveLeft_Far` | `Class2MoveLeft_Far` | probable |
| $C5A1 | `FUN_00c5a1` | `Class2MoveRight_Far` | `Class2MoveRight_Far` | probable |
| $C5BA | `FUN_00c5ba` | `DisplayObjectStepToward_Far` | `DisplayObjectStepToward_Far` | kept |
| $C5BF | `FUN_00c5bf` | `DisplayObjectLookSet_Far` | `DisplayObjectLookSet_Far` | kept |
| $C5C4 | `FUN_00c5c4` | `DisplayObjectLookRestore_Far` | `DisplayObjectLookRestore_Far` | kept |
| $C63B | `Bank02_Thunk_C63B` | `SquareRoot16_Far` | `SquareRoot16_Far` | read |
| $C63F | `Bank02_IntegerSqrt16` | `SquareRoot16` | `SquareRoot16` | read |
| $C6A1 | `Bank02_Thunk_C6A1` | `BitMask16_Far` | `BitMask16_Far` | open |
| $C6C3 | `Bank02_Thunk_C6C3` | `HighestBit16_Far` | `HighestBit16_Far` | read |
| $C6C7 | `Bank02_HighBitIndex16` | `HighestBit16` | `HighestBit16` | read |
| $C785 | `Bank02_Thunk_C785` | `MemFill_Far` | `AddToNodeField_Far` | probable |
| $C789 | `Bank02_Routine_C789` |  | `AddToNodeField` | probable |
| $C7A6 | `Bank02_Thunk_C7A6` | `MemFindByte_Far` | `MemFindByte_Far` | open |
| $C7C7 | `Bank02_Thunk_C7C7` | `MemSkipByte_Far` | `MemSkipByte_Far` | open |
| $C7E8 | `Bank02_Thunk_C7E8` | `MemCopy_Far` | `MemCopy_Far` | open |
| $C865 | `FUN_00c865` | `MemCopyBackward` | `MemCopyBackward` | read |
| $C966 | `Bank02_Thunk_C966` | `MemReplaceByte_Far` | `MemReplaceByte_Far` | open |
| $CB8C | `Bank02_Thunk_CB8C` | `RandomBelow_Far` | `RandomBelow_Far` | open |
| $D153 | `Bank02_Routine_D153` |  | `LoadBattleGraphicsList` | probable |
| $D832 | `FUN_00d832` | `WindowDissolveStep` | `WindowDissolveStep` | read |
| $D8F2 | `FUN_00d8f2` | `WindowFreeImage` | `WindowFreeImage` | read |
| $DAD8 | `FUN_00dad8` | `PaletteColorAdjust` | `PaletteColorAdjust` | read |
| $DB73 | `FUN_00db73` | `PaletteFadeStep` | `PaletteFadeStep` | read |
| $DC04 | `FUN_00dc04` | `ObjectPaletteFadeStep` | `ObjectPaletteFadeStep` | read |
| $DD07 | `Bank02_Thunk_DD07` | `WindowObjectOpen_Far` | `WindowObjectOpen_Far` | read |
| $DD82 | `Bank02_Thunk_DD82` | `WindowObjectClose_Far` | `WindowObjectClose_Far` | read |
| $E24E | `Bank02_Thunk_E24E` | `WindowWriteMap_Far` | `WindowWriteMap_Far` | read |
| $E2CA | `Bank02_Thunk_E2CA` | `MapBufferBounds_Far` | `MapBufferBounds_Far` | read |
| $E3F6 | `Bank02_Thunk_E3F6` | `WindowGetBounds_Far` | `WindowGetBounds_Far` | read |
| $E41A | `FUN_00e41a` | `Bg2ScrollSync` | `Bg2ScrollSync` | read |
| $E435 | `FUN_00e435` | `Bg2ScrollReset` | `Bg2ScrollReset` | read |
| $E44E | `FUN_00e44e` | `Bg2ScrollAddY` | `Bg2ScrollAddY` | read |
| $E46F | `FUN_00e46f` | `Bg2ScrollSubY` | `Bg2ScrollSubY` | read |
| $E490 | `FUN_00e490` | `Bg2ScrollAddX` | `Bg2ScrollAddX` | read |
| $E4B1 | `FUN_00e4b1` | `Bg2ScrollSubX` | `Bg2ScrollSubX` | read |
| $E4D2 | `FUN_00e4d2` | `MapBufferShiftUp` | `MapBufferShiftUp` | read |
| $E506 | `FUN_00e506` | `MapBufferShiftRight` | `MapBufferShiftRight` | read |
| $E53A | `FUN_00e53a` | `MapBufferShiftDown` | `MapBufferShiftDown` | read |
| $E56E | `FUN_00e56e` | `MapBufferShiftLeft` | `MapBufferShiftLeft` | read |
| $E5A2 | `FUN_00e5a2` | `Bg2ScrollWriteRegs` | `Bg2ScrollWriteRegs` | read |
| $E5DB | `FUN_00e5db` | `MapLayerPaletteLoadPreset` | `MapLayerPaletteLoadPreset` | read |
| $E622 | `FUN_00e622` | `MapLayerPaletteUploadMono` | `MapLayerPaletteUploadMono` | read |
| $E63F | `FUN_00e63f` | `MapLayerPaletteUpload` | `MapLayerPaletteUpload` | read |
| $E65C | `FUN_00e65c` | `MapLayerPaletteRotate` | `MapLayerPaletteRotate` | read |
| $E67F | `FUN_00e67f` | `MapLayerPaletteSave` | `MapLayerPaletteSave` | read |
| $E69C | `FUN_00e69c` | `MapLayerPaletteRestore` | `MapLayerPaletteRestore` | read |
| $E6BF | `FUN_00e6bf` | `TilemapCellAddr` | `TilemapCellAddr` | read |
| $E6EB | `FUN_00e6eb` | `WindowRowClearPriority` | `WindowRowClearPriority` | read |
| $E790 | `FUN_00e790` | `WindowScrollDown` | `WindowScrollDown` | read |
| $E7FA | `FUN_00e7fa` | `WindowSetPriority` | `WindowSetPriority` | read |
| $E85E | `FUN_00e85e` | `TilemapSetPriorityAll` | `TilemapSetPriorityAll` | read |
| $E98F | `FUN_00e98f` | `SpriteChainAlloc` | `SpriteChainAlloc` | read |
| $EA83 | `FUN_00ea83` | `SpriteCanvasCacheFind` | `SpriteCanvasCacheFind` | read |
| $EAFD | `FUN_00eafd` | `SpriteFrameMeasure` | `SpriteFrameMeasure` | read |
| $EB4A | `FUN_00eb4a` | `SpriteCanvasTileAddr` | `SpriteCanvasTileAddr` | read |
| $EBB7 | `FUN_00ebb7` | `SpriteCanvasDrawPiece` | `SpriteCanvasDrawPiece` | read |
| $EC18 | `FUN_00ec18` | `SpriteCanvasBuild` | `SpriteCanvasBuild` | read |
| $ED19 | `FUN_00ed19` | `ObjectLoadFrame` | `ObjectLoadFrame` | read |
| $EDB5 | `FUN_00edb5` | `SpriteChainLayoutGrid` | `SpriteChainLayoutGrid` | read |
| $EECD | `FUN_00eecd` | `SpriteChainPlace` | `SpriteChainPlace` | read |
| $EFB1 | `FUN_00efb1` | `SpriteChainCommit` | `SpriteChainCommit` | read |
| $EFD7 | `FUN_00efd7` | `sub_02EFD7` | `sub_02EFD7` | open |
| $F006 | `FUN_00f006` | `BitReverse8` | `BitReverse8` | read |
| $F027 | `FUN_00f027` | `CopyTile3bppFlip` | `CopyTile3bppFlip` | read |
| $F0D8 | `FUN_00f0d8` | `CopyTile3bppFlipHigh` | `CopyTile3bppFlipHigh` | read |
| $F1AE | `FUN_00f1ae` | `sub_02F1AE` | `sub_02F1AE` | open |
| $F1E2 | `FUN_00f1e2` | `sub_02F1E2` | `sub_02F1E2` | open |
| $F216 | `FUN_00f216` | `sub_02F216` | `sub_02F216` | open |
| $F24B | `FUN_00f24b` | `SpritePaletteLoadPreset` | `SpritePaletteLoadPreset` | read |
| $F2AE | `FUN_00f2ae` | `SignExtend8` | `SignExtend8` | read |
| $F2C7 | `FUN_00f2c7` | `sub_02F2C7` | `sub_02F2C7` | open |
| $F48A | `FUN_00f48a` | `ObjectSpriteFree` | `ObjectSpriteFree` | read |
| $F4AF | `FUN_00f4af` | `ObjectSpriteRefresh` | `ObjectSpriteRefresh` | read |
| $F4DA | `FUN_00f4da` | `ObjectSetFrameCore` | `ObjectSetFrameCore` | read |
| $F510 | `FUN_00f510` | `ObjectSetFrame` | `ObjectSetFrame` | read |
| $F53F | `FUN_00f53f` | `ObjectSetFrameMoveBy` | `ObjectSetFrameMoveBy` | read |
| $F5A7 | `FUN_00f5a7` | `ObjectSetFrameMoveXSetY` | `ObjectSetFrameMoveXSetY` | read |
| $F60E | `FUN_00f60e` | `ObjectSetFrameSetXMoveY` | `ObjectSetFrameSetXMoveY` | read |
| $F665 | `FUN_00f665` | `ObjectSetFrameAt` | `ObjectSetFrameAt` | read |
| $F6BB | `FUN_00f6bb` | `ObjectMoveBy` | `ObjectMoveBy` | read |
| $F713 | `FUN_00f713` | `ObjectMoveXSetY` | `ObjectMoveXSetY` | read |
| $FD20 | `FUN_00fd20` | `sub_02FD20` | `sub_02FD20` | open |
| $FD75 | `FUN_00fd75` | `sub_02FD75` | `sub_02FD75` | open |
| $FF0E | `FUN_00ff0e` | `sub_02FF0E` | `sub_02FF0E` | open |
| $FF37 | `FUN_00ff37` | `sub_02FF37` | `sub_02FF37` | open |
| $FF5B | `FUN_00ff5b` | `sub_02FF5B` | `sub_02FF5B` | open |
| $FF84 | `Bank02_FarCall_EF4E` | `BattleUnitsInit_Far` | `BattleUnitsInit_Far` | read |
| $FF89 | `Bank02_FarCall_EFD4` | `BattleUnitGridPlace_Far` | `BattleUnitGridPlace_Far` | read |
| $FF8E | `Bank02_FarCall_F2DF` | `BattleUnitPlaceInWindow_Far` | `BattleUnitPlaceInWindow_Far` | read |
| $FF93 | `Bank02_FarCall_F3C2` | `BattleUnitCreate_Far` | `BattleUnitCreate_Far` | read |
| $FF98 | `Bank02_FarCall_F3E9` | `BattleUnitHpClear_Far` | `BattleUnitHpClear_Far` | read |
| $FF9D | `Bank02_FarCall_F40C` | `BattleUnitGetField0A_Far` | `BattleUnitGetField0A_Far` | read |
| $FFA2 | `Bank02_FarCall_F42A` | `BattleUnitGetHp_Far` | `BattleUnitGetHp_Far` | read |
| $FFA7 | `Bank02_FarCall_F449` | `PartyFormationRead_Far` | `PartyFormationRead_Far` | read |
| $FFB1 | `Bank02_FarCall_F492` | `BattleUnitGetGridRect_Far` | `BattleUnitGetGridRect_Far` | read |
| $FFB6 | `Bank02_FarCall_F4C7` | `BattleUnitAddress_Far` | `BattleUnitAddress_Far` | read |
| $FFBB | `Bank02_FarCall_F4ED` | `BattleUnitPlaceAdd_Far` | `BattleUnitPlaceAdd_Far` | read |
| $FFC0 | `FUN_00ffc0` | `SpawnTableLookup_Far` | `SpawnTableLookup_Far` | kept |
| $FFC5 | `Bank02_FarCall_F53C` | `BattleUnitGetStatus_Far` | `BattleUnitGetStatus_Far` | read |
| $FFCA | `FUN_00ffca` | `BattleUnit0GetMonster_Far` | `BattleUnit0GetMonster_Far` | probable |

### Bank $03

| Address | rs1-baserom | Label now | New | Sure |
|---|---|---|---|---|
| $8000 | `Bank03_Slot_8000` | `TitleFarJump_WindowHdma` | `TitleFarJump_WindowHdma` | read |
| $8003 | `Bank03_Slot_8003` | `TitleFarJump_Boot` | `TitleFarJump_Boot` | read |
| $8006 | `Bank03_Slot_8006` | `TitleFarJump_Title` | `TitleFarJump_Title` | read |
| $8009 | `Bank03_Slot_8009` | `TitleFarJump_BgModeHdma` | `TitleFarJump_BgModeHdma` | read |
| $800C | `Bank03_Slot_800C` | `sub_038D07_Far` | `TitleFarJump_Opening` | probable |
| $800F | `Bank03_Slot_800F` | `TitleFarJump_Ending` | `TitleFarJump_Ending` | read |
| $8012 | `Bank03_Slot_8012` | `TitleFarJump_ColourHdma` | `TitleFarJump_ColourHdma` | read |
| $8028 | `Bank03_Routine_8028` |  | `RunLogoSequence` | probable |
| $8210 | `Bank03_Routine_8210` | `TitleStart` | `TitleStart` | read |
| $8291 | `Bank03_Routine_8291` |  | `DrawTitleMenu` | read |
| $8379 | `Bank03_Routine_8379` |  | `InitTitlePpu` | read |
| $868D | `Bank03_Routine_868D` |  | `ClearTitleTilemap` | read |
| $877B | `Bank03_Routine_877B` |  | `LoadTitlePalette` | read |
| $8824 | `Bank03_Routine_8824` |  | `StartTitleHdma` | read |
| $8865 | `Bank03_Routine_8865` |  | `BuildTitleHdma` | read |
| $88F0 | `Bank03_Routine_88F0` |  | `BuildWaveHdma` | read |
| $892C | `Bank03_Routine_892C` |  | `InitLogoPpu` | probable |
| $8AE3 | `Bank03_Routine_8AE3` |  | `ScrollTitleBg3` | read |
| $8D07 | `Bank03_Routine_8D07` |  | `RunOpeningScene` | probable |
| $8D63 | `Bank03_Routine_8D63` | `sub_038D63` | `RunEndingScene` | probable |
| $8EA8 | `Bank03_Routine_8EA8` |  | `EndingFadeOut` | probable |
| $8F3F | `Bank03_Routine_8F3F` |  | `EndingFadeIn` | probable |
| $8F5E | `Bank03_Shared_8F5E` | `ColdataStepDown` | `ColdataStepDown` | read |
| $8F94 | `Bank03_Routine_8F94` |  | `RunOpeningTint` | read |
| $8FE4 | `Bank03_Routine_8FE4` |  | `InitOpeningScene` | probable |
| $90FA | `Bank03_Routine_90FA` |  | `InitStaffRoll` | probable |
| $91C3 | `Bank03_Routine_91C3` |  | `ScrollStaffRoll` | probable |
| $921D | `Bank03_Routine_921D` |  | `WriteStaffRollLine` | probable |
| $9372 | `Bank03_Routine_9372` |  | `SpawnFallingSprite` | probable |
| $93D4 | `Bank03_Routine_93D4` |  | `MoveFallingSprites` | probable |
| $942D | `Bank03_Routine_942D` |  | `DrawFallingSprites` | probable |
| $9754 | `Bank03_Routine_9754` |  | `DrawEndingParty` | probable |
| $97FE | `Bank03_Routine_97FE` |  | `InitEndingScene` | probable |
| $99CD | `Bank03_Routine_99CD` |  | `StartBgModeHdma` | read |
| $9A6E | `Bank03_Routine_9A6E` |  | `StartColourHdma` | read |
| $9A8F | `Bank03_Routine_9A8F` |  | `DrawTheEndLogo` | probable |
| $B800 | `Bank03_Slot_B800` | `BattleStatusFarJump` | `BattleStatusFarJump` | read |
| $B83D | `Bank03_Routine_B83D` | `code_01B83D` | `ClearStatusSprites` | read |
| $B867 | `Bank03_Routine_B867` |  | `DrawStatusIcons` | read |
| $B8D3 | `Bank03_Routine_B8D3` |  | `DrawStatusIcon` | read |
| $B980 | `Bank03_Routine_B980` | `code_01B980` | `UploadBattleFont` | read |
| $B9B1 | `Bank03_Routine_B9B1` |  | `ShowBattleDamage` | read |
| $BA6B | `Bank03_Routine_BA6B` |  | `BounceNumbers` | read |
| $BACB | `Bank03_Routine_BACB` | `code_01BACB` | `DrawDamageNumber` | read |
| $BB17 | `Bank03_Routine_BB17` |  | `AddDigitSprite` | read |
| $BB3E | `Bank03_Routine_BB3E` |  | `ShowBattleWords` | probable |
| $BBDC | `Bank03_Routine_BBDC` |  | `DrawBattleWord` | probable |
| $BC41 | `Bank03_Routine_BC41` |  | `LoadNumberPalette` | read |
| $BC5C | `Bank03_Routine_BC5C` |  | `LoadStatusPalette` | read |

### Bank $04

| Address | rs1-baserom | Label now | New | Sure |
|---|---|---|---|---|
| $8000 | `Bank04_Thunk_8000` | `UploadSoundDriverFar` | `UploadSoundDriverFar` | read |
| $8004 | `Bank04_Thunk_8004` | `SoundCommandFar` | `SoundCommandFar` | read |
| $8008 | `Bank04_Routine_8008` |  | `UploadSoundDriver` | read |
| $8139 | `Bank04_Routine_8139` |  | `SoundCommand` | read |
| $8545 | `Bank04_Routine_8545` |  | `SendSoundCommand` | read |
| $85B5 | `Bank04_Routine_85B5` |  | `ConvertSoundPointers` | read |

### Bank $09

| Address | rs1-baserom | Label now | New | Sure |
|---|---|---|---|---|
| $C000 | `Bank09_Thunk_C000` | `BackdropBuffersInit_Entry` | `BackdropBuffersInit_Entry` | kept |
| $C004 | `Bank09_InitTileRowBuffer` | `BackdropBuffersInit` | `BackdropBuffersInit` | kept |
| $C037 | `Bank09_TileRowUpload_819C` | `BackdropPalette_LoadObject` | `BackdropPalette_LoadObject` | probable |
| $C086 | `Bank09_TileRowUpload_819A` | `StripPalette_LoadObject` | `StripPalette_LoadObject` | probable |
| $C0D5 | `Bank09_QueueBank03TileTransfer` | `BackdropFarTilesQueue` | `BackdropFarTilesQueue` | kept |
| $C115 | `Bank09_QueueTileGraphicsUpload` | `BackdropTilesQueue` | `BackdropTilesQueue` | kept |
| $C155 | `Bank09_ExpandCompressedTiles` | `BackdropMapExpand` | `BackdropMapExpand` | kept |
| $C1C0 | `Bank09_BuildTileBlockPattern` | `BackdropFarExpand` | `BackdropFarExpand` | kept |
| $C22C | `Bank09_DrawTileColumnForward` | `DrawTileBand` | `DrawTileBand` | kept |
| $C2DB | `Bank09_DrawTileColumnBackward` | `DrawTileBandReversed` | `DrawTileBandReversed` | kept |
| $C394 | `Bank09_DrawTilePatternA` | `DrawTileBandsRepeat` | `DrawTileBandsRepeat` | probable |
| $C3F3 | `Bank09_DrawTilePatternB` | `DrawTileBandsAlternate` | `DrawTileBandsAlternate` | probable |
| $C452 | `Bank09_DrawTilePatternC` | `DrawTileBandsTwoBlocks` | `DrawTileBandsTwoBlocks` | probable |
| $C51B | `Bank09_RecordTilePatternA` | `BackdropFarTwoBlocks` | `BackdropFarTwoBlocks` | probable |
| $C537 | `Bank09_RecordTilePatternB` | `BackdropFarAlternate` | `BackdropFarAlternate` | probable |
| $C553 | `Bank09_RecordTilePatternC` | `BackdropFarRepeat` | `BackdropFarRepeat` | probable |
| $C56F | `Bank09_RecordTilePatternD` | `BackdropFarFill` | `BackdropFarFill` | probable |
| $C5AF | `Bank09_ExpandTileBlock` | `BackdropBlockExpand` | `BackdropBlockExpand` | kept |
| $C5F7 | `Bank09_DrawTileBlock` | `BackdropDraw` | `BackdropDraw` | kept |
| $C699 | `Bank09_SetTileRowFlag` | `BackdropSetWindowPriority` | `BackdropSetWindowPriority` | kept |
| $C6C6 | `Bank09_Thunk_C6C6` | `BackdropLoad_Entry` | `BackdropLoad_Entry` | kept |
| $C6CA | `Bank09_RecordDispatch` | `BackdropLoad` | `BackdropLoad` | kept |
| $C736 | `Bank09_Thunk_C736` | `TilePatternUpload4000_Entry` | `TilePatternUpload4000_Entry` | probable |
| $C73A | `Bank09_QueueVramUpload_4000` | `TilePatternUpload4000` | `TilePatternUpload4000` | probable |
| $C77D | `Bank09_Thunk_C77D` | `TilePatternUpload4400_Entry` | `TilePatternUpload4400_Entry` | probable |
| $C781 | `Bank09_QueueVramUpload_4400` | `TilePatternUpload4400` | `TilePatternUpload4400` | probable |
| $C7C4 | `Bank09_Thunk_C7C4` | `WindowPriorityAllowedGet_Entry` | `WindowPriorityAllowedGet_Entry` | kept |
| $C7C8 | `Bank09_GetTileRowFlag` | `WindowPriorityAllowedGet` | `WindowPriorityAllowedGet` | kept |
| $C7E2 | `Bank09_Thunk_C7E2` | `BG1ScrollDeltaDirect_Entry` | `BG1ScrollDeltaDirect_Entry` | kept |
| $C7E6 | `Bank09_BG1ScrollDeltaDirect` | `BG1ScrollDeltaDirect` | `BG1ScrollDeltaDirect` | kept |
| $C846 | `Bank09_BG1ScrollStage` | `BG1ScrollStage` | `BG1ScrollStage` | kept |
| $C85F | `Bank09_Thunk_C85F` | `BG1ScrollYAdd_Entry` | `BG1ScrollYAdd_Entry` | kept |
| $C863 | `Bank09_BG1ScrollYAdd` | `BG1ScrollYAdd` | `BG1ScrollYAdd` | kept |
| $C884 | `Bank09_Thunk_C884` | `BG1ScrollYSub_Entry` | `BG1ScrollYSub_Entry` | kept |
| $C888 | `Bank09_BG1ScrollYSub` | `BG1ScrollYSub` | `BG1ScrollYSub` | kept |
| $C8A9 | `Bank09_Thunk_C8A9` | `BG1ScrollXAdd_Entry` | `BG1ScrollXAdd_Entry` | kept |
| $C8AD | `Bank09_BG1ScrollXAdd` | `BG1ScrollXAdd` | `BG1ScrollXAdd` | kept |
| $C8CE | `Bank09_Thunk_C8CE` | `BG1ScrollXSub_Entry` | `BG1ScrollXSub_Entry` | kept |
| $C8D2 | `Bank09_BG1ScrollXSub` | `BG1ScrollXSub` | `BG1ScrollXSub` | kept |
| $C8F3 | `Bank09_Thunk_C8F3` | `BG1ScrollYAddGated_Entry` | `BG1ScrollYAddGated_Entry` | kept |
| $C8F7 | `Bank09_BG1ScrollYAddGated` | `BG1ScrollYAddGated` | `BG1ScrollYAddGated` | kept |
| $C925 | `Bank09_Thunk_C925` | `BG1ScrollYSubGated_Entry` | `BG1ScrollYSubGated_Entry` | kept |
| $C929 | `Bank09_BG1ScrollYSubGated` | `BG1ScrollYSubGated` | `BG1ScrollYSubGated` | kept |
| $C957 | `Bank09_Thunk_C957` | `BG1ScrollXAddGated_Entry` | `BG1ScrollXAddGated_Entry` | kept |
| $C95B | `Bank09_BG1ScrollXAddGated` | `BG1ScrollXAddGated` | `BG1ScrollXAddGated` | kept |
| $C989 | `Bank09_Thunk_C989` | `BG1ScrollXSubGated_Entry` | `BG1ScrollXSubGated_Entry` | kept |
| $C98D | `Bank09_BG1ScrollXSubGated` | `BG1ScrollXSubGated` | `BG1ScrollXSubGated` | kept |
| $C9BB | `Bank09_Thunk_C9BB` | `BG1ScrollFlush_Entry` | `BG1ScrollFlush_Entry` | kept |
| $C9BF | `Bank09_BG1ScrollFlush` | `BG1ScrollFlush` | `BG1ScrollFlush` | kept |
| $C9F8 | `Bank09_Thunk_C9F8` | `StripPalette_Rotate_Entry` | `StripPalette_Rotate_Entry` | read |
| $C9FC | `Bank09_TileRowShiftA` | `StripPalette_Rotate` | `StripPalette_Rotate` | read |
| $CA1F | `Bank09_Thunk_CA1F` | `StripPalette_Save_Entry` | `StripPalette_Save_Entry` | read |
| $CA23 | `Bank09_TileRowSaveA` | `StripPalette_Save` | `StripPalette_Save` | read |
| $CA40 | `Bank09_Thunk_CA40` | `StripPalette_Restore_Entry` | `StripPalette_Restore_Entry` | read |
| $CA44 | `Bank09_TileRowRestoreA` | `StripPalette_Restore` | `StripPalette_Restore` | read |
| $CA67 | `Bank09_Thunk_CA67` | `BackdropPalette_Rotate_Entry` | `BackdropPalette_Rotate_Entry` | read |
| $CA6B | `Bank09_TileRowShiftB` | `BackdropPalette_Rotate` | `BackdropPalette_Rotate` | read |
| $CA8E | `Bank09_Thunk_CA8E` | `BackdropPalette_Save_Entry` | `BackdropPalette_Save_Entry` | read |
| $CA92 | `Bank09_TileRowSaveB` | `BackdropPalette_Save` | `BackdropPalette_Save` | read |
| $CAAF | `Bank09_Thunk_CAAF` | `BackdropPalette_Restore_Entry` | `BackdropPalette_Restore_Entry` | read |
| $CAB3 | `Bank09_TileRowRestoreB` | `BackdropPalette_Restore` | `BackdropPalette_Restore` | read |
| $CAD6 | `Bank09_Thunk_CAD6` | `StripPalette_LoadObjectDb7F_Entry` | `StripPalette_LoadObjectDb7F_Entry` | probable |
| $CADA | `Bank09_TileRowQueue819A` | `StripPalette_LoadObjectDb7F` | `StripPalette_LoadObjectDb7F` | probable |
| $CAF4 | `Bank09_Thunk_CAF4` | `BackdropPalette_LoadObjectDb7F_Entry` | `BackdropPalette_LoadObjectDb7F_Entry` | probable |
| $CAF8 | `Bank09_TileRowQueue819C` | `BackdropPalette_LoadObjectDb7F` | `BackdropPalette_LoadObjectDb7F` | probable |
| $CB14 | `Bank09_Thunk_CB14` | `VramTileOwnersInit_Entry` | `VramTileOwnersInit_Entry` | kept |
| $CB18 | `Bank09_InitTilemapBuffer` | `VramTileOwnersInit` | `VramTileOwnersInit` | kept |
| $CB4E | `Bank09_Thunk_CB4E` | `VramTileOwnersFree_Entry` | `VramTileOwnersFree_Entry` | kept |
| $CB52 | `Bank09_FreeTilemapBuffer` | `VramTileOwnersFree` | `VramTileOwnersFree` | kept |
| $CB70 | `Bank09_AllocTileSlot` | `VramOwnerIdAlloc` | `VramOwnerIdAlloc` | kept |
| $CBAB | `Bank09_FreeTileSlot` | `VramOwnerIdFree` | `VramOwnerIdFree` | kept |
| $CBE1 | `Bank09_TextWindowRender_81C6` | `VramTilesAllocRect` | `VramTilesAllocRect` | probable |
| $CD05 | `Bank09_AllocTilemapBlock` | `VramTilesAllocRun` | `VramTilesAllocRun` | kept |
| $CD9E | `Bank09_Thunk_CD9E` | `VramTilesAlloc_Entry` | `VramTilesAlloc_Entry` | kept |
| $CDA2 | `Bank09_ResolveTilemapAddress` | `VramTilesAlloc` | `VramTilesAlloc` | kept |
| $CE24 | `Bank09_ComputeTilemapPointer` | `VramTileOwnerAddr` | `VramTileOwnerAddr` | kept |
| $CE8E | `Bank09_Thunk_CE8E` | `VramTilesFree_Entry` | `VramTilesFree_Entry` | kept |
| $CE92 | `Bank09_FreeTilemapBlock` | `VramTilesFree` | `VramTilesFree` | kept |
| $CEC1 | `Bank09_Thunk_CEC1` | `VramTilesUpload_Entry` | `VramTilesUpload_Entry` | kept |
| $CEC5 | `Bank09_UpdateTilemapRegion` | `VramTilesUpload` | `VramTilesUpload` | kept |
| $CFC1 | `Bank09_Thunk_CFC1` | `VramAddrToTile_Entry` | `VramAddrToTile_Entry` | kept |
| $CFC5 | `Bank09_TileIndexToOffset` | `VramAddrToTile` | `VramAddrToTile` | kept |
| $CFE7 | `Bank09_Thunk_CFE7` | `InitTransferQueue_Entry` | `InitTransferQueue_Entry` | kept |
| $CFEB | `Bank09_InitTransferQueue` | `InitTransferQueue` | `InitTransferQueue` | kept |
| $D02D | `Bank09_Thunk_D02D` | `FreeTransferQueueBuffers_Entry` | `FreeTransferQueueBuffers_Entry` | kept |
| $D031 | `Bank09_FreeTransferQueueBuffers` | `FreeTransferQueueBuffers` | `FreeTransferQueueBuffers` | kept |
| $D056 | `Bank09_Thunk_D056` | `AllocTransferEntry_Entry` | `AllocTransferEntry_Entry` | kept |
| $D05A | `Bank09_AllocTransferEntry` | `AllocTransferEntry` | `AllocTransferEntry` | kept |
| $D09A | `Bank09_Thunk_D09A` | `FreeTransferEntry_Entry` | `FreeTransferEntry_Entry` | probable |
| $D09E | `Bank09_ClearTransferEntryField0F` | `FreeTransferEntry` | `FreeTransferEntry` | probable |
| $D0B8 | `Bank09_Thunk_D0B8` | `CommitTransferEntry_Entry` | `CommitTransferEntry_Entry` | kept |
| $D0BC | `Bank09_CommitTransferEntry` | `CommitTransferEntry` | `CommitTransferEntry` | kept |
| $D152 | `Bank09_FlushTransferQueue` | `FlushTransferQueue` | `FlushTransferQueue` | kept |
| $D1D5 | `Bank09_Thunk_D1D5` | `ProcessTransferQueue_Entry` | `ProcessTransferQueue_Entry` | kept |
| $D1D9 | `Bank09_ProcessTransferQueue` | `ProcessTransferQueue` | `ProcessTransferQueue` | kept |
| $D211 | `Bank09_FlushTransferQueueA` | `FlushTransferQueueA` | `FlushTransferQueueA` | probable |
| $D2D2 | `Bank09_FlushTransferQueueB` | `FlushTransferQueueB` | `FlushTransferQueueB` | probable |
| $D351 | `Bank09_Thunk_D351` | `ReleaseTransferEntries_Entry` | `ReleaseTransferEntries_Entry` | kept |
| $D355 | `Bank09_ReleaseTransferEntries` | `ReleaseTransferEntries` | `ReleaseTransferEntries` | kept |
| $D3E5 | `Bank09_Thunk_D3E5` | `TransferPendingCount_Entry` | `TransferPendingCount_Entry` | kept |
| $D3E9 | `Bank09_WaitCounterDelta` | `TransferPendingCount` | `TransferPendingCount` | kept |
| $D40A | `Bank09_Thunk_D40A` | `InitSpriteWindowPool_Entry` | `InitSpriteWindowPool_Entry` | kept |
| $D40E | `Bank09_InitSpriteWindowPool` | `InitSpriteWindowPool` | `InitSpriteWindowPool` | kept |
| $D46C | `Bank09_Thunk_D46C` | `FreeSpriteWindowBuffers_Entry` | `FreeSpriteWindowBuffers_Entry` | kept |
| $D470 | `Bank09_FreeSpriteWindowBuffers` | `FreeSpriteWindowBuffers` | `FreeSpriteWindowBuffers` | kept |
| $D495 | `Bank09_AllocSpriteWindowRecord` | `AllocSpriteWindowRecord` | `AllocSpriteWindowRecord` | kept |
| $D4B5 | `Bank09_AllocNodeChain` | `SpriteWindowChainAlloc` | `SpriteWindowChainAlloc` | kept |
| $D510 | `Bank09_FreeNodeChain` | `SpriteWindowChainFree` | `SpriteWindowChainFree` | kept |
| $D542 | `Bank09_ComputeTilemapOffset` | `MapBufferRectAddr` | `MapBufferRectAddr` | kept |
| $D57F | `Bank09_ComputeRowFactor` | `SpriteCountForRect` | `SpriteCountForRect` | kept |
| $D5B0 | `Bank09_EmitTileRecordRect` | `SpriteWindowChainBuild` | `SpriteWindowChainBuild` | kept |
| $D650 | `Bank09_Thunk_D650` | `SpriteWindowOpen_Entry` | `SpriteWindowOpen_Entry` | kept |
| $D654 | `Bank09_SpriteWindowOpen` | `SpriteWindowOpen` | `SpriteWindowOpen` | kept |
| $D6F7 | `Bank09_Thunk_D6F7` | `SpriteWindowClose_Entry` | `SpriteWindowClose_Entry` | kept |
| $D6FB | `Bank09_SpriteWindowClose` | `SpriteWindowClose` | `SpriteWindowClose` | kept |
| $D733 | `Bank09_RefreshChildPositions` | `SpriteWindowChainPlace` | `SpriteWindowChainPlace` | kept |
| $D7EC | `Bank09_CommitChildChain` | `SpriteWindowChainCommit` | `SpriteWindowChainCommit` | kept |
| $D810 | `Bank09_SignExtend8To16` | `SignExtend8To16` | `SignExtend8To16` | kept |
| $D828 | `Bank09_Thunk_D828` | `SpriteWindowPlace_Entry` | `SpriteWindowPlace_Entry` | kept |
| $D82C | `Bank09_SpriteWindowSetLayout` | `SpriteWindowPlace` | `SpriteWindowPlace` | kept |
| $D8A1 | `Bank09_Thunk_D8A1` | `SpriteWindowGetSize_Entry` | `SpriteWindowGetSize_Entry` | kept |
| $D8A5 | `Bank09_SpriteWindowGetLayoutWord` | `SpriteWindowGetSize` | `SpriteWindowGetSize` | kept |
| $D8C2 | `Bank09_Thunk_D8C2` | `SpriteWindowMoveUp_Entry` | `SpriteWindowMoveUp_Entry` | probable |
| $D8C6 | `Bank09_Class7MoveUp` | `SpriteWindowMoveUp` | `SpriteWindowMoveUp` | probable |
| $D8E9 | `Bank09_Thunk_D8E9` | `SpriteWindowMoveDown_Entry` | `SpriteWindowMoveDown_Entry` | probable |
| $D8ED | `Bank09_Class7MoveRight` | `SpriteWindowMoveDown` | `SpriteWindowMoveDown` | probable |
| $D910 | `Bank09_Thunk_D910` | `SpriteWindowMoveLeft_Entry` | `SpriteWindowMoveLeft_Entry` | probable |
| $D914 | `Bank09_Class7MoveLeft` | `SpriteWindowMoveLeft` | `SpriteWindowMoveLeft` | probable |
| $D937 | `Bank09_Thunk_D937` | `SpriteWindowMoveRight_Entry` | `SpriteWindowMoveRight_Entry` | probable |
| $D93B | `Bank09_Class7MoveDown` | `SpriteWindowMoveRight` | `SpriteWindowMoveRight` | probable |
| $D95E | `Bank09_Thunk_D95E` | `InitSpritePool_Entry` | `InitSpritePool_Entry` | kept |
| $D962 | `Bank09_InitSpritePool` | `InitSpritePool` | `InitSpritePool` | kept |
| $D9D4 | `Bank09_Thunk_D9D4` | `FreeSpritePoolBuffers_Entry` | `FreeSpritePoolBuffers_Entry` | kept |
| $D9D8 | `Bank09_FreeSpritePoolBuffers` | `FreeSpritePoolBuffers` | `FreeSpritePoolBuffers` | kept |
| $D9FD | `Bank09_UpdateOamShadow` | `UpdateOamShadow` | `UpdateOamShadow` | kept |
| $DAC6 | `Bank09_FindFreeSpriteRecord` | `FindFreeSpriteRecord` | `FindFreeSpriteRecord` | kept |
| $DB2C | `Bank09_Thunk_DB2C` | `AllocSpriteRecord_Entry` | `AllocSpriteRecord_Entry` | kept |
| $DB30 | `Bank09_AllocSpriteRecord` | `AllocSpriteRecord` | `AllocSpriteRecord` | kept |
| $DB54 | `Bank09_Thunk_DB54` | `HideSpriteRecord_Entry` | `HideSpriteRecord_Entry` | kept |
| $DB58 | `Bank09_ResetSpriteRecord` | `HideSpriteRecord` | `HideSpriteRecord` | kept |
| $DB90 | `Bank09_Thunk_DB90` | `FreeSpriteRecord_Entry` | `FreeSpriteRecord_Entry` | kept |
| $DB94 | `Bank09_FreeSpriteRecord` | `FreeSpriteRecord` | `FreeSpriteRecord` | kept |
| $DBCF | `Bank09_Thunk_DBCF` | `CommitSpriteRecord_Entry` | `CommitSpriteRecord_Entry` | kept |
| $DBD3 | `Bank09_CommitSpriteRecord` | `CommitSpriteRecord` | `CommitSpriteRecord` | kept |
| $DBED | `Bank09_Thunk_DBED` | `SetSpriteAttr_Entry` | `SetSpriteAttr_Entry` | kept |
| $DBF1 | `Bank09_SetSpriteAttr` | `SetSpriteAttr` | `SetSpriteAttr` | kept |
| $DC15 | `Bank09_Thunk_DC15` | `OamBuildCopy_Entry` | `OamBuildCopy_Entry` | kept |
| $DC19 | `Bank09_UploadOamShadow` | `OamBuildCopy` | `OamBuildCopy` | kept |
| $DC71 | `Bank09_Thunk_DC71` | `RefreshAllSpriteRecords_Entry` | `RefreshAllSpriteRecords_Entry` | kept |
| $DC75 | `Bank09_RefreshAllSpriteRecords` | `RefreshAllSpriteRecords` | `RefreshAllSpriteRecords` | kept |
| $DCDF | `Bank09_CompareRecordField08` | `SpriteRecordOrderCompare` | `SpriteRecordOrderCompare` | probable |
| $DCEE | `Bank09_Thunk_DCEE` | `RebuildOamShadow_Entry` | `RebuildOamShadow_Entry` | kept |
| $DCF2 | `Bank09_RebuildOamShadow` | `RebuildOamShadow` | `RebuildOamShadow` | kept |
| $DDA1 | `Bank09_Thunk_DDA1` | `PaletteShadowInit_Entry` | `PaletteShadowInit_Entry` | kept |
| $DDA5 | `Bank09_InitSpriteOrderTable` | `PaletteShadowInit` | `PaletteShadowInit` | kept |
| $DDE7 | `Bank09_Thunk_DDE7` | `PaletteShadowFree_Entry` | `PaletteShadowFree_Entry` | kept |
| $DDEB | `Bank09_FreeSpriteOrderTable` | `PaletteShadowFree` | `PaletteShadowFree` | kept |
| $DE09 | `Bank09_Thunk_DE09` | `PaletteAlloc_Entry` | `PaletteAlloc_Entry` | read |
| $DE0D | `Bank09_AllocDisplaySlot` | `PaletteAlloc` | `PaletteAlloc` | read |
| $DE88 | `Bank09_Thunk_DE88` | `PaletteFree_Entry` | `PaletteFree_Entry` | read |
| $DE8C | `Bank09_MarkSlotUsed` | `PaletteFree` | `PaletteFree` | read |
| $DEAB | `Bank09_Thunk_DEAB` | `PaletteQueueUpload_Entry` | `PaletteQueueUpload_Entry` | read |
| $DEAF | `Bank09_QueueSlotUpload` | `PaletteQueueUpload` | `PaletteQueueUpload` | read |
| $DF00 | `Bank09_Thunk_DF00` | `PaletteUploadSlot15_Entry` | `PaletteUploadSlot15_Entry` | read |
| $DF04 | `Bank09_QueueFixedUpload` | `PaletteUploadSlot15` | `PaletteUploadSlot15` | read |
| $DF63 | `Bank09_Thunk_DF63` | `PaletteUploadMono_Entry` | `PaletteUploadMono_Entry` | read |
| $DF67 | `Bank09_WaitTimerAlloc` | `PaletteUploadMono` | `PaletteUploadMono` | read |
| $DFB5 | `Bank09_Thunk_DFB5` | `PaletteRotate_Entry` | `PaletteRotate_Entry` | read |
| $DFB9 | `Bank09_TileRowShiftBuffer` | `PaletteRotate` | `PaletteRotate` | read |
| $DFF2 | `Bank09_Thunk_DFF2` | `PaletteIndexOf_Entry` | `PaletteIndexOf_Entry` | read |
| $DFF6 | `Bank09_ComputeSlotIndex` | `PaletteIndexOf` | `PaletteIndexOf` | read |
| $E01C | `Bank09_Thunk_E01C` | `PaletteSave_Entry` | `PaletteSave_Entry` | read |
| $E020 | `Bank09_TileRowSaveBackup` | `PaletteSave` | `PaletteSave` | read |
| $E046 | `Bank09_Thunk_E046` | `PaletteRestore_Entry` | `PaletteRestore_Entry` | read |
| $E04A | `Bank09_TileRowRestoreBackup` | `PaletteRestore` | `PaletteRestore` | read |
| $E071 | `Bank09_Thunk_E071` | `InitDisplayObjectPool_Entry` | `InitDisplayObjectPool_Entry` | kept |
| $E075 | `Bank09_InitDisplayObjectPool` | `InitDisplayObjectPool` | `InitDisplayObjectPool` | kept |
| $E0A2 | `Bank09_Thunk_E0A2` | `FreeDisplayObjectPool_Entry` | `FreeDisplayObjectPool_Entry` | kept |
| $E0A6 | `Bank09_FreeDisplayObjectPool` | `FreeDisplayObjectPool` | `FreeDisplayObjectPool` | kept |
| $E0C4 | `Bank09_AllocDisplayObject` | `AllocDisplayObject` | `AllocDisplayObject` | kept |
| $E128 | `Bank09_GetChildSpriteRecord` | `GetChildSpriteRecord` | `GetChildSpriteRecord` | kept |
| $E144 | `Bank09_ComputePaletteAddress` | `SpriteLayoutAddress` | `SpriteLayoutAddress` | kept |
| $E1BF | `Bank09_QueuePaletteUpload` | `SheetTileCopy` | `SheetTileCopy` | kept |
| $E204 | `Bank09_ComputePaletteSlot` | `FieldSpriteSheetPointer` | `FieldSpriteSheetPointer` | read (was ComputePaletteSlot until 2026-12-26) |
| $E253 | `Bank09_BuildDisplayObject` | `DisplayFrameBuild` | `DisplayFrameBuild` | kept |
| $E323 | `Bank09_BuildDisplayObjectPair` | `DisplayFramePairBuild` | `DisplayFramePairBuild` | kept |
| $E373 | `Bank09_Thunk_E373` | `ObjectPaletteCopy_Entry` | `ObjectPaletteCopy_Entry` | kept |
| $E377 | `Bank09_UploadDescriptorToVram` | `ObjectPaletteCopy` | `ObjectPaletteCopy` | kept |
| $E3DD | `Bank09_QueueDescriptorUpload` | `ObjectPaletteLoad` | `ObjectPaletteLoad` | kept |
| $E406 | `Bank09_Thunk_E406` | `CreateDisplayObject_Entry` | `CreateDisplayObject_Entry` | kept |
| $E40A | `Bank09_CreateDisplayObject` | `CreateDisplayObject` | `CreateDisplayObject` | kept |
| $E47C | `Bank09_Thunk_E47C` | `DisplayObjectReload_Entry` | `DisplayObjectReload_Entry` | probable |
| $E480 | `Bank09_Class2Enter` | `DisplayObjectReload` | `DisplayObjectReload` | probable |
| $E540 | `Bank09_ResetChildSprites` | `ResetChildSprites` | `ResetChildSprites` | kept |
| $E571 | `Bank09_RenderChildSprites` | `RenderChildSprites` | `RenderChildSprites` | kept |
| $E653 | `Bank09_CommitChildSprites` | `CommitChildSprites` | `CommitChildSprites` | kept |
| $E67A | `Bank09_SetChildSpriteAttr` | `SetChildSpriteAttr` | `SetChildSpriteAttr` | kept |
| $E6A8 | `Bank09_SetChildField` | `SetChildSpritePalette` | `SetChildSpritePalette` | kept |
| $E6CE | `Bank09_SetChildFieldB` | `SetChildSpriteTiles` | `SetChildSpriteTiles` | probable |
| $E72A | `Bank09_Thunk_E72A` | `RebuildDisplayObjectPair_Entry` | `RebuildDisplayObjectPair_Entry` | kept |
| $E72E | `Bank09_RebuildDisplayObjectPair` | `RebuildDisplayObjectPair` | `RebuildDisplayObjectPair` | kept |
| $E7A9 | `Bank09_Thunk_E7A9` | `UpdateDisplayObject_Entry` | `UpdateDisplayObject_Entry` | kept |
| $E7AD | `Bank09_UpdateDisplayObject` | `UpdateDisplayObject` | `UpdateDisplayObject` | kept |
| $E818 | `Bank09_Thunk_E818` | `RenderDisplayObject_Entry` | `RenderDisplayObject_Entry` | kept |
| $E81C | `Bank09_RenderDisplayObject` | `RenderDisplayObject` | `RenderDisplayObject` | kept |
| $E83E | `Bank09_Thunk_E83E` | `SetDisplayObjectAttr_Entry` | `SetDisplayObjectAttr_Entry` | kept |
| $E842 | `Bank09_SetDisplayObjectAttr` | `SetDisplayObjectAttr` | `SetDisplayObjectAttr` | kept |
| $E863 | `Bank09_Thunk_E863` | `FreeDisplayObject_Entry` | `FreeDisplayObject_Entry` | kept |
| $E867 | `Bank09_FreeDisplayObject` | `FreeDisplayObject` | `FreeDisplayObject` | kept |
| $E8C4 | `Bank09_Thunk_E8C4` | `DisplayObjectUnload_Entry` | `DisplayObjectUnload_Entry` | kept |
| $E8C8 | `Bank09_DestroyDisplayObject` | `DisplayObjectUnload` | `DisplayObjectUnload` | kept |
| $E939 | `Bank09_Thunk_E939` | `FindDisplayObject_Entry` | `FindDisplayObject_Entry` | kept |
| $E93D | `Bank09_FindDisplayObject` | `FindDisplayObject` | `FindDisplayObject` | kept |
| $E976 | `Bank09_Thunk_E976` | `DisplayFrameShownRebuild_Entry` | `DisplayFrameShownRebuild_Entry` | probable |
| $E97A | `Bank09_PaletteB` | `DisplayFrameShownRebuild` | `DisplayFrameShownRebuild` | probable |
| $E9BE | `Bank09_Thunk_E9BE` | `ObjectSpriteRebuild_Entry` | `ObjectSpriteRebuild_Entry` | probable |
| $E9C2 | `Bank09_PaletteA` | `ObjectSpriteRebuild` | `ObjectSpriteRebuild` | probable |
| $E9FF | `Bank09_Thunk_E9FF` | `DisplayObjectPoseSet_Entry` | `DisplayObjectPoseSet_Entry` | probable |
| $EA03 | `Bank09_Class2AssignLinkIndex` | `DisplayObjectPoseSet` | `DisplayObjectPoseSet` | probable |
| $EA62 | `Bank09_Thunk_EA62` | `DisplayObjectPoseShow_Entry` | `DisplayObjectPoseShow_Entry` | kept |
| $EA66 | `Bank09_LinkSpriteFirstPass` | `DisplayObjectPoseShow` | `DisplayObjectPoseShow` | kept |
| $EAB3 | `Bank09_Thunk_EAB3` | `DisplayObjectPoseShowB_Entry` | `DisplayObjectPoseShowB_Entry` | kept |
| $EAB7 | `Bank09_LinkSpriteSecondPass` | `DisplayObjectPoseShowB` | `DisplayObjectPoseShowB` | kept |
| $EAF1 | `Bank09_Thunk_EAF1` | `ActorRowForward_Entry` | `ActorRowForward_Entry` | kept |
| $EAF5 | `Bank09_DecrementObjectCounter` | `ActorRowForward` | `ActorRowForward` | kept |
| $EB19 | `Bank09_Thunk_EB19` | `ActorRowBack_Entry` | `ActorRowBack_Entry` | kept |
| $EB1D | `Bank09_IncrementObjectCounter` | `ActorRowBack` | `ActorRowBack` | kept |
| $EB41 | `Bank09_Thunk_EB41` | `Class2MoveUp_Entry` | `Class2MoveUp_Entry` | probable |
| $EB45 | `Bank09_Class2MoveUp` | `Class2MoveUp` | `Class2MoveUp` | probable |
| $EB6B | `Bank09_Thunk_EB6B` | `Class2MoveDown_Entry` | `Class2MoveDown_Entry` | probable |
| $EB6F | `Bank09_Class2MoveRight` | `Class2MoveDown` | `Class2MoveDown` | probable |
| $EB95 | `Bank09_Thunk_EB95` | `Class2MoveLeft_Entry` | `Class2MoveLeft_Entry` | probable |
| $EB99 | `Bank09_Class2MoveLeft` | `Class2MoveLeft` | `Class2MoveLeft` | probable |
| $EBBF | `Bank09_Thunk_EBBF` | `Class2MoveRight_Entry` | `Class2MoveRight_Entry` | probable |
| $EBC3 | `Bank09_Class2MoveDown` | `Class2MoveRight` | `Class2MoveRight` | probable |
| $EBE9 | `Bank09_SignExtendByteToX` | `SignExtendByteToX` | `SignExtendByteToX` | kept |
| $EC02 | `Bank09_Thunk_EC02` | `AddSignedPositionPair_Entry` | `AddSignedPositionPair_Entry` | kept |
| $EC06 | `Bank09_AddSignedPositionPair` | `AddSignedPositionPair` | `AddSignedPositionPair` | kept |
| $EC37 | `Bank09_Thunk_EC37` | `SetPositionPairBytes_Entry` | `SetPositionPairBytes_Entry` | kept |
| $EC3B | `Bank09_SetPositionPairBytes` | `SetPositionPairBytes` | `SetPositionPairBytes` | kept |
| $EC6A | `Bank09_Thunk_EC6A` | `AddPosXSetPosYBytes_Entry` | `AddPosXSetPosYBytes_Entry` | kept |
| $EC6E | `Bank09_AddPosXSetPosYBytes` | `AddPosXSetPosYBytes` | `AddPosXSetPosYBytes` | kept |
| $EC9E | `Bank09_Thunk_EC9E` | `SetPosXAddPosYBytes_Entry` | `SetPosXAddPosYBytes_Entry` | kept |
| $ECA2 | `Bank09_SetPosXAddPosYBytes` | `SetPosXAddPosYBytes` | `SetPosXAddPosYBytes` | kept |
| $ECD1 | `Bank09_Thunk_ECD1` | `DisplayObjectStepToward_Entry` | `DisplayObjectStepToward_Entry` | kept |
| $ECD5 | `Bank09_AnimationTick` | `DisplayObjectStepToward` | `DisplayObjectStepToward` | kept |
| $EE62 | `Bank09_Thunk_EE62` | `DisplayObjectLookSet_Entry` | `DisplayObjectLookSet_Entry` | kept |
| $EE66 | `Bank09_TwoPhasePaletteOpFirstPass` | `DisplayObjectLookSet` | `DisplayObjectLookSet` | kept |
| $EE9C | `Bank09_Thunk_EE9C` | `DisplayObjectLookRestore_Entry` | `DisplayObjectLookRestore_Entry` | kept |
| $EEA0 | `Bank09_TwoPhasePaletteOpBFirstPass` | `DisplayObjectLookRestore` | `DisplayObjectLookRestore` | kept |
| $EED4 | `Bank09_TransferToVram` | `MemCopyChunked` | `MemCopyChunked` | kept |
| $EF4E | `Bank09_Thunk_EF4E` | `BattleUnitsInit_Entry` | `BattleUnitsInit_Entry` | kept |
| $EF52 | `Bank09_InitTileBuffer` | `BattleUnitsInit` | `BattleUnitsInit` | kept |
| $EFA2 | `Bank09_AllocTileBufferSlot` | `BattleUnitAlloc` | `BattleUnitAlloc` | kept |
| $EFD4 | `Bank09_Thunk_EFD4` | `BattleUnitGridPlace_Entry` | `BattleUnitGridPlace_Entry` | kept |
| $EFD8 | `Bank09_SetObjectBounds` | `BattleUnitGridPlace` | `BattleUnitGridPlace` | kept |
| $F030 | `Bank09_UploadObjectTileRow` | `BattleUnitFromParty` | `BattleUnitFromParty` | kept |
| $F085 | `Bank09_LookupObjectTile` | `MonsterWeaponListAddress` | `MonsterWeaponListAddress` | kept |
| $F0CE | `Bank09_UploadObjectTiles` | `MonsterWeaponsSet` | `MonsterWeaponsSet` | kept |
| $F128 | `Bank09_ComputeObjectTileAddress` | `MonsterMagicListAddress` | `MonsterMagicListAddress` | kept |
| $F15D | `Bank09_CopyObjectTileData` | `MonsterMagicSet` | `MonsterMagicSet` | kept |
| $F1ED | `Bank09_ComputeObjectVramAddress` | `MonsterHpRoll` | `MonsterHpRoll` | kept |
| $F241 | `Bank09_UploadObjectPalette` | `MonsterStatsCopy` | `MonsterStatsCopy` | kept |
| $F299 | `Bank09_UploadObjectDescriptor` | `MonsterNameCopy` | `MonsterNameCopy` | kept |
| $F2DF | `Bank09_Thunk_F2DF` | `BattleUnitPlaceInWindow_Entry` | `BattleUnitPlaceInWindow_Entry` | kept |
| $F2E3 | `Bank09_ComputeObjectBounds` | `BattleUnitPlaceInWindow` | `BattleUnitPlaceInWindow` | kept |
| $F33A | `Bank09_BuildTileObject` | `BattleUnitFromMonster` | `BattleUnitFromMonster` | kept |
| $F3C2 | `Bank09_Thunk_F3C2` | `BattleUnitCreate_Entry` | `BattleUnitCreate_Entry` | kept |
| $F3C6 | `Bank09_CreateObject` | `BattleUnitCreate` | `BattleUnitCreate` | kept |
| $F3E9 | `Bank09_Thunk_F3E9` | `BattleUnitHpClear_Entry` | `BattleUnitHpClear_Entry` | kept |
| $F3ED | `Bank09_ClearObjectFields` | `BattleUnitHpClear` | `BattleUnitHpClear` | kept |
| $F40C | `Bank09_Thunk_F40C` | `BattleUnitGetField0A_Entry` | `BattleUnitGetField0A_Entry` | probable |
| $F410 | `Bank09_GetObjectField0A` | `BattleUnitGetField0A` | `BattleUnitGetField0A` | probable |
| $F42A | `Bank09_Thunk_F42A` | `BattleUnitGetHp_Entry` | `BattleUnitGetHp_Entry` | probable |
| $F42E | `Bank09_GetObjectField0E` | `BattleUnitGetHp` | `BattleUnitGetHp` | probable |
| $F449 | `Bank09_Thunk_F449` | `PartyFormationRead_Entry` | `PartyFormationRead_Entry` | kept |
| $F44D | `Bank09_ReadBank10Table` | `PartyFormationRead` | `PartyFormationRead` | kept |
| $F470 | `Bank09_Thunk_F470` | `BattleUnitGetGridPlace_Entry` | `BattleUnitGetGridPlace_Entry` | kept |
| $F474 | `Bank09_ReadNodeWord6C` | `BattleUnitGetGridPlace` | `BattleUnitGetGridPlace` | kept |
| $F492 | `Bank09_Thunk_F492` | `BattleUnitGetGridRect_Entry` | `BattleUnitGetGridRect_Entry` | kept |
| $F496 | `Bank09_GetObjectBounds` | `BattleUnitGetGridRect` | `BattleUnitGetGridRect` | kept |
| $F4C7 | `Bank09_Thunk_F4C7` | `BattleUnitAddress_Entry` | `BattleUnitAddress_Entry` | kept |
| $F4CB | `Bank09_GetTileBufferSlot` | `BattleUnitAddress` | `BattleUnitAddress` | kept |
| $F4ED | `Bank09_Thunk_F4ED` | `BattleUnitPlaceAdd_Entry` | `BattleUnitPlaceAdd_Entry` | kept |
| $F4F1 | `Bank09_AdjustObjectField70` | `BattleUnitPlaceAdd` | `BattleUnitPlaceAdd` | kept |
| $F513 | `Bank09_Thunk_F513` | `SpawnTableLookup_Entry` | `SpawnTableLookup_Entry` | kept |
| $F517 | `Bank09_SpawnTableLookup` | `SpawnTableLookup` | `SpawnTableLookup` | kept |
| $F53C | `Bank09_Thunk_F53C` | `BattleUnitGetStatus_Entry` | `BattleUnitGetStatus_Entry` | probable |
| $F540 | `Bank09_GetObjectField0C` | `BattleUnitGetStatus` | `BattleUnitGetStatus` | probable |
| $F55D | `Bank09_Thunk_F55D` | `BattleUnit0GetMonster_Entry` | `BattleUnit0GetMonster_Entry` | probable |
| $F561 | `Bank09_BattleUnit0GetField0A` | `BattleUnit0GetMonster` | `BattleUnit0GetMonster` | probable |

### Not renamed

The other 458 routines have only a generic name in the original (`BankNN_Routine_XXXX`). They get the neutral name `sub_BBAAAA` until someone reads them. Local labels in this repository already carry the file offset, so nothing is lost.

- Bank $00 (174): 8012 8015 801B 818A 82BF 8413 842F 845F 8488 8652 8797 885A 8860 8888 8B40 8C3A 8C6D 8DD9 8DE8 8E06 8E39 9300 930E 9337 9349 935E 938A 93C9 93E9 93FF 9416 9424 9432 95BB 9614 9668 984C 9932 99CD 99F5 9A0C 9A19 9C52 9CE7 9F42 9F47 9FB4 A172 A356 A3EF A405 A544 A54E A57A A582 A5D3 A8F7 AAC2 B1D0 B1F5 B256 B279 B288 B292 B29A B613 B651 B6D1 B773 B7D2 B947 BC46 BC4E BCD2 BCE3 BCF5 BD14 BD4F BD5D BDD2 BE61 BE68 BE6F BE79 BE81 BE8E BEDC BEF8 BF22 BF36 C0A4 C0D8 C1B5 C1CF C1E9 C1FD C20F C728 C9E9 CA0B CA35 CA5C CA74 CAF7 CCA9 CCBB CCFF CD50 CD7E CDCB CE48 CEB9 CEE2 CFB6 CFD0 D00D D01F D0AF D0CD D171 D416 D4D8 D515 D605 D628 D651 D66B D686 D797 D7A3 D7C6 D7D8 D7E3 D854 D8BE D8DA D910 D963 D9D1 D9E5 DAE6 DB72 DB90 DC4A DD23 E106 E11A E15C E1F4 E776 E7CE E7DB E83A E8B8 E8EA E972 E9B1 E9C7 E9F6 EA19 EA53 EA95 EAA6 EABD EAF8 EB18 EB35 EB6F EBAB EBB9 EBC6 EBDE ECA1 ECB8
- Bank $01 (105): 8060 81B4 81CE 81DE 81F7 8210 823B 860B 865A 8756 875D 8764 8929 8970 89B7 89FE 8C6F 8C9B 8E63 8E7E 8E8C 8FDC 9122 913A 9152 916A 9182 928D 92A7 92E8 9318 9354 939B 94CC 94EE 9531 95CD 95FE 9635 9645 978C 97EE 980D 9824 987F 98A6 9902 99CB A08D A08F A8DF A943 A968 A970 A978 A980 A988 A994 A9A0 A9AC A9EB AB06 B0AF B0D7 B114 B1EF B217 B252 B6B1 B6C7 BE60 CF22 CF85 CFAC D065 D1A3 D238 D27D D8AA DA41 DB38 DB79 DBBA DBFB DC3C DD96 DEF0 DF18 E414 E56E E6C8 E6EB EC4D ECC5 ED01 ED54 EF79 EF93 F18B F1B4 F242 F2A7 F2E5 F31D F329
- Bank $02 (140): 8060 8085 8119 81B2 81CC 841E 8443 8492 84E2 8552 85E8 8650 8698 86DF 8712 874A 8776 87AE 87F4 883A 88A0 88C4 891B AAC2 AB07 ABB1 AC04 AC5E ACA3 AD09 AD56 AD8B AE10 AE58 AE8C AEBC AF42 AF74 AFCB B054 B1BB B227 B25B B2FB B340 B3A8 B420 B488 B4FE B59A B5F2 B615 B674 B68D B745 B7E0 B801 B82A B88E B8C0 B8ED B9F9 BA4F BAFA BB78 BC1C BC51 BCA5 BD02 BD3E BD63 BD88 BF5F C066 C140 C1E0 C262 C27D C2B3 C2D2 C31B C41B C459 C4A1 C4C4 C5CD C5F8 C6A5 C7AA C7CB C7EC C8EC C96A CB90 CC02 CCDC CCFB CD97 CEF1 D03F D206 D2C3 D392 D440 D4C7 D53F D650 D68A D6EA D74A D7AF DC57 DD0B DD34 DD86 DDE3 DE39 DE6F DF10 DF56 E00C E05E E099 E18E E252 E271 E28B E2CE E353 E3FA E895 E91C E957 E973 E9FA EA2C EA58 EADD F197 F2E9
- Bank $03 (39): 8015 834B 8362 878D 87B0 87C6 8813 8CE8 8CF4 8D00 8ED1 90D4 92C6 92E6 9304 9330 93F5 9487 95CB 964F 9688 96EF 971F 97AA 97D3 9BC3 9BE1 9C1B 9C21 9C27 9C2E 9C5D 9C8D 9CD7 9D89 9DC0 9DE0 B8A3 B8EE
