import { tool } from "@langchain/core/tools";
import { z } from "zod";
import type { SupabaseClient } from "@supabase/supabase-js";
import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { HumanMessage, SystemMessage } from "@langchain/core/messages";
import { screenCandidateWithSubAgent } from "./screenSubAgent";
import { AGENT_MODEL } from "./models";
import { PIPELINE_STAGES, type PipelineStage } from "../types";
import type { Database } from "../supabase/database.types";

export type ToolContext = {
  jobId: string;
  supabase: SupabaseClient<Database>;
};

const stageEnum = z.enum(PIPELINE_STAGES);

export function createTools(ctx: ToolContext) {
  const { jobId, supabase } = ctx;

  const getJob = tool(
    async () => {
      const { data, error } = await supabase
        .from("jobs")
        .select("id, title, description")
        .eq("id", jobId)
        .single();
      if (error) throw new Error(`getJob failed: ${error.message}`);
      return data;
    },
    {
      name: "getJob",
      description:
        "Fetch the current job's title and description/requirements.",
      schema: z.object({}),
    }
  );

  const listCandidates = tool(
    async (input: { stage?: PipelineStage }) => {
      let query = supabase
        .from("candidates")
        .select(
          "id, name, email, stage, score, score_rationale, outreach_draft, resume_text"
        )
        .eq("job_id", jobId)
        .order("created_at", { ascending: true });
      if (input.stage) query = query.eq("stage", input.stage);
      const { data, error } = await query;
      if (error) throw new Error(`listCandidates failed: ${error.message}`);
      // Trim resume_text so the agent's context stays small; full text is
      // only pulled in by screenCandidates, which runs in an isolated
      // sub-agent call rather than the main conversation.
      return (data ?? []).map((c) => ({
        ...c,
        resume_text:
          c.resume_text.length > 200
            ? `${c.resume_text.slice(0, 200)}…`
            : c.resume_text,
      }));
    },
    {
      name: "listCandidates",
      description:
        "List candidates for the current job, optionally filtered by pipeline stage. Resume text is truncated in this view.",
      schema: z.object({
        stage: stageEnum
          .optional()
          .describe("Filter to a single pipeline stage."),
      }),
    }
  );

  const screenCandidates = tool(
    async (input: { candidateIds: string[] }) => {
      const { data: job, error: jobError } = await supabase
        .from("jobs")
        .select("title, description")
        .eq("id", jobId)
        .single();
      if (jobError || !job)
        throw new Error(`screenCandidates: could not load job`);

      const { data: candidates, error: candError } = await supabase
        .from("candidates")
        .select("id, name, resume_text, stage")
        .in("id", input.candidateIds)
        .eq("job_id", jobId);
      if (candError) throw new Error(candError.message);
      if (!candidates || candidates.length === 0) {
        return { screened: [], message: "No matching candidates found." };
      }

      const results = await Promise.all(
        candidates.map(async (candidate) => {
          const { score, rationale } = await screenCandidateWithSubAgent({
            jobTitle: job.title,
            jobDescription: job.description,
            candidateName: candidate.name,
            resumeText: candidate.resume_text,
          });

          const nextStage = candidate.stage === "sourced" ? "screened" : candidate.stage;

          const { error: updateError } = await supabase
            .from("candidates")
            .update({
              score,
              score_rationale: rationale,
              stage: nextStage,
            })
            .eq("id", candidate.id);
          if (updateError) throw new Error(updateError.message);

          return { id: candidate.id, name: candidate.name, score, rationale };
        })
      );

      return { screened: results };
    },
    {
      name: "screenCandidates",
      description:
        "Screen one or more candidates against the job rubric using an isolated sub-agent per resume (runs in parallel). Writes score, rationale, and pipeline stage to the database. Always pass all candidate ids you want screened in a single call.",
      schema: z.object({
        candidateIds: z
          .array(z.string())
          .min(1)
          .describe("Candidate ids to screen."),
      }),
    }
  );

  const updateCandidateStage = tool(
    async (input: { candidateId: string; stage: PipelineStage }) => {
      const { error } = await supabase
        .from("candidates")
        .update({ stage: input.stage })
        .eq("id", input.candidateId)
        .eq("job_id", jobId);
      if (error) throw new Error(`updateCandidateStage failed: ${error.message}`);
      return { ok: true, candidateId: input.candidateId, stage: input.stage };
    },
    {
      name: "updateCandidateStage",
      description: "Move a single candidate to a specific pipeline stage.",
      schema: z.object({
        candidateId: z.string(),
        stage: stageEnum,
      }),
    }
  );

  const draftOutreachEmail = tool(
    async (input: { candidateId: string; tone?: string }) => {
      const [{ data: job, error: jobError }, { data: candidate, error: candError }] =
        await Promise.all([
          supabase.from("jobs").select("title, description").eq("id", jobId).single(),
          supabase
            .from("candidates")
            .select("id, name, resume_text, score, score_rationale")
            .eq("id", input.candidateId)
            .eq("job_id", jobId)
            .single(),
        ]);
      if (jobError || !job) throw new Error("draftOutreachEmail: could not load job");
      if (candError || !candidate)
        throw new Error("draftOutreachEmail: could not load candidate");

      const model = new ChatGoogleGenerativeAI({ model: AGENT_MODEL, temperature: 0.4 });
      const response = await model.invoke([
        new SystemMessage(
          "You draft short, specific recruiter outreach emails. Under 150 words. Reference 1-2 concrete details from the resume. Plain text only, no markdown. End with a low-friction call to action. Output exactly: a Subject line, a blank line, then the body — nothing else."
        ),
        new HumanMessage(
          `Job title: ${job.title}\nJob description: ${job.description}\n\nCandidate: ${candidate.name}\nResume:\n${candidate.resume_text}\n\nTone: ${input.tone ?? "warm and professional"}`
        ),
      ]);

      const draft =
        typeof response.content === "string"
          ? response.content
          : JSON.stringify(response.content);

      const { error: updateError } = await supabase
        .from("candidates")
        .update({ outreach_draft: draft })
        .eq("id", input.candidateId);
      if (updateError) throw new Error(updateError.message);

      return { ok: true, candidateId: input.candidateId, draft };
    },
    {
      name: "draftOutreachEmail",
      description:
        "Draft a personalized outreach email for one candidate and save it as a draft on their record. Never sends anything.",
      schema: z.object({
        candidateId: z.string(),
        tone: z
          .string()
          .optional()
          .describe('Optional tone hint, e.g. "warm and professional".'),
      }),
    }
  );

  const writeTodos = tool(
    async (input: {
      todos: { description: string; status: "pending" | "in_progress" | "done" }[];
    }) => {
      const { error: deleteError } = await supabase
        .from("agent_tasks")
        .delete()
        .eq("job_id", jobId);
      if (deleteError) throw new Error(deleteError.message);

      if (input.todos.length > 0) {
        const { error: insertError } = await supabase.from("agent_tasks").insert(
          input.todos.map((t) => ({
            job_id: jobId,
            description: t.description,
            status: t.status,
          }))
        );
        if (insertError) throw new Error(insertError.message);
      }

      return { ok: true, count: input.todos.length };
    },
    {
      name: "writeTodos",
      description:
        "Replace the visible task/plan list for this job with the given todos. Call this first for any multi-step request, and call it again to update statuses as you make progress.",
      schema: z.object({
        todos: z
          .array(
            z.object({
              description: z.string(),
              status: z.enum(["pending", "in_progress", "done"]),
            })
          )
          .describe("The full desired todo list, replacing the previous one."),
      }),
    }
  );

  return [
    getJob,
    listCandidates,
    screenCandidates,
    updateCandidateStage,
    draftOutreachEmail,
    writeTodos,
  ];
}
