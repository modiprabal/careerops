import { describe, expect, it } from 'vitest';
import JSZip from 'jszip';
import { createSampleProfile } from '../domain/playbooks';
import { auditResume } from '../engines/linter';
import { analyzeJdOffline, computeResumeDiff, extractJdCandidates } from '../engines/analyzer';
import { generateOfflinePackage } from '../engines/tailor';
import { buildAtsDocxBlob } from '../engines/exporters/docxResume';
import { buildCoverLetterDocxBlob } from '../engines/exporters/docxCoverLetter';
import { buildCoverLetterPlainText, buildMarkdownResume } from '../engines/exporters/markdown';
import { buildResolvedContacts, resolveLinkField } from '../engines/links';
import {
  AI_CHANNELS,
  buildApplicationPackagePrompt,
  parsePastedAiJson,
} from '../engines/prompts';
import { formatDateRange } from '../engines/date';

describe('2026 ATS Scorer & Stream Linter', () => {
  it('computes numeric readiness score and flags passive phrasing, bad dates, and unbacked skills', () => {
    const profile = createSampleProfile('software_ai');
    const cleanReport = auditResume(profile.resume, 'software_ai');
    expect(cleanReport.score).toBe(100);
    expect(cleanReport.issues).toHaveLength(0);

    profile.resume.experience[0].dates = 'Summer 2024';
    profile.resume.experience[0].bullets.push('Responsible for maintaining old scripts.');
    profile.resume.skills[0].items += ', Haskell, Erlang';

    const dirtyReport = auditResume(profile.resume, 'software_ai');
    expect(dirtyReport.score).toBeLessThan(cleanReport.score);
    expect(dirtyReport.issues.some((i) => i.id.startsWith('date-format-'))).toBe(true);
    expect(dirtyReport.issues.some((i) => i.id.startsWith('passive-'))).toBe(true);
    expect(dirtyReport.issues.some((i) => i.id === 'unbacked-skills')).toBe(true);
  });

  it('flags hardware Altium short name and biotech unexpanded acronyms', () => {
    const hw = createSampleProfile('hardware');
    hw.resume.summary = 'Designed 8-layer boards in Altium.';
    hw.resume.skills[0].items = 'Altium, LTspice';
    hw.resume.experience[0].bullets = ['Designed PCB in Altium with 99% yield.'];
    expect(auditResume(hw.resume, 'hardware').issues.some((i) => i.id === 'hw-altium')).toBe(true);

    const bio = createSampleProfile('biotech');
    bio.resume.summary = 'Worked on TFF skids.';
    bio.resume.skills[0].items = 'TFF';
    bio.resume.experience[0].bullets = ['Configured TFF recipes across 12 batches.'];
    expect(auditResume(bio.resume, 'biotech').issues.some((i) => i.id === 'acronym-TFF')).toBe(true);
  });
});

describe('JD Analyzer Deduplication & Resume Diff', () => {
  it('deduplicates subsumed tokens like SOC inside SOC 2 and PCIe Gen inside PCIe Gen 4', () => {
    const terms = extractJdCandidates(
      'Required: PCIe Gen 4, SOC 2 compliance, Python, FastAPI.',
      'software_ai'
    );
    expect(terms).toContain('PCIe Gen 4');
    expect(terms).toContain('SOC 2');
    expect(terms).not.toContain('SOC');
    expect(terms).not.toContain('PCIe Gen');
  });

  it('computes headline, summary, and bullet diffs against Master Resume', () => {
    const master = createSampleProfile('software_ai').resume;
    const variant = JSON.parse(JSON.stringify(master));
    variant.headline = 'Staff AI Systems Engineer';
    variant.experience[0].bullets.push('Architected vLLM inference cluster cutting P95 latency by 42%.');

    const diff = computeResumeDiff(master, variant);
    expect(diff.headlineChanged).toBe(true);
    expect(diff.summaryChanged).toBe(false);
    expect(diff.changedBulletsCount).toBe(1);
  });
});

describe('Complete Application Package Generator (Resume + Cover Letter + Outreach)', () => {
  it('strictly excludes skipped terms and generates honest cover letter and interview talking points', () => {
    const profile = createSampleProfile('biotech');
    const jd =
      'Seeking Downstream Process Engineer with UNICORN Software, Tangential Flow Filtration, SCADA, and PLC experience.';
    const analysis = analyzeJdOffline(
      jd,
      'Downstream Process Engineer',
      profile.resume,
      '',
      [],
      'biotech'
    );

    const pkg = generateOfflinePackage(
      profile.resume,
      'BioNova Biologics',
      'Downstream Process Engineer',
      analysis,
      [
        { term: 'SCADA', decision: 'skip', evidenceNote: '' },
        { term: 'PLC', decision: 'support_only', evidenceNote: 'Assisted automation team during SAT checkout' },
      ],
      'biotech',
      'technical'
    );

    const resumeJson = JSON.stringify(pkg.resume);
    expect(resumeJson).not.toContain('SCADA');
    expect(resumeJson).toContain('Supported PLC activities: Assisted automation team during SAT checkout.');

    expect(pkg.coverLetter.companyName).toBe('BioNova Biologics');
    expect(pkg.coverLetter.opening).toContain('Downstream Process Engineer');
    expect(pkg.coverLetter.bodyParagraphs.join(' ')).toContain('PLC');

    expect(pkg.outreach.linkedinNote.length).toBeLessThanOrEqual(300);
    expect(pkg.outreach.interviewTalkingPoints.some((p) => p.includes('SCADA'))).toBe(true);
  });
});

describe('Native OpenXML (.docx) & Markdown Exporters', () => {
  it('exports valid .docx archives for both Resume (with Projects) and Cover Letter', async () => {
    const sw = createSampleProfile('software_ai');
    sw.resume.name = 'Prabal & Co <Test>';

    const resumeBlob = await buildAtsDocxBlob(sw.resume, 'software_ai');
    const resumeZip = await JSZip.loadAsync(await resumeBlob.arrayBuffer());
    const resumeXml = await resumeZip.file('word/document.xml')!.async('string');
    const resumeRels = await resumeZip.file('word/_rels/document.xml.rels')!.async('string');
    expect(resumeXml).toContain('Prabal &amp; Co &lt;Test&gt;');
    expect(resumeXml).toContain('KEY PROJECTS');
    expect(resumeXml).toContain('EnclaveDrop');
    expect(resumeXml).toContain('<w:hyperlink r:id="rIdLink');
    expect(resumeRels).toContain('TargetMode="External"');
    expect(resumeRels).toContain('https://github.com/modiprabal/enclavedrop');

    const analysis = analyzeJdOffline('Need Python and FastAPI.', 'AI Engineer', sw.resume, '', [], 'software_ai');
    const pkg = generateOfflinePackage(sw.resume, 'Veridian AI', 'AI Engineer', analysis, [], 'software_ai');
    const clBlob = await buildCoverLetterDocxBlob(pkg.coverLetter, sw.resume);
    const clZip = await JSZip.loadAsync(await clBlob.arrayBuffer());
    const clXml = await clZip.file('word/document.xml')!.async('string');
    expect(clXml).toContain('Dear Hiring Team,');
    expect(clXml).toContain('Veridian AI');

    const md = buildMarkdownResume(sw.resume, 'software_ai');
    expect(md).toContain('### KEY PROJECTS');
    const clTxt = buildCoverLetterPlainText(pkg.coverLetter, sw.resume);
    expect(clTxt).toContain('Re: AI Engineer');
  });
});

describe('Chatbot Bridge Prompts & Date Normalizer', () => {
  it('builds one-shot Application Package prompts and parses fenced JSON', () => {
    expect(AI_CHANNELS.map((c) => c.name)).toEqual(['Gemini', 'Claude', 'ChatGPT']);
    const sw = createSampleProfile('software_ai');
    const analysis = analyzeJdOffline('Need Python and CUDA.', 'AI Engineer', sw.resume, '', [], 'software_ai');
    const prompt = buildApplicationPackagePrompt(
      sw.resume,
      '',
      'Veridian AI',
      'AI Engineer',
      'Need Python and CUDA.',
      analysis,
      [{ term: 'CUDA', decision: 'skip', evidenceNote: '' }],
      'software_ai',
      'executive'
    );
    expect(prompt).toContain('"coverLetter"');
    expect(prompt).toContain('"outreach"');
    expect(prompt).toContain('STRICTLY EXCLUDED TERMS: ["CUDA"]');

    const parsed = parsePastedAiJson<{ ok: boolean }>('Here you go:\n```json\n{"ok": true}\n```');
    expect(parsed.ok).toBe(true);

    expect(formatDateRange('05/2025 - Present', 'Mon YYYY')).toBe('May 2025 - Present');
  });
});

describe('Hyperlink Resolver for PDF, DOCX, and Markdown', () => {
  it('resolves concise labels and valid hrefs for bare URLs, emails, and custom markdown anchors', () => {
    expect(resolveLinkField('modiprabal@gmail.com', 'email')).toEqual({
      label: 'modiprabal@gmail.com',
      href: 'mailto:modiprabal@gmail.com',
    });
    expect(resolveLinkField('linkedin.com/in/modiprabal', 'linkedin')).toEqual({
      label: 'LinkedIn',
      href: 'https://linkedin.com/in/modiprabal',
    });
    expect(resolveLinkField('https://github.com/modiprabal/', 'github')).toEqual({
      label: 'GitHub',
      href: 'https://github.com/modiprabal/',
    });
    expect(resolveLinkField('[shaadiaangan.com](https://www.shaadiaangan.com)', 'project')).toEqual({
      label: 'shaadiaangan.com',
      href: 'https://www.shaadiaangan.com',
    });
    expect(resolveLinkField('Live App | shaadiaangan.com', 'project')).toEqual({
      label: 'Live App',
      href: 'https://shaadiaangan.com',
    });

    const sw = createSampleProfile('software_ai');
    const contacts = buildResolvedContacts(sw.resume);
    expect(contacts.map((c) => c.label)).toEqual([
      'Bengaluru, India',
      '+91-7355765828',
      'modiprabal@gmail.com',
      'LinkedIn',
      'GitHub',
      'Portfolio',
    ]);
  });
});
