import { fetchWithRedirects } from '../http.js';
import type { AuditIssue, AiAudit } from '../types.js';

const AI_BOTS = [
  'GPTBot',
  'OAI-SearchBot',
  'ClaudeBot',
  'PerplexityBot',
  'Google-Extended',
] as const;

export async function buildAiAudit(
  pageUrl: string,
  timeoutMs: number,
): Promise<AiAudit> {
  const origin = new URL(pageUrl).origin;

  const [robots, llms, sitemap] = await Promise.all([
    tryFetchText(`${origin}/robots.txt`, timeoutMs),
    tryFetchText(`${origin}/llms.txt`, timeoutMs),
    tryFetchText(`${origin}/sitemap.xml`, timeoutMs),
  ]);

  const robotsTxt = robots.body;
  const parsed = robotsTxt ? parseRobots(robotsTxt) : null;

  const botRules: AiAudit['botRules'] = {};
  for (const bot of AI_BOTS) {
    botRules[bot] = parsed ? ruleForAgent(parsed, bot) : 'unknown';
  }

  const globalDisallowRoot =
    parsed?.wildcardDisallowRoot === true ||
    (parsed !== null && allAgentsDisallowRoot(parsed));

  const noaiOrNosnippet =
    (robotsTxt?.toLowerCase().includes('noai') ?? false) ||
    (robotsTxt?.toLowerCase().includes('nosnippet') ?? false) ||
    (llms.body?.toLowerCase().includes('noai') ?? false);

  return {
    robotsTxtPresent: robots.status === 200 && Boolean(robotsTxt),
    robotsTxt,
    llmsTxtPresent: llms.status === 200 && Boolean(llms.body?.trim()),
    llmsTxt: llms.body,
    sitemapPresent: sitemap.status === 200 && Boolean(sitemap.body?.trim()),
    botRules,
    globalDisallowRoot,
    noaiOrNosnippet,
  };
}

async function tryFetchText(
  url: string,
  timeoutMs: number,
): Promise<{ status: number; body?: string }> {
  try {
    const res = await fetchWithRedirects(url, timeoutMs);
    return { status: res.status, body: res.body };
  } catch {
    return { status: 0 };
  }
}

interface RobotsParsed {
  wildcardDisallowRoot: boolean;
  records: Array<{ agents: string[]; disallow: string[]; allow: string[] }>;
}

function parseRobots(text: string): RobotsParsed {
  const records: RobotsParsed['records'] = [];
  let current: { agents: string[]; disallow: string[]; allow: string[] } | null = null;

  const lines = text.split(/\r?\n/);
  for (const raw of lines) {
    const line = raw.split('#')[0].trim();
    if (!line) continue;
    const match = /^([^:]+):\s*(.*)$/.exec(line);
    if (!match) continue;
    const key = match[1].toLowerCase();
    const value = match[2].trim();

    if (key === 'user-agent') {
      if (current) {
        records.push(current);
      }
      current = { agents: [value], disallow: [], allow: [] };
    } else if (current) {
      if (key === 'user-agent') {
        current.agents.push(value);
      } else if (key === 'disallow') {
        current.disallow.push(value);
      } else if (key === 'allow') {
        current.allow.push(value);
      }
    }
  }
  if (current) {
    records.push(current);
  }

  const wildcard = records.find((r) => r.agents.some((a) => a === '*'));
  const wildcardDisallowRoot = wildcard
    ? wildcard.disallow.some((d) => d === '/' || d === '/*')
    : false;

  return { wildcardDisallowRoot, records };
}

function ruleForAgent(
  parsed: RobotsParsed,
  agent: string,
): 'allow' | 'disallow' | 'unknown' {
  const specific = parsed.records.find((r) =>
    r.agents.some((a) => a.toLowerCase() === agent.toLowerCase()),
  );
  const wildcard = parsed.records.find((r) => r.agents.some((a) => a === '*'));
  const record = specific ?? wildcard;
  if (!record) {
    return 'unknown';
  }
  if (record.disallow.some((d) => d === '/' || d === '/*')) {
    return 'disallow';
  }
  if (record.allow.length > 0) {
    return 'allow';
  }
  if (record.disallow.length === 0) {
    return 'allow';
  }
  return 'unknown';
}

function allAgentsDisallowRoot(parsed: RobotsParsed): boolean {
  const star = parsed.records.find((r) => r.agents.some((a) => a === '*'));
  return star?.disallow.some((d) => d === '/' || d === '/*') ?? false;
}

export function aiIssues(audit: AiAudit): AuditIssue[] {
  const issues: AuditIssue[] = [];

  if (!audit.robotsTxtPresent) {
    issues.push({
      id: 'robots-missing',
      category: 'ai',
      severity: 'warning',
      message: 'robots.txt is missing or unreachable',
    });
  }

  if (audit.globalDisallowRoot) {
    issues.push({
      id: 'robots-disallow-root',
      category: 'ai',
      severity: 'error',
      message: 'robots.txt disallows all crawlers from / (Disallow: /)',
    });
  }

  for (const bot of AI_BOTS) {
    const rule = audit.botRules[bot];
    if (rule === 'disallow') {
      issues.push({
        id: `bot-blocked-${bot}`,
        category: 'ai',
        severity: 'warning',
        message: `${bot} is blocked in robots.txt`,
      });
    }
  }

  if (!audit.llmsTxtPresent) {
    issues.push({
      id: 'llms-missing',
      category: 'ai',
      severity: 'info',
      message: 'llms.txt is not present (optional GEO signal)',
    });
  }

  if (!audit.sitemapPresent) {
    issues.push({
      id: 'sitemap-missing',
      category: 'ai',
      severity: 'info',
      message: 'sitemap.xml is missing or unreachable',
    });
  }

  if (audit.noaiOrNosnippet) {
    issues.push({
      id: 'noai-nosnippet',
      category: 'ai',
      severity: 'warning',
      message: 'noai or nosnippet directive detected',
    });
  }

  return issues;
}