# Saving

Part of [How the program works](README.md).

Code: `save_data` and `save_menu` (`$D4:0000` and up), `return_points`.

## Files

Two files, each stored twice, 2,048 bytes per copy:

| Copy | Address |
|---|---|
| file 1 | `$30:7000` |
| file 2 | `$30:7800` |
| file 1, second copy | `$30:6000` |
| file 2, second copy | `$30:6800` |

| Offset | Size | Content |
|---|---|---|
| +`$00` | 6 | mark `brain0` |
| +`$06` | 2 | `us` when the file is in use, 0 when it is empty |
| +`$08` | 2 | checksum: the sum of all words from here to the end is 0 |
| +`$0A` | 3 | play time: ticks, minutes, hours |
| +`$0E` | 1 | `debug_unlocked`: `$56` lets the debug menu open ([menus.md](menus.md#the-field-menu)) |
| +`$0F` | 1 | return point |
| +`$10` | 4 | state of the random numbers |
| +`$14` | 10 | name |
| +`$20` | 3 | gold |
| +`$2A` | 5 | button settings |
| +`$30` | 1 | message speed |
| +`$40` | 288 | jade records |
| +`$160` | 128 | event flags |
| +`$1E0` | 384 | the player's slot, magic, items and their counts (`$0880`–`$09FF`) |

`SaveGame` sets the flag 640 + return point, which the Warp Gate uses, and writes the second copy first, then the first.

## Checks

The save menu calls `SaveFileCheck` for both files. `SaveCopyCheck` tests one copy:

- Three or more letters of the mark differ: the memory was never used. It gets the mark and counts as an empty, good file.
- One or two letters differ, +`$06` holds something else, or the sum is not 0: the copy is damaged and is emptied.

If the first copy is damaged and the second one is good, the second is copied over the first.

## Defeat and loading

`SaveLoad` takes the file back into memory and enters the map entry of the return point (`return_point_table`, 65 records). `PlayerReturn` does the same after a defeat, and halves the gold.

## See also

- [menus.md](menus.md): the save menu and name entry
- [../event-flags.md](../event-flags.md): the flags stored in a file
- [room-loading.md](room-loading.md): the map entries of the return points
