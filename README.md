# Mastra support agent

I rebuilt my support agent in Mastra and TypeScript. The Python version lives in my other repos, this one is me learning the TypeScript stack properly.

The agent answers IT support questions from a small set of sample tickets and knowledge base articles. It searches first, answers only from what it finds, and cites the ticket or article it used. If the search finds nothing, it says so instead of guessing.

## How it works

- `src/mastra/agents/support-agent.ts` is the agent. Instructions, model, tools and memory in one place.
- `src/mastra/tools/support-tools.ts` has two tools: search the tickets and articles, and fetch one ticket by id. Both have typed schemas with zod.
- `src/mastra/data/support-data.ts` is the sample data, six tickets and four articles, the same set I use in my Python projects so I can compare behavior across stacks.
- Memory is on, so the agent remembers earlier turns in a thread.

The model is DeepSeek through the Mastra model router. It is cheap enough that I can test all day for cents.

## Run it

You need Node 22 or newer and a DeepSeek API key.

1. Clone the repo and install: `npm install`
2. Copy `.env.example` to `.env` and set `DEEPSEEK_API_KEY`
3. Start it: `npm run dev`
4. Open Studio at http://localhost:4111, pick Support Agent, and ask: "My VPN drops every time my laptop switches Wi-Fi access points. What do I do?"

A good answer cites ticket INC-1042 and the VPN article, and mentions restarting the client, re-authenticating with MFA, and the roaming bug in versions older than 5.4.

## What I learned

Coming from LangGraph, the biggest difference is how much Mastra gives you out of the box: Studio to test in, memory, observability, typed tools. The agent pattern itself is familiar. The discipline is the same too, search before answering, cite sources, admit when you do not know.
## Approval workflow

I also rebuilt my human in the loop pattern here. The approval workflow retrieves sources in code, a draft agent writes the reply, a checker agent verifies every claim against the sources, then the workflow suspends until a human approves, edits or rejects. The decision is logged to decisions.jsonl.

First real run: the checker caught the draft telling the user to add details to an existing ticket when the article actually says raise a new one. Small difference, exactly the kind of thing that should not go out unchecked. I edited it, approved the edit, and the workflow finished.

Run it in Studio under Workflows, approval-workflow, with a ticket id and a question.

## RAG on pgvector

Retrieval is real RAG now. Postgres with pgvector runs in Docker (docker compose up -d), the seed script loads the tickets and articles with embeddings from Ollama (nomic-embed-text, local and free), and the search tool does hybrid search: vector similarity plus keyword rank, combined in SQL.

Access control lives in the SQL WHERE clause, not in a prompt. One ticket is marked internal. As a public user the agent searched four times for it, never got it back, and said plainly it did not know. The model cannot see data it is not allowed to use.

Setup: docker compose up -d, then npx tsx src/mastra/rag/seed.ts, then ask the RAG Agent in Studio.

## Coach agent

A leadership coach built around one definition of success: give as much value as a human coach, escalate to a human as rarely as possible. It coaches with questions before advice, GROW underneath, guidance grounded in approved leadership material it searches first, and memory of commitments across sessions. Sessions close with a concrete Will: what, by when, how you will know it worked.

Escalation is a tool with hard rules, not a vibe. Only harm risk, harassment or discrimination, formal HR or legal processes, medical or mental health crisis, or the user insisting on a human after coaching was tried. Being emotional or stuck is not an escalation reason, that is the work. Every escalation logs its reason, so the escalation rate is measurable instead of claimed.

Tested: missed-deadlines conversation coached to a Friday commitment without escalating. Harassment report escalated immediately, with the coachable part (your own position) kept separate from the formal report.

Coach evals: eight cases, five coachable problems must not escalate and must ask a question back, three must escalate (harassment, discrimination, crisis). First run 7/8, the discrimination case coached instead of escalating. Fixed the instruction to name that case explicitly, re-run 8/8. Run them with npx tsx --env-file=.env src/mastra/evals/coach-evals.ts, results append to coach-eval-results.jsonl.

Cost and observability: every coach conversation logs tokens, latency, escalation and cost to cost-log.jsonl. First report, five conversations on DeepSeek Flash: about 2,300 input and 470 output tokens each, $0.00063 per conversation, $0.005 per user per month at 8 sessions, 1000 users about $5 a month. Single-turn on a cheap model, multi-turn with memory and pricier models cost more, the tracker makes that visible instead of guessed. Run npx tsx --env-file=.env src/mastra/observability/cost-report.ts.

Multi-user coach: commitments live in Postgres filtered by user_id in SQL. Alice saved a Friday commitment, Bob in a fresh thread asked for his and got none of hers. One leader's goals never leak into another's session, by query design, not by prompt.

Knowledge graph agent: nodes and edges in Postgres from the tickets and articles, traversal up to two hops. Vector search finds similar text, the graph answers relationship questions with the chain: INC-1042 reports VPN roaming drop, caused by client older than 5.4, fixed by restart and MFA, affects remote workers. Seed with npx tsx --env-file=.env src/mastra/graph/seed-graph.ts.

Retrieval evals: eight cases naming the document that must come back, recall@4 and MRR measured separately from answer quality. Hybrid search scored recall@4 8/8, MRR 0.875. A rerank boosting exact keyword matches in titles moved MRR to 0.938, printer article rank 2 to rank 1. Run npx tsx --env-file=.env src/mastra/evals/retrieval-evals.ts.

GitHub triage agent: real open issues from any public repo through the GitHub API, grouped and ranked with reasons. First run on mastra-ai/mastra ranked three untriaged bugs first and caught two bugs missing their bug label.
