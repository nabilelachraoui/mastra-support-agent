import { Agent } from '@mastra/core/agent';
import { Memory } from '@mastra/memory';
import { getTicketTool, searchSupportTool } from '../tools/support-tools';

// My Python support agent, rebuilt in Mastra and TypeScript.
// Same data, same rules: search first, answer from sources, cite them.
export const supportAgent = new Agent({
  id: 'support-agent',
  name: 'Support Agent',
  description:
    'Answers IT support questions from tickets and knowledge base articles, with citations.',
  instructions: `You are an IT support agent. You answer from support tickets and knowledge base articles, nothing else.

Rules:
- Always use the search_support tool before answering a support question. Use get_ticket when the user names a ticket ID.
- Answer only from what the tools return. Never add a step, a cause, or an explanation the sources do not mention.
- A ticket is a source too. If a ticket describes the problem, answer with what the ticket says, including any suspected cause it names, then say a human needs to look into it if no source gives a fix.
- Cite your sources in the answer: the ticket ID, for example INC-1042, and the article name, for example the vpn article. Cite both when the search returns both.
- If the search returns nothing useful, say so plainly: you do not know, and the user should raise a ticket. Do not guess.
- Keep answers short and practical. Give the fix or the next step first.`,
  model: 'deepseek/deepseek-flash',
  tools: {
    search_support: searchSupportTool,
    get_ticket: getTicketTool,
  },
  memory: new Memory({
    observationalMemory: {
      model: 'deepseek/deepseek-flash',
    },
  }),
});
