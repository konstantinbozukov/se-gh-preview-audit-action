import type { FetchPageResult } from '../http.js';
import type { AuditIssue, SecurityAudit } from '../types.js';

export function buildSecurityAudit(page: FetchPageResult): SecurityAudit {
  const parsed = new URL(page.finalUrl);
  return {
    finalUrl: page.finalUrl,
    statusCode: page.status,
    redirectChain: page.redirectChain,
    ttfbMs: page.ttfbMs,
    https: parsed.protocol === 'https:',
    headers: {
      strictTransportSecurity: page.headers.get('strict-transport-security') ?? undefined,
      contentSecurityPolicy: page.headers.get('content-security-policy') ?? undefined,
      xContentTypeOptions: page.headers.get('x-content-type-options') ?? undefined,
      xFrameOptions: page.headers.get('x-frame-options') ?? undefined,
      referrerPolicy: page.headers.get('referrer-policy') ?? undefined,
    },
  };
}

export function securityIssues(audit: SecurityAudit): AuditIssue[] {
  const issues: AuditIssue[] = [];

  if (audit.statusCode >= 400) {
    issues.push({
      id: 'http-status',
      category: 'security',
      severity: 'error',
      message: `Page returned HTTP ${audit.statusCode}`,
    });
  } else if (audit.statusCode >= 300) {
    issues.push({
      id: 'http-redirect',
      category: 'security',
      severity: 'warning',
      message: `Final response is a redirect (${audit.statusCode})`,
    });
  }

  if (!audit.https) {
    issues.push({
      id: 'https-missing',
      category: 'security',
      severity: 'error',
      message: 'Final URL is not HTTPS',
    });
  }

  if (!audit.headers.strictTransportSecurity) {
    issues.push({
      id: 'hsts-missing',
      category: 'security',
      severity: 'warning',
      message: 'Strict-Transport-Security header is missing',
    });
  }

  if (!audit.headers.contentSecurityPolicy) {
    issues.push({
      id: 'csp-missing',
      category: 'security',
      severity: 'info',
      message: 'Content-Security-Policy header is missing',
    });
  }

  if (!audit.headers.xContentTypeOptions) {
    issues.push({
      id: 'xcto-missing',
      category: 'security',
      severity: 'warning',
      message: 'X-Content-Type-Options header is missing',
    });
  }

  if (!audit.headers.xFrameOptions) {
    issues.push({
      id: 'xfo-missing',
      category: 'security',
      severity: 'warning',
      message: 'X-Frame-Options header is missing',
    });
  }

  if (!audit.headers.referrerPolicy) {
    issues.push({
      id: 'referrer-policy-missing',
      category: 'security',
      severity: 'info',
      message: 'Referrer-Policy header is missing',
    });
  }

  if (audit.ttfbMs > 2000) {
    issues.push({
      id: 'ttfb-slow',
      category: 'security',
      severity: 'warning',
      message: `Time to first byte is high (${audit.ttfbMs} ms)`,
    });
  }

  return issues;
}