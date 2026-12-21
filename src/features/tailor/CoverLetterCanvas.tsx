import { useMemo, useState } from 'react';
import { Check, ChevronDown, ChevronUp, ClipboardCopy, Download, Printer, RefreshCw, Sparkles } from 'lucide-react';
import type {
  CoverLetterData,
  CoverLetterTone,
  JdAnalysisResult,
  ResumeData,
  VeracityAnswer,
} from '../../domain/types';
import { generateCoverLetterOffline } from '../../engines/tailor';
import { buildCoverLetterOnlyPrompt, parsePastedAiJson } from '../../engines/prompts';
import { buildResolvedContacts } from '../../engines/links';
import { triggerFileDownload } from '../../engines/exporters/docxResume';
import { buildCoverLetterDocxBlob } from '../../engines/exporters/docxCoverLetter';
import { buildCoverLetterPlainText, sanitizeFilename } from '../../engines/exporters/markdown';
import { PromptBridgeCard } from '../../ui/PromptBridgeCard';

interface CoverLetterCanvasProps {
  letter: CoverLetterData;
  resume: ResumeData;
  company: string;
  roleTitle: string;
  jobDescription: string;
  analysis?: JdAnalysisResult;
  veracityAnswers: VeracityAnswer[];
  onChange: (next: CoverLetterData) => void;
}

const TONES: Array<{ id: CoverLetterTone; label: string }> = [
  { id: 'technical', label: 'Technical & Direct' },
  { id: 'executive', label: 'Executive' },
  { id: 'warm', label: 'Warm & Collaborative' },
];

export function CoverLetterCanvas({
  letter,
  resume,
  company,
  roleTitle,
  jobDescription,
  analysis,
  veracityAnswers,
  onChange,
}: CoverLetterCanvasProps) {
  const [copied, setCopied] = useState(false);
  const [status, setStatus] = useState('');
  const [aiOpen, setAiOpen] = useState(false);
  const [aiError, setAiError] = useState('');

  const contacts = useMemo(() => buildResolvedContacts(resume), [resume]);
  const prompt = useMemo(
    () => buildCoverLetterOnlyPrompt(resume, company, roleTitle, jobDescription, letter.tone || 'technical'),
    [resume, company, roleTitle, jobDescription, letter.tone]
  );

  const handleToneRegenerate = (tone: CoverLetterTone) => {
    if (!analysis) {
      onChange({ ...letter, tone });
      return;
    }
    const next = generateCoverLetterOffline(resume, company, roleTitle, analysis, veracityAnswers, tone);
    onChange(next);
    setStatus(`Updated tone (${tone})`);
  };

  const handleDocxDownload = async () => {
    const blob = await buildCoverLetterDocxBlob(letter, resume);
    triggerFileDownload(
      blob,
      `${sanitizeFilename(resume.name, `${company || 'Target'}_Cover_Letter`)}.docx`
    );
    setStatus('Downloaded Cover Letter .docx');
  };

  const handleCopyText = async () => {
    const text = buildCoverLetterPlainText(letter, resume);
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2400);
  };

  const handleApplyAiLetter = (raw: string) => {
    setAiError('');
    try {
      const parsed = parsePastedAiJson<Partial<CoverLetterData>>(raw);
      if (!parsed.opening && !Array.isArray(parsed.bodyParagraphs)) {
        throw new Error('JSON must include "opening" and "bodyParagraphs".');
      }
      onChange({
        ...letter,
        ...parsed,
        bodyParagraphs: Array.isArray(parsed.bodyParagraphs) ? parsed.bodyParagraphs : letter.bodyParagraphs,
      });
      setAiOpen(false);
      setStatus('Applied AI Cover Letter');
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Invalid Cover Letter JSON.');
    }
  };

  return (
    <div className="print-shell grid h-full grid-cols-1 lg:grid-cols-12">
      {/* Left Editor */}
      <div className="no-print overflow-y-auto border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 lg:col-span-5 lg:border-r lg:border-b-0">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-[var(--ink-primary)]">Cover Letter Editor</h3>
            <p className="text-xs text-[var(--ink-secondary)]">
              Grounded strictly in your verified achievements.
            </p>
          </div>
          <button
            type="button"
            aria-expanded={aiOpen}
            onClick={() => setAiOpen((o) => !o)}
            className="btn-secondary px-2.5 py-1 text-xs text-[var(--accent)]"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Polish with AI
            {aiOpen ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
          </button>
        </div>

        {aiOpen && (
          <div className="mb-4">
            <PromptBridgeCard
              title="Rewrite Cover Letter via Gemini, Claude, or ChatGPT"
              description="Copies your tailored resume + JD with zero-cliché, honest instructions."
              prompt={prompt}
              applyButtonLabel="Apply Cover Letter JSON"
              onApplyResponse={handleApplyAiLetter}
              errorMessage={aiError}
            />
          </div>
        )}

        <div className="space-y-3.5">
          <div>
            <span className="mb-1.5 block text-xs font-medium text-[var(--ink-primary)]">Tone Preset</span>
            <div className="flex flex-wrap gap-1.5">
              {TONES.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => handleToneRegenerate(t.id)}
                  className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
                    letter.tone === t.id
                      ? 'border-[var(--accent)] bg-[var(--accent-tint)] text-[var(--accent)]'
                      : 'border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  <RefreshCw className="h-3 w-3" />
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label htmlFor="cl-recipient" className="mb-1 block text-xs font-medium text-[var(--ink-primary)]">
                Recipient
              </label>
              <input
                id="cl-recipient"
                type="text"
                value={letter.recipientName}
                onChange={(e) => onChange({ ...letter, recipientName: e.target.value })}
                placeholder="Hiring Team"
                className="studio-input"
              />
            </div>
            <div>
              <label htmlFor="cl-date" className="mb-1 block text-xs font-medium text-[var(--ink-primary)]">
                Date
              </label>
              <input
                id="cl-date"
                type="text"
                value={letter.dateLine}
                onChange={(e) => onChange({ ...letter, dateLine: e.target.value })}
                className="studio-input"
              />
            </div>
          </div>

          <div>
            <label htmlFor="cl-opening" className="mb-1 block text-xs font-medium text-[var(--ink-primary)]">
              Opening Paragraph
            </label>
            <textarea
              id="cl-opening"
              rows={3}
              value={letter.opening}
              onChange={(e) => onChange({ ...letter, opening: e.target.value })}
              className="studio-input"
            />
          </div>

          <div>
            <label htmlFor="cl-body" className="mb-1 block text-xs font-medium text-[var(--ink-primary)]">
              Evidence Body Paragraphs (separate paragraphs with a blank line)
            </label>
            <textarea
              id="cl-body"
              rows={6}
              value={letter.bodyParagraphs.join('\n\n')}
              onChange={(e) =>
                onChange({
                  ...letter,
                  bodyParagraphs: e.target.value.split(/\n\s*\n/),
                })
              }
              className="studio-input"
            />
          </div>

          <div>
            <label htmlFor="cl-closing" className="mb-1 block text-xs font-medium text-[var(--ink-primary)]">
              Closing Paragraph
            </label>
            <textarea
              id="cl-closing"
              rows={2}
              value={letter.closing}
              onChange={(e) => onChange({ ...letter, closing: e.target.value })}
              className="studio-input"
            />
          </div>
        </div>
      </div>

      {/* Right Paper Preview */}
      <div className="print-shell flex flex-col lg:col-span-7 lg:h-full lg:overflow-hidden">
        <div className="no-print flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-4 py-2.5">
          <span className="text-xs font-medium text-[var(--ink-secondary)]">
            {status || `Formal Single-Column Cover Letter (${company || 'Target Company'})`}
          </span>
          <div className="flex items-center gap-1.5">
            <button type="button" onClick={handleDocxDownload} className="btn-primary py-1.5 text-xs">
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
            <button type="button" onClick={handleCopyText} className="btn-secondary px-2.5 py-1.5 text-xs">
              {copied ? <Check className="h-3.5 w-3.5 text-[var(--status-ok)]" /> : <ClipboardCopy className="h-3.5 w-3.5" />}
              {copied ? 'Copied' : 'Copy Text'}
            </button>
          </div>
        </div>

        <div className="print-shell flex-1 overflow-y-auto p-5 sm:p-7">
          <article
            data-density="standard"
            className="print-only-container ats-paper mx-auto max-w-[8.2in] rounded-sm px-9 py-10 sm:px-12 sm:py-12"
          >
            <header className="mb-6 border-b border-[#184a59] pb-3">
              <h2 className="ats-name">{resume.name || 'Candidate Name'}</h2>
              {contacts.length > 0 && (
                <p className="mt-1 flex flex-wrap items-center gap-y-0.5 text-[9pt] text-[#4b5563]">
                  {contacts.map((item, idx) => (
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

            <div className="space-y-4 text-[10pt] leading-[1.5] text-[#27272a]">
              {letter.dateLine && <p className="text-[9.5pt] text-[#52525b]">{letter.dateLine}</p>}

              <div className="text-[9.8pt] text-[#171614]">
                <p className="font-semibold">{letter.recipientName || 'Hiring Team'}</p>
                {letter.companyName && <p>{letter.companyName}</p>}
                {letter.roleTitle && <p className="mt-1 font-semibold">Re: {letter.roleTitle}</p>}
              </div>

              <p>Dear {letter.recipientName || 'Hiring Team'},</p>

              {letter.opening && <p>{letter.opening}</p>}

              {letter.bodyParagraphs
                .filter((p) => p.trim())
                .map((para, idx) => (
                  <p key={idx}>{para}</p>
                ))}

              {letter.closing && <p>{letter.closing}</p>}

              <div className="pt-2 whitespace-pre-line font-medium text-[#171614]">
                {letter.signOff || `Sincerely,\n${resume.name}`}
              </div>
            </div>
          </article>
        </div>
      </div>
    </div>
  );
}
