# Terranigma

Map of **Terranigma** (Europe, English) and **Tenchi Souzou** (Japan) for [GaiaLabs](https://github.com/sponsors/Azarem): what every known address of the ROM holds. Published on npm as `@gaialabs/terranigma-baserom`.

You need your own ROM, without a 512-byte copier header.

| | `eu` | `jp` |
|---|---|---|
| Header title | `TERRANIGMA P` | `TENCHI-JPN` |
| Game code | `AQTP`, maker `01` | `AQTJ`, maker `B4` |
| Layout | HiROM FastROM, 4 MiB | HiROM FastROM, 4 MiB |
| SHA-1 | `911239b4b21106ae4a284454d345c55554985525` | `f787672e766a43a73d9bd310fcb3c2cac024b227` |

**State:** both regions pass the byte-exact test. `eu` is at an early stage: the engine entry points, the operands of the 240 COP commands and the scene list are mapped, most code has neutral names. `jp` has its header and raw blocks only.

- [docs/scenes.md](docs/scenes.md): scene ids with their place names
- [docs/sources.md](docs/sources.md): pages used as a reference
- [NOTICE.md](NOTICE.md): licenses, and what belongs to the rights holders

How to extract, test and work on the map: [README of this repository](../../README.md).
