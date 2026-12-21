import { createWorkflow, createStep } from '@mastra/core/workflows';
import { z } from 'zod';
import { appendFile } from 'node:fs/promises';
import { articles, tickets } from '../data/support-data';
import { checkerAgent, draftAgent } from '../agents/approval-agents';

// Human in the loop, the Mastra way. Retrieval runs in plain code first,
// a draft agent writes from those sources, a checker agent verifies the
// draft, then the workflow suspends until a human approves, edits or
// rejects. Nothing goes out without a human saying so.

function searchSources(query: string): string {
  const words = query
    .toLowerCase()
    .split(/[^a-z0-9.]+/)
    .filter((word) => word.length > 2);
  const score = (text: string) =>
    words.filter((word) => text.toLowerCase().includes(word)).length;

  const hits = [
    ...tickets.map((t) => ({
      ref: `[ticket: ${t.id}]`,
      text: `${t.title}. Status: ${t.status}. ${t.summary}`,
      score: score(`${t.title} ${t.summary}`),
    })),
    ...articles.map((a) => ({
      ref: `[article: ${a.name}]`,
      text: a.body,
      score: score(`${a.title} ${a.body}`),
    })),
  ]
    .filter((hit) => hit.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 4);

  return hits.map((hit) => `${hit.ref}\n${hit.text}`).join('\n\n');
}

const draftStep = createStep({
  id: 'retrieve-and-draft',
  inputSchema: z.object({
    ticketId: z.string(),
    question: z.string(),
  }),
  outputSchema: z.object({
    ticketId: z.string(),
    question: z.string(),
    sources: z.string(),
    draft: z.string(),
  }),
  execute: async ({ inputData }) => {
    const sources = searchSources(inputData.question);
    const result = await draftAgent.generate(
      `Ticket ${inputData.ticketId}. The user asks: ${inputData.question}\n\nSources:\n${sources || 'No sources found.'}\n\nDraft the reply.`,
    );
    return { ...inputData, sources, draft: result.text };
  },
});

const checkStep = createStep({
  id: 'check-draft',
  inputSchema: z.object({
    ticketId: z.string(),
    question: z.string(),
    sources: z.string(),
    draft: z.string(),
  }),
  outputSchema: z.object({
    ticketId: z.string(),
    question: z.string(),
    sources: z.string(),
    draft: z.string(),
    check: z.string(),
  }),
  execute: async ({ inputData }) => {
    const result = await checkerAgent.generate(
      `Sources:\n${inputData.sources || 'No sources found.'}\n\nDraft reply:\n${inputData.draft}\n\nCheck the draft.`,
    );
    return { ...inputData, check: result.text };
  },
});

const approvalStep = createStep({
  id: 'human-approval',
  inputSchema: z.object({
    ticketId: z.string(),
    question: z.string(),
    sources: z.string(),
    draft: z.string(),
    check: z.string(),
  }),
  suspendSchema: z.object({
    ticketId: z.string(),
    draft: z.string(),
    check: z.string(),
  }),
  resumeSchema: z.object({
    decision: z.enum(['approve', 'edit', 'reject']),
    editedText: z.string().optional(),
  }),
  outputSchema: z.object({
    ticketId: z.string(),
    draft: z.string(),
    check: z.string(),
    decision: z.string(),
    finalText: z.string(),
  }),
  execute: async ({ inputData, resumeData, suspend }) => {
    if (!resumeData) {
      // Pause here. Studio shows the draft and the checker verdict,
      // a human resumes with approve, edit or reject.
      return await suspend({
        ticketId: inputData.ticketId,
        draft: inputData.draft,
        check: inputData.check,
      });
    }
    const finalText =
      resumeData.decision === 'edit'
        ? resumeData.editedText ?? inputData.draft
        : resumeData.decision === 'approve'
          ? inputData.draft
          : '';
    return {
      ticketId: inputData.ticketId,
      draft: inputData.draft,
      check: inputData.check,
      decision: resumeData.decision,
      finalText,
    };
  },
});

const logStep = createStep({
  id: 'log-decision',
  inputSchema: z.object({
    ticketId: z.string(),
    draft: z.string(),
    check: z.string(),
    decision: z.string(),
    finalText: z.string(),
  }),
  outputSchema: z.object({
    ticketId: z.string(),
    decision: z.string(),
    finalText: z.string(),
  }),
  execute: async ({ inputData }) => {
    const record = { ...inputData, decidedAt: new Date().toISOString() };
    await appendFile('decisions.jsonl', JSON.stringify(record) + '\n');
    return {
      ticketId: inputData.ticketId,
      decision: inputData.decision,
      finalText: inputData.finalText,
    };
  },
});

export const approvalWorkflow = createWorkflow({
  id: 'approval-workflow',
  inputSchema: z.object({
    ticketId: z.string(),
    question: z.string(),
  }),
  outputSchema: z.object({
    ticketId: z.string(),
    decision: z.string(),
    finalText: z.string(),
  }),
})
  .then(draftStep)
  .then(checkStep)
  .then(approvalStep)
  .then(logStep)
  .commit();
