# Security Policy (`SECURITY.md`)

## 1. Supported Versions

| Version | Supported          |
| ------- | ------------------ |
| 0.1.x   | :white_check_mark: |

---

## 2. Core Security Guarantees

OpenStock is designed with strict server-side security invariants:

1. **Multi-Tenant Isolation:**
   - Every tenant data query must explicitly scope to the authenticated `organization_id`.
   - Never trust an `organization_id` sent from user input, query params, or body payloads without cryptographically verifying session claims.

2. **Server-Side Authorization:**
   - Client-side visibility flags are considered cosmetic. All authorization and role-based checks (RBAC) must execute in the API layer before any domain logic runs.

3. **Audit Trail & Sanitization:**
   - Domain-critical operations (stock movements, waste write-offs, permission alterations) must log actor ID, action, timestamp, and entity ID.
   - **Never Log Sensitive Data:** Passwords, API secrets, JWT private keys, and session identifiers must be masked or omitted from application and audit logs.

4. **Input Validation:**
   - Every external HTTP request payload must pass strict schema validation (e.g. Zod schemas) before reaching the application use cases.

---

## 3. Reporting a Vulnerability

If you discover a security vulnerability within OpenStock, please follow these steps:

1. **Do not create a public GitHub issue.**
2. Send a detailed report to the security maintainers (e.g. via GitHub Security Advisories or direct maintainer contact).
3. Include:
   - Description of the vulnerability.
   - Steps to reproduce or proof-of-concept.
   - Potential impact on tenant isolation or data integrity.

We appreciate responsible disclosure and will acknowledge receipt within 48 hours.
