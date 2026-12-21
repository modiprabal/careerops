import { useEffect, useState } from 'react';
import { Check, ChevronDown, ChevronUp, ClipboardCopy, ExternalLink } from 'lucide-react';
import { AI_CHANNELS, type AiChannel } from '../engines/prompts';

interface PromptBridgeCardProps {
  title: string;
  description: string;
  prompt: string;
  applyButtonLabel: string;
  onApplyResponse: (rawResponse: string) => void;
  errorMessage?: string;
}

export function PromptBridgeCard({
  title,
  description,
  prompt,
  applyButtonLabel,
  onApplyResponse,
  errorMessage,
}: PromptBridgeCardProps) {
  const [editablePrompt, setEditablePrompt] = useState(prompt);
  const [showPrompt, setShowPrompt] = useState(false);
  const [copiedChannel, setCopiedChannel] = useState<string | null>(null);
  const [pastedResponse, setPastedResponse] = useState('');

  useEffect(() => {
    setEditablePrompt(prompt);
  }, [prompt]);

  const copyPromptToClipboard = async (label: string) => {
    try {
      await navigator.clipboard.writeText(editablePrompt);
      setCopiedChannel(label);
      setTimeout(() => setCopiedChannel(null), 2600);
    } catch {
      setCopiedChannel('Copy from prompt box below');
      setShowPrompt(true);
    }
  };

  const handleOpenChannel = async (channel: AiChannel) => {
    await copyPromptToClipboard(channel.name);
    window.open(channel.url, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg-subtle)] p-4">
      <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
        <div className="max-w-[62ch]">
          <h3 className="text-xs font-semibold text-[var(--ink-primary)]">{title}</h3>
          <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">{description}</p>
        </div>
        <button
          type="button"
          aria-expanded={showPrompt}
          onClick={() => setShowPrompt((s) => !s)}
          className="btn-secondary px-2.5 py-1 text-xs"
        >
          {showPrompt ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          {showPrompt ? 'Hide Prompt' : 'View / Edit Prompt'}
        </button>
      </div>

      <div className="mb-3.5">
        <p className="mb-2 text-xs font-medium text-[var(--ink-secondary)]">
          1. Copy prompt and paste it into your AI chatbot (free, no API key):
        </p>
        <div className="flex flex-wrap items-center gap-2">
          {AI_CHANNELS.map((ch) => (
            <button
              key={ch.id}
              type="button"
              onClick={() => handleOpenChannel(ch)}
              title={ch.note}
              className="btn-secondary"
            >
              Copy &amp; Open {ch.name}
              <ExternalLink className="h-3 w-3 opacity-70" />
            </button>
          ))}
          <button
            type="button"
            onClick={() => copyPromptToClipboard('Prompt')}
            className="btn-primary"
          >
            {copiedChannel ? <Check className="h-3.5 w-3.5" /> : <ClipboardCopy className="h-3.5 w-3.5" />}
            {copiedChannel ? `Copied (${copiedChannel})` : 'Copy Prompt'}
          </button>
        </div>
      </div>

      {showPrompt && (
        <div className="mb-3.5">
          <label className="mb-1 block text-xs font-medium text-[var(--ink-secondary)]">
            Prompt (editable before copying)
          </label>
          <textarea
            rows={7}
            value={editablePrompt}
            onChange={(e) => setEditablePrompt(e.target.value)}
            className="studio-input font-mono text-[11px]"
          />
        </div>
      )}

      <div className="space-y-2 border-t border-[var(--border-subtle)] pt-3">
        <label className="block text-xs font-medium text-[var(--ink-secondary)]">
          2. Paste the JSON reply from Gemini, Claude, or ChatGPT:
        </label>
        <textarea
          rows={3}
          value={pastedResponse}
          onChange={(e) => setPastedResponse(e.target.value)}
          placeholder='Paste the full AI response here (```json blocks are parsed automatically)...'
          className="studio-input font-mono text-xs"
        />
        {errorMessage && (
          <p role="alert" className="text-xs font-medium text-[var(--status-err)]">
            {errorMessage}
          </p>
        )}
        <button
          type="button"
          disabled={!pastedResponse.trim()}
          onClick={() => onApplyResponse(pastedResponse)}
          className="btn-primary bg-[var(--ink-primary)] hover:bg-[#2c2a26]"
        >
          {applyButtonLabel}
        </button>
      </div>
    </div>
  );
}
