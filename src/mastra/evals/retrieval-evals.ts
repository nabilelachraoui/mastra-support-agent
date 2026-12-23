// Retrieval evals: measure search quality separately from answer
// quality. Each case names the document that must come back.
// Recall@4 and MRR, before and after a simple rerank that boosts
// exact keyword matches in the title.
import { appendFileSync } from 'node:fs';
import { pool, embed, toVector } from '../rag/db';

const cases = [
  { query: 'VPN drops when laptop switches wifi access points', expect: 'INC-1042' },
  { query: 'printer in meeting room shows offline', expect: 'INC-1043' },
  { query: 'password reset link expires right away', expect: 'INC-1044' },
  { query: 'Teams crashes sharing second monitor', expect: 'INC-1046' },
  { query: 'handheld scanners lose wifi near dock 3', expect: 'INC-1047' },
  { query: 'which VPN client version has the roaming bug', expect: 'vpn' },
  { query: 'how to fix a printer that shows offline', expect: 'printer' },
  { query: 'reset link valid how long', expect: 'password-reset' },
];

async function search(query: string) {
  const embedding = toVector(await embed(query));
  const { rows } = await pool.query(
    `SELECT ref, title, body,
            1 - (embedding <=> $1::vector) AS similarity,
            ts_rank(to_tsvector('english', title || ' ' || body),
                    plainto_tsquery('english', $2)) AS keyword_rank
     FROM documents
     WHERE visibility = 'public'
     ORDER BY (1 - (embedding <=> $1::vector)) + ts_rank(
                to_tsvector('english', title || ' ' || body),
                plainto_tsquery('english', $2)) DESC
     LIMIT 4`,
    [embedding, query],
  );
  return rows;
}

function rerank(rows: any[], query: string) {
  const words = query.toLowerCase().split(/\W+/).filter((w) => w.length > 3);
  return [...rows].sort((a, b) => {
    const boost = (r: any) =>
      words.filter((w) => r.title.toLowerCase().includes(w)).length * 0.2;
    return b.similarity + b.keyword_rank + boost(b) -
      (a.similarity + a.keyword_rank + boost(a));
  });
}

function score(rankings: string[][], label: string) {
  let hits = 0;
  let mrr = 0;
  rankings.forEach((refs, i) => {
    const rank = refs.findIndex((r) => r.includes(cases[i].expect));
    if (rank >= 0) {
      hits++;
      mrr += 1 / (rank + 1);
    }
    console.log(`${label} ${cases[i].expect}: rank ${rank >= 0 ? rank + 1 : 'miss'}`);
  });
  console.log(`${label} recall@4 ${hits}/${cases.length}, MRR ${(mrr / cases.length).toFixed(3)}`);
  return { hits, mrr: mrr / cases.length };
}

async function main() {
  const base: string[][] = [];
  const reranked: string[][] = [];
  for (const c of cases) {
    const rows = await search(c.query);
    base.push(rows.map((r) => r.ref));
    reranked.push(rerank(rows, c.query).map((r) => r.ref));
  }
  const before = score(base, 'hybrid');
  const after = score(reranked, 'reranked');
  appendFileSync(
    'retrieval-eval-results.jsonl',
    JSON.stringify({ date: new Date().toISOString(), before, after }) + '\n',
  );
  await pool.end();
}
main();
