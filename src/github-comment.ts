import * as github from '@actions/github';
import { PR_COMMENT_MARKER } from './report.js';

export async function upsertStickyPrComment(
  token: string,
  body: string,
): Promise<void> {
  const context = github.context;
  if (!context.payload.pull_request) {
    return;
  }

  const octokit = github.getOctokit(token);
  const { owner, repo } = context.repo;
  const issueNumber = context.payload.pull_request.number;

  const { data: comments } = await octokit.rest.issues.listComments({
    owner,
    repo,
    issue_number: issueNumber,
    per_page: 100,
  });

  const existing = comments.find((c) => c.body?.includes(PR_COMMENT_MARKER));

  if (existing) {
    await octokit.rest.issues.updateComment({
      owner,
      repo,
      comment_id: existing.id,
      body,
    });
  } else {
    await octokit.rest.issues.createComment({
      owner,
      repo,
      issue_number: issueNumber,
      body,
    });
  }
}