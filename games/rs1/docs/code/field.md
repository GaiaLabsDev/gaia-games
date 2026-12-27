# Field

[RS1 code](README.md). The towns and dungeons where the party walks: entering a map, building and scrolling it, walking, NPCs, events started by tiles and NPCs, and the field commands that tie them to text and event scripts.

Blocks: field_main_loop, field_commands, map_load, map_npc_loader, map_build, map_rows_columns, field_tile_upload, field_tile_sheets, field_camera, field_screen_effects, field_party_walk, field_party_path, field_tile_checks, field_npc_checks, field_step_events, field_event_start, field_leader_sprite, field_npc_sprites, field_party_npcs, field_tile_animation, field_palettes_and_vram_queue, npc_movement. All of bank $01; the code runs with D = $1800.

## Overview

The field is driven by **field commands**: a word in $15F0 whose bits 8-11 pick the kind (FieldCommandDispatch, field_command_kinds). Text streams send them (bytes $04-$0F), events and tiles queue them, and the field runs them:

| Kind | Handler | What it does |
|---|---|---|
| 0-3 | FieldCmd_Kind0to3 | Runs text stream $15FA |
| 4 | FieldCmd_Field4 | Reloads the field |
| 5-8 | FieldCmd_Map | Enters map $15F0 - $0500; $08FF returns to the saved map and place |
| 9, $0A, $0C | FieldCmd_Event | Runs the event script numbered by the command's high byte; reloads the field when $15F2 bit 7 is set |
| $0B | FieldCmd_Sound | Sound command 1 with the command's low byte |
| $0D | FieldCmd_WorldBrowser | Opens the map screen (MapScreenSelectStart) with the low byte |
| $0E | FieldCmd_EventReload | Runs the event script of the high byte, then reloads the field |
| $0F | FieldCmd_Sub | Sub-commands from field_sub_handlers: party speed, screen effects, party steps (FieldSub_Vehicle) |

```mermaid
flowchart LR
  Cmd[Field command $15F0] -->|5-8| Map[FieldCmd_Map]
  Map --> Record[MapRecordLoad: tileset, NPCs]
  Map --> Build[MapBuild: both layers]
  Map --> Atlas[FieldTileAtlasBuild]
  Build --> Frame[FieldFrame]
  Frame --> Walk[Input and step]
  Walk -->|event tile, NPC, A button| Queue[$F0, FieldFrameEventDelay]
  Queue --> Cmd
  Cmd -->|0-3| Text[Text stream]
  Cmd -->|9, A, C, E| Event[Event script]
```

## Entering a map

FieldCmd_Map turns the screen off and, unless it returns to the saved place, saves the current map, position and facing ($111D, $111F/$1120). It reads the map's entry in map_entrances and its record through bank18_pointer_table: palettes, tiles, the two map streams, the NPCs. MapRecordLoad keeps an NPC entry only when the story flag nibble it names lies between the entry's low and high nibble, so NPCs come and go with the story. MapBuild runs the drawing commands of both streams (points, lines, rectangles, circles, fills, copies and blocks of tiles; map_build_ops) into the layers at $7E:6000 and $7E:2000; the streams sit in banks $16 and $17. FieldTileAtlasBuild then builds the map's 16x16 tile set with its attribute bits at $7E:A800.

## One step

FieldFrame (see [main-loop.md](main-loop.md)) calls the input handler picked by the direction of the last scroll (field_input_handlers). It sets the step speed (2 with a follower, otherwise from partyFacingSpeed; tile kinds can change it), then tries the pressed directions in a fixed order. PartyStepCheck and MapStepCheck look at the tile ahead on both layers and its attribute bits: carry set blocks the step. A step moves the leader a tile (LeaderStepUp and the others) and starts the scroll; the scroll handlers move the view by the speed each frame and write BG1 and BG2. As the view moves, a new row or column of map tiles is built (MapRowBuildA and the others) and queued for VRAM; FieldVramQueueStep sends at most one such transfer per frame.

Some tiles open or close as the party steps on and off them (MapTileStepOpen, MapTileStepClose). Animated tiles are run by MapTileAnimStep, one of 8 slots per frame.

## Events on the field

- **Event tiles**: the map record lists tiles with an event (MapEventTileFind); tiles plotted with the record mode of MapBuild are kept in a list at $153A and start their event when stepped on (MapRecordedTileEvent).
- **NPCs**: touching an NPC, or pressing A in front of one, starts its event from $147C (NpcTouchEventCheck, FieldButtonA, FrontNpcActivate). When $F6 bit 7 is set the NPC is turned to face the leader first (FieldEventStart).
- **Delay**: these set frame mode 2 (FieldFrameEventDelay), which lets the field run $F7 more frames and then runs the queued command $F0.

After an event FieldReloadAfterEvent can hide the NPC that ran it and reload the whole field (FieldMapReload).

## NPCs and sprites

Up to 31 NPCs per map. NpcsDrawAll draws each with 4 sprites by facing and walk frame; NpcPath_RunAll moves them along their paths, four per call. The first slots can hold the party members (VehicleNpcsSetup). The leader is drawn by LeaderDraw. Party paths (field_party_path) are scripted walks of the party, used by events and map entries.

The sprites themselves are written by small routines that each set the four OAM entries of one pose: NpcOamWriteDown/Up (the tiles chosen by the caller), NpcOamWriteLeftA/B and RightA/B (fixed tiles, right is left mirrored), their Alt versions for NPCs with $143E bit 7, and LeaderOamWrite0A-3B for the leader (by partyFacingSpeed bits 4-5 and the walk frame).

An NPC comes from the `_objects` list of its map record (MapRecordLoad). Each entry is a `map-object` of nine bytes and a path:

| Byte | Goes to | Meaning |
|---|---|---|
| 0 | | Story flag nibble n: nibble n of storyFlags (byte n / 2, the high nibble when n is even) |
| 1 | | Range: the NPC is placed only when high nibble <= flag value <= low nibble |
| 2, 3 | npcX, npcY | Tile position (not set when fieldRunFlags bit 7 is set) |
| 4 | $143E | Facing in bits 0-1, movement in bits 2-3 (0: no path), bit 7 the Alt sprite routines |
| 5 | $145D | Graphics block in bits 0-4 (below $18 from the map's tileset), bit 5 one frame only |
| 6, 7 | $147C | Event word, started when the leader walks into the NPC or talks to it |
| 8 | $7E:A400 + slot * 16 | Length of the path, then that many path bytes (NpcPathStep); 0 gives the path $01, $F1 |

`map-object-copy` ($FE, range, x, y) places another copy of the NPC placed last, tested against the flag nibble of the entry before. $FF ends the list.

## Routines

| Routine | Block | What it does |
|---|---|---|
| FieldCommandDispatch | field_commands | Runs field command $15F0 by its kind |
| FieldCmd_Map | map_load | Enters a map |
| MapRecordLoad | map_npc_loader | Reads the map record: tileset and NPCs by story flags |
| MapBuild | map_build | Draws both map layers from their streams |
| FieldTileAtlasBuild | field_tile_upload | The map's 16x16 tile set |
| FieldInputPad0-3 | field_party_walk | Buttons to steps, by the last direction |
| PartyStepCheck, MapStepCheck | field_tile_checks, field_step_events | Whether the tile ahead lets the party pass |
| FieldButtonA | field_step_events | Event or NPC in front of the leader |
| FieldEventStart | field_event_start | Starts the queued event: NPC event or map change |
| FieldMapReload | field_commands | Reloads the field after an event |
| FieldScreenEffectsStep | field_screen_effects | Fades, tints, flashes and mosaic, one step per frame |
| MapTileAnimStep | field_tile_animation | Animated tiles and palette cycles |

## Open

- Which maps use field command kinds 4 and $0D, and what the player sees then.
- FieldSub_Vehicle: the name says vehicle, the code sets $10FB/$10FC and steps the party (`revisit.md`).

## See also

- [main-loop.md](main-loop.md): FieldFrame and the frame modes.
- [text-scripts.md](text-scripts.md) and [event-scripts.md](event-scripts.md): what field commands start.
- [menus.md](menus.md): the Y and Start buttons.
- [README.md](README.md).
