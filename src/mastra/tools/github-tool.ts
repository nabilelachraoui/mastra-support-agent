import { createTool } from '@mastra/core/tools';
import { z } from 'zod';

// Real data, not sample tickets: open issues from a public GitHub
// repo through the public API, no key needed.
export const githubIssuesTool = createTool({
  id: 'github_issues',
  description: 'Fetch open issues from a public GitHub repository, owner/repo format.',
  inputSchema: z.object({ repo: z.string() }),
  execute: async ({ repo }) => {
    const response = await fetch(
      `https://api.github.com/repos/${repo}/issues?state=open&per_page=10`,
      { headers: { Accept: 'application/vnd.github+json' } },
    );
    if (!response.ok) {
      return { error: `GitHub returned ${response.status} for ${repo}` };
    }
    const issues: any[] = await response.json();
    return {
      issues: issues
        .filter((i) => !i.pull_request)
        .map((i) => ({
          number: i.number,
          title: i.title,
          labels: i.labels.map((l: any) => l.name),
          comments: i.comments,
          created: i.created_at,
        })),
    };
  },
});
