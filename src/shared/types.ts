export const MODULE_CATEGORIES = [
  'CORE',
  'IDENTITY',
  'SECURITY',
  'KNOWLEDGE GRAPH',
  'DISCOVERY',
  'COMPANIES',
  'PRODUCTS',
  'TECHNOLOGIES',
  'SCIENCE',
  'PATENTS',
  'ECONOMICS',
  'OPPORTUNITIES',
  'INVESTORS',
  'MARKETPLACE',
  'AI AGENTS',
  'DEAL ROOM',
  'PASS',
  'GOVERNANCE',
  'AUTOMATION',
  'ANALYTICS',
] as const;

export type ModuleCategory = (typeof MODULE_CATEGORIES)[number];

export const MODULE_STATUSES = [
  'DESIGNED',
  'IN_PROGRESS',
  'IMPLEMENTED',
  'TESTED',
  'APPROVED',
  'DISABLED',
] as const;

export type ModuleStatus = (typeof MODULE_STATUSES)[number];

export const ENTITY_TYPES = [
  'COMPANY',
  'PERSON',
  'PRODUCT',
  'TECHNOLOGY',
  'RESEARCH_INSTITUTION',
  'INVESTOR',
  'ORGANIZATION',
] as const;

export type EntityType = (typeof ENTITY_TYPES)[number];

export const VERIFICATION_STATUSES = [
  'VERIFIED',
  'UNVERIFIED',
  'SYNTHETIC',
] as const;

export type VerificationStatus = (typeof VERIFICATION_STATUSES)[number];

export const RELATIONSHIP_TYPES = [
  'OWNS',
  'PRODUCES',
  'DISTRIBUTES',
  'INVESTS_IN',
  'PARTNERS_WITH',
  'DEVELOPS',
  'USES',
  'RESEARCHES',
  'SUPPLIES',
] as const;

export type RelationshipType = (typeof RELATIONSHIP_TYPES)[number];

export const OPPORTUNITY_STATUSES = [
  'DETECTED',
  'UNDER_REVIEW',
  'QUALIFIED',
  'APPROVED',
  'REJECTED',
  'CLOSED',
] as const;

export type OpportunityStatus = (typeof OPPORTUNITY_STATUSES)[number];

export const APPROVAL_DECISIONS = [
  'PENDING',
  'APPROVED',
  'REJECTED',
] as const;

export type ApprovalDecision = (typeof APPROVAL_DECISIONS)[number];

export const SECURITY_ROLES = [
  'ADMIN',
  'ANALYST',
  'REVIEWER',
  'AUDITOR',
  'EXTERNAL_MODULE',
] as const;

export type SecurityRole = (typeof SECURITY_ROLES)[number];

export type Language = 'cs' | 'en';

export interface SystemModule {
  id: string;
  name: string;
  category: ModuleCategory;
  description: string;
  version: string;
  status: ModuleStatus;
  dependencies: string[];
  apiEndpoint: string;
  apiMethod: string;
  integrationNotes: string;
  createdAt: string;
  updatedAt: string;
}

export interface EntityRecord {
  id: string;
  name: string;
  entityType: EntityType;
  description: string;
  country: string;
  website: string;
  tags: string[];
  dataSource: string;
  verificationStatus: VerificationStatus;
  createdAt: string;
  updatedAt: string;
}

export interface RelationshipRecord {
  id: string;
  sourceEntityId: string;
  targetEntityId: string;
  relationshipType: RelationshipType;
  description: string;
  confidenceNote: string;
  verificationStatus: VerificationStatus;
  createdAt: string;
  sourceEntityName?: string;
  targetEntityName?: string;
  sourceEntityType?: EntityType;
  targetEntityType?: EntityType;
}

export interface EvidenceRecord {
  id: string;
  sourceName: string;
  sourceUrl: string;
  dataType: string;
  collectionDate: string;
  reliabilityRating: number; // 1 to 5
  verificationStatus: VerificationStatus;
  relatedEntityId: string;
  relatedEntityName?: string;
  notes: string;
  createdAt: string;
}

export interface OpportunityRecord {
  id: string;
  title: string;
  description: string;
  buyerEntityId: string;
  supplierEntityId: string;
  buyerName?: string;
  supplierName?: string;
  productOrService: string;
  estimatedValue: number;
  currency: string;
  country: string;
  status: OpportunityStatus;
  evidenceIds: string[];
  approvalStatus: ApprovalDecision;
  requiresHumanApproval: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ApprovalRecord {
  id: string;
  objectType: 'OPPORTUNITY' | 'MODULE' | 'EXTERNAL_ACTION';
  objectId: string;
  title: string;
  requestedAction: string;
  requestedBy: string;
  decision: ApprovalDecision;
  reviewer: string | null;
  decisionDate: string | null;
  decisionNotes: string;
  createdAt: string;
  updatedAt: string;
}

export interface AuditEventRecord {
  id: string;
  seq: number;
  actor: string;
  action: string;
  objectType: string;
  objectId: string;
  details: string;
  timestamp: string;
  previousHash: string;
  currentHash: string;
}

export interface AuditVerificationResult {
  valid: boolean;
  totalEvents: number;
  checkedEvents: number;
  brokenAtSeq: number | null;
  brokenEventId: string | null;
  message: string;
  immutabilityNotice: string;
}

export interface DashboardSummary {
  totalEntities: number;
  registeredCompanies: number;
  productsAndTechnologies: number;
  businessOpportunities: number;
  evidenceRecords: number;
  activeModules: number;
  totalPlannedModules: number;
  pendingApprovals: number;
  recentAuditEvents: AuditEventRecord[];
  entitiesByType: Array<{ type: EntityType; count: number }>;
  modulesByStatus: Array<{ status: ModuleStatus; count: number }>;
  opportunitiesByStatus: Array<{ status: OpportunityStatus; count: number }>;
  auditChainValid: boolean;
}

export interface SecurityStatus {
  adminConfigured: boolean;
  hasEnvPasscode: boolean;
  hasClaimedAdmin: boolean;
  authenticated: boolean;
  currentRole: SecurityRole | null;
  currentActor: string | null;
  sessionMode: string;
  capabilities: Array<{
    key: string;
    name: string;
    state: 'IMPLEMENTED' | 'PREPARED';
    description: string;
  }>;
}

export interface ApiResponse<T> {
  ok: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: unknown;
  };
  meta?: {
    timestamp: string;
    count?: number;
    syntheticNotice?: string;
  };
}
