# Illusion of Gaia — Documentation

> Paths under `extracted/` are files that exist only on your computer, in `local/iog/extracted/us/`, after `npm run extract iog us`. Pages also name plans, scripts and results of the original mapping work (`plans/`, `scripts/`, `artifacts/`, `mesen2-…`); they are not part of this repository.

Complete technical documentation for the **Illusion of Gaia** US ROM (SNES), covering the full disassembly of 14 ROM banks, the COP bytecode scripting system, WRAM memory layout, actor organization, data structures, and engine architecture.

---

## Documentation Sections

### [Code Bank Documentation](code)

The core of the documentation — comprehensive analysis of every ROM bank (`$00`–`$0D`). Includes detailed function-level documentation with address maps, calling conventions, memory layouts, and cross-reference tables.

- **Engine Banks** (`$00`–`$03`) — System core, data tables, gameplay engine, runtime engine. Each has a multi-document suite with 9–21 topic documents.
- **Actor Banks** (`$04`–`$0B`) — NPC and enemy actor scripts organized by game progression, from South Cape through the final Babel Tower and ending sequences.
- **Data Banks** (`$0C`–`$0D`) — Scene spawn tables and the master scene metadata manifest.

> 14 banks · 58 documents · ~380,000 bytes of analyzed code & data

### [COP Bytecode System](cop)

Complete reference for the **209 COP opcodes** that drive all actor and thinker scripting. The COP system is the game's bytecode interpreter — every NPC, enemy, cutscene, and background effect is scripted through COP instructions dispatched by `CopDispatch` at `$00846D`.

- **[COP Overview](cop/README.md)** — Dispatch architecture, entrancy state, parameter types, full opcode roster
- **[Family Documents](cop/families)** — 39 focused deep-dives grouped by function (audio, collision, movement, sprites, dialog, etc.)
- **Source:** `extracted/system/engine/cop_handlers_*.asm` (30 handler files)

---

## Reference Documents

These cross-cutting references span the entire ROM:

| Document | Description |
|----------|-------------|
| **Actor Organization Analysis** | Classification of all 855 ASM files and 721 actor definitions — how actors are structured, named, and distributed across banks |
| [**WRAM Memory Map**](wram-memory-map.md) | Complete WRAM address map (`$7E:0000`–`$7F:FFFF`) with all known variables, cross-validated against DataCrystal; §2.11 "Actor flag bits" holds the actor `$10` / `$12` bit meanings verified with Mesen2 |
| **Mesen2 Exports** | `npm run export -- labels` (`.mlb` files), `npm run export -- scenes` (scene ids and event flags), `npm run rebuild` named output, SHA-1 and build mode |
| **Mesen2 D-series summary** | Runtime and static findings on the SPC path: the sound-queue drain (`$2142`/`$2143`), music ids and `$06F2`, the audible `FadeThenStartMusic` fade, `$F0`/`$F1`/`$F2`/`$FF` on the SPC side, the song stream layout and first-chunk destination; corrected notes, rules for patch authors, open questions |
| **Mesen2 C-series summary** | Runtime findings on the NMI, adhoc VRAM DMA, `NMITIMEN` writers, boot timeline (`MEMSEL`, `$0100`, boot-logo flag) and the bits of `displayModeFlags`; corrected notes, rules for patch authors, open questions |
| [**Structs Reference**](structs-reference.md) | Documentation of all struct types in `regions/us/structs.json` — `actor-def`, `thinker-def`, `scene-meta`, spawn tables, and more |
| [**USA and Japan**](us-jp-differences.md) | What differs between Illusion of Gaia and Gaia Gensouki, as the mapping of the Japanese version showed it |
| [**Bank $01 Data Tables**](bank01-data-tables.md) | All 22 engine lookup tables: warps, enemy stats, strings, trig LUTs, movement deltas |
| [**COP Commands Reference**](cop-commands-reference.md) | ⚠ *Archived* — monolithic COP reference preserved for history. Use [`cop/`](cop) instead. |

### External References

| Resource | Description |
|----------|-------------|
| **RAM Map** (raw) | Legacy plain-text RAM map |
| **Data Crystal Notes** | Saved copy of the Data Crystal wiki notes page |

---

## Database Triad

The ROM structure is defined by three complementary JSON files in `us/`:

| File | Purpose |
|------|---------|
| [`regions/us/blocks.json`](../regions/us/blocks.json) | Block/part structure — known code/data regions with start/end/type |
| [`regions/us/overrides.json`](../regions/us/overrides.json) | Per-address register state and type corrections |
| [`regions/us/names/bankNN.json`](../regions/us/names) | Human-readable address labels (address → name mapping), one file per ROM bank |

The engine auto-discovers additional pieces within and between blocks through code analysis. See the [Code Bank Documentation](code) for per-bank details on how these files define the ROM structure.

---

## Workflow

```
extract → edit .asm / patches → rebuild → test in Mesen2
```

- **Extract:** `npm run extract` (or `npm run extract:lt` for line-tracked output with ROM addresses)
- **Rebuild:** `npm run rebuild`
- **Assembler syntax:** [patch guide](https://github.com/GaiaLabsDev/gaia-kit/blob/main/packages/core/docs/patch-development.md#address-references), for `$&` / `$@` label conventions
