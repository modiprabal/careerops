import type {
  CareerStreamId,
  CoverLetterTone,
  JdAnalysisResult,
  LlmSettings,
  ResumeData,
  VeracityAnswer,
} from '../domain/types';
import { normalizeResumeData } from '../domain/defaults';
import type { GeneratedApplicationPackage } from './tailor';
import {
  buildApplicationPackagePrompt,
  buildImportResumePrompt,
  parsePastedAiJson,
} from './prompts';

async function callProviderJson<T>(settings: LlmSettings, systemPrompt: string, userPrompt: string): Promise<T> {
  if (!settings.apiKey.trim()) {
    throw new Error('No API key configured.');
  }

  if (settings.provider === 'gemini') {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      settings.model
    )}:generateContent?key=${encodeURIComponent(settings.apiKey.trim())}`;
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
        generationConfig: { responseMimeType: 'application/json', temperature: 0.2 },
      }),
    });
    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`Gemini API error (${res.status}): ${errText.slice(0, 180)}`);
    }
    const json = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const text = json.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) throw new Error('Empty response from Gemini.');
    return parsePastedAiJson<T>(text);
  }

  if (settings.provider === 'openai') {
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${settings.apiKey.trim()}`,
      },
      body: JSON.stringify({
        model: settings.model,
        temperature: 0.2,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
      }),
    });
    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`OpenAI API error (${res.status}): ${errText.slice(0, 180)}`);
    }
    const json = (await res.json()) as { choices?: Array<{ message?: { content?: string } }> };
    const text = json.choices?.[0]?.message?.content;
    if (!text) throw new Error('Empty response from OpenAI.');
    return parsePastedAiJson<T>(text);
  }

  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': settings.apiKey.trim(),
      'anthropic-version': '2023-06-01',
      'anthropic-dangerous-direct-browser-access': 'true',
    },
    body: JSON.stringify({
      model: settings.model,
      max_tokens: 4096,
      temperature: 0.2,
      system: systemPrompt,
      messages: [{ role: 'user', content: userPrompt }],
    }),
  });
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Anthropic API error (${res.status}): ${errText.slice(0, 180)}`);
  }
  const json = (await res.json()) as { content?: Array<{ type: string; text?: string }> };
  const text = json.content?.find((c) => c.type === 'text')?.text;
  if (!text) throw new Error('Empty response from Anthropic.');
  return parsePastedAiJson<T>(text);
}

export async function testLlmConnection(settings: LlmSettings): Promise<string> {
  const result = await callProviderJson<{ ok: boolean; note: string }>(
    settings,
    'Return valid JSON only: {"ok": true, "note": "Connection verified"}',
    'Ping'
  );
  return result.note || 'Connection verified';
}

export async function parseResumeWithLlm(
  settings: LlmSettings,
  rawText: string,
  streamId: CareerStreamId
): Promise<ResumeData> {
  const prompt = buildImportResumePrompt(rawText, streamId);
  const parsed = await callProviderJson<Partial<ResumeData>>(
    settings,
    'Return strictly valid JSON matching the requested schema.',
    prompt
  );
  return normalizeResumeData(parsed);
}

export async function generatePackageWithLlm(
  settings: LlmSettings,
  baseResume: ResumeData,
  rawNotes: string,
  company: string,
  roleTitle: string,
  jd: string,
  analysis: JdAnalysisResult,
  answers: VeracityAnswer[],
  streamId: CareerStreamId,
  tone: CoverLetterTone = 'technical'
): Promise<GeneratedApplicationPackage> {
  const prompt = buildApplicationPackagePrompt(
    baseResume,
    rawNotes,
    company,
    roleTitle,
    jd,
    analysis,
    answers,
    streamId,
    tone
  );
  const raw = await callProviderJson<GeneratedApplicationPackage>(
    settings,
    'Return strictly valid JSON matching the requested Application Package schema.',
    prompt
  );
  return {
    resume: normalizeResumeData(raw.resume),
    coverLetter: raw.coverLetter,
    outreach: raw.outreach,
  };
}
