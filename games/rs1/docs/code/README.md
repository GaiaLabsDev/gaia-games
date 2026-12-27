# RS1 code

Romancing SaGa (Japan, revision 1) is a 1 MB LoROM game. This folder explains how its code works, one page per system. For each block's range and note see [blocks.md](blocks.md); for RAM see [ram-map.md](../ram/ram-map.md). Claims on these pages are read from the code (confirmed) unless they say inferred or open.

## The systems

| System | Page | Blocks |
|---|---|---|
| Text scripts: the interpreter behind dialogue, menus and many screens | [text-scripts.md](text-scripts.md) | text_script_engine, text_script_dispatch, text_glyph_draw, message_window, window_hdma, the `text_cmd_*` blocks |
| Main loop, boot, NMI and IRQ | [main-loop.md](main-loop.md) | engine_boot, engine_vblank_nmi, engine_frame_wait, engine_joypad, engine_ppu_setup, scene_launch, field_main_loop |
| Event scripts | [event-scripts.md](event-scripts.md) | event_interpreter, event_expressions, event_scripts |
| Menus | [menus.md](menus.md) | menu_choice, item_menu, formation_screen, party_roster, screen_setup, name_entry_screen |
| Field | [field.md](field.md) | the `system/field` code blocks |
| Battle menus | [battle-menus.md](battle-menus.md) | battle_command_menu, battle_spell_menu, battle_target_select |
| Display engine (banks $02 and $09) | [display-engine.md](display-engine.md) | the `system/display_objects` code blocks, runtime_library |
| Sound | [sound.md](sound.md) | audio_service |
| Saving | [saving.md](saving.md) | save_slots |
| Opening, title and ending | [opening-ending.md](opening-ending.md) | opening_scenes, title_screen, ending_scenes, ending_screen |
| Compression: what is packed and how | [compression.md](compression.md) | world_map_decoder, BackdropMapExpand |

## Banks

| Bank | Holds |
|---|---|
| $00 | Boot, NMI, the frame wait, text scripts, menus, event interpreter, battle menus, world map decoder and map screen |
| $01 | The field: walking, map building, NPCs, field commands and screen effects |
| $02 | The display engine, part 1 (compiled C): display scripts and their ops, formation grid, actor slots, sprite canvas |
| $03 | Title, opening and ending |
| $04 | Sound (audio_service) |
| $09 | The display engine, part 2 (compiled C): sprites, palettes, windows, transfer queue, scroll |
| $0A-$1F | Data: graphics, palettes, map streams ($16-$17), text pools ($1A-$1C), event scripts ($1D), tables ($1E) |

The main code runs with D = $1200 and DB = $00; the bank $01 field code with D = $1800. The display engine of banks $02 and $09 runs with DB = $7F and its own direct page, the stack frame of each routine. Its variables live at $7F:8020 and up ([ram-map.md](../ram/ram-map.md), "Display engine RAM").

## How the systems connect

The title starts the game through a system text stream (GameStartContinue: stream 9, the continue menu; its second entry GameStartNew: stream $0A, a new game). From then on the field main loop runs each frame. Field commands ($15F0) start text streams, events and map changes. A text stream can run field commands (bytes $04-$0F) and system commands that open menus, the world map, save and load, and the battle menus. Event scripts call into the display engine with `ev_call` (DisplayStart, DisplayQueueRun, FormationStepRun).

## Other pages

- [blocks.md](blocks.md): every block by scene, with range and note.
- [unknown-data.md](unknown-data.md): data with no reader found yet.
- [unreached.md](unreached.md): routines and scripts that nothing in the ROM reaches.
- [file-notes.md](file-notes.md): notes on the asset files.
