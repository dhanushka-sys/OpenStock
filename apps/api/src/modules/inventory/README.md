# Inventory Module (`apps/api/src/modules/inventory`)

Owns product catalogs, batch tracking, and the append-only stock movements ledger (`stock_movements`).

Exposes public operations via its root `index.ts`:

- `receiveStock`
- `consumeStock`
- `adjustStock`
- `getStock`
- `getStockHistory`
