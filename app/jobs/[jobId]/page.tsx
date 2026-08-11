import { notFound } from "next/navigation";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import { Workspace } from "@/components/workspace";
import type { AgentTask, Candidate, ChatMessage, Job } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function JobPage({
  params,
}: {
  params: Promise<{ jobId: string }>;
}) {
  const { jobId } = await params;
  const supabase = getSupabaseServerClient();

  const [{ data: job }, { data: candidates }, { data: tasks }, { data: messages }] =
    await Promise.all([
      supabase.from("jobs").select("*").eq("id", jobId).single(),
      supabase
        .from("candidates")
        .select("*")
        .eq("job_id", jobId)
        .order("created_at", { ascending: true }),
      supabase
        .from("agent_tasks")
        .select("*")
        .eq("job_id", jobId)
        .order("created_at", { ascending: true }),
      supabase
        .from("messages")
        .select("*")
        .eq("job_id", jobId)
        .order("created_at", { ascending: true })
        .limit(100),
    ]);

  if (!job) notFound();

  return (
    <Workspace
      job={job as Job}
      initialCandidates={(candidates ?? []) as Candidate[]}
      initialTasks={(tasks ?? []) as AgentTask[]}
      initialMessages={(messages ?? []) as ChatMessage[]}
    />
  );
}
