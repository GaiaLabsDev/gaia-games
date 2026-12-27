# Changelog

## Unreleased

- Metrics jp: 928 bytes fewer verified. event_tables_09bc00 ($09:BC00-$09:BFFF) counted all 1024 bytes as verified through references to its start from reached event scripts; split by its readers, the first table (city_warp_commands) keeps that, while the other four (rank_10f5_thresholds, map_world_browser_ids, item_record_numbers, row_record_numbers) are referenced only from event-script expressions that the count does not reach yet. Their reading was never shown before either.
- Metrics jp: 907 bytes fewer verified. data_09A875 ($09:A875-$09:AFFF) counted as reached because event scripts read two tables at its end through it; those tables are now parts of their own (service_texts, shop_stock), and the 907 bytes before them ($09:A875-$09:ABFF) have no reader in any trace. They were never shown to be read.
