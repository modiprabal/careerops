import type { ResumeData } from '../domain/types';

export type LinkFieldKind =
  | 'email'
  | 'linkedin'
  | 'github'
  | 'portfolio'
  | 'other'
  | 'project';

export interface ResolvedLinkItem {
  label: string;
  href?: string;
}

const MARKDOWN_LINK_RE = /^\[([^\]]+)\]\(([^)]+)\)$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function normalizeUrlHref(rawTarget: string, kind: LinkFieldKind): string | undefined {
  const target = rawTarget.trim();
  if (!target) return undefined;

  if (/^mailto:/i.test(target)) {
    return target;
  }
  if (kind === 'email' || (EMAIL_RE.test(target) && !target.includes('/'))) {
    return `mailto:${target}`;
  }
  if (/^https?:\/\//i.test(target)) {
    return target;
  }
  if (/^[a-z0-9.-]+\.[a-z]{2,}(\/.*)?$/i.test(target)) {
    return `https://${target}`;
  }
  return undefined;
}

function cleanDisplayUrl(rawUrl: string): string {
  return rawUrl
    .trim()
    .replace(/^mailto:/i, '')
    .replace(/^https?:\/\/(www\.)?/i, '')
    .replace(/\/+$/, '');
}

function deriveConciseDefaultLabel(target: string, kind: LinkFieldKind): string {
  const cleaned = cleanDisplayUrl(target);
  if (kind === 'email' || EMAIL_RE.test(cleaned)) {
    return cleaned;
  }
  if (kind === 'linkedin' && /linkedin\.com/i.test(cleaned)) {
    return 'LinkedIn';
  }
  if (kind === 'github' && /github\.com/i.test(cleaned)) {
    return 'GitHub';
  }
  if (kind === 'portfolio') {
    return 'Portfolio';
  }
  if (kind === 'project') {
    if (/github\.com\//i.test(cleaned)) {
      return 'GitHub';
    }
    return cleaned;
  }
  return cleaned;
}

/**
 * Parses a contact or project link field.
 * Supports:
 * - Markdown links: `[Live SaaS](https://www.shaadiaangan.com)`
 * - Pipe links: `GitHub | https://github.com/user/repo`
 * - Bare URLs or domains: `linkedin.com/in/user`, `https://example.com`, `user@domain.com`
 */
export function resolveLinkField(
  rawValue: string | undefined,
  kind: LinkFieldKind = 'other'
): ResolvedLinkItem | null {
  const raw = (rawValue ?? '').trim();
  if (!raw) return null;

  const mdMatch = raw.match(MARKDOWN_LINK_RE);
  if (mdMatch) {
    const label = mdMatch[1].trim();
    const href = normalizeUrlHref(mdMatch[2], kind);
    return { label: label || deriveConciseDefaultLabel(mdMatch[2], kind), href };
  }

  if (raw.includes('|')) {
    const pipeIdx = raw.indexOf('|');
    const left = raw.slice(0, pipeIdx).trim();
    const right = raw.slice(pipeIdx + 1).trim();
    const rightHref = normalizeUrlHref(right, kind);
    if (left && rightHref) {
      return { label: left, href: rightHref };
    }
  }

  const href = normalizeUrlHref(raw, kind);
  if (!href) {
    return { label: raw };
  }

  return {
    label: deriveConciseDefaultLabel(raw, kind),
    href,
  };
}

export function buildResolvedContacts(resume: ResumeData): ResolvedLinkItem[] {
  const items: ResolvedLinkItem[] = [];

  if (resume.location?.trim()) {
    items.push({ label: resume.location.trim() });
  }
  if (resume.phone?.trim()) {
    items.push({ label: resume.phone.trim() });
  }

  const linkFields: Array<[string | undefined, LinkFieldKind]> = [
    [resume.email, 'email'],
    [resume.linkedin, 'linkedin'],
    [resume.github, 'github'],
    [resume.portfolio, 'portfolio'],
    [resume.otherLink, 'other'],
  ];

  for (const [val, kind] of linkFields) {
    const resolved = resolveLinkField(val, kind);
    if (resolved) items.push(resolved);
  }

  return items;
}
