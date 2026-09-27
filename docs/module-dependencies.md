# Module Dependency Specification (`docs/module-dependencies.md`)

This document defines the allowed directional dependencies between OpenStock modules and packages.

---

## 1. Module Dependency Matrix

| Caller Module    | Allowed Callee Modules                        | Allowed Interactivity                          | Forbidden Actions                              |
| :--------------- | :-------------------------------------------- | :--------------------------------------------- | :--------------------------------------------- |
| **Core**         | Shared Packages                               | Emits events, provides auth & tenant context   | Importing business modules                     |
| **Inventory**    | Core, Shared Packages                         | Manages stock ledger, exposes public stock API | Calling Waste or Accounting                    |
| **Waste**        | Core, Inventory (Public API), Shared Packages | Disposes stock via Inventory public API        | Directly querying/updating Inventory DB tables |
| **Accounting**   | Core, Inventory (Public API), Shared Packages | Reads journal events, posts financial entries  | Mutating stock or waste data                   |
| **Intelligence** | Core, Shared Packages, Domain Events          | Subscribes to read-models and domain events    | Direct writes to operational tables            |

---

## 2. Dependency Flow Diagram

```text
       ┌────────────────────────┐
       │   packages/shared       │ (Types, schemas, shared value objects)
       └───────────▲────────────┘
                   │
       ┌───────────┴────────────┐
       │       core/             │ (Tenant, Auth, Events, Errors, Config)
       └───────────▲────────────┘
                   │
       ┌───────────┴────────────┐
       │     Inventory           │ (Owns stock_movements ledger & products)
       └───────▲───────▲────────┘
               │       │
       ┌───────┴──┐ ┌──┴────────┐
       │  Waste   │ │Accounting │ (Optional modules consuming Inventory Public API)
       └───────┬──┘ └──┬────────┘
               │       │
               ▼       ▼
       ┌────────────────────────┐
       │     Intelligence       │ (Consumes events & read-models asynchronously)
       └────────────────────────┘
```

---

## 3. Strict Rules

1. **Unidirectional:** Dependency arrows must never form cycles.
2. **Interface Isolation:** When `Waste` needs to consume or deduct stock, it calls:
   ```typescript
   inventoryModule.consumeStock({
     organizationId,
     productId,
     batchId,
     quantity,
     reason: 'SPOILAGE',
     referenceId: wasteRecordId,
   });
   ```
   Under no circumstances may `Waste` execute `UPDATE stock_batches SET quantity = ...` or access Inventory's internal repositories.
3. **Pluggability:** Disabling `Waste`, `Accounting`, or `Intelligence` in `organization.enabledModules` must leave `Inventory` fully operational.
