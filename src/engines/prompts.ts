import type {
  CareerStreamId,
  CoverLetterTone,
  JdAnalysisResult,
  ResumeData,
  VeracityAnswer,
} from '../domain/types';
import { CAREER_PLAYBOOKS } from '../domain/playbooks';

export interface AiChannel {
  id: 'gemini' | 'claude' | 'chatgpt';
  name: string;
  url: string;
  note: string;
}

export const AI_CHANNELS: AiChannel[] = [
  { id: 'gemini', name: 'Gemini', url: 'https://gemini.google.com/app', note: 'Fast structured JSON for long JDs' },
  { id: 'claude', name: 'Claude', url: 'https://claude.ai/new', note: 'Nuanced prose for bullets & cover letters' },
  { id: 'chatgpt', name: 'ChatGPT', url: 'https://chatgpt.com/', note: 'Strong ATS keyword & outreach synthesis' },
];

export function parsePastedAiJson<T>(rawText: string): T {
  const trimmed = rawText.trim();
  if (!trimmed) {
    throw new Error('Paste the JSON reply from Gemini, Claude, or ChatGPT first.');
  }

  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : trimmed;
  const firstBrace = candidate.indexOf('{');
  const lastBrace = candidate.lastIndexOf('}');

  if (firstBrace === -1 || lastBrace === -1 || lastBrace <= firstBrace) {
    throw new Error('No JSON object found. Make sure you copied the full JSON code block from the AI reply.');
  }

  try {
    return JSON.parse(candidate.slice(firstBrace, lastBrace + 1)) as T;
  } catch {
    throw new Error('The pasted JSON appears incomplete or malformed. Copy the entire JSON block and try again.');
  }
}

export function buildApplicationPackagePrompt(
  baseResume: ResumeData,
  rawNotes: string,
  company: string,
  roleTitle: string,
  jd: string,
  analysis: JdAnalysisResult,
  answers: VeracityAnswer[],
  streamId: CareerStreamId,
  tone: CoverLetterTone = 'technical'
): string {
  const playbook = CAREER_PLAYBOOKS[streamId];
  const confirmedAnswers = answers.filter((a) => a.decision === 'confirmed');
  const supportAnswers = answers.filter((a) => a.decision === 'support_only');
  const skippedTerms = answers.filter((a) => a.decision === 'skip').map((a) => a.term);

  return `You are a veracity-first Career Application Strategist for the ${playbook.name} career stream.

TASK:
Generate a complete, 100% honest Application Package for ${roleTitle || 'the target role'} at ${company || 'the target company'}:
1. "resume": Tailored ATS Resume matching the exact schema of BASE RESUME below.
2. "coverLetter": Formal single-column Cover Letter (tone: "${tone}") grounded strictly in verified achievements, with zero generic clichés.
3. "outreach": A <= 290-character LinkedIn note, a concise Hiring Manager cold email, and 3-4 interview talking points (covering strongest verified proof + honest framing for exposure-only or skipped gaps).

STRICT VERACITY & 2026 ATS RULES:
- NEVER claim or include any skipped term: ${JSON.stringify(skippedTerms)}.
- For CONFIRMED Q&A items, use authoritative action verbs (${playbook.authoritativeVerbs.join(', ')}) grounded in the candidate's evidence note.
- For SUPPORT-ONLY Q&A items, ONLY use collaborative verbs (${playbook.supportVerbs.join(', ')}).
- NEVER fabricate metrics, companies, job titles, dates, or degrees.
- Use Google XYZ bullet structure where metrics exist, back listed skills inside experience/project bullets, expand acronyms on first mention, and keep resume length <= ${playbook.recommendedPages.maxWords} words.
${playbook.ndaReminder ? `- NDA RULE: ${playbook.ndaReminder}` : ''}

OUTPUT FORMAT:
Return ONLY a single \`\`\`json code block with this exact top-level structure:
{
  "resume": { ...exact same fields as BASE RESUME JSON... },
  "coverLetter": {
    "recipientName": "Hiring Team",
    "recipientTitle": "",
    "companyName": "${company || 'Target Company'}",
    "roleTitle": "${roleTitle || 'Target Role'}",
    "dateLine": "${new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}",
    "tone": "${tone}",
    "opening": "Opening paragraph",
    "bodyParagraphs": ["Evidence paragraph 1", "Evidence paragraph 2"],
    "closing": "Closing paragraph",
    "signOff": "Sincerely,\\n${baseResume.name || 'Candidate'}"
  },
  "outreach": {
    "linkedinNote": "<= 290 chars direct note",
    "coldEmailSubject": "Crisp subject line",
    "coldEmailBody": "Short 2-paragraph email",
    "interviewTalkingPoints": ["Talking point 1", "Talking point 2", "Gap bridge point"]
  }
}

CONFIRMED JD KEYWORDS: ${JSON.stringify(analysis.keywords.filter((k) => k.tier === 'confirmed').map((k) => k.term))}
USER-CONFIRMED Q&A ANSWERS: ${JSON.stringify(confirmedAnswers)}
USER SUPPORT-ONLY Q&A ANSWERS: ${JSON.stringify(supportAnswers)}
STRICTLY EXCLUDED TERMS: ${JSON.stringify(skippedTerms)}

JOB DESCRIPTION:
"""
${jd.trim().slice(0, 8000)}
"""

EXTRA VERIFIED NOTES:
${rawNotes.trim() || '(None)'}

BASE RESUME JSON:
${JSON.stringify(baseResume, null, 2)}`;
}

export function buildCoverLetterOnlyPrompt(
  resume: ResumeData,
  company: string,
  roleTitle: string,
  jd: string,
  tone: CoverLetterTone
): string {
  return `Write an honest, crisp, non-generic Cover Letter (tone: "${tone}") for ${roleTitle || 'the role'} at ${company || 'the company'}, grounded strictly in the candidate's verified resume below. Do NOT invent claims or metrics.

Return ONLY a single \`\`\`json code block:
{
  "recipientName": "Hiring Team",
  "recipientTitle": "",
  "companyName": "${company || 'Target Company'}",
  "roleTitle": "${roleTitle || 'Target Role'}",
  "dateLine": "${new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}",
  "tone": "${tone}",
  "opening": "Opening paragraph",
  "bodyParagraphs": ["Body paragraph 1", "Body paragraph 2"],
  "closing": "Closing paragraph",
  "signOff": "Sincerely,\\n${resume.name || 'Candidate'}"
}

JOB DESCRIPTION:
"""
${jd.trim().slice(0, 6000)}
"""

CANDIDATE RESUME JSON:
${JSON.stringify(resume, null, 2)}`;
}

export function buildImportResumePrompt(rawText: string, streamId: CareerStreamId): string {
  const playbook = CAREER_PLAYBOOKS[streamId];
  return `You are a strict, accurate resume parser for the ${playbook.name} career stream.
Extract ONLY facts explicitly present in the resume text below into a single JSON object. Do NOT invent metrics, dates, degrees, or skills.

Return ONLY a single \`\`\`json code block:
{
  "name": "string",
  "headline": "string",
  "location": "string",
  "phone": "string",
  "email": "string",
  "linkedin": "string",
  "github": "string",
  "portfolio": "string",
  "otherLink": "string",
  "dateFormat": "MM/YYYY",
  "density": "standard",
  "summary": "string",
  "skills": [{ "id": "sk-1", "category": "string", "items": "comma-separated skills" }],
  "experience": [{ "id": "exp-1", "title": "string", "company": "string", "location": "string", "dates": "MM/YYYY - Present", "bullets": ["string"] }],
  "projects": [{ "id": "proj-1", "name": "string", "subtitle": "string", "link": "string", "bullets": ["string"] }],
  "education": [{ "id": "edu-1", "degree": "string", "institution": "string", "location": "string", "dates": "MM/YYYY - MM/YYYY", "details": ["string"] }],
  "publicationsOrPatents": ["string"],
  "certifications": ["string"]
}

SOURCE RESUME TEXT:
"""
${rawText.trim().slice(0, 16000)}
"""`;
}

export function buildFormatSkillsPrompt(rawSkillsText: string, streamId: CareerStreamId): string {
  const playbook = CAREER_PLAYBOOKS[streamId];
  return `Group the candidate's raw skills below into 2 to 5 clean, custom ATS categories suited for ${playbook.name}. Do NOT invent skills not in the input.

Return ONLY a single \`\`\`json code block:
{
  "skills": [
    { "id": "sk-1", "category": "Custom Category Name", "items": "Skill 1, Skill 2, Skill 3" }
  ]
}

RAW SKILLS:
"""
${rawSkillsText.trim().slice(0, 6000)}
"""`;
}

export function buildFormatExperiencePrompt(
  rawExperienceText: string,
  streamId: CareerStreamId,
  dateFormat: string
): string {
  const playbook = CAREER_PLAYBOOKS[streamId];
  return `Convert the candidate's raw work history or bullet notes below into structured ATS experience entries for ${playbook.name}.
- NEVER fabricate metrics, job titles, companies, or skills.
- Start bullets with strong action verbs and format dates as "${dateFormat}".

Return ONLY a single \`\`\`json code block:
{
  "experience": [
    {
      "id": "exp-1",
      "title": "Job Title",
      "company": "Company Name",
      "location": "City, Country",
      "dates": "${dateFormat === 'Mon YYYY' ? 'May 2025 - Present' : dateFormat === 'YYYY' ? '2025 - Present' : '05/2025 - Present'}",
      "bullets": ["Honest XYZ bullet 1", "Honest XYZ bullet 2"]
    }
  ]
}

RAW EXPERIENCE NOTES:
"""
${rawExperienceText.trim().slice(0, 12000)}
"""`;
}
