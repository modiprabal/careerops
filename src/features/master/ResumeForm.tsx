import { useMemo, useState } from 'react';
import { ArrowRight, ChevronDown, ChevronUp, Plus, Sparkles, Trash2 } from 'lucide-react';
import type {
  CareerStreamId,
  DateDisplayFormat,
  ExperienceItem,
  ResumeData,
  SkillGroup,
} from '../../domain/types';
import { CAREER_PLAYBOOKS, PLAYBOOK_LIST } from '../../domain/playbooks';
import {
  buildFormatExperiencePrompt,
  buildFormatSkillsPrompt,
  parsePastedAiJson,
} from '../../engines/prompts';
import { Tabs, type TabItem } from '../../ui/Tabs';
import { PromptBridgeCard } from '../../ui/PromptBridgeCard';

type FormTab = 'basics' | 'skills' | 'experience' | 'projects_edu';

interface ResumeFormProps {
  resume: ResumeData;
  streamId: CareerStreamId;
  rawNotes?: string;
  showStreamSelector?: boolean;
  onChangeStream?: (streamId: CareerStreamId) => void;
  onChangeResume: (patch: Partial<ResumeData>) => void;
  onChangeRawNotes?: (notes: string) => void;
  onCompleteAction?: { label: string; onClick: () => void };
}

const DATE_FORMATS: Array<{ value: DateDisplayFormat; label: string }> = [
  { value: 'MM/YYYY', label: '05/2025 - Present' },
  { value: 'Mon YYYY', label: 'May 2025 - Present' },
  { value: 'YYYY', label: '2025 - Present' },
];

export function ResumeForm({
  resume,
  streamId,
  rawNotes,
  showStreamSelector = false,
  onChangeStream,
  onChangeResume,
  onChangeRawNotes,
  onCompleteAction,
}: ResumeFormProps) {
  const [tab, setTab] = useState<FormTab>('basics');
  const [skillsAiOpen, setSkillsAiOpen] = useState(false);
  const [rawSkillsInput, setRawSkillsInput] = useState('');
  const [skillsAiError, setSkillsAiError] = useState('');

  const [expAiOpen, setExpAiOpen] = useState(false);
  const [rawExpInput, setRawExpInput] = useState('');
  const [expAiError, setExpAiError] = useState('');

  const playbook = CAREER_PLAYBOOKS[streamId];
  const dateFormat: DateDisplayFormat = resume.dateFormat ?? 'MM/YYYY';

  const nonEmptyExpCount = resume.experience.filter((e) => e.title.trim() || e.company.trim()).length;
  const nonEmptySkillCount = resume.skills.filter((s) => s.category.trim() || s.items.trim()).length;

  const tabs: Array<TabItem<FormTab>> = [
    { id: 'basics', label: 'Basics' },
    { id: 'skills', label: 'Summary & Skills', badge: nonEmptySkillCount || undefined },
    { id: 'experience', label: 'Experience', badge: nonEmptyExpCount || undefined },
    { id: 'projects_edu', label: 'Projects & Education' },
  ];

  const skillsPrompt = useMemo(
    () =>
      buildFormatSkillsPrompt(
        rawSkillsInput.trim() ||
          resume.skills.map((s) => `${s.category}: ${s.items}`).join('\n') ||
          'Paste your raw skills list here',
        streamId
      ),
    [rawSkillsInput, resume.skills, streamId]
  );

  const experiencePrompt = useMemo(
    () =>
      buildFormatExperiencePrompt(
        rawExpInput.trim() || 'Paste rough job roles, responsibilities, and metrics here',
        streamId,
        dateFormat
      ),
    [rawExpInput, streamId, dateFormat]
  );

  const handleApplySkillsJson = (rawResponse: string) => {
    setSkillsAiError('');
    try {
      const parsed = parsePastedAiJson<{ skills?: SkillGroup[] }>(rawResponse);
      if (!Array.isArray(parsed.skills) || parsed.skills.length === 0) {
        throw new Error('JSON must include a non-empty "skills" array.');
      }
      onChangeResume({
        skills: parsed.skills.map((s, idx) => ({
          id: s.id || `sk-ai-${Date.now()}-${idx}`,
          category: String(s.category ?? ''),
          items: String(s.items ?? ''),
        })),
      });
      setSkillsAiOpen(false);
      setRawSkillsInput('');
    } catch (err) {
      setSkillsAiError(err instanceof Error ? err.message : 'Failed to parse skills JSON.');
    }
  };

  const handleApplyExperienceJson = (rawResponse: string) => {
    setExpAiError('');
    try {
      const parsed = parsePastedAiJson<{ experience?: ExperienceItem[] }>(rawResponse);
      if (!Array.isArray(parsed.experience) || parsed.experience.length === 0) {
        throw new Error('JSON must include a non-empty "experience" array.');
      }
      const normalized: ExperienceItem[] = parsed.experience.map((e, idx) => ({
        id: e.id || `exp-ai-${Date.now()}-${idx}`,
        title: String(e.title ?? ''),
        company: String(e.company ?? ''),
        location: String(e.location ?? ''),
        dates: String(e.dates ?? ''),
        bullets: Array.isArray(e.bullets) ? e.bullets.map(String) : [],
      }));
      const existing = resume.experience.filter(
        (e) => e.title.trim() || e.company.trim() || e.bullets.some((b) => b.trim())
      );
      onChangeResume({ experience: [...normalized, ...existing] });
      setExpAiOpen(false);
      setRawExpInput('');
    } catch (err) {
      setExpAiError(err instanceof Error ? err.message : 'Failed to parse experience JSON.');
    }
  };

  const currentIdx = tabs.findIndex((t) => t.id === tab);
  const nextTab = tabs[currentIdx + 1];

  return (
    <div className="flex h-full flex-col">
      <div className="border-b border-[var(--border-subtle)] px-5">
        <Tabs label="Resume editor sections" items={tabs} value={tab} onChange={setTab} />
      </div>

      <div className="flex-1 overflow-y-auto px-5 py-5">
        {tab === 'basics' && (
          <div className="space-y-5">
            {showStreamSelector && onChangeStream && (
              <div>
                <label htmlFor="stream-select" className="mb-1 block text-xs font-medium text-[var(--ink-primary)]">
                  Career Stream Playbook
                </label>
                <select
                  id="stream-select"
                  value={streamId}
                  onChange={(e) => onChangeStream(e.target.value as CareerStreamId)}
                  className="studio-input"
                >
                  {PLAYBOOK_LIST.map((pb) => (
                    <option key={pb.id} value={pb.id}>
                      {pb.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label htmlFor="res-name" className="mb-1 block text-xs font-medium text-[var(--ink-primary)]">
                  Full Name
                </label>
                <input
                  id="res-name"
                  type="text"
                  value={resume.name}
                  placeholder="e.g., Prabal Modi"
                  onChange={(e) => onChangeResume({ name: e.target.value })}
                  className="studio-input"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="res-headline" className="mb-1 block text-xs font-medium text-[var(--ink-primary)]">
                  Target Headline
                </label>
                <input
                  id="res-headline"
                  type="text"
                  value={resume.headline}
                  placeholder={`e.g., ${playbook.emergingRoles[0]}`}
                  onChange={(e) => onChangeResume({ headline: e.target.value })}
                  className="studio-input"
                />
              </div>

              <div>
                <label htmlFor="res-email" className="mb-1 block text-xs font-medium text-[var(--ink-primary)]">
                  Email
                </label>
                <input
                  id="res-email"
                  type="email"
                  value={resume.email}
                  placeholder="e.g., modiprabal@gmail.com"
                  onChange={(e) => onChangeResume({ email: e.target.value })}
                  autoCorrect="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  className="studio-input"
                />
              </div>

              <div>
                <label htmlFor="res-phone" className="mb-1 block text-xs font-medium text-[var(--ink-primary)]">
                  Phone
                </label>
                <input
                  id="res-phone"
                  type="tel"
                  value={resume.phone}
                  placeholder="e.g., +91-7355765828"
                  onChange={(e) => onChangeResume({ phone: e.target.value })}
                  className="studio-input"
                />
              </div>
            </div>

            <div className="border-t border-[var(--border-subtle)] pt-4">
              <h3 className="mb-3 text-xs font-semibold text-[var(--ink-secondary)]">Optional Details &amp; Links</h3>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="res-location" className="mb-1 block text-xs font-medium text-[var(--ink-primary)]">
                    Location (Optional)
                  </label>
                  <input
                    id="res-location"
                    type="text"
                    value={resume.location}
                    placeholder="e.g., Bengaluru, India"
                    onChange={(e) => onChangeResume({ location: e.target.value })}
                    className="studio-input"
                  />
                </div>
                <div>
                  <label htmlFor="res-linkedin" className="mb-1 block text-xs font-medium text-[var(--ink-primary)]">
                    LinkedIn (Optional)
                  </label>
                  <input
                    id="res-linkedin"
                    type="text"
                    value={resume.linkedin}
                    placeholder="e.g., linkedin.com/in/modiprabal"
                    onChange={(e) => onChangeResume({ linkedin: e.target.value })}
                    autoCorrect="off"
                    autoCapitalize="none"
                    spellCheck={false}
                    className="studio-input"
                  />
                </div>
                <div>
                  <label htmlFor="res-github" className="mb-1 block text-xs font-medium text-[var(--ink-primary)]">
                    GitHub (Optional)
                  </label>
                  <input
                    id="res-github"
                    type="text"
                    value={resume.github}
                    placeholder="e.g., github.com/modiprabal"
                    onChange={(e) => onChangeResume({ github: e.target.value })}
                    autoCorrect="off"
                    autoCapitalize="none"
                    spellCheck={false}
                    className="studio-input"
                  />
                </div>
                <div>
                  <label htmlFor="res-portfolio" className="mb-1 block text-xs font-medium text-[var(--ink-primary)]">
                    Portfolio / Website (Optional)
                  </label>
                  <input
                    id="res-portfolio"
                    type="text"
                    value={resume.portfolio}
                    placeholder="e.g., modiprabal.github.io"
                    onChange={(e) => onChangeResume({ portfolio: e.target.value })}
                    autoCorrect="off"
                    autoCapitalize="none"
                    spellCheck={false}
                    className="studio-input"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="res-other" className="mb-1 block text-xs font-medium text-[var(--ink-primary)]">
                    Google Scholar / Kaggle / Other Link (Optional)
                  </label>
                  <input
                    id="res-other"
                    type="text"
                    value={resume.otherLink}
                    placeholder="e.g., scholar.google.com/citations?user=..."
                    onChange={(e) => onChangeResume({ otherLink: e.target.value })}
                    autoCorrect="off"
                    autoCapitalize="none"
                    spellCheck={false}
                    className="studio-input"
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {tab === 'skills' && (
          <div className="space-y-6">
            <div>
              <label htmlFor="res-summary" className="mb-1 block text-xs font-medium text-[var(--ink-primary)]">
                Professional Summary
              </label>
              <textarea
                id="res-summary"
                rows={4}
                value={resume.summary}
                placeholder="e.g., Applied AI & Systems Engineer in Bengaluru building production LLM pipelines, FastAPI services, and distributed automation..."
                onChange={(e) => onChangeResume({ summary: e.target.value })}
                className="studio-input leading-relaxed"
              />
            </div>

            <div className="border-t border-[var(--border-subtle)] pt-5">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-xs font-semibold text-[var(--ink-primary)]">Custom Skill Categories</h3>
                  <p className="text-[11px] text-[var(--ink-secondary)]">
                    Name any custom category, click a suggestion chip, or organize a raw list with AI.
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    aria-expanded={skillsAiOpen}
                    onClick={() => setSkillsAiOpen((o) => !o)}
                    className="btn-secondary px-2.5 py-1 text-xs text-[var(--accent)]"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    Format with AI
                    {skillsAiOpen ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onChangeResume({
                        skills: [...resume.skills, { id: `sk-${Date.now()}`, category: '', items: '' }],
                      })
                    }
                    className="btn-secondary px-2.5 py-1 text-xs"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add Category
                  </button>
                </div>
              </div>

              {/* Quick optional preset chips */}
              <div className="mb-3 flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] text-[var(--ink-tertiary)]">Suggestions:</span>
                {playbook.skillCategoryPresets.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => {
                      const emptyIdx = resume.skills.findIndex((s) => !s.category.trim());
                      if (emptyIdx !== -1) {
                        const next = [...resume.skills];
                        next[emptyIdx] = { ...next[emptyIdx], category: preset };
                        onChangeResume({ skills: next });
                      } else {
                        onChangeResume({
                          skills: [...resume.skills, { id: `sk-${Date.now()}`, category: preset, items: '' }],
                        });
                      }
                    }}
                    className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2.5 py-0.5 text-[11px] text-[var(--ink-secondary)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
                  >
                    + {preset}
                  </button>
                ))}
              </div>

              {skillsAiOpen && (
                <div className="mb-4 space-y-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3.5">
                  <div>
                    <label htmlFor="raw-skills-ai" className="mb-1 block text-xs font-medium text-[var(--ink-primary)]">
                      Paste raw / unorganized skills
                    </label>
                    <textarea
                      id="raw-skills-ai"
                      rows={2}
                      value={rawSkillsInput}
                      onChange={(e) => setRawSkillsInput(e.target.value)}
                      placeholder="e.g., Python, FastAPI, Docker, Snowflake, AWS Bedrock, PyTorch, SQL, Next.js..."
                      className="studio-input text-xs"
                    />
                  </div>
                  <PromptBridgeCard
                    title="Organize Skills via Gemini, Claude, or ChatGPT"
                    description="Copies your raw list into a formatting prompt. Paste the JSON reply to populate custom groups."
                    prompt={skillsPrompt}
                    applyButtonLabel="Apply Formatted Skills"
                    onApplyResponse={handleApplySkillsJson}
                    errorMessage={skillsAiError}
                  />
                </div>
              )}

              <div className="divide-y divide-[var(--border-subtle)]">
                {resume.skills.map((sk, idx) => (
                  <div key={sk.id} className="space-y-2 py-3 first:pt-0">
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        aria-label={`Skill category ${idx + 1}`}
                        value={sk.category}
                        onChange={(e) => {
                          const next = [...resume.skills];
                          next[idx] = { ...sk, category: e.target.value };
                          onChangeResume({ skills: next });
                        }}
                        placeholder="Custom category name (e.g., Core Stack, Domain Systems)"
                        className="studio-input font-medium"
                      />
                      <button
                        type="button"
                        aria-label="Remove skill category"
                        onClick={() => onChangeResume({ skills: resume.skills.filter((_, i) => i !== idx) })}
                        className="rounded-lg p-2 text-[var(--ink-secondary)] hover:bg-[var(--status-err-tint)] hover:text-[var(--status-err)]"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                    <textarea
                      rows={2}
                      aria-label={`Skills for ${sk.category || `category ${idx + 1}`}`}
                      value={sk.items}
                      onChange={(e) => {
                        const next = [...resume.skills];
                        next[idx] = { ...sk, items: e.target.value };
                        onChangeResume({ skills: next });
                      }}
                      placeholder="Comma-separated skills..."
                      className="studio-input"
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {tab === 'experience' && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <label htmlFor="date-format-select" className="text-xs font-medium text-[var(--ink-secondary)]">
                  Date Style:
                </label>
                <select
                  id="date-format-select"
                  value={dateFormat}
                  onChange={(e) => onChangeResume({ dateFormat: e.target.value as DateDisplayFormat })}
                  className="rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2 py-1 text-xs font-medium text-[var(--ink-primary)]"
                >
                  {DATE_FORMATS.map((df) => (
                    <option key={df.value} value={df.value}>
                      {df.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  aria-expanded={expAiOpen}
                  onClick={() => setExpAiOpen((o) => !o)}
                  className="btn-secondary px-2.5 py-1 text-xs text-[var(--accent)]"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  Add with AI
                  {expAiOpen ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onChangeResume({
                      experience: [
                        ...resume.experience,
                        { id: `exp-${Date.now()}`, title: '', company: '', location: '', dates: '', bullets: [''] },
                      ],
                    })
                  }
                  className="btn-secondary px-2.5 py-1 text-xs"
                >
                  <Plus className="h-3.5 w-3.5" /> Add Role
                </button>
              </div>
            </div>

            {expAiOpen && (
              <div className="space-y-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3.5">
                <div>
                  <label htmlFor="raw-exp-ai" className="mb-1 block text-xs font-medium text-[var(--ink-primary)]">
                    Paste rough work history or notes
                  </label>
                  <textarea
                    id="raw-exp-ai"
                    rows={3}
                    value={rawExpInput}
                    onChange={(e) => setRawExpInput(e.target.value)}
                    placeholder="e.g., Senior Data Scientist at Sigmoid (Aug 2024 - May 2025, Bengaluru): built Claude Text-to-SQL on AWS Bedrock..."
                    className="studio-input text-xs"
                  />
                </div>
                <PromptBridgeCard
                  title="Format & Add Experience via Gemini, Claude, or ChatGPT"
                  description="Formats bullets in honest XYZ style matching your chosen date format."
                  prompt={experiencePrompt}
                  applyButtonLabel="Add Parsed Experience"
                  onApplyResponse={handleApplyExperienceJson}
                  errorMessage={expAiError}
                />
              </div>
            )}

            <div className="divide-y divide-[var(--border-subtle)]">
              {resume.experience.map((exp, expIdx) => (
                <div key={exp.id} className="space-y-3 py-4 first:pt-0">
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <input
                      type="text"
                      aria-label="Job title"
                      value={exp.title}
                      onChange={(e) => {
                        const next = [...resume.experience];
                        next[expIdx] = { ...exp, title: e.target.value };
                        onChangeResume({ experience: next });
                      }}
                      placeholder="Job Title"
                      className="studio-input font-medium"
                    />
                    <input
                      type="text"
                      aria-label="Company"
                      value={exp.company}
                      onChange={(e) => {
                        const next = [...resume.experience];
                        next[expIdx] = { ...exp, company: e.target.value };
                        onChangeResume({ experience: next });
                      }}
                      placeholder="Company"
                      className="studio-input"
                    />
                    <input
                      type="text"
                      aria-label="Location"
                      value={exp.location}
                      onChange={(e) => {
                        const next = [...resume.experience];
                        next[expIdx] = { ...exp, location: e.target.value };
                        onChangeResume({ experience: next });
                      }}
                      placeholder="e.g., Bengaluru, India"
                      className="studio-input"
                    />
                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        aria-label="Dates"
                        value={exp.dates}
                        onChange={(e) => {
                          const next = [...resume.experience];
                          next[expIdx] = { ...exp, dates: e.target.value };
                          onChangeResume({ experience: next });
                        }}
                        placeholder={
                          dateFormat === 'Mon YYYY'
                            ? 'May 2025 - Present'
                            : dateFormat === 'YYYY'
                              ? '2025 - Present'
                              : '05/2025 - Present'
                        }
                        className="studio-input"
                      />
                      <button
                        type="button"
                        aria-label="Remove role"
                        onClick={() =>
                          onChangeResume({ experience: resume.experience.filter((_, i) => i !== expIdx) })
                        }
                        className="rounded-lg p-2 text-[var(--ink-secondary)] hover:bg-[var(--status-err-tint)] hover:text-[var(--status-err)]"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  <div className="space-y-2">
                    {exp.bullets.map((bullet, bIdx) => (
                      <div key={bIdx} className="flex items-start gap-1.5">
                        <textarea
                          rows={2}
                          aria-label={`Bullet ${bIdx + 1}`}
                          value={bullet}
                          onChange={(e) => {
                            const next = [...resume.experience];
                            const bullets = [...exp.bullets];
                            bullets[bIdx] = e.target.value;
                            next[expIdx] = { ...exp, bullets };
                            onChangeResume({ experience: next });
                          }}
                          placeholder="Accomplished [X] as measured by [Y], by doing [Z]..."
                          className="studio-input"
                        />
                        <button
                          type="button"
                          aria-label="Remove bullet"
                          onClick={() => {
                            const next = [...resume.experience];
                            next[expIdx] = { ...exp, bullets: exp.bullets.filter((_, i) => i !== bIdx) };
                            onChangeResume({ experience: next });
                          }}
                          className="rounded-lg p-2 text-[var(--ink-tertiary)] hover:bg-[var(--status-err-tint)] hover:text-[var(--status-err)]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={() => {
                        const next = [...resume.experience];
                        next[expIdx] = { ...exp, bullets: [...exp.bullets, ''] };
                        onChangeResume({ experience: next });
                      }}
                      className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent)] hover:underline"
                    >
                      <Plus className="h-3.5 w-3.5" /> Add Bullet
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'projects_edu' && (
          <div className="space-y-6">
            {/* Key Projects */}
            <div>
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-xs font-semibold text-[var(--ink-primary)]">Key Projects (Optional)</h3>
                <button
                  type="button"
                  onClick={() =>
                    onChangeResume({
                      projects: [
                        ...resume.projects,
                        { id: `proj-${Date.now()}`, name: '', subtitle: '', link: '', bullets: [''] },
                      ],
                    })
                  }
                  className="btn-secondary px-2.5 py-1 text-xs"
                >
                  <Plus className="h-3.5 w-3.5" /> Add Project
                </button>
              </div>
              {resume.projects.length === 0 ? (
                <p className="text-xs text-[var(--ink-secondary)]">
                  Add independent systems, open-source builds, or capstone projects.
                </p>
              ) : (
                <div className="divide-y divide-[var(--border-subtle)]">
                  {resume.projects.map((proj, pIdx) => (
                    <div key={proj.id} className="space-y-2 py-3 first:pt-0">
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                        <input
                          type="text"
                          value={proj.name}
                          onChange={(e) => {
                            const next = [...resume.projects];
                            next[pIdx] = { ...proj, name: e.target.value };
                            onChangeResume({ projects: next });
                          }}
                          placeholder="Project Name"
                          className="studio-input font-medium"
                        />
                        <input
                          type="text"
                          value={proj.subtitle}
                          onChange={(e) => {
                            const next = [...resume.projects];
                            next[pIdx] = { ...proj, subtitle: e.target.value };
                            onChangeResume({ projects: next });
                          }}
                          placeholder="Stack / Subtitle"
                          className="studio-input"
                        />
                        <div className="flex gap-1.5">
                          <input
                            type="text"
                            value={proj.link}
                            onChange={(e) => {
                              const next = [...resume.projects];
                              next[pIdx] = { ...proj, link: e.target.value };
                              onChangeResume({ projects: next });
                            }}
                            placeholder="Link or [Label](https://...)"
                            className="studio-input"
                          />
                          <button
                            type="button"
                            aria-label="Remove project"
                            onClick={() =>
                              onChangeResume({ projects: resume.projects.filter((_, i) => i !== pIdx) })
                            }
                            className="rounded-lg p-2 text-[var(--ink-secondary)] hover:bg-[var(--status-err-tint)] hover:text-[var(--status-err)]"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                      <div className="space-y-2">
                        {proj.bullets.map((b, bIdx) => (
                          <div key={bIdx} className="flex items-start gap-1.5">
                            <textarea
                              rows={2}
                              aria-label={`Project bullet ${bIdx + 1}`}
                              value={b}
                              onChange={(e) => {
                                const next = [...resume.projects];
                                const bullets = [...proj.bullets];
                                bullets[bIdx] = e.target.value;
                                next[pIdx] = { ...proj, bullets };
                                onChangeResume({ projects: next });
                              }}
                              placeholder="Project outcome & architecture..."
                              className="studio-input"
                            />
                            <button
                              type="button"
                              aria-label="Remove project bullet"
                              onClick={() => {
                                const next = [...resume.projects];
                                next[pIdx] = { ...proj, bullets: proj.bullets.filter((_, i) => i !== bIdx) };
                                onChangeResume({ projects: next });
                              }}
                              className="rounded-lg p-2 text-[var(--ink-tertiary)] hover:bg-[var(--status-err-tint)] hover:text-[var(--status-err)]"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ))}
                        <button
                          type="button"
                          onClick={() => {
                            const next = [...resume.projects];
                            next[pIdx] = { ...proj, bullets: [...proj.bullets, ''] };
                            onChangeResume({ projects: next });
                          }}
                          className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent)] hover:underline"
                        >
                          <Plus className="h-3.5 w-3.5" /> Add Project Bullet
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Education */}
            <div className="border-t border-[var(--border-subtle)] pt-5">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-xs font-semibold text-[var(--ink-primary)]">Education</h3>
                <button
                  type="button"
                  onClick={() =>
                    onChangeResume({
                      education: [
                        ...resume.education,
                        { id: `edu-${Date.now()}`, degree: '', institution: '', location: '', dates: '', details: [] },
                      ],
                    })
                  }
                  className="btn-secondary px-2.5 py-1 text-xs"
                >
                  <Plus className="h-3.5 w-3.5" /> Add Degree
                </button>
              </div>
              <div className="divide-y divide-[var(--border-subtle)]">
                {resume.education.map((edu, idx) => (
                  <div key={edu.id} className="space-y-2 py-3 first:pt-0">
                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        aria-label="Degree"
                        value={edu.degree}
                        onChange={(e) => {
                          const next = [...resume.education];
                          next[idx] = { ...edu, degree: e.target.value };
                          onChangeResume({ education: next });
                        }}
                        placeholder="e.g., B.Tech in Metallurgical and Materials Engineering"
                        className="studio-input font-medium"
                      />
                      <button
                        type="button"
                        aria-label="Remove degree"
                        onClick={() => onChangeResume({ education: resume.education.filter((_, i) => i !== idx) })}
                        className="rounded-lg p-2 text-[var(--ink-secondary)] hover:bg-[var(--status-err-tint)] hover:text-[var(--status-err)]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                      <input
                        type="text"
                        aria-label="Institution"
                        value={edu.institution}
                        onChange={(e) => {
                          const next = [...resume.education];
                          next[idx] = { ...edu, institution: e.target.value };
                          onChangeResume({ education: next });
                        }}
                        placeholder="e.g., Indian Institute of Technology (IIT) Roorkee"
                        className="studio-input"
                      />
                      <input
                        type="text"
                        aria-label="Education location"
                        value={edu.location}
                        onChange={(e) => {
                          const next = [...resume.education];
                          next[idx] = { ...edu, location: e.target.value };
                          onChangeResume({ education: next });
                        }}
                        placeholder="e.g., Roorkee, India"
                        className="studio-input"
                      />
                      <input
                        type="text"
                        aria-label="Education dates"
                        value={edu.dates}
                        onChange={(e) => {
                          const next = [...resume.education];
                          next[idx] = { ...edu, dates: e.target.value };
                          onChangeResume({ education: next });
                        }}
                        placeholder="2017 - 2021"
                        className="studio-input"
                      />
                    </div>
                    <input
                      type="text"
                      aria-label="Education CGPA or details"
                      value={edu.details.join(' | ')}
                      onChange={(e) => {
                        const next = [...resume.education];
                        const details = e.target.value
                          ? e.target.value.split('|').map((s) => s.trim())
                          : [];
                        next[idx] = { ...edu, details };
                        onChangeResume({ education: next });
                      }}
                      placeholder="CGPA / Honors (optional, e.g., CGPA: 8.03 / 10.0)"
                      className="studio-input"
                    />
                  </div>
                ))}
              </div>
            </div>

            <div className="border-t border-[var(--border-subtle)] pt-5">
              <label htmlFor="pub-notes" className="mb-1 block text-xs font-medium text-[var(--ink-primary)]">
                {playbook.publicationsSectionTitle} (Optional, one per line)
              </label>
              <textarea
                id="pub-notes"
                rows={3}
                value={resume.publicationsOrPatents.join('\n')}
                onChange={(e) => onChangeResume({ publicationsOrPatents: e.target.value.split('\n') })}
                placeholder="Publications, patents, or tape-outs..."
                className="studio-input"
              />
            </div>

            <div>
              <label htmlFor="cert-notes" className="mb-1 block text-xs font-medium text-[var(--ink-primary)]">
                Certifications (Optional, one per line)
              </label>
              <textarea
                id="cert-notes"
                rows={2}
                value={resume.certifications.join('\n')}
                onChange={(e) => onChangeResume({ certifications: e.target.value.split('\n') })}
                placeholder="Relevant certifications..."
                className="studio-input"
              />
            </div>

            {onChangeRawNotes && (
              <div className="border-t border-[var(--border-subtle)] pt-5">
                <label htmlFor="raw-notes" className="mb-1 block text-xs font-medium text-[var(--ink-primary)]">
                  Extra Career Notes (Used as truth context during tailoring)
                </label>
                <textarea
                  id="raw-notes"
                  rows={3}
                  value={rawNotes ?? ''}
                  onChange={(e) => onChangeRawNotes(e.target.value)}
                  placeholder="Extra verified metrics, internal docs, or project context..."
                  className="studio-input"
                />
              </div>
            )}
          </div>
        )}
      </div>

      {/* Bottom section progression bar */}
      <div className="flex items-center justify-between gap-2 border-t border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-5 py-3">
        {nextTab ? (
          <>
            <span className="text-xs text-[var(--ink-secondary)]">Continue editing</span>
            <button type="button" onClick={() => setTab(nextTab.id)} className="btn-secondary">
              Next: {nextTab.label}
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </>
        ) : onCompleteAction ? (
          <>
            <span className="text-xs text-[var(--ink-secondary)]">Ready for the next step?</span>
            <button type="button" onClick={onCompleteAction.onClick} className="btn-primary">
              {onCompleteAction.label}
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </>
        ) : (
          <span className="text-xs text-[var(--ink-secondary)]">All sections updated</span>
        )}
      </div>
    </div>
  );
}
