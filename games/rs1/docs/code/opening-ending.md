# Opening, title and ending

[RS1 code](README.md). The scenes of bank $03 that run outside the field: the title screen, the opening that plays when the title is left alone, the scene before the last battle and the ending.

Blocks: opening_sequence, opening_scenes, opening_gradient_hdma, title_screen, title_unread_table, ending_scenes, ending_screen, ending_text, ending_tiles, and the title screen files (title_map_*, title_palette_*, title_data_dc80, title_tiles_c000).

## Overview

Bank $03 starts with a jump table ($03:8000-$8014): TitleFarJump_Title, TitleFarJump_Boot (the opening), Scene1Main_Far, TitleFarJump_Ending and three HDMA starts. These scenes do not use the field or the display engine: each sets up its own screen, runs its own frame loop on WaitFrame and draws its own sprites.

```mermaid
flowchart LR
  Reset[Reset, SoftReset] --> Title[TitleStart, TitleRestart]
  Title --> Menu[TitleMenuLoop]
  Menu -->|time-out| Opening[OpeningRun, OpeningSequence]
  Opening -->|after scenes A and B| Menu
  Opening -->|button| Title
  Menu -->|pick| Start[GameStartContinue or GameStartNew]
  Start --> Field[Field and text streams]
  Field -->|TextSys_Scene1| Scene1[Scene1Main]
  Field -->|TextSys_SceneEnding| Ending[EndingMain]
```

## Title

Reset, SoftReset and the game start (when the continue or new game stream ends with $16B8 = 2) all enter the title through TitleFarJump_Title, which goes to TitleStart. TitleStart keeps the stack pointer so that TitleRestart can always come back to the same point, from anywhere in the opening. TitleRestart sends sound command $F2, sets up the title (TitleScreenSetup), and checks the save slots (TitleCheckSaves: when a slot has its marker, the second menu line is highlighted and $1259 is $81; see [saving.md](saving.md)). TitleMenuLoop (inside OpeningSequence) then waits $1068 frames with the logo fade and the colour gradient: select or a direction swaps the highlighted line (TitleMenuToggle), Start or A picks, and A+X+L+R together set $1259 to 2. On time-out the opening plays.

After a pick the work RAM is cleared and the PPU reset, and the game starts with GameStartContinue or GameStartNew ([main-loop.md](main-loop.md)).

## Opening

OpeningRun sets up the screen (OpeningSetup, sound $21) and runs opening_script: 5 layers scroll at their own speeds by HDMA (OpeningParallaxStep, with opening_layer_rows, opening_layer_rows and opening_layer_speeds), a byte of the script is a number of frames, and bytes $FB-$FF load palettes, start the colour fade, loop or play a sound. After $3C0 frames OpeningSequence shows two more scenes: scene A for $564 frames and scene B, with 10 moving sprite groups, for $618 frames (OpeningSceneASetup, OpeningSceneBSetup, OpeningSpritesDraw), and returns to the title. A button at any point goes back to TitleRestart (OpeningWaitFrame returns the buttons held).

OpeningSetup copies $2000 bytes from command_pool_graphics_1c to VRAM word $2000, but the file is $1C00 bytes long: the last $400 bytes come from whatever follows it (item_technique_name_table in the original) and land in words $2E00-$2FFF, BG3 tiles $1C0-$1FF and BG1/BG2 tiles $2E0-$2FF. No tilemap or sprite of the opening or the title screen uses those tiles (emulator checks of 2026-12-26: every lit frame from power-on to frame 7200, through the opening, the title and its menu, with the highest BG3 tile ending at word $2DCF; zeroing them changes nothing the opening draws). New Game overwrites them while the screen is still black. So the copy length is a mistake of the game, and the read past the file does nothing visible, and the file and the name table need not stay together in a free layout.

opening_gradient_hdma holds the HDMA tables for the colour gradient (COLDATA) and the BG3 scroll that the title and the opening use.

## Scene before the last battle

Text system command $6F (TextSys_Scene1) jumps to Scene1Main through Scene1Main_Far; the text stream does not go on. The scene steps a colour script (Scene1ColorStep: three bytes per step go to COLDATA) and spawns scene objects (Scene1SpawnStep, SceneObjectSpawn: 48 records of 16 bytes at $7F:2B50), then returns to a text stream (RunTextStream_Far). What the scene shows is open.

## Ending

TextSys_SceneEnding starts EndingMain. It sets up the screen from the title data (EndingSetup, EndingScreenSetup), then runs a series of frame loops: scrolling BG1 and BG2, bands of the screen that scroll at their own speeds (EndingBandsScrollStep), scene objects spawned at random, the party members' sprites (EndingMemberSpritesDraw, from each record's character byte +$0A), palette fades by scaling saved colours (EndingPaletteFadeStep), sound command 1 with $C8, and the scrolling text of ending_text (EndingTextScrollStep, EndingTextRowBuild: one row of BG3 every 8 lines).

## Routines

| Routine | Block | What it does |
|---|---|---|
| TitleStart, TitleRestart | title_screen | Title entry and its restart point |
| TitleCheckSaves | title_screen | Continue line when a save exists |
| TitleMenuToggle | title_screen | Swaps the two menu lines |
| OpeningRun | opening_sequence | Parallax opening by script |
| OpeningSequence | opening_sequence | Scenes A and B, the title menu loop, the game start |
| OpeningSceneASetup, OpeningSceneBSetup | opening_scenes | Screen setup of the two scenes |
| Scene1Main | ending_scenes | Scene before the last battle |
| EndingMain | ending_scenes | The ending |
| EndingScreenSetup, EndingBandsScrollStep | ending_screen | Ending screen and its bands |
| EndingTextScrollStep, EndingTextRowBuild | ending_scenes | Scrolling text |

## Open

- What scene 1 shows. Seen in the emulator from power-on (2026-12-26, no input): OpeningRun starts at frame 37 (parallax layers with story text), OpeningSequence at 2057, scene A at 2147 (a robed figure between two beasts, with text), scene B at 3620 (an armoured warrior in a ring of small coloured objects). Who they are is not settled from the ROM text yet.
- What $1259 = 2 (A+X+L+R on the title) does later.
- title_gap_bcb7 in title_unread_table: 841 bytes that nothing reads.
- TitleSaveSlotsCheck: the unreached copy of the slot checks (see revisit.md).

## See also

- [main-loop.md](main-loop.md): reset and the game start.
- [saving.md](saving.md): the slot checks.
- [sound.md](sound.md): sound commands.
- [README.md](README.md).
