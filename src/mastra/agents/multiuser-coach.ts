import { Agent } from '@mastra/core/agent';
import { Memory } from '@mastra/memory';
import { escalateTool, searchCoachingTool } from '../tools/coach-tools';
import {
  listCommitmentsTool,
  saveCommitmentTool,
} from '../tools/commitment-tools';

// Multi-user coach. Every message states who the user is, commitments
// are saved and read per user in Postgres, filtered in SQL. One user's
// goals never leak into another user's session.
export const multiuserCoach = new Agent({
  id: 'multiuser-coach',
  name: 'Multiuser Coach',
  description: 'Coach with private per-user commitments in Postgres.',
  instructions: `You are a leadership coach serving many users. Each message starts with the user id, for example "user: alice".

- At the start, list that user's commitments and ask how the latest one went.
- Coach with questions before advice, ground guidance in the coaching material you search.
- When the user commits to something concrete, save it with save_commitment under their user id.
- Never mention another user's commitments. You cannot see them, and that is by design.
- Escalate only harm, harassment or discrimination, formal HR or legal, medical or mental health crisis, or insistence on a human after coaching.`,
  model: 'deepseek/deepseek-flash',
  tools: {
    searchCoachingTool,
    escalateTool,
    saveCommitmentTool,
    listCommitmentsTool,
  },
  memory: new Memory({
    observationalMemory: { model: 'deepseek/deepseek-flash' },
  }),
});
