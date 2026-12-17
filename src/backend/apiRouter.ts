import express, { type Request, type Response } from 'express';
import type { WorldCoreRepository } from '../database/repository.ts';
import type { SecurityFoundationService } from './securityFoundation.ts';
import {
  ENTITY_TYPES,
  MODULE_STATUSES,
  OPPORTUNITY_STATUSES,
  RELATIONSHIP_TYPES,
  VERIFICATION_STATUSES,
  type ApiResponse,
} from '../shared/types.ts';

function ok<T>(res: Response, data: T, status = 200, count?: number) {
  const payload: ApiResponse<T> = {
    ok: true,
    data,
    meta: {
      timestamp: new Date().toISOString(),
      ...(count !== undefined ? { count } : {}),
    },
  };
  return res.status(status).json(payload);
}

function fail(res: Response, status: number, code: string, message: string, details?: unknown) {
  const payload: ApiResponse<never> = {
    ok: false,
    error: { code, message, ...(details ? { details } : {}) },
    meta: { timestamp: new Date().toISOString() },
  };
  return res.status(status).json(payload);
}

function resolveActor(req: Request, security: SecurityFoundationService): string {
  const session = security.verifySessionFromRequest(req);
  if (session.authenticated && session.actor) {
    return `${session.actor} (${session.role})`;
  }
  const headerActor = req.headers['x-actor'];
  if (typeof headerActor === 'string' && headerActor.trim()) {
    return headerActor.trim().slice(0, 80);
  }
  return 'foundation-operator';
}

export function createApiRouter(
  repo: WorldCoreRepository,
  security: SecurityFoundationService
): express.Router {
  const router = express.Router();

  // 1. HEALTH
  router.get('/health', (_req, res) => {
    const chain = repo.verifyAuditChain();
    return ok(res, {
      status: 'HEALTHY',
      application: 'GLOBAL BROKER AI',
      system: 'WORLD CORE X',
      version: '1.0.0-foundation',
      database: 'SQLite (Portable DAL)',
      auditChainValid: chain.valid,
      totalAuditEvents: chain.totalEvents,
    });
  });

  // 2. DASHBOARD SUMMARY
  router.get('/dashboard', (_req, res) => {
    const summary = repo.getDashboardSummary();
    return ok(res, summary);
  });

  // 3. MODULE REGISTRY (90 PLANNED MODULES)
  router.get('/modules', (req, res) => {
    const category = typeof req.query.category === 'string' ? req.query.category : undefined;
    const status = typeof req.query.status === 'string' ? req.query.status : undefined;
    const q = typeof req.query.q === 'string' ? req.query.q : undefined;
    const list = repo.listModules({ category, status, q });
    return ok(res, list, 200, list.length);
  });

  router.patch('/modules/:id', (req, res) => {
    const { id } = req.params;
    const { status, integrationNotes } = req.body ?? {};
    if (status !== undefined && !MODULE_STATUSES.includes(status)) {
      return fail(res, 400, 'INVALID_STATUS', `Module status must be one of: ${MODULE_STATUSES.join(', ')}`);
    }
    const actor = resolveActor(req, security);
    const updated = repo.updateModuleStatus(id, { status, integrationNotes }, actor);
    if (!updated) {
      return fail(res, 404, 'MODULE_NOT_FOUND', `Module ${id} was not found.`);
    }
    return ok(res, updated);
  });

  // 4. ENTITY REGISTRY (CRUD)
  router.get('/entities', (req, res) => {
    const entityType = typeof req.query.entityType === 'string' ? req.query.entityType : undefined;
    const verificationStatus =
      typeof req.query.verificationStatus === 'string' ? req.query.verificationStatus : undefined;
    const q = typeof req.query.q === 'string' ? req.query.q : undefined;
    const list = repo.listEntities({ entityType, verificationStatus, q });
    return ok(res, list, 200, list.length);
  });

  router.get('/entities/:id', (req, res) => {
    const entity = repo.getEntityById(req.params.id);
    if (!entity) {
      return fail(res, 404, 'ENTITY_NOT_FOUND', `Entity ${req.params.id} was not found.`);
    }
    return ok(res, entity);
  });

  router.post('/entities', (req, res) => {
    const body = req.body ?? {};
    if (!body.name || typeof body.name !== 'string' || !body.name.trim()) {
      return fail(res, 400, 'VALIDATION_ERROR', 'Entity name is required.');
    }
    if (!body.entityType || !ENTITY_TYPES.includes(body.entityType)) {
      return fail(
        res,
        400,
        'VALIDATION_ERROR',
        `entityType must be one of: ${ENTITY_TYPES.join(', ')}`
      );
    }
    if (
      body.verificationStatus !== undefined &&
      !VERIFICATION_STATUSES.includes(body.verificationStatus)
    ) {
      return fail(
        res,
        400,
        'VALIDATION_ERROR',
        `verificationStatus must be one of: ${VERIFICATION_STATUSES.join(', ')}`
      );
    }

    try {
      const actor = resolveActor(req, security);
      const created = repo.createEntity(
        {
          name: body.name,
          entityType: body.entityType,
          description: typeof body.description === 'string' ? body.description : '',
          country: typeof body.country === 'string' ? body.country : '',
          website: typeof body.website === 'string' ? body.website : '',
          tags: Array.isArray(body.tags) ? body.tags.map(String) : [],
          dataSource: typeof body.dataSource === 'string' ? body.dataSource : 'MANUAL_ENTRY',
          verificationStatus: body.verificationStatus,
        },
        actor
      );
      return ok(res, created, 201);
    } catch (err) {
      return fail(res, 400, 'CREATE_FAILED', err instanceof Error ? err.message : 'Invalid input');
    }
  });

  router.put('/entities/:id', (req, res) => {
    const body = req.body ?? {};
    if (body.entityType !== undefined && !ENTITY_TYPES.includes(body.entityType)) {
      return fail(res, 400, 'VALIDATION_ERROR', 'Invalid entityType.');
    }
    if (
      body.verificationStatus !== undefined &&
      !VERIFICATION_STATUSES.includes(body.verificationStatus)
    ) {
      return fail(res, 400, 'VALIDATION_ERROR', 'Invalid verificationStatus.');
    }
    const actor = resolveActor(req, security);
    const updated = repo.updateEntity(
      req.params.id,
      {
        name: typeof body.name === 'string' ? body.name : undefined,
        entityType: body.entityType,
        description: typeof body.description === 'string' ? body.description : undefined,
        country: typeof body.country === 'string' ? body.country : undefined,
        website: typeof body.website === 'string' ? body.website : undefined,
        tags: Array.isArray(body.tags) ? body.tags.map(String) : undefined,
        dataSource: typeof body.dataSource === 'string' ? body.dataSource : undefined,
        verificationStatus: body.verificationStatus,
      },
      actor
    );
    if (!updated) {
      return fail(res, 404, 'ENTITY_NOT_FOUND', `Entity ${req.params.id} was not found.`);
    }
    return ok(res, updated);
  });

  router.delete('/entities/:id', (req, res) => {
    const actor = resolveActor(req, security);
    const result = repo.deleteEntity(req.params.id, actor);
    if (!result.deleted) {
      if (result.reason === 'ENTITY_REFERENCED_BY_OPPORTUNITY') {
        return fail(
          res,
          409,
          'ENTITY_IN_USE',
          'Cannot delete entity while it is referenced by a business opportunity.'
        );
      }
      return fail(res, 404, 'ENTITY_NOT_FOUND', `Entity ${req.params.id} was not found.`);
    }
    return ok(res, { deleted: true, id: req.params.id });
  });

  // 5. KNOWLEDGE GRAPH RELATIONSHIPS
  router.get('/relationships', (req, res) => {
    const relationshipType =
      typeof req.query.relationshipType === 'string' ? req.query.relationshipType : undefined;
    const entityId = typeof req.query.entityId === 'string' ? req.query.entityId : undefined;
    const list = repo.listRelationships({ relationshipType, entityId });
    return ok(res, list, 200, list.length);
  });

  router.post('/relationships', (req, res) => {
    const body = req.body ?? {};
    if (!body.sourceEntityId || !body.targetEntityId) {
      return fail(res, 400, 'VALIDATION_ERROR', 'sourceEntityId and targetEntityId are required.');
    }
    if (body.sourceEntityId === body.targetEntityId) {
      return fail(res, 400, 'VALIDATION_ERROR', 'Source and target entity must be different.');
    }
    if (!body.relationshipType || !RELATIONSHIP_TYPES.includes(body.relationshipType)) {
      return fail(
        res,
        400,
        'VALIDATION_ERROR',
        `relationshipType must be one of: ${RELATIONSHIP_TYPES.join(', ')}`
      );
    }
    try {
      const actor = resolveActor(req, security);
      const created = repo.createRelationship(
        {
          sourceEntityId: String(body.sourceEntityId),
          targetEntityId: String(body.targetEntityId),
          relationshipType: body.relationshipType,
          description: typeof body.description === 'string' ? body.description : '',
          confidenceNote: typeof body.confidenceNote === 'string' ? body.confidenceNote : '',
          verificationStatus: body.verificationStatus,
        },
        actor
      );
      return ok(res, created, 201);
    } catch (err) {
      return fail(res, 400, 'CREATE_FAILED', err instanceof Error ? err.message : 'Invalid input');
    }
  });

  router.delete('/relationships/:id', (req, res) => {
    const actor = resolveActor(req, security);
    const deleted = repo.deleteRelationship(req.params.id, actor);
    if (!deleted) {
      return fail(res, 404, 'RELATIONSHIP_NOT_FOUND', `Relationship ${req.params.id} was not found.`);
    }
    return ok(res, { deleted: true, id: req.params.id });
  });

  // 6. EVIDENCE & DATA PROVENANCE
  router.get('/evidence', (req, res) => {
    const verificationStatus =
      typeof req.query.verificationStatus === 'string' ? req.query.verificationStatus : undefined;
    const relatedEntityId =
      typeof req.query.relatedEntityId === 'string' ? req.query.relatedEntityId : undefined;
    const list = repo.listEvidence({ verificationStatus, relatedEntityId });
    return ok(res, list, 200, list.length);
  });

  router.post('/evidence', (req, res) => {
    const body = req.body ?? {};
    if (!body.sourceName || typeof body.sourceName !== 'string' || !body.sourceName.trim()) {
      return fail(res, 400, 'VALIDATION_ERROR', 'sourceName is required.');
    }
    if (!body.relatedEntityId || typeof body.relatedEntityId !== 'string') {
      return fail(res, 400, 'VALIDATION_ERROR', 'relatedEntityId is required.');
    }
    try {
      const actor = resolveActor(req, security);
      const created = repo.createEvidence(
        {
          sourceName: body.sourceName,
          sourceUrl: typeof body.sourceUrl === 'string' ? body.sourceUrl : '',
          dataType: typeof body.dataType === 'string' ? body.dataType : 'DOCUMENT',
          collectionDate:
            typeof body.collectionDate === 'string'
              ? body.collectionDate
              : new Date().toISOString().slice(0, 10),
          reliabilityRating: Number(body.reliabilityRating ?? 3),
          verificationStatus: body.verificationStatus,
          relatedEntityId: body.relatedEntityId,
          notes: typeof body.notes === 'string' ? body.notes : '',
        },
        actor
      );
      return ok(res, created, 201);
    } catch (err) {
      return fail(res, 400, 'CREATE_FAILED', err instanceof Error ? err.message : 'Invalid input');
    }
  });

  // 7. BUSINESS OPPORTUNITIES
  router.get('/opportunities', (req, res) => {
    const status = typeof req.query.status === 'string' ? req.query.status : undefined;
    const approvalStatus =
      typeof req.query.approvalStatus === 'string' ? req.query.approvalStatus : undefined;
    const list = repo.listOpportunities({ status, approvalStatus });
    return ok(res, list, 200, list.length);
  });

  router.post('/opportunities', (req, res) => {
    const body = req.body ?? {};
    if (!body.title || typeof body.title !== 'string' || !body.title.trim()) {
      return fail(res, 400, 'VALIDATION_ERROR', 'Opportunity title is required.');
    }
    if (!body.buyerEntityId || !body.supplierEntityId) {
      return fail(res, 400, 'VALIDATION_ERROR', 'buyerEntityId and supplierEntityId are required.');
    }
    if (!body.productOrService || typeof body.productOrService !== 'string') {
      return fail(res, 400, 'VALIDATION_ERROR', 'productOrService is required.');
    }
    try {
      const actor = resolveActor(req, security);
      const created = repo.createOpportunity(
        {
          title: body.title,
          description: typeof body.description === 'string' ? body.description : '',
          buyerEntityId: String(body.buyerEntityId),
          supplierEntityId: String(body.supplierEntityId),
          productOrService: body.productOrService,
          estimatedValue: Number(body.estimatedValue ?? 0),
          currency: typeof body.currency === 'string' ? body.currency : 'EUR',
          country: typeof body.country === 'string' ? body.country : '',
          status: OPPORTUNITY_STATUSES.includes(body.status) ? body.status : 'DETECTED',
          evidenceIds: Array.isArray(body.evidenceIds) ? body.evidenceIds.map(String) : [],
        },
        actor
      );
      return ok(res, created, 201);
    } catch (err) {
      return fail(res, 400, 'CREATE_FAILED', err instanceof Error ? err.message : 'Invalid input');
    }
  });

  router.patch('/opportunities/:id/status', (req, res) => {
    const { status } = req.body ?? {};
    if (!status || !OPPORTUNITY_STATUSES.includes(status)) {
      return fail(
        res,
        400,
        'VALIDATION_ERROR',
        `status must be one of: ${OPPORTUNITY_STATUSES.join(', ')}`
      );
    }
    try {
      const actor = resolveActor(req, security);
      const updated = repo.updateOpportunityStatus(req.params.id, status, actor);
      if (!updated) {
        return fail(res, 404, 'OPPORTUNITY_NOT_FOUND', `Opportunity ${req.params.id} not found.`);
      }
      return ok(res, updated);
    } catch (err) {
      return fail(res, 409, 'HUMAN_APPROVAL_REQUIRED', err instanceof Error ? err.message : 'Blocked');
    }
  });

  // 8. HUMAN APPROVAL CENTER
  router.get('/approvals', (req, res) => {
    const decision = typeof req.query.decision === 'string' ? req.query.decision : undefined;
    const list = repo.listApprovals(decision);
    return ok(res, list, 200, list.length);
  });

  router.post('/approvals', (req, res) => {
    const body = req.body ?? {};
    if (!body.objectType || !body.objectId || !body.title || !body.requestedAction) {
      return fail(
        res,
        400,
        'VALIDATION_ERROR',
        'objectType, objectId, title, and requestedAction are required.'
      );
    }
    const allowedObjTypes = ['OPPORTUNITY', 'MODULE', 'EXTERNAL_ACTION'];
    if (!allowedObjTypes.includes(body.objectType)) {
      return fail(res, 400, 'VALIDATION_ERROR', 'Invalid objectType.');
    }
    const actor = resolveActor(req, security);
    const created = repo.createApprovalRequest(
      {
        objectType: body.objectType,
        objectId: String(body.objectId),
        title: String(body.title),
        requestedAction: String(body.requestedAction),
      },
      actor
    );
    return ok(res, created, 201);
  });

  router.post('/approvals/:id/decide', (req, res) => {
    const body = req.body ?? {};
    if (body.decision !== 'APPROVED' && body.decision !== 'REJECTED') {
      return fail(res, 400, 'VALIDATION_ERROR', 'decision must be APPROVED or REJECTED.');
    }
    if (!body.reviewer || typeof body.reviewer !== 'string' || !body.reviewer.trim()) {
      return fail(res, 400, 'VALIDATION_ERROR', 'reviewer name is required.');
    }

    const updated = repo.decideApproval(req.params.id, {
      decision: body.decision,
      reviewer: body.reviewer,
      decisionNotes: typeof body.decisionNotes === 'string' ? body.decisionNotes : '',
    });

    if (!updated) {
      return fail(res, 404, 'APPROVAL_NOT_FOUND', `Approval ${req.params.id} was not found.`);
    }
    return ok(res, updated);
  });

  // 9. AUDIT LOG (APPEND-ONLY + INTEGRITY VERIFICATION)
  router.get('/audit', (req, res) => {
    const limit = Number(req.query.limit ?? 100);
    const events = repo.listAuditEvents(Number.isFinite(limit) ? limit : 100);
    return ok(res, events, 200, events.length);
  });

  router.get('/audit/verify', (_req, res) => {
    const result = repo.verifyAuditChain();
    return ok(res, result);
  });

  // 10. SECURITY FOUNDATION
  router.get('/security/status', (req, res) => {
    return ok(res, security.getSecurityStatus(req));
  });

  router.post('/security/claim', (req, res) => {
    const body = req.body ?? {};
    try {
      const claimed = security.claimBootstrapAdmin(
        typeof body.password === 'string' ? body.password : '',
        typeof body.actor === 'string' ? body.actor : 'admin'
      );
      repo.appendAuditEvent({
        actor: claimed.actor,
        action: 'ADMIN_BOOTSTRAP_CLAIMED',
        objectType: 'SECURITY',
        objectId: 'ADMIN_BOOTSTRAP',
        details: 'Initial administrator passcode claimed and scrypt-hashed on server.',
      });
      const session = security.issueSessionToken(claimed.actor, 'ADMIN');
      return ok(res, {
        actor: claimed.actor,
        role: 'ADMIN',
        token: session.token,
        expiresAt: session.expiresAt,
      });
    } catch (err) {
      return fail(res, 400, 'SECURITY_CLAIM_FAILED', err instanceof Error ? err.message : 'Failed');
    }
  });

  router.post('/security/login', (req, res) => {
    const body = req.body ?? {};
    const password = typeof body.password === 'string' ? body.password : '';
    const check = security.verifyAdminPasscode(password);
    if (!check.valid) {
      return fail(res, 401, 'INVALID_CREDENTIALS', 'Invalid administrator passcode.');
    }
    const actor =
      typeof body.actor === 'string' && body.actor.trim() ? body.actor.trim() : check.actor;
    const session = security.issueSessionToken(actor, 'ADMIN');
    repo.appendAuditEvent({
      actor,
      action: 'ADMIN_SESSION_STARTED',
      objectType: 'SECURITY',
      objectId: 'BEARER_SESSION',
      details: 'Authenticated in-memory Bearer session issued.',
    });
    return ok(res, {
      actor,
      role: 'ADMIN',
      token: session.token,
      expiresAt: session.expiresAt,
    });
  });

  router.post('/security/logout', (req, res) => {
    security.revokeSessionFromRequest(req);
    return ok(res, { loggedOut: true });
  });

  // API 404 fallback
  router.use((_req, res) => {
    return fail(res, 404, 'ENDPOINT_NOT_FOUND', 'Requested API endpoint does not exist.');
  });

  return router;
}
