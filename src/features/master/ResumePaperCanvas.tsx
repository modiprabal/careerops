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
import { buildResolvedContacts, resolveLinkField } from '../../engines/links';
import { buildAtsDocxBlob, triggerFileDownload } from '../../engines/exporters/docxResume';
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

  const contactItems = useMemo(() => buildResolvedContacts(resume), [resume]);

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
    <div className="print-shell flex h-full flex-col">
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
      <div className="print-shell flex-1 overflow-y-auto p-5 sm:p-7">
        <article
          data-density={resume.density ?? 'standard'}
          className="print-only-container ats-paper mx-auto max-w-[8.2in] rounded-sm px-8 py-8 sm:px-10 sm:py-9"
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
                  <p className="mt-1 flex flex-wrap items-center justify-center gap-y-0.5 text-[8.8pt] text-[#4b5563]">
                    {contactItems.map((item, idx) => (
                      <span key={`${item.label}-${idx}`} className="inline-flex items-center">
                        {idx > 0 && <span className="mx-1.5 text-[#9ca3af]">|</span>}
                        {item.href ? (
                          <a href={item.href} target="_blank" rel="noreferrer" className="ats-link">
                            {item.label}
                          </a>
                        ) : (
                          <span>{item.label}</span>
                        )}
                      </span>
                    ))}
                  </p>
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
                  <div className="space-y-0.5">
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
                  <div className="space-y-2.5">
                    {resume.experience
                      .filter((e) => e.title.trim() || e.company.trim() || e.bullets.some((b) => b.trim()))
                      .map((exp) => {
                        const rightMeta = [exp.location, formatDateRange(exp.dates, resume.dateFormat)]
                          .filter(Boolean)
                          .join('  |  ');
                        return (
                          <div key={exp.id}>
                            <div className="mb-0.5 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
                              <div className="min-w-0">
                                <span className="text-[10pt] font-bold text-[#152a45]">{exp.title}</span>
                                {exp.company && (
                                  <>
                                    <span className="mx-1.5 text-[#9ca3af]">|</span>
                                    <span className="text-[9.5pt] font-semibold text-[#184a59]">{exp.company}</span>
                                  </>
                                )}
                              </div>
                              {rightMeta && (
                                <span className="shrink-0 tabular-nums text-[8.8pt] font-medium text-[#52525b]">
                                  {rightMeta}
                                </span>
                              )}
                            </div>
                            <ul className="ml-4 list-disc space-y-0.5 text-[#27272a]">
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
                        );
                      })}
                  </div>
                </section>
              )}

              {resume.projects.some((p) => p.name.trim() || p.bullets.some((b) => b.trim())) && (
                <section className="ats-section">
                  <h3 className="ats-section-title">KEY PROJECTS</h3>
                  <div className="space-y-2">
                    {resume.projects
                      .filter((p) => p.name.trim() || p.bullets.some((b) => b.trim()))
                      .map((proj) => {
                        const resolvedLink = resolveLinkField(proj.link, 'project');
                        return (
                          <div key={proj.id}>
                            <div className="mb-0.5 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
                              <div className="min-w-0">
                                <span className="text-[9.8pt] font-bold text-[#152a45]">{proj.name}</span>
                                {proj.subtitle && (
                                  <>
                                    <span className="mx-1.5 text-[#9ca3af]">|</span>
                                    <span className="text-[9.1pt] font-medium text-[#3f3f46]">{proj.subtitle}</span>
                                  </>
                                )}
                              </div>
                              {resolvedLink &&
                                (resolvedLink.href ? (
                                  <a
                                    href={resolvedLink.href}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="ats-link shrink-0 text-[8.8pt] font-medium"
                                  >
                                    {resolvedLink.label}
                                  </a>
                                ) : (
                                  <span className="shrink-0 text-[8.8pt] text-[#52525b]">{resolvedLink.label}</span>
                                ))}
                            </div>
                            <ul className="ml-4 list-disc space-y-0.5 text-[#27272a]">
                              {proj.bullets
                                .filter((b) => b.trim())
                                .map((b, i) => (
                                  <li key={i}>{b}</li>
                                ))}
                            </ul>
                          </div>
                        );
                      })}
                  </div>
                </section>
              )}

              {resume.education.some((e) => e.degree.trim() || e.institution.trim()) && (
                <section className="ats-section pt-0.5">
                  <h3 className="ats-section-title">EDUCATION</h3>
                  <div className="space-y-2">
                    {resume.education
                      .filter((e) => e.degree.trim() || e.institution.trim())
                      .map((edu) => {
                        const primaryHeading = edu.institution.trim() || edu.degree.trim();
                        const rightMeta = [edu.location, formatDateRange(edu.dates, resume.dateFormat)]
                          .filter(Boolean)
                          .join('  |  ');
                        const nonEmptyDetails = edu.details.map((d) => d.trim()).filter(Boolean);
                        const inlineDetails =
                          nonEmptyDetails.length > 0 &&
                          nonEmptyDetails.length <= 2 &&
                          nonEmptyDetails.every((d) => d.length <= 48);
                        const secondaryLine = [
                          edu.institution.trim() && edu.degree.trim() ? edu.degree.trim() : '',
                          ...(inlineDetails ? nonEmptyDetails : []),
                        ].filter(Boolean);

                        return (
                          <div key={edu.id}>
                            <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
                              <span className="text-[9.8pt] font-bold text-[#152a45]">{primaryHeading}</span>
                              {rightMeta && (
                                <span className="shrink-0 tabular-nums text-[8.8pt] font-medium text-[#52525b]">
                                  {rightMeta}
                                </span>
                              )}
                            </div>
                            {secondaryLine.length > 0 && (
                              <p className="text-[9.1pt] text-[#27272a]">
                                {secondaryLine.map((part, pIdx) => (
                                  <span key={pIdx}>
                                    {pIdx > 0 && <span className="mx-1.5 text-[#9ca3af]">|</span>}
                                    <span className={pIdx > 0 ? 'font-semibold text-[#184a59]' : ''}>{part}</span>
                                  </span>
                                ))}
                              </p>
                            )}
                            {!inlineDetails && nonEmptyDetails.length > 0 && (
                              <ul className="ml-4 mt-0.5 list-disc space-y-0.5 text-[#27272a]">
                                {nonEmptyDetails.map((d, i) => (
                                  <li key={i}>{d}</li>
                                ))}
                              </ul>
                            )}
                          </div>
                        );
                      })}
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
