import { useState, type FormEvent } from 'react';
import {
  CheckCircle2,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  History,
  KeyRound,
  RotateCcw,
  Trash2,
  Upload,
} from 'lucide-react';
import type { LlmProviderId, LlmSettings } from '../../domain/types';
import { DEFAULT_MODELS } from '../../storage/db';
import { exportOfflineVaultJson, importOfflineVaultJson } from '../../storage/vault';
import { AI_CHANNELS } from '../../engines/prompts';
import { testLlmConnection } from '../../engines/llmClient';
import { triggerFileDownload } from '../../engines/exporters/docxResume';
import { useWorkspace } from '../../state/WorkspaceContext';
import { Modal } from '../../ui/Modal';
import { Tabs, type TabItem } from '../../ui/Tabs';

type VaultTab = 'vault' | 'checkpoints' | 'evidence' | 'ai';

const PROVIDERS: Array<{ id: LlmProviderId; label: string; hint: string }> = [
  { id: 'gemini', label: 'Google Gemini', hint: 'gemini-2.5-flash' },
  { id: 'openai', label: 'OpenAI', hint: 'gpt-4o-mini' },
  { id: 'anthropic', label: 'Anthropic Claude', hint: 'Direct browser' },
];

export function VaultSettingsModal() {
  const {
    vaultModalOpen,
    setVaultModalOpen,
    profile,
    applications,
    snapshots,
    llmSettings,
    updateLlmSettings,
    updateProfile,
    createCheckpoint,
    restoreCheckpoint,
    removeCheckpoint,
    reloadVault,
  } = useWorkspace();

  const [tab, setTab] = useState<VaultTab>('vault');
  const [draftLlm, setDraftLlm] = useState<LlmSettings>(llmSettings);
  const [showKey, setShowKey] = useState(false);
  const [testing, setTesting] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [newSnapLabel, setNewSnapLabel] = useState('');

  const tabs: Array<TabItem<VaultTab>> = [
    { id: 'vault', label: 'Offline Vault' },
    { id: 'checkpoints', label: 'Checkpoints', badge: snapshots.length },
    { id: 'evidence', label: 'Evidence Vault', badge: profile.evidenceLedger.length },
    { id: 'ai', label: 'AI Channels & API' },
  ];

  const handleExportVault = async () => {
    const json = await exportOfflineVaultJson();
    triggerFileDownload(
      new Blob([json], { type: 'application/json' }),
      `resume-modifier-vault-${new Date().toISOString().slice(0, 10)}.json`
    );
    setStatusMsg('Exported complete Offline Vault (.json).');
  };

  const handleImportVault = async (file: File | null) => {
    if (!file) return;
    try {
      const text = await file.text();
      const counts = await importOfflineVaultJson(text);
      await reloadVault();
      setStatusMsg(
        `Restored ${counts.profiles} profile(s), ${counts.applications} job application(s), and ${counts.snapshots} checkpoint(s).`
      );
    } catch (err) {
      setStatusMsg(`Restore failed: ${err instanceof Error ? err.message : 'Invalid JSON'}`);
    }
  };

  const handleSaveLlm = (e: FormEvent) => {
    e.preventDefault();
    updateLlmSettings(draftLlm);
    setStatusMsg('AI settings saved locally.');
  };

  const handleTestLlm = async () => {
    setTesting(true);
    setStatusMsg('Testing connection...');
    try {
      const note = await testLlmConnection(draftLlm);
      updateLlmSettings(draftLlm);
      setStatusMsg(`Connected: ${note}`);
    } catch (err) {
      setStatusMsg(`Failed: ${err instanceof Error ? err.message : 'Unknown error'}`);
    } finally {
      setTesting(false);
    }
  };

  return (
    <Modal
      open={vaultModalOpen}
      onClose={() => setVaultModalOpen(false)}
      title="Offline Vault, Checkpoints & AI Setup"
      maxWidthClass="max-w-2xl"
    >
      <div className="space-y-5">
        <div className="border-b border-[var(--border-subtle)]">
          <Tabs label="Vault and settings sections" items={tabs} value={tab} onChange={setTab} />
        </div>

        {tab === 'vault' && (
          <div className="space-y-4">
            <p className="text-xs leading-relaxed text-[var(--ink-secondary)]">
              100% of your data lives locally inside your browser&apos;s IndexedDB. Export a portable JSON Vault file
              anytime to back up your Master Resume, Job Applications, Cover Letters, Evidence Vault, and Checkpoints.
            </p>

            <div className="grid grid-cols-3 gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-4 text-center">
              <div>
                <p className="tabular-nums text-lg font-bold text-[var(--ink-primary)]">{applications.length}</p>
                <p className="text-[11px] text-[var(--ink-secondary)]">Tracked Jobs</p>
              </div>
              <div>
                <p className="tabular-nums text-lg font-bold text-[var(--ink-primary)]">{snapshots.length}</p>
                <p className="text-[11px] text-[var(--ink-secondary)]">Checkpoints</p>
              </div>
              <div>
                <p className="tabular-nums text-lg font-bold text-[var(--ink-primary)]">
                  {profile.evidenceLedger.length}
                </p>
                <p className="text-[11px] text-[var(--ink-secondary)]">Verified Facts</p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={handleExportVault} className="btn-primary">
                <Download className="h-3.5 w-3.5" />
                Download Full Offline Vault (.json)
              </button>
              <label className="btn-secondary cursor-pointer">
                <Upload className="h-3.5 w-3.5" />
                Restore Vault from JSON
                <input
                  type="file"
                  accept=".json"
                  className="sr-only"
                  onChange={(e) => handleImportVault(e.target.files?.[0] ?? null)}
                />
              </label>
            </div>
          </div>
        )}

        {tab === 'checkpoints' && (
          <div className="space-y-4">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await createCheckpoint(newSnapLabel);
                setNewSnapLabel('');
                setStatusMsg('Saved new Master Resume checkpoint.');
              }}
              className="flex gap-2"
            >
              <input
                type="text"
                value={newSnapLabel}
                onChange={(e) => setNewSnapLabel(e.target.value)}
                placeholder="Checkpoint label (e.g., Before Q4 AI rewrite)..."
                className="studio-input"
              />
              <button type="submit" className="btn-primary shrink-0">
                <History className="h-3.5 w-3.5" />
                Save Checkpoint
              </button>
            </form>

            {snapshots.length === 0 ? (
              <p className="text-xs text-[var(--ink-secondary)]">
                No checkpoints saved yet. Save a checkpoint before making major edits to your Master Resume.
              </p>
            ) : (
              <ul className="divide-y divide-[var(--border-subtle)] rounded-xl border border-[var(--border-subtle)]">
                {snapshots.map((snap) => (
                  <li key={snap.id} className="flex items-center justify-between gap-2 px-4 py-3 text-xs">
                    <div>
                      <p className="font-semibold text-[var(--ink-primary)]">{snap.label}</p>
                      <p className="tabular-nums text-[11px] text-[var(--ink-tertiary)]">
                        {new Date(snap.createdAt).toLocaleString()}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={async () => {
                          await restoreCheckpoint(snap);
                          setStatusMsg(`Restored "${snap.label}".`);
                        }}
                        className="btn-secondary px-2.5 py-1 text-xs"
                      >
                        <RotateCcw className="h-3 w-3" />
                        Restore
                      </button>
                      <button
                        type="button"
                        onClick={() => removeCheckpoint(snap.id)}
                        aria-label="Delete checkpoint"
                        className="rounded-md p-1.5 text-[var(--ink-secondary)] hover:bg-[var(--status-err-tint)] hover:text-[var(--status-err)]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        {tab === 'evidence' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-xs text-[var(--ink-secondary)]">
                Remembered truth answers from past JD checks so you never answer the same skill question twice.
              </p>
              {profile.evidenceLedger.length > 0 && (
                <button
                  type="button"
                  onClick={() => updateProfile({ ...profile, evidenceLedger: [] })}
                  className="text-xs font-medium text-[var(--status-err)] hover:underline"
                >
                  Clear All
                </button>
              )}
            </div>

            {profile.evidenceLedger.length === 0 ? (
              <p className="rounded-xl border border-dashed border-[var(--border-strong)] p-6 text-center text-xs text-[var(--ink-secondary)]">
                Your Evidence Vault is empty. Answers from Step 2 (Quick Truth Check) are saved here automatically.
              </p>
            ) : (
              <ul className="divide-y divide-[var(--border-subtle)] rounded-xl border border-[var(--border-subtle)]">
                {profile.evidenceLedger.map((entry) => (
                  <li key={entry.id} className="flex items-center justify-between gap-2 px-4 py-2.5 text-xs">
                    <div>
                      <span className="font-semibold text-[var(--ink-primary)]">{entry.keyword}</span>
                      {entry.note && <span className="ml-2 text-[var(--ink-secondary)]">({entry.note})</span>}
                    </div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                          entry.status === 'confirmed'
                            ? 'bg-[var(--status-ok-tint)] text-[var(--status-ok)]'
                            : entry.status === 'support_only'
                              ? 'bg-[var(--status-warn-tint)] text-[var(--status-warn)]'
                              : 'bg-[var(--bg-rail)] text-[var(--ink-secondary)]'
                        }`}
                      >
                        {entry.status.replace('_', ' ')}
                      </span>
                      <button
                        type="button"
                        aria-label={`Remove ${entry.keyword}`}
                        onClick={() =>
                          updateProfile({
                            ...profile,
                            evidenceLedger: profile.evidenceLedger.filter((x) => x.id !== entry.id),
                          })
                        }
                        className="text-[var(--ink-tertiary)] hover:text-[var(--status-err)]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        {tab === 'ai' && (
          <div className="space-y-5">
            <section>
              <h2 className="text-xs font-semibold text-[var(--ink-primary)]">
                AI Chatbot Mode (Free, Recommended)
              </h2>
              <p className="mt-0.5 mb-3 text-xs text-[var(--ink-secondary)]">
                Zero setup or fees. Copy our generated prompt into Gemini, Claude, or ChatGPT and paste the JSON reply
                back.
              </p>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                {AI_CHANNELS.map((ch) => (
                  <a
                    key={ch.id}
                    href={ch.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex flex-col justify-between rounded-lg border border-[var(--border-strong)] bg-[var(--bg-subtle)] p-3 text-xs hover:border-[var(--accent)]"
                  >
                    <span className="flex items-center justify-between font-semibold text-[var(--ink-primary)]">
                      {ch.name}
                      <ExternalLink className="h-3.5 w-3.5 text-[var(--accent)]" />
                    </span>
                    <span className="mt-1 text-[11px] text-[var(--ink-secondary)]">{ch.note}</span>
                  </a>
                ))}
              </div>
            </section>

            <form onSubmit={handleSaveLlm} className="space-y-4 border-t border-[var(--border-subtle)] pt-4">
              <div className="flex items-center gap-1.5">
                <KeyRound className="h-4 w-4 text-[var(--ink-secondary)]" />
                <h2 className="text-xs font-semibold text-[var(--ink-primary)]">
                  Optional Convenience: 1-Click API Key (BYOK)
                </h2>
              </div>

              <fieldset className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                <legend className="sr-only">API Provider</legend>
                {PROVIDERS.map((p) => (
                  <label
                    key={p.id}
                    className={`flex cursor-pointer items-start gap-2 rounded-lg border p-2.5 text-xs ${
                      draftLlm.provider === p.id
                        ? 'border-[var(--accent)] bg-[var(--accent-tint)]'
                        : 'border-[var(--border-strong)] bg-[var(--bg-surface)]'
                    }`}
                  >
                    <input
                      type="radio"
                      name="provider"
                      value={p.id}
                      checked={draftLlm.provider === p.id}
                      onChange={() =>
                        setDraftLlm({ ...draftLlm, provider: p.id, model: DEFAULT_MODELS[p.id] })
                      }
                      className="mt-0.5 accent-[var(--accent)]"
                    />
                    <span>
                      <span className="block font-medium text-[var(--ink-primary)]">{p.label}</span>
                      <span className="block text-[11px] text-[var(--ink-secondary)]">{p.hint}</span>
                    </span>
                  </label>
                ))}
              </fieldset>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="llm-model" className="mb-1 block text-xs font-medium text-[var(--ink-primary)]">
                    Model ID
                  </label>
                  <input
                    id="llm-model"
                    type="text"
                    value={draftLlm.model}
                    onChange={(e) => setDraftLlm({ ...draftLlm, model: e.target.value })}
                    autoCorrect="off"
                    autoCapitalize="none"
                    spellCheck={false}
                    className="studio-input"
                  />
                </div>
                <div>
                  <label htmlFor="llm-key" className="mb-1 block text-xs font-medium text-[var(--ink-primary)]">
                    API Key (stored only in localStorage)
                  </label>
                  <div className="flex gap-1.5">
                    <input
                      id="llm-key"
                      type={showKey ? 'text' : 'password'}
                      value={draftLlm.apiKey}
                      onChange={(e) => setDraftLlm({ ...draftLlm, apiKey: e.target.value })}
                      placeholder="Optional"
                      autoComplete="off"
                      autoCorrect="off"
                      autoCapitalize="none"
                      spellCheck={false}
                      className="studio-input"
                    />
                    <button
                      type="button"
                      aria-pressed={showKey}
                      aria-label={showKey ? 'Hide API key' : 'Show API key'}
                      onClick={() => setShowKey((s) => !s)}
                      className="btn-secondary px-2.5"
                    >
                      {showKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button type="submit" className="btn-primary">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Save Key
                </button>
                <button
                  type="button"
                  disabled={testing || !draftLlm.apiKey.trim()}
                  onClick={handleTestLlm}
                  className="btn-secondary"
                >
                  {testing ? 'Testing...' : 'Test Connection'}
                </button>
              </div>
            </form>
          </div>
        )}

        {statusMsg && (
          <p role="status" aria-live="polite" className="text-xs font-medium text-[var(--accent)]">
            {statusMsg}
          </p>
        )}
      </div>
    </Modal>
  );
}
