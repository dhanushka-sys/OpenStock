# Waste Module (`apps/api/src/modules/waste`)

Owns waste tracking, reasons (spoilage, expiration, damage), and waste reporting.

Interacts with inventory strictly via the public `inventoryModule.consumeStock(...)` contract.
Never mutates inventory tables directly.
