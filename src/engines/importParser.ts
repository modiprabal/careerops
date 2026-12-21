import type { CareerStreamId, ResumeData } from '../domain/types';
import { CAREER_PLAYBOOKS } from '../domain/playbooks';
import { normalizeResumeData } from '../domain/defaults';

export async function extractTextFromFile(file: File): Promise<string> {
  const name = file.name.toLowerCase();

  if (name.endsWith('.md') || name.endsWith('.txt') || name.endsWith('.json')) {
    return await file.text();
  }

  if (name.endsWith('.docx')) {
    const mammoth = await import('mammoth');
    const arrayBuffer = await file.arrayBuffer();
    const result = await mammoth.extractRawText({ arrayBuffer });
    return result.value;
  }

  if (name.endsWith('.pdf')) {
    const pdfjs = await import('pdfjs-dist');
    pdfjs.GlobalWorkerOptions.workerSrc = new URL(
      'pdfjs-dist/build/pdf.worker.min.mjs',
      import.meta.url
    ).toString();

    const arrayBuffer = await file.arrayBuffer();
    const pdf = await pdfjs.getDocument({ data: arrayBuffer }).promise;
    const pages: string[] = [];
    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const content = await page.getTextContent();
      const strings = content.items
        .map((item) => ('str' in item ? item.str : ''))
        .filter(Boolean);
      pages.push(strings.join(' '));
    }
    return pages.join('\n\n');
  }

  throw new Error('Unsupported file type. Upload .pdf, .docx, .md, or .txt.');
}

export function parseResumeHeuristic(rawText: string, streamId: CareerStreamId): ResumeData {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const emailMatch = rawText.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
  const phoneMatch = rawText.match(/(\+?\d[\d\s\-()]{8,16}\d)/);
  const linkedinMatch = rawText.match(/(?:https?:\/\/)?(?:www\.)?linkedin\.com\/in\/[^\s|,)]+/i);
  const githubMatch = rawText.match(/(?:https?:\/\/)?(?:www\.)?github\.com\/[^\s|,)]+/i);

  const name = lines[0]?.replace(/^#+\s*/, '') || 'Imported Candidate';
  const headline =
    lines[1] && !lines[1].includes('@') && lines[1].length < 120
      ? lines[1].replace(/\*\*/g, '')
      : CAREER_PLAYBOOKS[streamId].emergingRoles[0];

  const bullets = lines
    .filter((l) => /^[-*•]\s+/.test(l))
    .map((l) => l.replace(/^[-*•]\s+/, '').trim());

  const summaryCandidate = lines
    .slice(2, 10)
    .filter((l) => l.length > 60 && !/^[-*•]/.test(l))
    .slice(0, 2)
    .join(' ');

  return normalizeResumeData({
    name,
    headline,
    phone: phoneMatch?.[0] ?? '',
    email: emailMatch?.[0] ?? '',
    linkedin: linkedinMatch?.[0]?.replace(/^https?:\/\//, '') ?? '',
    github: githubMatch?.[0]?.replace(/^https?:\/\//, '') ?? '',
    summary: summaryCandidate || 'Review and refine your imported professional summary.',
    skills: [{ id: `sk-imp-${Date.now()}`, category: 'Core Skills', items: '' }],
    experience: [
      {
        id: `exp-imp-${Date.now()}`,
        title: 'Imported Experience (Review & Split Roles)',
        company: '',
        location: '',
        dates: '',
        bullets: bullets.length > 0 ? bullets.slice(0, 14) : ['Organize your experience bullets here.'],
      },
    ],
  });
}
