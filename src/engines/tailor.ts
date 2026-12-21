import type {
  CareerStreamId,
  CoverLetterData,
  CoverLetterTone,
  JdAnalysisResult,
  OutreachBrief,
  ResumeData,
  VeracityAnswer,
} from '../domain/types';
import { CAREER_PLAYBOOKS } from '../domain/playbooks';

export interface GeneratedApplicationPackage {
  resume: ResumeData;
  coverLetter: CoverLetterData;
  outreach: OutreachBrief;
}

export function tailorResumeOffline(
  baseResume: ResumeData,
  roleTitle: string,
  analysis: JdAnalysisResult,
  answers: VeracityAnswer[],
  streamId: CareerStreamId
): ResumeData {
  const playbook = CAREER_PLAYBOOKS[streamId];
  const cloned: ResumeData = JSON.parse(JSON.stringify(baseResume));

  const confirmedAdditions = answers.filter((a) => a.decision === 'confirmed');
  const supportAdditions = answers.filter((a) => a.decision === 'support_only');
  const skippedSet = new Set(answers.filter((a) => a.decision === 'skip').map((a) => a.term.toLowerCase()));

  if (roleTitle.trim() && !cloned.headline.toLowerCase().includes(roleTitle.trim().toLowerCase())) {
    const existingTail = cloned.headline
      .split('|')
      .slice(1)
      .map((s) => s.trim())
      .filter(Boolean);
    cloned.headline = [roleTitle.trim(), ...existingTail.slice(0, 2)].join(' | ');
  }

  const allExistingSkillsLower = cloned.skills.map((s) => s.items.toLowerCase()).join(' ');
  const toAddSkills = [...confirmedAdditions, ...supportAdditions]
    .map((a) => a.term)
    .filter((t) => !skippedSet.has(t.toLowerCase()) && !allExistingSkillsLower.includes(t.toLowerCase()));

  if (toAddSkills.length > 0) {
    if (cloned.skills.length > 0) {
      cloned.skills[0].items = cloned.skills[0].items.trim()
        ? `${cloned.skills[0].items}, ${toAddSkills.join(', ')}`
        : toAddSkills.join(', ');
    } else {
      cloned.skills.push({
        id: `sk-tailored-${Date.now()}`,
        category: playbook.skillCategoryPresets[0] || 'Core Skills',
        items: toAddSkills.join(', '),
      });
    }
  }

  if (cloned.experience.length > 0) {
    const primaryExp = cloned.experience[0];
    for (const ans of confirmedAdditions) {
      if (ans.evidenceNote.trim()) {
        primaryExp.bullets.push(
          `${playbook.authoritativeVerbs[0]} ${ans.term} deliverables: ${ans.evidenceNote.trim().replace(/\.$/, '')}.`
        );
      }
    }
    for (const ans of supportAdditions) {
      if (ans.evidenceNote.trim()) {
        primaryExp.bullets.push(
          `${playbook.supportVerbs[0]} ${ans.term} activities: ${ans.evidenceNote.trim().replace(/\.$/, '')}.`
        );
      }
    }
  }

  const confirmedKeywords = analysis.keywords
    .filter((k) => k.tier === 'confirmed' && !skippedSet.has(k.term.toLowerCase()))
    .map((k) => k.term);
  const missingFromSummary = confirmedKeywords.filter(
    (k) => !cloned.summary.toLowerCase().includes(k.toLowerCase())
  );
  if (missingFromSummary.length > 0 && cloned.summary.trim()) {
    cloned.summary = `${cloned.summary.trim()} Core alignment for this role includes ${missingFromSummary.slice(0, 4).join(', ')}.`;
  }

  return cloned;
}

export function generateCoverLetterOffline(
  resume: ResumeData,
  company: string,
  roleTitle: string,
  analysis: JdAnalysisResult,
  answers: VeracityAnswer[],
  tone: CoverLetterTone = 'technical'
): CoverLetterData {
  const cleanCompany = company.trim() || 'your team';
  const cleanRole = roleTitle.trim() || resume.headline.split('|')[0]?.trim() || 'the open role';
  const topStrengths = [
    ...analysis.keywords.filter((k) => k.tier === 'confirmed').map((k) => k.term),
    ...answers.filter((a) => a.decision === 'confirmed').map((a) => a.term),
  ].slice(0, 4);

  const recentRole = resume.experience[0];
  const topBullets = resume.experience
    .flatMap((e) => e.bullets)
    .filter((b) => b.trim().length > 25)
    .slice(0, 2);

  const openingByTone: Record<CoverLetterTone, string> = {
    technical: `I am writing to apply for the ${cleanRole} position at ${cleanCompany}. My background combines hands-on execution${recentRole?.company ? ` at ${recentRole.company}` : ''} with verified production depth across ${topStrengths.length > 0 ? topStrengths.join(', ') : 'the core systems outlined in your job description'}.`,
    executive: `I am submitting my application for the ${cleanRole} role at ${cleanCompany}. Throughout my career${recentRole?.company ? `, most recently as ${recentRole.title} at ${recentRole.company}` : ''}, I have focused on delivering measurable technical and operational outcomes across ${topStrengths.length > 0 ? topStrengths.join(', ') : 'high-reliability workflows'}.`,
    warm: `I was excited to see the opening for ${cleanRole} at ${cleanCompany}. Building reliable, real-world solutions in ${topStrengths.length > 0 ? topStrengths.slice(0, 3).join(' and ') : 'this domain'} has been the centerpiece of my recent work${recentRole?.company ? ` at ${recentRole.company}` : ''}, and your team's focus strongly resonates with my experience.`,
  };

  const bodyParagraphs: string[] = [];
  if (topBullets.length > 0) {
    bodyParagraphs.push(
      `In my recent work, I have delivered concrete, verifiable results directly relevant to your requirements: ${topBullets
        .map((b) => b.trim().replace(/\.$/, ''))
        .join('; and ')}.`
    );
  } else if (resume.summary.trim()) {
    bodyParagraphs.push(resume.summary.trim());
  }

  const supportItems = answers.filter((a) => a.decision === 'support_only');
  if (supportItems.length > 0) {
    bodyParagraphs.push(
      `Alongside my primary specialization, I also bring collaborative exposure to ${supportItems
        .map((s) => s.term)
        .join(', ')}, allowing me to ramp quickly across adjacent systems and partner effectively with cross-functional stakeholders.`
    );
  }

  const closing = `I would welcome the opportunity to discuss how my verified track record can support ${cleanCompany}'s roadmap for the ${cleanRole} role. Thank you for your time and consideration.`;

  return {
    recipientName: 'Hiring Team',
    recipientTitle: '',
    companyName: company.trim() || 'Target Company',
    roleTitle: cleanRole,
    dateLine: new Date().toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }),
    tone,
    opening: openingByTone[tone],
    bodyParagraphs,
    closing,
    signOff: `Sincerely,\n${resume.name || 'Candidate'}`,
  };
}

export function generateOutreachOffline(
  resume: ResumeData,
  company: string,
  roleTitle: string,
  analysis: JdAnalysisResult,
  answers: VeracityAnswer[]
): OutreachBrief {
  const cleanCompany = company.trim() || 'your team';
  const cleanRole = roleTitle.trim() || 'the open role';
  const topConfirmed = analysis.keywords
    .filter((k) => k.tier === 'confirmed')
    .map((k) => k.term)
    .slice(0, 3);
  const recentCompany = resume.experience[0]?.company;

  const linkedinNote = `Hi! I just applied for the ${cleanRole} role at ${cleanCompany}. I bring hands-on production work${recentCompany ? ` from ${recentCompany}` : ''}${topConfirmed.length > 0 ? ` in ${topConfirmed.join(', ')}` : ''} and would love to connect if my background aligns with what your team needs. - ${resume.name || 'Candidate'}`.slice(0, 295);

  const leadBullet = resume.experience[0]?.bullets[0]?.trim() ?? '';
  const formattedLead = leadBullet
    ? /^[A-Za-z]+ing\b/.test(leadBullet)
      ? `focused on ${leadBullet.charAt(0).toLowerCase()}${leadBullet.slice(1)}`
      : `${leadBullet.charAt(0).toLowerCase()}${leadBullet.slice(1)}`
    : '';

  const coldEmailSubject = `${cleanRole} application - ${resume.name || 'Candidate'}${topConfirmed[0] ? ` (${topConfirmed.slice(0, 2).join(' / ')})` : ''}`;
  const coldEmailBody = `Hi Hiring Team,\n\nI recently applied for the ${cleanRole} position at ${cleanCompany}. ${
    formattedLead
      ? `Most recently${recentCompany ? ` at ${recentCompany}` : ''}, I ${formattedLead}`
      : resume.summary
  }\n\nI attached my ATS-formatted resume for quick review and would be glad to share additional technical context if helpful.\n\nBest regards,\n${resume.name || 'Candidate'}${resume.linkedin ? `\n${resume.linkedin}` : ''}`;

  const talkingPoints: string[] = [];
  if (topConfirmed.length > 0) {
    talkingPoints.push(
      `Lead with verified proof in ${topConfirmed.join(', ')}: walk through architecture, constraints, and measurable outcomes from ${recentCompany || 'your recent role'}.`
    );
  }
  for (const sup of answers.filter((a) => a.decision === 'support_only')) {
    talkingPoints.push(
      `Honest framing for "${sup.term}" (Exposure-only): clearly state your collaborative scope (${sup.evidenceNote || 'supporting cross-functional execution'}) rather than over-claiming ownership.`
    );
  }
  const skipped = answers.filter((a) => a.decision === 'skip').map((a) => a.term);
  if (skipped.length > 0) {
    talkingPoints.push(
      `Gap preparedness (${skipped.slice(0, 4).join(', ')}): kept off the resume for 100% honesty. In interviews, bridge from your closest verified systems (${topConfirmed.slice(0, 2).join(', ') || 'core stack'}) and explain how you ramp.`
    );
  }

  return {
    linkedinNote,
    coldEmailSubject,
    coldEmailBody,
    interviewTalkingPoints: talkingPoints,
  };
}

export function generateOfflinePackage(
  baseResume: ResumeData,
  company: string,
  roleTitle: string,
  analysis: JdAnalysisResult,
  answers: VeracityAnswer[],
  streamId: CareerStreamId,
  tone: CoverLetterTone = 'technical'
): GeneratedApplicationPackage {
  const resume = tailorResumeOffline(baseResume, roleTitle, analysis, answers, streamId);
  const coverLetter = generateCoverLetterOffline(resume, company, roleTitle, analysis, answers, tone);
  const outreach = generateOutreachOffline(resume, company, roleTitle, analysis, answers);
  return { resume, coverLetter, outreach };
}
