import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const require = createRequire(import.meta.url);
const { startFixtureServer } = require('../dist/fixture-server.cjs');

async function main() {
  const server = await startFixtureServer('good');
  const summaryPath = join(tmpdir(), `se-audit-summary-${Date.now()}.md`);
  await writeFile(summaryPath, '', 'utf8');

  const env = {
    ...process.env,
    INPUT_URL: `${server.baseUrl}/`,
    'INPUT_GITHUB-TOKEN': '',
    'INPUT_COMMENT-ON-PR': 'false',
    'INPUT_CHECK-AI-CRAWLERS': 'true',
    'INPUT_CHECK-LINKS': 'true',
    'INPUT_FAIL-BELOW-SCORE': '0',
    'INPUT_FAIL-ON-NOINDEX': 'false',
    'INPUT_TIMEOUT-MS': '15000',
    GITHUB_STEP_SUMMARY: summaryPath,
  };

  const exitCode = await new Promise((resolve) => {
    const child = spawn('node', ['dist/index.js'], { env, stdio: 'inherit' });
    child.on('exit', (code) => resolve(code ?? 1));
  });

  await server.close();

  if (exitCode !== 0) {
    process.exit(exitCode);
  }

  const summary = await readFile(summaryPath, 'utf8');
  if (!summary.includes('Setup Edge')) {
    console.error('Step summary missing expected content');
    process.exit(1);
  }

  console.log('CI smoke: action dist/index.js completed successfully');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});