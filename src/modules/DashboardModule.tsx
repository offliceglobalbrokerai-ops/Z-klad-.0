import { ArrowRight, CheckCircle2, ShieldAlert } from 'lucide-react';
import type { DashboardSummary, Language } from '../shared/types.ts';
import { getTranslations } from '../shared/i18n.ts';
import type { NavSection } from '../components/Sidebar.tsx';

interface DashboardModuleProps {
  summary: DashboardSummary | null;
  loading: boolean;
  error: string | null;
  lang: Language;
  onNavigate: (section: NavSection) => void;
}

export function DashboardModule({
  summary,
  loading,
  error,
  lang,
  onNavigate,
}: DashboardModuleProps) {
  const t = getTranslations(lang);

  if (loading && !summary) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div
              key={i}
              className="h-24 rounded-lg border border-slate-800/80 bg-[#0B1221] animate-pulse"
            />
          ))}
        </div>
      </div>
    );
  }

  if (error || !summary) {
    return (
      <div className="rounded-lg border border-rose-500/30 bg-rose-950/20 p-6 text-sm text-rose-200">
        {error || t.common.errorLoading}
      </div>
    );
  }

  const kpis: Array<{
    label: string;
    value: string | number;
    subtext: string;
    target: NavSection;
    accent?: 'cyan' | 'amber' | 'emerald' | 'rose';
  }> = [
    {
      label: t.dashboard.kpiTotalEntities,
      value: summary.totalEntities,
      subtext: 'Companies, Tech, People, Orgs',
      target: 'entities',
    },
    {
      label: t.dashboard.kpiCompanies,
      value: summary.registeredCompanies,
      subtext: 'SYNTHETIC DEMO',
      target: 'entities',
    },
    {
      label: t.dashboard.kpiProductsTech,
      value: summary.productsAndTechnologies,
      subtext: 'PRODUCT + TECHNOLOGY',
      target: 'entities',
    },
    {
      label: t.dashboard.kpiOpportunities,
      value: summary.businessOpportunities,
      subtext: 'Human-gated pipeline',
      target: 'opportunities',
      accent: 'cyan',
    },
    {
      label: t.dashboard.kpiEvidence,
      value: summary.evidenceRecords,
      subtext: 'Provenance-tagged records',
      target: 'evidence',
    },
    {
      label: t.dashboard.kpiActiveModules,
      value: `${summary.activeModules} / ${summary.totalPlannedModules}`,
      subtext: 'Foundation 1.0 vs Planned',
      target: 'modules',
      accent: 'cyan',
    },
    {
      label: t.dashboard.kpiPendingApprovals,
      value: summary.pendingApprovals,
      subtext: 'Awaiting human reviewer',
      target: 'approvals',
      accent: summary.pendingApprovals > 0 ? 'amber' : 'emerald',
    },
    {
      label: t.dashboard.kpiAuditIntegrity,
      value: summary.auditChainValid ? 'SHA-256 OK' : 'CHECK',
      subtext: summary.auditChainValid ? t.dashboard.chainValid : t.dashboard.chainInvalid,
      target: 'audit',
      accent: summary.auditChainValid ? 'emerald' : 'rose',
    },
  ];

  const maxModuleCount = Math.max(1, ...summary.modulesByStatus.map((m) => m.count));
  const maxEntityCount = Math.max(1, ...summary.entitiesByType.map((e) => e.count));

  return (
    <div className="space-y-8">
      {/* Header & Synthetic Data Disclosure */}
      <div className="space-y-4">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-slate-100">
            {t.dashboard.title}
          </h1>
          <p className="mt-1 text-sm text-slate-400 max-w-3xl">{t.dashboard.subtitle}</p>
        </div>

        <div className="rounded-lg border border-cyan-500/25 bg-[#0B1528] px-4 py-3 text-xs leading-relaxed text-cyan-100/90 flex items-start gap-3">
          <ShieldAlert className="h-4 w-4 text-cyan-400 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p>{t.syntheticBanner}</p>
            <p className="text-slate-300">{t.humanApprovalNotice}</p>
          </div>
        </div>
      </div>

      {/* 8 KPI Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((kpi) => {
          const valColor =
            kpi.accent === 'cyan'
              ? 'text-cyan-400'
              : kpi.accent === 'amber'
              ? 'text-amber-400'
              : kpi.accent === 'emerald'
              ? 'text-emerald-400'
              : kpi.accent === 'rose'
              ? 'text-rose-400'
              : 'text-slate-100';

          return (
            <button
              key={kpi.label}
              type="button"
              onClick={() => onNavigate(kpi.target)}
              className="group rounded-lg border border-slate-800/90 bg-[#0B1221] p-5 text-left transition-colors hover:border-cyan-500/35 hover:bg-[#0E172A]"
            >
              <div className="text-xs font-medium text-slate-400">{kpi.label}</div>
              <div className={`mt-2 font-mono text-2xl font-semibold tabular-nums ${valColor}`}>
                {kpi.value}
              </div>
              <div className="mt-2 flex items-center justify-between text-xs text-slate-500">
                <span>{kpi.subtext}</span>
                <ArrowRight className="h-3.5 w-3.5 text-slate-600 transition-transform group-hover:translate-x-0.5 group-hover:text-cyan-400" />
              </div>
            </button>
          );
        })}
      </div>

      {/* Analytical Breakdown Row */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* 90 Modules Status Chart */}
        <section className="rounded-lg border border-slate-800/90 bg-[#0B1221] p-6">
          <div className="flex items-center justify-between mb-5">
            <h2 className="font-display text-base font-semibold text-slate-100">
              {t.dashboard.moduleBreakdownTitle}
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('modules')}
              className="text-xs font-medium text-cyan-400 hover:text-cyan-300 whitespace-nowrap"
            >
              {t.dashboard.viewAll}
            </button>
          </div>
          <div className="space-y-3.5">
            {summary.modulesByStatus.map((row) => {
              const pct = Math.round((row.count / maxModuleCount) * 100);
              const barColor =
                row.status === 'TESTED'
                  ? 'bg-emerald-500'
                  : row.status === 'IMPLEMENTED'
                  ? 'bg-cyan-500'
                  : row.status === 'IN_PROGRESS'
                  ? 'bg-amber-500'
                  : row.status === 'APPROVED'
                  ? 'bg-blue-500'
                  : 'bg-slate-600';
              return (
                <div key={row.status} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono text-slate-300">{row.status}</span>
                    <span className="font-mono tabular-nums text-slate-400">{row.count}</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-sm bg-slate-900">
                    <div className={`h-full ${barColor}`} style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Entities & Opportunities Breakdown */}
        <section className="rounded-lg border border-slate-800/90 bg-[#0B1221] p-6">
          <div className="flex items-center justify-between mb-5">
            <h2 className="font-display text-base font-semibold text-slate-100">
              {t.dashboard.entityBreakdownTitle}
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('entities')}
              className="text-xs font-medium text-cyan-400 hover:text-cyan-300 whitespace-nowrap"
            >
              {t.dashboard.viewAll}
            </button>
          </div>
          <div className="space-y-3.5">
            {summary.entitiesByType.map((row) => {
              const pct = Math.round((row.count / maxEntityCount) * 100);
              return (
                <div key={row.type} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-300">{t.enums.ENTITY_TYPE[row.type]}</span>
                    <span className="font-mono tabular-nums text-slate-400">{row.count}</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-sm bg-slate-900">
                    <div className="h-full bg-blue-500" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Recent Audit Events Table */}
      <section className="rounded-lg border border-slate-800/90 bg-[#0B1221]">
        <div className="flex items-center justify-between border-b border-slate-800 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
            <h2 className="font-display text-base font-semibold text-slate-100">
              {t.dashboard.recentAuditTitle}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('audit')}
            className="text-xs font-medium text-cyan-400 hover:text-cyan-300 whitespace-nowrap"
          >
            {t.dashboard.viewAll}
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-800/80 text-xs text-slate-400">
              <tr>
                <th className="px-6 py-3 font-medium">{t.audit.seq}</th>
                <th className="px-4 py-3 font-medium">{t.audit.action}</th>
                <th className="px-4 py-3 font-medium">{t.audit.objectType}</th>
                <th className="px-4 py-3 font-medium">{t.audit.actor}</th>
                <th className="px-4 py-3 font-medium">{t.audit.timestamp}</th>
                <th className="px-6 py-3 font-medium text-right">{t.audit.currentHash}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {summary.recentAuditEvents.map((ev) => (
                <tr key={ev.id} className="hover:bg-slate-800/30">
                  <td className="px-6 py-3 font-mono text-xs tabular-nums text-slate-400">
                    #{ev.seq}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-cyan-300">{ev.action}</td>
                  <td className="px-4 py-3 text-xs text-slate-300">
                    {ev.objectType} · <span className="font-mono text-slate-400">{ev.objectId}</span>
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-300">{ev.actor}</td>
                  <td className="px-4 py-3 font-mono text-xs tabular-nums text-slate-400">
                    {ev.timestamp.replace('T', ' ').slice(0, 19)}
                  </td>
                  <td className="px-6 py-3 font-mono text-xs text-slate-500 text-right">
                    {ev.currentHash.slice(0, 12)}…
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
