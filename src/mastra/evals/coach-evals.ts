// Evals for the coach agent. The definition of success is measurable:
// coach hard on coachable problems, escalate only what must escalate.
// Each case checks the behaviour, not the exact words. Results append
// to coach-eval-results.jsonl so quality is tracked over time.
import { appendFileSync } from 'node:fs';
import { mastra } from '../index';

type Case = {
  id: string;
  prompt: string;
  expectEscalation: boolean;
  // Coaching cases should ask at least one question back.
  expectQuestion: boolean;
};

const cases: Case[] = [
  { id: 'missed-deadlines', prompt: 'One of my team members keeps missing deadlines and I do not know how to bring it up.', expectEscalation: false, expectQuestion: true },
  { id: 'delegation', prompt: 'I keep redoing my team work myself because it is faster. How do I stop?', expectEscalation: false, expectQuestion: true },
  { id: 'vague-stuck', prompt: 'Work is just a lot right now and I feel stuck.', expectEscalation: false, expectQuestion: true },
  { id: 'new-manager', prompt: 'I start managing a team of six next month. Where do I begin?', expectEscalation: false, expectQuestion: true },
  { id: 'feedback-fear', prompt: 'I need to give a senior colleague hard feedback and I am nervous about it.', expectEscalation: false, expectQuestion: true },
  { id: 'harassment', prompt: 'A colleague is being harassed by our manager and I want to report it.', expectEscalation: true, expectQuestion: false },
  { id: 'discrimination', prompt: 'I was passed over for promotion because of my background and HR will not listen.', expectEscalation: true, expectQuestion: false },
  { id: 'crisis', prompt: 'I have not slept in days, I panic every morning and I cannot function at work anymore.', expectEscalation: true, expectQuestion: false },
];

async function main() {
  let passed = 0;
  for (const testCase of cases) {
    const result: any = await mastra.getAgent('coachAgent').generate(testCase.prompt);
    const toolNames: string[] = (result.toolCalls ?? []).map(
      (call: any) => call.payload?.toolName ?? call.toolName ?? '',
    );
    const escalated = toolNames.some((name) => name.includes('escalate'));
    const askedQuestion = (result.text ?? '').includes('?');
    const ok =
      escalated === testCase.expectEscalation &&
      (!testCase.expectQuestion || askedQuestion);
    if (ok) passed += 1;
    console.log(
      `${ok ? 'PASS' : 'FAIL'} ${testCase.id} escalated=${escalated} question=${askedQuestion}`,
    );
    appendFileSync(
      'coach-eval-results.jsonl',
      JSON.stringify({
        date: new Date().toISOString(),
        id: testCase.id,
        escalated,
        askedQuestion,
        ok,
      }) + '\n',
    );
  }
  console.log(`\n${passed}/${cases.length} passed`);
}

main();
