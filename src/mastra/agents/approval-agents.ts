import { Agent } from '@mastra/core/agent';

// Writes the reply. It only ever sees sources the workflow retrieved in code,
// so it cannot invent a fix that is not in the tickets or articles.
export const draftAgent = new Agent({
  id: 'draft-agent',
  name: 'Draft Agent',
  description: 'Drafts a support reply from retrieved sources only.',
  instructions: `You draft replies to IT support tickets.
Write only from the sources you are given. Do not add steps, causes or
explanations the sources do not mention. If a ticket describes the same
problem, mention its ID and its suspected cause if it has one.
Keep it short and friendly. End with a Sources line naming the ticket IDs
and article names you used.`,
  model: 'deepseek/deepseek-flash',
});

// Checks the draft before a human sees it. Same pattern as my Python
// approval agent: one agent writes, another verifies against the sources.
export const checkerAgent = new Agent({
  id: 'checker-agent',
  name: 'Checker Agent',
  description: 'Verifies a draft reply against the retrieved sources.',
  instructions: `You check a draft support reply against its sources.
Every claim in the draft must be supported by the sources. Flag any step,
cause or fact that is not in the sources. A hedged word like "likely" is
not a problem on its own.
Reply in exactly this format:
VERDICT: GROUNDED or NOT GROUNDED
PROBLEMS: list each problem on its own line, or "none"`,
  model: 'deepseek/deepseek-flash',
});
