import { Agent } from '@mastra/core/agent';
import { ragSearchTool } from '../tools/rag-tool';

// Same support agent, but retrieval is real RAG now: embeddings in
// Postgres with pgvector, hybrid search, access control in SQL.
export const ragAgent = new Agent({
  id: 'rag-agent',
  name: 'RAG Agent',
  description: 'Support agent with pgvector retrieval.',
  instructions: `You are an IT support agent.
Always call rag_search before answering. Answer only from the sources it
returns. A ticket is a source too, including its suspected cause.
Cite the ticket ID and article name you used, and end with a Sources line.
If the search returns nothing useful, say plainly that you do not know
and point the user to IT. Never invent a fix.`,
  model: 'deepseek/deepseek-flash',
  tools: { ragSearchTool },
});
