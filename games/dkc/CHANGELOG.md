# Changelog

## Unreleased

- Metrics us: the first boot-jungle census splits Binary pages into Code and data parts, so 210 new raw data blocks of 64 bytes or more appear; they are the same raw data bytes, not newly left untyped. The 23,939 orphan Binary type entries that split data at meaningless places were removed.
- M4 us: typed the 15 called targets (and cascade helpers read from the Mesen server), set `binaryCallTargets` to `label`, removed the two `Binary` type entries the trace ran (word tables at 0x3882C7 and 0x3990C6, code at 0x3882CF and 0x3990CE), and set `nativeNmi`/`emulationNmi` to their code labels; audit `wrong` is 0 and the region reaches M4 Code reached.
- Metrics us: accuracy falls from 87.1 % to 85.3 % because M4 typed newly called code bytes that no trace or reference verifies yet; verified bytes rose from 60,297 to 62,570, and Mapped rose from 69,247 to 73,387 bytes.
