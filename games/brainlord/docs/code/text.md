# Text

Part of [How the program works](README.md).

Texts are read byte by byte from the pointer at `$03D4` (`TextStep` and the blocks after it, up to `TextSkip1`). Every text ends with `$F7`. The type is `Text` in `regions/us/stringTypes.json`.

## Bytes

| Byte | Meaning | Written as |
|---|---|---|
| `$00`–`$81`, `$83`–`$87` | a character, drawn from the font at `$C7:4000` (`TextDrawChar`; print it with `local/brainlord/scripts/text-glyphs.mjs`) | the character, or `[0A]` for one without a letter of its own |
| `$82` | switches `$03E0` between 0 and 1; used in pairs around words (looks like the highlight) | `[HL]` |
| `$88`–`$8F`, `$F0`, `$F1` | a word put together at run time in bank `$7E` (names, numbers) | `[NAM]` for `$88` (player), `[TX4]` for `$89`, `[TX1]` for `$8B`, `[TX2]` for `$8C`, `[TX3]` for `$8D`; the others are not used in texts and stay bytes |
| `$90`–`$C8` | dictionary entries of one character and a second mark | the byte |
| `$C9`–`$EF` | the 39 dictionary words | the word |
| `$F2`, `$F3` | in menu texts: flips the next character left-right (`$F2`) or upside down (`$F3`), so `[MIR]►` is drawn as ◄ (`MenuDrawItems`). In dialogue `$F3` waits like `$FA`; `$F2` has no code of its own there | `[MIR]`, `[BTN]` |
| `$F4`, `$F8` | not named: `$F4` does nothing here, `$F8` clears 32 bytes at `$7E:3680` | the byte |
| `$F5` n | draws graphic n from `$C7:6200` | `[GFX:n]` |
| `$F6` n | calls routine n of the table at `$C2:C49B` ([140 routines](shops-and-arena.md): shops, inns, arena, events) | the name of the routine, such as `[PlayerWalkUp]`; `[FN:n]` works too. Some routines have operands (below) |
| `$F7` | end | `[END]` |
| `$F9` | new line | `[N]` |
| `$FA` | waits for a button | `[WAI]` |
| `$FB` flag, address | goes on at the address if the flag test fails | `[IFN:flag,address]` |
| `$FC` flag, address | goes on at the address if the flag test succeeds | `[IF:flag,address]` |
| `$FD` flag | clears the flag | `[CLR:flag]` |
| `$FE` flag | sets the flag | `[SET:flag]` |
| `$FF` address | goes on at the address, after closing the box for a moment (`TextJump`) | `[JMP:address]` |

A jump to `$C6:6E84` is ignored.

## The Yes/No box

With flag 0, `$FB` and `$FC` first open the box "Yes / No" (`TextYesNo`, `menu_yes_no`) and wait. The answer is flag 0 itself: set for Yes, clear for No. The box starts on Yes; the cancel button counts as No. Then the usual flag test follows:

| Code | Goes to the address on |
|---|---|
| `[IF:0,address]` | Yes |
| `[IFN:0,address]` | No or cancel |

The other answer goes on with the text behind the code.

The status display has its own copies of some characters (`H P M`, a blank, `G L` at `$0A`–`$0F`, `V E` at `$1D`–`$1E`, a second `1 2 3` at `$57`–`$59`). They have no letter in the map, so that every letter stands for one byte.

## Dictionary

Pointer table at `$C6:045C`, entry = byte − `$88`. `local/brainlord/scripts/text-dictionary.mjs` prints it; the 39 words agree with `regions/us/stringTypes.json`.

The game's texts were compressed from left to right: "Cheese" is `Che` + `es` + `e`. `"dictionaryOrder": "leftToRight"` in `regions/us/stringTypes.json` makes the rebuild do the same, so all typed texts are shown as plain text.

Names the game stores without dictionary words (characters, fairies, places, arena fighters: 47 texts) have the type `Text!` and end with `!`: they are written as they are. `typeFor` in `local/brainlord/scripts/text-codec.mjs` picks the type.

`npm run local brainlord check-string-sizes.mjs` finds texts that would not assemble to their own size.

## Where the texts are

| Range | Texts |
|---|---|
| `$D7:0000`–`$D7:FAC9` | dialogue, signs, books, shop and inn texts |
| `$C6:660F`–`$C6:7102` | the last dialogues, messages of the menus and of items |
| `$D2:0527`–`$D2:08AC` | menu texts (labels `word_…`, `ask_…` by their content), then the words of the dictionary |
| `$D2:030D` and on, and the item texts | names and descriptions ([items.md](items.md)) |

The ranges of dialogue and menus hold nothing but texts, one after the other. `local/brainlord/scripts/find-texts.mjs` cuts them up and lists what points at each text (`--list`). The text at `$D7:7F27` crosses a 32 KB page and is therefore written as two parts, `barness_ok_if_everyones_here` and `text_178000`.

Most single `[END]` texts follow a text that ends with `[JMP:…]` or has its own `[END]`; nothing points at them. About 20 longer texts have no pointer that the script finds (for example `your_room_is_upstairs`, `this_village_has_a_good`): unused, or reached in a way it does not look for.

## Who points at a text

- **People:** `person_first_texts`, 210 texts by person number. Load event `06` (`event_person`, 200 records) holds the number at +4. The same number selects the look ([object-types.md](object-types.md)). If the text starts with `[IF:flag,$C6:6E84]` or `[IFN:flag,$C6:6E84]`, the spawn code (`PersonSpawn`, `PersonEvent`) tests that flag first and can leave the person out, so the same line says when a person is there.
- **Signs, books and plaques:** trigger `02` (125 records).
- **Texts on entering a room:** events `1D` and `29`, and `0E` and `18` where the pointer is not zero.
- **Fixed messages:** `action_texts`, 35 texts.
- **Code:** `LDA #word` / `STA $03D4` and `LDA #bank` / `STA $03D6` (91 places). These are still plain numbers in the listing.
- **Other texts:** the jumps `[IFN]`, `[IF]`, `[JMP]`.

`$C5:0007` holds the addresses of the two tables.

## Menus

`local/brainlord/scripts/find-menus.mjs` lists the 26 menus with their lines. A menu is one or two parts in the listing:

| Part | Content |
|---|---|
| `menu_…` (`menu_N` for N lines) | bytes from one line to the next, address of the first line in the tilemap copy in bank `$7E`, then one text pointer per line; `$7E:43xx` is a line put together at run time |
| `menu_…_handlers` | code for each line, where the menu has such a table (13 menus) |

`MenuDrawItems` draws the lines, `MenuDrawCursor` the blinking cursor. The windows are in `window_defs` (30 records of 10 bytes: width, height, offset in the tilemap, address of the window in the tilemap copy, address where `WindowSaveBehind` saves the screen behind it). `dialogue_box_tilemap` is the tilemap of the dialogue box, 28 × 10.

One menu (`debug_main_menu`: Warp, Escape, Flag, Items, Level, Slow, Time, Set, Task, Sound, Memory) looks like a debug menu. How to open it is not known.

Some menu texts are loaded by code (HP, Power, Guard, Poison, Paralysis, Free). For others, such as "Option", "To whom" and "Is this OK?", the scripts find no pointer. The letters of the status display and the menus are the small font in `interface_gfx` (`$C8:0000`).

## Japanese ROM

`regions/jp/stringTypes.json` holds the Japanese characters, read from the font at `$C7:4000` (`local/brainlord/scripts/render-font.mjs` draws it). The codes are the same as in the US ROM, with these differences:

| | Japanese ROM |
|---|---|
| Space | `$1F`; `$0D` is a second blank that texts do not use |
| `$97`–`$C8` | one kana with its voice mark (が, ぱ) as a dictionary entry |
| Dictionary | pointer table at `$D7:045C`, 36 words from `$C9` |
| `[GFX:n]` | a kanji from `$C7:6200`, 120 of them; shown as the kanji |

`REGION=jp npm run local brainlord check-jp-text.mjs` reads `$D7:06A0`–`$D7:F40D`: 1,677 texts, all encode back to their own bytes, 8 of them (menu texts) only as `Text!`. What else differs is in [us-jp-differences.md](../us-jp-differences.md).

## Routines with operands of their own

The names of the routines are `subNames` of `FN` in `regions/us/stringTypes.json` and `regions/jp/stringTypes.json`; each is the routine name without its prefix (`TextFn5APlayerWalkUp` → `[PlayerWalkUp]`). A routine without a name keeps its number (`[FN:4D]`).

Some routines read operands from the text (`subTypes` in `regions/us/stringTypes.json`). A dummy byte stands in front of them, so that code which only skips through a text can step over them: it looks like the flag command `$FC` or `$FE`, or is `$FF`. It has no effect of its own.

| Code | Operands | Effect |
|---|---|---|
| `[WarpGate:FE,x,FE,y]` | tile | the gate that Ferris builds (`TextFn4EWarpGate`) |
| `[PersonListRun:FC,person,@text]` | person number, text | gives the finished movement list to that person; the text follows when the list is done |
| `[PlayerListRun:FC,0,@text]` | text | gives the finished movement list to the player; the text follows when it is done |
| `[PlayerMoveBy:FE,x,FE,y]` | two words | moves the player by (n × 32) − 256 each |
| `[SceneChange:FF,@map_entry…]` | a map entry | scene change (`TextFn6ASceneChange` → `TriggerStartSceneChange`) |
| `[SpawnPerson:FF,@event_list…]` | an `event_person` record | spawns that person (`TextFn6FSpawnPerson` → `PersonSpawn`); the 4 lists are used only by texts |

The text `$C6:6E84` (Japanese ROM: `$D7:D3A2`) means "no text follows".

## Movement lists

Scenes are written as movement lists inside the texts. A list is started, filled one command at a time, then handed over:

| | A person | The player |
|---|---|---|
| start | `[PersonListNew]` | `[PlayerListNew]` |
| walk, 64 frames | `[PersonWalkUp]` and `Right`, `Down`, `Left` | `[PlayerWalkUp]` … |
| run, 32 frames, double speed | `[PersonRunUp]` … | `[PlayerRunUp]` … |
| turn | `[PersonFaceUp]` … for 16 frames, `[PersonLookUp]` … for 64 frames | `[PlayerFaceUp]` …, 1 frame |
| wait | – | `[PlayerWait16]`, `[PlayerWait64]` |
| other | `[PersonVanish]` blinks for 64 frames and is deleted | `[PlayerCameraLock]`, `[PlayerCameraUnlock]`: the camera stops / follows again; `[PlayerVanish]` sets `$0800` in `player_condition`, the player blinks and is no longer drawn |
| hand over | `[PersonListRun:FC,person,@text]` | `[PlayerListRun:FC,0,@text]` |

The list of a person is built at `$7E:8058` and read in `PersonTalkStartStep`: bit 7 = move, bit 5 = the other length, bits 0–1 = direction. The list of the player is built at `$7E:8078` as pairs of buttons and frames, and is fed into the button reading (`PlayerStepsRun`, `$0172`). Read from the code, not checked in play.

Example, from `rein_what_ramus`: `[PersonListNew][PersonRunUp][PersonRunUp][PersonFaceRight][PersonListRun:FC,60,@rein_do_you_know_ramus]` makes person `$60` run up twice, turn right, and then goes on with `rein_do_you_know_ramus`.

## See also

- [menus.md](menus.md): the code of the menus
- [shops-and-arena.md](shops-and-arena.md): shops started from a text
