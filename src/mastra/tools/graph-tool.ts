import { createTool } from '@mastra/core/tools';
import { z } from 'zod';
import { pool } from '../rag/db';

// Traverses the graph up to two hops from anything matching the query,
// in both directions. Returns paths, not just documents.
export const graphSearchTool = createTool({
  id: 'graph_search',
  description: 'Search the knowledge graph for entities and their relationships.',
  inputSchema: z.object({ query: z.string() }),
  execute: async ({ query }) => {
    const like = `%${query}%`;
    const { rows } = await pool.query(
      `SELECT DISTINCT source, relation, target FROM graph_edges
       WHERE source ILIKE $1 OR target ILIKE $1
          OR source IN (SELECT target FROM graph_edges WHERE source ILIKE $1 OR target ILIKE $1)
          OR target IN (SELECT source FROM graph_edges WHERE source ILIKE $1 OR target ILIKE $1)
       LIMIT 30`,
      [like],
    );
    return { paths: rows.map((r) => `${r.source} -${r.relation}-> ${r.target}`) };
  },
});
