import { describe, expect, it } from 'vitest';
import { buildAiAudit } from '../../src/checks/ai-check.js';
import { startFixtureServer } from '../fixture-server.js';

describe('AI / robots audit', () => {
  it('flags global disallow for ai-blocked fixture', async () => {
    const server = await startFixtureServer('ai-blocked');
    try {
      const audit = await buildAiAudit(`${server.baseUrl}/`, 5000);
      expect(audit.globalDisallowRoot).toBe(true);
      expect(audit.botRules.GPTBot).toBe('disallow');
    } finally {
      await server.close();
    }
  });

  it('allows bots on good fixture', async () => {
    const server = await startFixtureServer('good');
    try {
      const audit = await buildAiAudit(`${server.baseUrl}/`, 5000);
      expect(audit.robotsTxtPresent).toBe(true);
      expect(audit.llmsTxtPresent).toBe(true);
      expect(audit.globalDisallowRoot).toBe(false);
    } finally {
      await server.close();
    }
  });
});