import { useEffect, useState } from 'react';
import { Check, X } from 'lucide-react';
import { apiClient } from '../api/client.ts';
import { Modal } from '../components/Modal.tsx';
import { ApprovalDecisionLabel } from '../components/StatusText.tsx';
import { getTranslations } from '../shared/i18n.ts';
import type { ApprovalRecord, Language } from '../shared/types.ts';

interface ApprovalCenterModuleProps {
  lang: Language;
  onDataChanged: () => void;
}

export function ApprovalCenterModule({ lang, onDataChanged }: ApprovalCenterModuleProps) {
  const t = getTranslations(lang);
  const [approvals, setApprovals] = useState<ApprovalRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<'PENDING' | 'APPROVED' | 'REJECTED' | 'ALL'>('PENDING');

  const [reviewing, setReviewing] = useState<ApprovalRecord | null>(null);
  const [decision, setDecision] = useState<'APPROVED' | 'REJECTED'>('APPROVED');
  const [reviewer, setReviewer] = useState('Human Governance Reviewer');
  const [decisionNotes, setDecisionNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadApprovals = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiClient.listApprovals(tab);
      setApprovals(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : t.common.errorLoading);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadApprovals();
  }, [tab]);

  const openDecisionModal = (item: ApprovalRecord, targetDecision: 'APPROVED' | 'REJECTED') => {
    setReviewing(item);
    setDecision(targetDecision);
    setDecisionNotes('');
  };

  const handleDecisionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewing) return;
    setSubmitting(true);
    setError(null);
    try {
      await apiClient.decideApproval(reviewing.id, {
        decision,
        reviewer,
        decisionNotes,
      });
      setReviewing(null);
      await loadApprovals();
      onDataChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Decision recording failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold tracking-tight text-slate-100">
          {t.approvals.title}
        </h1>
        <p className="mt-1 text-sm text-slate-400 max-w-3xl">{t.approvals.subtitle}</p>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            { key: 'PENDING', label: t.approvals.pendingTab },
            { key: 'APPROVED', label: t.approvals.approvedTab },
            { key: 'REJECTED', label: t.approvals.rejectedTab },
            { key: 'ALL', label: t.approvals.allTab },
          ] as const
        ).map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setTab(item.key)}
            className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              tab === item.key
                ? 'bg-blue-600 text-white'
                : 'border border-slate-800 bg-[#0B1221] text-slate-300 hover:text-slate-100'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {error && (
        <div className="rounded-lg border border-rose-500/30 bg-rose-950/20 px-4 py-3 text-sm text-rose-200">
          {error}
        </div>
      )}

      <div className="overflow-hidden rounded-lg border border-slate-800/90 bg-[#0B1221]">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-800 text-xs text-slate-400">
              <tr>
                <th className="px-5 py-3 font-medium">ID</th>
                <th className="px-4 py-3 font-medium">{t.common.name}</th>
                <th className="px-4 py-3 font-medium">{t.approvals.requestedAction}</th>
                <th className="px-4 py-3 font-medium">{t.common.status}</th>
                <th className="px-4 py-3 font-medium">{t.approvals.reviewer}</th>
                <th className="px-4 py-3 font-medium">{t.approvals.decisionDate}</th>
                <th className="px-5 py-3 font-medium text-right">{t.common.actions}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-6 py-10 text-center text-sm text-slate-400">
                    {t.common.loading}
                  </td>
                </tr>
              ) : approvals.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-10 text-center text-sm text-slate-400">
                    {t.common.empty}
                  </td>
                </tr>
              ) : (
                approvals.map((apr) => (
                  <tr key={apr.id} className="hover:bg-slate-800/35">
                    <td className="px-5 py-3 font-mono text-xs text-slate-400 whitespace-nowrap">
                      {apr.id}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-100">{apr.title}</div>
                      <div className="font-mono text-[11px] text-slate-500 mt-0.5">
                        {apr.objectType} · {apr.objectId}
                      </div>
                      {apr.decisionNotes && (
                        <div className="mt-1 text-xs text-slate-400">{apr.decisionNotes}</div>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-300">{apr.requestedAction}</td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <ApprovalDecisionLabel
                        decision={apr.decision}
                        label={t.enums.APPROVAL[apr.decision]}
                      />
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-300 whitespace-nowrap">
                      {apr.reviewer || '—'}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs tabular-nums text-slate-400 whitespace-nowrap">
                      {apr.decisionDate ? apr.decisionDate.slice(0, 10) : '—'}
                    </td>
                    <td className="px-5 py-3 text-right whitespace-nowrap">
                      {apr.decision === 'PENDING' ? (
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openDecisionModal(apr, 'APPROVED')}
                            className="inline-flex items-center gap-1 rounded bg-emerald-600/20 border border-emerald-500/40 px-2.5 py-1 text-xs font-medium text-emerald-300 hover:bg-emerald-600/30"
                          >
                            <Check className="h-3.5 w-3.5" />
                            <span>{t.approvals.approveAction}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => openDecisionModal(apr, 'REJECTED')}
                            className="inline-flex items-center gap-1 rounded bg-rose-600/20 border border-rose-500/40 px-2.5 py-1 text-xs font-medium text-rose-300 hover:bg-rose-600/30"
                          >
                            <X className="h-3.5 w-3.5" />
                            <span>{t.approvals.rejectAction}</span>
                          </button>
                        </div>
                      ) : (
                        <span className="text-xs text-slate-500">Recorded</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Record Human Decision Modal */}
      <Modal
        open={Boolean(reviewing)}
        title={reviewing ? `${reviewing.id} · ${reviewing.title}` : ''}
        onClose={() => setReviewing(null)}
      >
        {reviewing && (
          <form onSubmit={handleDecisionSubmit} className="space-y-4">
            <div className="text-xs text-slate-400">
              {t.approvals.requestedAction}:{' '}
              <span className="text-slate-200">{reviewing.requestedAction}</span>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                {t.common.status}
              </label>
              <select
                value={decision}
                onChange={(e) => setDecision(e.target.value as 'APPROVED' | 'REJECTED')}
                className="w-full rounded-md border border-slate-700 bg-[#060B16] px-3 py-2 text-sm text-slate-100"
              >
                <option value="APPROVED">{t.approvals.approveAction}</option>
                <option value="REJECTED">{t.approvals.rejectAction}</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                {t.approvals.reviewer} *
              </label>
              <input
                required
                type="text"
                value={reviewer}
                onChange={(e) => setReviewer(e.target.value)}
                className="w-full rounded-md border border-slate-700 bg-[#060B16] px-3 py-2 text-sm text-slate-100"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                {t.approvals.decisionNotes}
              </label>
              <textarea
                rows={3}
                value={decisionNotes}
                onChange={(e) => setDecisionNotes(e.target.value)}
                className="w-full rounded-md border border-slate-700 bg-[#060B16] px-3 py-2 text-sm text-slate-100"
              />
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setReviewing(null)}
                className="rounded-md border border-slate-700 px-4 py-2 text-sm text-slate-300 hover:bg-slate-800"
              >
                {t.common.cancel}
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-500 disabled:opacity-50"
              >
                {t.approvals.submitDecision}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
