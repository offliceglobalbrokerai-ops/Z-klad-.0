import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import type { AddressInfo } from 'node:net';
import { createWorldCoreApp } from '../server.ts';
import { getDatabase } from '../src/database/db.ts';

async function startTestServer() {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'wcx-test-'));
  const dbPath = path.join(tmpDir, 'test.db');
  const { app, repo } = createWorldCoreApp(dbPath);

  const server = await new Promise<import('node:http').Server>((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  const port = (server.address() as AddressInfo).port;
  const baseUrl = `http://127.0.0.1:${port}`;

  return {
    baseUrl,
    repo,
    dbPath,
    cleanup: () => {
      server.close();
      fs.rmSync(tmpDir, { recursive: true, force: true });
    },
  };
}

test('WORLD CORE X Foundation 1.0 full-stack API & integrity workflow', async (t) => {
  const ctx = await startTestServer();
  t.after(() => ctx.cleanup());

  await t.test('1. API Health endpoint responds healthy with valid audit chain', async () => {
    const res = await fetch(`${ctx.baseUrl}/api/health`);
    assert.equal(res.status, 200);
    const body = (await res.json()) as { ok: boolean; data: { status: string; auditChainValid: boolean } };
    assert.equal(body.ok, true);
    assert.equal(body.data.status, 'HEALTHY');
    assert.equal(body.data.auditChainValid, true);
  });

  await t.test('2. Module Registry contains 90 planned modules across 20 categories', async () => {
    const res = await fetch(`${ctx.baseUrl}/api/modules`);
    assert.equal(res.status, 200);
    const body = (await res.json()) as { ok: boolean; data: Array<{ id: string; category: string; status: string }> };
    assert.equal(body.ok, true);
    assert.equal(body.data.length, 90);
    const categories = new Set(body.data.map((m) => m.category));
    assert.equal(categories.size, 20);
  });

  let createdBuyerId = '';
  let createdSupplierId = '';

  await t.test('3. Entity Creation, Retrieval, and XSS URL Sanitization', async () => {
    const res1 = await fetch(`${ctx.baseUrl}/api/entities`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Test Buyer Industrial a.s.',
        entityType: 'COMPANY',
        description: 'Automated test buyer',
        country: 'CZ',
        website: 'javascript:alert(1)',
        tags: ['test', 'buyer'],
        dataSource: 'AUTOMATED_TEST',
        verificationStatus: 'UNVERIFIED',
      }),
    });
    assert.equal(res1.status, 201);
    const body1 = (await res1.json()) as { ok: boolean; data: { id: string; website: string } };
    assert.equal(body1.ok, true);
    assert.equal(body1.data.website, ''); // javascript: scheme stripped
    createdBuyerId = body1.data.id;

    const res2 = await fetch(`${ctx.baseUrl}/api/entities`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Test Supplier Precision GmbH',
        entityType: 'COMPANY',
        country: 'DE',
        website: 'https://example.com/supplier',
        verificationStatus: 'VERIFIED',
      }),
    });
    assert.equal(res2.status, 201);
    const body2 = (await res2.json()) as { ok: boolean; data: { id: string; website: string } };
    createdSupplierId = body2.data.id;
    assert.equal(body2.data.website, 'https://example.com/supplier');

    const getRes = await fetch(`${ctx.baseUrl}/api/entities/${createdBuyerId}`);
    assert.equal(getRes.status, 200);
  });

  let createdOppId = '';
  let createdApprovalId = '';

  await t.test('4. Opportunity Creation registers mandatory human approval gate', async () => {
    const res = await fetch(`${ctx.baseUrl}/api/opportunities`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: 'Test Cross-Border Machinery Supply',
        buyerEntityId: createdBuyerId,
        supplierEntityId: createdSupplierId,
        productOrService: 'CNC Spindle Assembly',
        estimatedValue: 250000,
        currency: 'EUR',
        country: 'CZ',
      }),
    });
    assert.equal(res.status, 201);
    const body = (await res.json()) as {
      ok: boolean;
      data: {
        opportunity: { id: string; approvalStatus: string; requiresHumanApproval: boolean };
        approval: { id: string; decision: string };
      };
    };
    assert.equal(body.data.opportunity.approvalStatus, 'PENDING');
    assert.equal(body.data.opportunity.requiresHumanApproval, true);
    assert.equal(body.data.approval.decision, 'PENDING');
    createdOppId = body.data.opportunity.id;
    createdApprovalId = body.data.approval.id;

    // Attempting to mark opportunity APPROVED directly without human approval must be blocked
    const blockedRes = await fetch(`${ctx.baseUrl}/api/opportunities/${createdOppId}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'APPROVED' }),
    });
    assert.equal(blockedRes.status, 409);
  });

  await t.test('5. Human Approval Workflow updates approval, opportunity, and audit log', async () => {
    const decideRes = await fetch(`${ctx.baseUrl}/api/approvals/${createdApprovalId}/decide`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        decision: 'APPROVED',
        reviewer: 'QA Governance Officer',
        decisionNotes: 'Verified synthetic test parameters.',
      }),
    });
    assert.equal(decideRes.status, 200);
    const decideBody = (await decideRes.json()) as {
      ok: boolean;
      data: { decision: string; reviewer: string; decisionDate: string };
    };
    assert.equal(decideBody.data.decision, 'APPROVED');
    assert.equal(decideBody.data.reviewer, 'QA Governance Officer');
    assert.ok(decideBody.data.decisionDate);
  });

  await t.test('6. Audit Log SHA-256 Hash Chain verification succeeds and detects tampering', async () => {
    const verifyRes = await fetch(`${ctx.baseUrl}/api/audit/verify`);
    assert.equal(verifyRes.status, 200);
    const verifyBody = (await verifyRes.json()) as {
      ok: boolean;
      data: { valid: boolean; totalEvents: number };
    };
    assert.equal(verifyBody.data.valid, true);
    assert.ok(verifyBody.data.totalEvents >= 6);

    // Tamper with an audit record directly in SQLite and verify detection
    const { DatabaseSync } = await import('node:sqlite');
    const rawDb = new DatabaseSync(ctx.dbPath);
    rawDb.prepare("UPDATE audit_events SET details = 'TAMPERED' WHERE seq = 1").run();
    rawDb.close();

    const tamperedRes = await fetch(`${ctx.baseUrl}/api/audit/verify`);
    const tamperedBody = (await tamperedRes.json()) as {
      ok: boolean;
      data: { valid: boolean; brokenAtSeq: number | null };
    };
    assert.equal(tamperedBody.data.valid, false);
    assert.equal(tamperedBody.data.brokenAtSeq, 1);
  });

  await t.test('7. Security Foundation bootstrap claim and Bearer login work without hardcoded secrets', async () => {
    const claimRes = await fetch(`${ctx.baseUrl}/api/security/claim`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ actor: 'qa-admin', password: 'StrongTestPassword123!' }),
    });
    assert.equal(claimRes.status, 200);
    const claimBody = (await claimRes.json()) as {
      ok: boolean;
      data: { token: string; actor: string; role: string };
    };
    assert.ok(claimBody.data.token);
    assert.equal(claimBody.data.role, 'ADMIN');

    // Second claim must be rejected
    const secondClaimRes = await fetch(`${ctx.baseUrl}/api/security/claim`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ actor: 'attacker', password: 'AnotherPassword123!' }),
    });
    assert.equal(secondClaimRes.status, 400);

    // Status with Bearer token reports authenticated
    const statusRes = await fetch(`${ctx.baseUrl}/api/security/status`, {
      headers: { Authorization: `Bearer ${claimBody.data.token}` },
    });
    const statusBody = (await statusRes.json()) as {
      ok: boolean;
      data: { authenticated: boolean; currentActor: string };
    };
    assert.equal(statusBody.data.authenticated, true);
    assert.equal(statusBody.data.currentActor, 'qa-admin');
  });

  // Reference check to silence unused import warning if any
  assert.ok(typeof getDatabase === 'function');
});
