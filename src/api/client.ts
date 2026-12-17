import type {
  ApiResponse,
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
  SecurityStatus,
  SystemModule,
  VerificationStatus,
} from '../shared/types.ts';

// Bearer token held strictly in JS memory (never localStorage/sessionStorage)
let inMemoryToken: string | null = null;
let inMemoryActor = 'foundation-operator';

export function setAuthSession(token: string | null, actor?: string): void {
  inMemoryToken = token;
  if (actor) inMemoryActor = actor;
}

export function getAuthToken(): string | null {
  return inMemoryToken;
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'X-Actor': inMemoryActor,
    ...(options.headers as Record<string, string> | undefined),
  };
  if (inMemoryToken) {
    headers.Authorization = `Bearer ${inMemoryToken}`;
  }

  const res = await fetch(`/api${path}`, {
    ...options,
    headers,
  });

  const body = (await res.json()) as ApiResponse<T>;
  if (!res.ok || !body.ok || body.data === undefined) {
    throw new Error(body.error?.message || `HTTP ${res.status}`);
  }
  return body.data;
}

export const apiClient = {
  getHealth: () =>
    request<{
      status: string;
      application: string;
      system: string;
      version: string;
      database: string;
      auditChainValid: boolean;
      totalAuditEvents: number;
    }>('/health'),

  getDashboard: () => request<DashboardSummary>('/dashboard'),

  // Modules (90)
  listModules: (params?: { category?: string; status?: string; q?: string }) => {
    const sp = new URLSearchParams();
    if (params?.category && params.category !== 'ALL') sp.set('category', params.category);
    if (params?.status && params.status !== 'ALL') sp.set('status', params.status);
    if (params?.q) sp.set('q', params.q);
    const qs = sp.toString();
    return request<SystemModule[]>(`/modules${qs ? `?${qs}` : ''}`);
  },

  updateModule: (id: string, payload: { status?: ModuleStatus; integrationNotes?: string }) =>
    request<SystemModule>(`/modules/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  // Entities
  listEntities: (params?: { entityType?: string; verificationStatus?: string; q?: string }) => {
    const sp = new URLSearchParams();
    if (params?.entityType && params.entityType !== 'ALL') sp.set('entityType', params.entityType);
    if (params?.verificationStatus && params.verificationStatus !== 'ALL')
      sp.set('verificationStatus', params.verificationStatus);
    if (params?.q) sp.set('q', params.q);
    const qs = sp.toString();
    return request<EntityRecord[]>(`/entities${qs ? `?${qs}` : ''}`);
  },

  createEntity: (payload: {
    name: string;
    entityType: EntityType;
    description: string;
    country: string;
    website: string;
    tags: string[];
    dataSource: string;
    verificationStatus: VerificationStatus;
  }) =>
    request<EntityRecord>('/entities', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateEntity: (
    id: string,
    payload: Partial<{
      name: string;
      entityType: EntityType;
      description: string;
      country: string;
      website: string;
      tags: string[];
      dataSource: string;
      verificationStatus: VerificationStatus;
    }>
  ) =>
    request<EntityRecord>(`/entities/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  deleteEntity: (id: string) =>
    request<{ deleted: boolean; id: string }>(`/entities/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  // Relationships
  listRelationships: (params?: { relationshipType?: string; entityId?: string }) => {
    const sp = new URLSearchParams();
    if (params?.relationshipType && params.relationshipType !== 'ALL')
      sp.set('relationshipType', params.relationshipType);
    if (params?.entityId) sp.set('entityId', params.entityId);
    const qs = sp.toString();
    return request<RelationshipRecord[]>(`/relationships${qs ? `?${qs}` : ''}`);
  },

  createRelationship: (payload: {
    sourceEntityId: string;
    targetEntityId: string;
    relationshipType: RelationshipType;
    description: string;
    confidenceNote: string;
    verificationStatus: VerificationStatus;
  }) =>
    request<RelationshipRecord>('/relationships', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  deleteRelationship: (id: string) =>
    request<{ deleted: boolean; id: string }>(`/relationships/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  // Evidence
  listEvidence: (params?: { verificationStatus?: string; relatedEntityId?: string }) => {
    const sp = new URLSearchParams();
    if (params?.verificationStatus && params.verificationStatus !== 'ALL')
      sp.set('verificationStatus', params.verificationStatus);
    if (params?.relatedEntityId) sp.set('relatedEntityId', params.relatedEntityId);
    const qs = sp.toString();
    return request<EvidenceRecord[]>(`/evidence${qs ? `?${qs}` : ''}`);
  },

  createEvidence: (payload: {
    sourceName: string;
    sourceUrl: string;
    dataType: string;
    collectionDate: string;
    reliabilityRating: number;
    verificationStatus: VerificationStatus;
    relatedEntityId: string;
    notes: string;
  }) =>
    request<EvidenceRecord>('/evidence', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  // Opportunities
  listOpportunities: (params?: { status?: string; approvalStatus?: string }) => {
    const sp = new URLSearchParams();
    if (params?.status && params.status !== 'ALL') sp.set('status', params.status);
    if (params?.approvalStatus && params.approvalStatus !== 'ALL')
      sp.set('approvalStatus', params.approvalStatus);
    const qs = sp.toString();
    return request<OpportunityRecord[]>(`/opportunities${qs ? `?${qs}` : ''}`);
  },

  createOpportunity: (payload: {
    title: string;
    description: string;
    buyerEntityId: string;
    supplierEntityId: string;
    productOrService: string;
    estimatedValue: number;
    currency: string;
    country: string;
    status: OpportunityStatus;
    evidenceIds: string[];
  }) =>
    request<{ opportunity: OpportunityRecord; approval: ApprovalRecord }>('/opportunities', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateOpportunityStatus: (id: string, status: OpportunityStatus) =>
    request<OpportunityRecord>(`/opportunities/${encodeURIComponent(id)}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),

  // Approvals
  listApprovals: (decision?: string) => {
    const qs = decision && decision !== 'ALL' ? `?decision=${encodeURIComponent(decision)}` : '';
    return request<ApprovalRecord[]>(`/approvals${qs}`);
  },

  decideApproval: (
    id: string,
    payload: { decision: 'APPROVED' | 'REJECTED'; reviewer: string; decisionNotes: string }
  ) =>
    request<ApprovalRecord>(`/approvals/${encodeURIComponent(id)}/decide`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  // Audit
  listAuditEvents: (limit = 100) => request<AuditEventRecord[]>(`/audit?limit=${limit}`),
  verifyAuditChain: () => request<AuditVerificationResult>('/audit/verify'),

  // Security
  getSecurityStatus: () => request<SecurityStatus>('/security/status'),

  claimAdmin: (payload: { password: string; actor: string }) =>
    request<{ actor: string; role: string; token: string; expiresAt: string }>('/security/claim', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  loginAdmin: (payload: { password: string; actor: string }) =>
    request<{ actor: string; role: string; token: string; expiresAt: string }>('/security/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  logoutAdmin: () =>
    request<{ loggedOut: boolean }>('/security/logout', {
      method: 'POST',
    }),
};
