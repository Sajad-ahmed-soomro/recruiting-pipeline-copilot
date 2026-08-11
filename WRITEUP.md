# Written Note — Recruiting Pipeline Copilot

## The problem

Recruiters screening a stack of resumes against one open role do the same three things over and over: read each resume against the job's requirements, decide who's worth a closer look, and draft a first outreach message to the ones worth pursuing. It's repetitive, it's easy to be inconsistent between candidates, and it's tedious enough that the pipeline often just doesn't get worked as promptly as it should.

This tool narrows to that one workflow: a recruiter creates a job, pastes in candidates, and tells an agent what to do in plain language — "screen everyone new," "who are my top 3," "draft outreach for anyone above 80." The agent screens against a consistent rubric, moves candidates through a pipeline (Sourced → Screened → Outreach → Interview → Rejected), and drafts (never sends) outreach — while the recruiter watches the pipeline and the agent's task list update live.

## How the harness is designed

The agent is a LangGraph.js `StateGraph`: a two-node `agent ↔ tools` loop (`lib/agent/graph.ts`) running server-side in a Next.js Route Handler, backed by Google Gemini. The "deep agent" behavior isn't a separate hardcoded step — it lives in the tools and the system prompt:

- **Visible planning**: the system prompt requires the model to call a `writeTodos` tool before any multi-step request. That list is persisted to Supabase and rendered live in a Tasks panel, so the recruiter sees the agent's plan, not just its final answer.
- **Sub-agent delegation for context isolation**: screening fans out to a separate, narrowly-scoped model call per resume (`lib/agent/screenSubAgent.ts`) that sees only that one resume and the job's rubric — never the recruiter's chat history or any other candidate. It returns a structured score + rationale. This is the actual "deep agent" pattern at work: keeping the main agent's context small and preventing one candidate's resume from contaminating another's evaluation. Multiple candidates screen in parallel.
- **Custom domain tools**, each backed by real Supabase reads/writes: `getJob`, `listCandidates`, `screenCandidates`, `updateCandidateStage`, `draftOutreachEmail`, `writeTodos`.
- **Domain knowledge baked into the prompt**: a concrete 4-part scoring rubric (skills / experience / education / trajectory), and an explicit instruction to ignore protected characteristics even when visible in a resume.
- **Live UI without response streaming**: the route runs the graph to completion and returns one reply, but because every tool writes to Supabase as it runs, the Pipeline board and Task list — subscribed via Supabase Realtime — update live *while the agent is still working*, before the chat reply even lands.

Stack: Next.js (App Router) + Tailwind + shadcn/ui, deployed on Vercel; Supabase for persistence and Realtime; LangGraph.js + Gemini for the agent.

## What it does (today)

- Create a job, paste in candidates as resume text.
- Ask the agent, in chat, to screen candidates, summarize the pipeline, move someone's stage, or draft outreach.
- Watch the Pipeline (Kanban by stage) and Tasks panel update live as the agent works.
- Click any candidate to see their full resume, score rationale, and outreach draft.

## How long it took

[Fill in your actual time — e.g. "~X hours across a weekend": scoping the problem, building the harness/tools/graph, wiring the frontend, and the deploy/debug pass (including switching LLM providers mid-build after an Anthropic billing snag).]

## What I'd build next with more time

- **PDF/file upload** for resumes instead of paste-only, with parsing.
- **Real email sending** (or at least a "copy to clipboard"/ATS-export integration) for outreach drafts, with explicit human approval before anything goes out.
- **Auth + multi-tenant RLS** — this is currently a single-tenant demo with permissive Supabase policies; real usage needs per-recruiter/org isolation.
- **Streaming chat responses** with visible tool-call activity inline in the transcript (today the live feedback comes from the Pipeline/Tasks panels via Realtime, not the chat stream itself).
- **A/B-able rubric editing** — let a recruiter tune the scoring rubric per job instead of it living only in the system prompt.
- **Automated tests** around the tools and graph — none exist yet given the timebox.
