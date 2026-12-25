# Illusion of Gaia: differences between the US and JP ROMs

What mapping the Japanese ROM (`jp`) against the US ROM (`us`) has shown. Labels are the US names. A JP address is given
where a thing has no US twin or sits elsewhere. The JP part notes (`notes/jp/partNotes`) say, routine by routine, what the JP
code does otherwise.

## ROMs

| | US | JP |
|---|---|---|
| Header title | `ILLUSION OF GAIA USA` | `GAIA GENSOUKI 1 JPN` |
| Size, map | 2 MiB, HiROM | 2 MiB, HiROM |
| Byte-exact test | passes | passes |

## Layout and loaders

- **Compressed files.** The US region is built with `uncompress: true`. That stores packed files raw, with a negative size
  word, and only the US scene loader patches accept that form. The original JP loaders read QuintetLZ data only: a raw
  `gfx_fonts` made the JP loader decode over the stack. So JP is built with `uncompress: false`.
- **Sound effects.** The JP SPC sample upload walks 60 size-prefixed records, one after another, from `$C5:0000`, in the
  lower halves of the banks. In the JP map they form a chain (`sfx00`–`sfx3B`). `sfx13`, `sfx1F`, `sfx28` and `sfx30`
  are split across the halves. For the SPC engine itself, see [audio/spc-engine-us-vs-jp.md](audio/spc-engine-us-vs-jp.md).
- **Addresses in immediates.** Both versions load table and routine addresses as plain immediates. Examples: an
  `SBC #$8000` for the display preset table, and `LDA #$xxxx` / `LDA #$00yy` pairs for actor entry points. A rebuilt ROM
  that moves data must have them marked as references, or it reads the old place.
- **Code shift.** Most code of banks `$00`–`$03` is the US code at another address.
- **RAM.** Most RAM addresses are the same in both versions. Three ranges differ:
  - The player and HUD variables from US `$099E` to `$09EE` sit `$0E` bytes higher in JP. `playerActor` is US `$09AA`,
    JP `$09B8`; `playerFlags` is `$09AE` / `$09BC`.
  - `$0994` is `$14` bytes higher in JP.
  - `playerActorDp` (`$09F4`) is `$0A` bytes higher in JP.

## Text and menus

- **Inline texts.** JP keeps some messages in the code banks, right after the routine that prints them. One example is the
  hidden red jewel messages before `SetPlayerIdleFacing` in bank `$00`. US keeps them elsewhere, so the routines that follow
  sit at other places.
- **Text encoding.** JP `DialogString` has box-slot commands of its own (`SL0`, `SL2`). It has no dictionary codes and no
  `LU1`, `LU2`, `ESC` or `BOR`.
- **Sprite strings.** JP has no `SpriteString`. The world map names are dialog strings, drawn through the dialog engine:
  `RouteEndHandler` and `ArrivalAndTravelSetup` DMA them with `AdhocVramDma` instead of spawning `pr_text_placement_calc`.
  The JP prologue loads no sprite strings either.
- **Scene titles.** In JP the title string sits inside the scene's actor record, with no label of its own.
  `CountTitleGlyphs` and `DisplaySceneTitle` centre it with another formula.
- **Tables of different length.**
  - `item_description_table`: 41 entries in US, 64 in JP.
  - Sprite tables, US/JP: `spm_castoth` 42/41, `spm_vampires` 47/43, `spm_descent_sprites` 8/7, `spm_boot_logos` 2/1,
    `spm_title_actors` 1/4.
- **Dialog renderer.**
  - Location: bank `$02` in JP (`DialogStringRenderer` at `$02:B05F`), bank `$03` in US.
  - Command table: 26 entries in JP, 25 in US. Commands `$C0`–`$CA` are the same. From `$CB` on, JP numbers the commands
    otherwise. JP has four commands of its own: `$CB` and `$CC`, and two that switch the kana layer chosen by `$D4` /
    `$D5`. US has `DialogCmd_DictionaryA`, `DialogCmd_DictionaryB` and `DialogCmd_PrintRawTiles` instead.
  - Box state: JP keeps one per box slot. `$099E` holds the slot offset; the cursor, origin, size and palette are arrays
    from `$097A`, indexed by that offset. US has a single box, with its cursor in `$0998`. So the commands do the same work
    with other code; the JP part notes describe each one.
  - Characters: JP draws each character through two helper routines. US writes the tile inline.
- **Diary and settings.** The menus print with COP `$BF` in JP and with COP `$6B` (`PrintDialogStringAlt`) in US.
  - Diary camera pan: US only. In US, the Start Journey slot list re-arms `DiaryStartSlotLoop` every frame and calls
    `DiaryCameraPan`. That routine scrolls the world map behind the menu to the highlighted slot's location, read from
    `diary_entry_table`. JP has the same polls, but no pan and no such table.
  - Saved settings: `ReadSramSettings` in US resets out-of-range sound and button values. JP takes them as they are.
- **Debug menu.** JP's debug menu has three levels; US has seven.
  - Warp targets: scenes `$82`, `$69`, `$78` (level 1); `$15`, `$49`, `$0F` (level 2); `$91`, `$AC`, `$C3` (level 3).
  - Scene `$49` is a target in JP only. Great Wall, Itory and Angel Village use other positions than in US.
  - In JP, B at levels 1 and 2 opens the next level, as "Others" does; there is no quit.

## Code

Every JP routine that carries a US name but has other instructions is the same routine done another way. Notable
differences:

- **Actor count.** US counts live actors in `activeActorCount` (`ActorPoolAllocator`, `ReturnActorSlot`,
  `AdvanceSceneDataAndFree`, `SaveGameState` / `RestoreGameState`). JP has no counter.
- **Effect graphics.** JP loads them in place with COP `AdhocVramDma`, for example for Dark Friar and the Aura barrier.
  US spawns a loader actor and waits for it.
- **Full actor pool.** After some spawns, US checks for a full actor pool and locks the buttons. Examples are the melody
  items (`UseItem_WindFlute`, `UseItem_LolaMelody`) and the hit stagger in `ApplyInteractionDamage`. JP does neither.
- **Damage numbers.** JP shows the HP actually lost; US shows the computed damage (`ApplyHitDamageToVictim_DamagePath`,
  `PlayerAttackHitTest`).
- **Aura.** `UseItem_Aura` in US refuses while the player moves. JP does not check this.
- **Player graphics.** `LoadPlayerGraphics` in US skips the player graphics in scenes `$F7`, `$FE` and `$8C`. JP skips them
  only in `$F7`.
- **Spin dash.** JP charges with `$1E` in steps of 2; US with `$0F` in steps of 1.
- **Boot.**
  - JP clears WRAM with CPU loops; US uses `DmaFixedByteFill`.
  - `DmaRomToWram` in JP has only the software copy path, with no hardware DMA.
  - `SceneScriptMain` in JP rebuilds the collision layer in every scene; US skips scene `$F7`.
- **Actors that differ in one place.** These JP actors carry the US name; each is spawned in the same scenes as in
  US and runs the same code except for:
  - `mtA2_mushroom_drop_gate`, `mtA5_mushroom_drop_gate_a` and `_b`: JP does not take the Mushroom Drops away
    (no `RemoveItem ( #1A )`).
  - `ec0F_king_bat` and `ec0F_sub_bat1`–`4`: JP removes them at spawn when flag word `$0105` is set.
  - `btF4_neo_male_vampire`: JP spawns no extra child at the end (US `SpawnAfterFlags`).
  - `btF4_neo_female_vampire`: the first header byte is `$00` in JP (`$16` in US).
  - `mu67_male_vampire`: JP does not spawn the colour window setup at the start; header `$00, $00, $00` (US
    `$00, $00, $01`).
  - `mu67_female_vampire`: JP also sets a hit callback and keeps its start position; header `$14, $00, $00` (US
    `$17, $00, $01`).
  - `ir29_castoth`: JP sets a hit callback and spawns its second part after a wait; US clears `$00F0`/`$00F2`.
  - `btF2_neo_castoth`: sprite priority `$20` (US `$30`).
  - `dm3D_flayzer3`: the second walk loop checks for a wall to the south (US: north).
  - `gs2A_shira`: JP sets up no window and no flag `$0E` before the dialog.
  - `mu67_bomb`, `sp58_red_eye`: other sprite frames, and the bomb's child spawns 8 pixels further left.
  - `awB7_sliding_gate`: one tile check fewer.
  - `sE5_epilogue`, `sE9_mansion_intro`: the same events; US sets the colour math itself, JP sets the screen layers.
- **Unused Mode 7 boss.** JP has `unused_mode7_boss` in bank `$0B` (US: `$09AA6E`), and an extra scene list after
  that of scene `$E5` (`scene_event_0CE136`) spawns it next to the player with stats index `$54`, the one of
  `sE8_dark_gaia`. Nothing points at that list. US has no such list.
- **Frame and NMI.**
  - `UpdateFrameRender` in JP writes the OAM end mark itself.
  - `NmiHandler` in JP skips the ad hoc VRAM DMA while display mode bits 1 or 2 are set.

## Assets

- **Identical files.** Most files are byte-identical somewhere in JP: 707 of the 810 US files of 8 bytes or more.
- **Files that differ.** The 89 files that keep a US name but differ in bytes are the JP versions of the same assets: they
  are loaded from the same scene meta records. They are graphics with text in them (title, credits, prologue, some areas)
  and the maps, palettes, sprite maps and tilesets that go with them, four sound effects, and three songs. JP also loads
  the title graphics in scene `$E5` and `gfx_fonts` in scene `$F0`.
- **Fonts.** JP adds kana and kanji fonts (`hiragana_font`, `katakana_font`, `kanji_font_1`–`3`). It has no world map
  font: the world map sprite graphics (`gfx_overworld_actors`) are in JP byte for byte, the US font is not.
- **Signatures.** Both ROMs put the developers' signature text after many packed files, where a bank or file ends. Examples
  are "(Q)", "(Quintet)", "(Programmed by  Akira Ageta)" and "(Copyright (C) 1991-1993 Quintet)". The map keeps it as
  `Filler`.
- **US only.** The Gold Ship intro text `gs_gold_ship_intro_text` at the start of bank `$05` is not in JP.

## Still open

The JP map has the US block structure for banks `$00`, `$02` and `$03`, and the actor and thinker data parts of banks
`$04`–`$0B`: each cut at its JP twin and named as in US. JP has 619 blocks where US has 864; 142 JP actor
headers had no US twin by spawn slot. Of these, 100 now have their US name: 74 with the same header and code (only
addresses differ), 26 checked one by one, scene by scene; 20 more by their spawn tile, each read against its twin;
the six credits actors of scene `$F7` (named after the US blocks `sF7_credits_player` and `sF7_credits_npc_a`–`e`);
the unused `hint_npc1`/`2` and `dark_rewards1`/`2`; and `unused_mode7_boss`. Three keep generated names: a one-line
null actor (`actor_def_0BFA65`) and two short dialog stubs whose code several US actors share (`actor_def_06CB41`,
`actor_def_0BEB28`).
