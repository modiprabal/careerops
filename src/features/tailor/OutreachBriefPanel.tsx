import { useState } from 'react';
import { Check, ClipboardCopy, Mail, MessageSquare, ShieldCheck } from 'lucide-react';
import type { OutreachBrief } from '../../domain/types';

interface OutreachBriefPanelProps {
  outreach: OutreachBrief;
  onChange: (next: OutreachBrief) => void;
}

export function OutreachBriefPanel({ outreach, onChange }: OutreachBriefPanelProps) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const copyText = async (key: string, value: string) => {
    await navigator.clipboard.writeText(value);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2200);
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6 p-5 sm:p-8">
      {/* LinkedIn Connection Note */}
      <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <MessageSquare className="h-4 w-4 text-[var(--accent)]" />
            <h3 className="text-sm font-semibold text-[var(--ink-primary)]">LinkedIn Connection / Recruiter Note</h3>
          </div>
          <div className="flex items-center gap-2">
            <span className="tabular-nums text-xs text-[var(--ink-tertiary)]">
              {outreach.linkedinNote.length} / 300 chars
            </span>
            <button
              type="button"
              onClick={() => copyText('linkedin', outreach.linkedinNote)}
              className="btn-secondary px-2.5 py-1 text-xs"
            >
              {copiedKey === 'linkedin' ? (
                <Check className="h-3.5 w-3.5 text-[var(--status-ok)]" />
              ) : (
                <ClipboardCopy className="h-3.5 w-3.5" />
              )}
              {copiedKey === 'linkedin' ? 'Copied' : 'Copy Note'}
            </button>
          </div>
        </div>
        <textarea
          rows={3}
          value={outreach.linkedinNote}
          onChange={(e) => onChange({ ...outreach, linkedinNote: e.target.value })}
          className="studio-input"
        />
      </section>

      {/* Hiring Manager Cold Email */}
      <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Mail className="h-4 w-4 text-[var(--accent)]" />
            <h3 className="text-sm font-semibold text-[var(--ink-primary)]">Hiring Manager Cold Email</h3>
          </div>
          <button
            type="button"
            onClick={() => copyText('email', `Subject: ${outreach.coldEmailSubject}\n\n${outreach.coldEmailBody}`)}
            className="btn-secondary px-2.5 py-1 text-xs"
          >
            {copiedKey === 'email' ? (
              <Check className="h-3.5 w-3.5 text-[var(--status-ok)]" />
            ) : (
              <ClipboardCopy className="h-3.5 w-3.5" />
            )}
            {copiedKey === 'email' ? 'Copied Email' : 'Copy Subject + Body'}
          </button>
        </div>

        <div className="space-y-3">
          <div>
            <label htmlFor="cold-subj" className="mb-1 block text-xs font-medium text-[var(--ink-secondary)]">
              Subject
            </label>
            <input
              id="cold-subj"
              type="text"
              value={outreach.coldEmailSubject}
              onChange={(e) => onChange({ ...outreach, coldEmailSubject: e.target.value })}
              className="studio-input font-medium"
            />
          </div>
          <div>
            <label htmlFor="cold-body" className="mb-1 block text-xs font-medium text-[var(--ink-secondary)]">
              Body
            </label>
            <textarea
              id="cold-body"
              rows={6}
              value={outreach.coldEmailBody}
              onChange={(e) => onChange({ ...outreach, coldEmailBody: e.target.value })}
              className="studio-input"
            />
          </div>
        </div>
      </section>

      {/* Honest Interview Talking Points & Gap Bridges */}
      <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
        <div className="mb-3 flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-[var(--status-ok)]" />
          <div>
            <h3 className="text-sm font-semibold text-[var(--ink-primary)]">
              Interview Prep &amp; Honest Gap Framing
            </h3>
            <p className="text-xs text-[var(--ink-secondary)]">
              Prepared talking points based on your confirmed strengths and any exposure-only or skipped JD items.
            </p>
          </div>
        </div>

        {outreach.interviewTalkingPoints.length === 0 ? (
          <p className="text-xs text-[var(--ink-secondary)]">
            Generate an application package to populate role-specific talking points.
          </p>
        ) : (
          <ul className="space-y-2.5">
            {outreach.interviewTalkingPoints.map((pt, idx) => (
              <li
                key={idx}
                className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3.5 py-2.5 text-xs leading-relaxed text-[var(--ink-primary)]"
              >
                {pt}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
