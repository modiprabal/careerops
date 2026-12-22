import {
  ArrowRight,
  CheckCircle2,
  ClipboardCopy,
  Database,
  FileText,
  Kanban,
  Mail,
  ShieldCheck,
} from 'lucide-react';
import type { CareerStreamId } from '../../domain/types';
import { PLAYBOOK_LIST } from '../../domain/playbooks';
import { useWorkspace } from '../../state/WorkspaceContext';

export function LandingView() {
  const {
    profile,
    applications,
    setRoute,
    resetToBlankProfile,
    loadSampleIntoProfile,
  } = useWorkspace();

  const hasExistingWork = Boolean(profile.resume.name.trim() || applications.length > 0);

  const handleStartBlank = async (streamId?: CareerStreamId) => {
    await resetToBlankProfile(streamId);
    setRoute('master');
  };

  const handleStartSample = async (streamId: CareerStreamId) => {
    await loadSampleIntoProfile(streamId);
    setRoute('master');
  };

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--ink-primary)]">
      {/* Top Bar */}
      <header className="border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-4 sm:px-8">
          <div className="flex items-center gap-3">
            <img
              src="logo.png"
              alt="CareerOps logo"
              className="h-8 w-8 rounded-lg border border-[var(--border-subtle)] object-cover"
            />
            <span className="text-sm font-semibold tracking-[-0.02em] text-[var(--ink-primary)]">
              CareerOps
            </span>
          </div>

          <div className="flex items-center gap-2">
            {hasExistingWork && (
              <button
                type="button"
                onClick={() => setRoute('master')}
                className="btn-secondary"
              >
                Continue Workspace
              </button>
            )}
            <button
              type="button"
              onClick={() => setRoute('master')}
              className="btn-primary"
            >
              Open Studio
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </header>

      <main>
        {/* Hero */}
        <section className="mx-auto max-w-6xl px-5 pt-14 pb-16 sm:px-8 lg:pt-20 lg:pb-20">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <h1 className="max-w-[18ch] text-4xl font-bold leading-[1.08] tracking-[-0.03em] text-[var(--ink-primary)] sm:text-5xl">
                Tailor honest ATS resumes, cover letters, and job applications for free.
              </h1>
              <p className="mt-5 max-w-[58ch] text-base leading-relaxed text-[var(--ink-secondary)]">
                Start free with the AI chatbot you already use. Maintain one offline Master Resume, paste a Job
                Description, copy <strong className="font-semibold text-[var(--ink-primary)]">one prompt</strong> into{' '}
                <strong className="font-semibold text-[var(--ink-primary)]">Gemini, Claude, or ChatGPT</strong>, and
                get a verified ATS Resume, Cover Letter, and Outreach Brief. Prefer 1-click convenience? Connect your
                own API key anytime.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => handleStartBlank('software_ai')}
                  className="btn-primary px-5 py-3 text-sm"
                >
                  Start Blank Resume
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => handleStartSample('software_ai')}
                  className="btn-secondary px-5 py-3 text-sm"
                >
                  Explore Live Sample
                </button>
              </div>

              <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-[var(--ink-secondary)]">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[var(--status-ok)]" />
                  Chatbot-first (no API key required)
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5 text-[var(--accent)]" />
                  Zero-hallucination truth check
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Database className="h-3.5 w-3.5 text-[var(--accent)]" />
                  100% offline IndexedDB vault
                </span>
              </div>
            </div>

            {/* Mechanism Panel */}
            <div className="lg:col-span-5">
              <div className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-5 shadow-sm">
                <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
                  <span className="text-xs font-semibold text-[var(--ink-primary)]">
                    Complete Career Application OS
                  </span>
                  <span className="rounded-full bg-[var(--status-ok-tint)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--status-ok)]">
                    Chatbot First
                  </span>
                </div>

                <div className="mt-4 space-y-3.5">
                  <div className="flex items-start gap-3">
                    <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[var(--accent-tint)] text-[var(--accent)]">
                      <FileText className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-[var(--ink-primary)]">
                        Master Resume + Offline Checkpoints
                      </p>
                      <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
                        Import PDF/DOCX locally, save named checkpoints, and export clean single-column OpenXML{' '}
                        <code className="font-mono">.docx</code> &amp; PDF.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[var(--status-warn-tint)] text-[var(--status-warn)]">
                      <Mail className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-[var(--ink-primary)]">
                        One-Shot Resume + Cover Letter + Outreach
                      </p>
                      <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
                        Tick which missing JD skills are actually true, then generate your tailored Resume, Cover
                        Letter, LinkedIn DM, and Interview Prep in one step.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[var(--status-ok-tint)] text-[var(--status-ok)]">
                      <Kanban className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-[var(--ink-primary)]">
                        Offline Job Application CRM
                      </p>
                      <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
                        Track applications across Kanban &amp; Table views with stages, compensation, follow-up dates,
                        and linked documents.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex items-center gap-2 rounded-lg bg-[var(--bg-subtle)] px-3 py-2 text-[11px] text-[var(--ink-secondary)]">
                  <ClipboardCopy className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />
                  <span>Prefer 1-click convenience? Plug in your Gemini, OpenAI, or Claude API key anytime.</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Career Stream Playbooks */}
        <section className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] py-14">
          <div className="mx-auto max-w-6xl px-5 sm:px-8">
            <div className="mb-6">
              <h2 className="text-lg font-semibold tracking-[-0.02em] text-[var(--ink-primary)]">
                Built for Technical &amp; Specialized Career Streams
              </h2>
              <p className="mt-1 text-xs text-[var(--ink-secondary)]">
                Each stream adapts page-length budgets, ATS skill taxonomies, acronym expansion checks, and compliance
                guardrails.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {PLAYBOOK_LIST.filter((pb) => pb.id !== 'custom').map((pb) => (
                <div
                  key={pb.id}
                  className="flex flex-col justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4"
                >
                  <div>
                    <h3 className="text-sm font-semibold text-[var(--ink-primary)]">{pb.shortName}</h3>
                    <p className="mt-1 text-xs leading-relaxed text-[var(--ink-secondary)]">{pb.tagline}</p>
                    <p className="mt-3 text-[11px] text-[var(--ink-tertiary)]">
                      Target: {pb.recommendedPages.max} page{pb.recommendedPages.max > 1 ? 's' : ''} (
                      {pb.recommendedPages.maxWords} words)
                    </p>
                  </div>
                  <div className="mt-4 flex items-center gap-2 border-t border-[var(--border-subtle)] pt-3">
                    <button
                      type="button"
                      onClick={() => handleStartBlank(pb.id)}
                      className="btn-primary px-2.5 py-1.5 text-xs"
                    >
                      Start Blank
                    </button>
                    <button
                      type="button"
                      onClick={() => handleStartSample(pb.id)}
                      className="btn-secondary px-2.5 py-1.5 text-xs"
                    >
                      Load Sample
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[var(--border-subtle)] bg-[var(--bg-rail)] py-6">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-5 text-xs text-[var(--ink-secondary)] sm:px-8">
          <span>CareerOps. Local-first resume creation, job tracking, and full job application CRM; your vault stays in your browser.</span>
          <button
            type="button"
            onClick={() => setRoute('master')}
            className="font-semibold text-[var(--accent)] hover:underline"
          >
            Enter Studio
          </button>
        </div>
      </footer>
    </div>
  );
}
