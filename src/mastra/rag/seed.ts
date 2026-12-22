// Loads the tickets and articles into Postgres with embeddings.
// Run once: npx tsx src/mastra/rag/seed.ts
// The visibility column is the access control: internal rows never reach
// the model for a public user, because the SQL filters them out first.
import { articles, tickets } from '../data/support-data';
import { embed, pool, toVector } from './db';

async function main() {
  await pool.query('CREATE EXTENSION IF NOT EXISTS vector');
  await pool.query('DROP TABLE IF EXISTS documents');
  await pool.query(`
    CREATE TABLE documents (
      id serial PRIMARY KEY,
      ref text NOT NULL,
      title text NOT NULL,
      body text NOT NULL,
      visibility text NOT NULL DEFAULT 'public',
      embedding vector(768) NOT NULL
    )
  `);

  const rows = [
    ...tickets.map((t) => ({
      ref: `[ticket: ${t.id}]`,
      title: t.title,
      body: `${t.title}. Status: ${t.status}. Priority: ${t.priority}. ${t.summary}`,
      // One ticket is internal only, to prove the SQL filter works.
      visibility: t.id === 'INC-1045' ? 'internal' : 'public',
    })),
    ...articles.map((a) => ({
      ref: `[article: ${a.name}]`,
      title: a.title,
      body: a.body,
      visibility: 'public',
    })),
  ];

  for (const row of rows) {
    const embedding = await embed(`${row.title}. ${row.body}`);
    await pool.query(
      'INSERT INTO documents (ref, title, body, visibility, embedding) VALUES ($1, $2, $3, $4, $5)',
      [row.ref, row.title, row.body, row.visibility, toVector(embedding)],
    );
    console.log(`loaded ${row.ref} (${row.visibility})`);
  }

  const count = await pool.query('SELECT count(*) FROM documents');
  console.log(`done, ${count.rows[0].count} documents`);
  await pool.end();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
