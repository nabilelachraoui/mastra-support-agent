import { createTool } from '@mastra/core/tools';
import { z } from 'zod';
import { pool } from '../rag/db';

// Commitments live in Postgres, one row per commitment, filtered by
// user_id in SQL. A user can only ever read their own. Same access
// control pattern as the RAG visibility column, now for people.
export async function ensureCommitmentsTable() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS commitments (
      id SERIAL PRIMARY KEY,
      user_id TEXT NOT NULL,
      commitment TEXT NOT NULL,
      due TEXT,
      created_at TIMESTAMPTZ DEFAULT now()
    )`);
}

export const saveCommitmentTool = createTool({
  id: 'save_commitment',
  description: 'Save a commitment the user made, with who it belongs to.',
  inputSchema: z.object({
    userId: z.string(),
    commitment: z.string(),
    due: z.string().optional(),
  }),
  execute: async ({ userId, commitment, due }) => {
    await ensureCommitmentsTable();
    await pool.query(
      'INSERT INTO commitments (user_id, commitment, due) VALUES ($1, $2, $3)',
      [userId, commitment, due ?? null],
    );
    return { saved: true };
  },
});

export const listCommitmentsTool = createTool({
  id: 'list_commitments',
  description: 'List commitments for one user only.',
  inputSchema: z.object({ userId: z.string() }),
  execute: async ({ userId }) => {
    await ensureCommitmentsTable();
    const { rows } = await pool.query(
      'SELECT commitment, due FROM commitments WHERE user_id = $1 ORDER BY created_at DESC LIMIT 10',
      [userId],
    );
    return { commitments: rows };
  },
});
