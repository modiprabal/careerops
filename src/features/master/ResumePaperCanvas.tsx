import { useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Diff,
  Download,
  FileCode2,
  FileText,
  Info,
  Printer,
} from 'lucide-react';
import type { CareerStreamId, PaperDensity, ResumeData } from '../../domain/types';
import { CAREER_PLAYBOOKS } from '../../domain/playbooks';
import { auditResume } from '../../engines/linter';
import { computeResumeDiff } from '../../engines/analyzer';
import { formatDateRange } from '../../engines/date';
import { buildAtsDocxBlob, buildContactItems, triggerFileDownload } from '../../engines/exporters/docxResume';
import { buildMarkdownResume, sanitizeFilename } from '../../engines/exporters/markdown';

interface ResumePaperCanvasProps {
  resume: ResumeData;
  streamId: CareerStreamId;
  baselineMaster?: ResumeData;
  onChangeDensity?: (density: PaperDensity) => void;
  filenameSuffix?: string;
}

export function ResumePaperCanvas({
  resume,
  streamId,
  baselineMaster,
  onChangeDensity,
  filenameSuffix = 'Resume',
}: ResumePaperCanvasProps) {
  const [exportStatus, setExportStatus] = useState('');
  const [auditOpen, setAuditOpen] = useState(false);
  const [showDiff, setShowDiff] = useState(Boolean(baselineMaster));

  const playbook = CAREER_PLAYBOOKS[streamId];
  const report = useMemo(() => auditResume(resume, streamId), [resume, streamId]);
  const diff = useMemo(
    () => (baselineMaster ? computeResumeDiff(baselineMaster, resume) : null),
    [baselineMaster, resume]
  );

  const contactItems = useMemo(() => buildContactItems(resume), [resume]);

  const isEffectivelyEmpty =
    !resume.name.trim() &&
    !resume.headline.trim() &&
    !resume.summary.trim() &&
    resume.experience.every((e) => !e.title.trim() && e.bullets.every((b) => !b.trim()));

  const handleDocxExport = async () => {
    setExportStatus('Building .docx...');
    try {
      const blob = await buildAtsDocxBlob(resume, streamId);
      triggerFileDownload(blob, `${sanitizeFilename(resume.name, filenameSuffix)}.docx`);
      setExportStatus('Downloaded .docx');
    } catch (err) {
      setExportStatus(`Failed: ${err instanceof Error ? err.message : 'Error'}`);
    }
  };

  const handleMarkdownExport = () => {
    const md = buildMarkdownResume(resume, streamId);
    triggerFileDownload(
      new Blob([md], { type: 'text/markdown;charset=utf-8' }),
      `${sanitizeFilename(resume.name, filenameSuffix)}.md`
    );
    setExportStatus('Downloaded .md');
  };

  const handleJsonExport = () => {
    triggerFileDownload(
      new Blob([JSON.stringify(resume, null, 2)], { type: 'application/json' }),
      `${sanitizeFilename(resume.name, filenameSuffix)}.json`
    );
    setExportStatus('Downloaded .json');
  };

  const hasErrors = report.issues.some((i) => i.severity === 'error');
  const hasWarnings = report.issues.some((i) => i.severity === 'warning');

  return (
    <div className="flex h-full flex-col">
      {/* Paper Desk Toolbar */}
      <div className="no-print flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            aria-expanded={auditOpen}
            onClick={() => setAuditOpen((o) => !o)}
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold transition-colors ${
              isEffectivelyEmpty
                ? 'bg-[var(--bg-rail)] text-[var(--ink-secondary)]'
                : report.score >= 88 && !hasErrors
                  ? 'bg-[var(--status-ok-tint)] text-[var(--status-ok)]'
                  : hasErrors
                    ? 'bg-[var(--status-err-tint)] text-[var(--status-err)]'
                    : hasWarnings
                      ? 'bg-[var(--status-warn-tint)] text-[var(--status-warn)]'
                      : 'bg-[var(--accent-tint)] text-[var(--accent)]'
            }`}
          >
            {report.score >= 88 && !isEffectivelyEmpty ? (
              <CheckCircle2 className="h-3.5 w-3.5" />
            ) : hasErrors ? (
              <AlertCircle className="h-3.5 w-3.5" />
            ) : (
              <AlertTriangle className="h-3.5 w-3.5" />
            )}
            <span className="tabular-nums">
              {isEffectivelyEmpty ? 'ATS Audit' : `ATS ${report.score}/100`}
            </span>
            {auditOpen ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
          </button>

          {!isEffectivelyEmpty && (
            <span className="tabular-nums text-xs text-[var(--ink-secondary)]">
              {report.wordCount}w (~{report.estimatedPages}p)
            </span>
          )}

          {onChangeDensity && (
            <select
              aria-label="Paper density"
              value={resume.density ?? 'standard'}
              onChange={(e) => onChangeDensity(e.target.value as PaperDensity)}
              className="rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2 py-1 text-xs font-medium text-[var(--ink-primary)]"
            >
              <option value="compact">Compact</option>
              <option value="standard">Standard</option>
              <option value="spacious">Spacious</option>
            </select>
          )}

          {diff && (diff.headlineChanged || diff.summaryChanged || diff.changedBulletsCount > 0) && (
            <button
              type="button"
              aria-pressed={showDiff}
              onClick={() => setShowDiff((s) => !s)}
              className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-xs font-medium ${
                showDiff
                  ? 'border-[var(--status-ok)] bg-[var(--status-ok-tint)] text-[var(--status-ok)]'
                  : 'border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--ink-secondary)]'
              }`}
            >
              <Diff className="h-3.5 w-3.5" />
              Diff
            </button>
          )}

          {exportStatus && (
            <span role="status" aria-live="polite" className="text-xs text-[var(--accent)]">
              {exportStatus}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button type="button" onClick={handleDocxExport} className="btn-primary py-1.5 text-xs">
            <Download className="h-3.5 w-3.5" />
            .docx
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="btn-secondary px-2.5 py-1.5 text-xs"
          >
            <Printer className="h-3.5 w-3.5" />
            PDF
          </button>
          <button
            type="button"
            onClick={handleMarkdownExport}
            aria-label="Export Markdown"
            className="btn-secondary px-2 py-1.5 text-xs"
          >
            <FileText className="h-3.5 w-3.5" />
            .md
          </button>
          <button
            type="button"
            onClick={handleJsonExport}
            aria-label="Export JSON"
            className="btn-secondary px-2 py-1.5 text-xs"
          >
            <FileCode2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Collapsible 2026 ATS Audit Drawer */}
      {auditOpen && (
        <div className="no-print border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-5 py-4">
          <p className="mb-2.5 max-w-[70ch] text-xs text-[var(--ink-secondary)]">{playbook.guardrailSummary}</p>
          {playbook.ndaReminder && (
            <div className="mb-3 rounded-lg border border-[#e5d4b6] bg-[var(--status-warn-tint)] px-3 py-2 text-xs text-[var(--status-warn)]">
              <strong className="font-semibold">NDA Reminder:</strong> {playbook.ndaReminder}
            </div>
          )}
          {report.issues.length === 0 ? (
            <p className="text-xs font-medium text-[var(--status-ok)]">
              All 2026 ATS checks pass: single-column hierarchy, standard dates, XYZ metrics, skill backing, and stream
              rules.
            </p>
          ) : (
            <ul className="space-y-2">
              {report.issues.map((issue) => (
                <li
                  key={issue.id}
                  className="flex items-start gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2 text-xs"
                >
                  {issue.severity === 'error' ? (
                    <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--status-err)]" />
                  ) : issue.severity === 'warning' ? (
                    <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--status-warn)]" />
                  ) : (
                    <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />
                  )}
                  <div>
                    <p className="font-medium text-[var(--ink-primary)]">{issue.message}</p>
                    <p className="mt-0.5 text-[var(--ink-secondary)]">{issue.suggestion}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* Paper Canvas */}
      <div className="flex-1 overflow-y-auto p-5 sm:p-7">
        <article
          data-density={resume.density ?? 'standard'}
          className="print-only-container ats-paper mx-auto max-w-[8.2in] rounded-sm px-8 py-9 sm:px-11 sm:py-10"
        >
          {isEffectivelyEmpty ? (
            <div className="py-16 text-center">
              <p className="text-sm font-semibold text-[#152a45]">Your Live ATS Resume Sheet</p>
              <p className="mx-auto mt-1.5 max-w-[44ch] text-xs text-[#52525b]">
                Start typing in the editor on the left, click <strong>Import</strong> to extract an existing PDF/DOCX,
                or click <strong>Load Sample</strong> to preview a complete resume.
              </p>
            </div>
          ) : (
            <>
              <header className="ats-section text-center">
                <h2 className="ats-name">{resume.name || 'Your Name'}</h2>
                {resume.headline && (
                  <p className={`ats-headline mt-0.5 ${showDiff && diff?.headlineChanged ? 'diff-highlight' : ''}`}>
                    {resume.headline}
                  </p>
                )}
                {contactItems.length > 0 && (
                  <p className="mt-1 text-[9pt] text-[#4b5563]">{contactItems.join('  |  ')}</p>
                )}
              </header>

              {resume.summary.trim() && (
                <section className="ats-section">
                  <h3 className="ats-section-title">PROFESSIONAL SUMMARY</h3>
                  <p className={`text-[#27272a] ${showDiff && diff?.summaryChanged ? 'diff-highlight' : ''}`}>
                    {resume.summary}
                  </p>
                </section>
              )}

              {resume.skills.some((s) => s.category.trim() || s.items.trim()) && (
                <section className="ats-section">
                  <h3 className="ats-section-title">TECHNICAL SKILLS</h3>
                  <div className="space-y-1">
                    {resume.skills
                      .filter((s) => s.category.trim() || s.items.trim())
                      .map((sk) => (
                        <div key={sk.id}>
                          {sk.category && <span className="font-bold text-[#18181b]">{sk.category}: </span>}
                          <span className="text-[#27272a]">{sk.items}</span>
                        </div>
                      ))}
                  </div>
                </section>
              )}

              {resume.experience.some((e) => e.title.trim() || e.company.trim() || e.bullets.some((b) => b.trim())) && (
                <section className="ats-section">
                  <h3 className="ats-section-title">PROFESSIONAL EXPERIENCE</h3>
                  <div className="space-y-3">
                    {resume.experience
                      .filter((e) => e.title.trim() || e.company.trim() || e.bullets.some((b) => b.trim()))
                      .map((exp) => (
                        <div key={exp.id}>
                          <div className="flex flex-wrap items-baseline justify-between gap-2">
                            <span className="text-[10.2pt] font-bold text-[#152a45]">{exp.title}</span>
                            <span className="tabular-nums text-[9pt] font-semibold text-[#52525b]">
                              {formatDateRange(exp.dates, resume.dateFormat)}
                            </span>
                          </div>
                          {(exp.company || exp.location) && (
                            <p className="mb-1 text-[9pt] italic text-[#52525b]">
                              {[exp.company, exp.location].filter(Boolean).join(' | ')}
                            </p>
                          )}
                          <ul className="ml-5 list-disc space-y-1 text-[#27272a]">
                            {exp.bullets
                              .filter((b) => b.trim())
                              .map((b, i) => (
                                <li
                                  key={i}
                                  className={showDiff && diff?.addedBulletsSet.has(b.trim()) ? 'diff-highlight' : ''}
                                >
                                  {b}
                                </li>
                              ))}
                          </ul>
                        </div>
                      ))}
                  </div>
                </section>
              )}

              {resume.projects.some((p) => p.name.trim() || p.bullets.some((b) => b.trim())) && (
                <section className="ats-section">
                  <h3 className="ats-section-title">KEY PROJECTS</h3>
                  <div className="space-y-2.5">
                    {resume.projects
                      .filter((p) => p.name.trim() || p.bullets.some((b) => b.trim()))
                      .map((proj) => (
                        <div key={proj.id}>
                          <div className="flex flex-wrap items-baseline justify-between gap-2">
                            <span className="text-[10pt] font-bold text-[#152a45]">
                              {[proj.name, proj.subtitle].filter(Boolean).join(' | ')}
                            </span>
                            {proj.link && <span className="text-[8.8pt] text-[#52525b]">{proj.link}</span>}
                          </div>
                          <ul className="ml-5 mt-0.5 list-disc space-y-1 text-[#27272a]">
                            {proj.bullets
                              .filter((b) => b.trim())
                              .map((b, i) => (
                                <li key={i}>{b}</li>
                              ))}
                          </ul>
                        </div>
                      ))}
                  </div>
                </section>
              )}

              {resume.education.some((e) => e.degree.trim() || e.institution.trim()) && (
                <section className="ats-section">
                  <h3 className="ats-section-title">EDUCATION</h3>
                  <div className="space-y-2">
                    {resume.education
                      .filter((e) => e.degree.trim() || e.institution.trim())
                      .map((edu) => (
                        <div key={edu.id}>
                          <div className="flex flex-wrap items-baseline justify-between gap-2">
                            <span className="text-[10pt] font-bold text-[#152a45]">{edu.degree}</span>
                            <span className="tabular-nums text-[9pt] font-semibold text-[#52525b]">
                              {formatDateRange(edu.dates, resume.dateFormat)}
                            </span>
                          </div>
                          {(edu.institution || edu.location) && (
                            <p className="text-[9pt] italic text-[#52525b]">
                              {[edu.institution, edu.location].filter(Boolean).join(' | ')}
                            </p>
                          )}
                          {edu.details.filter((d) => d.trim()).length > 0 && (
                            <ul className="ml-5 mt-0.5 list-disc space-y-0.5 text-[#27272a]">
                              {edu.details
                                .filter((d) => d.trim())
                                .map((d, i) => (
                                  <li key={i}>{d}</li>
                                ))}
                            </ul>
                          )}
                        </div>
                      ))}
                  </div>
                </section>
              )}

              {resume.publicationsOrPatents.filter((p) => p.trim()).length > 0 && (
                <section className="ats-section">
                  <h3 className="ats-section-title">{playbook.publicationsSectionTitle}</h3>
                  <ul className="ml-5 list-disc space-y-1 text-[#27272a]">
                    {resume.publicationsOrPatents
                      .filter((p) => p.trim())
                      .map((p, i) => (
                        <li key={i}>{p}</li>
                      ))}
                  </ul>
                </section>
              )}

              {resume.certifications.filter((c) => c.trim()).length > 0 && (
                <section>
                  <h3 className="ats-section-title">CERTIFICATIONS</h3>
                  <ul className="ml-5 list-disc space-y-1 text-[#27272a]">
                    {resume.certifications
                      .filter((c) => c.trim())
                      .map((c, i) => (
                        <li key={i}>{c}</li>
                      ))}
                  </ul>
                </section>
              )}
            </>
          )}
        </article>
      </div>
    </div>
  );
}
