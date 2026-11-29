import type { AuditIssue, AuditReport, AuditScores } from './types.js';

function clamp(score: number): number {
  return Math.max(0, Math.min(100, Math.round(score)));
}

export function computeScores(issues: AuditIssue[], report: Omit<AuditReport, 'scores'>): AuditScores {
  let security = 100;
  let seo = 100;
  let ai = 100;

  for (const issue of issues) {
    const penalty =
      issue.severity === 'error' ? 15 : issue.severity === 'warning' ? 8 : 3;
    switch (issue.category) {
      case 'security':
        security -= penalty;
        break;
      case 'seo':
        seo -= penalty;
        break;
      case 'ai':
        ai -= penalty;
        break;
    }
  }

  if (report.security.statusCode >= 400) {
    security = Math.min(security, 40);
  }
  if (!report.security.https) {
    security = Math.min(security, 50);
  }

  if (report.seo.noindex) {
    seo = Math.min(seo, 20);
  }

  if (report.ai.globalDisallowRoot) {
    ai = Math.min(ai, 25);
  }

  security = clamp(security);
  seo = clamp(seo);
  ai = clamp(ai);

  const overall = clamp(security * 0.35 + seo * 0.4 + ai * 0.25);

  return { overall, seo, ai, security };
}