# WORLD CORE X – Database Structure & Portability Guide

Foundation 1.0 uses **SQLite** via Node.js built-in `node:sqlite` (`DatabaseSync`) wrapped in `WorldCoreRepository` (`/src/database/repository.ts`). All SQL statements use parameterized bindings (`?`) to prevent SQL injection and preserve clean portability to PostgreSQL/MySQL in future phases.

## Tables Overview

1. **`modules`**: Stores the 90 planned ecosystem modules (`id`, `name`, `category`, `description`, `version`, `status`, `dependencies` JSON, `api_endpoint`, `api_method`, `integration_notes`, `created_at`, `updated_at`).
2. **`entities`**: Core registry for `COMPANY`, `PERSON`, `PRODUCT`, `TECHNOLOGY`, `RESEARCH_INSTITUTION`, `INVESTOR`, `ORGANIZATION` with `tags` JSON, `data_source`, and `verification_status` (`VERIFIED`, `UNVERIFIED`, `SYNTHETIC`).
3. **`relationships`**: Directed knowledge-graph edges (`source_entity_id` -> `target_entity_id`, `relationship_type`, `confidence_note`, `verification_status`).
4. **`evidence`**: Provenance records linked via `related_entity_id` with `reliability_rating` (1–5) and `verification_status`.
5. **`opportunities`**: Business opportunity pipeline linking `buyer_entity_id` and `supplier_entity_id`, `estimated_value`, `currency`, `status`, `evidence_ids` JSON, `approval_status`, and `requires_human_approval`.
6. **`approvals`**: Human decision queue storing `object_type`, `object_id`, `requested_action`, `decision` (`PENDING`, `APPROVED`, `REJECTED`), `reviewer`, `decision_date`, and `decision_notes`.
7. **`audit_events`**: Append-only event log with auto-increment `seq`, `previous_hash`, and `current_hash` (`SHA-256` over canonical JSON payload + `previous_hash`).
8. **`security_credentials`**: Stores `scrypt`-hashed bootstrap administrator credential (`salt` + `value_hash`) when `ADMIN_PASSCODE` env is unset.
9. **`security_sessions`**: Stores `HMAC-SHA256`-hashed Bearer session tokens with `expires_at` timestamps.

## Migrating to PostgreSQL in Phase 2

Because all persistence logic is isolated inside `WorldCoreRepository`, swapping SQLite for PostgreSQL requires only implementing the same repository methods using `pg` or `drizzle-orm` without modifying Express routers or React components.
