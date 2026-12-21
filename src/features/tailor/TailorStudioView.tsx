import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Edit3,
  HelpCircle,
  KeyRound,
  Plus,
  ShieldCheck,
  Sparkles,
  Wand2,
} from 'lucide-react';
import type {
  ApplicationStage,
  CareerStreamId,
  CoverLetterTone,
  EvidenceEntry,
  JobApplication,
  VeracityAnswer,
  WorkMode,
} from '../../domain/types';
import {
  createEmptyCoverLetter,
  createEmptyOutreach,
  normalizeResumeData,
} from '../../domain/defaults';
import { CAREER_PLAYBOOKS, PLAYBOOK_LIST } from '../../domain/playbooks';
import { analyzeJdOffline } from '../../engines/analyzer';
import {
  generateOfflinePackage,
  type GeneratedApplicationPackage,
} from '../../engines/tailor';
import { buildApplicationPackagePrompt, parsePastedAiJson } from '../../engines/prompts';
import { generatePackageWithLlm } from '../../engines/llmClient';
import { useWorkspace } from '../../state/WorkspaceContext';
import { Tabs, type TabItem } from '../../ui/Tabs';
import { PromptBridgeCard } from '../../ui/PromptBridgeCard';
import { ResumeForm } from '../master/ResumeForm';
import { ResumePaperCanvas } from '../master/ResumePaperCanvas';
import { CoverLetterCanvas } from './CoverLetterCanvas';
import { OutreachBriefPanel } from './OutreachBriefPanel';

type TailorMethod = 'free_chat' | 'api_key' | 'offline';
type PackageSurface = 'setup' | 'resume' | 'cover_letter' | 'outreach';

const STAGE_OPTIONS: Array<{ value: ApplicationStage; label: string }> = [
  { value: 'saved', label: 'Saved' },
  { value: 'applied', label: 'Applied' },
  { value: 'screen', label: 'OA / Screen' },
  { value: 'interview', label: 'Interview' },
  { value: 'offer', label: 'Offer' },
  { value: 'archived', label: 'Archived' },
];

export function TailorStudioView() {
  const {
    profile,
    activeApplication,
    setActiveApplicationId,
    llmSettings,
    setVaultModalOpen,
    upsertEvidenceEntries,
    upsertApplication,
  } = useWorkspace();

  const hasApiKey = Boolean(llmSettings.apiKey.trim());

  const [surface, setSurface] = useState<PackageSurface>(
    activeApplication && activeApplication.matchScore > 0 ? 'resume' : 'setup'
  );
  const [company, setCompany] = useState(activeApplication?.company ?? '');
  const [roleTitle, setRoleTitle] = useState(activeApplication?.roleTitle ?? '');
  const [location, setLocation] = useState(activeApplication?.location ?? '');
  const [workMode, setWorkMode] = useState<WorkMode>(activeApplication?.workMode ?? 'hybrid');
  const [compensation, setCompensation] = useState(activeApplication?.compensation ?? '');
  const [jobUrl, setJobUrl] = useState(activeApplication?.jobUrl ?? '');
  const [streamId, setStreamId] = useState<CareerStreamId>(activeApplication?.streamId ?? profile.streamId);
  const [jd, setJd] = useState(activeApplication?.jobDescription ?? '');
  const [tone, setTone] = useState<CoverLetterTone>(activeApplication?.coverLetter.tone ?? 'technical');
  const [method, setMethod] = useState<TailorMethod>(hasApiKey ? 'api_key' : 'free_chat');
  const [answers, setAnswers] = useState<Record<string, VeracityAnswer>>({});
  const [busy, setBusy] = useState(false);
  const [apiError, setApiError] = useState('');
  const [bridgeError, setBridgeError] = useState('');

  useEffect(() => {
    if (activeApplication) {
      setCompany(activeApplication.company);
      setRoleTitle(activeApplication.roleTitle);
      setLocation(activeApplication.location);
      setWorkMode(activeApplication.workMode);
      setCompensation(activeApplication.compensation);
      setJobUrl(activeApplication.jobUrl);
      setStreamId(activeApplication.streamId);
      setJd(activeApplication.jobDescription);
      setTone(activeApplication.coverLetter.tone ?? 'technical');
      const map: Record<string, VeracityAnswer> = {};
      for (const a of activeApplication.veracityAnswers) {
        map[a.term] = a;
      }
      setAnswers(map);
      setSurface(activeApplication.jobDescription.trim() && activeApplication.matchScore > 0 ? 'resume' : 'setup');
    } else {
      setSurface('setup');
    }
  }, [activeApplication?.id]);

  const analysis = useMemo(() => {
    if (jd.trim().length < 20) return null;
    return analyzeJdOffline(jd, roleTitle, profile.resume, profile.rawNotes, profile.evidenceLedger, streamId);
  }, [jd, roleTitle, profile.resume, profile.rawNotes, profile.evidenceLedger, streamId]);

  const confirmedKeywords = useMemo(
    () => analysis?.keywords.filter((k) => k.tier === 'confirmed') ?? [],
    [analysis]
  );
  const verifyKeywords = useMemo(
    () => analysis?.keywords.filter((k) => k.tier === 'verify_before_use') ?? [],
    [analysis]
  );

  const normalizedAnswers: VeracityAnswer[] = useMemo(
    () =>
      verifyKeywords.map(
        (kw) => answers[kw.term] ?? { term: kw.term, decision: 'skip', evidenceNote: '' }
      ),
    [verifyKeywords, answers]
  );

  const packagePrompt = useMemo(() => {
    if (!analysis) return '';
    return buildApplicationPackagePrompt(
      profile.resume,
      profile.rawNotes,
      company,
      roleTitle,
      jd,
      analysis,
      normalizedAnswers,
      streamId,
      tone
    );
  }, [analysis, profile.resume, profile.rawNotes, company, roleTitle, jd, normalizedAnswers, streamId, tone]);

  const handleLoadSampleJd = () => {
    const sample = CAREER_PLAYBOOKS[streamId].sampleJd;
    setCompany(sample.company);
    setRoleTitle(sample.role);
    setLocation(sample.location);
    setCompensation('');
    setJd(sample.jd);
    setAnswers({});
    setApiError('');
    setBridgeError('');
  };

  const handleStartFreshJob = () => {
    setActiveApplicationId(null);
    setCompany('');
    setRoleTitle('');
    setLocation('');
    setCompensation('');
    setJobUrl('');
    setJd('');
    setAnswers({});
    setSurface('setup');
  };

  const commitPackageToApplication = async (pkg: GeneratedApplicationPackage) => {
    if (!analysis) return;

    if (normalizedAnswers.length > 0) {
      const now = new Date().toISOString();
      const entries: EvidenceEntry[] = normalizedAnswers.map((ans) => ({
        id: `ev-${ans.term.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
        keyword: ans.term,
        status: ans.decision === 'skip' ? 'excluded' : ans.decision,
        note: ans.evidenceNote.trim(),
        updatedAt: now,
      }));
      await upsertEvidenceEntries(entries);
    }

    const now = new Date().toISOString();
    const nextApp: JobApplication = {
      id: activeApplication?.id ?? `app-${Date.now()}`,
      profileId: profile.id,
      streamId,
      company: company.trim() || 'Target Company',
      roleTitle: roleTitle.trim() || analysis.targetTitles[0] || 'Target Role',
      location: location.trim(),
      workMode,
      compensation: compensation.trim(),
      jobUrl: jobUrl.trim(),
      stage: activeApplication?.stage ?? 'saved',
      appliedDate: activeApplication?.appliedDate ?? '',
      followUpDate: activeApplication?.followUpDate ?? '',
      notes: activeApplication?.notes ?? '',
      jobDescription: jd,
      matchScore: analysis.matchScore,
      analysis,
      veracityAnswers: normalizedAnswers,
      resume: normalizeResumeData(pkg.resume),
      coverLetter: pkg.coverLetter || createEmptyCoverLetter(profile.resume.name, company, roleTitle),
      outreach: pkg.outreach || createEmptyOutreach(),
      createdAt: activeApplication?.createdAt ?? now,
      updatedAt: now,
    };

    const saved = await upsertApplication(nextApp);
    setActiveApplicationId(saved.id);
    setSurface('resume');
  };

  const handleApplyPastedPackage = async (raw: string) => {
    setBridgeError('');
    try {
      const parsed = parsePastedAiJson<Partial<GeneratedApplicationPackage> & Partial<JobApplication['resume']>>(raw);
      // Accept either full { resume, coverLetter, outreach } package OR bare ResumeData JSON
      if (parsed.resume && typeof parsed.resume === 'object') {
        const fallbackOffline = analysis
          ? generateOfflinePackage(profile.resume, company, roleTitle, analysis, normalizedAnswers, streamId, tone)
          : null;
        await commitPackageToApplication({
          resume: normalizeResumeData(parsed.resume),
          coverLetter: parsed.coverLetter ?? fallbackOffline!.coverLetter,
          outreach: parsed.outreach ?? fallbackOffline!.outreach,
        });
      } else if (parsed.name || Array.isArray(parsed.experience)) {
        const fallbackOffline = generateOfflinePackage(
          profile.resume,
          company,
          roleTitle,
          analysis!,
          normalizedAnswers,
          streamId,
          tone
        );
        await commitPackageToApplication({
          resume: normalizeResumeData(parsed),
          coverLetter: fallbackOffline.coverLetter,
          outreach: fallbackOffline.outreach,
        });
      } else {
        throw new Error('JSON did not match expected Application Package or Resume structure.');
      }
    } catch (err) {
      setBridgeError(err instanceof Error ? err.message : 'Failed to parse AI JSON.');
    }
  };

  const handleRunApiPackage = async () => {
    if (!analysis) return;
    setApiError('');
    setBusy(true);
    try {
      const pkg = await generatePackageWithLlm(
        llmSettings,
        profile.resume,
        profile.rawNotes,
        company,
        roleTitle,
        jd,
        analysis,
        normalizedAnswers,
        streamId,
        tone
      );
      await commitPackageToApplication(pkg);
    } catch (err) {
      setApiError(
        `API call failed (${err instanceof Error ? err.message : 'error'}). You can use AI Chatbot (Free) anytime.`
      );
    } finally {
      setBusy(false);
    }
  };

  const handleRunOfflinePackage = async () => {
    if (!analysis) return;
    setBusy(true);
    try {
      const pkg = generateOfflinePackage(
        profile.resume,
        company,
        roleTitle,
        analysis,
        normalizedAnswers,
        streamId,
        tone
      );
      await commitPackageToApplication(pkg);
    } finally {
      setBusy(false);
    }
  };

  const surfaceTabs: Array<TabItem<PackageSurface>> = activeApplication
    ? [
        { id: 'setup', label: 'JD & Truth Check' },
        { id: 'resume', label: 'Tailored Resume' },
        { id: 'cover_letter', label: 'Cover Letter' },
        { id: 'outreach', label: 'Outreach & Interview Prep' },
      ]
    : [{ id: 'setup', label: 'New Application Package' }];

  return (
    <div className="print-shell flex h-full flex-col">
      {/* Top Application Context Header */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-5 pt-3 pb-0">
        <div className="flex flex-wrap items-center gap-4">
          {activeApplication ? (
            <div className="pb-2.5">
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-semibold text-[var(--ink-primary)]">
                  {activeApplication.roleTitle} @ {activeApplication.company}
                </h2>
                <span className="tabular-nums rounded-full bg-[var(--accent-tint)] px-2 py-0.5 text-[11px] font-semibold text-[var(--accent)]">
                  {activeApplication.matchScore}% match
                </span>
              </div>
            </div>
          ) : (
            <div className="pb-2.5">
              <h2 className="text-sm font-semibold text-[var(--ink-primary)]">
                Tailor Resume, Cover Letter &amp; Outreach
              </h2>
            </div>
          )}

          <Tabs label="Application workspace tabs" items={surfaceTabs} value={surface} onChange={setSurface} />
        </div>

        <div className="flex items-center gap-2 pb-2.5">
          {activeApplication && (
            <>
              <select
                aria-label="Application stage"
                value={activeApplication.stage}
                onChange={(e) =>
                  upsertApplication({
                    ...activeApplication,
                    stage: e.target.value as ApplicationStage,
                    appliedDate:
                      e.target.value === 'applied' && !activeApplication.appliedDate
                        ? new Date().toISOString().slice(0, 10)
                        : activeApplication.appliedDate,
                  })
                }
                className="rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs font-medium text-[var(--ink-primary)]"
              >
                {STAGE_OPTIONS.map((st) => (
                  <option key={st.value} value={st.value}>
                    Stage: {st.label}
                  </option>
                ))}
              </select>

              <button type="button" onClick={handleStartFreshJob} className="btn-secondary px-2.5 py-1 text-xs">
                <Plus className="h-3.5 w-3.5" />
                New Role
              </button>
            </>
          )}
        </div>
      </div>

      {/* Active Surface Body */}
      <div className="print-shell min-h-0 flex-1 overflow-y-auto">
        {surface === 'setup' && (
          <div className="mx-auto max-w-4xl space-y-6 p-5 sm:p-8">
            {/* Step 1: Job Details & JD */}
            <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold text-[var(--ink-primary)]">
                    Step 1: Role Details &amp; Job Description
                  </h3>
                  <p className="text-xs text-[var(--ink-secondary)]">
                    Saved automatically into your offline Job Tracker when you generate the package.
                  </p>
                </div>
                <button type="button" onClick={handleLoadSampleJd} className="btn-secondary px-2.5 py-1.5 text-xs">
                  <Sparkles className="h-3.5 w-3.5 text-[var(--accent)]" />
                  Load Sample JD
                </button>
              </div>

              <div className="mb-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label htmlFor="jd-company" className="mb-1 block text-xs font-medium text-[var(--ink-primary)]">
                    Company
                  </label>
                  <input
                    id="jd-company"
                    type="text"
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    placeholder="e.g., Visa / Razorpay / Biocon"
                    className="studio-input"
                  />
                </div>
                <div>
                  <label htmlFor="jd-role" className="mb-1 block text-xs font-medium text-[var(--ink-primary)]">
                    Target Role
                  </label>
                  <input
                    id="jd-role"
                    type="text"
                    value={roleTitle}
                    onChange={(e) => setRoleTitle(e.target.value)}
                    placeholder="e.g., Senior Applied AI Engineer"
                    className="studio-input"
                  />
                </div>
                <div>
                  <label htmlFor="jd-stream" className="mb-1 block text-xs font-medium text-[var(--ink-primary)]">
                    Career Stream
                  </label>
                  <select
                    id="jd-stream"
                    value={streamId}
                    onChange={(e) => setStreamId(e.target.value as CareerStreamId)}
                    className="studio-input"
                  >
                    {PLAYBOOK_LIST.map((pb) => (
                      <option key={pb.id} value={pb.id}>
                        {pb.shortName}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="mb-3 grid grid-cols-1 gap-3 sm:grid-cols-4">
                <div>
                  <label htmlFor="jd-loc" className="mb-1 block text-xs font-medium text-[var(--ink-secondary)]">
                    Location (Optional)
                  </label>
                  <input
                    id="jd-loc"
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="e.g., Bengaluru"
                    className="studio-input"
                  />
                </div>
                <div>
                  <label htmlFor="jd-mode" className="mb-1 block text-xs font-medium text-[var(--ink-secondary)]">
                    Work Mode
                  </label>
                  <select
                    id="jd-mode"
                    value={workMode}
                    onChange={(e) => setWorkMode(e.target.value as WorkMode)}
                    className="studio-input"
                  >
                    <option value="hybrid">Hybrid</option>
                    <option value="remote">Remote</option>
                    <option value="onsite">Onsite</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="jd-comp" className="mb-1 block text-xs font-medium text-[var(--ink-secondary)]">
                    Package / Comp (Optional)
                  </label>
                  <input
                    id="jd-comp"
                    type="text"
                    value={compensation}
                    onChange={(e) => setCompensation(e.target.value)}
                    placeholder="Enter your own"
                    className="studio-input"
                  />
                </div>
                <div>
                  <label htmlFor="jd-url" className="mb-1 block text-xs font-medium text-[var(--ink-secondary)]">
                    Job Posting URL (Optional)
                  </label>
                  <input
                    id="jd-url"
                    type="text"
                    value={jobUrl}
                    onChange={(e) => setJobUrl(e.target.value)}
                    placeholder="https://..."
                    className="studio-input"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="jd-textarea" className="mb-1 block text-xs font-medium text-[var(--ink-primary)]">
                  Job Description
                </label>
                <textarea
                  id="jd-textarea"
                  rows={5}
                  value={jd}
                  onChange={(e) => setJd(e.target.value)}
                  placeholder="Paste the full job description here..."
                  className="studio-input"
                />
              </div>
            </section>

            {/* Step 2: Instant Truth Check */}
            {analysis && (
              <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold text-[var(--ink-primary)]">Step 2: Quick Truth Check</h3>
                    <p className="text-xs text-[var(--ink-secondary)]">
                      Missing skills default to <strong>Skip</strong> so your Resume and Cover Letter never hallucinate
                      fake claims.
                    </p>
                  </div>
                  <span className="tabular-nums rounded-full bg-[var(--accent-tint)] px-3 py-1 text-xs font-semibold text-[var(--accent)]">
                    Baseline Match: {analysis.matchScore}%
                  </span>
                </div>

                {confirmedKeywords.length > 0 && (
                  <div className="mb-4">
                    <p className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-[var(--status-ok)]">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Confirmed in your Master Resume (
                      {confirmedKeywords.length})
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {confirmedKeywords.map((kw) => (
                        <span
                          key={kw.term}
                          className="rounded-md bg-[var(--status-ok-tint)] px-2 py-0.5 text-xs font-medium text-[var(--status-ok)]"
                        >
                          {kw.term}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {verifyKeywords.length === 0 ? (
                  <p className="text-xs font-medium text-[var(--status-ok)]">
                    All detected JD skills are already backed by your Master Resume.
                  </p>
                ) : (
                  <div>
                    <p className="mb-2.5 flex items-center gap-1.5 text-xs font-medium text-[var(--status-warn)]">
                      <HelpCircle className="h-3.5 w-3.5" /> Missing from your Master Resume ({verifyKeywords.length}) -
                      mark what is true:
                    </p>
                    <div className="divide-y divide-[var(--border-subtle)] rounded-lg border border-[var(--border-subtle)]">
                      {verifyKeywords.map((kw) => {
                        const ans = answers[kw.term] ?? { term: kw.term, decision: 'skip', evidenceNote: '' };
                        return (
                          <div key={kw.term} className="p-3">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="text-xs font-semibold text-[var(--ink-primary)]">{kw.term}</span>
                              <div className="flex flex-wrap gap-1.5 text-xs">
                                {(
                                  [
                                    ['skip', 'Skip'],
                                    ['support_only', 'Some exposure'],
                                    ['confirmed', 'Yes, I did this'],
                                  ] as const
                                ).map(([val, label]) => (
                                  <button
                                    key={val}
                                    type="button"
                                    aria-pressed={ans.decision === val}
                                    onClick={() =>
                                      setAnswers((prev) => ({
                                        ...prev,
                                        [kw.term]: { ...ans, decision: val },
                                      }))
                                    }
                                    className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
                                      ans.decision === val
                                        ? 'border-[var(--accent)] bg-[var(--accent-tint)] text-[var(--accent)]'
                                        : 'border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                                    }`}
                                  >
                                    {label}
                                  </button>
                                ))}
                              </div>
                            </div>

                            {ans.decision !== 'skip' && (
                              <input
                                type="text"
                                aria-label={`Proof note for ${kw.term}`}
                                value={ans.evidenceNote}
                                onChange={(e) =>
                                  setAnswers((prev) => ({
                                    ...prev,
                                    [kw.term]: { ...ans, evidenceNote: e.target.value },
                                  }))
                                }
                                placeholder={`Optional 1-line proof: how did you use ${kw.term}?`}
                                className="studio-input mt-2 text-xs"
                              />
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </section>
            )}

            {/* Step 3: Generate Complete Package */}
            {analysis && (
              <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-semibold text-[var(--ink-primary)]">
                      Step 3: Generate Application Package (Resume + Cover Letter + Outreach)
                    </h3>
                    <p className="text-xs text-[var(--ink-secondary)]">
                      Use your favorite AI chatbot for free, or connect an API key for 1-click convenience.
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <label htmlFor="pkg-tone" className="text-xs text-[var(--ink-secondary)]">
                      Cover Letter Tone:
                    </label>
                    <select
                      id="pkg-tone"
                      value={tone}
                      onChange={(e) => setTone(e.target.value as CoverLetterTone)}
                      className="rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2 py-1 text-xs font-medium text-[var(--ink-primary)]"
                    >
                      <option value="technical">Technical &amp; Direct</option>
                      <option value="executive">Executive</option>
                      <option value="warm">Warm</option>
                    </select>
                  </div>
                </div>

                <div className="mb-4 inline-flex flex-wrap gap-1 rounded-lg bg-[var(--bg-rail)] p-1">
                  {(
                    [
                      ['free_chat', 'AI Chatbot (Free, Recommended)'],
                      ['api_key', hasApiKey ? `1-Click API (${llmSettings.provider.toUpperCase()})` : '1-Click API (Convenience)'],
                      ['offline', 'Instant Offline'],
                    ] as const
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      aria-pressed={method === id}
                      onClick={() => setMethod(id)}
                      className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                        method === id
                          ? 'bg-[var(--bg-surface)] text-[var(--ink-primary)] shadow-2xs'
                          : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                {method === 'free_chat' && (
                  <PromptBridgeCard
                    title="One-Shot Package via Gemini, Claude, or ChatGPT"
                    description="This single prompt generates your Tailored Resume, Cover Letter, LinkedIn DM, and Interview Talking Points in one reply."
                    prompt={packagePrompt}
                    applyButtonLabel="Apply Package JSON & Open Documents"
                    onApplyResponse={handleApplyPastedPackage}
                    errorMessage={bridgeError}
                  />
                )}

                {method === 'api_key' && (
                  <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-4">
                    {hasApiKey ? (
                      <div className="space-y-3">
                        <p className="text-xs text-[var(--ink-secondary)]">
                          Connected to <strong>{llmSettings.provider.toUpperCase()}</strong> ({llmSettings.model}).
                          Generates your tailored Resume, Cover Letter, and Outreach Brief in one click.
                        </p>
                        {apiError && (
                          <p role="alert" className="text-xs font-medium text-[var(--status-err)]">
                            {apiError}
                          </p>
                        )}
                        <button
                          type="button"
                          disabled={busy}
                          onClick={handleRunApiPackage}
                          className="btn-primary"
                        >
                          <Wand2 className="h-4 w-4" />
                          {busy ? 'Generating Application Package...' : 'Generate Package Automatically'}
                        </button>
                      </div>
                    ) : (
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="max-w-[54ch]">
                          <p className="text-xs font-semibold text-[var(--ink-primary)]">Optional 1-click convenience</p>
                          <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
                            Use <strong>AI Chatbot (Free)</strong> anytime with zero setup. If you prefer skipping
                            copy-paste, connect your Gemini, OpenAI, or Claude API key.
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setVaultModalOpen(true)}
                          className="btn-secondary"
                        >
                          <KeyRound className="h-3.5 w-3.5" />
                          Connect API Key
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {method === 'offline' && (
                  <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-4">
                    <p className="mb-3 text-xs text-[var(--ink-secondary)]">
                      Builds your tailored Resume, formal Cover Letter, and Outreach Brief locally in 0ms without calling
                      any external AI.
                    </p>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={handleRunOfflinePackage}
                      className="btn-primary bg-[var(--ink-primary)] hover:bg-[#2c2a26]"
                    >
                      <ShieldCheck className="h-4 w-4" />
                      {busy ? 'Building...' : 'Build Offline Package & Open Documents'}
                    </button>
                  </div>
                )}
              </section>
            )}
          </div>
        )}

        {surface === 'resume' && activeApplication && (
          <div className="print-shell grid h-full grid-cols-1 lg:grid-cols-12">
            <div className="no-print flex flex-col border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] lg:col-span-5 lg:h-full lg:overflow-hidden lg:border-r lg:border-b-0">
              <div className="flex items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--accent-tint)] px-5 py-2 text-xs text-[var(--accent)]">
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <Edit3 className="h-3.5 w-3.5" />
                  Editing tailored resume for {activeApplication.company}
                </span>
                <button
                  type="button"
                  onClick={() => setSurface('cover_letter')}
                  className="font-semibold underline"
                >
                  Open Cover Letter
                </button>
              </div>
              <div className="min-h-0 flex-1">
                <ResumeForm
                  resume={activeApplication.resume}
                  streamId={activeApplication.streamId}
                  onChangeResume={(patch) =>
                    upsertApplication({
                      ...activeApplication,
                      resume: { ...activeApplication.resume, ...patch },
                    })
                  }
                  onCompleteAction={{
                    label: 'Review Cover Letter',
                    onClick: () => setSurface('cover_letter'),
                  }}
                />
              </div>
            </div>
            <div className="print-shell lg:col-span-7 lg:h-full lg:overflow-hidden">
              <ResumePaperCanvas
                resume={activeApplication.resume}
                streamId={activeApplication.streamId}
                baselineMaster={profile.resume}
                onChangeDensity={(density) =>
                  upsertApplication({
                    ...activeApplication,
                    resume: { ...activeApplication.resume, density },
                  })
                }
                filenameSuffix={`${activeApplication.company}_${activeApplication.roleTitle}`}
              />
            </div>
          </div>
        )}

        {surface === 'cover_letter' && activeApplication && (
          <div className="print-shell h-full">
            <CoverLetterCanvas
              letter={activeApplication.coverLetter}
              resume={activeApplication.resume}
              company={activeApplication.company}
              roleTitle={activeApplication.roleTitle}
              jobDescription={activeApplication.jobDescription}
              analysis={activeApplication.analysis}
              veracityAnswers={activeApplication.veracityAnswers}
              onChange={(coverLetter) => upsertApplication({ ...activeApplication, coverLetter })}
            />
          </div>
        )}

        {surface === 'outreach' && activeApplication && (
          <OutreachBriefPanel
            outreach={activeApplication.outreach}
            onChange={(outreach) => upsertApplication({ ...activeApplication, outreach })}
          />
        )}
      </div>
    </div>
  );
}
