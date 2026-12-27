# Sound

[RS1 code](README.md). How the game talks to the sound chip: it sends a driver program to the SPC700 once, then for each song sends the song's sequence and the samples it needs. Everything else (notes, instruments, effects) is the driver's work and is not decoded here.

Blocks: audio_service (bank $04 code), audio_tables, the files spc_driver, audio_seq_00 to audio_seq_2c (45 sequences) and audio_samples_00 to audio_samples_1b (28 sample sets).

## Overview

Code that wants a sound writes a command to soundCommand ($1700, with three argument bytes at $1701-$1703) and calls SoundCommandFar ($04:8004). The field, the title, the menus, the opening, the ending, text commands, event scripts and the display engine all do this; field command kind $0B sends one from a text stream ([field.md](field.md)). The sound service runs with D = $1700, so its variables are at $1700-$17FF ([ram-map.md](../ram/ram-map.md), "Direct page").

```mermaid
flowchart LR
  Caller[Field, menus, scenes, scripts] -->|soundCommand $1700-$1703| Run[SoundCommandRun]
  Run -->|$80 and up| Send[SoundCommandSend: ports APUIO0-3]
  Run -->|1 or $70| Song[Song start]
  Song --> Seq[Sequence from audio_sequence_pointers]
  Song --> Smp[SoundSamplesUpload]
  Seq --> Send
  Smp --> Send
```

## Driver upload

UploadSoundDriverFar ($04:8000) runs SoundDriverUpload: it sends spc_driver with the SPC700's boot handshake ($BBAA, then blocks of address and bytes). When the driver is already running (a marker in the sound RAM), it only clears the sound state at $1700-$17FF and $1F20-$1FFF.

## Commands

SoundCommandRun reads the command and clears it:

| Command | What happens |
|---|---|
| $00 | Nothing |
| $01 | Start song $1701 with arguments $1702-$1703 |
| $70 | Start the song saved by $F0/$F1 again |
| $80-$FF | Sent to the driver as it is (SoundCommandSend); $F0 and $F1 first save the song playing |

SoundCommandSend writes the arguments to APUIO1-3 and the command to APUIO0, waits until the driver echoes it, then clears the ports and soundCommand. What each driver command $80 and up does is open, apart from $81 (new arguments for the song playing, see below).

## Songs

A song start (after SoundCommandReturn, which is also the common exit) works like this:

- a song number of $80 and up is sent raw (SoundCommandSendRaw);
- if the song is already playing, only its arguments are sent, as driver command $81;
- otherwise the song playing is kept in soundSavedSong (unless its number is $80 and up), the new number goes to the driver, and the song's sequence is sent: audio_sequence_pointers gives a 3-byte pointer per song (number times 3); the sequence starts with its length (2 bytes) and its bytes go out two at a time, to SPC address $2000 by the look of the transfer command;
- then the samples the song needs are listed from song_sample_ids (16 sample ids per song, $20 bytes, typed song_samples) into samplesNeeded ($17E0). SoundSampleSlotsUpdate drops samples that are loaded but no longer needed (driver command 7), SoundSamplesUpload sends the missing ones from audio_sample_pointers (driver command 3), and SoundSampleDirUpload sends the sample directory (driver command 2). The loaded samples are tracked by slot: sampleSlotIds, sampleSlotAddress and sampleSlotSize.

SoundRomPointersMap turns a 3-byte table pointer into the bank and address to read: a value below $050000 is a CPU address (bank $04), and a value from $050000 up is the file offset plus $28000, which reaches the upper halves of banks $05-$09 only. The module type AudioPointer (types/index.mjs) writes both forms and fails the build for a file placed past file offset 0x50000; sequences and sample sets can run across a bank end (see [file-notes.md](file-notes.md)).

## Routines

| Routine | What it does |
|---|---|
| UploadSoundDriverFar, SoundDriverUpload | The driver to the SPC700 |
| SoundCommandFar, SoundCommand, SoundCommandRun | Runs the command at $1700 |
| SoundCommandReturn | Common exit; the song start follows it |
| SoundSampleSlotsUpdate, SoundSamplesUpload, SoundSampleDirUpload | Samples for a song |
| SoundCommandSend, SoundCommandSendRaw | Command to the driver through the ports |
| SoundRomPointersMap | Table pointer to bank and address |

## Open

- Which song number is which piece of music.
- The driver commands $80 and up, and the meaning of the song arguments.
- The meaning of sample_setting_table_d200 and sample_setting_table_d240 (sent to the driver with each sample), and the sequence and sample formats inside the driver.
- SoundSampleSlotsUpdateAll: 3 bytes between two routines of audio_service that nothing reads.
- spc_upload_unwritten_tail: bytes between the driver blocks and the pointer tables that nothing reads.

## See also

- [field.md](field.md): field command $0B.
- [ram-map.md](../ram/ram-map.md): the sound variables.
- [README.md](README.md).
