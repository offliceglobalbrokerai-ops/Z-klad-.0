import { useEffect, useState } from 'react';
import { ExternalLink, Plus } from 'lucide-react';
import { apiClient } from '../api/client.ts';
import { Modal } from '../components/Modal.tsx';
import { VerificationLabel } from '../components/StatusText.tsx';
import { getTranslations } from '../shared/i18n.ts';
import {
  VERIFICATION_STATUSES,
  type EntityRecord,
  type EvidenceRecord,
  type Language,
  type VerificationStatus,
} from '../shared/types.ts';

interface EvidenceModuleProps {
  lang: Language;
  onDataChanged: () => void;
}

function isSafeHttpUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function EvidenceModule({ lang, onDataChanged }: EvidenceModuleProps) {
  const t = getTranslations(lang);
  const [evidence, setEvidence] = useState<EvidenceRecord[]>([]);
  const [entities, setEntities] = useState<EntityRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [verFilter, setVerFilter] = useState<string>('ALL');
  const [modalOpen, setModalOpen] = useState(false);

  const [form, setForm] = useState({
    sourceName: '',
    sourceUrl: '',
    dataType: 'DOCUMENT',
    collectionDate: new Date().toISOString().slice(0, 10),
    reliabilityRating: 3,
    verificationStatus: 'UNVERIFIED' as VerificationStatus,
    relatedEntityId: '',
    notes: '',
  });

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [evList, entList] = await Promise.all([
        apiClient.listEvidence({ verificationStatus: verFilter }),
        apiClient.listEntities(),
      ]);
      setEvidence(evList);
      setEntities(entList);
      if (entList.length > 0 && !form.relatedEntityId) {
        setForm((prev) => ({ ...prev, relatedEntityId: entList[0].id }));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : t.common.errorLoading);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, [verFilter]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await apiClient.createEvidence(form);
      setModalOpen(false);
      setForm({
        sourceName: '',
        sourceUrl: '',
        dataType: 'DOCUMENT',
        collectionDate: new Date().toISOString().slice(0, 10),
        reliabilityRating: 3,
        verificationStatus: 'UNVERIFIED',
        relatedEntityId: entities[0]?.id || '',
        notes: '',
      });
      await loadData();
      onDataChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create evidence');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-slate-100">
            {t.evidence.title}
          </h1>
          <p className="mt-1 text-sm text-slate-400 max-w-2xl">{t.evidence.subtitle}</p>
        </div>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-2 rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-500 whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4" />
          <span>{t.evidence.addEvidence}</span>
        </button>
      </div>

      {/* Segmented Verification Filter */}
      <div className="flex flex-wrap items-center gap-2">
        {(['ALL', ...VERIFICATION_STATUSES] as const).map((status) => (
          <button
            key={status}
            type="button"
            onClick={() => setVerFilter(status)}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              verFilter === status
                ? 'bg-blue-600 text-white'
                : 'border border-slate-800 bg-[#0B1221] text-slate-300 hover:text-slate-100'
            }`}
          >
            {status === 'ALL' ? t.common.filterAll : t.enums.VERIFICATION[status]}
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
                <th className="px-4 py-3 font-medium">{t.evidence.sourceName}</th>
                <th className="px-4 py-3 font-medium">{t.evidence.dataType}</th>
                <th className="px-4 py-3 font-medium">{t.evidence.relatedEntity}</th>
                <th className="px-4 py-3 font-medium">{t.evidence.collectionDate}</th>
                <th className="px-4 py-3 font-medium text-right">{t.evidence.reliabilityRating}</th>
                <th className="px-5 py-3 font-medium">{t.common.verification}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-6 py-10 text-center text-sm text-slate-400">
                    {t.common.loading}
                  </td>
                </tr>
              ) : evidence.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-10 text-center text-sm text-slate-400">
                    {t.common.empty}
                  </td>
                </tr>
              ) : (
                evidence.map((ev) => (
                  <tr key={ev.id} className="hover:bg-slate-800/35">
                    <td className="px-5 py-3 font-mono text-xs text-slate-400 whitespace-nowrap">
                      {ev.id}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-100 flex items-center gap-2">
                        <span>{ev.sourceName}</span>
                        {ev.sourceUrl && isSafeHttpUrl(ev.sourceUrl) && (
                          <a
                            href={ev.sourceUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-slate-500 hover:text-cyan-400"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        )}
                      </div>
                      {ev.notes && <div className="mt-0.5 text-xs text-slate-400">{ev.notes}</div>}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-300 whitespace-nowrap">
                      {ev.dataType}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-200">
                      <div>{ev.relatedEntityName}</div>
                      <div className="font-mono text-[11px] text-slate-500">
                        {ev.relatedEntityId}
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs tabular-nums text-slate-400 whitespace-nowrap">
                      {ev.collectionDate}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs tabular-nums text-cyan-300 text-right whitespace-nowrap">
                      {ev.reliabilityRating} / 5
                    </td>
                    <td className="px-5 py-3 whitespace-nowrap">
                      <VerificationLabel
                        status={ev.verificationStatus}
                        label={t.enums.VERIFICATION[ev.verificationStatus]}
                      />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={modalOpen} title={t.evidence.addEvidence} onClose={() => setModalOpen(false)}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                {t.evidence.sourceName} *
              </label>
              <input
                required
                type="text"
                value={form.sourceName}
                onChange={(e) => setForm({ ...form, sourceName: e.target.value })}
                className="w-full rounded-md border border-slate-700 bg-[#060B16] px-3 py-2 text-sm text-slate-100"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                {t.evidence.sourceUrl}
              </label>
              <input
                type="url"
                value={form.sourceUrl}
                onChange={(e) => setForm({ ...form, sourceUrl: e.target.value })}
                placeholder="https://..."
                className="w-full rounded-md border border-slate-700 bg-[#060B16] px-3 py-2 text-sm text-slate-100"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                {t.evidence.dataType}
              </label>
              <input
                type="text"
                value={form.dataType}
                onChange={(e) => setForm({ ...form, dataType: e.target.value })}
                className="w-full rounded-md border border-slate-700 bg-[#060B16] px-3 py-2 text-sm text-slate-100"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                {t.evidence.collectionDate}
              </label>
              <input
                type="date"
                value={form.collectionDate}
                onChange={(e) => setForm({ ...form, collectionDate: e.target.value })}
                className="w-full rounded-md border border-slate-700 bg-[#060B16] px-3 py-2 text-sm text-slate-100"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                {t.evidence.reliabilityRating}
              </label>
              <input
                type="number"
                min={1}
                max={5}
                value={form.reliabilityRating}
                onChange={(e) =>
                  setForm({ ...form, reliabilityRating: Number(e.target.value) || 3 })
                }
                className="w-full rounded-md border border-slate-700 bg-[#060B16] px-3 py-2 text-sm text-slate-100"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                {t.evidence.relatedEntity}
              </label>
              <select
                value={form.relatedEntityId}
                onChange={(e) => setForm({ ...form, relatedEntityId: e.target.value })}
                className="w-full rounded-md border border-slate-700 bg-[#060B16] px-3 py-2 text-sm text-slate-100"
              >
                {entities.map((ent) => (
                  <option key={ent.id} value={ent.id}>
                    {ent.name} ({ent.id})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                {t.common.verification}
              </label>
              <select
                value={form.verificationStatus}
                onChange={(e) =>
                  setForm({ ...form, verificationStatus: e.target.value as VerificationStatus })
                }
                className="w-full rounded-md border border-slate-700 bg-[#060B16] px-3 py-2 text-sm text-slate-100"
              >
                {VERIFICATION_STATUSES.map((vs) => (
                  <option key={vs} value={vs}>
                    {t.enums.VERIFICATION[vs]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              {t.evidence.notes}
            </label>
            <textarea
              rows={3}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              className="w-full rounded-md border border-slate-700 bg-[#060B16] px-3 py-2 text-sm text-slate-100"
            />
          </div>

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
