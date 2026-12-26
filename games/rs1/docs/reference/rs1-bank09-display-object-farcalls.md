# RS1 Bank 09 Display-Object Far-Call Endpoint Map (JP)

Static table map of the bank-9 endpoints reached by the 32 bank-2 far-call edges that were unresolved after the display-object handler gap was indexed. The map covers 32 thunks, the 32 endpoint bodies behind them (25 newly declared and 7 already indexed), and 9 call-discovered nested helpers. All 32 endpoint bodies and all 9 nested helpers now carry behavioral names.

## Scope and status

- ROM: `roms/romancing-saga-jp.sfc`, 1,048,576 bytes, unheadered LoROM.
- Bank/file mapping: CPU `$09:8000-$09:FFFF` maps to file offset `0x48000 + (address - 0x8000)`; bank-2 addresses map to `0x10000 + (address - 0x8000)`.
- Evidence: static disassembly from `artifacts/ghidra/bank9-unresolved-bodies-trace.json` (25 bodies, four MF/XF modes each), `artifacts/ghidra/bank9-nested-helpers-trace.json` (9 helpers, four modes each), `artifacts/ghidra/bank2-reverse-trace.json` (2 bank-2 target bodies, four modes each), `artifacts/ghidra/jp-bank09-calls.json` and `jp-bank02-calls.json` (call graphs), raw JP bytes, and the entry table at `tools/ghidra/entry-points.json`.
- Status: all 32 bank-2 far-call edges resolve to declared bank-9 thunk entries, and all 7 outgoing bank-9 to bank-2 edges resolve to declared bank-2 thunk entries. The JP index has 0 unresolved calls. Bank 2 has 490 routines (386 confirmed declared entries and 104 observed call targets); bank 9 has 291 routines, all entry-confirmed and all with no anonymous body left from this path. All 32 endpoint bodies and all 9 nested helpers carry behavioral names; the 3 pre-existing tile-row helpers retain their earlier names and the other 4 pre-existing bodies are named in this pass. The 88 remaining positional `Bank09_Routine_*` entries outside this path were named on 2026-12-18; no positional bank-9 names remain in the JP index.
- Coverage boundary: this map lists the 73 entries on the 32 far-call paths. Other indexed bank-9 routines between these addresses are not repeated here; the full bank-9 set is in `tools/ghidra/entry-points.json`. The 7 outgoing bank-9 to bank-2 edges are listed under Reverse bank-2 targets.
- Confidence: thunk bytes and JSR/RTL targets are byte-verified. Body extents, instruction counts, prologue shapes and call targets come from four-mode traces; every listed body decodes at MF=0 XF=0 with no BRK/COP and ends in RTS.
- Companion map: `references/rs1-bank09-scroll-tilemap-api.md` covers the earlier `$09:C7E2-$09:CB13` scroll and tile-row API gap.

## Bank-2 call paths (32)

Every bank-2 source is a 5-byte far-call stub: `22 lo hi 09 60` (`JSL $09:xxxx; RTS`). The target is a 4-byte bank-9 thunk: `20 lo hi 6B` (`JSR body; RTL`). The `Caller handler` column names the indexed bank-2 routine containing the `JSR` to the stub; `FUN_xxxxxxxx` entries are observed routines that have not been given a behavioral name.

| Bank-2 stub | Caller handler | Bank-9 thunk | Bank-9 body | Role |
| --- | --- | --- | --- | --- |
| `$02:AB02` | `DisplayObjectOp_WaitTransfers` | `$09:D3E5` | `$09:D3E9-$09:D409` (`TransferPendingCount`) | WaitOnAB02 helper: returns `A = $7F:81CC - $7F:81CE + 8`. |
| `$02:C3C1` | `DisplayObjectOp_OpenSpriteWindow` | `$09:D650` | `$09:D654-$09:D6F6` (`SpriteWindowOpen`) | OpenSpriteWindow setup: allocates the screen record, copies `$800` bytes, fills the window/sprite fields and calls the `$D495`, `$D542` and `$D5B0` helpers. |
| `$02:C3C6` | `DisplayObjectOp_CloseSpriteWindow` | `$09:D6F7` | `$09:D6FB-$09:D732` (`SpriteWindowClose`) | CloseSpriteWindow teardown: frees the child chain through `$D510`, releases the screen record through `$02:DD82`/`$02:C785`. |
| `$02:C3CB` | `DisplayObjectOp_SpriteWindowPlace` | `$09:D828` | `$09:D82C-$09:D8A0` (`SpriteWindowPlace`) | WindowLayoutParams: maps X/Y through `$D810`, writes `X+$04/$06`, refreshes children, and calls `$F4CB`/`$F2E3`. |
| `$02:C3D0` | `DisplayObjectOp_SpriteWindowPlace` | `$09:D8A1` | `$09:D8A5-$09:D8C1` (`SpriteWindowGetSize`) | WindowLayoutParams helper: returns the 16-bit word at `X+$18` in `X`. |
| `$02:C3D5` | `DisplayObjectOp_MoveUp` | `$09:D8C2` | `$09:D8C6-$09:D8E8` (`SpriteWindowMoveUp`) | Class-7 MoveUp: subtracts the masked argument from `X+$06` (Y), then calls `$D733`/`$D7EC`. |
| `$02:C3DA` | `DisplayObjectOp_MoveDown` | `$09:D8E9` | `$09:D8ED-$09:D90F` (`SpriteWindowMoveDown`) | Class-7 MoveDown: adds the masked argument to `X+$06` (Y), then calls `$D733`/`$D7EC`. |
| `$02:C3DF` | `DisplayObjectOp_MoveLeft` | `$09:D910` | `$09:D914-$09:D936` (`SpriteWindowMoveLeft`) | Class-7 MoveLeft: subtracts the masked argument from `X+$04` (X), then calls `$D733`/`$D7EC`. |
| `$02:C3E4` | `DisplayObjectOp_MoveRight` | `$09:D937` | `$09:D93B-$09:D95D` (`SpriteWindowMoveRight`) | Class-7 MoveRight: adds the masked argument to `X+$04` (X), then calls `$D733`/`$D7EC`. |
| `$02:C3FD` | `SpriteChainPlace` | `$09:DBED` | `$09:DBF1-$09:DC14` (`SetSpriteAttr`) | Sets record `+$09` to `A` when it differs and sets the `$7F:81F2` dirty flag. |
| `$02:C402` | `SpriteChainCommit` | `$09:DBCF` | `$09:DBD3-$09:DBEC` (`CommitSpriteRecord`) | Commits the sprite record at `X` to the `$7F:81F0` OAM shadow table through `$D9FD`. |
| `$02:C411` | `SpriteChainAlloc` | `$09:DB2C` | `$09:DB30-$09:DB53` (`AllocSpriteRecord`) | Allocates a 16-byte sprite record from the `$7F:81EE` pool with type `A` through `$DAC6` and marks `+$0A` active. |
| `$02:C4FC` | `DisplayObjectOp_PaletteCycle`, `PaletteFadeStep`, `MapLayerPaletteRestore`, `ObjectPaletteRestore` | `$09:E046` | `$09:E04A-$09:E070` (`PaletteRestore`) | Existing tile-row helper: restores 32 bytes from handle+`$200`. |
| `$02:C51F` | `DisplayObjectOp_PaletteFlash`, `MapLayerPaletteUploadMono` | `$09:DF63` | `$09:DF67-$09:DFB4` (`PaletteUploadMono`) | Uploads the all-black palette with a white color 1 to the palette slot (the flash of op $09): allocates a 4-byte record through `$D05A`, fills `+$05`, `+$02`, `+$0C`, `+$04`, `+$00`, then calls `$D0BC`. |
| `$02:C524` | `DisplayObjectOp_PaletteCycle`, `MapLayerPaletteRotate`, `ObjectPaletteRotate` | `$09:DFB5` | `$09:DFB9-$09:DFF1` (`PaletteRotate`) | Existing tile-row helper: shifts 30 bytes left through handle+`$02` and requeues. |
| `$02:C52E` | `DisplayObjectOp_PaletteCycle`, `PaletteFadeStep`, `MapLayerPaletteSave`, `ObjectPaletteSave` | `$09:E01C` | `$09:E020-$09:E045` (`PaletteSave`) | Existing tile-row helper: saves 32 bytes to handle+`$200`. |
| `$02:C53D` | `DisplayObjectOp_ChangeLook`, `DisplayObjectOp_RestoreLook`, `DisplayObjectOp_PaletteCopy`, `DisplayObjectOp_UnitRefresh` | `$09:E373` | `$09:E377-$09:E3DC` (`ObjectPaletteCopy`) | Computes VRAM `$AC40 + index*$20`, queues a 32-byte `$7F` DMA transfer through `$EED4`, then enqueues a wait record through `$DEAF`. |
| `$02:C565` | `DisplayObjectOp_Reload` | `$09:E47C` | `$09:E480-$09:E53F` (`DisplayObjectReload`) | Class-2 toggle/enter body: updates the record at X through `$E3DD` (`ObjectPaletteLoad`), `$E323` (`DisplayFramePairBuild`), `$E9C2` (`ObjectSpriteRebuild`), `$DB30` (`AllocSpriteRecord`), `$DFF6` (`PaletteIndexOf`), `$E6A8` (`SetChildSpritePalette`), `$CFC5` (`VramAddrToTile`) and `$E6CE` (`SetChildSpriteTiles`). |
| `$02:C56F` | `DisplayObjectOp_RebuildShownFrame` | `$09:E976` | `$09:E97A-$09:E9BD` (`DisplayFrameShownRebuild`) | Palette B body: selects offset `$30`/`$40` from `X+$01` bit 4, calls `$CE92`, `$E253` and `$E7AD`. |
| `$02:C574` | `DisplayObjectOp_RebuildFrame`, `DisplayObjectOp_ChangeLook`, `DisplayObjectOp_RestoreLook` | `$09:E9BE` | `$09:E9C2-$09:E9FE` (`ObjectSpriteRebuild`) | Palette A body: selects offset `$40`/`$30` from `X+$01` bit 4, calls `$CE92` and `$E253`. |
| `$02:C579` | `DisplayObjectOp_SetPose11`, `DisplayObjectOp_SetPose12`, `DisplayObjectOp_SetPose00` | `$09:E9FF` | `$09:EA03-$09:EA3B` (`DisplayObjectPoseSet`) | Class-2 C579 body: calls `$F540` and `$02:C6C3`, increments the result unless `$FF`, stores it at `X+$17`. |
| `$02:C57E` | `DisplayObjectOp_UnitRefresh` | `$09:EA62` | `$09:EA66-$09:EAB2` (`DisplayObjectPoseShow`) | LinkSprite first-pass: calls `$EA03`, looks up `$09:EA3C[(X+$17)*2]`, calls `$E9C2` and `$E377`. |
| `$02:C583` | `DisplayObjectOp_UnitRefresh`, `DisplayObjectOp_Reload` | `$09:EAB3` | `$09:EAB7-$09:EAF0` (`DisplayObjectPoseShowB`) | LinkSprite/ToggleClass2Flag second pass: calls `$E7AD` with `A=$1E`, looks up `$09:EA3C[(X+$17)*2+1]` and calls `$E9C2`. |
| `$02:C592` | `DisplayObjectOp_MoveUp`, `DisplayObjectOp_Hop4` | `$09:EB41` | `$09:EB45-$09:EB6A` (`Class2MoveUp`) | Class-2 MoveUp: subtracts the masked argument from `X+$06` (Y), then calls `$E571`/`$E653`. |
| `$02:C597` | `DisplayObjectOp_MoveDown`, `DisplayObjectOp_Hop4` | `$09:EB6B` | `$09:EB6F-$09:EB94` (`Class2MoveDown`) | Class-2 MoveDown: adds the masked argument to `X+$06` (Y), then calls `$E571`/`$E653`. |
| `$02:C59C` | `DisplayObjectOp_MoveLeft` | `$09:EB95` | `$09:EB99-$09:EBBE` (`Class2MoveLeft`) | Class-2 MoveLeft: subtracts the masked argument from `X+$04` (X), then calls `$E571`/`$E653`. |
| `$02:C5A1` | `DisplayObjectOp_MoveRight` | `$09:EBBF` | `$09:EBC3-$09:EBE8` (`Class2MoveRight`) | Class-2 MoveRight: adds the masked argument to `X+$04` (X), then calls `$E571`/`$E653`. |
| `$02:C5BA` | `DisplayObjectOp_MoveToward` | `$09:ECD1` | `$09:ECD5-$09:EE61` (`DisplayObjectStepToward`) | DisplayObjectStepToward: PPU multiply update, calls `$02:C63B`, adjusts `X+$04/$06/$1A/$1C`, then calls `$E571`/`$E653`. |
| `$02:C5BF` | `DisplayObjectOp_ChangeLook` | `$09:EE62` | `$09:EE66-$09:EE9B` (`DisplayObjectLookSet`) | TwoPhasePaletteOp first pass: copies `X+$14/$15` to `X+$1E/$1F` when `X+$1E` is `$FF`, then swaps via `XBA`. |
| `$02:C5C4` | `DisplayObjectOp_RestoreLook` | `$09:EE9C` | `$09:EEA0-$09:EED3` (`DisplayObjectLookRestore`) | TwoPhasePaletteOpB first pass: copies `X+$1E/$1F` back to `X+$14/$15` when `X+$1E` is not `$FF`, writes `$FF` to `X+$1E/$1F`. |
| `$02:FFC0` | `DisplayObjectOp_SpawnOnListedUnits`, `DisplayObjectOp_SpawnOnFallenMonsters`, `DisplayObjectOp_SpawnAtListedUnits` | `$09:F513` | `$09:F517-$09:F53B` (`SpawnTableLookup`) | Spawn helper: indexes the `$7F:6F00` word table with a `$6000`-based X argument and returns the word in X. |
| `$02:FFCA` | `DisplayObjectOp_OpenSpriteWindow` | `$09:F55D` | `$09:F561-$09:F57A` (`BattleUnit0GetMonster`) | Reads and returns the byte at `$7F:600A` in A. |

## Endpoint range map (73 entries)

Rows are sorted by bank-9 address. Thunk rows are 4-byte `JSR body; RTL` exports; Body and Helper rows are their target bodies. Other indexed bank-9 entries between these rows are omitted.

| Range | Bytes | Kind | Symbol | Role |
| --- | ---: | --- | --- | --- |
| `$09:D3E5-$09:D3E8` | 4 | Thunk | `TransferPendingCount_Entry` | `JSR $09:D3E9; RTL` -> `TransferPendingCount` |
| `$09:D3E9-$09:D409` | 33 | Body | `TransferPendingCount` | WaitOnAB02 helper; returns `A = $7F:81CC - $7F:81CE + 8`. |
| `$09:D495-$09:D4B4` | 32 | Helper | `AllocSpriteWindowRecord` | Allocates the 32-byte sprite-window record from `$7F:81E8` through `$02:C4C0` with `A=$0120`; writes type 7. |
| `$09:D4B5-$09:D50F` | 91 | Helper | `SpriteWindowChainAlloc` | Allocates a node chain from the `$7F:81EC` free list, attaches sprite records through `$DB30`, and frees the chain through `$D510` on failure. |
| `$09:D510-$09:D541` | 50 | Helper | `SpriteWindowChainFree` | Frees a node chain, releases sprite records through `$DB94`, and pushes nodes onto the `$7F:81EC` free list. |
| `$09:D542-$09:D57E` | 61 | Helper | `MapBufferRectAddr` | Computes `((A*$20 + X)*2 + Y)` with the PPU multiplier and returns the tilemap offset in `X`. |
| `$09:D57F-$09:D5AF` | 49 | Helper | `SpriteCountForRect` | Rounds and halves the 16-bit argument, multiplies through `$4202`/`$4216`, and returns the row factor. |
| `$09:D5B0-$09:D64F` | 160 | Helper | `SpriteWindowChainBuild` | Emits a rectangle of tile records through `$D57F` and `$D4B5`. |
| `$09:D650-$09:D653` | 4 | Thunk | `SpriteWindowOpen_Entry` | `JSR $09:D654; RTL` -> `SpriteWindowOpen` |
| `$09:D654-$09:D6F6` | 163 | Body | `SpriteWindowOpen` | OpenSpriteWindow setup; calls `$D495` (`AllocSpriteWindowRecord`), `$D542` (`MapBufferRectAddr`), `$D5B0` (`SpriteWindowChainBuild`) and bank-2 helpers. |
| `$09:D6F7-$09:D6FA` | 4 | Thunk | `SpriteWindowClose_Entry` | `JSR $09:D6FB; RTL` -> `SpriteWindowClose` |
| `$09:D6FB-$09:D732` | 56 | Body | `SpriteWindowClose` | CloseSpriteWindow teardown; calls `$D510` (`SpriteWindowChainFree`). |
| `$09:D733-$09:D7EB` | 185 | Helper | `SpriteWindowChainPlace` | Refreshes child sprite positions and calls `$DBF1` per child. |
| `$09:D7EC-$09:D80F` | 36 | Helper | `SpriteWindowChainCommit` | Commits the child chain through `$DBD3` per child. |
| `$09:D810-$09:D827` | 24 | Helper | `SignExtend8To16` | Sign-extends 8-bit `A` to 16-bit. |
| `$09:D828-$09:D82B` | 4 | Thunk | `SpriteWindowPlace_Entry` | `JSR $09:D82C; RTL` -> `SpriteWindowPlace` |
| `$09:D82C-$09:D8A0` | 117 | Body | `SpriteWindowPlace` | WindowLayoutParams; calls `$D810` (`SignExtend8To16`), `$D733` (`SpriteWindowChainPlace`), `$D7EC` (`SpriteWindowChainCommit`), `$F4CB` (`BattleUnitAddress`), `$F2E3` (`BattleUnitPlaceInWindow`). |
| `$09:D8A1-$09:D8A4` | 4 | Thunk | `SpriteWindowGetSize_Entry` | `JSR $09:D8A5; RTL` -> `SpriteWindowGetSize` |
| `$09:D8A5-$09:D8C1` | 29 | Body | `SpriteWindowGetSize` | WindowLayoutParams helper; returns word `X+$18` in X. |
| `$09:D8C2-$09:D8C5` | 4 | Thunk | `SpriteWindowMoveUp_Entry` | `JSR $09:D8C6; RTL` -> `SpriteWindowMoveUp` |
| `$09:D8C6-$09:D8E8` | 35 | Body | `SpriteWindowMoveUp` | Class-7 MoveUp; adjusts `X+$06`, calls `$D733` (`SpriteWindowChainPlace`)/`$D7EC` (`SpriteWindowChainCommit`). |
| `$09:D8E9-$09:D8EC` | 4 | Thunk | `SpriteWindowMoveDown_Entry` | `JSR $09:D8ED; RTL` -> `SpriteWindowMoveDown` |
| `$09:D8ED-$09:D90F` | 35 | Body | `SpriteWindowMoveDown` | Class-7 MoveDown; adjusts `X+$06`, calls `$D733` (`SpriteWindowChainPlace`)/`$D7EC` (`SpriteWindowChainCommit`). |
| `$09:D910-$09:D913` | 4 | Thunk | `SpriteWindowMoveLeft_Entry` | `JSR $09:D914; RTL` -> `SpriteWindowMoveLeft` |
| `$09:D914-$09:D936` | 35 | Body | `SpriteWindowMoveLeft` | Class-7 MoveLeft; adjusts `X+$04`, calls `$D733` (`SpriteWindowChainPlace`)/`$D7EC` (`SpriteWindowChainCommit`). |
| `$09:D937-$09:D93A` | 4 | Thunk | `SpriteWindowMoveRight_Entry` | `JSR $09:D93B; RTL` -> `SpriteWindowMoveRight` |
| `$09:D93B-$09:D95D` | 35 | Body | `SpriteWindowMoveRight` | Class-7 MoveRight; adjusts `X+$04`, calls `$D733` (`SpriteWindowChainPlace`)/`$D7EC` (`SpriteWindowChainCommit`). |
| `$09:DB2C-$09:DB2F` | 4 | Thunk | `AllocSpriteRecord_Entry` | `JSR $09:DB30; RTL` -> `AllocSpriteRecord` |
| `$09:DB30-$09:DB53` | 36 | Body | `AllocSpriteRecord` | Allocates a sprite record from the `$7F:81EE` pool with type `A` and marks `+$0A` active. |
| `$09:DBCF-$09:DBD2` | 4 | Thunk | `CommitSpriteRecord_Entry` | `JSR $09:DBD3; RTL` -> `CommitSpriteRecord` |
| `$09:DBD3-$09:DBEC` | 26 | Body | `CommitSpriteRecord` | Commits the sprite record at `X` to the `$7F:81F0` OAM shadow table through `$D9FD` (`UpdateOamShadow`). |
| `$09:DBED-$09:DBF0` | 4 | Thunk | `SetSpriteAttr_Entry` | `JSR $09:DBF1; RTL` -> `SetSpriteAttr` |
| `$09:DBF1-$09:DC14` | 36 | Body | `SetSpriteAttr` | Sets record `+$09` to `A` when it differs and sets the `$7F:81F2` dirty flag. |
| `$09:DF63-$09:DF66` | 4 | Thunk | `PaletteUploadMono_Entry` | `JSR $09:DF67; RTL` -> `PaletteUploadMono` |
| `$09:DF67-$09:DFB4` | 78 | Body | `PaletteUploadMono` | Mono palette upload; fills a 4-byte record and calls `$D0BC` (`CommitTransferEntry`). |
| `$09:DFB5-$09:DFB8` | 4 | Thunk | `PaletteRotate_Entry` | `JSR $09:DFB9; RTL` -> `PaletteRotate` |
| `$09:DFB9-$09:DFF1` | 57 | Body | `PaletteRotate` | Existing tile-row shift helper; 30-byte shift via `$02:C7E8`. |
| `$09:E01C-$09:E01F` | 4 | Thunk | `PaletteSave_Entry` | `JSR $09:E020; RTL` -> `PaletteSave` |
| `$09:E020-$09:E045` | 38 | Body | `PaletteSave` | Existing tile-row save helper; 32 bytes to handle+`$200`. |
| `$09:E046-$09:E049` | 4 | Thunk | `PaletteRestore_Entry` | `JSR $09:E04A; RTL` -> `PaletteRestore` |
| `$09:E04A-$09:E070` | 39 | Body | `PaletteRestore` | Existing tile-row restore helper; 32 bytes from handle+`$200`. |
| `$09:E373-$09:E376` | 4 | Thunk | `ObjectPaletteCopy_Entry` | `JSR $09:E377; RTL` -> `ObjectPaletteCopy` |
| `$09:E377-$09:E3DC` | 102 | Body | `ObjectPaletteCopy` | Uploads a 32-byte descriptor to VRAM `$AC40 + index*$20` through `$EED4` (`MemCopyChunked`) and enqueues a wait record through `$DEAF` (`PaletteQueueUpload`). |
| `$09:E47C-$09:E47F` | 4 | Thunk | `DisplayObjectReload_Entry` | `JSR $09:E480; RTL` -> `DisplayObjectReload` |
| `$09:E480-$09:E53F` | 192 | Body | `DisplayObjectReload` | Class-2 toggle/enter body. |
| `$09:E976-$09:E979` | 4 | Thunk | `DisplayFrameShownRebuild_Entry` | `JSR $09:E97A; RTL` -> `DisplayFrameShownRebuild` |
| `$09:E97A-$09:E9BD` | 68 | Body | `DisplayFrameShownRebuild` | Palette B body; calls `$CE92` (`VramTilesFree`), `$E253` (`DisplayFrameBuild`), `$E7AD` (`UpdateDisplayObject`). |
| `$09:E9BE-$09:E9C1` | 4 | Thunk | `ObjectSpriteRebuild_Entry` | `JSR $09:E9C2; RTL` -> `ObjectSpriteRebuild` |
| `$09:E9C2-$09:E9FE` | 61 | Body | `ObjectSpriteRebuild` | Palette A body; calls `$CE92` (`VramTilesFree`), `$E253` (`DisplayFrameBuild`). |
| `$09:E9FF-$09:EA02` | 4 | Thunk | `DisplayObjectPoseSet_Entry` | `JSR $09:EA03; RTL` -> `DisplayObjectPoseSet` |
| `$09:EA03-$09:EA3B` | 57 | Body | `DisplayObjectPoseSet` | Class-2 C579 body; calls `$F540` (`BattleUnitGetStatus`) and `$02:C6C3`. |
| `$09:EA62-$09:EA65` | 4 | Thunk | `DisplayObjectPoseShow_Entry` | `JSR $09:EA66; RTL` -> `DisplayObjectPoseShow` |
| `$09:EA66-$09:EAB2` | 77 | Body | `DisplayObjectPoseShow` | LinkSprite first pass; calls `$EA03` (`DisplayObjectPoseSet`), `$E9C2` (`ObjectSpriteRebuild`), `$E377` (`ObjectPaletteCopy`). |
| `$09:EAB3-$09:EAB6` | 4 | Thunk | `DisplayObjectPoseShowB_Entry` | `JSR $09:EAB7; RTL` -> `DisplayObjectPoseShowB` |
| `$09:EAB7-$09:EAF0` | 58 | Body | `DisplayObjectPoseShowB` | LinkSprite/ToggleClass2Flag second pass; calls `$E7AD` (`UpdateDisplayObject`), `$E9C2` (`ObjectSpriteRebuild`). |
| `$09:EB41-$09:EB44` | 4 | Thunk | `Class2MoveUp_Entry` | `JSR $09:EB45; RTL` -> `Class2MoveUp` |
| `$09:EB45-$09:EB6A` | 38 | Body | `Class2MoveUp` | Class-2 MoveUp; calls `$E571` (`RenderChildSprites`)/`$E653` (`CommitChildSprites`). |
| `$09:EB6B-$09:EB6E` | 4 | Thunk | `Class2MoveDown_Entry` | `JSR $09:EB6F; RTL` -> `Class2MoveDown` |
| `$09:EB6F-$09:EB94` | 38 | Body | `Class2MoveDown` | Class-2 MoveDown; calls `$E571` (`RenderChildSprites`)/`$E653` (`CommitChildSprites`). |
| `$09:EB95-$09:EB98` | 4 | Thunk | `Class2MoveLeft_Entry` | `JSR $09:EB99; RTL` -> `Class2MoveLeft` |
| `$09:EB99-$09:EBBE` | 38 | Body | `Class2MoveLeft` | Class-2 MoveLeft; calls `$E571` (`RenderChildSprites`)/`$E653` (`CommitChildSprites`). |
| `$09:EBBF-$09:EBC2` | 4 | Thunk | `Class2MoveRight_Entry` | `JSR $09:EBC3; RTL` -> `Class2MoveRight` |
| `$09:EBC3-$09:EBE8` | 38 | Body | `Class2MoveRight` | Class-2 MoveRight; calls `$E571` (`RenderChildSprites`)/`$E653` (`CommitChildSprites`). |
| `$09:ECD1-$09:ECD4` | 4 | Thunk | `DisplayObjectStepToward_Entry` | `JSR $09:ECD5; RTL` -> `DisplayObjectStepToward` |
| `$09:ECD5-$09:EE61` | 397 | Body | `DisplayObjectStepToward` | DisplayObjectStepToward; PPU multiply update and child sync. |
| `$09:EE62-$09:EE65` | 4 | Thunk | `DisplayObjectLookSet_Entry` | `JSR $09:EE66; RTL` -> `DisplayObjectLookSet` |
| `$09:EE66-$09:EE9B` | 54 | Body | `DisplayObjectLookSet` | TwoPhasePaletteOp first pass. |
| `$09:EE9C-$09:EE9F` | 4 | Thunk | `DisplayObjectLookRestore_Entry` | `JSR $09:EEA0; RTL` -> `DisplayObjectLookRestore` |
| `$09:EEA0-$09:EED3` | 52 | Body | `DisplayObjectLookRestore` | TwoPhasePaletteOpB first pass. |
| `$09:F513-$09:F516` | 4 | Thunk | `SpawnTableLookup_Entry` | `JSR $09:F517; RTL` -> `SpawnTableLookup` |
| `$09:F517-$09:F53B` | 37 | Body | `SpawnTableLookup` | Spawn helper; `$7F:6F00` word-table lookup. |
| `$09:F55D-$09:F560` | 4 | Thunk | `BattleUnit0GetMonster_Entry` | `JSR $09:F561; RTL` -> `BattleUnit0GetMonster` |
| `$09:F561-$09:F57A` | 26 | Body | `BattleUnit0GetMonster` | Returns byte `$7F:600A` in A. |

## Nested helpers (9)

These call-discovered routines are reached by `JSR` from the newly mapped bodies, not directly from bank 2. All nine decode cleanly at MF=0 XF=0 and end in RTS.

| Range | Bytes | Instructions | Callers | Callees | Behavior |
| --- | ---: | ---: | --- | --- | --- |
| `$09:D495-$09:D4B4` | 32 | 20 | `SpriteWindowOpen` | `$02:C4C0` | Allocates the 32-byte sprite-window record from `$7F:81E8` through `$02:C4C0` with `A=$0120` and writes type 7. |
| `$09:D4B5-$09:D50F` | 91 | 47 | `SpriteWindowChainBuild` | `$DB30` (`AllocSpriteRecord`), `$D510` (`SpriteWindowChainFree`) | Allocates a node chain from the `$7F:81EC` free list, unlinks each node, clears `+$06`, attaches a sprite record through `$DB30`, and calls `$D510` when `$DB30` returns zero. |
| `$09:D510-$09:D541` | 50 | 28 | `SpriteWindowChainAlloc`, `SpriteWindowClose` | `$DB94` (`FreeSpriteRecord`) | Frees a node chain at X, calls `$DB94` when word `+$00` is nonzero, clears `+$00`, and pushes each node onto the `$7F:81EC` free-list head. |
| `$09:D542-$09:D57E` | 61 | 40 | `SpriteWindowOpen` | none | Computes `((A*$20 + X)*2 + Y)` with the PPU multiplier and returns the tilemap offset in X. |
| `$09:D57F-$09:D5AF` | 49 | 32 | `SpriteWindowChainBuild` | none | Rounds the 16-bit argument with `ADC #$0101`/`AND #$FEFE`, halves it, multiplies through `$4202`/`$4216`, and returns the row factor. |
| `$09:D5B0-$09:D64F` | 160 | 93 | `SpriteWindowOpen` | `$D57F` (`SpriteCountForRect`), `$D4B5` (`SpriteWindowChainAlloc`) | Emits a rectangle of tile records: loops over row and column counts, reads a word per source entry at Y, fills X-linked record fields, and advances Y by 4 or `$80` per row. |
| `$09:D733-$09:D7EB` | 185 | 91 | `SpriteWindowPlace`, `$D8C6`, `$D8ED`, `$D914`, `$D93B` | `$DBF1` (`SetSpriteAttr`) | Refreshes child sprite positions: applies `X+$01` bit-`$40`/`$80` centering to the Y=`X+$1C` child chain and calls `$DBF1` per child. |
| `$09:D7EC-$09:D80F` | 36 | 22 | `SpriteWindowPlace`, `$D8C6`, `$D8ED`, `$D914`, `$D93B` | `$DBD3` (`CommitSpriteRecord`) | Commits the child chain at `X+$1C`: walks the chain, calls `$DBD3` for each child, and advances through `+$06`. |
| `$09:D810-$09:D827` | 24 | 16 | `SpriteWindowPlace` | none | Sign-extends 8-bit A: masks A to `$00FF` and sets the high byte to `$FF` when bit 7 is set. |

## Reverse bank-2 targets

All 7 outgoing bank-9 to bank-2 edges resolve to 4-byte `JSR body; RTL` bank-2 thunks now declared in the entry table. Five forward to already-indexed bank-2 bodies; two forward to bodies added in the same pass. `$02:C63F` (`SquareRoot16`) is a 98-byte body that takes a 16-bit value in X and returns `floor(sqrt(X))` in A using the PPU divider (`$4204`/`$4206`/`$4214`), with X=0/1 shortcuts. `$02:C6C7` (`HighestBit16`) is a 30-byte body that returns the highest set-bit index of 16-bit X (0-15) in A, or `$FF` for zero; it requires XF=0, while XF=1 hits `BRK $0A` at `$C6D4`.

| From | Target thunk | Source body | Target bytes | Target body | Target name |
| --- | --- | --- | --- | --- | --- |
| `$09:D4A9` | `$02:C4C0` | `AllocSpriteWindowRecord` | `20 C4 C4 6B` | `$02:C4C4` | `Bank02_Routine_C4C4` |
| `$09:D678` | `$02:DD07` | `SpriteWindowOpen` | `20 0B DD 6B` | `$02:DD0B` | `Bank02_Routine_DD0B` |
| `$09:D6A8` | `$02:E24E` | `SpriteWindowOpen` | `20 52 E2 6B` | `$02:E252` | `Bank02_Routine_E252` |
| `$09:D6AE` | `$02:E2CA` | `SpriteWindowOpen` | `20 CE E2 6B` | `$02:E2CE` | `Bank02_Routine_E2CE` |
| `$09:D71C` | `$02:DD82` | `SpriteWindowClose` | `20 86 DD 6B` | `$02:DD86` | `Bank02_Routine_DD86` |
| `$09:EA23` | `$02:C6C3` | `DisplayObjectPoseSet` | `20 C7 C6 6B` | `$02:C6C7` | `HighestBit16` |
| `$09:ED55` | `$02:C63B` | `DisplayObjectStepToward` | `20 3F C6 6B` | `$02:C63F` | `SquareRoot16` |

## Verification notes

- All 32 bank-2 stubs begin with `22 lo hi 09 60` and target the 32 listed bank-9 thunks; the index reports 0 unresolved call sites in bank 2.
- All 32 bank-9 thunks begin with `20 lo hi 6B`, where the target is `thunk + 4`; all four MF/XF modes decode the same two instructions. The 7 reverse bank-2 thunks use the same `20 lo hi 6B` shape and the same target-next-byte layout.
- All 32 bank-9 endpoint bodies and the 9 nested helpers decode at MF=0 XF=0 with no BRK/COP and end in RTS. The 7 pre-indexed bank-9 bodies retain their earlier extents and now carry behavioral names. The new bank-2 sqrt body (`$02:C63F`) agrees in all four modes; the high-bit-index body (`$02:C6C7`) requires XF=0, while XF=1 hits `BRK $0A` at `$C6D4` after 12 instructions.
- Four-mode trace notes: six newly traced bank-9 bodies differ under MF=0 XF=1 (`$D4B5`, `$D654`, `$D6FB`, `$E480`, `$E97A`, `$E9C2`); each difference is recorded in the entry evidence. The remaining 19 newly traced bank-9 bodies and all 9 nested helpers agree across modes or differ only in instruction count with the same extent.
- Live Mesen2 verification (2026-12-18, JP field state frame 26456): the call stack `Bank02_Routine_AD8B+$5B` -> `CreateDisplayObject_Far` -> `CreateDisplayObject_Entry` -> `CreateDisplayObject` -> `DisplayFramePairBuild` -> `DisplayFrameBuild` -> `VramTilesUpload` -> `AllocTransferEntry` -> `ProcessTransferQueue` -> `FlushTransferQueueB` -> `MemCopyChunked` confirms the call edges at `$E468`, `$E350`, `$E30A`, `$CF89`, `$D085`, `$D203`, and `$D2F5`. A 120-frame exec count census over the 88 newly named bank-9 entries hit 51 of them; the live caller showed the `$CB18-$D355` block is a generic tilemap-buffer/transfer-queue API, so nine names were narrowed to tilemap terms (`$CB18` `VramTileOwnersInit`, `$CB70` `VramOwnerIdAlloc`, `$CBAB` `VramOwnerIdFree`, `$CD05` `VramTilesAllocRun`, `$CDA2` `VramTilesAlloc`, `$CE24` `VramTileOwnerAddr`, `$CE92` `VramTilesFree`, `$CEC5` `VramTilesUpload`, `$CFC5` `VramAddrToTile`). Pre-test snapshot: `artifacts/ghidra/bank9-name-verify-before.mss`.
- Entry windows do not overlap. Current JP index after phases 1-3A: bank 2 is 490 routines (386 confirmed, 104 observed), bank 9 is 291 routines (291 confirmed, 0 stubs); the JP total is 1,608 routines (1,493 confirmed, 115 observed), 2,959 call sites, 289 cross-bank edges and 0 unresolved.

## Controlled live probes for the six still-unhit bank-9 routines (2026-12-20)

Phase 3B closed the six bank-9 routines that had no natural live hit in any tested scene. Natural-scene coverage remains zero, but each routine was executed once from a controlled WRAM entry stub so its indexed body, final `RTS`, and state changes are verified. The probe record is `artifacts/ghidra/bank9-six-routine-evidence-20261220.json`; the pre-test snapshot is `artifacts/ghidra/bank9-controlled-before-20261220.mss` (frame 26807, loaded from `bank9-name-verify-before.mss`), and the emulator was restored to that snapshot with all breakpoints cleared after the probes.

### Natural-scene census

- From the pre-test snapshot, 120 frames (26807->26927) counted `NMI $00:8488` 119 times and each of the six target bodies 0 times.
- Prior-session natural runs covered the name-verify baseline (120 frames: `$09:D1D9` 75, `$09:D211` 17, all six target bodies 0), a 600-frame field-to-battle walk that entered a random battle (all six 0), and the dialogue-kanji, dialogue-pirate-coast, plus0b2-shop-test, live-entry-01-pirate-coast, battle-status-pretest, battle-status-battlecopy, wiki-leads-battle and rs1-battle-live states. NMI and other sanity breakpoints kept counting while the six stayed at zero.
- Static reachability agrees with the natural census. `$09:C781` has no real caller: `$02:8050` -> `$BD63` -> `$C140` -> `$AA40` -> `$C77D` is intact, but the only script lead at `$1D:80D8` is a misaligned store expression, not a `CALL $02:8050`. `$09:E81C` and `$09:E842` sit behind bank-2 stubs `$02:C551` and `$02:C556`, which have zero raw references in the ROM. `$09:E867` and `$09:E8C8` are reachable only through class-2 opcodes `$81`/`$82`; the tracked display-object corpus (544 streams, 257 roots) contains zero such tokens, and the `$02:8018` thunk that JSRs `$C347` has no literal reference. `$09:D152` requires `$7E:1980 != 8` on entry to `$09:D211`; every natural `$D211` call observed had `$1980 = 8`, and `$00:856E` restores 8 before the next flush.

### Controlled one-shot probes

Each probe used a WRAM stub and stopped at the routine's final `RTS`; the snapshot was reloaded after every routine. These are execution and behavior checks under forced entry, not natural frequency evidence.

| Routine | Entry / thunk | Controlled setup | Stop | Observed state change |
| --- | --- | --- | --- | --- |
| `TilePatternUpload4400` | `$09:C781` via `$09:C77D` | `JSL $09:C77D` from `$7E:F000`; `$7F:8024` pre-set to 1 so the inner `$02:BCFE` wait at `$02:BD32` completes | `$09:C7C3` (final `RTS`) | `$7F:81CC` 0->1; `$7F:8024` 1->0; `$7F:8300` queue descriptor/transfer fields updated. |
| `FlushTransferQueue` | `$09:D152` via `$09:D211` | `$00:1980` forced 8->7 (gate) and queue count `$7F:81CC = 1`; `JSR $09:D211` from `$09:0100` | `$09:D1D4` (final `RTS`) | `$7E:1980` 7 (forced); `$7E:1960` and `$7F:8300` queue descriptor fields updated by `$D211`/`$D152`; no VRAM bytes changed during the stopped single-step probe. |
| `RenderDisplayObject` | `$09:E81C` via `$09:E818` | `X = $7F:AF80` (active display-object record, id `$6000`), `JSL $09:E818` | `$09:E83D` (final `RTS`) | No net WRAM change beyond the stack; an idempotent re-render because the child sprite outputs already matched the active record. |
| `SetDisplayObjectAttr` | `$09:E842` via `$09:E83E` | `X = $7F:AF80`, `JSL $09:E83E` | `$09:E862` (final `RTS`) | `$7F:AF96` 3->1; eight child sprite records at `$7F:9309 + n*$10` (`+$09`) 3->1; eight OAM shadow bytes at `$7F:9563 + n*4` `$30`->`$10`; dirty flag `$7F:81F2` 0->1. |
| `FreeDisplayObject` | `$09:E867` via `$09:E863` | `X = $7F:AF80`, `JSL $09:E863` | `$09:E8C3` (final `RTS`) | 80-byte record `$7F:AF80-$7F:AFCF` zeroed; slot `$7F:8501` 0->`$80`; tilemap/sprite records at `$7F:8980` and `$7F:9309` cleared; OAM shadow at `$7F:9561 + n*4` `$37`/`$3F`/`$47`->`$F0`. |
| `DisplayObjectUnload` | `$09:E8C8` via `$09:E8C4` | `X = $7F:AF80`, `JSL $09:E8C4` | `$09:E938` (final `RTS`) | `$7F:AF81` `$10`->`$18` (OR `#$08` destroy flag); pointer fields at `+$12`, `+$3C`, `+$4C` zeroed; child pointers `$7F:AFA0-$7F:AFAF` zeroed; sprite/tilemap slots and OAM shadow cleared in the same regions. |

### Status of the six routines

- All six indexed bodies execute to their final `RTS` and produce deltas consistent with their static roles (`$C781` queues one transfer, `$D152` runs when its gate is opened, `$E81C`/`$E842` read the active display-object record, `$E867` clears it, `$E8C8` marks and tears it down).
- Natural live coverage for the six remains zero in tested scenes; they are documented as statically orphaned or gated, with controlled evidence kept separate from natural coverage.
- Controls and ROM identity: JP ROM SHA-1 `6ab826e716869d4065307186a09925dde7cd488d`, CRC32 `9684526d`; all probe hits used one-shot entry stops after the snapshot restore.

## Sources

- `rs1-baserom/roms/romancing-saga-jp.sfc` - JP ROM; bank-2 and bank-9 bytes.
- `rs1-baserom/artifacts/ghidra/jp-bank09-calls.json` - bank-9 routine and call report after the endpoint entries were added.
- `rs1-baserom/artifacts/ghidra/bank9-unresolved-bodies-job.json` and `bank9-unresolved-bodies-trace.json` - four-mode traces for 25 newly declared endpoint bodies.
- `rs1-baserom/artifacts/ghidra/bank9-nested-helpers-job.json` and `bank9-nested-helpers-trace.json` - four-mode traces for the 9 nested helpers.
- `rs1-baserom/artifacts/ghidra/bank2-reverse-trace-job.json` and `bank2-reverse-trace.json` - four-mode traces for the 2 newly declared bank-2 target bodies.
- `rs1-baserom/artifacts/ghidra/jp-bank02-calls.json` - bank-2 routine and call report after the reverse thunk entries were added.
- `rs1-baserom/artifacts/ghidra/add_bank09_unresolved_entries.py`, `add_bank09_nested_entries.py`, and `add_bank02_reverse_thunks.py` - entry-generation scripts and byte assertions.
- `rs1-baserom/tools/ghidra/entry-points.json` - declared entries, notes and evidence.
- `rs1-baserom/db-jp/code/index.json` - JP code index and call resolution.
- `rs1-baserom/RUNBOOK.md` - 5.22.4 counts and summary.
- `rs1-baserom/references/rs1-bank09-scroll-tilemap-api.md` - companion map for the `$09:C7E2-$09:CB13` scroll and tile-row API gap.
- `rs1-baserom/artifacts/ghidra/bank9-six-routine-evidence-20261220.json` - Phase 3B natural census and controlled one-shot probe record for the six still-unhit bank-9 routines.
- `rs1-baserom/artifacts/ghidra/bank9-controlled-before-20261220.mss` - restored pre-test snapshot (frame 26807) used for all six probes.
