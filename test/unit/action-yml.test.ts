import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const ACTION_YML_PATH = join(import.meta.dirname, '../../action.yml');
const MARKETPLACE_DESCRIPTION_LIMIT = 125;

function parseActionDescription(content: string): string {
  const quoted = content.match(/^description:\s*['"]([^'"]+)['"]/m);
  if (quoted) {
    return quoted[1];
  }

  const folded = content.match(/^description:\s*>-?\s*\n((?:[ \t]+.+\n?)+)/m);
  if (folded) {
    return folded[1]
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .join(' ');
  }

  throw new Error('Could not parse action.yml description');
}

describe('action.yml', () => {
  it('keeps marketplace description under the GitHub Action limit', () => {
    const content = readFileSync(ACTION_YML_PATH, 'utf8');
    const description = parseActionDescription(content);

    expect(description.length).toBeLessThan(MARKETPLACE_DESCRIPTION_LIMIT);
    expect(description).toMatch(/^[\x20-\x7E]+$/);
  });
});