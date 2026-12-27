# Changelog

## Unreleased

- Metrics us: documented 47.1 % -> 41.9 %. The sound data that the music lists send to the sound CPU (2,604 uploads in the upper halves of banks $81 and $83-$8A) became 10 files of type SoundUpload; their 2,565 labels inside Binary counted as documented records of the music lists and are now places inside files (rewrites). Mapped 67.0 -> 75.3 %, accuracy 47.0 -> 52.9 %.
- Metrics us: 11 bytes that handler tables name (opcode and mode handlers) were typed Code, but are $DB filler that would run as STP; now Binary, named and noted. Mapped drops by 11 bytes.
- Metrics us: accuracy 41.9 % -> 9.6 %, 645,815 bytes disputed. The 11,118 one-tile sprite files became 26 bank files whose codec needs the ROM to unpack (which tile is packed is only in the sprite directory). Extraction gives it the ROM, `metrics` does not, so it reports every bank as disputed. The bytes and the byte-exact test are unchanged. Request evermore-R9.
