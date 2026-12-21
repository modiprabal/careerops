import { useMemo, useState, type FormEvent } from 'react';
import {
  Copy,
  Download,
  ExternalLink,
  FileText,
  Kanban,
  Mail,
  Plus,
  Search,
  Table2,
  Trash2,
} from 'lucide-react';
import type { ApplicationStage, JobApplication, WorkMode } from '../../domain/types';
import { createTrackedJobDraft } from '../../domain/defaults';
import { CAREER_PLAYBOOKS } from '../../domain/playbooks';
import { buildAtsDocxBlob, triggerFileDownload } from '../../engines/exporters/docxResume';
import { buildCoverLetterDocxBlob } from '../../engines/exporters/docxCoverLetter';
import { sanitizeFilename } from '../../engines/exporters/markdown';
import { useWorkspace } from '../../state/WorkspaceContext';
import { Modal } from '../../ui/Modal';

const STAGES: Array<{ id: ApplicationStage; label: string }> = [
  { id: 'saved', label: 'Saved' },
  { id: 'applied', label: 'Applied' },
  { id: 'screen', label: 'OA / Screen' },
  { id: 'interview', label: 'Interview' },
  { id: 'offer', label: 'Offer' },
  { id: 'archived', label: 'Archived' },
];

export function JobTrackerView() {
  const {
    profile,
    applications,
    upsertApplication,
    removeApplication,
    duplicateApplication,
    setActiveApplicationId,
    setRoute,
  } = useWorkspace();

  const [layout, setLayout] = useState<'table' | 'kanban'>('table');
  const [query, setQuery] = useState('');
  const [stageFilter, setStageFilter] = useState<'all' | ApplicationStage>('all');
  const [addOpen, setAddOpen] = useState(false);

  // Quick-add draft fields
  const [draftCompany, setDraftCompany] = useState('');
  const [draftRole, setDraftRole] = useState('');
  const [draftLocation, setDraftLocation] = useState('');
  const [draftMode, setDraftMode] = useState<WorkMode>('hybrid');
  const [draftComp, setDraftComp] = useState('');
  const [draftUrl, setDraftUrl] = useState('');
  const [draftStage, setDraftStage] = useState<ApplicationStage>('saved');
  const [draftJd, setDraftJd] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return applications.filter((app) => {
      if (stageFilter !== 'all' && app.stage !== stageFilter) return false;
      if (!q) return true;
      return (
        app.company.toLowerCase().includes(q) ||
        app.roleTitle.toLowerCase().includes(q) ||
        app.location.toLowerCase().includes(q) ||
        CAREER_PLAYBOOKS[app.streamId].shortName.toLowerCase().includes(q)
      );
    });
  }, [applications, query, stageFilter]);

  const stats = useMemo(() => {
    const active = applications.filter((a) => a.stage !== 'archived').length;
    const appliedOrBeyond = applications.filter((a) =>
      ['applied', 'screen', 'interview', 'offer'].includes(a.stage)
    ).length;
    const interviewing = applications.filter((a) => ['screen', 'interview'].includes(a.stage)).length;
    const offers = applications.filter((a) => a.stage === 'offer').length;
    return { active, appliedOrBeyond, interviewing, offers };
  }, [applications]);

  const handleOpenInStudio = (app: JobApplication) => {
    setActiveApplicationId(app.id);
    setRoute('tailor');
  };

  const handleDownloadResume = async (app: JobApplication) => {
    const blob = await buildAtsDocxBlob(app.resume, app.streamId);
    triggerFileDownload(
      blob,
      `${sanitizeFilename(app.resume.name, `${app.company}_${app.roleTitle}_Resume`)}.docx`
    );
  };

  const handleDownloadCoverLetter = async (app: JobApplication) => {
    const blob = await buildCoverLetterDocxBlob(app.coverLetter, app.resume);
    triggerFileDownload(
      blob,
      `${sanitizeFilename(app.resume.name, `${app.company}_Cover_Letter`)}.docx`
    );
  };

  const handleCreateJob = async (e: FormEvent, openTailorAfter: boolean) => {
    e.preventDefault();
    const created = createTrackedJobDraft(profile, {
      company: draftCompany,
      roleTitle: draftRole,
      location: draftLocation,
      workMode: draftMode,
      compensation: draftComp,
      jobUrl: draftUrl,
      stage: draftStage,
      jobDescription: draftJd,
    });
    const saved = await upsertApplication(created);
    setAddOpen(false);
    setDraftCompany('');
    setDraftRole('');
    setDraftLocation('');
    setDraftComp('');
    setDraftUrl('');
    setDraftJd('');
    if (openTailorAfter) {
      setActiveApplicationId(saved.id);
      setRoute('tailor');
    }
  };

  return (
    <div className="flex h-full flex-col overflow-hidden">
      {/* Top CRM Header & Pipeline Metrics */}
      <div className="border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-6 py-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold tracking-[-0.015em] text-[var(--ink-primary)]">
              Job Application Tracker
            </h2>
            <p className="text-xs text-[var(--ink-secondary)]">
              Offline pipeline linked directly to each role&apos;s tailored Resume, Cover Letter, and Outreach Brief.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-4 border-r border-[var(--border-subtle)] pr-4 text-xs">
              <div>
                <span className="text-[var(--ink-tertiary)]">Active </span>
                <strong className="tabular-nums font-semibold text-[var(--ink-primary)]">{stats.active}</strong>
              </div>
              <div>
                <span className="text-[var(--ink-tertiary)]">Applied </span>
                <strong className="tabular-nums font-semibold text-[var(--ink-primary)]">{stats.appliedOrBeyond}</strong>
              </div>
              <div>
                <span className="text-[var(--ink-tertiary)]">Interviews </span>
                <strong className="tabular-nums font-semibold text-[var(--accent)]">{stats.interviewing}</strong>
              </div>
              <div>
                <span className="text-[var(--ink-tertiary)]">Offers </span>
                <strong className="tabular-nums font-semibold text-[var(--status-ok)]">{stats.offers}</strong>
              </div>
            </div>

            <div className="inline-flex rounded-lg bg-[var(--bg-rail)] p-0.5">
              <button
                type="button"
                aria-pressed={layout === 'table'}
                onClick={() => setLayout('table')}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium ${
                  layout === 'table'
                    ? 'bg-[var(--bg-surface)] text-[var(--ink-primary)] shadow-2xs'
                    : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                }`}
              >
                <Table2 className="h-3.5 w-3.5" />
                Table
              </button>
              <button
                type="button"
                aria-pressed={layout === 'kanban'}
                onClick={() => setLayout('kanban')}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium ${
                  layout === 'kanban'
                    ? 'bg-[var(--bg-surface)] text-[var(--ink-primary)] shadow-2xs'
                    : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                }`}
              >
                <Kanban className="h-3.5 w-3.5" />
                Board
              </button>
            </div>

            <button type="button" onClick={() => setAddOpen(true)} className="btn-primary">
              <Plus className="h-3.5 w-3.5" />
              Add Job
            </button>
          </div>
        </div>

        {/* Filter bar */}
        <search className="mt-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="relative min-w-[220px] max-w-md flex-1">
            <label htmlFor="crm-search" className="sr-only">
              Search tracked applications
            </label>
            <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[var(--ink-tertiary)]" />
            <input
              id="crm-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search company, role, location, or stream..."
              className="studio-input py-1.5 pl-8 text-xs"
            />
          </div>

          {layout === 'table' && (
            <div className="flex flex-wrap items-center gap-1">
              {(['all', ...STAGES.map((s) => s.id)] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStageFilter(st)}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium capitalize ${
                    stageFilter === st
                      ? 'bg-[var(--ink-primary)] text-white'
                      : 'text-[var(--ink-secondary)] hover:bg-[var(--bg-rail)]'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          )}
        </search>
      </div>

      {/* Main CRM Body */}
      <div className="min-h-0 flex-1 overflow-auto p-6">
        {applications.length === 0 ? (
          <div className="mx-auto max-w-lg rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-subtle)] p-10 text-center">
            <p className="text-sm font-semibold text-[var(--ink-primary)]">Your Job Pipeline is Empty</p>
            <p className="mt-1 text-xs text-[var(--ink-secondary)]">
              Save a job posting here to track deadlines and compensation, or go to <strong>Tailor &amp; Apply</strong>{' '}
              to generate your first tailored Resume and Cover Letter package.
            </p>
            <div className="mt-4 flex justify-center gap-2">
              <button type="button" onClick={() => setAddOpen(true)} className="btn-secondary">
                <Plus className="h-3.5 w-3.5" />
                Add Job to Pipeline
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveApplicationId(null);
                  setRoute('tailor');
                }}
                className="btn-primary"
              >
                Tailor New Package
              </button>
            </div>
          </div>
        ) : layout === 'kanban' ? (
          <div className="grid min-w-[1120px] grid-cols-6 gap-3.5">
            {STAGES.map((col) => {
              const items = filtered.filter((a) => a.stage === col.id);
              return (
                <section
                  key={col.id}
                  aria-label={col.label}
                  className="flex flex-col rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-2.5"
                >
                  <div className="mb-2.5 flex items-center justify-between px-1">
                    <h3 className="text-xs font-semibold text-[var(--ink-primary)]">{col.label}</h3>
                    <span className="tabular-nums rounded-full bg-[var(--bg-rail)] px-2 py-0.5 text-[11px] font-medium text-[var(--ink-secondary)]">
                      {items.length}
                    </span>
                  </div>

                  <div className="space-y-2.5">
                    {items.map((app) => (
                      <article
                        key={app.id}
                        className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3"
                      >
                        <div className="flex items-start justify-between gap-1.5">
                          <div className="min-w-0">
                            <p className="truncate text-xs font-semibold text-[var(--ink-primary)]">{app.company}</p>
                            <p className="truncate text-xs text-[var(--ink-secondary)]">{app.roleTitle}</p>
                          </div>
                          {app.matchScore > 0 && (
                            <span className="tabular-nums shrink-0 rounded-full bg-[var(--accent-tint)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--accent)]">
                              {app.matchScore}%
                            </span>
                          )}
                        </div>

                        {(app.location || app.compensation) && (
                          <p className="mt-1.5 truncate text-[11px] text-[var(--ink-tertiary)]">
                            {[app.location, app.compensation].filter(Boolean).join(' · ')}
                          </p>
                        )}

                        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-1.5 border-t border-[var(--border-subtle)] pt-2">
                          <select
                            aria-label={`Move ${app.company}`}
                            value={app.stage}
                            onChange={(e) =>
                              upsertApplication({
                                ...app,
                                stage: e.target.value as ApplicationStage,
                              })
                            }
                            className="max-w-[82px] truncate rounded border border-[var(--border-strong)] bg-[var(--bg-surface)] px-1.5 py-0.5 text-[11px] text-[var(--ink-secondary)]"
                          >
                            {STAGES.map((s) => (
                              <option key={s.id} value={s.id}>
                                {s.label}
                              </option>
                            ))}
                          </select>

                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleOpenInStudio(app)}
                              className="rounded bg-[var(--accent)] px-2 py-0.5 text-[11px] font-medium text-white hover:bg-[var(--accent-hover)]"
                            >
                              {app.matchScore > 0 ? 'Package' : 'Tailor'}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDownloadResume(app)}
                              title="Download Resume .docx"
                              className="rounded p-1 text-[var(--ink-secondary)] hover:bg-[var(--bg-rail)]"
                            >
                              <FileText className="h-3.5 w-3.5" />
                            </button>
                            {app.coverLetter.opening && (
                              <button
                                type="button"
                                onClick={() => handleDownloadCoverLetter(app)}
                                title="Download Cover Letter .docx"
                                className="rounded p-1 text-[var(--ink-secondary)] hover:bg-[var(--bg-rail)]"
                              >
                                <Mail className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      </article>
                    ))}
                  </div>
                </section>
              );
            })}
          </div>
        ) : (
          <div
            tabIndex={0}
            role="region"
            aria-label="Job applications table"
            className="overflow-auto rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]"
          >
            <table className="w-full border-separate border-spacing-0 text-left text-xs">
              <thead className="sticky top-0 z-10 bg-[var(--bg-subtle)] text-[var(--ink-secondary)]">
                <tr>
                  <th className="border-b border-[var(--border-subtle)] px-4 py-2.5 font-medium">Company &amp; Role</th>
                  <th className="border-b border-[var(--border-subtle)] px-4 py-2.5 font-medium">Location</th>
                  <th className="border-b border-[var(--border-subtle)] px-4 py-2.5 font-medium">Package</th>
                  <th className="border-b border-[var(--border-subtle)] px-4 py-2.5 font-medium">Match</th>
                  <th className="border-b border-[var(--border-subtle)] px-4 py-2.5 font-medium">Stage</th>
                  <th className="border-b border-[var(--border-subtle)] px-4 py-2.5 font-medium">Follow-up</th>
                  <th className="border-b border-[var(--border-subtle)] px-4 py-2.5 text-right font-medium">
                    Documents &amp; Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {filtered.map((app) => (
                  <tr key={app.id} className="hover:bg-[var(--bg-subtle)]">
                    <th scope="row" className="px-4 py-3 font-normal">
                      <div className="flex items-center gap-1.5">
                        <span className="font-semibold text-[var(--ink-primary)]">{app.company}</span>
                        {app.jobUrl && /^https?:\/\//i.test(app.jobUrl.trim()) && (
                          <a
                            href={app.jobUrl.trim()}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label="Open job link"
                            className="text-[var(--accent)]"
                          >
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                      </div>
                      <p className="text-[var(--ink-secondary)]">{app.roleTitle}</p>
                    </th>
                    <td className="px-4 py-3 text-[var(--ink-secondary)]">
                      {[app.location, app.workMode].filter(Boolean).join(' · ') || '-'}
                    </td>
                    <td className="px-4 py-3">
                      <input
                        type="text"
                        aria-label={`Package for ${app.company}`}
                        value={app.compensation}
                        onChange={(e) => upsertApplication({ ...app, compensation: e.target.value })}
                        placeholder="Add package..."
                        className="w-28 rounded border border-transparent bg-transparent px-1.5 py-0.5 text-xs text-[var(--ink-primary)] placeholder:text-[var(--ink-tertiary)] hover:border-[var(--border-subtle)] focus:border-[var(--accent)] focus:bg-[var(--bg-surface)]"
                      />
                    </td>
                    <td className="px-4 py-3">
                      {app.matchScore > 0 ? (
                        <span className="tabular-nums rounded-full bg-[var(--accent-tint)] px-2 py-0.5 font-semibold text-[var(--accent)]">
                          {app.matchScore}%
                        </span>
                      ) : (
                        <span className="text-[var(--ink-tertiary)]">Not tailored</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <select
                        aria-label={`Stage for ${app.company}`}
                        value={app.stage}
                        onChange={(e) =>
                          upsertApplication({
                            ...app,
                            stage: e.target.value as ApplicationStage,
                          })
                        }
                        className="rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2 py-1 text-xs font-medium text-[var(--ink-primary)]"
                      >
                        {STAGES.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.label}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-4 py-3">
                      <input
                        type="date"
                        aria-label={`Follow-up date for ${app.company}`}
                        value={app.followUpDate}
                        onChange={(e) => upsertApplication({ ...app, followUpDate: e.target.value })}
                        className="rounded border border-[var(--border-subtle)] bg-transparent px-1.5 py-0.5 text-xs text-[var(--ink-secondary)]"
                      />
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => handleOpenInStudio(app)}
                          className="btn-primary whitespace-nowrap px-2.5 py-1 text-xs"
                        >
                          {app.matchScore > 0 ? 'Open Package' : 'Tailor'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDownloadResume(app)}
                          title="Download Resume .docx"
                          className="btn-secondary p-1.5"
                        >
                          <Download className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDownloadCoverLetter(app)}
                          title="Download Cover Letter .docx"
                          className="btn-secondary p-1.5"
                        >
                          <Mail className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => duplicateApplication(app)}
                          title="Duplicate"
                          className="btn-secondary p-1.5"
                        >
                          <Copy className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeApplication(app.id)}
                          title="Delete"
                          className="btn-secondary p-1.5 hover:border-[var(--status-err)] hover:text-[var(--status-err)]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Quick Add Job Modal */}
      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Save Job to Pipeline" maxWidthClass="max-w-xl">
        <form onSubmit={(e) => handleCreateJob(e, false)} className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="add-company" className="mb-1 block text-xs font-medium text-[var(--ink-primary)]">
                Company
              </label>
              <input
                id="add-company"
                required
                type="text"
                value={draftCompany}
                onChange={(e) => setDraftCompany(e.target.value)}
                placeholder="e.g., Stripe / Atlassian"
                className="studio-input"
              />
            </div>
            <div>
              <label htmlFor="add-role" className="mb-1 block text-xs font-medium text-[var(--ink-primary)]">
                Role Title
              </label>
              <input
                id="add-role"
                required
                type="text"
                value={draftRole}
                onChange={(e) => setDraftRole(e.target.value)}
                placeholder="e.g., Senior AI Engineer"
                className="studio-input"
              />
            </div>
            <div>
              <label htmlFor="add-loc" className="mb-1 block text-xs font-medium text-[var(--ink-secondary)]">
                Location
              </label>
              <input
                id="add-loc"
                type="text"
                value={draftLocation}
                onChange={(e) => setDraftLocation(e.target.value)}
                placeholder="e.g., Bengaluru"
                className="studio-input"
              />
            </div>
            <div>
              <label htmlFor="add-comp" className="mb-1 block text-xs font-medium text-[var(--ink-secondary)]">
                Package / Compensation (Optional)
              </label>
              <input
                id="add-comp"
                type="text"
                value={draftComp}
                onChange={(e) => setDraftComp(e.target.value)}
                placeholder="Enter your own"
                className="studio-input"
              />
            </div>
            <div>
              <label htmlFor="add-mode" className="mb-1 block text-xs font-medium text-[var(--ink-secondary)]">
                Work Mode
              </label>
              <select
                id="add-mode"
                value={draftMode}
                onChange={(e) => setDraftMode(e.target.value as WorkMode)}
                className="studio-input"
              >
                <option value="hybrid">Hybrid</option>
                <option value="remote">Remote</option>
                <option value="onsite">Onsite</option>
              </select>
            </div>
            <div>
              <label htmlFor="add-stage" className="mb-1 block text-xs font-medium text-[var(--ink-secondary)]">
                Initial Stage
              </label>
              <select
                id="add-stage"
                value={draftStage}
                onChange={(e) => setDraftStage(e.target.value as ApplicationStage)}
                className="studio-input"
              >
                {STAGES.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="add-url" className="mb-1 block text-xs font-medium text-[var(--ink-secondary)]">
                Job Posting URL (Optional)
              </label>
              <input
                id="add-url"
                type="text"
                value={draftUrl}
                onChange={(e) => setDraftUrl(e.target.value)}
                placeholder="https://..."
                className="studio-input"
              />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="add-jd" className="mb-1 block text-xs font-medium text-[var(--ink-secondary)]">
                Job Description (Optional - paste now or later)
              </label>
              <textarea
                id="add-jd"
                rows={4}
                value={draftJd}
                onChange={(e) => setDraftJd(e.target.value)}
                placeholder="Paste JD to tailor Resume & Cover Letter..."
                className="studio-input"
              />
            </div>
          </div>

          <div className="flex flex-wrap justify-end gap-2">
            <button type="button" onClick={() => setAddOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn-secondary">
              Save to Tracker
            </button>
            <button
              type="button"
              disabled={!draftCompany.trim() || !draftRole.trim()}
              onClick={(e) => handleCreateJob(e as unknown as FormEvent, true)}
              className="btn-primary"
            >
              Save &amp; Tailor Package
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
