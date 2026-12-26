# Display engine

[RS1 code](README.md). The sprite and window engine of banks $02 and $09: display scripts move objects, draw sprites and windows, change palettes and scroll BG1 and BG2. It draws the formation grid and the actor slots; which scenes of the game use it is open.

Blocks: the `system/display_objects` code blocks (display_engine_start, display_object_runtime, display_irq, the `display_object_*` op blocks, actor_slots, formation_grid, sprite_canvas, oam_sprites, palette_slots, palette_buffers, palette_presets, object_palettes, window_objects, window_tiles, map_buffer, tilemap_rows, bg1_scroll, bg2_scroll, vram_transfer_queue, mem_copy_chunked, battle_units, sprite_descriptors, the far call and entry blocks) and runtime_library.

## Overview

The engine is compiled C: each routine sets D to its own stack frame, and the data bank is $7F, so `$81E4` in its code is $7F:81E4. Its variables start at $7F:8020; its buffers come from a heap at $7F:8264 and up ([ram-map.md](../ram/ram-map.md), "Display engine RAM").

Other code enters it through the entry table at $02:8000 (display_object_far_jumps), mostly from event scripts with `ev_call`:

- **DisplayStart1, 2, 3** turn the screen off (ScreenInitMode1), set displayFlags to 1, set up every pool (DisplayEngineInitRoll, which also rolls a formation, or DisplayEngineInitSingle) and run a start script (RunStartScript1-3).
- **DisplayQueueRunA and B** run the queued display scripts once with the IRQ on.
- **FormationStepRun** runs one formation step and the actors' row scripts.
- **DisplayEngineStop** turns the IRQ off.

```mermaid
flowchart LR
  Event[Event script ev_call] --> Start[DisplayStart1-3]
  Start --> Pools[Heap and pools]
  Start --> Scripts[Display scripts]
  IRQ[IrqFrameHandler] --> Queue[Transfer queue to VRAM]
  IRQ --> Oam[OAM shadow upload]
  IRQ --> Regs[FrameDisplayUpdate: BG scroll, INIDISP, COLDATA]
  Scripts --> Records[64 records]
  Records -->|ops| Sprites[Sprites and canvas]
  Records -->|ops| Windows[Windows and map buffer]
  Records -->|ops| Palettes[Palettes]
  Sprites --> Oam
  Windows --> Queue
  Palettes --> Queue
```

## Display scripts

A display script is a byte string; each running script has a record, one of 64 nodes of $40 bytes at displayObjectPool ($7F:9E00). DisplayRecordStep reads the op byte at the record's script pointer (+$0A, bank +$0C) and calls one of the 256 handlers in display_object_op_handlers; the handler returns the next pointer, and 0 ends the record (DisplayRecordFree). Records form trees: a child copies the first $12 bytes of its parent (so it starts where the parent stands) and links in through +$14 (first child), +$16 and +$18. DisplayScriptsRunFrame steps every record once, then waits for an IRQ frame.

The ops, by group (one block each):

- flow: calls, returns, repeats, waits for children (display_object_flow, display_object_stack);
- children: spawn one, 6, 16, 32 or a rectangle of them (display_object_spawn);
- motion: move by steps, set and draw frames (display_object_motion, display_object_movement);
- colour and sound: palettes, the fixed colour, brightness, sound commands (display_object_colour, display_object_palettes);
- windows: open, lay out and close sprite windows (display_object_windows);
- scroll and fades: BG1 scroll, fades, palette rows (display_object_scroll);
- descriptors and blits: sprite descriptors, drawing into the canvas (display_object_descriptors).

## Frames and the IRQ

The engine draws in the IRQ. IrqFrameHandler, unless displayUpdateLock is set, sends the transfer queue (ProcessTransferQueue) and the OAM shadow (OamBuildCopy); then it counts irqFrameCount, waits for the next frame, writes the BG1 and BG2 scroll shadows and the INIDISP and COLDATA shadows (FrameDisplayUpdate) and releases the sent transfer entries. Code that changes OAM, the queue or objects raises displayUpdateLock around the change. WaitIrqFrame lets a script loop wait for the next IRQ frame.

## Pools

DisplayEngineInitPools sets up, all from the heap: the transfer queue (8 entries), the sprite records and the OAM shadow, the tilemap buffers, the display object table, the map layer (mapBuffer, windowViewSlots, the map layer palette), the sprite windows, and (SpriteBuffersInit) object slots, sprite chains, the canvas cache, the descriptor slots and the two sprite palettes. The heap block map is heapMap ($7F:8080).

- **Sprites:** a frame from sprite_frame_table is measured, drawn into a canvas and placed as a chain of hardware sprites (ObjectLoadFrame, sprite_canvas). Sprite records are rebuilt into the OAM image at oamBuildBuffer when spriteRecordsDirty is set; OamBuildCopy copies it to the OAM shadow at $00:1A00 that the NMI sends.
- **Palettes:** paletteShadow holds 32-byte palettes with a backup $200 bytes later; PaletteAlloc claims one in a range, PaletteRotate, PaletteSave and PaletteRestore work on it, PaletteQueueUpload sends it to CGRAM.
- **Windows:** a window object (window_objects) is a picture made of parts copied into a tile buffer (window_tiles) and placed in the map buffer (map_buffer), up to 5 at once; WindowDissolveStep clears it pixel by pixel.
- **Formation grid and actor slots:** see formation_grid and actor_slots; FormationSelect picks a formation from the formation tables in bank $1E.

## Routines

| Routine | Block | What it does |
|---|---|---|
| DisplayStart1-3 | display_engine_start | Screen setup, pools, a start script |
| DisplayEngineInitSingle, DisplayEngineInitRoll | display_engine_start | Every pool of the engine; Roll also rolls a formation |
| DisplayRecordSpawn, DisplayRecordStep, DisplayRecordFree | display_object_runtime | Start, run and end a display script record |
| DisplayScriptsRunFrame | display_object_runtime | Steps every record, waits an IRQ frame |
| HeapInit, HeapAlloc, HeapFree | display_object_runtime | The heap at $7F:8264 and up |
| IrqFrameHandler | display_irq | Uploads and register writes once per frame |
| ProcessTransferQueue | vram_transfer_queue | Sends queued VRAM transfers |
| RebuildOamShadow, OamBuildCopy | oam_sprites | Sprite records to OAM |
| PaletteAlloc, PaletteQueueUpload | palette_slots | Palettes in the shadow and to CGRAM |
| FormationSelect, FormationStep | formation_grid | Picks a formation, moves the grid |
| ActorSlotsFrame | actor_slots | Per-frame step of the 6 actor slots (blinking of the selected one) |

## Open

- Which scenes of the game use the engine, and what the formation grid and actor slots show (probably the enemies and the party in battle).
- The per-kind fields of display objects are not named yet; display records, display objects (kind), object slots, sprite records, formation cells and window objects are (records.json, [ram-map.md](../ram/ram-map.md), "Records in RAM").

## See also

- [event-scripts.md](event-scripts.md): `ev_call` starts the engine.
- [main-loop.md](main-loop.md): the IRQ and WaitFrame.
- [rs1-bank02-display-object-opcodes.md](../reference/rs1-bank02-display-object-opcodes.md) and [rs1-bank09-display-object-farcalls.md](../reference/rs1-bank09-display-object-farcalls.md): older research tables of the ops and the far calls.
- [README.md](README.md).
