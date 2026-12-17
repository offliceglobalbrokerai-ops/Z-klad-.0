import { useEffect, useState } from 'react';
import { CheckCircle2, RefreshCw, ShieldAlert } from 'lucide-react';
import { apiClient } from '../api/client.ts';
import { getTranslations } from '../shared/i18n.ts';
import type { AuditEventRecord, AuditVerificationResult, Language } from '../shared/types.ts';

interface AuditLogModuleProps {
  lang: Language;
}

export function AuditLogModule({ lang }: AuditLogModuleProps) {
  const t = getTranslations(lang);
  const [events, setEvents] = useState<AuditEventRecord[]>([]);
  const [verification, setVerification] = useState<AuditVerificationResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [verifying, setVerifying] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadAudit = async () => {
    setLoading(true);
    setError(null);
    try {
      const [evList, ver] = await Promise.all([
        apiClient.listAuditEvents(150),
        apiClient.verifyAuditChain(),
      ]);
      setEvents(evList);
      setVerification(ver);
    } catch (err) {
      setError(err instanceof Error ? err.message : t.common.errorLoading);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadAudit();
  }, []);

  const handleVerify = async () => {
    setVerifying(true);
    setError(null);
    try {
      const result = await apiClient.verifyAuditChain();
      setVerification(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Verification failed');
    } finally {
      setVerifying(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-slate-100">
            {t.audit.title}
          </h1>
          <p className="mt-1 text-sm text-slate-400 max-w-2xl">{t.audit.subtitle}</p>
        </div>

        <button
          type="button"
          onClick={() => void handleVerify()}
          disabled={verifying}
          className="inline-flex items-center gap-2 rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-500 disabled:opacity-50 whitespace-nowrap shrink-0"
        >
          <RefreshCw className={`h-4 w-4 ${verifying ? 'animate-spin' : ''}`} />
          <span>{t.audit.verifyButton}</span>
        </button>
      </div>

      {/* Live Hash-Chain Verification Status */}
      {verification && (
        <div
          className={`rounded-lg border px-5 py-4 ${
            verification.valid
              ? 'border-emerald-500/30 bg-emerald-950/15'
              : 'border-rose-500/40 bg-rose-950/20'
          }`}
        >
          <div className="flex items-center gap-2.5 text-sm font-medium">
            {verification.valid ? (
              <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
            ) : (
              <ShieldAlert className="h-4 w-4 text-rose-400 shrink-0" />
            )}
            <span className={verification.valid ? 'text-emerald-300' : 'text-rose-300'}>
              {verification.message}
            </span>
          </div>
          <div className="mt-1 font-mono text-xs tabular-nums text-slate-400">
            Checked {verification.checkedEvents} / {verification.totalEvents} events
          </div>
        </div>
      )}

      {/* Honest Immutability Limitation Notice */}
      <div className="rounded-lg border border-slate-800 bg-[#0B1221] px-5 py-4 text-xs leading-relaxed text-slate-300">
        <div className="font-semibold text-slate-100">{t.audit.immutabilityWarningTitle}</div>
        <p className="mt-1 text-slate-400">{t.audit.immutabilityWarningBody}</p>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-500/30 bg-rose-950/20 px-4 py-3 text-sm text-rose-200">
          {error}
        </div>
      )}

      {/* Append-Only Audit Table */}
      <div className="overflow-hidden rounded-lg border border-slate-800/90 bg-[#0B1221]">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-800 text-xs text-slate-400">
              <tr>
                <th className="px-4 py-3 font-medium">{t.audit.seq}</th>
                <th className="px-4 py-3 font-medium">{t.audit.eventId}</th>
                <th className="px-4 py-3 font-medium">{t.audit.actor}</th>
                <th className="px-4 py-3 font-medium">{t.audit.action}</th>
                <th className="px-4 py-3 font-medium">
                  {t.audit.objectType} / {t.audit.objectId}
                </th>
                <th className="px-4 py-3 font-medium">{t.audit.timestamp}</th>
                <th className="px-4 py-3 font-medium">{t.audit.previousHash}</th>
                <th className="px-4 py-3 font-medium">{t.audit.currentHash}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {loading ? (
                <tr>
                  <td colSpan={8} className="px-6 py-10 text-center text-sm text-slate-400">
                    {t.common.loading}
                  </td>
                </tr>
              ) : events.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-6 py-10 text-center text-sm text-slate-400">
                    {t.common.empty}
                  </td>
                </tr>
              ) : (
                events.map((ev) => (
                  <tr key={ev.id} className="hover:bg-slate-800/35">
                    <td className="px-4 py-3 font-mono text-xs tabular-nums text-slate-400 whitespace-nowrap">
                      #{ev.seq}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-300 whitespace-nowrap">
                      {ev.id}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-200 whitespace-nowrap">
                      {ev.actor}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-mono text-xs text-cyan-300">{ev.action}</div>
                      {ev.details && (
                        <div className="mt-0.5 text-xs text-slate-400 max-w-md">{ev.details}</div>
                      )}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-300 whitespace-nowrap">
                      {ev.objectType} · {ev.objectId}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs tabular-nums text-slate-400 whitespace-nowrap">
                      {ev.timestamp.replace('T', ' ').slice(0, 19)}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-500 whitespace-nowrap">
                      {ev.previousHash.slice(0, 10)}…
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-emerald-400/85 whitespace-nowrap">
                      {ev.currentHash.slice(0, 10)}…
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
