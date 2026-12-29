# Changelog

## 0.4.0 (2026-12-29)

Reached M4 Code reached in us.

- The US ROM rebuilds from the map to the exact original
- The code that runs from power-on into the first jungle level is mapped as code, with its jump tables and the reset, NMI and IRQ handlers
- Labels have no names or notes yet, and graphics, sound and levels are still raw bytes

## Metrics

### 0.4.0

- Metrics us: the first boot-jungle census splits Binary pages into Code and data parts, so 210 new raw data blocks of 64 bytes or more appear; they are the same raw data bytes, not newly left untyped. The 23,939 orphan Binary type entries that split data at meaningless places were removed.
- Metrics us: accuracy falls from 87.1 % to 85.3 % because M4 typed newly called code bytes that no trace or reference verifies yet; verified bytes rose from 60,297 to 62,570, and Mapped rose from 69,247 to 73,387 bytes.
