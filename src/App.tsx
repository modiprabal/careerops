import { FileText, Home, Kanban, SlidersHorizontal, Sparkles } from 'lucide-react';
import { CAREER_PLAYBOOKS } from './domain/playbooks';
import { useWorkspace, type AppRoute } from './state/WorkspaceContext';
import { SaveStatusPill } from './ui/SaveStatusPill';
import { LandingView } from './features/landing/LandingView';
import { MasterStudioView } from './features/master/MasterStudioView';
import { TailorStudioView } from './features/tailor/TailorStudioView';
import { JobTrackerView } from './features/tracker/JobTrackerView';
import { VaultSettingsModal } from './features/vault/VaultSettingsModal';

export default function App() {
  const {
    ready,
    route,
    setRoute,
    profile,
    applications,
    snapshots,
    llmSettings,
    saving,
    lastSavedAt,
    setVaultModalOpen,
  } = useWorkspace();

  if (!ready) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-[var(--ink-secondary)]">
        Loading offline vault...
      </div>
    );
  }

  if (route === 'landing') {
    return <LandingView />;
  }

  const playbook = CAREER_PLAYBOOKS[profile.streamId];
  const activeAppsCount = applications.filter((a) => a.stage !== 'archived').length;
  const totalVaultItems = 1 + applications.length + snapshots.length;

  const navItems: Array<{ id: AppRoute; label: string; icon: typeof FileText; badge?: number }> = [
    { id: 'master', label: 'Master Resume', icon: FileText },
    { id: 'tailor', label: 'Tailor & Apply', icon: SlidersHorizontal },
    { id: 'tracker', label: 'Job Tracker', icon: Kanban, badge: activeAppsCount },
    { id: 'landing', label: 'Home', icon: Home },
  ];

  return (
    <div className="print-shell flex min-h-screen flex-col bg-[var(--bg-canvas)] text-[var(--ink-primary)] lg:h-screen lg:flex-row lg:overflow-hidden">
      {/* Left Architectural Navigation Rail */}
      <aside className="no-print flex shrink-0 flex-col justify-between border-b border-[var(--border-subtle)] bg-[var(--bg-rail)] lg:w-[232px] lg:border-r lg:border-b-0">
        <div>
          <div className="flex items-center justify-between gap-2 px-4 py-4 lg:block">
            <button
              type="button"
              onClick={() => setRoute('landing')}
              className="flex items-center gap-2.5 text-left"
              title="Back to Home"
            >
              <img
                src="logo.png"
                alt="Resume Modifier logo"
                className="h-7 w-7 rounded-md border border-[var(--border-subtle)] object-cover"
              />
              <div>
                <h1 className="text-sm font-semibold tracking-[-0.02em] text-[var(--ink-primary)]">
                  Resume Modifier
                </h1>
                <p className="text-[11px] text-[var(--ink-secondary)]">{playbook.shortName}</p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setVaultModalOpen(true)}
              className="btn-secondary px-2.5 py-1.5 text-xs lg:hidden"
            >
              <Sparkles className="h-3.5 w-3.5 text-[var(--accent)]" />
              Vault &amp; AI
            </button>
          </div>

          <nav aria-label="Primary workspace" className="flex gap-1 overflow-x-auto px-3 pb-3 lg:flex-col lg:pb-0">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = route === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setRoute(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`inline-flex shrink-0 items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs font-medium transition-colors lg:w-full ${
                    active
                      ? 'border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--ink-primary)]'
                      : 'border-transparent text-[var(--ink-secondary)] hover:bg-[var(--bg-canvas)] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  <span className="inline-flex items-center gap-2">
                    <Icon className={`h-4 w-4 ${active ? 'text-[var(--accent)]' : ''}`} />
                    <span>{item.label}</span>
                  </span>
                  {item.badge !== undefined && (
                    <span className="tabular-nums rounded-full bg-[var(--bg-rail)] px-1.5 py-0.2 text-[10px] text-[var(--ink-secondary)]">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom Offline Vault & AI Mode Status */}
        <div className="hidden space-y-2 border-t border-[var(--border-subtle)] p-3 lg:block">
          <SaveStatusPill
            saving={saving}
            lastSavedAt={lastSavedAt}
            itemCount={totalVaultItems}
            onClick={() => setVaultModalOpen(true)}
          />
          <button
            type="button"
            onClick={() => setVaultModalOpen(true)}
            className="btn-secondary w-full justify-between px-3 py-2 text-xs"
          >
            <span className="inline-flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5 text-[var(--accent)]" />
              {llmSettings.apiKey.trim()
                ? `1-Click API (${llmSettings.provider.toUpperCase()})`
                : 'Chatbot Mode (Free)'}
            </span>
          </button>
        </div>
      </aside>

      {/* Main Workspace Surface */}
      <main className="print-shell min-w-0 flex-1 overflow-y-auto lg:overflow-hidden">
        {route === 'master' && <MasterStudioView />}
        {route === 'tailor' && <TailorStudioView />}
        {route === 'tracker' && <JobTrackerView />}
      </main>

      <VaultSettingsModal />
    </div>
  );
}
