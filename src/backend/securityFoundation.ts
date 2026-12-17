import crypto from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import type { Request } from 'express';
import type { SecurityRole, SecurityStatus } from '../shared/types.ts';

// Runtime-only fallback signing key if SESSION_SECRET is unset in env
const EPHEMERAL_SESSION_SECRET = crypto.randomBytes(32).toString('hex');

function getSessionSecret(): string {
  return process.env.SESSION_SECRET?.trim() || EPHEMERAL_SESSION_SECRET;
}

function hashPasswordScrypt(password: string, salt: string): string {
  return crypto.scryptSync(password, salt, 64).toString('hex');
}

function timingSafeHexEqual(aHex: string, bHex: string): boolean {
  const a = Buffer.from(aHex, 'hex');
  const b = Buffer.from(bHex, 'hex');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export class SecurityFoundationService {
  private readonly db: DatabaseSync;

  constructor(db: DatabaseSync) {
    this.db = db;
  }

  hasEnvPasscode(): boolean {
    return Boolean(process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim().length > 0);
  }

  hasClaimedAdmin(): boolean {
    const row = this.db
      .prepare("SELECT key FROM security_credentials WHERE key = 'ADMIN_BOOTSTRAP'")
      .get() as { key: string } | undefined;
    return Boolean(row);
  }

  claimBootstrapAdmin(password: string, actorLabel = 'admin'): { actor: string } {
    if (this.hasEnvPasscode()) {
      throw new Error('ADMIN_PASSCODE is configured via environment; bootstrap claim is locked.');
    }
    if (this.hasClaimedAdmin()) {
      throw new Error('Administrator account has already been claimed.');
    }
    if (!password || password.length < 8) {
      throw new Error('Administrator password must be at least 8 characters long.');
    }

    const salt = crypto.randomBytes(16).toString('hex');
    const hash = hashPasswordScrypt(password, salt);
    const cleanActor = (actorLabel || 'admin').trim().slice(0, 80);
    const now = new Date().toISOString();

    this.db
      .prepare(
        `INSERT INTO security_credentials (key, value_hash, salt, actor_label, created_at)
         VALUES ('ADMIN_BOOTSTRAP', ?, ?, ?, ?)`
      )
      .run(hash, salt, cleanActor, now);

    return { actor: cleanActor };
  }

  verifyAdminPasscode(password: string): { valid: boolean; actor: string } {
    if (!password) return { valid: false, actor: '' };

    // Configured environment passcode always overrides claimed fallback hash
    const envPasscode = process.env.ADMIN_PASSCODE?.trim();
    if (envPasscode && envPasscode.length > 0) {
      const a = crypto.createHash('sha256').update(password).digest();
      const b = crypto.createHash('sha256').update(envPasscode).digest();
      return {
        valid: crypto.timingSafeEqual(a, b),
        actor: 'env-administrator',
      };
    }

    const row = this.db
      .prepare(
        "SELECT value_hash, salt, actor_label FROM security_credentials WHERE key = 'ADMIN_BOOTSTRAP'"
      )
      .get() as { value_hash: string; salt: string; actor_label: string } | undefined;

    if (!row) {
      return { valid: false, actor: '' };
    }

    const candidateHash = hashPasswordScrypt(password, row.salt);
    return {
      valid: timingSafeHexEqual(candidateHash, row.value_hash),
      actor: row.actor_label,
    };
  }

  issueSessionToken(actor: string, role: SecurityRole): { token: string; expiresAt: string } {
    const rawToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = crypto
      .createHmac('sha256', getSessionSecret())
      .update(rawToken)
      .digest('hex');

    const createdAt = new Date();
    const expiresAt = new Date(createdAt.getTime() + 8 * 60 * 60 * 1000).toISOString();

    this.db
      .prepare(
        `INSERT INTO security_sessions (token_hash, actor, role, expires_at, created_at)
         VALUES (?, ?, ?, ?, ?)`
      )
      .run(tokenHash, actor, role, expiresAt, createdAt.toISOString());

    return { token: rawToken, expiresAt };
  }

  verifySessionFromRequest(req: Request): { authenticated: boolean; actor: string | null; role: SecurityRole | null } {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return { authenticated: false, actor: null, role: null };
    }
    const rawToken = authHeader.slice('Bearer '.length).trim();
    if (!rawToken) {
      return { authenticated: false, actor: null, role: null };
    }

    const tokenHash = crypto
      .createHmac('sha256', getSessionSecret())
      .update(rawToken)
      .digest('hex');

    const row = this.db
      .prepare('SELECT actor, role, expires_at FROM security_sessions WHERE token_hash = ?')
      .get(tokenHash) as { actor: string; role: SecurityRole; expires_at: string } | undefined;

    if (!row) {
      return { authenticated: false, actor: null, role: null };
    }

    if (new Date(row.expires_at).getTime() <= Date.now()) {
      this.db.prepare('DELETE FROM security_sessions WHERE token_hash = ?').run(tokenHash);
      return { authenticated: false, actor: null, role: null };
    }

    return { authenticated: true, actor: row.actor, role: row.role };
  }

  revokeSessionFromRequest(req: Request): void {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) return;
    const rawToken = authHeader.slice('Bearer '.length).trim();
    if (!rawToken) return;

    const tokenHash = crypto
      .createHmac('sha256', getSessionSecret())
      .update(rawToken)
      .digest('hex');
    this.db.prepare('DELETE FROM security_sessions WHERE token_hash = ?').run(tokenHash);
  }

  getSecurityStatus(req: Request): SecurityStatus {
    const session = this.verifySessionFromRequest(req);
    const hasEnv = this.hasEnvPasscode();
    const hasClaimed = this.hasClaimedAdmin();

    return {
      adminConfigured: hasEnv || hasClaimed,
      hasEnvPasscode: hasEnv,
      hasClaimedAdmin: hasClaimed,
      authenticated: session.authenticated,
      currentRole: session.role,
      currentActor: session.actor,
      sessionMode: 'In-memory Bearer Token (HMAC-SHA256 verified on server)',
      capabilities: [
        {
          key: 'NO_HARDCODED_PASSWORD',
          name: 'Zero Hardcoded Passwords / First-Run Claim + ENV Override',
          state: 'IMPLEMENTED',
          description: 'Admin passcode uses process.env.ADMIN_PASSCODE or scrypt-hashed bootstrap claim.',
        },
        {
          key: 'BEARER_SESSIONS',
          name: 'Server-Verified Bearer Sessions',
          state: 'IMPLEMENTED',
          description: 'Tokens are hashed with HMAC-SHA256 on the server and never stored in localStorage.',
        },
        {
          key: 'AUDIT_HASH_CHAIN',
          name: 'SHA-256 Append-Only Audit Chain',
          state: 'IMPLEMENTED',
          description: 'All mutations and decisions link cryptographically via previous/current hashes.',
        },
        {
          key: 'RBAC_ENFORCEMENT',
          name: 'Mandatory RBAC Route Enforcement',
          state: 'PREPARED',
          description: 'Role matrix defined (ADMIN, ANALYST, REVIEWER, AUDITOR, EXTERNAL_MODULE); strict route gating staged for multi-user deployment.',
        },
        {
          key: 'SSO_OIDC',
          name: 'Enterprise OIDC / SSO & External API Keys',
          state: 'PREPARED',
          description: 'Identity federation and scoped external module API keys planned for Phase 2.',
        },
      ],
    };
  }
}
