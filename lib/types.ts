export const PIPELINE_STAGES = [
  "sourced",
  "screened",
  "outreach",
  "interview",
  "rejected",
] as const;

export type PipelineStage = (typeof PIPELINE_STAGES)[number];

export const STAGE_LABELS: Record<PipelineStage, string> = {
  sourced: "Sourced",
  screened: "Screened",
  outreach: "Outreach",
  interview: "Interview",
  rejected: "Rejected",
};

export type Job = {
  id: string;
  title: string;
  description: string;
  created_at: string;
};

export type Candidate = {
  id: string;
  job_id: string;
  name: string;
  email: string | null;
  resume_text: string;
  stage: PipelineStage;
  score: number | null;
  score_rationale: string | null;
  outreach_draft: string | null;
  created_at: string;
  updated_at: string;
};

export type AgentTaskStatus = "pending" | "in_progress" | "done";

export type AgentTask = {
  id: string;
  job_id: string;
  description: string;
  status: AgentTaskStatus;
  created_at: string;
  updated_at: string;
};

export type ChatRole = "user" | "assistant";

export type ChatMessage = {
  id: string;
  job_id: string;
  role: ChatRole;
  content: string;
  created_at: string;
};
