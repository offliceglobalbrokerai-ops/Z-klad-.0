import { useEffect, useState } from 'react';
import { CheckCircle2, KeyRound, Lock, LogOut, ShieldCheck } from 'lucide-react';
import { apiClient, setAuthSession } from '../api/client.ts';
import { getTranslations } from '../shared/i18n.ts';
import { SECURITY_ROLES, type Language, type SecurityRole, type SecurityStatus } from '../shared/types.ts';

interface SecurityFoundationModuleProps {
  lang: Language;
  onDataChanged: () => void;
}

const ROLE_MATRIX: Array<{
  role: SecurityRole;
  readEntities: boolean;
  mutateEntities: boolean;
  approveDecisions: boolean;
  verifyAudit: boolean;
  manageSecurity: boolean;
}> = [
  {
    role: 'ADMIN',
    readEntities: true,
    mutateEntities: true,
    approveDecisions: true,
    verifyAudit: true,
    manageSecurity: true,
  },
  {
    role: 'ANALYST',
    readEntities: true,
    mutateEntities: true,
    approveDecisions: false,
    verifyAudit: true,
    manageSecurity: false,
  },
  {
    role: 'REVIEWER',
    readEntities: true,
    mutateEntities: false,
    approveDecisions: true,
    verifyAudit: true,
    manageSecurity: false,
  },
  {
    role: 'AUDITOR',
    readEntities: true,
    mutateEntities: false,
    approveDecisions: false,
    verifyAudit: true,
    manageSecurity: false,
  },
  {
    role: 'EXTERNAL_MODULE',
    readEntities: true,
    mutateEntities: false,
    approveDecisions: false,
    verifyAudit: false,
    manageSecurity: false,
  },
];

export function SecurityFoundationModule({ lang, onDataChanged }: SecurityFoundationModuleProps) {
  const t = getTranslations(lang);
  const [status, setStatus] = useState<SecurityStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const [actor, setActor] = useState('admin');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadStatus = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiClient.getSecurityStatus();
      setStatus(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : t.common.errorLoading);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadStatus();
  }, []);

  const handleClaim = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setSuccessMsg(null);
    try {
      const res = await apiClient.claimAdmin({ actor, password });
      setAuthSession(res.token, res.actor);
      setPassword('');
      setSuccessMsg(`Administrator session started for ${res.actor} (in-memory Bearer token).`);
      await loadStatus();
      onDataChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Claim failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setSuccessMsg(null);
    try {
      const res = await apiClient.loginAdmin({ actor, password });
      setAuthSession(res.token, res.actor);
      setPassword('');
      setSuccessMsg(`Signed in as ${res.actor} (${res.role}).`);
      await loadStatus();
      onDataChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogout = async () => {
    setSubmitting(true);
    try {
      await apiClient.logoutAdmin();
      setAuthSession(null, 'foundation-operator');
      setSuccessMsg('Session cleared from server and browser memory.');
      await loadStatus();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold tracking-tight text-slate-100">
          {t.security.title}
        </h1>
        <p className="mt-1 text-sm text-slate-400 max-w-3xl">{t.security.subtitle}</p>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-500/30 bg-rose-950/20 px-4 py-3 text-sm text-rose-200">
          {error}
        </div>
      )}

      {successMsg && (
        <div className="rounded-lg border border-emerald-500/30 bg-emerald-950/20 px-4 py-3 text-sm text-emerald-200 flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Auth / First-Run Admin Claim Panel */}
      {!loading && status && (
        <section className="rounded-lg border border-slate-800/90 bg-[#0B1221] p-6">
          <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                {status.authenticated ? (
                  <ShieldCheck className="h-4 w-4 text-emerald-400" />
                ) : (
                  <KeyRound className="h-4 w-4 text-cyan-400" />
                )}
                <h2 className="font-display text-base font-semibold text-slate-100">
                  {!status.adminConfigured ? t.security.claimTitle : t.security.loginTitle}
                </h2>
              </div>
              <p className="text-xs text-slate-400 max-w-2xl">
                {!status.adminConfigured ? t.security.claimDescription : t.security.loginDescription}
              </p>
              <div className="pt-2 font-mono text-xs text-slate-300">
                Mode: {status.sessionMode} ·{' '}
                {status.authenticated
                  ? `Active: ${status.currentActor} (${status.currentRole})`
                  : 'Unauthenticated preview operator'}
              </div>
            </div>

            {status.authenticated && (
              <button
                type="button"
                onClick={() => void handleLogout()}
                disabled={submitting}
                className="inline-flex items-center gap-2 rounded-md border border-slate-700 px-3.5 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800 whitespace-nowrap"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>{t.security.logoutButton}</span>
              </button>
            )}
          </div>

          {!status.authenticated && (
            <form
              onSubmit={!status.adminConfigured ? handleClaim : handleLogin}
              className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3 border-t border-slate-800 pt-5"
            >
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  {t.security.actorLabel}
                </label>
                <input
                  required
                  type="text"
                  value={actor}
                  onChange={(e) => setActor(e.target.value)}
                  className="w-full rounded-md border border-slate-700 bg-[#060B16] px-3 py-2 text-sm text-slate-100"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  {t.security.passcodeLabel}
                </label>
                <input
                  required
                  minLength={8}
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min. 8 chars"
                  className="w-full rounded-md border border-slate-700 bg-[#060B16] px-3 py-2 text-sm text-slate-100"
                />
              </div>

              <div className="flex items-end">
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-500 disabled:opacity-50"
                >
                  {!status.adminConfigured ? t.security.claimButton : t.security.loginButton}
                </button>
              </div>
            </form>
          )}
        </section>
      )}

      {/* Implemented vs Prepared Capabilities */}
      {status && (
        <section className="rounded-lg border border-slate-800/90 bg-[#0B1221] p-6">
          <h2 className="font-display text-base font-semibold text-slate-100 mb-4">
            {t.security.capabilitiesTitle}
          </h2>
          <div className="divide-y divide-slate-800/70">
            {status.capabilities.map((cap) => (
              <div
                key={cap.key}
                className="flex flex-col gap-2 py-3.5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <div className="text-sm font-medium text-slate-100">{cap.name}</div>
                  <div className="text-xs text-slate-400 mt-0.5">{cap.description}</div>
                </div>
                <div className="shrink-0">
                  {cap.state === 'IMPLEMENTED' ? (
                    <span className="font-mono text-xs font-medium text-emerald-400">
                      {t.security.implementedLabel}
                    </span>
                  ) : (
                    <span className="font-mono text-xs font-medium text-amber-400 inline-flex items-center gap-1.5">
                      <Lock className="h-3.5 w-3.5" />
                      <span>{t.security.preparedLabel}</span>
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Prepared RBAC Matrix */}
      <section className="overflow-hidden rounded-lg border border-slate-800/90 bg-[#0B1221]">
        <div className="border-b border-slate-800 px-6 py-4">
          <h2 className="font-display text-base font-semibold text-slate-100">
            {t.security.roleMatrixTitle}
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-800 text-xs text-slate-400">
              <tr>
                <th className="px-6 py-3 font-medium">Role ({SECURITY_ROLES.length})</th>
                <th className="px-4 py-3 font-medium">Read Registry</th>
                <th className="px-4 py-3 font-medium">Create / Edit Entities</th>
                <th className="px-4 py-3 font-medium">Human Approvals</th>
                <th className="px-4 py-3 font-medium">Audit Verification</th>
                <th className="px-6 py-3 font-medium">Security Admin</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {ROLE_MATRIX.map((row) => (
                <tr key={row.role} className="hover:bg-slate-800/35">
                  <td className="px-6 py-3 font-mono text-xs font-medium text-cyan-300">
                    {row.role}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-300">
                    {row.readEntities ? t.common.yes : t.common.no}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-300">
                    {row.mutateEntities ? t.common.yes : t.common.no}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-300">
                    {row.approveDecisions ? t.common.yes : t.common.no}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-300">
                    {row.verifyAudit ? t.common.yes : t.common.no}
                  </td>
                  <td className="px-6 py-3 text-xs text-slate-300">
                    {row.manageSecurity ? t.common.yes : t.common.no}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
