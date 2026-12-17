import { useCallback, useEffect, useState } from 'react';
import { Globe, Menu, RefreshCw } from 'lucide-react';
import { apiClient } from './api/client.ts';
import { Sidebar, type NavSection } from './components/Sidebar.tsx';
import { ApprovalCenterModule } from './modules/ApprovalCenterModule.tsx';
import { AuditLogModule } from './modules/AuditLogModule.tsx';
import { DashboardModule } from './modules/DashboardModule.tsx';
import { EntityRegistryModule } from './modules/EntityRegistryModule.tsx';
import { EvidenceModule } from './modules/EvidenceModule.tsx';
import { KnowledgeGraphModule } from './modules/KnowledgeGraphModule.tsx';
import { ModuleRegistryModule } from './modules/ModuleRegistryModule.tsx';
import { OpportunityEngineModule } from './modules/OpportunityEngineModule.tsx';
import { SecurityFoundationModule } from './modules/SecurityFoundationModule.tsx';
import { getTranslations } from './shared/i18n.ts';
import type { DashboardSummary, Language } from './shared/types.ts';

export default function App() {
  const [lang, setLang] = useState<Language>('cs');
  const [section, setSection] = useState<NavSection>('dashboard');
  const [mobileOpen, setMobileOpen] = useState(false);

  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [summaryLoading, setSummaryLoading] = useState(true);
  const [summaryError, setSummaryError] = useState<string | null>(null);

  const t = getTranslations(lang);

  const refreshSummary = useCallback(async () => {
    setSummaryLoading(true);
    setSummaryError(null);
    try {
      const data = await apiClient.getDashboard();
      setSummary(data);
    } catch (err) {
      setSummaryError(err instanceof Error ? err.message : t.common.errorLoading);
    } finally {
      setSummaryLoading(false);
    }
  }, [t.common.errorLoading]);

  useEffect(() => {
    void refreshSummary();
  }, [refreshSummary]);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const sectionLabelMap: Record<NavSection, string> = {
    dashboard: t.nav.dashboard,
    modules: t.nav.modules,
    entities: t.nav.entities,
    graph: t.nav.knowledgeGraph,
    evidence: t.nav.evidence,
    opportunities: t.nav.opportunities,
    approvals: t.nav.approvals,
    audit: t.nav.audit,
    security: t.nav.security,
  };

  return (
    <div className="flex min-h-screen bg-[#060B16] text-slate-100">
      <Sidebar
        active={section}
        onSelect={setSection}
        lang={lang}
        pendingApprovalsCount={summary?.pendingApprovals ?? 0}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Clean 3-Zone Top Header Bar */}
        <header className="sticky top-0 z-30 flex items-center justify-between gap-4 border-b border-slate-800/90 bg-[#060B16]/95 px-4 py-3 backdrop-blur-xs lg:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-md p-1.5 text-slate-300 hover:bg-slate-800 lg:hidden"
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2 text-xs text-slate-400 truncate">
              <span className="font-medium text-slate-200 whitespace-nowrap">WORLD CORE X</span>
              <span aria-hidden="true">/</span>
              <span className="text-cyan-400 truncate">{sectionLabelMap[section]}</span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setLang((prev) => (prev === 'cs' ? 'en' : 'cs'))}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-800 bg-[#0B1221] px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-cyan-500/40 whitespace-nowrap"
              aria-label="Switch language"
            >
              <Globe className="h-3.5 w-3.5 text-cyan-400" />
              <span>{lang === 'cs' ? 'CS / EN' : 'EN / CS'}</span>
            </button>

            <button
              type="button"
              onClick={() => void refreshSummary()}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-800 bg-[#0B1221] px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-cyan-500/40 whitespace-nowrap"
            >
              <RefreshCw className="h-3.5 w-3.5 text-slate-400" />
              <span className="hidden sm:inline">{t.common.refresh}</span>
            </button>
          </div>
        </header>

        <main className="flex-1 px-4 py-6 lg:px-8 lg:py-8">
          <div className="mx-auto max-w-[1360px]">
            {section === 'dashboard' && (
              <DashboardModule
                summary={summary}
                loading={summaryLoading}
                error={summaryError}
                lang={lang}
                onNavigate={setSection}
              />
            )}

            {section === 'modules' && (
              <ModuleRegistryModule lang={lang} onDataChanged={() => void refreshSummary()} />
            )}

            {section === 'entities' && (
              <EntityRegistryModule lang={lang} onDataChanged={() => void refreshSummary()} />
            )}

            {section === 'graph' && (
              <KnowledgeGraphModule lang={lang} onDataChanged={() => void refreshSummary()} />
            )}

            {section === 'evidence' && (
              <EvidenceModule lang={lang} onDataChanged={() => void refreshSummary()} />
            )}

            {section === 'opportunities' && (
              <OpportunityEngineModule
                lang={lang}
                onDataChanged={() => void refreshSummary()}
                onGoToApprovals={() => setSection('approvals')}
              />
            )}

            {section === 'approvals' && (
              <ApprovalCenterModule lang={lang} onDataChanged={() => void refreshSummary()} />
            )}

            {section === 'audit' && <AuditLogModule lang={lang} />}

            {section === 'security' && (
              <SecurityFoundationModule lang={lang} onDataChanged={() => void refreshSummary()} />
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
