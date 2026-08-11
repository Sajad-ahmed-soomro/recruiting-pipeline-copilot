import { NextRequest, NextResponse } from "next/server";
import { AIMessage, HumanMessage, type BaseMessage } from "@langchain/core/messages";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import { buildAgentGraph } from "@/lib/agent/graph";
import type { ChatRole } from "@/lib/types";

export const maxDuration = 60;

const HISTORY_LIMIT = 30;

export async function POST(request: NextRequest) {
  let body: { jobId?: string; message?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const jobId = body.jobId?.trim();
  const message = body.message?.trim();
  if (!jobId || !message) {
    return NextResponse.json(
      { error: "jobId and message are required." },
      { status: 400 }
    );
  }

  const supabase = getSupabaseServerClient();

  const { data: job, error: jobError } = await supabase
    .from("jobs")
    .select("id")
    .eq("id", jobId)
    .single();
  if (jobError || !job) {
    return NextResponse.json({ error: "Job not found." }, { status: 404 });
  }

  const { data: historyRows, error: historyError } = await supabase
    .from("messages")
    .select("role, content, created_at")
    .eq("job_id", jobId)
    .order("created_at", { ascending: false })
    .limit(HISTORY_LIMIT);
  if (historyError) {
    return NextResponse.json({ error: historyError.message }, { status: 500 });
  }

  const history: BaseMessage[] = (historyRows ?? [])
    .slice()
    .reverse()
    .map((row) =>
      (row.role as ChatRole) === "user"
        ? new HumanMessage(row.content as string)
        : new AIMessage(row.content as string)
    );

  const { error: insertUserError } = await supabase
    .from("messages")
    .insert({ job_id: jobId, role: "user", content: message });
  if (insertUserError) {
    return NextResponse.json({ error: insertUserError.message }, { status: 500 });
  }

  try {
    const graph = buildAgentGraph({ jobId, supabase });
    const result = await graph.invoke(
      { messages: [...history, new HumanMessage(message)] },
      { recursionLimit: 25 }
    );

    const lastMessage = result.messages[result.messages.length - 1];
    const reply =
      typeof lastMessage?.content === "string"
        ? lastMessage.content
        : JSON.stringify(lastMessage?.content ?? "");

    const { error: insertReplyError } = await supabase
      .from("messages")
      .insert({ job_id: jobId, role: "assistant", content: reply });
    if (insertReplyError) {
      return NextResponse.json({ error: insertReplyError.message }, { status: 500 });
    }

    return NextResponse.json({ reply });
  } catch (err) {
    console.error("agent run failed", err);
    const message = err instanceof Error ? err.message : "Agent run failed.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
