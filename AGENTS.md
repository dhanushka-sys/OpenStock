# OpenStock — System Constitution & Agent Directives (`AGENTS.md`)

> **Notice to AI Agents & Contributors:**  
> This document defines the non-negotiable architectural principles, engineering boundaries, security model, and operational protocol for OpenStock. All code modifications, refactorings, and feature additions must strictly comply with this constitution.

---

## 1. Core Architecture Philosophy

OpenStock is a **lightweight, modular monolith**. It is designed to run reliably on simple infrastructure while providing rock-solid enterprise boundaries.

### The 18 Primary Principles

1. **Keep the project simple and understandable.** Complexity is technical debt until proven otherwise.
2. **Prefer modularity over microservices.** Independent logical modules inside a single deployable unit.
3. **Prefer composition over unnecessary abstraction.** Do not create generic layers until there are at least three distinct concrete use cases.
4. **Each module owns its own business logic.** Business rules never leak outside module boundaries.
5. **Core contains only functionality genuinely shared by modules.** If only one or two modules need it, it belongs in those modules.
6. **Modules must not directly modify another module's internal data.** Cross-module interactions occur strictly via explicit public module interfaces.
7. **Optional modules must remain optional.** The core system must function seamlessly if an optional module (e.g., Waste, Intelligence) is disabled.
8. **Module dependencies must be explicit.** No circular dependencies between modules. Module dependency graphs must be unidirectional.
9. **Security is enforced server-side.** Frontend code is considered untrusted input presentation.
10. **Never rely on frontend checks for authorization.** Every API endpoint authenticates and authorizes independently.
11. **Database changes must preserve existing data.** Use forward-compatible migrations. Destructive schema alterations are prohibited without explicit review.
12. **Do not rewrite or remove working functionality without explicit instruction.** Never delete code simply to "refactor" without authorization.
13. **Do not introduce libraries unless there is a clear reason.** Rely on Node.js/TypeScript standard libraries and proven, minimal dependencies.
14. **Avoid premature optimization.** Optimize for clarity and correctness first, performance second.
15. **Avoid speculative features.** Implement only what is explicitly requested and specified in the current milestone.
16. **Every significant business rule must be testable.** Business logic in domain/application layers must be pure and unit-testable without requiring a live database.
17. **Keep functions and files focused on one responsibility.** Adhere to Single Responsibility Principle.
18. **Prefer boring, predictable code over clever code.** Clarity always beats novelty.

---

## 2. Project Directory Structure

OpenStock follows a clean, structured workspace:

```text
openstock/
├── apps/
│   ├── web/                     # Frontend client (Single Page / Modern UI)
│   └── api/                     # Backend Modular Monolith HTTP service
│       ├── src/
│       │   ├── core/            # Cross-cutting platform concerns (Tenant, Auth, Events, Errors, Config)
│       │   ├── modules/         # Isolated business feature modules
│       │   │   ├── inventory/   # Inventory management (Stock, batches, movements)
│       │   │   ├── waste/       # Waste management & spoilage tracking
│       │   │   └── intelligence/# Analytics, forecasting, insights
│       │   ├── infrastructure/  # HTTP server setup, DB connection, Logger, Middleware
│       │   └── index.ts         # Application entry point
│       ├── test/                # API integration & E2E tests
│       └── package.json
├── packages/
│   ├── database/                # Database schema, migrations, connection client, seeders
│   └── shared/                  # Shared TypeScript types, validation schemas, contracts
├── docs/                        # Architecture documentation, module dependency specs, decisions
├── docker/                      # Local dev & production container configs (Postgres, Redis, API)
├── .github/
│   └── workflows/               # CI/CD pipelines (Lint, Test, Build, Typecheck)
├── AGENTS.md                    # This constitution
├── README.md                    # Project overview & quickstart
├── SECURITY.md                  # Security policies and vulnerability reporting
├── CONTRIBUTING.md              # Contributor guidelines
├── LICENSE                      # Open-source license (MIT / Apache 2.0)
└── package.json                 # Workspace root package configuration
```

---

## 3. The LEGO Rule: Internal Module Architecture

Every module must adhere to a predictable four-tier internal structure:

```text
modules/<module_name>/
├── domain/                      # Pure business models & enterprise rules (Zero external dependencies)
│   ├── entities/                # Core domain entities
│   ├── value-objects/           # Immutable value objects
│   └── rules/                   # Invariant validation rules
├── application/                 # Use cases and workflow orchestrators
│   ├── <use-case-1>/            # e.g., receive-stock
│   ├── <use-case-2>/            # e.g., record-waste
│   └── ports/                   # Repository interfaces & outbound boundary ports
├── infrastructure/              # Concrete implementations of ports
│   ├── repositories/            # Database queries & persistence mapping
│   └── persistence/             # Mappers and DB-specific adapters
├── presentation/                # HTTP routes & controllers
│   ├── routes/                  # Route handlers and input validation
│   └── controllers/             # Request parsing & response serialization
└── index.ts                     # Public API contract of the module (ONLY file imported by other modules)
```

### Critical LEGO Constraints:

- **No business logic in presentation routes.** Routes only parse requests, invoke application use cases, and serialize responses.
- **Domain layer is pure.** `domain/` must never import ORMs, database drivers, HTTP libraries, or framework-specific utilities.
- **Application layer depends on domain and ports.** It coordinates use-case steps and orchestrates domain entities.

---

## 4. Module Boundaries & Public API Contracts

1. **Strict Isolation:** A module must never import another module's internal files (e.g. `import from '../inventory/infrastructure/...'` is strictly forbidden).
2. **Public Interface Export:** A module may only export approved operations through its root `index.ts`.
   ```typescript
   // modules/inventory/index.ts (Example public contract)
   export interface InventoryModule {
     receiveStock(command: ReceiveStockCommand): Promise<StockResult>;
     consumeStock(command: ConsumeStockCommand): Promise<StockResult>;
     adjustStock(command: AdjustStockCommand): Promise<StockResult>;
     getStock(query: GetStockQuery): Promise<StockSummary>;
     getStockHistory(query: GetStockHistoryQuery): Promise<StockHistory[]>;
   }
   ```
3. **Cross-Module Communication:**
   - If `Waste` needs to deduct stock, it calls `inventoryModule.consumeStock({ reason: 'WASTE', ... })`.
   - `Waste` **never** updates stock tables directly in the database.
   - Modules may communicate asynchronously via Domain Events emitted through `core/events`.

---

## 5. Security & Multi-Tenancy Architecture

### 5.1 Request Processing Pipeline

Every authenticated API request must pass through the following server-side security pipeline:

```text
Incoming HTTP Request
   │
   ▼
[Authentication]          -> Verify session / JWT token; resolve Identity (User ID)
   │
   ▼
[Organization / Tenant]  -> Resolve active Organization context from verified membership (NEVER trust query/body param)
   │
   ▼
[Module Access]          -> Verify module is enabled for this organization (`organization.enabledModules`)
   │
   ▼
[Authorization]           -> Verify user role and permission (RBAC)
   │
   ▼
[Resource Ownership]      -> Confirm target entity belongs to the active Organization
   │
   ▼
[Domain Business Rules]   -> Execute domain invariants & constraints
   │
   ▼
[Transactional DB Write]  -> Atomic database commit
   │
   ▼
[Audit Logging]           -> Asynchronous immutable audit record emitted
```

### 5.2 Multi-Tenant Data Isolation

- Every tenant-scoped database table must have an `organization_id` foreign key.
- All database queries must explicitly filter on `organization_id`.
- Tenant context is bound to the async request scope from the authenticated session, never derived from untrusted user parameters.

---

## 6. Ledger-Based Inventory Philosophy

- Stock balance is **never** maintained solely as an unverified mutable integer.
- The single source of truth for stock quantities is the **immutable movement ledger** (`stock_movements`).
- Every increase, reduction, transfer, disposal, or adjustment writes an append-only row into `stock_movements`.
- Stock balance reconciliations and batch deductions (e.g. FEFO - First Expired, First Out) must occur inside serializable database transactions to prevent race conditions.

---

## 7. Audit Trail & Data Integrity

- High-impact domain operations (waste recording, stock write-offs, permissions changes, manual adjustments) must record an immutable audit log.
- Audit records store: `id`, `organization_id`, `actor_id`, `action`, `resource_type`, `resource_id`, `timestamp`, `metadata`.
- **Sensitive data policy:** Never log or store plain-text passwords, tokens, API keys, session cookies, or payment data in audit logs or server logs.

---

## 8. Standardized API Design & Error Handling

### 8.1 URL Conventions

- RESTful, resource-oriented endpoints:
  - `GET    /api/v1/inventory/products`
  - `POST   /api/v1/inventory/movements`
  - `POST   /api/v1/waste/records`
- No composite "kitchen sink" RPC endpoints.

### 8.2 Standard Error Codes

All API error responses must adhere to the standardized schema:

```json
{
  "error": {
    "code": "INSUFFICIENT_STOCK",
    "message": "Available batch quantity (2.5kg) is less than requested quantity (3.0kg).",
    "details": {},
    "timestamp": "2026-09-27T12:45:00.000Z"
  }
}
```

Standard error catalog:

- `VALIDATION_ERROR` (400)
- `UNAUTHORIZED` (401)
- `FORBIDDEN` (403)
- `NOT_FOUND` (404)
- `CONFLICT` (409)
- `INSUFFICIENT_STOCK` (422)
- `MODULE_DISABLED` (403)
- `INTERNAL_ERROR` (500)

---

## 9. Antigravity Agent Protocol

When Antigravity works on this repository, it must operate strictly as an **implementation engineer** under human architectural direction.

> **Golden Rule:** Never make an architectural decision without explicit confirmation. You decide boundaries, schemas, and contracts; Antigravity implements.

### The 7-Step Engineering Loop

Every task executed by Antigravity must follow:

1. **READ:** Read relevant configuration, `AGENTS.md`, and existing code files before proposing any action.
2. **PLAN:** Present a concise, phased plan of the files to touch or create.
3. **IMPLEMENT:** Write clean, minimal, strictly scoped code. Do not implement out-of-scope speculative features.
4. **TEST:** Run unit/integration tests to verify that changes pass and regressions are prevented.
5. **REVIEW:** Inspect diffs against the 18 Primary Principles and LEGO constraints.
6. **DOCUMENT:** Update documentation, interfaces, and architecture logs if applicable.
7. **COMMIT:** Prepare clean, atomic Git commits following Conventional Commits format (`feat(scope): ...`, `fix(scope): ...`, `test(scope): ...`).
