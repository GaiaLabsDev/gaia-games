# Changelog

## Unreleased

- Metrics jp: 907 bytes fewer verified. data_09A875 ($09:A875-$09:AFFF) counted as reached because event scripts read two tables at its end through it; those tables are now parts of their own (service_texts, shop_stock), and the 907 bytes before them ($09:A875-$09:ABFF) have no reader in any trace. They were never shown to be read.
