import { Agent } from '@mastra/core/agent';
import { Memory } from '@mastra/memory';
import { graphSearchTool } from '../tools/graph-tool';

export const graphAgent = new Agent({
  id: 'graph-agent',
  name: 'Graph Agent',
  description: 'Answers relationship questions from the knowledge graph.',
  instructions: `You answer questions using the knowledge graph. Always search the graph first with a short keyword, for example VPN, printer, password, scanner.
Answer only from the paths returned. Show the chain you used, for example ticket reports problem, problem caused by X, fixed by Y.
If the graph has no path, say plainly you do not know.`,
  model: 'deepseek/deepseek-flash',
  tools: { graphSearchTool },
  memory: new Memory({
    observationalMemory: { model: 'deepseek/deepseek-flash' },
  }),
});
