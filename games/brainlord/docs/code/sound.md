# Sound

Part of [How the program works](README.md).

Code: the driver interface at `$C4:8000`–`$C4:89A3` (it calls itself "dboot ver1.03r") and the sound manager at `$C8:B800` ("sndmnger (c)1993 Opus corp."), which queues the requests of the game.

## The sound package

In the original ROM all sound data is one package from `$C4:89A4` to `$C8:AB71`. It uses only the upper half of each bank (`$8000`–`$FFFF`): after `$C4:FFFF` it goes on at `$C5:8000`. Numbers in it are big-endian unless noted. The header holds six 32-bit offsets, counted from the start of the header (`SoundPackageFind`, which takes the header's address as `#$&sound_header` and `#$*sound_header`):

| Section | Starts at | Content | Read by |
|---|---|---|---|
| sets | `$C4:89BC` | word: number of sets; per set its size (little-endian word) and three lists of a byte count and bytes: instruments, effects, songs | `SoundSetRead` |
| instruments | `$C4:9440` | word: 71; per instrument offset and size; then 16 bytes per entry, byte 12 = sample | `SoundSendInstruments` |
| samples | `$C4:9A0E` | 54 × 8 bytes: offset (32 bits), size, loop point; then the BRR data | `SoundSendSamples` |
| driver | `$C6:A440` | program for the sound chip: 6,579 bytes to `$0800`, start at `$0812` (little-endian, format of the chip's boot ROM) | `SoundDriverSend` |
| effects | `$C6:BDFC` | word: 77; per effect offset (32 bits), a zero word, size | `SoundSendEffects` |
| songs | `$C6:D3B6` | word: 32; the same as effects | `SoundSendSongs` |

To play a song, `SoundSongSetFind` looks for a set (of 31) that has the song in its third list. If the loaded set does not have it, the whole set is sent to the sound chip: only the instruments, samples, effects and songs it names.

`npm run local brainlord sound-package.mjs` prints the package; `--list` shows every piece. The pieces fill the range without a gap, except one zero byte after the driver.

## Files

| Files | Content |
|---|---|
| `system/sound_tables.asm` | `sound_header` (the six section offsets), `sound_sets`, `sound_instruments` with the instrument zones, `sound_sample_table` |
| `system/sound_effects.asm`, `system/sound_songs.asm` | `sound_effect_table`, `sound_song_table` |
| `sample_00`–`sample_53` | BRR samples |
| `sound_driver` | the sound chip program |
| `effect_00`–`effect_76` | sound effects |
| `song_00`–`song_31` | songs |

The tables are structs (`regions/us/structs.json`) with four member types of the baserom (`src/sound-types.ts`), written `!label` where they name a file or part:

| Type | Value |
|---|---|
| `SoundOffset32` | 32-bit offset from the start of the table that holds it (the header: from the header), counted over upper halves of banks |
| `SoundOffset16` | 16-bit offset of an instrument's zones from the start of the instrument table, added as it is: the zones follow the table in the same half bank |
| `SoundSize` | 16-bit size of the file the offset before it names |
| `BigWord` | a 16-bit number, high byte first: counts, loop points |

`sample_entry < !sample_05, !sample_05, #$06C0 >` is offset, size and loop point of a sample. A set reads `sound_set < #$0068, #1C, [ instruments ], #47, [ effects ], #02, [ songs ] >`: its size word (little-endian, the bytes after it) and three counted lists.

Every sound file has `upper: true` and `split` in `regions/us/files.json`: it goes only into upper halves and may run on into the next bank. The table blocks stay in the upper half they were found in. Samples 16 and 47 and songs 3 and 21 run over the end of a bank half in the original ROM.

## Replacing a sample, song or effect

Replace the file; it may have another size. The rebuild places it anywhere in an upper half and writes its offset and size into the table.

- One file can have 65,535 bytes at most, and a set has to fit into the memory of the sound chip.
- The loop point of a sample (the last value of its `sample_entry`) is not changed. Set it by hand.
- A set's size word counts the bytes after it: change it with the lists.
- Adding an entry means adding it to its table and raising the table's count.

Checked: the normal build (no `pinnedLayout` since 2026-12-25) moves every table and file, and the sound chip's memory after the title song is loaded matches the pinned build in every byte that does not change from run to run.

## Who asks for a song

The map entry's word at +21 ([room-loading.md](room-loading.md)) and the events `2F` and `30`. In the map entries the low byte is the song and the high byte is a set that holds it (`$1519` = set 21, song 25); `$FFFF` keeps the current song. One entry has `$3030`, which fits no set. The song format itself and the names of the songs are not worked out.

## Routines

The game talks to the sound code in two layers. The sound manager (`sound_queue`, `sound_manager`) keeps the requests of a frame; the upload code (`sound_upload`, entered through `SoundCall` with a function number) talks to the sound chip through its four ports.

| Routine | What it does |
|---|---|
| `SoundQueuePush` | The call of the game for a sound: puts the sound id in A into the ring at `$7E:5540` |
| `SoundQueueRun` | Once a frame, from the main loop and the title sequence: hands one queued sound to the driver interface |
| `MusicPlay` | Starts track A |
| `MusicStop` | Sends command `$3B`; the callers then wait 32 frames |
| `SoundSetStereo`, `SoundSetMono` | The stereo or mono setting (config menu, start-up, title sequence): function `$19` with 0 or 1, then `$3D` or `$3C` to the chip |
| `SoundRingPush`, `SoundRingPushNew` | Put a command into the ring at `$1F84`–`$1F93`; the second one drops it when it is the last one pushed |
| `SoundRingRun` | Takes one command from that ring: with bit 7 a song (function `$13`), otherwise an effect written to port 1 once the chip has answered |
| `SoundCallDispatch` | Runs upload function A from `sound_call_table_048031`, with direct page `$1F00` |
| `SoundFn13Song` | Function `$13`: plays song Y, sending its sound set first when the loaded set lacks it (`SoundSongSetFind`) |
| `SoundSetSend` | Sends one set: its instruments, the samples they use (each once), the effects and songs, then the number tables |
| `SoundPackageFind`, `SoundSetRead` | Read the six section pointers of the package, and the three lists of a set |
| `SoundDriverStart`, `SoundDriverSend` | Send the driver with the protocol of the chip's boot ROM and wait until it answers `$0968` on port 2 |
| `SoundSendAddress`, `SoundSendWord`, `SoundSendBlock` | The transfer: an address, then words on port 2, each waiting for the echo on port 0; a block goes on in the next upper bank half |

## See also

- [main-loop.md](main-loop.md): where the sound queue is sent
