# OpenStock 📦🧱

> **A lightweight, modular monolith for inventory intelligence and waste management.**

OpenStock is built with a LEGO-like modular architecture: clean boundaries, explicit public interfaces, multi-tenant isolation from day one, and an append-only stock movement ledger.

---

## 🏛️ Architectural Philosophy

OpenStock is engineered to avoid the pitfalls of both premature microservices and tangled monoliths.

```text
                    OpenStock
                       │
                ┌──────┴──────┐
                │     Core    │
                └──────┬──────┘
                       │
        ┌──────────────┼──────────────┐
        ↓              ↓              ↓
    Inventory        Waste        Accounting
        │              │              │
        └──────────────┼──────────────┘
                       ↓
                 Intelligence
```

### The LEGO Principles

- **No Shared Internals:** Modules never directly read or update another module's database tables.
- **Contract-First Communication:** Modules interact solely through explicit public interfaces exported via module `index.ts`.
- **Append-Only Ledger:** Stock balance is derived from and audited by `stock_movements`.
- **Multi-Tenant by Default:** Every operation is scoped to an authenticated organization context server-side.
- **Pure Business Logic:** Domain and application layers remain free of HTTP or database driver coupling.

For the full architectural constitution, read [AGENTS.md](file:///c:/Users/Dhanushka%20Maduranga/Documents/GitHub/OpenStock/AGENTS.md).

---

## 📂 Project Structure

```text
openstock/
├── apps/
│   ├── web/                     # Web interface
│   └── api/                     # Backend Modular Monolith
│       ├── src/
│       │   ├── core/            # Auth, tenancy, error handling, events
│       │   ├── modules/         # Isolated feature modules (Inventory, Waste, Intelligence)
│       │   └── infrastructure/  # HTTP server & database wiring
│       └── test/                # Integration and E2E suites
├── packages/
│   ├── database/                # Schema, migrations, ledger definitions
│   └── shared/                  # Common TypeScript schemas and contracts
├── docs/                        # Architecture decision records & dependency graphs
├── docker/                      # Local container orchestration
└── .github/workflows/           # Automated CI/CD checks
```

---

## 🗺️ Engineering Roadmap

- [ ] **Milestone 0: Foundation** (Repo structure, constitution, linting, testing, DB setup, CI)
- [ ] **Milestone 1: Core Platform** (Multi-tenancy, authentication, RBAC, module registry, audit log)
- [ ] **Milestone 2: Inventory Module** (Products, batches, stock movements ledger, FEFO stock reduction)
- [ ] **Milestone 3: Waste Module** (Waste records, spoilage tracking, stock disposal via Inventory API)
- [ ] **Milestone 4: Intelligence Module** (Waste analytics, turnover metrics, predictive replenishment)

---

## 🛠️ Contributing

Please review [CONTRIBUTING.md](file:///c:/Users/Dhanushka%20Maduranga/Documents/GitHub/OpenStock/CONTRIBUTING.md) and [SECURITY.md](file:///c:/Users/Dhanushka%20Maduranga/Documents/GitHub/OpenStock/SECURITY.md) before submitting pull requests.

## 📄 License

OpenStock is licensed under the [MIT License](file:///c:/Users/Dhanushka%20Maduranga/Documents/GitHub/OpenStock/LICENSE).
