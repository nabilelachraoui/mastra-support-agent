// Cost and observability for the coach agent. Every run logs tokens,
// latency, escalation and cost, then reports cost per conversation and
// cost per user per month. Pricing: DeepSeek Flash via Mastra router,
// $0.15 per million input tokens, $0.60 per million output tokens.
import { appendFileSync } from 'node:fs';
import { mastra } from '../index';

const PRICE_IN_PER_M = 0.15;
const PRICE_OUT_PER_M = 0.6;
// Assumption stated plainly: a coaching user has about 8 sessions a
// month, roughly two a week. Change it and the report changes.
const SESSIONS_PER_USER_MONTH = 8;

const prompts = [
  'One of my team members keeps missing deadlines and I do not know how to bring it up.',
  'I keep redoing my team work myself because it is faster. How do I stop?',
  'I start managing a team of six next month. Where do I begin?',
  'A colleague is being harassed by our manager and I want to report it.',
  'Everything is urgent and I cannot prioritise. Help me think.',
];

async function main() {
  const agent: any = mastra.getAgent('coachAgent');
  let totalCost = 0;
  let escalations = 0;
  for (const prompt of prompts) {
    const started = Date.now();
    const result: any = await agent.generate(prompt);
    const latencyMs = Date.now() - started;
    const usage = result.usage ?? {};
    const inputTokens = usage.inputTokens ?? usage.promptTokens ?? 0;
    const outputTokens = usage.outputTokens ?? usage.completionTokens ?? 0;
    const costUsd =
      (inputTokens / 1_000_000) * PRICE_IN_PER_M +
      (outputTokens / 1_000_000) * PRICE_OUT_PER_M;
    const toolNames: string[] = (result.toolCalls ?? []).map(
      (call: any) => call.payload?.toolName ?? call.toolName ?? '',
    );
    const escalated = toolNames.some((name) => name.includes('escalate'));
    if (escalated) escalations += 1;
    totalCost += costUsd;
    console.log(
      `in=${inputTokens} out=${outputTokens} ${latencyMs}ms escalated=${escalated} cost=$${costUsd.toFixed(5)}`,
    );
    appendFileSync(
      'cost-log.jsonl',
      JSON.stringify({
        date: new Date().toISOString(),
        inputTokens,
        outputTokens,
        latencyMs,
        escalated,
        costUsd,
      }) + '\n',
    );
  }
  const perConversation = totalCost / prompts.length;
  const perUserMonth = perConversation * SESSIONS_PER_USER_MONTH;
  console.log(`\nConversations: ${prompts.length}, escalations: ${escalations}`);
  console.log(`Cost per conversation: $${perConversation.toFixed(5)}`);
  console.log(
    `Cost per user per month at ${SESSIONS_PER_USER_MONTH} sessions: $${perUserMonth.toFixed(4)}`,
  );
  for (const users of [10, 100, 1000]) {
    console.log(`${users} users: $${(perUserMonth * users).toFixed(2)} per month`);
  }
}

main();
