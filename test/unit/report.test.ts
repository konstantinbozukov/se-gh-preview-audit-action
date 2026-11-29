import { describe, expect, it } from 'vitest';
import { buildPrCommentBody, PR_COMMENT_MARKER } from '../../src/report.js';
import type { AuditReport } from '../../src/types.js';

const minimalReport = (): AuditReport => ({
  url: 'https://preview.example.com',
  auditedAt: new Date().toISOString(),
  security: {
    finalUrl: 'https://preview.example.com',
    statusCode: 200,
    redirectChain: [],
    ttfbMs: 100,
    https: true,
    headers: {},
  },
  seo: {
    titleLength: 10,
    metaDescriptionLength: 0,
    noindex: false,
    nofollow: false,
    h1Count: 1,
    headingHierarchyOk: true,
    openGraph: {},
    hasJsonLd: false,
    missingImageAltCount: 0,
    brokenLinks: [],
  },
  ai: {
    robotsTxtPresent: true,
    llmsTxtPresent: false,
    sitemapPresent: false,
    botRules: {},
    globalDisallowRoot: false,
    noaiOrNosnippet: false,
  },
  issues: [],
  scores: { overall: 80, seo: 80, ai: 80, security: 80 },
});

describe('report', () => {
  it('embeds sticky PR comment marker', () => {
    const body = buildPrCommentBody(minimalReport());
    expect(body.startsWith(PR_COMMENT_MARKER)).toBe(true);
    expect(body).toContain('Setup Edge');
    expect(body).toContain('support@setupedge.com');
  });
});