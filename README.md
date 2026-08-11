# Recruiting Pipeline Copilot

A Deep Agent harness for one recruiting workflow: screen candidates against a job, keep a pipeline organized, and draft outreach — built for the Z360 take-home challenge.

## Stack

- **Frontend**: Next.js (App Router) + Tailwind + shadcn/ui, deployed on Vercel.
- **Backend/persistence**: Supabase (Postgres + Realtime). No auth — single-tenant demo (see Limitations).
- **Agent**: LangGraph.js (`@langchain/langgraph`) running server-side in a Next.js Route Handler, powered by Google Gemini (`gemini-3.5-flash-lite` for both the main agent and the screening sub-agent — see `lib/agent/models.ts`. `gemini-2.5-flash` was the initial choice but its free tier caps out at 5 requests/minute, too tight for a multi-step agent turn). LangGraph is provider-agnostic; swapping to Anthropic/OpenAI is a one-file change (swap the chat model class in `graph.ts`, `screenSubAgent.ts`, `tools.ts`).

## How the harness works

The agent is a two-node LangGraph loop (`lib/agent/graph.ts`): `agent` (Gemini, bound to tools) ↔ `tools`, looping until the model stops requesting tool calls. The "deep agent" behavior lives in the tools and system prompt rather than as separate hardcoded graph nodes:

- **Visible planning**: the system prompt (`lib/agent/prompts.ts`) requires the model to call `writeTodos` before any multi-step request. That list is persisted to Supabase (`agent_tasks`) and rendered live in the Tasks panel.
- **Sub-agent delegation**: `screenCandidates` fans out to `lib/agent/screenSubAgent.ts` — a separate, tightly-scoped model call per resume that sees only that one resume and the job rubric (never the recruiter's chat history or other candidates), and returns a structured `{ score, rationale }`. This keeps the main agent's context small and stops one candidate's resume from leaking into another's evaluation. Multiple candidates screen in parallel.
- **Custom domain tools** (`lib/agent/tools.ts`): `getJob`, `listCandidates`, `screenCandidates`, `updateCandidateStage`, `draftOutreachEmail`, `writeTodos` — each backed by real Supabase reads/writes, not simulated.
- **Domain knowledge**: a concrete scoring rubric (skills/experience/education/trajectory) and an explicit instruction to ignore protected characteristics even when visible in a resume, baked into the system prompt.
- **Live UI without response streaming**: the `/api/agent` route runs the graph to completion and returns one JSON reply, but because tools write to Supabase as they run, the Pipeline board and Tasks panel — subscribed via Supabase Realtime — update live *while* the agent is still working, before the chat reply even arrives.

## Local setup

1. **Install dependencies** (already done if you're reading this in the built repo): `npm install`.
2. **Create a Supabase project** at [supabase.com](https://supabase.com) (free tier is fine).
3. Open the SQL Editor in the Supabase dashboard, paste the contents of `supabase/schema.sql`, and run it. This creates the four tables, enables Realtime on `candidates`/`agent_tasks`, and sets permissive read-only RLS policies.
4. In **Project Settings → API**, copy:
   - Project URL → `NEXT_PUBLIC_SUPABASE_URL`
   - `anon` `public` key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `service_role` key (keep secret) → `SUPABASE_SERVICE_ROLE_KEY`
5. Get a free Google Gemini API key from [aistudio.google.com/apikey](https://aistudio.google.com/apikey) → `GOOGLE_API_KEY`.
6. Fill in `.env.local` (see `.env.example` for the full list).
7. `npm run dev` and open `http://localhost:3000`.

## Using it

1. Create a job (title + description/requirements).
2. Add a few candidates by pasting resume text.
3. In the chat panel, try: *"Screen all new candidates against this job"* or *"Draft outreach for anyone who scored 80 or above."*
4. Watch the Pipeline and Tasks tabs update live as the agent works.

## Known limitations (by design, for a weekend-scoped build)

- No PDF/file upload — resumes are pasted as text.
- No real email sending — outreach is drafted and saved, never sent.
- No auth — this is a single-tenant demo with permissive RLS. Not suitable for multi-user production use as-is.
- No automated test suite.

See the written submission note for what's next with more time.
