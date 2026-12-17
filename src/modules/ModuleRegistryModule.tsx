import { useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import { apiClient } from '../api/client.ts';
import { Modal } from '../components/Modal.tsx';
import { ModuleStatusLabel } from '../components/StatusText.tsx';
import { getTranslations } from '../shared/i18n.ts';
import {
  MODULE_CATEGORIES,
  MODULE_STATUSES,
  type Language,
  type ModuleStatus,
  type SystemModule,
} from '../shared/types.ts';

interface ModuleRegistryModuleProps {
  lang: Language;
  onDataChanged: () => void;
}

export function ModuleRegistryModule({ lang, onDataChanged }: ModuleRegistryModuleProps) {
  const t = getTranslations(lang);
  const [modules, setModules] = useState<SystemModule[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<SystemModule | null>(null);
  const [editStatus, setEditStatus] = useState<ModuleStatus>('DESIGNED');
  const [editNotes, setEditNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const loadModules = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiClient.listModules({
        category: categoryFilter,
        status: statusFilter,
        q: search,
      });
      setModules(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : t.common.errorLoading);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadModules();
  }, [categoryFilter, statusFilter, search]);

  const implementedCount = modules.filter(
    (m) => m.status === 'IMPLEMENTED' || m.status === 'TESTED' || m.status === 'APPROVED'
  ).length;
  const plannedCount = modules.length - implementedCount;

  const openDetail = (mod: SystemModule) => {
    setSelected(mod);
    setEditStatus(mod.status);
    setEditNotes(mod.integrationNotes);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    setSaving(true);
    try {
      await apiClient.updateModule(selected.id, {
        status: editStatus,
        integrationNotes: editNotes,
      });
      setSelected(null);
      await loadModules();
      onDataChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Update failed');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold tracking-tight text-slate-100">
          {t.modules.title}
        </h1>
        <p className="mt-1 text-sm text-slate-400 max-w-3xl">{t.modules.subtitle}</p>
      </div>

      {/* Honest Summary Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-lg border border-slate-800/90 bg-[#0B1221] px-5 py-4">
          <div className="text-xs text-slate-400">{t.modules.totalCount}</div>
          <div className="mt-1 font-mono text-2xl font-semibold tabular-nums text-slate-100">
            {modules.length}
          </div>
        </div>
        <div className="rounded-lg border border-slate-800/90 bg-[#0B1221] px-5 py-4">
          <div className="text-xs text-slate-400">{t.modules.foundationImplemented}</div>
          <div className="mt-1 font-mono text-2xl font-semibold tabular-nums text-cyan-400">
            {implementedCount}
          </div>
        </div>
        <div className="rounded-lg border border-slate-800/90 bg-[#0B1221] px-5 py-4">
          <div className="text-xs text-slate-400">{t.modules.plannedFuture}</div>
          <div className="mt-1 font-mono text-2xl font-semibold tabular-nums text-slate-300">
            {plannedCount}
          </div>
        </div>
      </div>

      {/* Filters */}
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
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label={t.modules.categoryFilter}
            className="rounded-md border border-slate-800 bg-[#060B16] px-3 py-2 text-sm text-slate-200 focus:border-cyan-500/60 focus:outline-none"
          >
            <option value="ALL">
              {t.modules.categoryFilter}: {t.common.filterAll}
            </option>
            {MODULE_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label={t.modules.statusFilter}
            className="rounded-md border border-slate-800 bg-[#060B16] px-3 py-2 text-sm text-slate-200 focus:border-cyan-500/60 focus:outline-none"
          >
            <option value="ALL">
              {t.modules.statusFilter}: {t.common.filterAll}
            </option>
            {MODULE_STATUSES.map((st) => (
              <option key={st} value={st}>
                {st}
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

      {/* Modules Table */}
      <div className="overflow-hidden rounded-lg border border-slate-800/90 bg-[#0B1221]">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-800 text-xs text-slate-400">
              <tr>
                <th className="px-5 py-3 font-medium">{t.modules.moduleId}</th>
                <th className="px-4 py-3 font-medium">{t.common.name}</th>
                <th className="px-4 py-3 font-medium">{t.modules.categoryFilter}</th>
                <th className="px-4 py-3 font-medium">{t.modules.version}</th>
                <th className="px-4 py-3 font-medium">{t.common.status}</th>
                <th className="px-4 py-3 font-medium">{t.modules.apiIntegration}</th>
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
              ) : modules.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-10 text-center text-sm text-slate-400">
                    {t.common.empty}
                  </td>
                </tr>
              ) : (
                modules.map((mod) => (
                  <tr key={mod.id} className="hover:bg-slate-800/35">
                    <td className="px-5 py-3 font-mono text-xs text-slate-400 whitespace-nowrap">
                      {mod.id}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-100">{mod.name}</div>
                      <div className="text-xs text-slate-400 line-clamp-1">{mod.description}</div>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-300 whitespace-nowrap">
                      {mod.category}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs tabular-nums text-slate-400 whitespace-nowrap">
                      {mod.version}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <ModuleStatusLabel status={mod.status} />
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-400 whitespace-nowrap">
                      {mod.apiMethod} {mod.apiEndpoint}
                    </td>
                    <td className="px-5 py-3 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => openDetail(mod)}
                        className="rounded border border-slate-700 px-3 py-1 text-xs font-medium text-slate-200 hover:border-cyan-500/50 hover:text-cyan-300"
                      >
                        {t.common.details}
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Module Detail & Status Update Modal */}
      <Modal
        open={Boolean(selected)}
        title={selected ? `${selected.id} · ${selected.name}` : ''}
        onClose={() => setSelected(null)}
      >
        {selected && (
          <form onSubmit={handleSave} className="space-y-4">
            <div className="text-xs text-slate-400 flex flex-wrap items-center gap-2">
              <span className="font-mono text-cyan-400">{selected.category}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono">v{selected.version}</span>
              <span aria-hidden="true">·</span>
              <span>
                {t.common.updatedAt}: {selected.updatedAt.slice(0, 10)}
              </span>
            </div>

            <p className="text-sm text-slate-300 leading-relaxed">{selected.description}</p>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 border-t border-slate-800 pt-4 text-xs">
              <div>
                <div className="text-slate-400">{t.modules.apiIntegration}</div>
                <div className="mt-1 font-mono text-slate-200">
                  {selected.apiMethod} {selected.apiEndpoint}
                </div>
              </div>
              <div>
                <div className="text-slate-400">{t.modules.dependencies}</div>
                <div className="mt-1 font-mono text-slate-200">
                  {selected.dependencies.length > 0 ? selected.dependencies.join(', ') : 'None'}
                </div>
              </div>
            </div>

            <div className="border-t border-slate-800 pt-4 space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  {t.common.status}
                </label>
                <select
                  value={editStatus}
                  onChange={(e) => setEditStatus(e.target.value as ModuleStatus)}
                  className="w-full rounded-md border border-slate-700 bg-[#060B16] px-3 py-2 text-sm text-slate-100 focus:border-cyan-500 focus:outline-none"
                >
                  {MODULE_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {t.enums.MODULE_STATUS[st]}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  {t.modules.apiIntegration} / Integration Notes
                </label>
                <textarea
                  rows={3}
                  value={editNotes}
                  onChange={(e) => setEditNotes(e.target.value)}
                  className="w-full rounded-md border border-slate-700 bg-[#060B16] px-3 py-2 text-sm text-slate-100 focus:border-cyan-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setSelected(null)}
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
        )}
      </Modal>
    </div>
  );
}
