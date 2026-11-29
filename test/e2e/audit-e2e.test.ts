import { describe, expect, it } from 'vitest';
import { runAudit } from '../../src/auditor.js';
import { startFixtureServer } from '../fixture-server.js';

describe('runAudit e2e', () => {
  it('scores good site highly and finds a broken link', async () => {
    const server = await startFixtureServer('good');
    try {
      const report = await runAudit({
        url: `${server.baseUrl}/`,
        timeoutMs: 8000,
        checkAiCrawlers: true,
        checkLinks: true,
      });
      expect(report.security.statusCode).toBe(200);
      expect(report.scores.overall).toBeGreaterThan(50);
      expect(report.seo.brokenLinks.some((l) => l.href.includes('missing-page'))).toBe(true);
      expect(report.ai.llmsTxtPresent).toBe(true);
    } finally {
      await server.close();
    }
  });

  it('detects noindex and weak SEO on bad fixture', async () => {
    const server = await startFixtureServer('bad-seo');
    try {
      const report = await runAudit({
        url: `${server.baseUrl}/`,
        timeoutMs: 8000,
        checkAiCrawlers: true,
        checkLinks: false,
      });
      expect(report.seo.noindex).toBe(true);
      expect(report.issues.some((i) => i.id === 'noindex')).toBe(true);
      expect(report.scores.seo).toBeLessThan(60);
    } finally {
      await server.close();
    }
  });

  it('ai-blocked fixture triggers disallow issues', async () => {
    const server = await startFixtureServer('ai-blocked');
    try {
      const report = await runAudit({
        url: `${server.baseUrl}/`,
        timeoutMs: 8000,
        checkAiCrawlers: true,
        checkLinks: false,
      });
      expect(report.ai.globalDisallowRoot).toBe(true);
      expect(report.issues.some((i) => i.id === 'robots-disallow-root')).toBe(true);
      expect(report.scores.ai).toBeLessThan(50);
    } finally {
      await server.close();
    }
  });

  it('fails threshold semantics via scores', async () => {
    const server = await startFixtureServer('ai-blocked');
    try {
      const report = await runAudit({
        url: `${server.baseUrl}/`,
        timeoutMs: 8000,
        checkAiCrawlers: true,
        checkLinks: false,
      });
      const failBelow = 95;
      expect(report.scores.overall < failBelow).toBe(true);
    } finally {
      await server.close();
    }
  });
});