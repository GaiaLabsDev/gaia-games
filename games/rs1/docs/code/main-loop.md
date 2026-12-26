# Main loop, boot, NMI and IRQ

[RS1 code](README.md). How the game starts, how one frame runs, and what happens in vertical blank.

Blocks: engine_boot, engine_frame_wait, engine_vblank_nmi, engine_joypad, engine_ppu_setup, engine_far_jumps, scene_launch, field_main_loop, display_irq (its IRQ part).

## Overview

At power-on, Reset sets native mode, the stack at $1F1F, DB = $00 and D = $1200, blanks the screen and calls InitHardware: work RAM cleared, PPU registers set, the sound driver uploaded, the random seed taken from the horizontal counter, then NMI, the joypad auto-read and the IRQ turned on. It goes on to the title (TitleFarJump_Boot). SoftReset does the same without the forced blank and enters the title at TitleFarJump_Title; an event script reaches it at the end of event_script_2nd_0E.

There is no single main loop. Each mode runs its own loop and calls WaitFrame once per frame: the title, the text scripts (while a stream waits), the menus, and the field. Once the game has started (GameStartContinue or GameStartNew after the title), the field loop FieldFrame is where the game spends most of its time (inferred).

```mermaid
flowchart TD
  Reset --> InitHardware --> Title
  Title -->|stream 9 or $0A| GameStart[GameStartContinue / GameStartNew]
  GameStart --> FieldStart --> FieldFrame
  FieldFrame -->|WaitFrame| NMI
  FieldFrame -->|field command| TextStream[Text stream]
  TextStream -->|WaitFrame| NMI
```

## One frame

WaitFrame runs the per-frame services, then sets frameWaitFlag ($1206) to 1 and waits until the NMI clears it. The services, in order: blinking windows (WindowBlinkAll), the window HDMA (FarJumps, WindowHdmaEnable), the BG3 scroll HDMA, the two alternating OAM buffers (OamShadowAlternate, OamShadowAlternate2), and ActorSlotsFrameStep of the display engine. While $16C0 is set, the screen is blanked during the services and turned on again after the wait. While $19A0 is set, WaitFrame returns at once.

In vertical blank the NMI (Nmi, Nmi_VramDma_Service) sends the OAM shadow at $1A00 by DMA channel 6, starts the DMA transfers queued in vblankDmaRequest (channels 3, 4, 5 and 7, with their VRAM or CGRAM addresses), counts the play clock ($119E/$119F, one minute every $0E10 frames), clears frameWaitFlag, and goes on to NmiHdmaAndPads: the HDMA channels in $05, the joypads (ReadJoypads) and the key repeat (PadAutoRepeat).

The IRQ belongs to the display engine. IrqHandler jumps to IrqWrapper in bank $02, which runs IrqFrameHandler: unless displayUpdateLock is set it sends the transfer queue and the OAM shadow of the display engine, counts irqFrameCount, waits for the next frame (WaitFrame_Bank02, so WaitFrame runs inside the IRQ), runs FrameDisplayUpdate and releases the sent transfer entries. IrqEnable and IrqDisable turn it on and off around display engine scenes (see display_irq).

## The field loop

FieldStart sets D = $1800, enters the map in mapEntryId (FieldCmd_Map) and goes to FieldMainEntry, which draws the sprites and starts FieldFrame. FieldFrame, once per frame: WaitFrame, the screen effects, the scroll step picked by the direction of the last step (field_scroll_handlers), counters, tile animation, the VRAM queue; then, when no transfer is pending and $04 bit 7 is set, the input handler (field_input_handlers), the NPC and leader sprites, and the NPC paths. It ends by jumping through field_frame_modes: FieldFrame again, FieldFrameLayerSwitch or FieldFrameEventDelay.

## Routines

| Routine | Block | What it does |
|---|---|---|
| Reset | engine_boot | Power-on vector: CPU state, InitHardware, then the title |
| SoftReset | engine_boot | Restart without power-on, into the title |
| InitHardware | engine_boot | Clears RAM, sets the PPU, uploads the sound driver, seeds the random numbers, turns NMI and IRQ on |
| WaitFrame | engine_frame_wait | Per-frame services, then waits for the NMI |
| WaitForButton | engine_frame_wait | Waits frames until a button is pressed |
| Nmi, Nmi_VramDma_Service | engine_vblank_nmi | OAM and queued DMA in vertical blank, the play clock |
| NmiHdmaAndPads | engine_vblank_nmi | Starts HDMA, reads the joypads, key repeat |
| ReadJoypads, PadAutoRepeat | engine_joypad | JOY1 to $1200, JOY2 to $1213; repeat after $30 frames, then every 8 |
| IrqHandler, IrqWrapper, IrqFrameHandler | engine_frame_wait, display_object_far_jumps, display_irq | The IRQ: the display engine's uploads and frame |
| GameStartContinue, GameStartNew | scene_launch | System stream 9 (continue) or $0A (new game), then field, stream $100 or title by $16B8 |
| FieldStart, FieldMainEntry, FieldFrame | field_main_loop | Enter the field and run it frame by frame |

## Open

- SoftRestart, the L+R+Start+Select check in ReadJoypads, is never reached: no branch follows its compare.

## See also

- [text-scripts.md](text-scripts.md): the text interpreter that the field and the title start.
- [README.md](README.md): banks and how the systems connect.
- [ram-map.md](../ram/ram-map.md): the direct page names of D = $1200 and $1800.
