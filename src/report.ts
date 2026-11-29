import type { AuditIssue, AuditReport } from './types.js';

const MARKER = '<!-- setup-edge-preview-audit -->';

export function writeStepSummary(report: AuditReport): string {
  const md = buildMarkdownBody(report);
  return md;
}

export function buildPrCommentBody(report: AuditReport): string {
  return `${MARKER}\n${buildMarkdownBody(report)}`;
}

export const PR_COMMENT_MARKER = MARKER;

function buildMarkdownBody(report: AuditReport): string {
  const { scores, issues, security, seo, ai } = report;

  const bySeverity = (s: AuditIssue['severity']) =>
    issues.filter((i) => i.severity === s);

  const lines: string[] = [
    '## Setup Edge — PR Preview Site Audit',
    '',
    `**URL:** ${report.url}`,
    '',
    '| Score | Value |',
    '| --- | ---: |',
    `| Overall | **${scores.overall}** |`,
    `| SEO | ${scores.seo} |`,
    `| AI visibility | ${scores.ai} |`,
    `| Security | ${scores.security} |`,
    '',
    '### Snapshot',
    `- HTTP **${security.statusCode}** · TTFB **${security.ttfbMs} ms** · HTTPS **${security.https ? 'yes' : 'no'}**`,
    `- Title length **${seo.titleLength}** · H1 count **${seo.h1Count}** · JSON-LD **${seo.hasJsonLd ? 'yes' : 'no'}**`,
    `- robots.txt **${ai.robotsTxtPresent ? 'yes' : 'no'}** · llms.txt **${ai.llmsTxtPresent ? 'yes' : 'no'}** · sitemap **${ai.sitemapPresent ? 'yes' : 'no'}**`,
    '',
  ];

  if (issues.length === 0) {
    lines.push('_No issues detected._');
  } else {
    lines.push(`### Issues (${issues.length})`);
    for (const issue of [...bySeverity('error'), ...bySeverity('warning'), ...bySeverity('info')].slice(
      0,
      25,
    )) {
      const icon = issue.severity === 'error' ? '⛔' : issue.severity === 'warning' ? '⚠️' : 'ℹ️';
      lines.push(`- ${icon} **${issue.category}:** ${issue.message}`);
    }
    if (issues.length > 25) {
      lines.push(`- _…and ${issues.length - 25} more_`);
    }
  }

  lines.push('', '_Powered by [Setup Edge](https://setupedge.com) · support@setupedge.com_');

  return lines.join('\n');
}