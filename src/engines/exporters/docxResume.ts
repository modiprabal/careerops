import type { CareerStreamId, ResumeData } from '../../domain/types';
import { CAREER_PLAYBOOKS } from '../../domain/playbooks';
import { formatDateRange } from '../date';

function escapeXml(value: string): string {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function buildContactItems(resume: ResumeData): string[] {
  return [
    resume.location,
    resume.phone,
    resume.email,
    resume.linkedin,
    resume.github,
    resume.portfolio,
    resume.otherLink,
  ]
    .map((item) => (item ?? '').trim())
    .filter(Boolean);
}

export async function buildAtsDocxBlob(resume: ResumeData, streamId: CareerStreamId): Promise<Blob> {
  const playbook = CAREER_PLAYBOOKS[streamId];
  const paragraphs: string[] = [];
  const bodySize = resume.density === 'compact' ? '19' : resume.density === 'spacious' ? '22' : '21';

  const addSectionTitle = (title: string) => {
    paragraphs.push(`<w:p>
      <w:pPr>
        <w:spacing w:before="150" w:after="55"/>
        <w:pBdr>
          <w:bottom w:val="single" w:sz="8" w:space="4" w:color="184A59"/>
        </w:pBdr>
      </w:pPr>
      <w:r>
        <w:rPr>
          <w:b/>
          <w:sz w:val="22"/>
          <w:szCs w:val="22"/>
          <w:color w:val="152A45"/>
        </w:rPr>
        <w:t>${escapeXml(title.toUpperCase())}</w:t>
      </w:r>
    </w:p>`);
  };

  const addParagraph = (text: string, boldPrefix?: string, spaceAfter = 70) => {
    const runs: string[] = [];
    if (boldPrefix) {
      runs.push(`<w:r>
        <w:rPr><w:b/><w:sz w:val="${bodySize}"/><w:szCs w:val="${bodySize}"/><w:color w:val="171614"/></w:rPr>
        <w:t xml:space="preserve">${escapeXml(boldPrefix)} </w:t>
      </w:r>`);
    }
    runs.push(`<w:r>
      <w:rPr><w:sz w:val="${bodySize}"/><w:szCs w:val="${bodySize}"/><w:color w:val="27272A"/></w:rPr>
      <w:t>${escapeXml(text)}</w:t>
    </w:r>`);

    paragraphs.push(`<w:p>
      <w:pPr><w:spacing w:before="0" w:after="${spaceAfter}"/></w:pPr>
      ${runs.join('')}
    </w:p>`);
  };

  const addBullet = (text: string) => {
    paragraphs.push(`<w:p>
      <w:pPr>
        <w:ind w:left="340" w:hanging="200"/>
        <w:spacing w:before="15" w:after="45"/>
      </w:pPr>
      <w:r>
        <w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial"/><w:sz w:val="19"/><w:szCs w:val="19"/><w:color w:val="184A59"/></w:rPr>
        <w:t xml:space="preserve">&#8226;  </w:t>
      </w:r>
      <w:r>
        <w:rPr><w:sz w:val="${bodySize}"/><w:szCs w:val="${bodySize}"/><w:color w:val="27272A"/></w:rPr>
        <w:t>${escapeXml(text)}</w:t>
      </w:r>
    </w:p>`);
  };

  // Header
  paragraphs.push(`<w:p>
    <w:pPr><w:jc w:val="center"/><w:spacing w:before="0" w:after="36"/></w:pPr>
    <w:r>
      <w:rPr><w:b/><w:sz w:val="38"/><w:szCs w:val="38"/><w:color w:val="152A45"/></w:rPr>
      <w:t>${escapeXml(resume.name)}</w:t>
    </w:r>
  </w:p>`);

  if (resume.headline.trim()) {
    paragraphs.push(`<w:p>
      <w:pPr><w:jc w:val="center"/><w:spacing w:before="0" w:after="50"/></w:pPr>
      <w:r>
        <w:rPr><w:b/><w:sz w:val="21"/><w:szCs w:val="21"/><w:color w:val="184A59"/></w:rPr>
        <w:t>${escapeXml(resume.headline)}</w:t>
      </w:r>
    </w:p>`);
  }

  const contactItems = buildContactItems(resume);
  if (contactItems.length > 0) {
    paragraphs.push(`<w:p>
      <w:pPr><w:jc w:val="center"/><w:spacing w:before="0" w:after="140"/></w:pPr>
      <w:r>
        <w:rPr><w:sz w:val="18"/><w:szCs w:val="18"/><w:color w:val="4B5563"/></w:rPr>
        <w:t>${escapeXml(contactItems.join('  |  '))}</w:t>
      </w:r>
    </w:p>`);
  }

  if (resume.summary.trim()) {
    addSectionTitle('PROFESSIONAL SUMMARY');
    addParagraph(resume.summary, undefined, 90);
  }

  const nonEmptySkills = resume.skills.filter((s) => s.category.trim() || s.items.trim());
  if (nonEmptySkills.length > 0) {
    addSectionTitle('TECHNICAL SKILLS');
    for (const sk of nonEmptySkills) {
      addParagraph(sk.items, sk.category ? `${sk.category}:` : undefined, 36);
    }
  }

  const nonEmptyExp = resume.experience.filter(
    (e) => e.title.trim() || e.company.trim() || e.bullets.some((b) => b.trim())
  );
  if (nonEmptyExp.length > 0) {
    addSectionTitle('PROFESSIONAL EXPERIENCE');
    for (const exp of nonEmptyExp) {
      paragraphs.push(`<w:p>
        <w:pPr><w:spacing w:before="75" w:after="16"/></w:pPr>
        <w:r>
          <w:rPr><w:b/><w:sz w:val="21"/><w:szCs w:val="21"/><w:color w:val="152A45"/></w:rPr>
          <w:t>${escapeXml(exp.title)}</w:t>
        </w:r>
      </w:p>`);
      const meta = [exp.company, exp.location, formatDateRange(exp.dates, resume.dateFormat)]
        .filter(Boolean)
        .join(' | ');
      if (meta) {
        paragraphs.push(`<w:p>
          <w:pPr><w:spacing w:before="0" w:after="50"/></w:pPr>
          <w:r>
            <w:rPr><w:i/><w:sz w:val="19"/><w:szCs w:val="19"/><w:color w:val="52525B"/></w:rPr>
            <w:t>${escapeXml(meta)}</w:t>
          </w:r>
        </w:p>`);
      }
      for (const b of exp.bullets.filter((x) => x.trim())) addBullet(b);
    }
  }

  const nonEmptyProjects = resume.projects.filter(
    (p) => p.name.trim() || p.bullets.some((b) => b.trim())
  );
  if (nonEmptyProjects.length > 0) {
    addSectionTitle('KEY PROJECTS');
    for (const proj of nonEmptyProjects) {
      const header = [proj.name, proj.subtitle, proj.link].filter(Boolean).join(' | ');
      paragraphs.push(`<w:p>
        <w:pPr><w:spacing w:before="65" w:after="35"/></w:pPr>
        <w:r>
          <w:rPr><w:b/><w:sz w:val="21"/><w:szCs w:val="21"/><w:color w:val="152A45"/></w:rPr>
          <w:t>${escapeXml(header)}</w:t>
        </w:r>
      </w:p>`);
      for (const b of proj.bullets.filter((x) => x.trim())) addBullet(b);
    }
  }

  const nonEmptyEdu = resume.education.filter((e) => e.degree.trim() || e.institution.trim());
  if (nonEmptyEdu.length > 0) {
    addSectionTitle('EDUCATION');
    for (const edu of nonEmptyEdu) {
      paragraphs.push(`<w:p>
        <w:pPr><w:spacing w:before="55" w:after="16"/></w:pPr>
        <w:r>
          <w:rPr><w:b/><w:sz w:val="21"/><w:szCs w:val="21"/><w:color w:val="152A45"/></w:rPr>
          <w:t>${escapeXml(edu.degree)}</w:t>
        </w:r>
      </w:p>`);
      const meta = [edu.institution, edu.location, formatDateRange(edu.dates, resume.dateFormat)]
        .filter(Boolean)
        .join(' | ');
      if (meta) {
        paragraphs.push(`<w:p>
          <w:pPr><w:spacing w:before="0" w:after="36"/></w:pPr>
          <w:r>
            <w:rPr><w:i/><w:sz w:val="19"/><w:szCs w:val="19"/><w:color w:val="52525B"/></w:rPr>
            <w:t>${escapeXml(meta)}</w:t>
          </w:r>
        </w:p>`);
      }
      for (const d of edu.details.filter((x) => x.trim())) addBullet(d);
    }
  }

  const pubs = resume.publicationsOrPatents.filter((p) => p.trim());
  if (pubs.length > 0) {
    addSectionTitle(playbook.publicationsSectionTitle);
    for (const pub of pubs) addBullet(pub);
  }

  const certs = resume.certifications.filter((c) => c.trim());
  if (certs.length > 0) {
    addSectionTitle('CERTIFICATIONS');
    for (const cert of certs) addBullet(cert);
  }

  return packageOpenXmlZip(paragraphs, bodySize);
}

export async function packageOpenXmlZip(paragraphs: string[], defaultFontSizeHalfPt = '21'): Promise<Blob> {
  const contentTypes = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
  <Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>
</Types>`;

  const rels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`;

  const docRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`;

  const styles = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:docDefaults>
    <w:rPrDefault>
      <w:rPr>
        <w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Calibri"/>
        <w:sz w:val="${defaultFontSizeHalfPt}"/>
        <w:szCs w:val="${defaultFontSizeHalfPt}"/>
        <w:color w:val="27272A"/>
      </w:rPr>
    </w:rPrDefault>
    <w:pPrDefault>
      <w:pPr>
        <w:spacing w:line="240" w:lineRule="auto" w:after="60"/>
      </w:pPr>
    </w:pPrDefault>
  </w:docDefaults>
</w:styles>`;

  const documentXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:body>
    ${paragraphs.join('\n')}
    <w:sectPr>
      <w:pgSz w:w="12240" w:h="15840"/>
      <w:pgMar w:top="720" w:right="720" w:bottom="720" w:left="720" w:header="0" w:footer="0"/>
    </w:sectPr>
  </w:body>
</w:document>`;

  const { default: JSZip } = await import('jszip');
  const zip = new JSZip();
  zip.file('[Content_Types].xml', contentTypes);
  zip.file('_rels/.rels', rels);
  zip.file('word/_rels/document.xml.rels', docRels);
  zip.file('word/styles.xml', styles);
  zip.file('word/document.xml', documentXml);

  return zip.generateAsync({
    type: 'blob',
    mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  });
}

export function triggerFileDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
