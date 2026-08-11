import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { HumanMessage, SystemMessage } from "@langchain/core/messages";
import { z } from "zod";
import { SCREENING_SUBAGENT_PROMPT } from "./prompts";
import { SCREENING_MODEL } from "./models";

const ScreeningResult = z.object({
  score: z.number().int().min(0).max(100).describe("Overall match score, 0-100."),
  rationale: z
    .string()
    .describe("2-4 sentence rationale citing specific resume evidence."),
});

export type ScreeningResult = z.infer<typeof ScreeningResult>;

/**
 * A tightly-scoped sub-agent call: it sees only the job description and one
 * resume, never the recruiter's chat history or other candidates. This keeps
 * the main agent's context small (it gets back a score + rationale, not a
 * resume dump) and stops one candidate's resume from leaking into another's
 * evaluation.
 */
export async function screenCandidateWithSubAgent(params: {
  jobTitle: string;
  jobDescription: string;
  candidateName: string;
  resumeText: string;
}): Promise<ScreeningResult> {
  const model = new ChatGoogleGenerativeAI({
    model: SCREENING_MODEL,
    temperature: 0,
  }).withStructuredOutput(ScreeningResult, { name: "screening_result" });

  const result = await model.invoke([
    new SystemMessage(SCREENING_SUBAGENT_PROMPT),
    new HumanMessage(
      `Job title: ${params.jobTitle}\n\nJob description:\n${params.jobDescription}\n\n---\n\nCandidate: ${params.candidateName}\n\nResume:\n${params.resumeText}`
    ),
  ]);

  return result;
}
