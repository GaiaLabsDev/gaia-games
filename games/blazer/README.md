# Soul Blazer

Map of **Soul Blazer** (USA) and **Soul Blader** (Japan) for [GaiaLabs](https://github.com/sponsors/GaiaLabsDev): what every known address of the ROM holds. Published on npm as `@gaialabs/blazer`.

You need your own ROM, without a 512-byte copier header.

| | `us` | `jp` |
|---|---|---|
| ROM | Soul Blazer (USA) | Soul Blader (Japan) |
| Layout | LoROM SlowROM, 1 MiB | LoROM SlowROM, 1 MiB |
| SHA-1 | `f2832eb02547c39cae3bdaab5c2a53e4f8b31810` | `9a6f58044b267e659df5ca51d1dea8f7ab8b4f5e` |

**State:** `us` passes the byte-exact test, and nearly all of it is mapped, named and documented. `jp` passes the test too; nearly all of it is mapped, and about a third of its labels have names so far.

- [docs/README.md](docs/README.md): the documentation: code, COP commands, worlds, sound engine, RAM
- [NOTICE.md](NOTICE.md): licenses, and what belongs to the rights holders

The pages name extracted files (`extracted/…`). They exist only on your computer, in `local/blazer/extracted/us/`, after `npm run extract blazer us`. Plans, scripts and results that some pages name (`plans/`, `scripts/`, `artifacts/`) are from the original mapping work and not part of this repository.

How to extract, test and work on the map: [README of this repository](../../README.md).

## Support

GaiaLabs is free. If you would like to help it along: [GitHub Sponsors](https://github.com/sponsors/GaiaLabsDev), [Patreon](https://www.patreon.com/GaiaLabs) or [Ko-fi](https://ko-fi.com/gaialabs).
