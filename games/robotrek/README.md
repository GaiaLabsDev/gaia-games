# Robotrek

Map of **Robotrek** (USA) and **Slap Stick** (Japan) for [GaiaLabs](https://github.com/sponsors/GaiaLabsDev): what every known address of the ROM holds. Published on npm as `@gaialabs/robotrek-baserom`.

You need your own ROM, without a 512-byte copier header.

| | `us` | `jp` |
|---|---|---|
| ROM | Robotrek (USA) | Slap Stick (Japan) |
| Layout | HiROM FastROM, 1.5 MiB | HiROM FastROM, 1.5 MiB |
| SHA-1 | `e315830e71cc6da91234813f70835d26802c0ea1` | `af9bcfaa13d2cdbed7d946fcb68e7028210a2489` |

**State:** `us` passes the byte-exact test; nearly all of it is mapped, and about a third of its labels have names, among them all handlers of the COP commands. `jp` extracts, but does not rebuild to the original yet, and has no names.

`types/index.mjs` holds the pointer type of the map lists. `patches/us/` holds the shared changes a normal build applies (uncompressed assets, faster music loading, dialog fixes, boot logo), with their graphics as `.delta.json`.

- [docs/cop/index.md](docs/cop/index.md): the COP commands
- [NOTICE.md](NOTICE.md): licenses, and what belongs to the rights holders

The pages name extracted files (`extracted/…`). They exist only on your computer, in `local/robotrek/extracted/us/`, after `npm run extract robotrek us`. Plans, scripts and results that some pages name (`plans/`, `scripts/`, `artifacts/`) are from the original mapping work and not part of this repository.

How to extract, test and work on the map: [README of this repository](../../README.md).

## Support

GaiaLabs is free. If you would like to help it along: [GitHub Sponsors](https://github.com/sponsors/GaiaLabsDev), [Patreon](https://www.patreon.com/GaiaLabs) or [Ko-fi](https://ko-fi.com/gaialabs).
