// Knowledge graph over the support data, stored in Postgres as nodes
// and edges. Vector search finds similar text, a graph answers
// relationship questions: what connects to what, through which path.
import { pool } from '../rag/db';

const edges: Array<[string, string, string]> = [
  ['INC-1042', 'reports', 'VPN roaming drop'],
  ['VPN roaming drop', 'caused_by', 'client version older than 5.4'],
  ['VPN roaming drop', 'fixed_by', 'restart client and MFA re-authentication'],
  ['vpn article', 'documents', 'VPN roaming drop'],
  ['INC-1043', 'reports', 'printer offline'],
  ['printer offline', 'caused_by', 'stuck print job'],
  ['printer offline', 'fixed_by', 'clear queue and power-cycle'],
  ['printer article', 'documents', 'printer offline'],
  ['INC-1044', 'reports', 'password reset link expires'],
  ['password reset link expires', 'caused_by', 'clock skew on mail relay'],
  ['password-reset article', 'documents', 'password reset link expires'],
  ['INC-1047', 'reports', 'scanner wifi loss at dock 3'],
  ['scanner wifi loss at dock 3', 'caused_by', 'coverage gap'],
  ['wifi article', 'documents', 'scanner wifi loss at dock 3'],
  ['VPN roaming drop', 'affects', 'remote workers'],
  ['printer offline', 'affects', 'meeting room 2'],
];

async function main() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS graph_edges (
      id SERIAL PRIMARY KEY,
      source TEXT NOT NULL,
      relation TEXT NOT NULL,
      target TEXT NOT NULL
    )`);
  await pool.query('DELETE FROM graph_edges');
  for (const [source, relation, target] of edges) {
    await pool.query(
      'INSERT INTO graph_edges (source, relation, target) VALUES ($1, $2, $3)',
      [source, relation, target],
    );
  }
  console.log(`${edges.length} edges loaded`);
  await pool.end();
}
main();
