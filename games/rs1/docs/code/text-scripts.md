# Text scripts

[RS1 code](README.md). The interpreter that shows dialogue and runs the menus and many screens of the game: a text stream mixes characters with commands that open windows, wait for buttons, test flags, change the inventory and start field commands.

Blocks: text_script_engine, text_script_dispatch, text_glyph_draw, message_window, window_hdma, text_cmd_flow, text_cmd_wait_clear, text_cmd_cursor_boxes, text_cmd_numbers, text_cmd_character_info, text_cmd_flags_inventory, text_cmd_spell_params, text_cmd_window_colour, flag_nibbles_and_names, and the menu blocks that hold text commands (menu_choice, item_menu, formation_screen, party_roster, screen_setup, name_entry_screen).

## Overview

A text stream is a byte string in the command pools of banks $1A to $1C, found by its number through command_pool_index_1a1b. System streams have their own index, system_stream_index at $00:F000: 108 offsets from system_streams ($00:F100, block system_text_streams), so 107 streams, typed PoolString like the pools. RunTextStream takes a stream number in X: below $0400 it is a stream of the current pool; $0400 and up is system stream (X & $3FF), and $0400 itself is system stream 7. The field runs streams for its commands of kinds 0 to 3 (FieldCmd_Kind0to3, stream $15FA), for the Y button ($0400, the field menu) and for the Start button ($040C, a balloon that spells PAUSE); the title starts the game with system streams 9 and $0A (GameStartContinue, GameStartNew).

TextStreamRun reads one byte at a time:

```mermaid
flowchart LR
  Byte[Next byte] -->|below $04| Goto[GOTO another stream]
  Byte -->|$04-$0F| Field[Field command, RunFieldCommand_Far]
  Byte -->|$10-$4B| Cmd[text_command_handlers]
  Cmd -->|$40| Sys[TextCmd_Sys: next byte indexes text_sys_handlers]
  Byte -->|$3F, $4C and up| Char[TextPutChar]
  Char --> Layer[Text layer at $7F:0B48]
  Layer -->|TextLayerUpload, next frame| Vram[VRAM $5000]
```

Characters go into a text layer in RAM, which is sent to VRAM at the next frame. Windows are not tiles: their edges are rows of an HDMA table at $7F:0000 that sets the window registers, so opening or closing a window (WindowOpen, WindowClose) only rewrites that table. BG3, the text layer, is scrolled by a second HDMA (window_hdma) so that the text lines up inside its window.

Streams nest: TextCmd_Call ($1B) runs another stream one level deeper, and the end of a nested stream returns to its caller (TextStreamLevelEnd). Each level keeps a pointer and an end address in 8 bytes at $9C.

## Routines

| Routine | Block | What it does |
|---|---|---|
| RunTextStream | text_script_engine | Runs stream X; picks the pool or the system streams by the range of X |
| TextStreamOpen | text_script_engine | Opens a stream at the current nesting level; TextStreamPointerSet finds it in its index |
| TextStreamRun | text_script_engine | The interpreter loop: commands to their handlers, characters to TextPutChar |
| TextCmd_Field | text_script_dispatch | Bytes below $10: GOTO for $00-$03, field command for $04-$0F |
| TextCmd_Sys | text_script_dispatch | Command $40: the next byte picks one of 122 system commands in text_sys_handlers |
| TextPutChar | text_glyph_draw | Prints a character, scrolls a full window, waits the glyph delay $16BC |
| TextGlyphWrite | text_glyph_draw | Writes the tiles of a character; kanji take 2x2 tiles, a marked kana also a tile above |
| TextLayerUpload | text_glyph_draw | Queues the text layer for DMA to VRAM at the next frame |
| TextNewLine | text_cmd_wait_clear | Next line; scrolls the window when the last row is reached |
| WindowOpen | message_window | Opens window $8C (0 top, 1 bottom) in the style from window_layouts |
| WindowClose, CloseAllWindows | message_window | Empties the window's rows in the HDMA table |
| TextEndWait | text_script_engine | End of a stream: waits for a button while a window is open, then closes the windows |

## Characters

A byte from $4C up is a character. $3F does not print: it marks the next byte as a kanji index, and the kanji is drawn from 2x2 tiles at $100 + 4 x index. Kana with a voicing mark take a second tile in the row above (TextGlyphWrite). The two string types of the map, PoolString for the pools and NameString for names, have the same characters from $4C up (since r615, after NameString $F2-$FD were set from the font bank15_tiles_efc0: ュ ョ Ｈ Ｐ ゛ 。 ー ‥ ！ ？ ／ ： （ ） and a blank at $FE). Their kanji dictionaries are one since r619: both draw a kanji from the tiles $100 + 4 x index of bank15_tiles_d7c0. NameString has no commands; text that PRINT_TEXT prints from RAM, like shop_descriptions, is PoolString.

## Commands

The command bytes $10 to $4B are listed in text_command_handlers. The groups below follow the handler names; for handlers without a note the meaning is inferred from the name:

- **Windows and timing:** $10/$11 top and bottom window, $12 wait for a button, $13 balloon, $14 pause, $15 close, $46 timed wait, $45 dialog frame.
- **Flow:** $1A end, $1B call, $19 branch on the last choice, $1C call by choice, $3D call by flag, $28/$3A skip by flags.
- **Menus:** $17 menu, $18 choice, $34 scrolling menu, $35-$38 and $3C keep, push, pop and set the choice. The menu code is in menu_choice.
- **Values and names:** $1D/$32/$33 numbers, $2C party member name, $2D item name, $29-$2B set, raise and lower a flag, $1F set a variable, $47 poke.
- **Cursor and boxes:** $22-$26 move the cursor, $20/$41 draw and clear a box, $49/$4A move to a place.

The system commands after $40 cover what needs more than a byte: inventory and equipment (TextSys_Equip, TextSys_StoreItem), party changes (TextSys_Join, TextSys_Leave), screens (TextSys_MenuScreenOn, TextSys_WorldMap, TextSys_Save, TextSys_Load), the battle menu (TextSys_BattleMenu, $30) and two scenes (TextSys_Scene1, $6F, before the last battle; TextSys_SceneEnding).

## See also

- [README.md](README.md) for how text streams connect to the field and the title.
- [blocks.md](blocks.md), section system/text, for the ranges of these blocks.
- The text command names and their old names: [name-mapping.md](../name-mapping.md).
