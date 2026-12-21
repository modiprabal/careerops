import type {
  AnalyzedKeyword,
  CareerStreamId,
  EvidenceEntry,
  JdAnalysisResult,
  ResumeData,
} from '../domain/types';
import { CAREER_PLAYBOOKS } from '../domain/playbooks';

const COMMON_STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'that', 'this', 'from', 'your', 'will', 'have', 'are', 'our',
  'you', 'not', 'but', 'all', 'can', 'has', 'was', 'were', 'been', 'being', 'about', 'into',
  'more', 'other', 'such', 'than', 'then', 'them', 'they', 'their', 'what', 'when', 'where',
  'which', 'while', 'work', 'working', 'team', 'teams', 'role', 'position', 'experience',
  'years', 'strong', 'ability', 'skills', 'using', 'including', 'across', 'must', 'should',
  'preferred', 'required', 'responsibilities', 'qualifications', 'requirements', 'company',
  'join', 'help', 'build', 'building', 'ensure', 'support', 'manage', 'develop', 'looking',
  'nice', 'own', 'lead', 'seeking', 'hiring', 'plus', 'senior', 'junior', 'staff', 'core',
]);

const KNOWN_MULTIWORD_TERMS = [
  'Downstream Processing',
  'Upstream Processing',
  'Tangential Flow Filtration',
  'Viral Filtration',
  'Depth Filtration',
  'Chromatography Systems',
  'Equipment Qualification',
  'Computer System Validation',
  'Quality Management System',
  'Change Control',
  'Corrective and Preventive Action',
  'Deviation Investigations',
  'Cleaning Validation',
  'Process Validation',
  'Root Cause Analysis',
  'User Requirement Specifications',
  'UNICORN Software',
  'Merck CCP',
  'Altium Designer',
  'Cadence Allegro',
  'PCIe Gen 4',
  'PCIe Gen 5',
  'Signal Integrity',
  'Power Integrity',
  'Design for Manufacturing',
  'Design for Testability',
  'Real-Time Operating System',
  'Embedded Systems',
  'Retrieval-Augmented Generation',
  'Text-to-SQL',
  'Machine Learning',
  'Distributed Systems',
  'Prompt Engineering',
  'LLM Evaluation',
  'Product-Led Growth',
  'Go-to-Market',
  'Pricing Strategy',
  'Cross-Functional Leadership',
  'A/B Testing',
  'Zero Trust',
  'SOC 2',
  'CI/CD',
  'IQ/OQ/PQ',
];

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function buildProfileCorpus(resume: ResumeData, rawNotes: string): string {
  return [
    resume.headline,
    resume.summary,
    ...resume.skills.map((s) => `${s.category} ${s.items}`),
    ...resume.experience.flatMap((e) => [e.title, e.company, ...e.bullets]),
    ...resume.projects.flatMap((p) => [p.name, p.subtitle, ...p.bullets]),
    ...resume.education.flatMap((e) => [e.degree, ...e.details]),
    ...resume.publicationsOrPatents,
    ...resume.certifications,
    rawNotes,
  ]
    .join(' ')
    .toLowerCase();
}

export function extractJdCandidates(jd: string, streamId: CareerStreamId): string[] {
  const playbook = CAREER_PLAYBOOKS[streamId];
  const rawList: string[] = [];

  for (const phrase of [...KNOWN_MULTIWORD_TERMS, ...playbook.highScrutinyTerms]) {
    const re = new RegExp(`\\b${escapeRegExp(phrase)}\\b`, 'i');
    if (re.test(jd)) rawList.push(phrase);
  }

  const acronymMatches = jd.match(/\b[A-Z][A-Z0-9/+&-]{1,7}\b/g) ?? [];
  for (const token of acronymMatches) {
    if (!['THE', 'AND', 'FOR', 'YOU', 'ARE', 'OUR', 'JOB', 'WHO', 'ALL', 'USA', 'USD', 'INR', 'LPA'].includes(token)) {
      rawList.push(token);
    }
  }

  const techTokenMatches = jd.match(/\b[A-Z][a-zA-Z0-9+#.-]{2,}(?:\s+[A-Z][a-zA-Z0-9+#.-]{2,})?\b/g) ?? [];
  for (const token of techTokenMatches) {
    const lower = token.toLowerCase();
    if (COMMON_STOP_WORDS.has(lower)) continue;
    if (token.split(/\s+/).every((w) => COMMON_STOP_WORDS.has(w.toLowerCase()))) continue;
    rawList.push(token);
  }

  // Deduplicate case-insensitively and drop short tokens already subsumed by longer matched phrases (e.g. "SOC" inside "SOC 2", "PCIe Gen" inside "PCIe Gen 4")
  const uniqueMap = new Map<string, string>();
  for (const item of rawList) {
    const clean = item.trim();
    if (clean.length < 2) continue;
    const key = clean.toLowerCase();
    if (!uniqueMap.has(key)) uniqueMap.set(key, clean);
  }

  const values = Array.from(uniqueMap.values());
  const filtered = values.filter(
    (term) =>
      !values.some(
        (other) =>
          other.toLowerCase() !== term.toLowerCase() &&
          other.length > term.length &&
          other.toLowerCase().includes(term.toLowerCase()) &&
          (other.toLowerCase().startsWith(`${term.toLowerCase()} `) ||
            other.toLowerCase().endsWith(` ${term.toLowerCase()}`))
      )
  );

  return filtered.slice(0, 18);
}

export function analyzeJdOffline(
  jd: string,
  roleTitle: string,
  resume: ResumeData,
  rawNotes: string,
  evidenceLedger: EvidenceEntry[],
  streamId: CareerStreamId
): JdAnalysisResult {
  const corpus = buildProfileCorpus(resume, rawNotes);
  const playbook = CAREER_PLAYBOOKS[streamId];
  const candidates = extractJdCandidates(jd, streamId);
  const ledgerMap = new Map(evidenceLedger.map((e) => [e.keyword.toLowerCase(), e]));
  const keywords: AnalyzedKeyword[] = [];

  for (const term of candidates) {
    const lower = term.toLowerCase();
    const ledgerEntry = ledgerMap.get(lower);

    if (ledgerEntry?.status === 'excluded') {
      keywords.push({
        term,
        tier: 'verify_before_use',
        reason: 'Previously marked Skip in your Evidence Vault.',
        verificationQuestion: `The JD mentions "${term}". Has your hands-on experience changed?`,
      });
      continue;
    }

    if (ledgerEntry?.status === 'confirmed' || corpus.includes(lower)) {
      keywords.push({
        term,
        tier: 'confirmed',
        reason: ledgerEntry ? `Confirmed in Evidence Vault: ${ledgerEntry.note || 'verified'}` : 'Directly evidenced in your Master Resume.',
      });
      continue;
    }

    if (ledgerEntry?.status === 'support_only') {
      keywords.push({
        term,
        tier: 'supporting',
        reason: 'Saved as exposure-only in Evidence Vault (uses collaborative verbs).',
      });
      continue;
    }

    const words = lower.split(/\s+/).filter((w) => w.length > 3);
    const hasPartialOverlap = words.length > 1 && words.some((w) => corpus.includes(w));
    const isHighScrutiny = playbook.highScrutinyTerms.some((t) => t.toLowerCase() === lower);

    if (hasPartialOverlap && !isHighScrutiny) {
      keywords.push({
        term,
        tier: 'supporting',
        reason: 'Adjacent to existing terminology in your Master Resume.',
      });
    } else {
      keywords.push({
        term,
        tier: 'verify_before_use',
        reason: isHighScrutiny
          ? `High-scrutiny ${playbook.shortName} requirement missing from Master Resume.`
          : 'Mentioned in JD but not found in Master Resume.',
        verificationQuestion: `Have you worked directly with ${term}, had supporting exposure, or should we skip it?`,
      });
    }
  }

  const confirmedCount = keywords.filter((k) => k.tier === 'confirmed').length;
  const supportingCount = keywords.filter((k) => k.tier === 'supporting').length;
  const total = Math.max(keywords.length, 1);
  const matchScore = Math.min(100, Math.round(((confirmedCount + supportingCount * 0.5) / total) * 100));

  return {
    matchScore,
    targetTitles: [roleTitle || playbook.emergingRoles[0], ...playbook.emergingRoles.slice(0, 2)].filter(Boolean),
    keywords,
    emphasisBreakdown: [
      { area: 'Core Domain Execution', weightPct: 45 },
      { area: 'Tools, Platforms & Systems', weightPct: 30 },
      { area: 'Quality, Scale & Cross-Functional Impact', weightPct: 25 },
    ],
    usedLlm: false,
  };
}

export interface ResumeDiffSummary {
  headlineChanged: boolean;
  summaryChanged: boolean;
  changedBulletsCount: number;
  addedBulletsSet: Set<string>;
}

export function computeResumeDiff(master: ResumeData, variant: ResumeData): ResumeDiffSummary {
  const masterBullets = new Set([
    ...master.experience.flatMap((e) => e.bullets.map((b) => b.trim())),
    ...master.projects.flatMap((p) => p.bullets.map((b) => b.trim())),
  ]);

  const addedBulletsSet = new Set<string>();
  for (const b of [
    ...variant.experience.flatMap((e) => e.bullets.map((x) => x.trim())),
    ...variant.projects.flatMap((p) => p.bullets.map((x) => x.trim())),
  ]) {
    if (b && !masterBullets.has(b)) {
      addedBulletsSet.add(b);
    }
  }

  return {
    headlineChanged: master.headline.trim() !== variant.headline.trim(),
    summaryChanged: master.summary.trim() !== variant.summary.trim(),
    changedBulletsCount: addedBulletsSet.size,
    addedBulletsSet,
  };
}
