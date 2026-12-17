import {
  Activity,
  Blocks,
  Briefcase,
  Building2,
  CheckSquare,
  FileSearch,
  History,
  Network,
  ShieldCheck,
  X,
} from 'lucide-react';
import type { Language } from '../shared/types.ts';
import { getTranslations } from '../shared/i18n.ts';

export type NavSection =
  | 'dashboard'
  | 'modules'
  | 'entities'
  | 'graph'
  | 'evidence'
  | 'opportunities'
  | 'approvals'
  | 'audit'
  | 'security';

interface SidebarProps {
  active: NavSection;
  onSelect: (section: NavSection) => void;
  lang: Language;
  pendingApprovalsCount: number;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({
  active,
  onSelect,
  lang,
  pendingApprovalsCount,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const t = getTranslations(lang);

  const items: Array<{ id: NavSection; label: string; icon: typeof Activity; count?: number }> = [
    { id: 'dashboard', label: t.nav.dashboard, icon: Activity },
    { id: 'modules', label: t.nav.modules, icon: Blocks },
    { id: 'entities', label: t.nav.entities, icon: Building2 },
    { id: 'graph', label: t.nav.knowledgeGraph, icon: Network },
    { id: 'evidence', label: t.nav.evidence, icon: FileSearch },
    { id: 'opportunities', label: t.nav.opportunities, icon: Briefcase },
    {
      id: 'approvals',
      label: t.nav.approvals,
      icon: CheckSquare,
      count: pendingApprovalsCount > 0 ? pendingApprovalsCount : undefined,
    },
    { id: 'audit', label: t.nav.audit, icon: History },
    { id: 'security', label: t.nav.security, icon: ShieldCheck },
  ];

  const navContent = (
    <div className="flex h-full flex-col bg-[#080F1E] border-r border-slate-800/90">
      <div className="flex items-center justify-between border-b border-slate-800/90 px-5 py-4">
        <div className="min-w-0">
          <div className="font-display text-sm font-bold tracking-tight text-slate-100 whitespace-nowrap">
            {t.appTitle}
          </div>
          <div className="font-mono text-[11px] text-cyan-400/90 whitespace-nowrap mt-0.5">
            {t.systemSubtitle}
          </div>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          className="rounded p-1.5 text-slate-400 hover:bg-slate-800 hover:text-slate-100 lg:hidden"
          aria-label="Close navigation"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1" aria-label="Main navigation">
        {items.map((item) => {
          const Icon = item.icon;
          const isActive = active === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelect(item.id);
                onCloseMobile();
              }}
              className={`flex w-full items-center justify-between rounded-md px-3 py-2.5 text-left text-sm transition-colors whitespace-nowrap ${
                isActive
                  ? 'bg-blue-600/15 text-cyan-300 font-medium border border-cyan-500/25'
                  : 'text-slate-300 hover:bg-slate-800/60 hover:text-slate-100 border border-transparent'
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0 truncate">
                <Icon className={`h-4 w-4 shrink-0 ${isActive ? 'text-cyan-400' : 'text-slate-400'}`} />
                <span className="truncate">{item.label}</span>
              </span>
              {item.count !== undefined && (
                <span className="font-mono text-xs tabular-nums text-amber-400 ml-2 shrink-0">
                  {item.count}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="border-t border-slate-800/90 px-4 py-3 text-xs text-slate-400">
        <div className="font-medium text-slate-300">{t.common.foundationScope}</div>
        <div className="mt-1 text-[11px] leading-relaxed text-slate-500">
          SQLite DAL · REST API v1
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="hidden lg:block lg:w-64 lg:shrink-0">{navContent}</aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#030712]/75"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-50 w-72 max-w-[85vw]">{navContent}</aside>
        </div>
      )}
    </>
  );
}
