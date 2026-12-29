# Brain Lord

Map of **Brain Lord** (USA) and its Japanese original for [GaiaLabs](https://github.com/sponsors/GaiaLabsDev): what every known address of the ROM holds. Published on npm as `@gaialabs/brainlord`.

You need your own ROM, without a 512-byte copier header.

| | `us` | `jp` |
|---|---|---|
| ROM | Brain Lord (USA) | Brain Lord (Japan) |
| Layout | HiROM FastROM, 1.5 MiB | HiROM FastROM, 1.5 MiB |
| SHA-1 | `1398a08d66980f8a9f73e0ae20ed5c518b3859e8` | `fa656abd8de72e139d2634dff5fb790949421b41` |

**State:** both regions pass the byte-exact test, and nearly all of both is mapped: code, text, files and sound. About seven in ten labels of `us` have names, and most of its routines and tables have a note; `jp` follows `us`, and more than half of its labels have names.

`types/index.mjs` holds the value types of the sound tables.

- [docs/README.md](docs/README.md): the documentation: code, areas, event flags, RAM, differences between the regions
- [NOTICE.md](NOTICE.md): licenses, and what belongs to the rights holders

The pages name extracted files (`extracted/…`). They exist only on your computer, in `local/brainlord/extracted/us/`, after `npm run extract brainlord us`. Plans, scripts and results that some pages name (`local/brainlord/plans/`, `local/brainlord/scripts/`) belong to the mapping work: Git ignores `local/`, so they are not part of this repository.

How to extract, test and work on the map: [README of this repository](../../README.md).

## Support

GaiaLabs is free. If you would like to help it along: [GitHub Sponsors](https://github.com/sponsors/GaiaLabsDev), [Patreon](https://www.patreon.com/GaiaLabs) or [Ko-fi](https://ko-fi.com/gaialabs).
