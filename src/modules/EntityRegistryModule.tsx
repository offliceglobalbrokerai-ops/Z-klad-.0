import { useEffect, useState } from 'react';
import { ExternalLink, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { apiClient } from '../api/client.ts';
import { Modal } from '../components/Modal.tsx';
import { VerificationLabel } from '../components/StatusText.tsx';
import { getTranslations } from '../shared/i18n.ts';
import {
  ENTITY_TYPES,
  VERIFICATION_STATUSES,
  type EntityRecord,
  type EntityType,
  type Language,
  type VerificationStatus,
} from '../shared/types.ts';

interface EntityRegistryModuleProps {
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

export function EntityRegistryModule({ lang, onDataChanged }: EntityRegistryModuleProps) {
  const t = getTranslations(lang);
  const [entities, setEntities] = useState<EntityRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [typeFilter, setTypeFilter] = useState<string>('ALL');
  const [verFilter, setVerFilter] = useState<string>('ALL');
  const [search, setSearch] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<EntityRecord | null>(null);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    name: '',
    entityType: 'COMPANY' as EntityType,
    description: '',
    country: 'CZ',
    website: '',
    tagsInput: '',
    dataSource: 'MANUAL_ENTRY',
    verificationStatus: 'UNVERIFIED' as VerificationStatus,
  });

  const loadEntities = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiClient.listEntities({
        entityType: typeFilter,
        verificationStatus: verFilter,
        q: search,
      });
      setEntities(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : t.common.errorLoading);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadEntities();
  }, [typeFilter, verFilter, search]);

  const openCreate = () => {
    setEditing(null);
    setForm({
      name: '',
      entityType: 'COMPANY',
      description: '',
      country: 'CZ',
      website: '',
      tagsInput: '',
      dataSource: 'MANUAL_ENTRY',
      verificationStatus: 'UNVERIFIED',
    });
    setModalOpen(true);
  };

  const openEdit = (entity: EntityRecord) => {
    setEditing(entity);
    setForm({
      name: entity.name,
      entityType: entity.entityType,
      description: entity.description,
      country: entity.country,
      website: entity.website,
      tagsInput: entity.tags.join(', '),
      dataSource: entity.dataSource,
      verificationStatus: entity.verificationStatus,
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const tags = form.tagsInput
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const payload = {
        name: form.name,
        entityType: form.entityType,
        description: form.description,
        country: form.country,
        website: form.website,
        tags,
        dataSource: form.dataSource,
        verificationStatus: form.verificationStatus,
      };
      if (editing) {
        await apiClient.updateEntity(editing.id, payload);
      } else {
        await apiClient.createEntity(payload);
      }
      setModalOpen(false);
      await loadEntities();
      onDataChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (entity: EntityRecord) => {
    setError(null);
    try {
      await apiClient.deleteEntity(entity.id);
      await loadEntities();
      onDataChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-slate-100">
            {t.entities.title}
          </h1>
          <p className="mt-1 text-sm text-slate-400 max-w-2xl">{t.entities.subtitle}</p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-500 whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4" />
          <span>{t.entities.addEntity}</span>
        </button>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-col gap-3 rounded-lg border border-slate-800/90 bg-[#0B1221] p-4 md:flex-row md:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.common.search}
            className="w-full rounded-md border border-slate-800 bg-[#060B16] py-2 pl-9 pr-3 text-sm text-slate-100 placeholder:text-slate-500 focus:border-cyan-500/60 focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            aria-label={t.common.type}
            className="rounded-md border border-slate-800 bg-[#060B16] px-3 py-2 text-sm text-slate-200 focus:border-cyan-500/60 focus:outline-none"
          >
            <option value="ALL">
              {t.common.type}: {t.common.filterAll}
            </option>
            {ENTITY_TYPES.map((tp) => (
              <option key={tp} value={tp}>
                {t.enums.ENTITY_TYPE[tp]}
              </option>
            ))}
          </select>

          <select
            value={verFilter}
            onChange={(e) => setVerFilter(e.target.value)}
            aria-label={t.common.verification}
            className="rounded-md border border-slate-800 bg-[#060B16] px-3 py-2 text-sm text-slate-200 focus:border-cyan-500/60 focus:outline-none"
          >
            <option value="ALL">
              {t.common.verification}: {t.common.filterAll}
            </option>
            {VERIFICATION_STATUSES.map((vs) => (
              <option key={vs} value={vs}>
                {t.enums.VERIFICATION[vs]}
              </option>
            ))}
          </select>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-500/30 bg-rose-950/20 px-4 py-3 text-sm text-rose-200">
          {error}
        </div>
      )}

      {/* Entity Data Table */}
      <div className="overflow-hidden rounded-lg border border-slate-800/90 bg-[#0B1221]">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-800 text-xs text-slate-400">
              <tr>
                <th className="px-5 py-3 font-medium">ID</th>
                <th className="px-4 py-3 font-medium">{t.common.name}</th>
                <th className="px-4 py-3 font-medium">{t.common.type}</th>
                <th className="px-4 py-3 font-medium">{t.common.country}</th>
                <th className="px-4 py-3 font-medium">{t.common.dataSource}</th>
                <th className="px-4 py-3 font-medium">{t.common.verification}</th>
                <th className="px-4 py-3 font-medium">{t.common.updatedAt}</th>
                <th className="px-5 py-3 font-medium text-right">{t.common.actions}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {loading ? (
                <tr>
                  <td colSpan={8} className="px-6 py-10 text-center text-sm text-slate-400">
                    {t.common.loading}
                  </td>
                </tr>
              ) : entities.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-6 py-10 text-center text-sm text-slate-400">
                    {t.common.empty}
                  </td>
                </tr>
              ) : (
                entities.map((ent) => (
                  <tr key={ent.id} className="hover:bg-slate-800/35">
                    <td className="px-5 py-3 font-mono text-xs text-slate-400 whitespace-nowrap">
                      {ent.id}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-100 flex items-center gap-2">
                        <span>{ent.name}</span>
                        {ent.website && isSafeHttpUrl(ent.website) && (
                          <a
                            href={ent.website}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-slate-500 hover:text-cyan-400"
                            aria-label={ent.website}
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        )}
                      </div>
                      <div className="text-xs text-slate-400 mt-0.5 line-clamp-1">
                        {ent.description}
                      </div>
                      {ent.tags.length > 0 && (
                        <div className="mt-1 text-[11px] text-slate-500">
                          {ent.tags.join(' · ')}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-300 whitespace-nowrap">
                      {t.enums.ENTITY_TYPE[ent.entityType]}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-300 whitespace-nowrap">
                      {ent.country || '—'}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-400 whitespace-nowrap">
                      {ent.dataSource}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <VerificationLabel
                        status={ent.verificationStatus}
                        label={t.enums.VERIFICATION[ent.verificationStatus]}
                      />
                    </td>
                    <td className="px-4 py-3 font-mono text-xs tabular-nums text-slate-400 whitespace-nowrap">
                      {ent.updatedAt.slice(0, 10)}
                    </td>
                    <td className="px-5 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEdit(ent)}
                          className="rounded p-1.5 text-slate-400 hover:bg-slate-800 hover:text-cyan-300"
                          aria-label={t.common.edit}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDelete(ent)}
                          className="rounded p-1.5 text-slate-400 hover:bg-slate-800 hover:text-rose-400"
                          aria-label={t.common.delete}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create / Edit Entity Modal */}
      <Modal
        open={modalOpen}
        title={editing ? t.entities.editEntity : t.entities.addEntity}
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                {t.common.name} *
              </label>
              <input
                required
                type="text"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full rounded-md border border-slate-700 bg-[#060B16] px-3 py-2 text-sm text-slate-100 focus:border-cyan-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                {t.common.type} *
              </label>
              <select
                value={form.entityType}
                onChange={(e) => setForm({ ...form, entityType: e.target.value as EntityType })}
                className="w-full rounded-md border border-slate-700 bg-[#060B16] px-3 py-2 text-sm text-slate-100 focus:border-cyan-500 focus:outline-none"
              >
                {ENTITY_TYPES.map((tp) => (
                  <option key={tp} value={tp}>
                    {t.enums.ENTITY_TYPE[tp]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              {t.common.description}
            </label>
            <textarea
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full rounded-md border border-slate-700 bg-[#060B16] px-3 py-2 text-sm text-slate-100 focus:border-cyan-500 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                {t.common.country}
              </label>
              <input
                type="text"
                maxLength={8}
                value={form.country}
                onChange={(e) => setForm({ ...form, country: e.target.value })}
                placeholder="CZ / DE / US"
                className="w-full rounded-md border border-slate-700 bg-[#060B16] px-3 py-2 text-sm text-slate-100 focus:border-cyan-500 focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                {t.common.website}
              </label>
              <input
                type="url"
                value={form.website}
                onChange={(e) => setForm({ ...form, website: e.target.value })}
                placeholder="https://..."
                className="w-full rounded-md border border-slate-700 bg-[#060B16] px-3 py-2 text-sm text-slate-100 focus:border-cyan-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                {t.common.dataSource}
              </label>
              <input
                type="text"
                value={form.dataSource}
                onChange={(e) => setForm({ ...form, dataSource: e.target.value })}
                className="w-full rounded-md border border-slate-700 bg-[#060B16] px-3 py-2 text-sm text-slate-100 focus:border-cyan-500 focus:outline-none"
              />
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
                className="w-full rounded-md border border-slate-700 bg-[#060B16] px-3 py-2 text-sm text-slate-100 focus:border-cyan-500 focus:outline-none"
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
              {t.common.tags}
            </label>
            <input
              type="text"
              value={form.tagsInput}
              onChange={(e) => setForm({ ...form, tagsInput: e.target.value })}
              placeholder={t.entities.tagsHint}
              className="w-full rounded-md border border-slate-700 bg-[#060B16] px-3 py-2 text-sm text-slate-100 focus:border-cyan-500 focus:outline-none"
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
              disabled={saving}
              className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-500 disabled:opacity-50"
            >
              {t.common.save}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
