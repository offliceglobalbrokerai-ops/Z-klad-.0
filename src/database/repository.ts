import crypto from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import { computeAuditHash } from './seed.ts';
import type {
  ApprovalDecision,
  ApprovalRecord,
  AuditEventRecord,
  AuditVerificationResult,
  DashboardSummary,
  EntityRecord,
  EntityType,
  EvidenceRecord,
  ModuleStatus,
  OpportunityRecord,
  OpportunityStatus,
  RelationshipRecord,
  RelationshipType,
  SystemModule,
  VerificationStatus,
} from '../shared/types.ts';
import {
  ENTITY_TYPES,
  MODULE_STATUSES,
  OPPORTUNITY_STATUSES,
  RELATIONSHIP_TYPES,
  VERIFICATION_STATUSES,
} from '../shared/types.ts';

export function sanitizeHttpUrl(raw: string | undefined | null): string {
  const trimmed = (raw ?? '').trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
    return '';
  } catch {
    return '';
  }
}

function safeJsonArray(raw: string | null | undefined): string[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

function makeId(prefix: string): string {
  const random = crypto.randomBytes(3).toString('hex').toUpperCase();
  const stamp = Date.now().toString(36).toUpperCase().slice(-4);
  return `${prefix}-${stamp}${random}`;
}

export class WorldCoreRepository {
  private readonly db: DatabaseSync;

  constructor(db: DatabaseSync) {
    this.db = db;
  }

  // ---------------- AUDIT LOG (APPEND-ONLY HASH CHAIN) ----------------

  appendAuditEvent(input: {
    actor: string;
    action: string;
    objectType: string;
    objectId: string;
    details?: string;
  }): AuditEventRecord {
    const lastRow = this.db
      .prepare('SELECT current_hash FROM audit_events ORDER BY seq DESC LIMIT 1')
      .get() as { current_hash: string } | undefined;

    const previousHash = lastRow ? lastRow.current_hash : '0'.repeat(64);
    const id = makeId('AUD');
    const timestamp = new Date().toISOString();
    const details = (input.details ?? '').slice(0, 1000);
    const actor = (input.actor || 'system').slice(0, 120);
    const action = input.action.slice(0, 80);
    const objectType = input.objectType.slice(0, 60);
    const objectId = input.objectId.slice(0, 80);

    const currentHash = computeAuditHash({
      id,
      actor,
      action,
      objectType,
      objectId,
      details,
      timestamp,
      previousHash,
    });

    const result = this.db
      .prepare(
        `INSERT INTO audit_events (id, actor, action, object_type, object_id, details, timestamp, previous_hash, current_hash)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(id, actor, action, objectType, objectId, details, timestamp, previousHash, currentHash);

    return {
      id,
      seq: Number(result.lastInsertRowid),
      actor,
      action,
      objectType,
      objectId,
      details,
      timestamp,
      previousHash,
      currentHash,
    };
  }

  listAuditEvents(limit = 100): AuditEventRecord[] {
    const safeLimit = Math.max(1, Math.min(500, Math.floor(limit)));
    const rows = this.db
      .prepare(
        `SELECT seq, id, actor, action, object_type, object_id, details, timestamp, previous_hash, current_hash
         FROM audit_events ORDER BY seq DESC LIMIT ?`
      )
      .all(safeLimit) as Array<Record<string, unknown>>;

    return rows.map((r) => ({
      seq: Number(r.seq),
      id: String(r.id),
      actor: String(r.actor),
      action: String(r.action),
      objectType: String(r.object_type),
      objectId: String(r.object_id),
      details: String(r.details ?? ''),
      timestamp: String(r.timestamp),
      previousHash: String(r.previous_hash),
      currentHash: String(r.current_hash),
    }));
  }

  verifyAuditChain(): AuditVerificationResult {
    const rows = this.db
      .prepare(
        `SELECT seq, id, actor, action, object_type, object_id, details, timestamp, previous_hash, current_hash
         FROM audit_events ORDER BY seq ASC`
      )
      .all() as Array<Record<string, unknown>>;

    const immutabilityNotice =
      'Application-level SHA-256 hash chaining detects row tampering or deletion in SQLite, but does not by itself guarantee immutable storage. Production deployments must mirror audit logs to external WORM storage or cryptographic anchoring.';

    let expectedPreviousHash = '0'.repeat(64);
    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      const prev = String(r.previous_hash);
      const curr = String(r.current_hash);
      if (prev !== expectedPreviousHash) {
        return {
          valid: false,
          totalEvents: rows.length,
          checkedEvents: i + 1,
          brokenAtSeq: Number(r.seq),
          brokenEventId: String(r.id),
          message: `Previous hash mismatch at sequence ${r.seq} (${r.id}).`,
          immutabilityNotice,
        };
      }

      const recomputed = computeAuditHash({
        id: String(r.id),
        actor: String(r.actor),
        action: String(r.action),
        objectType: String(r.object_type),
        objectId: String(r.object_id),
        details: String(r.details ?? ''),
        timestamp: String(r.timestamp),
        previousHash: prev,
      });

      if (curr !== recomputed) {
        return {
          valid: false,
          totalEvents: rows.length,
          checkedEvents: i + 1,
          brokenAtSeq: Number(r.seq),
          brokenEventId: String(r.id),
          message: `Payload hash mismatch at sequence ${r.seq} (${r.id}).`,
          immutabilityNotice,
        };
      }
      expectedPreviousHash = curr;
    }

    return {
      valid: true,
      totalEvents: rows.length,
      checkedEvents: rows.length,
      brokenAtSeq: null,
      brokenEventId: null,
      message: `All ${rows.length} audit events verified with intact SHA-256 hash linkage.`,
      immutabilityNotice,
    };
  }

  // ---------------- MODULES REGISTRY (90 PLANNED MODULES) ----------------

  listModules(filters?: { category?: string; status?: string; q?: string }): SystemModule[] {
    const clauses: string[] = [];
    const params: string[] = [];

    if (filters?.category && filters.category !== 'ALL') {
      clauses.push('category = ?');
      params.push(filters.category);
    }
    if (filters?.status && filters.status !== 'ALL') {
      clauses.push('status = ?');
      params.push(filters.status);
    }
    if (filters?.q && filters.q.trim()) {
      const q = `%${filters.q.trim()}%`;
      clauses.push('(id LIKE ? OR name LIKE ? OR description LIKE ?)');
      params.push(q, q, q);
    }

    const where = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
    const rows = this.db
      .prepare(`SELECT * FROM modules ${where} ORDER BY category ASC, id ASC`)
      .all(...params) as Array<Record<string, unknown>>;

    return rows.map((r) => ({
      id: String(r.id),
      name: String(r.name),
      category: String(r.category) as SystemModule['category'],
      description: String(r.description),
      version: String(r.version),
      status: String(r.status) as ModuleStatus,
      dependencies: safeJsonArray(String(r.dependencies ?? '[]')),
      apiEndpoint: String(r.api_endpoint),
      apiMethod: String(r.api_method),
      integrationNotes: String(r.integration_notes ?? ''),
      createdAt: String(r.created_at),
      updatedAt: String(r.updated_at),
    }));
  }

  updateModuleStatus(
    id: string,
    payload: { status?: ModuleStatus; integrationNotes?: string },
    actor: string
  ): SystemModule | null {
    const existing = this.db.prepare('SELECT * FROM modules WHERE id = ?').get(id) as
      | Record<string, unknown>
      | undefined;
    if (!existing) return null;

    const nextStatus =
      payload.status && MODULE_STATUSES.includes(payload.status)
        ? payload.status
        : (String(existing.status) as ModuleStatus);
    const nextNotes =
      payload.integrationNotes !== undefined
        ? payload.integrationNotes.trim()
        : String(existing.integration_notes ?? '');
    const now = new Date().toISOString();

    this.db
      .prepare('UPDATE modules SET status = ?, integration_notes = ?, updated_at = ? WHERE id = ?')
      .run(nextStatus, nextNotes, now, id);

    this.appendAuditEvent({
      actor,
      action: 'MODULE_UPDATED',
      objectType: 'MODULE',
      objectId: id,
      details: `Updated module status to ${nextStatus}`,
    });

    return this.listModules().find((m) => m.id === id) ?? null;
  }

  // ---------------- ENTITY REGISTRY (CRUD) ----------------

  listEntities(filters?: { entityType?: string; verificationStatus?: string; q?: string }): EntityRecord[] {
    const clauses: string[] = [];
    const params: string[] = [];

    if (filters?.entityType && filters.entityType !== 'ALL') {
      clauses.push('entity_type = ?');
      params.push(filters.entityType);
    }
    if (filters?.verificationStatus && filters.verificationStatus !== 'ALL') {
      clauses.push('verification_status = ?');
      params.push(filters.verificationStatus);
    }
    if (filters?.q && filters.q.trim()) {
      const q = `%${filters.q.trim()}%`;
      clauses.push('(id LIKE ? OR name LIKE ? OR description LIKE ? OR country LIKE ? OR tags LIKE ?)');
      params.push(q, q, q, q, q);
    }

    const where = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
    const rows = this.db
      .prepare(`SELECT * FROM entities ${where} ORDER BY updated_at DESC, name ASC`)
      .all(...params) as Array<Record<string, unknown>>;

    return rows.map((r) => ({
      id: String(r.id),
      name: String(r.name),
      entityType: String(r.entity_type) as EntityType,
      description: String(r.description ?? ''),
      country: String(r.country ?? ''),
      website: String(r.website ?? ''),
      tags: safeJsonArray(String(r.tags ?? '[]')),
      dataSource: String(r.data_source ?? ''),
      verificationStatus: String(r.verification_status) as VerificationStatus,
      createdAt: String(r.created_at),
      updatedAt: String(r.updated_at),
    }));
  }

  getEntityById(id: string): EntityRecord | null {
    const row = this.db.prepare('SELECT * FROM entities WHERE id = ?').get(id) as
      | Record<string, unknown>
      | undefined;
    if (!row) return null;
    return {
      id: String(row.id),
      name: String(row.name),
      entityType: String(row.entity_type) as EntityType,
      description: String(row.description ?? ''),
      country: String(row.country ?? ''),
      website: String(row.website ?? ''),
      tags: safeJsonArray(String(row.tags ?? '[]')),
      dataSource: String(row.data_source ?? ''),
      verificationStatus: String(row.verification_status) as VerificationStatus,
      createdAt: String(row.created_at),
      updatedAt: String(row.updated_at),
    };
  }

  createEntity(
    input: {
      name: string;
      entityType: EntityType;
      description?: string;
      country?: string;
      website?: string;
      tags?: string[];
      dataSource?: string;
      verificationStatus?: VerificationStatus;
    },
    actor: string
  ): EntityRecord {
    if (!ENTITY_TYPES.includes(input.entityType)) {
      throw new Error(`Invalid entityType: ${input.entityType}`);
    }
    const verificationStatus: VerificationStatus =
      input.verificationStatus && VERIFICATION_STATUSES.includes(input.verificationStatus)
        ? input.verificationStatus
        : 'UNVERIFIED';

    const id = makeId('ENT');
    const now = new Date().toISOString();
    const safeWebsite = sanitizeHttpUrl(input.website);
    const cleanTags = (input.tags ?? []).map((t) => t.trim()).filter(Boolean).slice(0, 20);

    this.db
      .prepare(
        `INSERT INTO entities (id, name, entity_type, description, country, website, tags, data_source, verification_status, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        id,
        input.name.trim(),
        input.entityType,
        (input.description ?? '').trim(),
        (input.country ?? '').trim().toUpperCase().slice(0, 8),
        safeWebsite,
        JSON.stringify(cleanTags),
        (input.dataSource ?? 'MANUAL_ENTRY').trim(),
        verificationStatus,
        now,
        now
      );

    this.appendAuditEvent({
      actor,
      action: 'ENTITY_CREATED',
      objectType: 'ENTITY',
      objectId: id,
      details: `Created ${input.entityType} entity "${input.name.trim()}" (${verificationStatus})`,
    });

    return this.getEntityById(id)!;
  }

  updateEntity(
    id: string,
    input: Partial<{
      name: string;
      entityType: EntityType;
      description: string;
      country: string;
      website: string;
      tags: string[];
      dataSource: string;
      verificationStatus: VerificationStatus;
    }>,
    actor: string
  ): EntityRecord | null {
    const existing = this.getEntityById(id);
    if (!existing) return null;

    const entityType =
      input.entityType && ENTITY_TYPES.includes(input.entityType)
        ? input.entityType
        : existing.entityType;
    const verificationStatus =
      input.verificationStatus && VERIFICATION_STATUSES.includes(input.verificationStatus)
        ? input.verificationStatus
        : existing.verificationStatus;

    const name = input.name !== undefined ? input.name.trim() : existing.name;
    const description = input.description !== undefined ? input.description.trim() : existing.description;
    const country =
      input.country !== undefined ? input.country.trim().toUpperCase().slice(0, 8) : existing.country;
    const website = input.website !== undefined ? sanitizeHttpUrl(input.website) : existing.website;
    const tags =
      input.tags !== undefined
        ? input.tags.map((t) => t.trim()).filter(Boolean).slice(0, 20)
        : existing.tags;
    const dataSource = input.dataSource !== undefined ? input.dataSource.trim() : existing.dataSource;
    const now = new Date().toISOString();

    this.db
      .prepare(
        `UPDATE entities
         SET name = ?, entity_type = ?, description = ?, country = ?, website = ?, tags = ?, data_source = ?, verification_status = ?, updated_at = ?
         WHERE id = ?`
      )
      .run(
        name,
        entityType,
        description,
        country,
        website,
        JSON.stringify(tags),
        dataSource,
        verificationStatus,
        now,
        id
      );

    this.appendAuditEvent({
      actor,
      action: 'ENTITY_UPDATED',
      objectType: 'ENTITY',
      objectId: id,
      details: `Updated entity "${name}"`,
    });

    return this.getEntityById(id);
  }

  deleteEntity(id: string, actor: string): { deleted: boolean; reason?: string } {
    const existing = this.getEntityById(id);
    if (!existing) return { deleted: false, reason: 'NOT_FOUND' };

    const refOpp = this.db
      .prepare(
        'SELECT COUNT(*) as cnt FROM opportunities WHERE buyer_entity_id = ? OR supplier_entity_id = ?'
      )
      .get(id, id) as { cnt: number };

    if (refOpp.cnt > 0) {
      return {
        deleted: false,
        reason: 'ENTITY_REFERENCED_BY_OPPORTUNITY',
      };
    }

    this.db.prepare('DELETE FROM entities WHERE id = ?').run(id);
    this.appendAuditEvent({
      actor,
      action: 'ENTITY_DELETED',
      objectType: 'ENTITY',
      objectId: id,
      details: `Deleted entity "${existing.name}"`,
    });

    return { deleted: true };
  }

  // ---------------- KNOWLEDGE GRAPH RELATIONSHIPS ----------------

  listRelationships(filters?: { relationshipType?: string; entityId?: string }): RelationshipRecord[] {
    const clauses: string[] = [];
    const params: string[] = [];

    if (filters?.relationshipType && filters.relationshipType !== 'ALL') {
      clauses.push('r.relationship_type = ?');
      params.push(filters.relationshipType);
    }
    if (filters?.entityId) {
      clauses.push('(r.source_entity_id = ? OR r.target_entity_id = ?)');
      params.push(filters.entityId, filters.entityId);
    }

    const where = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
    const rows = this.db
      .prepare(
        `SELECT r.*, s.name as source_name, s.entity_type as source_type, t.name as target_name, t.entity_type as target_type
         FROM relationships r
         JOIN entities s ON r.source_entity_id = s.id
         JOIN entities t ON r.target_entity_id = t.id
         ${where}
         ORDER BY r.created_at DESC`
      )
      .all(...params) as Array<Record<string, unknown>>;

    return rows.map((r) => ({
      id: String(r.id),
      sourceEntityId: String(r.source_entity_id),
      targetEntityId: String(r.target_entity_id),
      relationshipType: String(r.relationship_type) as RelationshipType,
      description: String(r.description ?? ''),
      confidenceNote: String(r.confidence_note ?? ''),
      verificationStatus: String(r.verification_status) as VerificationStatus,
      createdAt: String(r.created_at),
      sourceEntityName: String(r.source_name),
      targetEntityName: String(r.target_name),
      sourceEntityType: String(r.source_type) as EntityType,
      targetEntityType: String(r.target_type) as EntityType,
    }));
  }

  createRelationship(
    input: {
      sourceEntityId: string;
      targetEntityId: string;
      relationshipType: RelationshipType;
      description?: string;
      confidenceNote?: string;
      verificationStatus?: VerificationStatus;
    },
    actor: string
  ): RelationshipRecord {
    if (!RELATIONSHIP_TYPES.includes(input.relationshipType)) {
      throw new Error(`Invalid relationshipType: ${input.relationshipType}`);
    }
    const src = this.getEntityById(input.sourceEntityId);
    const tgt = this.getEntityById(input.targetEntityId);
    if (!src || !tgt) {
      throw new Error('Source or target entity not found.');
    }

    const verificationStatus: VerificationStatus =
      input.verificationStatus && VERIFICATION_STATUSES.includes(input.verificationStatus)
        ? input.verificationStatus
        : 'UNVERIFIED';

    const id = makeId('REL');
    const now = new Date().toISOString();

    this.db
      .prepare(
        `INSERT INTO relationships (id, source_entity_id, target_entity_id, relationship_type, description, confidence_note, verification_status, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        id,
        input.sourceEntityId,
        input.targetEntityId,
        input.relationshipType,
        (input.description ?? '').trim(),
        (input.confidenceNote ?? '').trim(),
        verificationStatus,
        now
      );

    this.appendAuditEvent({
      actor,
      action: 'RELATIONSHIP_CREATED',
      objectType: 'RELATIONSHIP',
      objectId: id,
      details: `${src.name} -[${input.relationshipType}]-> ${tgt.name}`,
    });

    return this.listRelationships().find((r) => r.id === id)!;
  }

  deleteRelationship(id: string, actor: string): boolean {
    const existing = this.db.prepare('SELECT id FROM relationships WHERE id = ?').get(id);
    if (!existing) return false;
    this.db.prepare('DELETE FROM relationships WHERE id = ?').run(id);
    this.appendAuditEvent({
      actor,
      action: 'RELATIONSHIP_DELETED',
      objectType: 'RELATIONSHIP',
      objectId: id,
      details: `Deleted relationship ${id}`,
    });
    return true;
  }

  // ---------------- EVIDENCE & PROVENANCE ----------------

  listEvidence(filters?: { verificationStatus?: string; relatedEntityId?: string }): EvidenceRecord[] {
    const clauses: string[] = [];
    const params: string[] = [];

    if (filters?.verificationStatus && filters.verificationStatus !== 'ALL') {
      clauses.push('e.verification_status = ?');
      params.push(filters.verificationStatus);
    }
    if (filters?.relatedEntityId) {
      clauses.push('e.related_entity_id = ?');
      params.push(filters.relatedEntityId);
    }

    const where = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
    const rows = this.db
      .prepare(
        `SELECT e.*, ent.name as entity_name
         FROM evidence e
         JOIN entities ent ON e.related_entity_id = ent.id
         ${where}
         ORDER BY e.collection_date DESC, e.created_at DESC`
      )
      .all(...params) as Array<Record<string, unknown>>;

    return rows.map((r) => ({
      id: String(r.id),
      sourceName: String(r.source_name),
      sourceUrl: String(r.source_url ?? ''),
      dataType: String(r.data_type),
      collectionDate: String(r.collection_date),
      reliabilityRating: Number(r.reliability_rating),
      verificationStatus: String(r.verification_status) as VerificationStatus,
      relatedEntityId: String(r.related_entity_id),
      relatedEntityName: String(r.entity_name ?? ''),
      notes: String(r.notes ?? ''),
      createdAt: String(r.created_at),
    }));
  }

  createEvidence(
    input: {
      sourceName: string;
      sourceUrl?: string;
      dataType: string;
      collectionDate: string;
      reliabilityRating: number;
      verificationStatus?: VerificationStatus;
      relatedEntityId: string;
      notes?: string;
    },
    actor: string
  ): EvidenceRecord {
    const entity = this.getEntityById(input.relatedEntityId);
    if (!entity) {
      throw new Error('Related entity not found.');
    }

    const verificationStatus: VerificationStatus =
      input.verificationStatus && VERIFICATION_STATUSES.includes(input.verificationStatus)
        ? input.verificationStatus
        : 'UNVERIFIED';

    const rating = Math.max(1, Math.min(5, Math.round(Number(input.reliabilityRating) || 3)));
    const id = makeId('EVD');
    const now = new Date().toISOString();

    this.db
      .prepare(
        `INSERT INTO evidence (id, source_name, source_url, data_type, collection_date, reliability_rating, verification_status, related_entity_id, notes, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        id,
        input.sourceName.trim(),
        sanitizeHttpUrl(input.sourceUrl),
        input.dataType.trim(),
        input.collectionDate.trim() || now.slice(0, 10),
        rating,
        verificationStatus,
        input.relatedEntityId,
        (input.notes ?? '').trim(),
        now
      );

    this.appendAuditEvent({
      actor,
      action: 'EVIDENCE_CREATED',
      objectType: 'EVIDENCE',
      objectId: id,
      details: `Added ${verificationStatus} evidence "${input.sourceName.trim()}" for ${entity.name}`,
    });

    return this.listEvidence().find((ev) => ev.id === id)!;
  }

  // ---------------- BUSINESS OPPORTUNITIES & HUMAN APPROVALS ----------------

  listOpportunities(filters?: { status?: string; approvalStatus?: string }): OpportunityRecord[] {
    const clauses: string[] = [];
    const params: string[] = [];

    if (filters?.status && filters.status !== 'ALL') {
      clauses.push('o.status = ?');
      params.push(filters.status);
    }
    if (filters?.approvalStatus && filters.approvalStatus !== 'ALL') {
      clauses.push('o.approval_status = ?');
      params.push(filters.approvalStatus);
    }

    const where = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
    const rows = this.db
      .prepare(
        `SELECT o.*, b.name as buyer_name, s.name as supplier_name
         FROM opportunities o
         JOIN entities b ON o.buyer_entity_id = b.id
         JOIN entities s ON o.supplier_entity_id = s.id
         ${where}
         ORDER BY o.updated_at DESC`
      )
      .all(...params) as Array<Record<string, unknown>>;

    return rows.map((r) => ({
      id: String(r.id),
      title: String(r.title),
      description: String(r.description ?? ''),
      buyerEntityId: String(r.buyer_entity_id),
      supplierEntityId: String(r.supplier_entity_id),
      buyerName: String(r.buyer_name ?? ''),
      supplierName: String(r.supplier_name ?? ''),
      productOrService: String(r.product_or_service),
      estimatedValue: Number(r.estimated_value ?? 0),
      currency: String(r.currency ?? 'EUR'),
      country: String(r.country ?? ''),
      status: String(r.status) as OpportunityStatus,
      evidenceIds: safeJsonArray(String(r.evidence_ids ?? '[]')),
      approvalStatus: String(r.approval_status) as ApprovalDecision,
      requiresHumanApproval: Boolean(r.requires_human_approval),
      createdAt: String(r.created_at),
      updatedAt: String(r.updated_at),
    }));
  }

  createOpportunity(
    input: {
      title: string;
      description?: string;
      buyerEntityId: string;
      supplierEntityId: string;
      productOrService: string;
      estimatedValue: number;
      currency?: string;
      country?: string;
      status?: OpportunityStatus;
      evidenceIds?: string[];
    },
    actor: string
  ): { opportunity: OpportunityRecord; approval: ApprovalRecord } {
    const buyer = this.getEntityById(input.buyerEntityId);
    const supplier = this.getEntityById(input.supplierEntityId);
    if (!buyer || !supplier) {
      throw new Error('Buyer or supplier entity not found.');
    }

    const status: OpportunityStatus =
      input.status && OPPORTUNITY_STATUSES.includes(input.status) ? input.status : 'DETECTED';
    const id = makeId('OPP');
    const now = new Date().toISOString();
    const evidenceIds = (input.evidenceIds ?? []).map((x) => x.trim()).filter(Boolean);

    this.db
      .prepare(
        `INSERT INTO opportunities (id, title, description, buyer_entity_id, supplier_entity_id, product_or_service, estimated_value, currency, country, status, evidence_ids, approval_status, requires_human_approval, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'PENDING', 1, ?, ?)`
      )
      .run(
        id,
        input.title.trim(),
        (input.description ?? '').trim(),
        input.buyerEntityId,
        input.supplierEntityId,
        input.productOrService.trim(),
        Number(input.estimatedValue) || 0,
        (input.currency ?? 'EUR').trim().toUpperCase().slice(0, 6),
        (input.country ?? '').trim().toUpperCase().slice(0, 8),
        status,
        JSON.stringify(evidenceIds),
        now,
        now
      );

    // Every new opportunity automatically registers a pending human approval item
    const approvalId = makeId('APR');
    this.db
      .prepare(
        `INSERT INTO approvals (id, object_type, object_id, title, requested_action, requested_by, decision, reviewer, decision_date, decision_notes, created_at, updated_at)
         VALUES (?, 'OPPORTUNITY', ?, ?, ?, ?, 'PENDING', NULL, NULL, '', ?, ?)`
      )
      .run(
        approvalId,
        id,
        `Human gate for ${id}: ${input.title.trim()}`,
        'REVIEW_AND_AUTHORIZE_NEXT_ACTION',
        actor,
        now,
        now
      );

    this.appendAuditEvent({
      actor,
      action: 'OPPORTUNITY_CREATED',
      objectType: 'OPPORTUNITY',
      objectId: id,
      details: `Created opportunity "${input.title.trim()}" (${input.estimatedValue} ${input.currency ?? 'EUR'}) with mandatory pending approval ${approvalId}`,
    });

    const opportunity = this.listOpportunities().find((o) => o.id === id)!;
    const approval = this.listApprovals().find((a) => a.id === approvalId)!;
    return { opportunity, approval };
  }

  updateOpportunityStatus(
    id: string,
    status: OpportunityStatus,
    actor: string
  ): OpportunityRecord | null {
    if (!OPPORTUNITY_STATUSES.includes(status)) {
      throw new Error(`Invalid opportunity status: ${status}`);
    }
    const existing = this.listOpportunities().find((o) => o.id === id);
    if (!existing) return null;

    if (status === 'APPROVED' && existing.approvalStatus !== 'APPROVED') {
      throw new Error('Cannot set opportunity status to APPROVED without human approval decision.');
    }

    const now = new Date().toISOString();
    this.db
      .prepare('UPDATE opportunities SET status = ?, updated_at = ? WHERE id = ?')
      .run(status, now, id);

    this.appendAuditEvent({
      actor,
      action: 'OPPORTUNITY_STATUS_CHANGED',
      objectType: 'OPPORTUNITY',
      objectId: id,
      details: `Changed status from ${existing.status} to ${status}`,
    });

    return this.listOpportunities().find((o) => o.id === id) ?? null;
  }

  // ---------------- HUMAN APPROVAL CENTER ----------------

  listApprovals(decisionFilter?: string): ApprovalRecord[] {
    const clauses: string[] = [];
    const params: string[] = [];
    if (decisionFilter && decisionFilter !== 'ALL') {
      clauses.push('decision = ?');
      params.push(decisionFilter);
    }
    const where = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
    const rows = this.db
      .prepare(`SELECT * FROM approvals ${where} ORDER BY created_at DESC`)
      .all(...params) as Array<Record<string, unknown>>;

    return rows.map((r) => ({
      id: String(r.id),
      objectType: String(r.object_type) as ApprovalRecord['objectType'],
      objectId: String(r.object_id),
      title: String(r.title),
      requestedAction: String(r.requested_action),
      requestedBy: String(r.requested_by),
      decision: String(r.decision) as ApprovalDecision,
      reviewer: r.reviewer ? String(r.reviewer) : null,
      decisionDate: r.decision_date ? String(r.decision_date) : null,
      decisionNotes: String(r.decision_notes ?? ''),
      createdAt: String(r.created_at),
      updatedAt: String(r.updated_at),
    }));
  }

  createApprovalRequest(
    input: {
      objectType: ApprovalRecord['objectType'];
      objectId: string;
      title: string;
      requestedAction: string;
    },
    actor: string
  ): ApprovalRecord {
    const id = makeId('APR');
    const now = new Date().toISOString();
    this.db
      .prepare(
        `INSERT INTO approvals (id, object_type, object_id, title, requested_action, requested_by, decision, reviewer, decision_date, decision_notes, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, 'PENDING', NULL, NULL, '', ?, ?)`
      )
      .run(
        id,
        input.objectType,
        input.objectId,
        input.title.trim(),
        input.requestedAction.trim(),
        actor,
        now,
        now
      );

    this.appendAuditEvent({
      actor,
      action: 'APPROVAL_REQUESTED',
      objectType: 'APPROVAL',
      objectId: id,
      details: `Requested human approval for ${input.objectType} ${input.objectId}: ${input.requestedAction}`,
    });

    return this.listApprovals().find((a) => a.id === id)!;
  }

  decideApproval(
    id: string,
    input: {
      decision: 'APPROVED' | 'REJECTED';
      reviewer: string;
      decisionNotes?: string;
    }
  ): ApprovalRecord | null {
    if (input.decision !== 'APPROVED' && input.decision !== 'REJECTED') {
      throw new Error('Decision must be APPROVED or REJECTED.');
    }
    const existing = this.listApprovals().find((a) => a.id === id);
    if (!existing) return null;

    const reviewer = input.reviewer.trim();
    if (!reviewer) {
      throw new Error('Reviewer name is required.');
    }

    const now = new Date().toISOString();
    const notes = (input.decisionNotes ?? '').trim();

    this.db
      .prepare(
        `UPDATE approvals
         SET decision = ?, reviewer = ?, decision_date = ?, decision_notes = ?, updated_at = ?
         WHERE id = ?`
      )
      .run(input.decision, reviewer, now, notes, now, id);

    // Sync linked Opportunity if objectType is OPPORTUNITY
    if (existing.objectType === 'OPPORTUNITY') {
      const nextOppStatus: OpportunityStatus =
        input.decision === 'APPROVED' ? 'APPROVED' : 'REJECTED';
      this.db
        .prepare(
          `UPDATE opportunities
           SET approval_status = ?, status = ?, updated_at = ?
           WHERE id = ?`
        )
        .run(input.decision, nextOppStatus, now, existing.objectId);
    }

    this.appendAuditEvent({
      actor: reviewer,
      action: input.decision === 'APPROVED' ? 'HUMAN_APPROVAL_GRANTED' : 'HUMAN_APPROVAL_REJECTED',
      objectType: 'APPROVAL',
      objectId: id,
      details: `${input.decision} ${existing.objectType} ${existing.objectId}. Notes: ${notes || 'none'}`,
    });

    return this.listApprovals().find((a) => a.id === id) ?? null;
  }

  // ---------------- DASHBOARD SUMMARY ----------------

  getDashboardSummary(): DashboardSummary {
    const totalEntities = (
      this.db.prepare('SELECT COUNT(*) as cnt FROM entities').get() as { cnt: number }
    ).cnt;
    const registeredCompanies = (
      this.db
        .prepare("SELECT COUNT(*) as cnt FROM entities WHERE entity_type = 'COMPANY'")
        .get() as { cnt: number }
    ).cnt;
    const productsAndTechnologies = (
      this.db
        .prepare("SELECT COUNT(*) as cnt FROM entities WHERE entity_type IN ('PRODUCT', 'TECHNOLOGY')")
        .get() as { cnt: number }
    ).cnt;
    const businessOpportunities = (
      this.db.prepare('SELECT COUNT(*) as cnt FROM opportunities').get() as { cnt: number }
    ).cnt;
    const evidenceRecords = (
      this.db.prepare('SELECT COUNT(*) as cnt FROM evidence').get() as { cnt: number }
    ).cnt;
    const totalPlannedModules = (
      this.db.prepare('SELECT COUNT(*) as cnt FROM modules').get() as { cnt: number }
    ).cnt;
    const activeModules = (
      this.db
        .prepare(
          "SELECT COUNT(*) as cnt FROM modules WHERE status IN ('IMPLEMENTED', 'TESTED', 'APPROVED')"
        )
        .get() as { cnt: number }
    ).cnt;
    const pendingApprovals = (
      this.db
        .prepare("SELECT COUNT(*) as cnt FROM approvals WHERE decision = 'PENDING'")
        .get() as { cnt: number }
    ).cnt;

    const entityRows = this.db
      .prepare('SELECT entity_type, COUNT(*) as cnt FROM entities GROUP BY entity_type')
      .all() as Array<{ entity_type: EntityType; cnt: number }>;

    const moduleRows = this.db
      .prepare('SELECT status, COUNT(*) as cnt FROM modules GROUP BY status')
      .all() as Array<{ status: ModuleStatus; cnt: number }>;

    const oppRows = this.db
      .prepare('SELECT status, COUNT(*) as cnt FROM opportunities GROUP BY status')
      .all() as Array<{ status: OpportunityStatus; cnt: number }>;

    const recentAuditEvents = this.listAuditEvents(8);
    const auditChainValid = this.verifyAuditChain().valid;

    return {
      totalEntities,
      registeredCompanies,
      productsAndTechnologies,
      businessOpportunities,
      evidenceRecords,
      activeModules,
      totalPlannedModules,
      pendingApprovals,
      recentAuditEvents,
      entitiesByType: entityRows.map((r) => ({ type: r.entity_type, count: r.cnt })),
      modulesByStatus: moduleRows.map((r) => ({ status: r.status, count: r.cnt })),
      opportunitiesByStatus: oppRows.map((r) => ({ status: r.status, count: r.cnt })),
      auditChainValid,
    };
  }
}
