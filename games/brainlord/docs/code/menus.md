# Menus and windows

Part of [How the program works](README.md).

The three parts of a menu in the listing (places, texts, handlers) are described in [text.md](text.md#menus). This page is about the code.

## Slots

A menu is not in the object lists. It runs in one of the eight fixed slots from `$0480`, `$80` bytes apart, and a menu opened from another one takes the next slot. The slots before the open one stay as they are.

| Offset | Meaning |
|---|---|
| +`$30` | window record, 3 bytes |
| +`$33` | answer of the menu opened from here: 0 = went back, 2 = this menu ends too, 4 = as set by `MenuLeave4` |
| +`$3A` | lines, 3 bytes |
| +`$3D` | handlers of the lines, 3 bytes |

In the listing these fields have the names of the first menu slot, `$0480` (`$D_menu_answer, X` is +`$33`).

## Routines

| Routine | When it runs, what it does |
|---|---|
| `MenuFieldWatch` | every frame in the field: opens the main menu when Start is held (not at 0 HP, during a pause, in the arena or right after a fade-in) and starts the talk text of the player |
| `MenuInit` | first step of every menu: takes the window, lines and handlers from `$82`, `$85`, `$88` |
| `WindowOpen`, `WindowSaveBehind` | keep the tiles behind the window (+`$30`) and draw the frame |
| `MenuDrawItems` | draws the lines (+`$3A`) |
| `WindowUpload` | sends the window to video memory, from the middle out |
| `MenuDrawCursor` | the blinking cursor in front of the lines |
| `MenuInput`, `MenuListInput` | up, down and Enter in a fixed list, or in one that scrolls |
| `MenuChildOpen` | sound 1, then the handler of the line picked opens its menu in the next slot |
| `MenuMainInput` | the main menu; cancel closes it and goes back to the field (`MenuMainCloseResume`) |
| `MenuListInputDebug`, `MenuItemsDebugCheck` | list input of the main menu, with the way into the debug menu (below) |
| `WindowClose` | puts back the tiles behind the window |
| `MenuBack`, `MenuLeave2`, `MenuLeave4` | end the menu and set the answer of the one before to 0, 2 or 4 |

## Life of a menu

1. The handler loads the window (`$82`), the lines (`$85`) and the handlers (`$88`) and calls `MenuInit`.
2. `WindowOpen` keeps the tiles behind the window (`WindowSaveBehind`) and draws the frame into the copy of the tilemap at `$7E:A000`. `MenuDrawItems` adds the lines, `WindowUpload` sends the window to video memory from the middle out.
3. Each frame `MenuInput` (or `MenuListInput` for a list that scrolls) reads the buttons; Enter runs the handler of the line.
4. `WindowClose` puts the tiles back. `MenuBack` returns to the menu before, `MenuLeave2` closes that one as well.

## The field menu

| Line | Routine | Block |
|---|---|---|
| Status | `MenuStatus` | `menu_status` |
| Items | `MenuItems`: equip or use, copy (`MenuItemMove`, `MenuItemSwap`), discard (`MenuItemDiscard`) | `menu_items` |
| Magic | `MenuMagic` | `menu_main` |
| Config | `MenuConfig`: message speed and buttons (`config_menu`); JP has a third line for stereo or mono, whose routine is still in the US ROM but unreachable ([us-jp-differences.md](../us-jp-differences.md)) | `menu_main` |
| Return | `MenuReturn`: enters the current map entry again | `menu_main` |

Using an item goes through `item_use_table`, one routine per item id.

The debug menu is described in [text.md](text.md#menus). It is the sixth handler of the main menu (`DebugMenu`), which has only five lines. `MenuMainInput` reads the buttons through `MenuListInputDebug`, and `MenuItemsDebugCheck` jumps to that handler when `debug_unlocked` (`$01B8`) is `$56`, the menu is the first one and Select is held. The routine that would set `$56`, `DebugFrameInput` (Select pressed with Start and Select held), is never called. The only other way the byte changes is loading a save file, which takes it from file offset +`$0E` ([saving.md](saving.md#files)). So in the released game the debug menu opens only from a save file with `$56` there. Confirmed in Mesen2 on 2026-12-25: with `$56` written to `$01B8` in the first town, Start then Select held opens the debug menu (Warp, Escape, Flag, Items, Level, Slow, Time, Set, Task, Sound); without it the main menu stays alone.

## See also

- [text.md](text.md#menus): places, texts and handlers of a menu
- [items.md](items.md): what the item menus show
- [saving.md](saving.md): the save menu
