# Contributing to OpenStock (`CONTRIBUTING.md`)

Thank you for contributing to OpenStock! We hold our architecture to high standards of simplicity, modularity, and discipline.

---

## 1. Golden Rules for Developers & Agents

Before writing code:

1. **Read [AGENTS.md](file:///c:/Users/Dhanushka%20Maduranga/Documents/GitHub/OpenStock/AGENTS.md):** The 18 Primary Principles are binding.
2. **Respect Module Boundaries:** Never import another module's internal classes or database repositories directly. Always interact through public interfaces exported via `index.ts`.
3. **No Business Logic in Routes:** Presentation routes only parse and validate requests; domain and application layers execute business rules.

---

## 2. Git Branching Strategy

We follow a structured, team-style Git workflow:

```text
main           (Production-ready releases)
  │
develop        (Active integration branch)
  │
  ├── feature/core-auth
  ├── feature/module-system
  ├── feature/inventory
  └── feature/waste
```

### Commit Message Conventions

All commits must follow the **Conventional Commits** specification:

- `feat(core): add organization context middleware`
- `feat(inventory): add stock movement ledger service`
- `fix(waste): prevent negative waste quantity submission`
- `test(inventory): add concurrent batch deduction tests`
- `docs(architecture): update module dependencies graph`

---

## 3. The 7-Step Development Loop

Every contribution (human or AI-assisted) should follow this rigorous cycle:

```text
READ ──► PLAN ──► IMPLEMENT ──► TEST ──► REVIEW ──► DOCUMENT ──► COMMIT
```

1. **READ:** Understand existing contracts and the task scope.
2. **PLAN:** Verify alignment with the LEGO principles.
3. **IMPLEMENT:** Write focused, minimal, clean code.
4. **TEST:** Add pure unit tests for domain rules and integration tests for APIs.
5. **REVIEW:** Ensure no cross-module leakage or missing tenant filters.
6. **DOCUMENT:** Update documentation if interfaces or configuration changed.
7. **COMMIT:** Atomic, descriptive commit.
