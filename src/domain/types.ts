export type CareerStreamId =
  | 'biotech'
  | 'hardware'
  | 'software_ai'
  | 'product_ops'
  | 'custom';

export type DateDisplayFormat = 'MM/YYYY' | 'Mon YYYY' | 'YYYY';
export type PaperDensity = 'compact' | 'standard' | 'spacious';
export type CoverLetterTone = 'technical' | 'executive' | 'warm';

export interface SkillGroup {
  id: string;
  category: string;
  items: string;
}

export interface ExperienceItem {
  id: string;
  title: string;
  company: string;
  location: string;
  dates: string;
  bullets: string[];
}

export interface ProjectItem {
  id: string;
  name: string;
  subtitle: string;
  link: string;
  bullets: string[];
}

export interface EducationItem {
  id: string;
  degree: string;
  institution: string;
  location: string;
  dates: string;
  details: string[];
}

export interface EvidenceEntry {
  id: string;
  keyword: string;
  status: 'confirmed' | 'support_only' | 'excluded';
  note: string;
  updatedAt: string;
}

export interface ResumeData {
  name: string;
  headline: string;
  location: string;
  phone: string;
  email: string;
  linkedin: string;
  github: string;
  portfolio: string;
  otherLink: string;
  dateFormat: DateDisplayFormat;
  density: PaperDensity;
  summary: string;
  skills: SkillGroup[];
  experience: ExperienceItem[];
  projects: ProjectItem[];
  education: EducationItem[];
  publicationsOrPatents: string[];
  certifications: string[];
}

export interface MasterProfile {
  id: string;
  label: string;
  streamId: CareerStreamId;
  resume: ResumeData;
  rawNotes: string;
  evidenceLedger: EvidenceEntry[];
  updatedAt: string;
}

export interface ProfileSnapshot {
  id: string;
  profileId: string;
  label: string;
  streamId: CareerStreamId;
  resume: ResumeData;
  rawNotes: string;
  createdAt: string;
}

export type KeywordTier = 'confirmed' | 'supporting' | 'verify_before_use';

export interface AnalyzedKeyword {
  term: string;
  tier: KeywordTier;
  reason: string;
  verificationQuestion?: string;
}

export interface VeracityAnswer {
  term: string;
  decision: 'confirmed' | 'support_only' | 'skip';
  evidenceNote: string;
}

export interface JdAnalysisResult {
  matchScore: number;
  targetTitles: string[];
  roleContextBrief?: string;
  keywords: AnalyzedKeyword[];
  emphasisBreakdown: Array<{ area: string; weightPct: number }>;
  usedLlm: boolean;
}

export interface CoverLetterData {
  recipientName: string;
  recipientTitle: string;
  companyName: string;
  roleTitle: string;
  dateLine: string;
  tone: CoverLetterTone;
  opening: string;
  bodyParagraphs: string[];
  closing: string;
  signOff: string;
}

export interface OutreachBrief {
  linkedinNote: string;
  coldEmailSubject: string;
  coldEmailBody: string;
  interviewTalkingPoints: string[];
}

export type ApplicationStage =
  | 'saved'
  | 'applied'
  | 'screen'
  | 'interview'
  | 'offer'
  | 'archived';

export type WorkMode = 'onsite' | 'hybrid' | 'remote';

export interface JobApplication {
  id: string;
  profileId: string;
  streamId: CareerStreamId;
  company: string;
  roleTitle: string;
  location: string;
  workMode: WorkMode;
  compensation: string;
  jobUrl: string;
  stage: ApplicationStage;
  appliedDate: string;
  followUpDate: string;
  notes: string;
  jobDescription: string;
  matchScore: number;
  analysis?: JdAnalysisResult;
  veracityAnswers: VeracityAnswer[];
  resume: ResumeData;
  coverLetter: CoverLetterData;
  outreach: OutreachBrief;
  createdAt: string;
  updatedAt: string;
}

export type LlmProviderId = 'gemini' | 'openai' | 'anthropic';

export interface LlmSettings {
  provider: LlmProviderId;
  apiKey: string;
  model: string;
}

export interface AtsLintIssue {
  id: string;
  severity: 'error' | 'warning' | 'info';
  category: 'format' | 'xyz' | 'skills' | 'veracity' | 'stream';
  message: string;
  suggestion: string;
}

export interface AtsAuditReport {
  score: number;
  wordCount: number;
  estimatedPages: number;
  issues: AtsLintIssue[];
}
