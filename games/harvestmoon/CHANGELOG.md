# Changelog

## 0.4.0 (2026-12-29)

Reached M4 Code reached in us.

- The US ROM rebuilds from the map to the exact original
- About a third of the ROM is mapped, among it the code that recorded play sessions ran: the intro, a new game, work on the farm and the change of day
- 132 packed scene graphics and maps unpack with a codec for the game's own compression, and 117 palettes are files of their own
- Scene headers, door exits and the songs of each season are tables with named fields, and the farm, mountain and town maps are named
- Most of the ROM is still raw bytes, and most labels have neutral names

## Metrics

### 0.4.0

- Metrics us: the tools count a file whose type reads as Binary (here Packed, five blocks with no known reader) as not mapped; 4 bytes fewer count as verified, without a change of the map.
- Metrics us: one more raw block, 1FCA19 (2178 bytes), an old Binary entry of the first census in bank $BF; the step that typed the song and palette tables of bank $80 does not touch that bank, and why it counts now is not found yet (local plans/revisit.md).
