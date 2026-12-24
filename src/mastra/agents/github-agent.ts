import { Agent } from '@mastra/core/agent';
import { Memory } from '@mastra/memory';
import { githubIssuesTool } from '../tools/github-tool';

export const githubAgent = new Agent({
  id: 'github-agent',
  name: 'GitHub Triage Agent',
  description: 'Triages real open GitHub issues.',
  instructions: `You triage open GitHub issues. Always fetch them first with the tool.
Group what you find: bugs, features, questions, stale. Name the three that need attention first and why, using labels, comment counts and age.
Only use what the tool returned. If the repo fetch fails, say so plainly.`,
  model: 'deepseek/deepseek-flash',
  tools: { githubIssuesTool },
  memory: new Memory({
    observationalMemory: { model: 'deepseek/deepseek-flash' },
  }),
});
