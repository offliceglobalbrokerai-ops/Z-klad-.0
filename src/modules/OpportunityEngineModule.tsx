import { useEffect, useState } from 'react';
import { Plus, ShieldAlert } from 'lucide-react';
import { apiClient } from '../api/client.ts';
import { Modal } from '../components/Modal.tsx';
import { ApprovalDecisionLabel, OpportunityStatusLabel } from '../components/StatusText.tsx';
import { getTranslations } from '../shared/i18n.ts';
import {
  OPPORTUNITY_STATUSES,
  type EntityRecord,
  type EvidenceRecord,
  type Language,
  type OpportunityRecord,
  type OpportunityStatus,
} from '../shared/types.ts';

interface OpportunityEngineModuleProps {
  lang: Language;
  onDataChanged: () => void;
  onGoToApprovals: () => void;
}

export function OpportunityEngineModule({
  lang,
  onDataChanged,
  onGoToApprovals,
}: OpportunityEngineModuleProps) {
  const t = getTranslations(lang);
  const [opportunities, setOpportunities] = useState<OpportunityRecord[]>([]);
  const [entities, setEntities] = useState<EntityRecord[]>([]);
  const [evidence, setEvidence] = useState<EvidenceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [modalOpen, setModalOpen] = useState(false);

  const [form, setForm] = useState({
    title: '',
    description: '',
    buyerEntityId: '',
    supplierEntityId: '',
    productOrService: '',
    estimatedValue: 100000,
    currency: 'EUR',
    country: 'CZ',
    status: 'DETECTED' as OpportunityStatus,
    evidenceIds: [] as string[],
  });

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [opps, ents, evs] = await Promise.all([
        apiClient.listOpportunities({ status: statusFilter }),
        apiClient.listEntities(),
        apiClient.listEvidence(),
      ]);
      setOpportunities(opps);
      setEntities(ents);
      setEvidence(evs);
      if (ents.length >= 2 && !form.buyerEntityId) {
        setForm((prev) => ({
          ...prev,
          buyerEntityId: ents[0].id,
          supplierEntityId: ents[1].id,
        }));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : t.common.errorLoading);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, [statusFilter]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await apiClient.createOpportunity(form);
      setModalOpen(false);
      setForm((prev) => ({
        ...prev,
        title: '',
        description: '',
        productOrService: '',
        evidenceIds: [],
      }));
      await loadData();
      onDataChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create opportunity');
    }
  };

  const handleStatusChange = async (oppId: string, nextStatus: OpportunityStatus) => {
    setError(null);
    try {
      await apiClient.updateOpportunityStatus(oppId, nextStatus);
      await loadData();
      onDataChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Status update blocked');
    }
  };

  const toggleEvidence = (evId: string) => {
    setForm((prev) => ({
      ...prev,
      evidenceIds: prev.evidenceIds.includes(evId)
        ? prev.evidenceIds.filter((id) => id !== evId)
        : [...prev.evidenceIds, evId],
    }));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-slate-100">
            {t.opportunities.title}
          </h1>
          <p className="mt-1 text-sm text-slate-400 max-w-2xl">{t.opportunities.subtitle}</p>
        </div>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-2 rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-500 whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4" />
          <span>{t.opportunities.addOpportunity}</span>
        </button>
      </div>

      {/* Explicit Human-Approval Gate Notice */}
      <div className="rounded-lg border border-amber-500/30 bg-[#141218] px-4 py-3 text-xs text-amber-200/90 flex items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <ShieldAlert className="h-4 w-4 text-amber-400 shrink-0 mt-0.5" />
          <span>{t.humanApprovalNotice}</span>
        </div>
        <button
          type="button"
          onClick={onGoToApprovals}
          className="font-medium text-cyan-400 hover:text-cyan-300 whitespace-nowrap shrink-0"
        >
          {t.nav.approvals}
        </button>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center gap-2">
        {(['ALL', ...OPPORTUNITY_STATUSES] as const).map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setStatusFilter(st)}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              statusFilter === st
                ? 'bg-blue-600 text-white'
                : 'border border-slate-800 bg-[#0B1221] text-slate-300 hover:text-slate-100'
            }`}
          >
            {st === 'ALL' ? t.common.filterAll : t.enums.OPPORTUNITY_STATUS[st]}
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
                <th className="px-5 py-3 font-medium">{t.opportunities.opportunityId}</th>
                <th className="px-4 py-3 font-medium">{t.common.name}</th>
                <th className="px-4 py-3 font-medium">
                  {t.opportunities.buyer} / {t.opportunities.supplier}
                </th>
                <th className="px-4 py-3 font-medium text-right">
                  {t.opportunities.estimatedValue}
                </th>
                <th className="px-4 py-3 font-medium">{t.common.status}</th>
                <th className="px-4 py-3 font-medium">{t.opportunities.approvalStatus}</th>
                <th className="px-5 py-3 font-medium">{t.opportunities.evidenceRefs}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-6 py-10 text-center text-sm text-slate-400">
                    {t.common.loading}
                  </td>
                </tr>
              ) : opportunities.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-10 text-center text-sm text-slate-400">
                    {t.common.empty}
                  </td>
                </tr>
              ) : (
                opportunities.map((opp) => (
                  <tr key={opp.id} className="hover:bg-slate-800/35">
                    <td className="px-5 py-3 font-mono text-xs text-slate-400 whitespace-nowrap">
                      {opp.id}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-100">{opp.title}</div>
                      <div className="text-xs text-slate-400 mt-0.5">{opp.productOrService}</div>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-300">
                      <div>
                        <span className="text-slate-500">B:</span> {opp.buyerName}
                      </div>
                      <div>
                        <span className="text-slate-500">S:</span> {opp.supplierName}
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs tabular-nums text-slate-100 text-right whitespace-nowrap">
                      {opp.estimatedValue.toLocaleString()} {opp.currency}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <OpportunityStatusLabel
                          status={opp.status}
                          label={t.enums.OPPORTUNITY_STATUS[opp.status]}
                        />
                        <select
                          aria-label={`Change status for ${opp.id}`}
                          value={opp.status}
                          onChange={(e) =>
                            void handleStatusChange(opp.id, e.target.value as OpportunityStatus)
                          }
                          className="rounded border border-slate-800 bg-[#060B16] px-1.5 py-0.5 text-[11px] text-slate-300"
                        >
                          {OPPORTUNITY_STATUSES.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                      </div>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <ApprovalDecisionLabel
                        decision={opp.approvalStatus}
                        label={t.enums.APPROVAL[opp.approvalStatus]}
                      />
                    </td>
                    <td className="px-5 py-3 font-mono text-xs text-slate-400 whitespace-nowrap">
                      {opp.evidenceIds.length > 0 ? opp.evidenceIds.join(', ') : '—'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Opportunity Modal */}
      <Modal
        open={modalOpen}
        title={t.opportunities.addOpportunity}
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              {t.common.name} *
            </label>
            <input
              required
              type="text"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="w-full rounded-md border border-slate-700 bg-[#060B16] px-3 py-2 text-sm text-slate-100"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                {t.opportunities.buyer} *
              </label>
              <select
                value={form.buyerEntityId}
                onChange={(e) => setForm({ ...form, buyerEntityId: e.target.value })}
                className="w-full rounded-md border border-slate-700 bg-[#060B16] px-3 py-2 text-sm text-slate-100"
              >
                {entities.map((ent) => (
                  <option key={ent.id} value={ent.id}>
                    {ent.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                {t.opportunities.supplier} *
              </label>
              <select
                value={form.supplierEntityId}
                onChange={(e) => setForm({ ...form, supplierEntityId: e.target.value })}
                className="w-full rounded-md border border-slate-700 bg-[#060B16] px-3 py-2 text-sm text-slate-100"
              >
                {entities.map((ent) => (
                  <option key={ent.id} value={ent.id}>
                    {ent.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              {t.opportunities.productOrService} *
            </label>
            <input
              required
              type="text"
              value={form.productOrService}
              onChange={(e) => setForm({ ...form, productOrService: e.target.value })}
              className="w-full rounded-md border border-slate-700 bg-[#060B16] px-3 py-2 text-sm text-slate-100"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                {t.opportunities.estimatedValue}
              </label>
              <input
                type="number"
                min={0}
                value={form.estimatedValue}
                onChange={(e) => setForm({ ...form, estimatedValue: Number(e.target.value) || 0 })}
                className="w-full rounded-md border border-slate-700 bg-[#060B16] px-3 py-2 text-sm text-slate-100"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                {t.opportunities.currency}
              </label>
              <input
                type="text"
                maxLength={6}
                value={form.currency}
                onChange={(e) => setForm({ ...form, currency: e.target.value.toUpperCase() })}
                className="w-full rounded-md border border-slate-700 bg-[#060B16] px-3 py-2 text-sm text-slate-100"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                {t.common.country}
              </label>
              <input
                type="text"
                maxLength={8}
                value={form.country}
                onChange={(e) => setForm({ ...form, country: e.target.value.toUpperCase() })}
                className="w-full rounded-md border border-slate-700 bg-[#060B16] px-3 py-2 text-sm text-slate-100"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              {t.common.description}
            </label>
            <textarea
              rows={2}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full rounded-md border border-slate-700 bg-[#060B16] px-3 py-2 text-sm text-slate-100"
            />
          </div>

          {evidence.length > 0 && (
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                {t.opportunities.evidenceRefs}
              </label>
              <div className="max-h-32 overflow-y-auto rounded-md border border-slate-800 bg-[#060B16] p-2 space-y-1.5">
                {evidence.map((ev) => (
                  <label key={ev.id} className="flex items-center gap-2 text-xs text-slate-300">
                    <input
                      type="checkbox"
                      checked={form.evidenceIds.includes(ev.id)}
                      onChange={() => toggleEvidence(ev.id)}
                    />
                    <span className="font-mono text-slate-400">{ev.id}</span>
                    <span className="truncate">{ev.sourceName}</span>
                  </label>
                ))}
              </div>
            </div>
          )}

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-md border border-slate-700 px-4 py-2 text-sm text-slate-300 hover:bg-slate-800"
            >
              {t.common.cancel}
            </button>
            <button
              type="submit"
              className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-500"
            >
              {t.common.save}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
