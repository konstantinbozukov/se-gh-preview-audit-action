export type Severity = 'error' | 'warning' | 'info';

export interface AuditIssue {
  id: string;
  category: 'security' | 'seo' | 'ai';
  severity: Severity;
  message: string;
  detail?: string;
}

export interface RedirectHop {
  url: string;
  status: number;
}

export interface SecurityAudit {
  finalUrl: string;
  statusCode: number;
  redirectChain: RedirectHop[];
  ttfbMs: number;
  https: boolean;
  headers: {
    strictTransportSecurity?: string;
    contentSecurityPolicy?: string;
    xContentTypeOptions?: string;
    xFrameOptions?: string;
    referrerPolicy?: string;
  };
}

export interface SeoAudit {
  title?: string;
  titleLength: number;
  metaDescription?: string;
  metaDescriptionLength: number;
  canonical?: string;
  metaRobots?: string;
  noindex: boolean;
  nofollow: boolean;
  h1Count: number;
  headingHierarchyOk: boolean;
  openGraph: Record<string, string>;
  hasJsonLd: boolean;
  missingImageAltCount: number;
  brokenLinks: Array<{ href: string; status: number }>;
}

export interface AiAudit {
  robotsTxtPresent: boolean;
  robotsTxt?: string;
  llmsTxtPresent: boolean;
  llmsTxt?: string;
  sitemapPresent: boolean;
  botRules: Record<string, 'allow' | 'disallow' | 'unknown'>;
  globalDisallowRoot: boolean;
  noaiOrNosnippet: boolean;
}

export interface AuditScores {
  overall: number;
  seo: number;
  ai: number;
  security: number;
}

export interface AuditReport {
  url: string;
  auditedAt: string;
  security: SecurityAudit;
  seo: SeoAudit;
  ai: AiAudit;
  issues: AuditIssue[];
  scores: AuditScores;
}