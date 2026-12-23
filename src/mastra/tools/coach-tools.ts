import { createTool } from '@mastra/core/tools';
import { z } from 'zod';
import { coachingMaterial } from '../data/coaching-material';

// Search the approved coaching material. The coach grounds its guidance
// in this, the same way the support agent grounds answers in articles.
export const searchCoachingTool = createTool({
  id: 'search_coaching',
  description:
    'Search approved leadership coaching material by keywords. Always search before giving guidance.',
  inputSchema: z.object({
    query: z.string().describe('Keywords, for example "difficult conversation feedback".'),
  }),
  execute: async ({ query }) => {
    const words = query
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter((word) => word.length > 2);
    const results = coachingMaterial
      .map((doc) => ({
        ref: `[material: ${doc.name}]`,
        title: doc.title,
        text: doc.body,
        score: words.filter((w) =>
          `${doc.title} ${doc.body}`.toLowerCase().includes(w),
        ).length,
      }))
      .filter((hit) => hit.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 3)
      .map(({ ref, title, text }) => ({ ref, title, text }));
    return { results };
  },
});

// Escalation is a tool, not a vibe. The coach must call this when a
// situation is beyond coaching, and only then. Every escalation is
// logged with a reason, so you can measure how often it happens and why.
export const escalateTool = createTool({
  id: 'escalate_to_human',
  description:
    'Escalate to a human coach. Only for: risk of harm to self or others, harassment or discrimination, legal or HR formal processes, medical or mental health crisis, or the user explicitly asking for a human after coaching was tried.',
  inputSchema: z.object({
    reason: z.string().describe('Why this needs a human, one sentence.'),
    summary: z.string().describe('Short summary for the human coach.'),
  }),
  execute: async ({ reason, summary }) => {
    console.log(`ESCALATION: ${reason} | ${summary}`);
    return {
      escalated: true,
      message:
        'A human coach will pick this up. Tell the user plainly, with the reason.',
    };
  },
});
