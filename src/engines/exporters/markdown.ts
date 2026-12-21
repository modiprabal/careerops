import type { CareerStreamId, CoverLetterData, ResumeData } from '../../domain/types';
import { CAREER_PLAYBOOKS } from '../../domain/playbooks';
import { formatDateRange } from '../date';
import { buildResolvedContacts, resolveLinkField } from '../links';

export function buildMarkdownResume(resume: ResumeData, streamId: CareerStreamId): string {
  const playbook = CAREER_PLAYBOOKS[streamId];

  const contact = buildResolvedContacts(resume)
    .map((item) => (item.href ? `[${item.label}](${item.href})` : item.label))
    .join(' | ');

  const lines: string[] = [`# ${resume.name}`];
  if (resume.headline.trim()) lines.push(`**${resume.headline}**`);
  if (contact) lines.push(contact);

  if (resume.summary.trim()) {
    lines.push('\n---\n', '### PROFESSIONAL SUMMARY', resume.summary);
  }

  const skills = resume.skills.filter((s) => s.category.trim() || s.items.trim());
  if (skills.length > 0) {
    lines.push('\n---\n', '### TECHNICAL SKILLS');
    for (const sk of skills) {
      lines.push(`- **${sk.category || 'Skills'}:** ${sk.items}`);
    }
  }

  const exps = resume.experience.filter(
    (e) => e.title.trim() || e.company.trim() || e.bullets.some((b) => b.trim())
  );
  if (exps.length > 0) {
    lines.push('\n---\n', '### PROFESSIONAL EXPERIENCE');
    for (const exp of exps) {
      lines.push(`\n**${exp.title}**`);
      const meta = [exp.company, exp.location, formatDateRange(exp.dates, resume.dateFormat)]
        .filter(Boolean)
        .join(' | ');
      if (meta) lines.push(`*${meta}*`);
      for (const b of exp.bullets.filter((x) => x.trim())) lines.push(`- ${b}`);
    }
  }

  const projs = resume.projects.filter((p) => p.name.trim() || p.bullets.some((b) => b.trim()));
  if (projs.length > 0) {
    lines.push('\n---\n', '### KEY PROJECTS');
    for (const proj of projs) {
      const resolvedLink = resolveLinkField(proj.link, 'project');
      const mdLink = resolvedLink
        ? resolvedLink.href
          ? `[${resolvedLink.label}](${resolvedLink.href})`
          : resolvedLink.label
        : '';
      lines.push(`\n**${[proj.name, proj.subtitle, mdLink].filter(Boolean).join(' | ')}**`);
      for (const b of proj.bullets.filter((x) => x.trim())) lines.push(`- ${b}`);
    }
  }

  const edus = resume.education.filter((e) => e.degree.trim() || e.institution.trim());
  if (edus.length > 0) {
    lines.push('\n---\n', '### EDUCATION');
    for (const edu of edus) {
      lines.push(`\n**${edu.degree}**`);
      const meta = [edu.institution, edu.location, formatDateRange(edu.dates, resume.dateFormat)]
        .filter(Boolean)
        .join(' | ');
      if (meta) lines.push(`*${meta}*`);
      for (const d of edu.details.filter((x) => x.trim())) lines.push(`- ${d}`);
    }
  }

  const pubs = resume.publicationsOrPatents.filter((p) => p.trim());
  if (pubs.length > 0) {
    lines.push('\n---\n', `### ${playbook.publicationsSectionTitle}`);
    for (const p of pubs) lines.push(`- ${p}`);
  }

  const certs = resume.certifications.filter((c) => c.trim());
  if (certs.length > 0) {
    lines.push('\n---\n', '### CERTIFICATIONS');
    for (const c of certs) lines.push(`- ${c}`);
  }

  return lines.join('\n') + '\n';
}

export function buildCoverLetterPlainText(letter: CoverLetterData, resume: ResumeData): string {
  const parts: string[] = [
    resume.name,
    [resume.location, resume.phone, resume.email, resume.linkedin].filter(Boolean).join(' | '),
    '',
    letter.dateLine,
    '',
    [letter.recipientName, letter.recipientTitle, letter.companyName].filter(Boolean).join('\n'),
    letter.roleTitle ? `Re: ${letter.roleTitle}` : '',
    '',
    `Dear ${letter.recipientName || 'Hiring Team'},`,
    '',
    letter.opening,
    '',
    ...letter.bodyParagraphs.flatMap((p) => [p, '']),
    letter.closing,
    '',
    letter.signOff || `Sincerely,\n${resume.name}`,
  ];
  return parts.filter((line, idx, arr) => !(line === '' && arr[idx - 1] === '')).join('\n').trim() + '\n';
}

export function sanitizeFilename(name: string, suffix = 'Resume'): string {
  const clean = `${name}_${suffix}`
    .trim()
    .replace(/[^a-zA-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
  return clean || 'Candidate_Document';
}
