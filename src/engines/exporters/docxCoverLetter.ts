import type { CoverLetterData, ResumeData } from '../../domain/types';
import { buildResolvedContacts } from '../links';
import { buildContactRunsXml, packageOpenXmlZip, type OpenXmlHyperlinkRel } from './docxResume';

function escapeXml(value: string): string {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export async function buildCoverLetterDocxBlob(
  letter: CoverLetterData,
  resume: ResumeData
): Promise<Blob> {
  const paragraphs: string[] = [];
  const hyperlinks: OpenXmlHyperlinkRel[] = [];

  const registerLink = (target: string): string => {
    const existing = hyperlinks.find((h) => h.target === target);
    if (existing) return existing.id;
    const id = `rIdLink${hyperlinks.length + 1}`;
    hyperlinks.push({ id, target });
    return id;
  };

  const addPara = (text: string, spaceAfter = 160, bold = false, color = '27272A', size = '22') => {
    paragraphs.push(`<w:p>
      <w:pPr><w:spacing w:before="0" w:after="${spaceAfter}"/></w:pPr>
      <w:r>
        <w:rPr>${bold ? '<w:b/>' : ''}<w:sz w:val="${size}"/><w:szCs w:val="${size}"/><w:color w:val="${color}"/></w:rPr>
        <w:t>${escapeXml(text)}</w:t>
      </w:r>
    </w:p>`);
  };

  // Matching ATS header
  paragraphs.push(`<w:p>
    <w:pPr><w:spacing w:before="0" w:after="40"/></w:pPr>
    <w:r>
      <w:rPr><w:b/><w:sz w:val="34"/><w:szCs w:val="34"/><w:color w:val="152A45"/></w:rPr>
      <w:t>${escapeXml(resume.name || 'Candidate')}</w:t>
    </w:r>
  </w:p>`);

  const contacts = buildResolvedContacts(resume);
  if (contacts.length > 0) {
    paragraphs.push(`<w:p>
      <w:pPr>
        <w:spacing w:before="0" w:after="220"/>
        <w:pBdr><w:bottom w:val="single" w:sz="6" w:space="6" w:color="184A59"/></w:pBdr>
      </w:pPr>
      ${buildContactRunsXml(contacts, registerLink, '19')}
    </w:p>`);
  }

  if (letter.dateLine.trim()) {
    addPara(letter.dateLine, 160, false, '52525B', '20');
  }

  const recipientLines = [
    letter.recipientName,
    letter.recipientTitle,
    letter.companyName,
    letter.roleTitle ? `Re: ${letter.roleTitle}` : '',
  ].filter((x) => x && x.trim());

  for (let i = 0; i < recipientLines.length; i++) {
    const isSubject = recipientLines[i].startsWith('Re:');
    addPara(recipientLines[i], i === recipientLines.length - 1 ? 180 : 30, isSubject, '171614', '21');
  }

  addPara(`Dear ${letter.recipientName || 'Hiring Team'},`, 140, false, '171614', '22');

  if (letter.opening.trim()) addPara(letter.opening.trim(), 150);
  for (const body of letter.bodyParagraphs.filter((b) => b.trim())) {
    addPara(body.trim(), 150);
  }
  if (letter.closing.trim()) addPara(letter.closing.trim(), 180);

  const signLines = (letter.signOff || `Sincerely,\n${resume.name}`).split('\n');
  for (let i = 0; i < signLines.length; i++) {
    addPara(signLines[i], i === 0 ? 40 : 0, i > 0, '171614', '22');
  }

  return packageOpenXmlZip(paragraphs, '22', hyperlinks);
}
