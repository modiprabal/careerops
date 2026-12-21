import { useMemo, useState } from 'react';
import { History, Sparkles, Upload } from 'lucide-react';
import type { ResumeData } from '../../domain/types';
import { normalizeResumeData } from '../../domain/defaults';
import { CAREER_PLAYBOOKS } from '../../domain/playbooks';
import { extractTextFromFile, parseResumeHeuristic } from '../../engines/importParser';
import { parseResumeWithLlm } from '../../engines/llmClient';
import { buildImportResumePrompt, parsePastedAiJson } from '../../engines/prompts';
import { useWorkspace } from '../../state/WorkspaceContext';
import { Modal } from '../../ui/Modal';
import { PromptBridgeCard } from '../../ui/PromptBridgeCard';
import { ResumeForm } from './ResumeForm';
import { ResumePaperCanvas } from './ResumePaperCanvas';

export function MasterStudioView() {
  const {
    profile,
    llmSettings,
    updateProfile,
    loadSampleIntoProfile,
    createCheckpoint,
    setRoute,
    setActiveApplicationId,
  } = useWorkspace();

  const [importOpen, setImportOpen] = useState(false);
  const [rawImportText, setRawImportText] = useState('');
  const [importing, setImporting] = useState(false);
  const [importError, setImportError] = useState('');
  const [importBridgeError, setImportBridgeError] = useState('');
  const [checkpointFeedback, setCheckpointFeedback] = useState('');

  const playbook = CAREER_PLAYBOOKS[profile.streamId];

  const importPrompt = useMemo(
    () => (rawImportText.trim() ? buildImportResumePrompt(rawImportText, profile.streamId) : ''),
    [rawImportText, profile.streamId]
  );

  const handleFileUpload = async (file: File | null) => {
    if (!file) return;
    setImportError('');
    setImporting(true);
    try {
      const text = await extractTextFromFile(file);
      setRawImportText(text);
    } catch (err) {
      setImportError(err instanceof Error ? err.message : 'Failed to extract text.');
    } finally {
      setImporting(false);
    }
  };

  const handleParseImport = async () => {
    if (!rawImportText.trim()) return;
    setImportError('');
    setImporting(true);
    try {
      const parsed = llmSettings.apiKey.trim()
        ? await parseResumeWithLlm(llmSettings, rawImportText, profile.streamId)
        : parseResumeHeuristic(rawImportText, profile.streamId);
      updateProfile({
        ...profile,
        resume: parsed,
        rawNotes: profile.rawNotes ? `${profile.rawNotes}\n\n${rawImportText}` : rawImportText,
      });
      setImportOpen(false);
      setRawImportText('');
    } catch (err) {
      setImportError(err instanceof Error ? err.message : 'Failed to parse resume.');
    } finally {
      setImporting(false);
    }
  };

  const handleApplyPastedImport = (rawResponse: string) => {
    setImportBridgeError('');
    try {
      const parsed = parsePastedAiJson<Partial<ResumeData>>(rawResponse);
      if (!parsed.name && !Array.isArray(parsed.experience)) {
        throw new Error('JSON is missing expected fields ("name", "experience").');
      }
      updateProfile({
        ...profile,
        resume: normalizeResumeData(parsed),
        rawNotes: profile.rawNotes ? `${profile.rawNotes}\n\n${rawImportText}` : rawImportText,
      });
      setImportOpen(false);
      setRawImportText('');
    } catch (err) {
      setImportBridgeError(err instanceof Error ? err.message : 'Failed to parse AI JSON.');
    }
  };

  const handleQuickCheckpoint = async () => {
    const label = `${profile.resume.name || 'Master'} - ${new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    })}`;
    await createCheckpoint(label);
    setCheckpointFeedback('Checkpoint saved');
    setTimeout(() => setCheckpointFeedback(''), 2200);
  };

  return (
    <div className="print-shell grid h-full grid-cols-1 lg:grid-cols-12">
      {/* Left Editor Pane */}
      <div className="no-print flex flex-col border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] lg:col-span-5 lg:h-full lg:overflow-hidden lg:border-r lg:border-b-0">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] px-5 py-3">
          <div>
            <h2 className="text-sm font-semibold tracking-[-0.01em] text-[var(--ink-primary)]">Master Resume</h2>
            <p className="text-xs text-[var(--ink-secondary)]">
              {checkpointFeedback || 'Auto-saved offline in your browser vault.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={handleQuickCheckpoint}
              title="Save offline version checkpoint"
              className="btn-secondary px-2.5 py-1.5 text-xs"
            >
              <History className="h-3.5 w-3.5 text-[var(--accent)]" />
              Checkpoint
            </button>
            <button
              type="button"
              onClick={() => loadSampleIntoProfile(profile.streamId)}
              className="btn-secondary px-2.5 py-1.5 text-xs"
            >
              <Sparkles className="h-3.5 w-3.5 text-[var(--accent)]" />
              {playbook.shortName} Sample
            </button>
            <button
              type="button"
              onClick={() => setImportOpen(true)}
              className="btn-primary bg-[var(--ink-primary)] px-2.5 py-1.5 text-xs hover:bg-[#2c2a26]"
            >
              <Upload className="h-3.5 w-3.5" />
              Import
            </button>
          </div>
        </div>

        <div className="min-h-0 flex-1">
          <ResumeForm
            resume={profile.resume}
            streamId={profile.streamId}
            rawNotes={profile.rawNotes}
            showStreamSelector
            onChangeStream={(streamId) => updateProfile({ ...profile, streamId })}
            onChangeResume={(patch) => updateProfile({ ...profile, resume: { ...profile.resume, ...patch } })}
            onChangeRawNotes={(rawNotes) => updateProfile({ ...profile, rawNotes })}
            onCompleteAction={{
              label: 'Tailor for a Job',
              onClick: () => {
                setActiveApplicationId(null);
                setRoute('tailor');
              },
            }}
          />
        </div>
      </div>

      {/* Right Live Paper Canvas */}
      <div className="print-shell lg:col-span-7 lg:h-full lg:overflow-hidden">
        <ResumePaperCanvas
          resume={profile.resume}
          streamId={profile.streamId}
          onChangeDensity={(density) =>
            updateProfile({ ...profile, resume: { ...profile.resume, density } })
          }
          filenameSuffix="Master_Resume"
        />
      </div>

      {/* Import Modal */}
      <Modal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        title="Import Existing Resume"
        maxWidthClass="max-w-2xl"
      >
        <div className="space-y-4">
          <p className="text-xs text-[var(--ink-secondary)]">
            Upload a <strong>.pdf</strong>, <strong>.docx</strong>, <strong>.md</strong>, or <strong>.txt</strong> file
            (extracted 100% locally in your browser) or paste text directly. Parse instantly offline, or use Gemini,
            Claude, or ChatGPT for structured extraction with no API key.
          </p>

          <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-subtle)] p-5 text-center transition-colors hover:border-[var(--accent)]">
            <Upload className="mb-1.5 h-5 w-5 text-[var(--ink-secondary)]" />
            <span className="text-xs font-medium text-[var(--ink-primary)]">Choose PDF, DOCX, or Markdown file</span>
            <input
              type="file"
              accept=".pdf,.docx,.md,.txt"
              className="sr-only"
              onChange={(e) => handleFileUpload(e.target.files?.[0] ?? null)}
            />
          </label>

          <div>
            <label htmlFor="import-raw-text" className="mb-1 block text-xs font-medium text-[var(--ink-primary)]">
              Extracted / Pasted Text
            </label>
            <textarea
              id="import-raw-text"
              rows={5}
              value={rawImportText}
              onChange={(e) => setRawImportText(e.target.value)}
              placeholder="Paste your existing resume text here..."
              className="studio-input font-mono text-xs"
            />
          </div>

          {importError && (
            <p role="alert" className="text-xs font-medium text-[var(--status-err)]">
              {importError}
            </p>
          )}

          <div className="flex flex-wrap justify-end gap-2">
            <button type="button" onClick={() => setImportOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button
              type="button"
              disabled={importing || !rawImportText.trim()}
              onClick={handleParseImport}
              className="btn-primary"
            >
              {importing
                ? 'Parsing...'
                : llmSettings.apiKey.trim()
                  ? `Parse via ${llmSettings.provider.toUpperCase()} API`
                  : 'Parse Offline (Quick)'}
            </button>
          </div>

          {rawImportText.trim() && (
            <PromptBridgeCard
              title="Or Parse Cleanly with Gemini, Claude, or ChatGPT (Free)"
              description="Copies your resume text with our strict JSON schema prompt. Paste the reply below to fill every section."
              prompt={importPrompt}
              applyButtonLabel="Apply Parsed Resume JSON"
              onApplyResponse={handleApplyPastedImport}
              errorMessage={importBridgeError}
            />
          )}
        </div>
      </Modal>
    </div>
  );
}
