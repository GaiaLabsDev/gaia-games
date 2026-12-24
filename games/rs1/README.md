# Romancing SaGa

Map of **Romancing SaGa** (Super Famicom, Japan, Rev 1) for [GaiaLabs](https://github.com/sponsors/GaiaLabsDev): what every known address of the ROM holds. Published on npm as `@gaialabs/rs1-baserom`.

You need your own ROM, without a 512-byte copier header.

| | `jp` |
|---|---|
| ROM | Romancing Sa-Ga (Japan) (Rev 1) |
| Layout | LoROM SlowROM, 1 MiB |
| SHA-1 | `6ab826e716869d4065307186a09925dde7cd488d` |

**State:** passes the byte-exact test. Code, scripts, text and files are mapped and named.

The map started from [ViewtifulSlayer/rs1-baserom](https://github.com/ViewtifulSlayer/rs1-baserom), whose names, notes and table layouts were imported under its MIT License.

- [docs/code/blocks.md](docs/code/blocks.md): every block with its range and role
- [docs/ram/ram-map.md](docs/ram/ram-map.md): the RAM map
- [docs/reference/](docs/reference/): display-object scripts, scroll functions, map tables
- [NOTICE.md](NOTICE.md): licenses, and what belongs to the rights holders

The pages name extracted files (`extracted/…`). They exist only on your computer, in `local/rs1/extracted/jp/`, after `npm run extract rs1 jp`. Plans, scripts and results that some pages name (`plans/`, `scripts/`, `artifacts/`) are from the original mapping work and not part of this repository.

How to extract, test and work on the map: [README of this repository](../../README.md).

## Support

GaiaLabs is free. If you would like to help it along: [GitHub Sponsors](https://github.com/sponsors/GaiaLabsDev), [Patreon](https://www.patreon.com/GaiaLabs) or [Ko-fi](https://ko-fi.com/gaialabs).
