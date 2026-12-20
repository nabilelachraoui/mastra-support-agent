import { createTool } from '@mastra/core/tools';
import { z } from 'zod';
import { articles, tickets } from '../data/support-data';

// Simple keyword search for now. Embeddings and pgvector come later.
function score(text: string, words: string[]): number {
  const haystack = text.toLowerCase();
  return words.filter((word) => haystack.includes(word)).length;
}

export const searchSupportTool = createTool({
  id: 'search_support',
  description:
    'Search support tickets and knowledge base articles by keywords. Always search before answering a support question.',
  inputSchema: z.object({
    query: z.string().describe('Keywords describing the problem, for example "VPN drops roaming".'),
  }),
  execute: async ({ query }) => {
    const words = query
      .toLowerCase()
      .split(/[^a-z0-9.]+/)
      .filter((word) => word.length > 2);

    const ticketHits = tickets
      .map((ticket) => ({
        ref: `[ticket: ${ticket.id}]`,
        title: ticket.title,
        text: `${ticket.title}. Status: ${ticket.status}. Priority: ${ticket.priority}. ${ticket.summary}`,
        score: score(`${ticket.title} ${ticket.summary}`, words),
      }))
      .filter((hit) => hit.score > 0);

    const articleHits = articles
      .map((article) => ({
        ref: `[article: ${article.name}]`,
        title: article.title,
        text: article.body,
        score: score(`${article.title} ${article.body}`, words),
      }))
      .filter((hit) => hit.score > 0);

    const results = [...ticketHits, ...articleHits]
      .sort((a, b) => b.score - a.score)
      .slice(0, 4)
      .map(({ ref, title, text }) => ({ ref, title, text }));

    return { results };
  },
});

export const getTicketTool = createTool({
  id: 'get_ticket',
  description: 'Fetch one support ticket by its ID, for example INC-1042.',
  inputSchema: z.object({
    ticketId: z.string().describe('The ticket ID, for example INC-1042.'),
  }),
  execute: async ({ ticketId }) => {
    const ticket = tickets.find(
      (t) => t.id.toLowerCase() === ticketId.trim().toLowerCase(),
    );
    if (!ticket) {
      return { found: false, ticket: null };
    }
    return { found: true, ticket };
  },
});
