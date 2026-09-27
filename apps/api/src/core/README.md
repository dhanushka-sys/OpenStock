# Core (`apps/api/src/core`)

Platform-wide cross-cutting concerns shared across the modular monolith:

- `auth/`: Authentication, session verification, and token management
- `tenant/`: Organization context resolution, tenant scoping middleware
- `errors/`: Application errors and centralized error translation
- `events/`: In-memory / asynchronous domain event bus
- `rbac/`: Permission resolution and role-based access checks
- `audit/`: Immutable audit trail emission
