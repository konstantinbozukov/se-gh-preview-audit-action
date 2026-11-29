import * as cheerio from 'cheerio';
import { headOrGetStatus } from '../http.js';
import type { AuditIssue, SeoAudit } from '../types.js';

const MAX_LINKS = 30;

export function buildSeoAudit(html: string, pageUrl: string): SeoAudit {
  const $ = cheerio.load(html);

  const title = $('title').first().text().trim() || undefined;
  const metaDescription =
    $('meta[name="description"]').attr('content')?.trim() ||
    $('meta[property="og:description"]').attr('content')?.trim() ||
    undefined;
  const canonical = $('link[rel="canonical"]').attr('href')?.trim();
  const metaRobots = $('meta[name="robots"]').attr('content')?.trim();
  const robotsLower = (metaRobots ?? '').toLowerCase();
  const noindex = robotsLower.includes('noindex');
  const nofollow = robotsLower.includes('nofollow');

  const h1Count = $('h1').length;
  const headingHierarchyOk = checkHeadingHierarchy($);

  const openGraph: Record<string, string> = {};
  $('meta[property^="og:"]').each((_, el) => {
    const prop = $(el).attr('property');
    const content = $(el).attr('content');
    if (prop && content) {
      openGraph[prop] = content;
    }
  });

  const hasJsonLd = $('script[type="application/ld+json"]').length > 0;

  let missingImageAltCount = 0;
  $('img').each((_, el) => {
    const alt = $(el).attr('alt');
    if (alt === undefined || alt.trim() === '') {
      missingImageAltCount += 1;
    }
  });

  return {
    title,
    titleLength: title?.length ?? 0,
    metaDescription,
    metaDescriptionLength: metaDescription?.length ?? 0,
    canonical,
    metaRobots,
    noindex,
    nofollow,
    h1Count,
    headingHierarchyOk,
    openGraph,
    hasJsonLd,
    missingImageAltCount,
    brokenLinks: [],
  };
}

export function linkCandidatesFromHtml(html: string, pageUrl: string): string[] {
  const $ = cheerio.load(html);
  return collectLinkCandidates($, pageUrl);
}

function checkHeadingHierarchy($: cheerio.CheerioAPI): boolean {
  const levels: number[] = [];
  $('h1, h2, h3, h4, h5, h6').each((_, el) => {
    const tag = el.tagName.toLowerCase();
    levels.push(Number(tag[1]));
  });
  if (levels.length === 0) {
    return true;
  }
  let prev = levels[0];
  for (let i = 1; i < levels.length; i++) {
    if (levels[i] - prev > 1) {
      return false;
    }
    prev = levels[i];
  }
  return true;
}

function collectLinkCandidates($: cheerio.CheerioAPI, pageUrl: string): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  $('a[href]').each((_, el) => {
    const href = ($(el).attr('href') ?? '').trim();
    if (!href || href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:')) {
      return;
    }
    try {
      const absolute = new URL(href, pageUrl).href;
      if (!seen.has(absolute)) {
        seen.add(absolute);
        out.push(absolute);
      }
    } catch {
      /* skip invalid */
    }
  });
  return out.slice(0, MAX_LINKS);
}

export async function checkBrokenLinks(
  audit: SeoAudit,
  pageUrl: string,
  html: string,
  timeoutMs: number,
): Promise<SeoAudit> {
  const candidates = collectLinkCandidates(cheerio.load(html), pageUrl);
  const brokenLinks: Array<{ href: string; status: number }> = [];
  const base = pageUrl;

  for (const href of candidates) {
    const status = await headOrGetStatus(href, base, timeoutMs);
    if (status >= 400 || status === 0) {
      brokenLinks.push({ href, status: status || 0 });
    }
  }

  return { ...audit, brokenLinks };
}

export function seoIssues(audit: SeoAudit): AuditIssue[] {
  const issues: AuditIssue[] = [];

  if (!audit.title) {
    issues.push({
      id: 'title-missing',
      category: 'seo',
      severity: 'error',
      message: 'Missing <title> element',
    });
  } else if (audit.titleLength < 15) {
    issues.push({
      id: 'title-short',
      category: 'seo',
      severity: 'warning',
      message: `Title is short (${audit.titleLength} characters)`,
    });
  } else if (audit.titleLength > 65) {
    issues.push({
      id: 'title-long',
      category: 'seo',
      severity: 'warning',
      message: `Title is long (${audit.titleLength} characters)`,
    });
  }

  if (!audit.metaDescription) {
    issues.push({
      id: 'meta-desc-missing',
      category: 'seo',
      severity: 'warning',
      message: 'Missing meta description',
    });
  } else if (audit.metaDescriptionLength < 50) {
    issues.push({
      id: 'meta-desc-short',
      category: 'seo',
      severity: 'info',
      message: `Meta description is short (${audit.metaDescriptionLength} characters)`,
    });
  }

  if (!audit.canonical) {
    issues.push({
      id: 'canonical-missing',
      category: 'seo',
      severity: 'info',
      message: 'Canonical link is missing',
    });
  }

  if (audit.noindex) {
    issues.push({
      id: 'noindex',
      category: 'seo',
      severity: 'error',
      message: 'Meta robots includes noindex',
    });
  }

  if (audit.h1Count === 0) {
    issues.push({
      id: 'h1-missing',
      category: 'seo',
      severity: 'warning',
      message: 'No H1 heading found',
    });
  } else if (audit.h1Count > 1) {
    issues.push({
      id: 'h1-multiple',
      category: 'seo',
      severity: 'warning',
      message: `Multiple H1 headings (${audit.h1Count})`,
    });
  }

  if (!audit.headingHierarchyOk) {
    issues.push({
      id: 'heading-skips',
      category: 'seo',
      severity: 'warning',
      message: 'Heading levels skip (e.g. H1 to H3)',
    });
  }

  const requiredOg = ['og:title', 'og:description', 'og:image'];
  for (const key of requiredOg) {
    if (!audit.openGraph[key]) {
      issues.push({
        id: `og-${key}`,
        category: 'seo',
        severity: 'info',
        message: `Open Graph tag ${key} is missing`,
      });
    }
  }

  if (!audit.hasJsonLd) {
    issues.push({
      id: 'jsonld-missing',
      category: 'seo',
      severity: 'info',
      message: 'No JSON-LD structured data found',
    });
  }

  if (audit.missingImageAltCount > 0) {
    issues.push({
      id: 'img-alt-missing',
      category: 'seo',
      severity: 'warning',
      message: `${audit.missingImageAltCount} image(s) missing alt text`,
    });
  }

  for (const link of audit.brokenLinks) {
    issues.push({
      id: 'broken-link',
      category: 'seo',
      severity: 'warning',
      message: `Broken link (${link.status || 'timeout'}): ${link.href}`,
    });
  }

  return issues;
}