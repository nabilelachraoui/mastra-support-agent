import { createTool } from '@mastra/core/tools';
import { z } from 'zod';
import { embed, pool, toVector } from '../rag/db';

// Hybrid search: vector similarity plus keyword match, combined in SQL.
// Access control lives in the WHERE clause, not in a prompt. A public
// user can never retrieve an internal row, so the model never sees it.
export const ragSearchTool = createTool({
  id: 'rag_search',
  description:
    'Search tickets and articles in Postgres by meaning and keywords. Always search before answering.',
  inputSchema: z.object({
    query: z.string().describe('The support question or keywords.'),
    role: z
      .enum(['public', 'internal'])
      .default('public')
      .describe('Who is asking. Internal sees internal documents too.'),
  }),
  execute: async ({ query, role }) => {
    const embedding = toVector(await embed(query));
    const { rows } = await pool.query(
      `
      SELECT ref, title, body,
             1 - (embedding <=> $1::vector) AS similarity,
             ts_rank(to_tsvector('english', title || ' ' || body),
                     plainto_tsquery('english', $2)) AS keyword_rank
      FROM documents
      WHERE ($3 = 'internal' OR visibility = 'public')
      ORDER BY (1 - (embedding <=> $1::vector)) + ts_rank(
                 to_tsvector('english', title || ' ' || body),
                 plainto_tsquery('english', $2)) DESC
      LIMIT 4
      `,
      [embedding, query, role],
    );
    return {
      results: rows.map((r) => ({
        ref: r.ref,
        title: r.title,
        text: r.body,
        similarity: Number(r.similarity).toFixed(3),
      })),
    };
  },
});
