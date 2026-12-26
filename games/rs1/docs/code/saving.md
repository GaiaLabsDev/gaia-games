# Saving

[RS1 code](README.md). How a game is written to and read from the battery-backed SRAM of the cartridge.

Blocks: save_slots (SaveGame, LoadGame, SaveSlotChecksum), with the entry points in engine_entry_jumps and engine_frame_wait. The save and load menus are text streams (TextSys_Save and TextSys_Load in screen_setup; see [menus.md](menus.md)).

## Slots

SRAM is at $70:0000. A save slot is $A00 bytes; slot n starts at n x $A00. The title and the game start look for slots 0, 1 and 2 only, and the byte at $70:1E00, where a fourth slot would start, holds the number of the last slot used (TitleCheckSaves and OpeningSequence). SaveGame takes the slot number in A (low 2 bits) and writes it there too.

| Slot offset | Contents |
|---|---|
| +$000 | The 6 party records ($7E:0000-$02FF), $4C bytes each |
| +$1C8 | 23 more character records ($7E:0300-$0F7F), $44 bytes each |
| +$800 | The global block $7E:1000-$11FB (money, items, story flags, map position) |
| +$9FC | Checksum: the sum of the $4FE words before it (SaveSlotChecksum) |
| +$9FE | Marker $CDCD: the slot holds a game |

SaveGame clears the slot, writes the parts above, then the checksum and the marker.

## Records

Character records are $80 bytes ([ram-map.md](../ram/ram-map.md), party records), but only part of each is saved:

| Record bytes | Saved as |
|---|---|
| +$00-$07 | The name, copied (party records only) |
| +$08-$09 | Not saved; zero after a load |
| +$0A-$1D | Copied |
| +$1E-$25 | Not saved; after a load a copy of +$16-$1D (the live stats start equal to the saved ones) |
| +$26-$43 | Three arrays of 5 two-byte entries (magic levels, their maximum, the learned-spell masks), packed into 15 bytes by SaveRecordPack |
| +$44-$64 | Copied |
| +$65-$7F | Not saved |

SaveRecordPack keeps one byte of each two-byte entry: the first byte of the entry in all three arrays, or, when all three first bytes are zero, the second byte with bit 7 set on the first array's byte. SaveRecordUnpack reverses this. So a record can hold values for only one of the two bytes of an entry at a time; which pairs of magic schools these are is open.

For the 23 records from $7E:0300 the name is not saved, and their saved part starts at +$0A.

## Loading

LoadGame takes the slot number in A. It first checks the checksum (a bad one returns 1, LoadGameBadChecksum) and the marker (a missing one returns 0, LoadGameBadMarker); a good slot is read back and returns $FF. For each party record it also sets +$71 and +$7B to $7E, the battle action bytes ([battle-menus.md](battle-menus.md)). TextSys_Load keeps the result in loadResult for TextSys_OnLoad to branch on.

## Game start

The title shows the continue line only when a slot has the marker (TitleCheckSaves). After the player picks on the title, OpeningSequence starts the continue menu (GameStartContinue, system stream 9) when bit 0 of the title choice byte $1259 is set and a slot has the marker and a correct checksum; otherwise it starts a new game (GameStartNew, stream $0A). See [main-loop.md](main-loop.md).

## Routines

| Routine | Block | What it does |
|---|---|---|
| SaveGame | save_slots | Writes a slot |
| LoadGame | save_slots | Checks and reads a slot |
| SaveRecordPack, SaveRecordUnpack | save_slots | The three magic arrays of a record |
| SaveSlotChecksum | save_slots | Sum of a slot's words |
| TitleCheckSaves | title_screen | Whether the title shows the continue line |

## Open

- Which magic schools share an entry of the packed arrays, and whether the game ever lets both bytes of an entry be set.
- Whether slot number 3 can be passed to SaveGame at all (its area would overlap $70:1E00).
- TitleSaveSlotsCheck in title_screen is a copy of the slot checks that nothing reaches; see revisit.md.

## See also

- [menus.md](menus.md): the save and load menus.
- [ram-map.md](../ram/ram-map.md): the party records and the global block.
- [README.md](README.md).
