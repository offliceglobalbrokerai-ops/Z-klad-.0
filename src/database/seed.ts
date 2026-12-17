import crypto from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import {
  MODULE_CATEGORIES,
  type ModuleCategory,
  type ModuleStatus,
} from '../shared/types.ts';

interface ModuleSeedBlueprint {
  category: ModuleCategory;
  prefix: string;
  items: Array<{
    name: string;
    description: string;
    status: ModuleStatus;
    endpoint: string;
    method: string;
    dependencies: string[];
    notes: string;
  }>;
}

const BLUEPRINTS: ModuleSeedBlueprint[] = [
  {
    category: 'CORE',
    prefix: 'COR',
    items: [
      {
        name: 'World Core Kernel & Health Service',
        description: 'Core system runtime, configuration registry, and API health probes.',
        status: 'TESTED',
        endpoint: '/api/health',
        method: 'GET',
        dependencies: [],
        notes: 'Implemented in Foundation 1.0.',
      },
      {
        name: 'Module Registry Engine',
        description: 'Lifecycle catalog tracking 90 planned ecosystem modules and dependencies.',
        status: 'TESTED',
        endpoint: '/api/modules',
        method: 'GET/PATCH',
        dependencies: ['MOD-COR-001'],
        notes: 'Implemented in Foundation 1.0.',
      },
      {
        name: 'Portable Data Access Layer',
        description: 'Repository abstraction over SQLite with parameterized SQL queries.',
        status: 'IMPLEMENTED',
        endpoint: '/api/dashboard',
        method: 'GET',
        dependencies: ['MOD-COR-001'],
        notes: 'Implemented in Foundation 1.0; swappable to PostgreSQL later.',
      },
      {
        name: 'Internationalization & Localization Hub',
        description: 'Bilingual Czech (default) and English dictionary and locale switcher.',
        status: 'IMPLEMENTED',
        endpoint: 'client://i18n',
        method: 'CLIENT',
        dependencies: ['MOD-COR-001'],
        notes: 'Implemented in Foundation 1.0.',
      },
      {
        name: 'External App Webhook Gateway',
        description: 'Standardized REST event bridge for Bolt.new, Lovable, Emergent, and Macaly apps.',
        status: 'DESIGNED',
        endpoint: '/api/v1/webhooks',
        method: 'POST',
        dependencies: ['MOD-COR-002', 'MOD-SEC-001'],
        notes: 'Planned for Foundation 1.1+',
      },
    ],
  },
  {
    category: 'IDENTITY',
    prefix: 'IDN',
    items: [
      {
        name: 'Actor & Operator Directory',
        description: 'Canonical identities for human analysts, reviewers, and external modules.',
        status: 'IN_PROGRESS',
        endpoint: '/api/security/status',
        method: 'GET',
        dependencies: ['MOD-COR-001'],
        notes: 'Basic actor tracking active in audit log.',
      },
      {
        name: 'External Module API Key Registry',
        description: 'Scoped credential issuance for external autonomous or partner apps.',
        status: 'DESIGNED',
        endpoint: '/api/v1/identity/keys',
        method: 'POST',
        dependencies: ['MOD-IDN-001', 'MOD-SEC-002'],
        notes: 'Planned.',
      },
      {
        name: 'SSO / OIDC Federation Adapter',
        description: 'Enterprise identity provider connector for multi-organization workspaces.',
        status: 'DESIGNED',
        endpoint: '/api/v1/identity/oidc',
        method: 'GET',
        dependencies: ['MOD-IDN-001'],
        notes: 'Planned.',
      },
      {
        name: 'Entity Deduplication & Canonical IDs',
        description: 'Cross-registry resolution of global corporate and institutional identifiers.',
        status: 'DESIGNED',
        endpoint: '/api/v1/identity/resolve',
        method: 'POST',
        dependencies: ['MOD-CMP-001'],
        notes: 'Planned.',
      },
    ],
  },
  {
    category: 'SECURITY',
    prefix: 'SEC',
    items: [
      {
        name: 'Admin Bootstrap & Scrypt Auth',
        description: 'First-run admin credential claim and server-side scrypt verification.',
        status: 'IMPLEMENTED',
        endpoint: '/api/security/claim',
        method: 'POST',
        dependencies: ['MOD-COR-003'],
        notes: 'Implemented in Foundation 1.0.',
      },
      {
        name: 'RBAC Permission Policy Matrix',
        description: 'Role definitions for ADMIN, ANALYST, REVIEWER, AUDITOR, EXTERNAL_MODULE.',
        status: 'IN_PROGRESS',
        endpoint: '/api/security/status',
        method: 'GET',
        dependencies: ['MOD-SEC-001'],
        notes: 'Architecture prepared; full enforcement staged for production Auth.',
      },
      {
        name: 'Bearer Session Token Manager',
        description: 'Short-lived signed session tokens stored in memory rather than localStorage.',
        status: 'IMPLEMENTED',
        endpoint: '/api/security/login',
        method: 'POST',
        dependencies: ['MOD-SEC-001'],
        notes: 'Implemented in Foundation 1.0.',
      },
      {
        name: 'Hash-Chained Audit Integrity Engine',
        description: 'Append-only SHA-256 hash chain linking all registry and approval mutations.',
        status: 'TESTED',
        endpoint: '/api/audit/verify',
        method: 'GET',
        dependencies: ['MOD-COR-003'],
        notes: 'Implemented and tested in Foundation 1.0.',
      },
      {
        name: 'External WORM Audit Anchor',
        description: 'Replicates audit roots to immutable external write-once storage.',
        status: 'DESIGNED',
        endpoint: '/api/v1/security/anchor',
        method: 'POST',
        dependencies: ['MOD-SEC-004'],
        notes: 'Planned for immutable compliance.',
      },
    ],
  },
  {
    category: 'KNOWLEDGE GRAPH',
    prefix: 'KGR',
    items: [
      {
        name: 'Typed Relationship Registry',
        description: 'Stores directed edges (OWNS, PRODUCES, SUPPLIES, INVESTS_IN, etc.).',
        status: 'IMPLEMENTED',
        endpoint: '/api/relationships',
        method: 'GET/POST',
        dependencies: ['MOD-CMP-001'],
        notes: 'Implemented in Foundation 1.0.',
      },
      {
        name: 'Interactive Graph Canvas',
        description: 'Visual SVG topology explorer with entity selection and edge filtering.',
        status: 'IMPLEMENTED',
        endpoint: 'client://graph',
        method: 'CLIENT',
        dependencies: ['MOD-KGR-001'],
        notes: 'Implemented in Foundation 1.0.',
      },
      {
        name: 'Supply Chain Path Finder',
        description: 'Multi-hop supplier-to-buyer dependency path discovery.',
        status: 'DESIGNED',
        endpoint: '/api/v1/graph/paths',
        method: 'POST',
        dependencies: ['MOD-KGR-001'],
        notes: 'Planned.',
      },
      {
        name: 'Beneficial Ownership Tracer',
        description: 'Recursive corporate ownership & parent-subsidiary rollup engine.',
        status: 'DESIGNED',
        endpoint: '/api/v1/graph/ownership',
        method: 'GET',
        dependencies: ['MOD-KGR-001', 'MOD-CMP-001'],
        notes: 'Planned.',
      },
      {
        name: 'Cluster & Ecosystem Centrality Analyzer',
        description: 'Graph centrality metrics identifying key hubs across industries.',
        status: 'DESIGNED',
        endpoint: '/api/v1/graph/clusters',
        method: 'GET',
        dependencies: ['MOD-KGR-001'],
        notes: 'Planned.',
      },
    ],
  },
  {
    category: 'DISCOVERY',
    prefix: 'DSC',
    items: [
      {
        name: 'Provenance & Evidence Intake',
        description: 'Manual and API intake of source records with reliability rating 1-5.',
        status: 'IMPLEMENTED',
        endpoint: '/api/evidence',
        method: 'GET/POST',
        dependencies: ['MOD-COR-003'],
        notes: 'Implemented in Foundation 1.0.',
      },
      {
        name: 'Public Trade Registry Connector',
        description: 'Scheduled ingestion adapter for verified national business registries.',
        status: 'DESIGNED',
        endpoint: '/api/v1/discovery/registries',
        method: 'POST',
        dependencies: ['MOD-DSC-001'],
        notes: 'External connector not yet built.',
      },
      {
        name: 'Tender & RFP Horizon Scanner',
        description: 'Monitors public procurement portals for industrial supply tenders.',
        status: 'DESIGNED',
        endpoint: '/api/v1/discovery/tenders',
        method: 'GET',
        dependencies: ['MOD-DSC-001', 'MOD-OPP-001'],
        notes: 'Planned.',
      },
      {
        name: 'Sanctions & Watchlist Screener',
        description: 'Cross-checks entities against official compliance and sanctions lists.',
        status: 'DESIGNED',
        endpoint: '/api/v1/discovery/sanctions',
        method: 'POST',
        dependencies: ['MOD-CMP-001', 'MOD-GOV-001'],
        notes: 'Planned.',
      },
      {
        name: 'Semantic Web Signal Collector',
        description: 'Extracts structured entity mentions from curated trade publications.',
        status: 'DESIGNED',
        endpoint: '/api/v1/discovery/signals',
        method: 'POST',
        dependencies: ['MOD-DSC-001'],
        notes: 'Planned.',
      },
    ],
  },
  {
    category: 'COMPANIES',
    prefix: 'CMP',
    items: [
      {
        name: 'Core Entity CRUD Registry',
        description: 'Database-backed registry for companies, people, organizations, and institutions.',
        status: 'TESTED',
        endpoint: '/api/entities',
        method: 'GET/POST/PUT/DELETE',
        dependencies: ['MOD-COR-003'],
        notes: 'Implemented and tested in Foundation 1.0.',
      },
      {
        name: 'Corporate Registry Verification Queue',
        description: 'Workflow comparing entity metadata against official chamber filings.',
        status: 'DESIGNED',
        endpoint: '/api/v1/companies/verify',
        method: 'POST',
        dependencies: ['MOD-CMP-001', 'MOD-DSC-002'],
        notes: 'Planned.',
      },
      {
        name: 'Manufacturing Capacity Profiler',
        description: 'Tracks plant locations, ISO certifications, and production capacity.',
        status: 'DESIGNED',
        endpoint: '/api/v1/companies/capacity',
        method: 'GET',
        dependencies: ['MOD-CMP-001'],
        notes: 'Planned.',
      },
      {
        name: 'Financial Health & Credit Snapshot',
        description: 'Normalized revenue, solvency, and balance-sheet indicator adapter.',
        status: 'DESIGNED',
        endpoint: '/api/v1/companies/financials',
        method: 'GET',
        dependencies: ['MOD-CMP-001', 'MOD-ECO-001'],
        notes: 'Planned.',
      },
      {
        name: 'Executive & Key Personnel Graph',
        description: 'Links board members, founders, and technical leads to organizations.',
        status: 'DESIGNED',
        endpoint: '/api/v1/companies/leadership',
        method: 'GET',
        dependencies: ['MOD-CMP-001', 'MOD-KGR-001'],
        notes: 'Planned.',
      },
    ],
  },
  {
    category: 'PRODUCTS',
    prefix: 'PRD',
    items: [
      {
        name: 'Product Catalog & Classification',
        description: 'Stores industrial, software, and component product entities.',
        status: 'IMPLEMENTED',
        endpoint: '/api/entities?entityType=PRODUCT',
        method: 'GET',
        dependencies: ['MOD-CMP-001'],
        notes: 'Handled via Entity Registry in Foundation 1.0.',
      },
      {
        name: 'HS / Harmonized Tariff Mapper',
        description: 'Maps product offerings to international customs HS codes.',
        status: 'DESIGNED',
        endpoint: '/api/v1/products/hs-codes',
        method: 'GET',
        dependencies: ['MOD-PRD-001'],
        notes: 'Planned.',
      },
      {
        name: 'Technical Specification Normalizer',
        description: 'Structured key-value spec sheets for cross-supplier product comparison.',
        status: 'DESIGNED',
        endpoint: '/api/v1/products/specs',
        method: 'POST',
        dependencies: ['MOD-PRD-001'],
        notes: 'Planned.',
      },
      {
        name: 'Supply Readiness & Lead-Time Tracker',
        description: 'Tracks MOQ, lead times, and regional warehouse availability.',
        status: 'DESIGNED',
        endpoint: '/api/v1/products/availability',
        method: 'GET',
        dependencies: ['MOD-PRD-001'],
        notes: 'Planned.',
      },
    ],
  },
  {
    category: 'TECHNOLOGIES',
    prefix: 'TCH',
    items: [
      {
        name: 'Technology Taxonomy Registry',
        description: 'Catalog of core industrial, digital, and deep-tech capabilities.',
        status: 'IMPLEMENTED',
        endpoint: '/api/entities?entityType=TECHNOLOGY',
        method: 'GET',
        dependencies: ['MOD-CMP-001'],
        notes: 'Handled via Entity Registry in Foundation 1.0.',
      },
      {
        name: 'TRL (Technology Readiness Level) Assessor',
        description: 'Structured TRL 1-9 scoring backed by technical evidence.',
        status: 'DESIGNED',
        endpoint: '/api/v1/technologies/trl',
        method: 'POST',
        dependencies: ['MOD-TCH-001', 'MOD-DSC-001'],
        notes: 'Planned.',
      },
      {
        name: 'Tech-to-Product Commercialization Map',
        description: 'Connects underlying R&D technologies to commercialized SKUs.',
        status: 'DESIGNED',
        endpoint: '/api/v1/technologies/commercialization',
        method: 'GET',
        dependencies: ['MOD-TCH-001', 'MOD-KGR-001'],
        notes: 'Planned.',
      },
      {
        name: 'Standards & Protocol Compatibility Matrix',
        description: 'Tracks compliance with IEEE, ISO, IEC, and EU directives.',
        status: 'DESIGNED',
        endpoint: '/api/v1/technologies/standards',
        method: 'GET',
        dependencies: ['MOD-TCH-001'],
        notes: 'Planned.',
      },
    ],
  },
  {
    category: 'SCIENCE',
    prefix: 'SCI',
    items: [
      {
        name: 'Research Institution Directory',
        description: 'Tracks universities, national labs, and R&D centers.',
        status: 'IMPLEMENTED',
        endpoint: '/api/entities?entityType=RESEARCH_INSTITUTION',
        method: 'GET',
        dependencies: ['MOD-CMP-001'],
        notes: 'Handled via Entity Registry in Foundation 1.0.',
      },
      {
        name: 'Peer-Reviewed Publication Indexer',
        description: 'Ingests open scientific abstracts and links authors to institutions.',
        status: 'DESIGNED',
        endpoint: '/api/v1/science/publications',
        method: 'GET',
        dependencies: ['MOD-SCI-001'],
        notes: 'Planned.',
      },
      {
        name: 'Grant & Horizon Europe Tracker',
        description: 'Monitors public research consortia and translational funding calls.',
        status: 'DESIGNED',
        endpoint: '/api/v1/science/grants',
        method: 'GET',
        dependencies: ['MOD-SCI-001'],
        notes: 'Planned.',
      },
      {
        name: 'Lab-to-Industry Transfer Matcher',
        description: 'Identifies commercial partners for emerging scientific breakthroughs.',
        status: 'DESIGNED',
        endpoint: '/api/v1/science/transfer',
        method: 'POST',
        dependencies: ['MOD-SCI-001', 'MOD-OPP-001'],
        notes: 'Planned.',
      },
    ],
  },
  {
    category: 'PATENTS',
    prefix: 'PAT',
    items: [
      {
        name: 'Patent Filing Metadata Store',
        description: 'Normalizes EPO, USPTO, and WIPO patent family identifiers.',
        status: 'DESIGNED',
        endpoint: '/api/v1/patents/filings',
        method: 'GET',
        dependencies: ['MOD-TCH-001'],
        notes: 'Planned.',
      },
      {
        name: 'IPC / CPC Classification Explorer',
        description: 'Maps patent classes to WORLD CORE X technology nodes.',
        status: 'DESIGNED',
        endpoint: '/api/v1/patents/classes',
        method: 'GET',
        dependencies: ['MOD-PAT-001'],
        notes: 'Planned.',
      },
      {
        name: 'Freedom-to-Operate Signal Helper',
        description: 'Flags overlapping patent portfolios around target products.',
        status: 'DESIGNED',
        endpoint: '/api/v1/patents/fto-signals',
        method: 'POST',
        dependencies: ['MOD-PAT-001', 'MOD-KGR-001'],
        notes: 'Planned.',
      },
      {
        name: 'Licensing Availability Registry',
        description: 'Catalogs patents explicitly offered for industrial licensing.',
        status: 'DESIGNED',
        endpoint: '/api/v1/patents/licensing',
        method: 'GET',
        dependencies: ['MOD-PAT-001', 'MOD-MKT-001'],
        notes: 'Planned.',
      },
    ],
  },
  {
    category: 'ECONOMICS',
    prefix: 'ECO',
    items: [
      {
        name: 'Multi-Currency Normalization Service',
        description: 'Standardizes opportunity valuations across EUR, USD, CZK, GBP, CHF.',
        status: 'IN_PROGRESS',
        endpoint: '/api/opportunities',
        method: 'GET',
        dependencies: ['MOD-COR-003'],
        notes: 'Currency field supported; live FX feed planned.',
      },
      {
        name: 'Commodity & Freight Cost Index',
        description: 'Tracks raw material benchmarks and cross-border shipping indices.',
        status: 'DESIGNED',
        endpoint: '/api/v1/economics/indices',
        method: 'GET',
        dependencies: ['MOD-ECO-001'],
        notes: 'Planned.',
      },
      {
        name: 'Trade Tariff & Duty Estimator',
        description: 'Estimates bilateral customs duties by origin and HS code.',
        status: 'DESIGNED',
        endpoint: '/api/v1/economics/tariffs',
        method: 'POST',
        dependencies: ['MOD-PRD-002', 'MOD-ECO-001'],
        notes: 'Planned.',
      },
      {
        name: 'Macroeconomic Country Risk Feed',
        description: 'Structured sovereign and currency risk metadata per country.',
        status: 'DESIGNED',
        endpoint: '/api/v1/economics/country-risk',
        method: 'GET',
        dependencies: ['MOD-ECO-001'],
        notes: 'Planned.',
      },
    ],
  },
  {
    category: 'OPPORTUNITIES',
    prefix: 'OPP',
    items: [
      {
        name: 'Opportunity Pipeline Engine',
        description: 'Tracks buyer, supplier, product, value, evidence links, and approval state.',
        status: 'TESTED',
        endpoint: '/api/opportunities',
        method: 'GET/POST/PATCH',
        dependencies: ['MOD-CMP-001', 'MOD-DSC-001', 'MOD-GOV-001'],
        notes: 'Implemented and tested in Foundation 1.0.',
      },
      {
        name: 'Buyer-Supplier Compatibility Matcher',
        description: 'Generates candidate match proposals for human analyst review.',
        status: 'DESIGNED',
        endpoint: '/api/v1/opportunities/match',
        method: 'POST',
        dependencies: ['MOD-OPP-001', 'MOD-KGR-001'],
        notes: 'Planned.',
      },
      {
        name: 'Margin & Landed Cost Calculator',
        description: 'Estimates broker spread and logistics impact prior to Deal Room.',
        status: 'DESIGNED',
        endpoint: '/api/v1/opportunities/economics',
        method: 'POST',
        dependencies: ['MOD-OPP-001', 'MOD-ECO-002'],
        notes: 'Planned.',
      },
      {
        name: 'RFP / RFQ Draft Composer',
        description: 'Prepares structured request-for-quotation drafts for human approval.',
        status: 'DESIGNED',
        endpoint: '/api/v1/opportunities/rfq-draft',
        method: 'POST',
        dependencies: ['MOD-OPP-001', 'MOD-GOV-001'],
        notes: 'Planned; never auto-sends.',
      },
      {
        name: 'Duplicate Opportunity Detector',
        description: 'Prevents redundant buyer-supplier pairs across regional brokers.',
        status: 'DESIGNED',
        endpoint: '/api/v1/opportunities/dedup',
        method: 'POST',
        dependencies: ['MOD-OPP-001'],
        notes: 'Planned.',
      },
    ],
  },
  {
    category: 'INVESTORS',
    prefix: 'INV',
    items: [
      {
        name: 'Investor & Capital Entity Profiles',
        description: 'Tracks VC, PE, industrial funds, and strategic corporate investors.',
        status: 'IMPLEMENTED',
        endpoint: '/api/entities?entityType=INVESTOR',
        method: 'GET',
        dependencies: ['MOD-CMP-001'],
        notes: 'Handled via Entity Registry in Foundation 1.0.',
      },
      {
        name: 'Investment Thesis & Mandate Matcher',
        description: 'Matches deep-tech ventures with sector and ticket-size mandates.',
        status: 'DESIGNED',
        endpoint: '/api/v1/investors/match',
        method: 'POST',
        dependencies: ['MOD-INV-001', 'MOD-KGR-001'],
        notes: 'Planned.',
      },
      {
        name: 'Co-Investment Syndicate Registry',
        description: 'Tracks historical co-investment pairs and lead/follow behavior.',
        status: 'DESIGNED',
        endpoint: '/api/v1/investors/syndicates',
        method: 'GET',
        dependencies: ['MOD-INV-001'],
        notes: 'Planned.',
      },
      {
        name: 'Due Diligence Evidence Packager',
        description: 'Bundles provenance-tagged entity and patent evidence for investor review.',
        status: 'DESIGNED',
        endpoint: '/api/v1/investors/dd-pack',
        method: 'POST',
        dependencies: ['MOD-INV-001', 'MOD-DSC-001'],
        notes: 'Planned.',
      },
    ],
  },
  {
    category: 'MARKETPLACE',
    prefix: 'MKT',
    items: [
      {
        name: 'Approved Offer Catalog',
        description: 'Exposes strictly human-approved commercial listings to partner portals.',
        status: 'DESIGNED',
        endpoint: '/api/v1/marketplace/listings',
        method: 'GET',
        dependencies: ['MOD-OPP-001', 'MOD-GOV-001'],
        notes: 'Planned.',
      },
      {
        name: 'Request-to-Quote Intake Bridge',
        description: 'Receives inbound buyer inquiries from external storefront modules.',
        status: 'DESIGNED',
        endpoint: '/api/v1/marketplace/inquiries',
        method: 'POST',
        dependencies: ['MOD-MKT-001'],
        notes: 'Planned.',
      },
      {
        name: 'Verified Supplier Storefront Adapter',
        description: 'Provides read-only verified catalog feeds for external Bolt/Lovable UIs.',
        status: 'DESIGNED',
        endpoint: '/api/v1/marketplace/storefront',
        method: 'GET',
        dependencies: ['MOD-MKT-001', 'MOD-PRD-001'],
        notes: 'Planned.',
      },
      {
        name: 'Escrow & Settlement Readiness Hook',
        description: 'Pre-settlement checklist requiring explicit dual human sign-off.',
        status: 'DESIGNED',
        endpoint: '/api/v1/marketplace/settlement-check',
        method: 'POST',
        dependencies: ['MOD-MKT-001', 'MOD-GOV-001'],
        notes: 'Planned; never auto-pays.',
      },
    ],
  },
  {
    category: 'AI AGENTS',
    prefix: 'AGT',
    items: [
      {
        name: 'Agent Orchestration Sandbox Policy',
        description: 'Defines hard guardrails prohibiting autonomous external contact or payments.',
        status: 'IN_PROGRESS',
        endpoint: '/api/approvals',
        method: 'GET',
        dependencies: ['MOD-GOV-001'],
        notes: 'Policy enforced in Foundation 1.0; agent runtime not yet active.',
      },
      {
        name: 'Research Synthesis Co-Pilot',
        description: 'Summarizes uploaded evidence documents into structured entity proposals.',
        status: 'DESIGNED',
        endpoint: '/api/v1/agents/research-copilot',
        method: 'POST',
        dependencies: ['MOD-AGT-001', 'MOD-DSC-001'],
        notes: 'Planned; requires GEMINI_API_KEY in future release.',
      },
      {
        name: 'Opportunity Triage Assistant',
        description: 'Scores completeness of evidence references before human review.',
        status: 'DESIGNED',
        endpoint: '/api/v1/agents/triage',
        method: 'POST',
        dependencies: ['MOD-AGT-001', 'MOD-OPP-001'],
        notes: 'Planned.',
      },
      {
        name: 'Cross-Language Trade Translator',
        description: 'Translates technical specifications between Czech, English, and German.',
        status: 'DESIGNED',
        endpoint: '/api/v1/agents/translate',
        method: 'POST',
        dependencies: ['MOD-AGT-001'],
        notes: 'Planned.',
      },
      {
        name: 'Anomaly & Provenance Drift Watcher',
        description: 'Flags conflicting entity claims across multiple data sources.',
        status: 'DESIGNED',
        endpoint: '/api/v1/agents/drift',
        method: 'GET',
        dependencies: ['MOD-AGT-001', 'MOD-DSC-001'],
        notes: 'Planned.',
      },
    ],
  },
  {
    category: 'DEAL ROOM',
    prefix: 'DLR',
    items: [
      {
        name: 'Deal Room Workspace Container',
        description: 'Isolated collaboration space opened only after Opportunity Approval.',
        status: 'DESIGNED',
        endpoint: '/api/v1/deal-rooms',
        method: 'POST',
        dependencies: ['MOD-OPP-001', 'MOD-GOV-001'],
        notes: 'Planned.',
      },
      {
        name: 'NDA & Term Sheet Template Vault',
        description: 'Versioned legal templates requiring explicit human signature outside AI.',
        status: 'DESIGNED',
        endpoint: '/api/v1/deal-rooms/templates',
        method: 'GET',
        dependencies: ['MOD-DLR-001'],
        notes: 'Planned; never auto-signs.',
      },
      {
        name: 'Counterparty Document Exchange',
        description: 'Permissioned file sharing with audit-logged downloads.',
        status: 'DESIGNED',
        endpoint: '/api/v1/deal-rooms/documents',
        method: 'POST',
        dependencies: ['MOD-DLR-001', 'MOD-SEC-004'],
        notes: 'Planned.',
      },
      {
        name: 'Negotiation Milestone Tracker',
        description: 'Tracks LOI, technical sign-off, and final commercial closing steps.',
        status: 'DESIGNED',
        endpoint: '/api/v1/deal-rooms/milestones',
        method: 'PATCH',
        dependencies: ['MOD-DLR-001'],
        notes: 'Planned.',
      },
    ],
  },
  {
    category: 'PASS',
    prefix: 'PAS',
    items: [
      {
        name: 'Global Broker Pass Identity Token',
        description: 'Portable credential schema for verified ecosystem participants.',
        status: 'DESIGNED',
        endpoint: '/api/v1/pass/identity',
        method: 'GET',
        dependencies: ['MOD-IDN-001', 'MOD-SEC-002'],
        notes: 'Planned.',
      },
      {
        name: 'Verified Supplier Trust Passport',
        description: 'Summarizes verified registry, ISO, and provenance attestations.',
        status: 'DESIGNED',
        endpoint: '/api/v1/pass/supplier',
        method: 'GET',
        dependencies: ['MOD-PAS-001', 'MOD-CMP-002'],
        notes: 'Planned.',
      },
      {
        name: 'Cross-Platform SSO Bridge',
        description: 'Allows Bolt/Lovable/Macaly satellites to authenticate via World Core Pass.',
        status: 'DESIGNED',
        endpoint: '/api/v1/pass/sso',
        method: 'POST',
        dependencies: ['MOD-PAS-001'],
        notes: 'Planned.',
      },
      {
        name: 'Partner Tier & Quota Ledger',
        description: 'Tracks API usage entitlements across external connected modules.',
        status: 'DESIGNED',
        endpoint: '/api/v1/pass/quotas',
        method: 'GET',
        dependencies: ['MOD-PAS-001'],
        notes: 'Planned.',
      },
    ],
  },
  {
    category: 'GOVERNANCE',
    prefix: 'GOV',
    items: [
      {
        name: 'Human Approval Center',
        description: 'Mandatory human review queue recording reviewer, date, and decision notes.',
        status: 'TESTED',
        endpoint: '/api/approvals',
        method: 'GET/POST',
        dependencies: ['MOD-COR-003', 'MOD-SEC-004'],
        notes: 'Implemented and tested in Foundation 1.0.',
      },
      {
        name: 'External Action Safety Lock',
        description: 'Hard block preventing automated outreach, publishing, signing, or payment.',
        status: 'IMPLEMENTED',
        endpoint: '/api/approvals/gate',
        method: 'POST',
        dependencies: ['MOD-GOV-001'],
        notes: 'Implemented in Foundation 1.0.',
      },
      {
        name: 'Data Provenance & Synthetic Labeling Policy',
        description: 'Enforces explicit VERIFIED / UNVERIFIED / SYNTHETIC classification.',
        status: 'IMPLEMENTED',
        endpoint: '/api/evidence',
        method: 'GET/POST',
        dependencies: ['MOD-DSC-001'],
        notes: 'Implemented in Foundation 1.0.',
      },
      {
        name: 'GDPR & Data Retention Controller',
        description: 'Tracks retention schedules and personal entity erasure workflows.',
        status: 'DESIGNED',
        endpoint: '/api/v1/governance/retention',
        method: 'POST',
        dependencies: ['MOD-GOV-001'],
        notes: 'Planned.',
      },
      {
        name: 'Dual-Control High-Value Sign-Off',
        description: 'Requires two independent human reviewers above value thresholds.',
        status: 'DESIGNED',
        endpoint: '/api/v1/governance/dual-control',
        method: 'POST',
        dependencies: ['MOD-GOV-001'],
        notes: 'Planned.',
      },
    ],
  },
  {
    category: 'AUTOMATION',
    prefix: 'AUT',
    items: [
      {
        name: 'Internal Data Validation Pipeline',
        description: 'Server-side schema validation and URL sanitization on API mutations.',
        status: 'IMPLEMENTED',
        endpoint: '/api/*',
        method: 'ALL',
        dependencies: ['MOD-COR-001'],
        notes: 'Implemented in Foundation 1.0.',
      },
      {
        name: 'Scheduled Digest & Review Queue Notifier',
        description: 'Prepares internal summary digests of pending human approvals.',
        status: 'DESIGNED',
        endpoint: '/api/v1/automation/digests',
        method: 'POST',
        dependencies: ['MOD-GOV-001'],
        notes: 'Planned.',
      },
      {
        name: 'Batch CSV / JSON Import Validator',
        description: 'Validates bulk entity uploads with provenance tagging before commit.',
        status: 'DESIGNED',
        endpoint: '/api/v1/automation/import',
        method: 'POST',
        dependencies: ['MOD-CMP-001'],
        notes: 'Planned.',
      },
      {
        name: 'Dead-Link & Website Reachability Checker',
        description: 'Background check flagging stale source URLs with SSRF protection.',
        status: 'DESIGNED',
        endpoint: '/api/v1/automation/link-check',
        method: 'POST',
        dependencies: ['MOD-DSC-001'],
        notes: 'Planned.',
      },
    ],
  },
  {
    category: 'ANALYTICS',
    prefix: 'ANL',
    items: [
      {
        name: 'Executive Intelligence Dashboard',
        description: 'Real-time SQLite-backed KPIs, module coverage, and audit status.',
        status: 'IMPLEMENTED',
        endpoint: '/api/dashboard',
        method: 'GET',
        dependencies: ['MOD-COR-003'],
        notes: 'Implemented in Foundation 1.0.',
      },
      {
        name: 'Opportunity Conversion Funnel',
        description: 'Tracks progression from DETECTED to QUALIFIED and APPROVED.',
        status: 'IN_PROGRESS',
        endpoint: '/api/dashboard',
        method: 'GET',
        dependencies: ['MOD-OPP-001', 'MOD-ANL-001'],
        notes: 'Stage counts active in Dashboard.',
      },
      {
        name: 'Provenance Quality & Reliability Report',
        description: 'Measures ratio of verified vs unverified vs synthetic records.',
        status: 'DESIGNED',
        endpoint: '/api/v1/analytics/provenance',
        method: 'GET',
        dependencies: ['MOD-DSC-001'],
        notes: 'Planned.',
      },
      {
        name: 'Sector & Country Trade Heatmap',
        description: 'Visualizes geographic concentration of suppliers and buyers.',
        status: 'DESIGNED',
        endpoint: '/api/v1/analytics/geography',
        method: 'GET',
        dependencies: ['MOD-CMP-001', 'MOD-OPP-001'],
        notes: 'Planned.',
      },
      {
        name: 'Module Ecosystem Adoption Telemetry',
        description: 'Tracks API call volume and health of connected external modules.',
        status: 'DESIGNED',
        endpoint: '/api/v1/analytics/modules',
        method: 'GET',
        dependencies: ['MOD-COR-002'],
        notes: 'Planned.',
      },
    ],
  },
];

// Verify we reach exactly 90 modules by padding any remaining planned modules cleanly across categories
function build90Modules() {
  const result: Array<{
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
  }> = [];

  for (const bp of BLUEPRINTS) {
    bp.items.forEach((item, idx) => {
      const seq = String(idx + 1).padStart(3, '0');
      result.push({
        id: `MOD-${bp.prefix}-${seq}`,
        name: item.name,
        category: bp.category,
        description: item.description,
        version:
          item.status === 'IMPLEMENTED' || item.status === 'TESTED' || item.status === 'APPROVED'
            ? '1.0.0'
            : item.status === 'IN_PROGRESS'
            ? '0.5.0-draft'
            : '0.1.0-plan',
        status: item.status,
        dependencies: item.dependencies,
        apiEndpoint: item.endpoint,
        apiMethod: item.method,
        integrationNotes: item.notes,
      });
    });
  }

  // Ensure exact count of 90 planned modules across the 20 categories
  const extraPlanned: Array<{ category: ModuleCategory; prefix: string; name: string; desc: string }> = [
    { category: 'DISCOVERY', prefix: 'DSC', name: 'Exhibition & Trade Fair Indexer', desc: 'Ingests public exhibitor lists from major industrial trade expos.' },
    { category: 'COMPANIES', prefix: 'CMP', name: 'ESG & Sustainability Disclosures', desc: 'Structured carbon footprint and EU CSRD reporting indicators.' },
    { category: 'PRODUCTS', prefix: 'PRD', name: 'Bill-of-Materials Component Linker', desc: 'Maps sub-assemblies to upstream component manufacturers.' },
    { category: 'ECONOMICS', prefix: 'ECO', name: 'Export Credit & Financing Directory', desc: 'Catalogs national export credit agencies and trade finance programs.' },
  ];

  let extraIdx = 0;
  while (result.length < 90 && extraIdx < extraPlanned.length) {
    const item = extraPlanned[extraIdx];
    const existingInCat = result.filter((m) => m.category === item.category).length;
    const seq = String(existingInCat + 1).padStart(3, '0');
    result.push({
      id: `MOD-${item.prefix}-${seq}`,
      name: item.name,
      category: item.category,
      description: item.desc,
      version: '0.1.0-plan',
      status: 'DESIGNED',
      dependencies: ['MOD-COR-002'],
      apiEndpoint: `/api/v1/${item.category.toLowerCase().replace(/\s+/g, '-')}/${seq}`,
      apiMethod: 'GET',
      integrationNotes: 'Planned for future ecosystem expansion.',
    });
    extraIdx++;
  }

  // Ensure every category in MODULE_CATEGORIES is represented
  for (const cat of MODULE_CATEGORIES) {
    if (!result.some((m) => m.category === cat)) {
      result.push({
        id: `MOD-EXT-${String(result.length + 1).padStart(3, '0')}`,
        name: `${cat} Core Adapter`,
        category: cat,
        description: `Planned interface module for ${cat}.`,
        version: '0.1.0-plan',
        status: 'DESIGNED',
        dependencies: ['MOD-COR-001'],
        apiEndpoint: `/api/v1/${cat.toLowerCase().replace(/\s+/g, '-')}`,
        apiMethod: 'GET',
        integrationNotes: 'Planned.',
      });
    }
  }

  return result.slice(0, 90);
}

export function computeAuditHash(payload: {
  id: string;
  actor: string;
  action: string;
  objectType: string;
  objectId: string;
  details: string;
  timestamp: string;
  previousHash: string;
}): string {
  const canonical = JSON.stringify({
    id: payload.id,
    actor: payload.actor,
    action: payload.action,
    objectType: payload.objectType,
    objectId: payload.objectId,
    details: payload.details,
    timestamp: payload.timestamp,
    previousHash: payload.previousHash,
  });
  return crypto.createHash('sha256').update(canonical).digest('hex');
}

export function seedDatabaseIfEmpty(db: DatabaseSync): void {
  const countRow = db.prepare('SELECT COUNT(*) as cnt FROM modules').get() as { cnt: number };
  if (countRow.cnt > 0) {
    return;
  }

  const now = '2026-12-16T09:00:00.000Z';
  const modules = build90Modules();

  const insertModule = db.prepare(`
    INSERT INTO modules (id, name, category, description, version, status, dependencies, api_endpoint, api_method, integration_notes, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  for (const m of modules) {
    insertModule.run(
      m.id,
      m.name,
      m.category,
      m.description,
      m.version,
      m.status,
      JSON.stringify(m.dependencies),
      m.apiEndpoint,
      m.apiMethod,
      m.integrationNotes,
      now,
      now
    );
  }

  // Clearly labelled synthetic demonstration entities
  const syntheticEntities = [
    {
      id: 'ENT-CMP-001',
      name: 'Bohemia Precision Robotics s.r.o. (Demo)',
      entityType: 'COMPANY',
      description: 'Syntetická ukázková strojírenská společnost zaměřená na průmyslovou robotiku a paletizační buňky.',
      country: 'CZ',
      website: 'https://example.invalid/bohemia-robotics',
      tags: ['robotika', 'automatizace', 'Průmysl 4.0', 'syntetická-data'],
      dataSource: 'SYNTHETIC_DEMO_SEED',
      verificationStatus: 'SYNTHETIC',
    },
    {
      id: 'ENT-CMP-002',
      name: 'NordGrid Energy Systems GmbH (Demo)',
      entityType: 'COMPANY',
      description: 'Syntetický evropský integrátor bateriových úložišť a mikrosítí pro průmyslové parky.',
      country: 'DE',
      website: 'https://example.invalid/nordgrid',
      tags: ['energetika', 'BESS', 'mikrosítě', 'syntetická-data'],
      dataSource: 'SYNTHETIC_DEMO_SEED',
      verificationStatus: 'SYNTHETIC',
    },
    {
      id: 'ENT-PRD-001',
      name: 'HexaCell 400kW Modular Inverter (Demo)',
      entityType: 'PRODUCT',
      description: 'Syntetický modulární obousměrný měnič pro průmyslové akumulační stanice.',
      country: 'DE',
      website: 'https://example.invalid/hexacell-400',
      tags: ['měnič', 'energetika', 'hardware', 'syntetická-data'],
      dataSource: 'SYNTHETIC_DEMO_SEED',
      verificationStatus: 'SYNTHETIC',
    },
    {
      id: 'ENT-TCH-001',
      name: 'Solid-State Thermal Balancing Core (Demo)',
      entityType: 'TECHNOLOGY',
      description: 'Syntetická demonstrační technologie pasivního chlazení vysokonapěťových bateriových modulů.',
      country: 'CH',
      website: 'https://example.invalid/thermal-core',
      tags: ['termomanagement', 'baterie', 'R&D', 'syntetická-data'],
      dataSource: 'SYNTHETIC_DEMO_SEED',
      verificationStatus: 'SYNTHETIC',
    },
    {
      id: 'ENT-RES-001',
      name: 'Central European Applied Photonics Lab (Demo)',
      entityType: 'RESEARCH_INSTITUTION',
      description: 'Syntetická výzkumná instituce pro laserovou metrologii a optické senzory.',
      country: 'CZ',
      website: 'https://example.invalid/ceapl',
      tags: ['fotonika', 'výzkum', 'senzory', 'syntetická-data'],
      dataSource: 'SYNTHETIC_DEMO_SEED',
      verificationStatus: 'SYNTHETIC',
    },
    {
      id: 'ENT-INV-001',
      name: 'Danube DeepTech Ventures (Demo)',
      entityType: 'INVESTOR',
      description: 'Syntetický investiční fond zaměřený na evropské B2B průmyslové technologie (Series A/B).',
      country: 'AT',
      website: 'https://example.invalid/danube-ventures',
      tags: ['venture-capital', 'deeptech', 'evropa', 'syntetická-data'],
      dataSource: 'SYNTHETIC_DEMO_SEED',
      verificationStatus: 'SYNTHETIC',
    },
    {
      id: 'ENT-PER-001',
      name: 'Ing. Karel Novotný – Synthetic Architect Profile',
      entityType: 'PERSON',
      description: 'Syntetický profil vedoucího inženýra průmyslové automatizace pro testování znalostního grafu.',
      country: 'CZ',
      website: 'https://example.invalid/profile-novotny',
      tags: ['architekt', 'automatizace', 'syntetická-data'],
      dataSource: 'SYNTHETIC_DEMO_SEED',
      verificationStatus: 'SYNTHETIC',
    },
    {
      id: 'ENT-ORG-001',
      name: 'European Industrial Interoperability Alliance (Demo)',
      entityType: 'ORGANIZATION',
      description: 'Syntetická oborová asociace pro standardizaci datové výměny v dodavatelských řetězcích.',
      country: 'BE',
      website: 'https://example.invalid/eiia',
      tags: ['standardy', 'asociace', 'EU', 'syntetická-data'],
      dataSource: 'SYNTHETIC_DEMO_SEED',
      verificationStatus: 'SYNTHETIC',
    },
  ];

  const insertEntity = db.prepare(`
    INSERT INTO entities (id, name, entity_type, description, country, website, tags, data_source, verification_status, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  for (const e of syntheticEntities) {
    insertEntity.run(
      e.id,
      e.name,
      e.entityType,
      e.description,
      e.country,
      e.website,
      JSON.stringify(e.tags),
      e.dataSource,
      e.verificationStatus,
      now,
      now
    );
  }

  // Relationships connecting synthetic entities
  const relationships = [
    {
      id: 'REL-001',
      sourceEntityId: 'ENT-CMP-002',
      targetEntityId: 'ENT-PRD-001',
      relationshipType: 'PRODUCES',
      description: 'Syntetický vztah: NordGrid vyrábí měnič HexaCell 400kW.',
      confidenceNote: 'Syntetická ukázka pro ověření struktury grafu.',
      verificationStatus: 'SYNTHETIC',
    },
    {
      id: 'REL-002',
      sourceEntityId: 'ENT-CMP-001',
      targetEntityId: 'ENT-PRD-001',
      relationshipType: 'USES',
      description: 'Syntetický vztah: Bohemia Precision Robotics integruje měnič do výrobních linek.',
      confidenceNote: 'Syntetická ukázka.',
      verificationStatus: 'SYNTHETIC',
    },
    {
      id: 'REL-003',
      sourceEntityId: 'ENT-RES-001',
      targetEntityId: 'ENT-TCH-001',
      relationshipType: 'RESEARCHES',
      description: 'Syntetický výzkumný projekt v oblasti termálního řízení.',
      confidenceNote: 'Syntetická ukázka.',
      verificationStatus: 'SYNTHETIC',
    },
    {
      id: 'REL-004',
      sourceEntityId: 'ENT-CMP-002',
      targetEntityId: 'ENT-TCH-001',
      relationshipType: 'DEVELOPS',
      description: 'Aplikovaný vývoj chlazení měničů a bateriových modulů.',
      confidenceNote: 'Syntetická ukázka.',
      verificationStatus: 'SYNTHETIC',
    },
    {
      id: 'REL-005',
      sourceEntityId: 'ENT-INV-001',
      targetEntityId: 'ENT-CMP-001',
      relationshipType: 'INVESTS_IN',
      description: 'Ukázkový minoritní růstový kapitál.',
      confidenceNote: 'Syntetická ukázka.',
      verificationStatus: 'SYNTHETIC',
    },
    {
      id: 'REL-006',
      sourceEntityId: 'ENT-CMP-001',
      targetEntityId: 'ENT-ORG-001',
      relationshipType: 'PARTNERS_WITH',
      description: 'Členství v pracovní skupině pro standardy dodavatelských dat.',
      confidenceNote: 'Syntetická ukázka.',
      verificationStatus: 'SYNTHETIC',
    },
    {
      id: 'REL-007',
      sourceEntityId: 'ENT-PER-001',
      targetEntityId: 'ENT-CMP-001',
      relationshipType: 'OWNS',
      description: 'Syntetický zakladatelský podíl.',
      confidenceNote: 'Syntetická ukázka.',
      verificationStatus: 'SYNTHETIC',
    },
  ];

  const insertRel = db.prepare(`
    INSERT INTO relationships (id, source_entity_id, target_entity_id, relationship_type, description, confidence_note, verification_status, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  for (const r of relationships) {
    insertRel.run(
      r.id,
      r.sourceEntityId,
      r.targetEntityId,
      r.relationshipType,
      r.description,
      r.confidenceNote,
      r.verificationStatus,
      now
    );
  }

  // Evidence records
  const evidenceItems = [
    {
      id: 'EVD-001',
      sourceName: 'Synthetic Corporate Dossier #A104',
      sourceUrl: 'https://example.invalid/dossier/a104',
      dataType: 'TECHNICAL_DATASHEET',
      collectionDate: '2026-12-01',
      reliabilityRating: 3,
      verificationStatus: 'SYNTHETIC',
      relatedEntityId: 'ENT-CMP-002',
      notes: 'Ukázkový záznam důkazu pro simulaci původu dat (syntetická data).',
    },
    {
      id: 'EVD-002',
      sourceName: 'Synthetic Lab Benchmark Summary',
      sourceUrl: 'https://example.invalid/lab/thermal-bench',
      dataType: 'RESEARCH_ABSTRACT',
      collectionDate: '2026-12-05',
      reliabilityRating: 4,
      verificationStatus: 'SYNTHETIC',
      relatedEntityId: 'ENT-TCH-001',
      notes: 'Demonstrační laboratorní zpráva označená jako SYNTHETIC.',
    },
    {
      id: 'EVD-003',
      sourceName: 'Unverified Trade Portal Mention (Demo)',
      sourceUrl: 'https://example.invalid/trade-mention',
      dataType: 'WEB_SIGNAL',
      collectionDate: '2026-12-10',
      reliabilityRating: 2,
      verificationStatus: 'UNVERIFIED',
      relatedEntityId: 'ENT-CMP-001',
      notes: 'Příklad neověřeného signálu čekajícího na lidskou kontrolu.',
    },
  ];

  const insertEvidence = db.prepare(`
    INSERT INTO evidence (id, source_name, source_url, data_type, collection_date, reliability_rating, verification_status, related_entity_id, notes, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  for (const ev of evidenceItems) {
    insertEvidence.run(
      ev.id,
      ev.sourceName,
      ev.sourceUrl,
      ev.dataType,
      ev.collectionDate,
      ev.reliabilityRating,
      ev.verificationStatus,
      ev.relatedEntityId,
      ev.notes,
      now
    );
  }

  // Business Opportunities (synthetic demonstration)
  const opportunities = [
    {
      id: 'OPP-2026-001',
      title: 'Dodávka 12 jednotek HexaCell 400kW pro automatizovaný závod (Demo)',
      description:
        'Syntetická obchodní příležitost: poptávka po záložním bateriovém napájení robotických linek.',
      buyerEntityId: 'ENT-CMP-001',
      supplierEntityId: 'ENT-CMP-002',
      productOrService: 'HexaCell 400kW Modular Inverter (Demo)',
      estimatedValue: 480000,
      currency: 'EUR',
      country: 'CZ',
      status: 'UNDER_REVIEW',
      evidenceIds: ['EVD-001', 'EVD-003'],
      approvalStatus: 'PENDING',
    },
    {
      id: 'OPP-2026-002',
      title: 'Licenční pilotní spolupráce na termálním řízení senzorů (Demo)',
      description:
        'Syntetická příležitost přenosu technologie mezi výzkumným ústavem a průmyslovým integrátorem.',
      buyerEntityId: 'ENT-CMP-002',
      supplierEntityId: 'ENT-RES-001',
      productOrService: 'Solid-State Thermal Balancing Core (Demo)',
      estimatedValue: 165000,
      currency: 'EUR',
      country: 'DE',
      status: 'QUALIFIED',
      evidenceIds: ['EVD-002'],
      approvalStatus: 'PENDING',
    },
  ];

  const insertOpp = db.prepare(`
    INSERT INTO opportunities (id, title, description, buyer_entity_id, supplier_entity_id, product_or_service, estimated_value, currency, country, status, evidence_ids, approval_status, requires_human_approval, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)
  `);

  for (const opp of opportunities) {
    insertOpp.run(
      opp.id,
      opp.title,
      opp.description,
      opp.buyerEntityId,
      opp.supplierEntityId,
      opp.productOrService,
      opp.estimatedValue,
      opp.currency,
      opp.country,
      opp.status,
      JSON.stringify(opp.evidenceIds),
      opp.approvalStatus,
      now,
      now
    );
  }

  // Human Approval records
  const approvals = [
    {
      id: 'APR-2026-001',
      objectType: 'OPPORTUNITY',
      objectId: 'OPP-2026-001',
      title: 'Povolit přípravu nezávazné poptávky pro OPP-2026-001',
      requestedAction: 'PREPARE_RFQ_DRAFT (vyžaduje lidské schválení před jakýmkoli kontaktem)',
      requestedBy: 'system-seed-demo',
      decision: 'PENDING',
      reviewer: null,
      decisionDate: null,
      decisionNotes: '',
    },
    {
      id: 'APR-2026-002',
      objectType: 'OPPORTUNITY',
      objectId: 'OPP-2026-002',
      title: 'Kvalifikace pilotní spolupráce OPP-2026-002 do další fáze',
      requestedAction: 'APPROVE_DEAL_QUALIFICATION',
      requestedBy: 'system-seed-demo',
      decision: 'PENDING',
      reviewer: null,
      decisionDate: null,
      decisionNotes: '',
    },
  ];

  const insertApproval = db.prepare(`
    INSERT INTO approvals (id, object_type, object_id, title, requested_action, requested_by, decision, reviewer, decision_date, decision_notes, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  for (const apr of approvals) {
    insertApproval.run(
      apr.id,
      apr.objectType,
      apr.objectId,
      apr.title,
      apr.requestedAction,
      apr.requestedBy,
      apr.decision,
      apr.reviewer,
      apr.decisionDate,
      apr.decisionNotes,
      now,
      now
    );
  }

  // Initial hash-chained audit events
  const seedAuditEvents = [
    {
      id: 'AUD-0001',
      actor: 'world-core-x-bootstrap',
      action: 'SYSTEM_INITIALIZED',
      objectType: 'CORE',
      objectId: 'WORLD_CORE_X_1_0',
      details: 'Initialized Foundation 1.0 schema and registered 90 planned module definitions.',
      timestamp: now,
    },
    {
      id: 'AUD-0002',
      actor: 'world-core-x-bootstrap',
      action: 'SYNTHETIC_DEMO_SEEDED',
      objectType: 'DATASET',
      objectId: 'SYNTHETIC_SEED_V1',
      details: 'Populated clearly labelled synthetic demonstration entities, relationships, evidence, and opportunities.',
      timestamp: now,
    },
  ];

  const insertAudit = db.prepare(`
    INSERT INTO audit_events (id, actor, action, object_type, object_id, details, timestamp, previous_hash, current_hash)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  let previousHash = '0'.repeat(64);
  for (const ev of seedAuditEvents) {
    const currentHash = computeAuditHash({
      ...ev,
      previousHash,
    });
    insertAudit.run(
      ev.id,
      ev.actor,
      ev.action,
      ev.objectType,
      ev.objectId,
      ev.details,
      ev.timestamp,
      previousHash,
      currentHash
    );
    previousHash = currentHash;
  }
}
