# Code and scripts that nothing reaches

These parts decode cleanly as code, display scripts or event scripts, but no instruction, pointer or script in the ROM reaches them. Each was searched for as a `JSR`, `JSL`, `JMP`, `JML`, a 2- or 3-byte pointer and a pointer minus 1 (for an `RTS` jump), and in the decoded scripts. They were typed `Byte` and named `data_*` until 2026-12-26 (plan item M1.2). Each part has a note in its block with what it does.

Nothing here proves that the game never runs them: a pointer that the code builds at run time would not show up in a search. A code/data log of a long playthrough would show it.

## Routines

| Part | Where | Block | What it does |
|---|---|---|---|
| `UpdateDisplayObjectWobble` | $02:AB61 | actor_slots | Updates a display object with its byte +$04 moved by `wobble_offsets` (a wave of 8), then puts it back and steps the phase at +$02 |
| `VramZeroFill_Far`, `VramZeroFill` | $02:C6E6, $02:C6EA | runtime_library | Queues fill transfers of zeros (`zero_fill_byte`) in pieces of $1000 bytes, then waits for the IRQ. The last entry writes its source to +$0E, not +$0C (open) |
| `TitleSaveSlotsCheck` | $03:82D2 | title_screen | Compares the checksums of the three save slots, like the check in the opening at $03:81DB; runs on into TitleChoiceSet81 |
| `LoadGameZeroThenEnding` | $03:8D5D | ending_scenes | `LDA #0`, LoadGame, then runs on into EndingMain |
| `PlaySound80Twice` | $00:DD31 | menu_helpers | `JSR PlaySound80`, then runs on into PlaySound80 |
| `SoundSampleSlotsUpdateAll` | $04:82AC | audio_service | `LDX #$1E`, then runs on into SoundSampleSlotsUpdate |

## Display scripts (bank $1E, block display_objects)

| Part | Where | What it does |
|---|---|---|
| `data_1ED380` | $1E:D380 | Calls and tilemap uploads; no end, runs on into the next script |
| `data_1ED3DE` | $1E:D3DE | 32 children of display_pierce_hit, waits, ends |
| `data_1EDBA7` | $1E:DBA7 | Draws an actor, a descriptor, then a tail jump |
| `data_1EEB27` | $1E:EB27 | Eight calls of one script, ends |
| `data_1EF02F` | $1E:F02F | Blits $1B and $1C in turn, eight times, ends |
| `data_1EF40C` | $1E:F40C | Two scripts of blits and descriptor copies, each ending in a loop |
| `data_1EF59C` | $1E:F59C | Six children, waits, ends |
| `data_1EF8A1`, `data_1EF8B2` | $1E:F8A1, $1E:F8B2 | The same three ops: wait for the children, 4 frames, end |
| `data_1EF921` | $1E:F921 | Two blits and a loop |
| `data_1EFA33` | $1E:FA33 | A call, waits, then a tail jump |
| `data_1EFB09` | $1E:FB09 | A tilemap upload; no end, runs on into the next script |

## Event scripts (bank $1D, block event_scripts)

| Part | Where | What it does |
|---|---|---|
| `event_servants_f8_battles` | $1D:BEB4 | Four times: sets value $F7 to $0ED4-$0ED7, reloads the field and shows a text ($0375, $0375, $021A, $0238); then ends |

## Not code

Parts with no reader that do not decode as code or scripts (fill, noise, unread tables) are on [unknown-data.md](unknown-data.md).
