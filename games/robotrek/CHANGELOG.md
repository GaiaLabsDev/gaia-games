# Changelog

## Unreleased

- Metrics us: 30 packed files ran on over the leftover bytes behind their data up to the next 4 KB boundary; those 401 bytes are now filler files of their own, which count as Binary because they are not one value.
- Metrics jp: the enemy drop table of us is now typed as enemy-drop records; its twin in jp is still plain bytes, so those 630 bytes no longer count as verified by the twin until jp is ported.

## 1.0.0 (2026-12-24)

Unfinished: jp. The byte-exact test does not pass there yet.

- First release from this repository
