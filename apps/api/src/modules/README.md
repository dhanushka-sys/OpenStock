# Business Modules (`apps/api/src/modules`)

Each business domain resides in an isolated folder adhering to the 4-tier LEGO structure:

```text
modules/<name>/
├── domain/            # Pure business entities & invariant rules
├── application/       # Use-cases & ports
├── infrastructure/    # Database queries & persistence mappers
├── presentation/      # HTTP route registration & controllers
└── index.ts           # Public API contract (the ONLY entrypoint other modules can import)
```

## Current Modules:

- `inventory/`: Product catalog, batches, and append-only stock movements ledger
- `waste/`: Spoilage recording and stock disposal orchestrator
- `intelligence/`: Asynchronous analytics, waste forecasting, and reorder suggestions
