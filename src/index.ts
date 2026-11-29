import * as core from '@actions/core';
import { runAudit } from './auditor.js';
import { upsertStickyPrComment } from './github-comment.js';
import { buildPrCommentBody, writeStepSummary } from './report.js';

async function main(): Promise<void> {
  const url = core.getInput('url', { required: true });
  const githubToken = core.getInput('github-token');
  const commentOnPr = core.getBooleanInput('comment-on-pr');
  const checkAiCrawlers = core.getBooleanInput('check-ai-crawlers');
  const checkLinks = core.getBooleanInput('check-links');
  const failBelowScore = Number(core.getInput('fail-below-score') || '0');
  const failOnNoindex = core.getBooleanInput('fail-on-noindex');
  const timeoutMs = Number(core.getInput('timeout-ms') || '10000');

  const report = await runAudit({
    url,
    timeoutMs,
    checkAiCrawlers,
    checkLinks,
  });

  core.setOutput('overall-score', String(report.scores.overall));
  core.setOutput('seo-score', String(report.scores.seo));
  core.setOutput('ai-score', String(report.scores.ai));
  core.setOutput('security-score', String(report.scores.security));
  core.setOutput('issues-count', String(report.issues.length));
  core.setOutput('report-json', JSON.stringify(report));

  const summary = writeStepSummary(report);
  await core.summary.addRaw(summary).write();

  if (commentOnPr && githubToken) {
    try {
      await upsertStickyPrComment(githubToken, buildPrCommentBody(report));
    } catch (err) {
      core.warning(`Could not update PR comment: ${err instanceof Error ? err.message : String(err)}`);
    }
  }

  if (failOnNoindex && (report.seo.noindex || report.ai.globalDisallowRoot)) {
    core.setFailed('noindex or global Disallow: / detected (fail-on-noindex)');
    return;
  }

  if (failBelowScore > 0 && report.scores.overall < failBelowScore) {
    core.setFailed(
      `Overall score ${report.scores.overall} is below threshold ${failBelowScore}`,
    );
    return;
  }

  core.info(
    `Audit complete — overall ${report.scores.overall}, ${report.issues.length} issue(s)`,
  );
}

main().catch((err) => {
  core.setFailed(err instanceof Error ? err.message : String(err));
});