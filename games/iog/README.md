# Illusion of Gaia

Map of **Illusion of Gaia** (USA) and **Gaia Gensouki** (Japan) for [GaiaLabs](https://github.com/sponsors/GaiaLabsDev): what every known address of the ROM holds. Published on npm as `@gaialabs/iog-baserom`.

You need your own ROM, without a 512-byte copier header.

| | `us` | `jp` |
|---|---|---|
| ROM | Illusion of Gaia (USA) | Gaia Gensouki (Japan) |
| Layout | HiROM FastROM, 2 MiB | HiROM FastROM, 2 MiB |
| SHA-1 | `38de0c84dd2bc3bdfc0a3d7ab0220c79b70887c3` | `01bd54e220d5208433ecfdf0b9fa1a08b2260a89` |

**State:** `us` passes the byte-exact test and is mapped, named and documented in full. `jp` is unfinished: its extraction still stops with an error.

`patches/us/` holds the shared changes a normal build applies (options menu, run button, equipment icons, new game plus and more), with their graphics as `.delta.json`.

- [docs/README.md](docs/README.md): the documentation: every code bank, the COP commands, event flags, sound engine, RAM
- [NOTICE.md](NOTICE.md): licenses, and what belongs to the rights holders

The pages name extracted files (`extracted/…`). They exist only on your computer, in `local/iog/extracted/us/`, after `npm run extract iog us`. Plans, scripts and results that some pages name (`plans/`, `scripts/`, `artifacts/`) are from the original mapping work and not part of this repository.

How to extract, test and work on the map: [README of this repository](../../README.md).

## Support

GaiaLabs is free. If you would like to help it along: [GitHub Sponsors](https://github.com/sponsors/GaiaLabsDev), [Patreon](https://www.patreon.com/GaiaLabs) or [Ko-fi](https://ko-fi.com/gaialabs).
