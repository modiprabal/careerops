import type {
  CareerStreamId,
  CoverLetterData,
  JobApplication,
  MasterProfile,
  OutreachBrief,
  ResumeData,
} from './types';

export function createEmptyResume(): ResumeData {
  return {
    name: '',
    headline: '',
    location: '',
    phone: '',
    email: '',
    linkedin: '',
    github: '',
    portfolio: '',
    otherLink: '',
    dateFormat: 'MM/YYYY',
    density: 'standard',
    summary: '',
    skills: [{ id: 'sk-1', category: '', items: '' }],
    experience: [{ id: 'exp-1', title: '', company: '', location: '', dates: '', bullets: [''] }],
    projects: [],
    education: [{ id: 'edu-1', degree: '', institution: '', location: '', dates: '', details: [] }],
    publicationsOrPatents: [],
    certifications: [],
  };
}

export function createEmptyProfile(streamId: CareerStreamId = 'software_ai'): MasterProfile {
  return {
    id: `profile-${Date.now()}`,
    label: 'Master Resume',
    streamId,
    resume: createEmptyResume(),
    rawNotes: '',
    evidenceLedger: [],
    updatedAt: new Date().toISOString(),
  };
}

export function createEmptyCoverLetter(
  candidateName = '',
  companyName = '',
  roleTitle = ''
): CoverLetterData {
  return {
    recipientName: 'Hiring Team',
    recipientTitle: '',
    companyName,
    roleTitle,
    dateLine: new Date().toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }),
    tone: 'technical',
    opening: '',
    bodyParagraphs: [],
    closing: '',
    signOff: candidateName ? `Sincerely,\n${candidateName}` : 'Sincerely,',
  };
}

export function createEmptyOutreach(): OutreachBrief {
  return {
    linkedinNote: '',
    coldEmailSubject: '',
    coldEmailBody: '',
    interviewTalkingPoints: [],
  };
}

export function normalizeResumeData(partial: Partial<ResumeData>): ResumeData {
  const base = createEmptyResume();
  return {
    ...base,
    ...partial,
    github: partial.github ?? '',
    portfolio: partial.portfolio ?? '',
    otherLink: partial.otherLink ?? '',
    dateFormat: partial.dateFormat ?? 'MM/YYYY',
    density: partial.density ?? 'standard',
    skills: Array.isArray(partial.skills) ? partial.skills : base.skills,
    experience: Array.isArray(partial.experience) ? partial.experience : base.experience,
    projects: Array.isArray(partial.projects) ? partial.projects : [],
    education: Array.isArray(partial.education) ? partial.education : base.education,
    publicationsOrPatents: Array.isArray(partial.publicationsOrPatents)
      ? partial.publicationsOrPatents
      : [],
    certifications: Array.isArray(partial.certifications) ? partial.certifications : [],
  };
}

export function createTrackedJobDraft(
  profile: MasterProfile,
  fields: Partial<Pick<JobApplication, 'company' | 'roleTitle' | 'location' | 'workMode' | 'compensation' | 'jobUrl' | 'jobDescription' | 'stage'>>
): JobApplication {
  const now = new Date().toISOString();
  const company = fields.company?.trim() || 'Target Company';
  const roleTitle = fields.roleTitle?.trim() || 'Target Role';
  return {
    id: `app-${Date.now()}`,
    profileId: profile.id,
    streamId: profile.streamId,
    company,
    roleTitle,
    location: fields.location ?? '',
    workMode: fields.workMode ?? 'hybrid',
    compensation: fields.compensation ?? '',
    jobUrl: fields.jobUrl ?? '',
    stage: fields.stage ?? 'saved',
    appliedDate: fields.stage === 'applied' ? now.slice(0, 10) : '',
    followUpDate: '',
    notes: '',
    jobDescription: fields.jobDescription ?? '',
    matchScore: 0,
    veracityAnswers: [],
    resume: JSON.parse(JSON.stringify(profile.resume)),
    coverLetter: createEmptyCoverLetter(profile.resume.name, company, roleTitle),
    outreach: createEmptyOutreach(),
    createdAt: now,
    updatedAt: now,
  };
}
