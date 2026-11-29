import { describe, expect, it } from 'vitest';
import { computeScores } from '../../src/scoring.js';
import type { AuditIssue, AuditReport } from '../../src/types.js';

const baseReport = (): Omit<AuditReport, 'scores'> => ({
  url: 'https://example.test',
  auditedAt: new Date().toISOString(),
  security: {
    finalUrl: 'https://example.test',
    statusCode: 200,
    redirectChain: [],
    ttfbMs: 50,
    https: true,
    headers: {},
  },
  seo: {
    titleLength: 40,
    metaDescriptionLength: 120,
    noindex: false,
    nofollow: false,
    h1Count: 1,
    headingHierarchyOk: true,
    openGraph: {},
    hasJsonLd: true,
    missingImageAltCount: 0,
    brokenLinks: [],
  },
  ai: {
    robotsTxtPresent: true,
    llmsTxtPresent: true,
    sitemapPresent: true,
    botRules: {},
    globalDisallowRoot: false,
    noaiOrNosnippet: false,
  },
  issues: [],
});

describe('computeScores', () => {
  it('returns high scores with no issues', () => {
    const scores = computeScores([], baseReport());
    expect(scores.overall).toBeGreaterThanOrEqual(90);
    expect(scores.seo).toBe(100);
  });

  it('drops seo when noindex', () => {
    const report = baseReport();
    report.seo.noindex = true;
    const issues: AuditIssue[] = [
      { id: 'noindex', category: 'seo', severity: 'error', message: 'noindex' },
    ];
    const scores = computeScores(issues, report);
    expect(scores.seo).toBeLessThanOrEqual(25);
  });
});