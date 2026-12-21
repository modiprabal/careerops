import type { AtsAuditReport, AtsLintIssue, CareerStreamId, ResumeData } from '../domain/types';
import { CAREER_PLAYBOOKS } from '../domain/playbooks';

const PASSIVE_PREFIXES = [
  'responsible for',
  'duties included',
  'helped with',
  'worked on',
  'tasked with',
  'involved in',
];

const METRIC_REGEX =
  /(\d+(?:\.\d+)?%|\$\d+|₹\s?\d+|\d+\+|\d+x|\b\d+(?:\.\d+)?\s?\/\s?\d+(?:\.\d+)?\b|\d+(?:\.\d+)?\s?(ms|s|sec|min|mins|hrs|hours|days|weeks|k|m|b|l|cr|mb|gb|tb|loc|users|runs|batches|units|skids|records|accounts|documents|points|tables|models|routes|screens|channels|episodes|vectors|classes|services|pipelines|workflows|campaigns|clients|portfolios|migrations|queries))/i;

const STANDARD_DATE_REGEX =
  /((0?[1-9]|1[0-2])\/\d{4}|(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{4}|\d{4})\s*[-–]\s*(Present|Current|(0?[1-9]|1[0-2])\/\d{4}|(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{4}|\d{4})/i;

export function countResumeWords(resume: ResumeData): number {
  const parts: string[] = [
    resume.name,
    resume.headline,
    resume.summary,
    ...resume.skills.map((s) => `${s.category} ${s.items}`),
    ...resume.experience.flatMap((e) => [e.title, e.company, e.location, e.dates, ...e.bullets]),
    ...resume.projects.flatMap((p) => [p.name, p.subtitle, ...p.bullets]),
    ...resume.education.flatMap((e) => [e.degree, e.institution, e.location, e.dates, ...e.details]),
    ...resume.publicationsOrPatents,
    ...resume.certifications,
  ];
  return parts
    .join(' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
}

export function auditResume(resume: ResumeData, streamId: CareerStreamId): AtsAuditReport {
  const issues: AtsLintIssue[] = [];
  const playbook = CAREER_PLAYBOOKS[streamId];
  const wordCount = countResumeWords(resume);

  if (!resume.name.trim()) {
    issues.push({
      id: 'missing-name',
      severity: 'error',
      category: 'format',
      message: 'Candidate name is missing.',
      suggestion: 'Enter your full name in Basics so ATS parsers index your identity.',
    });
  }

  if (!resume.email.trim() || !resume.phone.trim()) {
    issues.push({
      id: 'missing-contact',
      severity: 'warning',
      category: 'format',
      message: 'Email or phone number is missing.',
      suggestion: 'Include both email and phone in the main body header (never Word header boxes).',
    });
  }

  if (wordCount > playbook.recommendedPages.maxWords) {
    issues.push({
      id: 'length-exceeded',
      severity: 'warning',
      category: 'stream',
      message: `Word count (${wordCount}) exceeds the ${playbook.shortName} target (~${playbook.recommendedPages.maxWords} words).`,
      suggestion: 'Switch Paper Density to Compact or trim older bullets so the top third scans in 6-10 seconds.',
    });
  }

  for (const exp of resume.experience) {
    if (exp.dates.trim() && !STANDARD_DATE_REGEX.test(exp.dates.trim())) {
      issues.push({
        id: `date-format-${exp.id}`,
        severity: 'warning',
        category: 'format',
        message: `Non-standard date format "${exp.dates}" in ${exp.title || 'Experience'}.`,
        suggestion: 'Use MM/YYYY - Present or Mon YYYY - Present so ATS parsers compute tenure accurately.',
      });
    }
  }

  const allBullets = [
    ...resume.experience.flatMap((exp) =>
      exp.bullets.map((b, idx) => ({ role: exp.title, bullet: b.trim(), key: `${exp.id}-${idx}` }))
    ),
    ...resume.projects.flatMap((proj) =>
      proj.bullets.map((b, idx) => ({ role: proj.name, bullet: b.trim(), key: `${proj.id}-${idx}` }))
    ),
  ].filter((x) => x.bullet.length > 0);

  let metricBullets = 0;
  for (const item of allBullets) {
    const lower = item.bullet.toLowerCase();
    const passiveHit = PASSIVE_PREFIXES.find((p) => lower.startsWith(p));
    if (passiveHit) {
      issues.push({
        id: `passive-${item.key}`,
        severity: 'warning',
        category: 'xyz',
        message: `Passive bullet opening ("${passiveHit}...") in ${item.role || 'Experience'}.`,
        suggestion: `Lead with a direct verb (${playbook.authoritativeVerbs.slice(0, 3).join(', ')}) and state the measurable outcome.`,
      });
    }
    if (METRIC_REGEX.test(item.bullet)) {
      metricBullets++;
    }
  }

  if (allBullets.length >= 3 && metricBullets / allBullets.length < 0.4) {
    issues.push({
      id: 'low-metrics',
      severity: 'info',
      category: 'xyz',
      message: `Only ${metricBullets} of ${allBullets.length} bullets include measurable numbers.`,
      suggestion: 'Use the Google XYZ pattern (Accomplished X as measured by Y, by doing Z) where real data exists.',
    });
  }

  const evidenceCorpus = [
    resume.summary,
    ...resume.experience.flatMap((e) => [e.title, ...e.bullets]),
    ...resume.projects.flatMap((p) => [p.name, p.subtitle, ...p.bullets]),
    ...resume.publicationsOrPatents,
  ]
    .join(' ')
    .toLowerCase();

  const listedSkills = resume.skills
    .flatMap((g) => g.items.split(','))
    .map((s) => s.trim())
    .filter((s) => s.length >= 3);

  const unbackedSkills: string[] = [];
  for (const rawSkill of listedSkills) {
    const parenMatches = [...rawSkill.matchAll(/\(([^)]+)\)/g)]
      .map((m) => m[1].trim().toLowerCase())
      .filter((t) => t.length >= 3);
    const baseToken = rawSkill.replace(/\([^)]*\)/g, '').trim().toLowerCase();
    const slashParts = baseToken
      .split(/\s*\/\s*/)
      .map((p) => p.trim())
      .filter((p) => p.length >= 2);

    const backedByBase = baseToken.length >= 3 && evidenceCorpus.includes(baseToken);
    const backedByParen = parenMatches.some((t) => evidenceCorpus.includes(t));
    const backedBySlashParts =
      slashParts.length > 1 && slashParts.every((p) => evidenceCorpus.includes(p));

    if (baseToken.length >= 3 && !backedByBase && !backedByParen && !backedBySlashParts) {
      unbackedSkills.push(rawSkill);
    }
  }

  if (unbackedSkills.length > 0) {
    issues.push({
      id: 'unbacked-skills',
      severity: 'info',
      category: 'skills',
      message: `${unbackedSkills.length} listed skill(s) lack context in Summary/Experience: ${unbackedSkills.slice(0, 4).join(', ')}${unbackedSkills.length > 4 ? '...' : ''}.`,
      suggestion: '2026 semantic ATS ranks skills higher when backed inside experience or project bullets.',
    });
  }

  const fullText = [
    resume.headline,
    resume.summary,
    ...resume.skills.map((s) => s.items),
    ...resume.experience.flatMap((e) => e.bullets),
    ...resume.projects.flatMap((p) => p.bullets),
  ].join(' ');

  for (const pair of playbook.acronymPairs) {
    const acronymRegex = new RegExp(`\\b${pair.acronym}\\b`);
    if (acronymRegex.test(fullText) && !fullText.toLowerCase().includes(pair.expansion.toLowerCase())) {
      issues.push({
        id: `acronym-${pair.acronym}`,
        severity: 'info',
        category: 'stream',
        message: `Acronym "${pair.acronym}" is not expanded on first mention.`,
        suggestion: `Write "${pair.expansion} (${pair.acronym})" once so both exact and semantic parsers match.`,
      });
    }
  }

  if (streamId === 'hardware' && /\baltium\b/i.test(fullText) && !/altium designer/i.test(fullText)) {
    issues.push({
      id: 'hw-altium',
      severity: 'info',
      category: 'stream',
      message: 'Found "Altium" without full suite name "Altium Designer".',
      suggestion: 'Hardware ATS filters often query exact EDA suite names ("Altium Designer", "Cadence Allegro").',
    });
  }

  // Compute 0-100 readiness score
  let score = 100;
  for (const issue of issues) {
    if (issue.severity === 'error') score -= 25;
    else if (issue.severity === 'warning') score -= 10;
    else score -= 4;
  }
  if (wordCount < 60) score = Math.min(score, 40);

  const wordsPerPage = resume.density === 'compact' ? 560 : resume.density === 'spacious' ? 410 : 480;
  const estimatedPages = Math.max(1, Math.round((wordCount / wordsPerPage) * 10) / 10);

  return {
    score: Math.max(0, Math.min(100, score)),
    wordCount,
    estimatedPages,
    issues,
  };
}
