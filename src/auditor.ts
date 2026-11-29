import { buildAiAudit, aiIssues } from './checks/ai-check.js';
import { buildSeoAudit, checkBrokenLinks, seoIssues } from './checks/seo-check.js';
import { buildSecurityAudit, securityIssues } from './checks/security-check.js';
import { fetchWithRedirects } from './http.js';
import { computeScores } from './scoring.js';
import type { AuditReport } from './types.js';

export interface RunAuditOptions {
  url: string;
  timeoutMs: number;
  checkAiCrawlers: boolean;
  checkLinks: boolean;
}

export async function runAudit(options: RunAuditOptions): Promise<AuditReport> {
  const page = await fetchWithRedirects(options.url, options.timeoutMs);
  const security = buildSecurityAudit(page);

  let seo = buildSeoAudit(page.body, page.finalUrl);
  if (options.checkLinks) {
    seo = await checkBrokenLinks(seo, page.finalUrl, page.body, options.timeoutMs);
  } else {
    seo = { ...seo, brokenLinks: [] };
  }

  const ai = options.checkAiCrawlers
    ? await buildAiAudit(page.finalUrl, options.timeoutMs)
    : emptyAiAudit();

  const issues = [
    ...securityIssues(security),
    ...seoIssues(seo),
    ...(options.checkAiCrawlers ? aiIssues(ai) : []),
  ];

  const partial = {
    url: options.url,
    auditedAt: new Date().toISOString(),
    security,
    seo,
    ai,
    issues,
  };

  const scores = computeScores(issues, partial);

  return { ...partial, scores };
}

function emptyAiAudit(): AuditReport['ai'] {
  return {
    robotsTxtPresent: false,
    llmsTxtPresent: false,
    sitemapPresent: false,
    botRules: {},
    globalDisallowRoot: false,
    noaiOrNosnippet: false,
  };
}