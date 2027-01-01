# Changelog

## Unreleased

- Metrics jp: analysis 0.12.0 counts the bytes of a lump, a stored file that probably holds several things, as not verified (User decision 2027-01-01); the map did not change

## 0.8.0 (2026-12-29)

Reached M8 Documented in jp.

- The Japanese ROM (Rev 1) rebuilds from the map to the exact original ROM, and nearly all of it is mapped: code, event scripts, texts, graphics, maps, music and samples
- Event scripts read as commands, and characters, spells, map headers, map objects and triggers are tables with named fields
- Nearly every label has a name, and most routines, tables and files have a note that says what they do
- The documentation lists every block with its range and role, the RAM, display-object scripts, scroll functions and map tables
- The map started from ViewtifulSlayer/rs1-baserom, whose names, notes and table layouts were imported under its MIT License

## Metrics

### 0.8.0

- Metrics jp: Mapped 99.9 to 92.6 % and accuracy 96.2 to 89.1 % with the tools of 2026-12-27 (gaia-kit e8a6c27), no step of the map: files whose file type reads as Binary (PackedResource, Packed, MapStream) and bare Byte or Word arrays of 64 bytes or more now count as not mapped. They were never shown to be more than raw bytes; typing them is the next work of the plan.
- Metrics jp: 928 bytes fewer verified. event_tables_09bc00 ($09:BC00-$09:BFFF) counted all 1024 bytes as verified through references to its start from reached event scripts; split by its readers, the first table (city_warp_commands) keeps that, while the other four (rank_10f5_thresholds, map_world_browser_ids, item_record_numbers, row_record_numbers) are referenced only from event-script expressions that the count does not reach yet. Their reading was never shown before either.
- Metrics jp: 907 bytes fewer verified. data_09A875 ($09:A875-$09:AFFF) counted as reached because event scripts read two tables at its end through it; those tables are now parts of their own (service_texts, shop_stock), and the 907 bytes before them ($09:A875-$09:ABFF) have no reader in any trace. They were never shown to be read.
