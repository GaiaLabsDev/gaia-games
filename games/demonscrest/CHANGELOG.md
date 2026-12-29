# Changelog

## 0.4.0 (2026-12-29)

Reached M4 Code reached in us.

- The US ROM rebuilds from the map to the exact original
- The code that runs from power-on into a new game is mapped: start-up, main loop, task scheduler, interrupt handlers and the hooks of each map area, with their tables
- About one label in seven has a name. Graphics, sound and the other data are still raw bytes

## Metrics

### 0.4.0

- Metrics us: splitting page 0 into boot code leaves two Binary parts where there was one raw block; both are read in P3.2.
- Metrics us: the P3.3 boot-newgame census adds unlabeled code parts and tables, so names, notes and reviews drop until later steps cover them.
- Metrics us: the P3.34-P3.39 bank $84 and bank $00 gap passes type many new code and table parts that no trace or reference verifies yet, so accuracy and documented drop until later steps link them.
- Metrics us: setting binaryCallTargets and typing the 11 called helper routines exposes new unnamed code, so accuracy and documented drop slightly until those parts are named and linked.
