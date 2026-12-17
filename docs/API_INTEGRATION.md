# WORLD CORE X – REST API & External Integration Guide

This document explains how external independent modules (built in **Bolt.new**, **Lovable**, **Emergent**, **Macaly**, or custom microservices) integrate with **GLOBAL BROKER AI – WORLD CORE X**.

---

## 1. Response Envelope & Error Handling

All REST endpoints return JSON with a consistent envelope:

### Success (`200 OK` or `201 Created`)
```json
{
  "ok": true,
  "data": { ... },
  "meta": {
    "timestamp": "2026-12-16T16:00:00.000Z",
    "count": 10
  }
}
```

### Error (`400`, `401`, `404`, `409`, `500`)
```json
{
  "ok": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Entity name is required."
  },
  "meta": {
    "timestamp": "2026-12-16T16:00:00.000Z"
  }
}
```

---

## 2. Core Endpoints Reference

### Health & Dashboard
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | System status, DAL info, and live audit chain validity |
| `GET` | `/api/dashboard` | Aggregated KPI counts, breakdowns, and recent audit events |

### 90-Module Registry
| Method | Endpoint | Query / Body |
| :--- | :--- | :--- |
| `GET` | `/api/modules` | `?category=CORE&status=TESTED&q=audit` |
| `PATCH` | `/api/modules/:id` | `{ "status": "IMPLEMENTED", "integrationNotes": "..." }` |

### Entity Registry (CRUD)
| Method | Endpoint | Query / Body |
| :--- | :--- | :--- |
| `GET` | `/api/entities` | `?entityType=COMPANY&verificationStatus=SYNTHETIC&q=robotics` |
| `GET` | `/api/entities/:id` | Returns a single entity record |
| `POST` | `/api/entities` | `{ name, entityType, description, country, website, tags[], dataSource, verificationStatus }` |
| `PUT` | `/api/entities/:id` | Partial update of entity fields |
| `DELETE` | `/api/entities/:id` | Deletes entity (returns `409 ENTITY_IN_USE` if referenced by an opportunity) |

### Knowledge Graph Relationships
| Method | Endpoint | Query / Body |
| :--- | :--- | :--- |
| `GET` | `/api/relationships` | `?relationshipType=PRODUCES&entityId=ENT-CMP-002` |
| `POST` | `/api/relationships` | `{ sourceEntityId, targetEntityId, relationshipType, description, confidenceNote, verificationStatus }` |
| `DELETE` | `/api/relationships/:id` | Removes relationship edge |

### Evidence & Data Provenance
| Method | Endpoint | Query / Body |
| :--- | :--- | :--- |
| `GET` | `/api/evidence` | `?verificationStatus=UNVERIFIED&relatedEntityId=...` |
| `POST` | `/api/evidence` | `{ sourceName, sourceUrl, dataType, collectionDate, reliabilityRating (1-5), verificationStatus, relatedEntityId, notes }` |

### Business Opportunities & Human Approval Gate
| Method | Endpoint | Query / Body |
| :--- | :--- | :--- |
| `GET` | `/api/opportunities` | `?status=UNDER_REVIEW&approvalStatus=PENDING` |
| `POST` | `/api/opportunities` | Creates opportunity **and automatically registers a `PENDING` approval item** |
| `PATCH` | `/api/opportunities/:id/status` | `{ status }` (returns `409 HUMAN_APPROVAL_REQUIRED` if setting `APPROVED` before human sign-off) |

### Human Approval Center
| Method | Endpoint | Query / Body |
| :--- | :--- | :--- |
| `GET` | `/api/approvals` | `?decision=PENDING\|APPROVED\|REJECTED` |
| `POST` | `/api/approvals` | `{ objectType, objectId, title, requestedAction }` |
| `POST` | `/api/approvals/:id/decide` | `{ decision: "APPROVED" \| "REJECTED", reviewer, decisionNotes }` |

### Append-Only Audit Log
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/audit` | `?limit=100` — Returns latest audit events ordered by `seq DESC` |
| `GET` | `/api/audit/verify` | Recomputes every SHA-256 hash from genesis (`0x00..00`) to head |

### Security Foundation
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/security/status` | Returns admin bootstrap state, current session info, and capability flags |
| `POST` | `/api/security/claim` | First-run admin password claim (locked once claimed or when `ADMIN_PASSCODE` env is set) |
| `POST` | `/api/security/login` | Exchanges admin password for an in-memory Bearer token |
| `POST` | `/api/security/logout` | Revokes the active Bearer token on the server |

---

## 3. Rules for External Satellite Modules

1. **Identity Attribution**: Send `X-Actor: <module-id>` (or `Authorization: Bearer <token>`) on every mutating call so WORLD CORE X records accurate audit trails.
2. **Provenance Mandatory**: External connectors must tag every created entity or evidence item as `VERIFIED`, `UNVERIFIED`, or `SYNTHETIC`.
3. **Zero Autonomous External Side Effects**: External modules must NEVER contact companies, publish offers, send messages, sign contracts, or trigger payments directly. Submit an approval request to `POST /api/approvals` and wait until `decision === "APPROVED"`.
