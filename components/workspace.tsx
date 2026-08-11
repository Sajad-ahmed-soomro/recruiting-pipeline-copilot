"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { RealtimePostgresChangesPayload } from "@supabase/supabase-js";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { ChatPanel } from "@/components/chat-panel";
import { PipelineBoard } from "@/components/pipeline-board";
import { CandidatesTable } from "@/components/candidates-table";
import { TasksPanel } from "@/components/tasks-panel";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { AgentTask, Candidate, ChatMessage, Job } from "@/lib/types";

function applyRealtimeChange<T extends { id: string; created_at: string }>(
  prev: T[],
  payload: RealtimePostgresChangesPayload<T>
): T[] {
  if (payload.eventType === "INSERT") {
    const row = payload.new as T;
    if (prev.some((item) => item.id === row.id)) return prev;
    return [...prev, row].sort((a, b) => a.created_at.localeCompare(b.created_at));
  }
  if (payload.eventType === "UPDATE") {
    const row = payload.new as T;
    return prev.map((item) => (item.id === row.id ? row : item));
  }
  if (payload.eventType === "DELETE") {
    const row = payload.old as Partial<T>;
    return prev.filter((item) => item.id !== row.id);
  }
  return prev;
}

export function Workspace({
  job,
  initialCandidates,
  initialTasks,
  initialMessages,
}: {
  job: Job;
  initialCandidates: Candidate[];
  initialTasks: AgentTask[];
  initialMessages: ChatMessage[];
}) {
  const [candidates, setCandidates] = useState(initialCandidates);
  const [tasks, setTasks] = useState(initialTasks);

  useEffect(() => {
    const supabase = getSupabaseBrowserClient();
    const channel = supabase
      .channel(`job-${job.id}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "candidates", filter: `job_id=eq.${job.id}` },
        (payload: RealtimePostgresChangesPayload<Candidate>) => {
          setCandidates((prev) => applyRealtimeChange(prev, payload));
        }
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "agent_tasks", filter: `job_id=eq.${job.id}` },
        (payload: RealtimePostgresChangesPayload<AgentTask>) => {
          setTasks((prev) => applyRealtimeChange(prev, payload));
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [job.id]);

  return (
    <div className="flex h-screen flex-col overflow-hidden">
      <header className="flex shrink-0 items-center justify-between border-b px-6 py-3">
        <div>
          <Link href="/" className="text-xs text-muted-foreground hover:underline">
            ← All jobs
          </Link>
          <h1 className="text-lg font-semibold leading-tight">{job.title}</h1>
        </div>
      </header>

      <div className="grid flex-1 grid-cols-1 gap-4 overflow-hidden p-4 lg:grid-cols-2">
        <ChatPanel jobId={job.id} initialMessages={initialMessages} />

        <Tabs defaultValue="pipeline" className="flex min-h-0 flex-col overflow-hidden">
          <TabsList>
            <TabsTrigger value="pipeline">Pipeline</TabsTrigger>
            <TabsTrigger value="candidates">Candidates</TabsTrigger>
            <TabsTrigger value="tasks">
              Tasks
              {tasks.some((t) => t.status !== "done") && (
                <span className="ml-1.5 inline-block h-1.5 w-1.5 rounded-full bg-blue-500" />
              )}
            </TabsTrigger>
          </TabsList>
          <TabsContent value="pipeline" className="min-h-0 flex-1 overflow-auto">
            <PipelineBoard candidates={candidates} />
          </TabsContent>
          <TabsContent value="candidates" className="min-h-0 flex-1 overflow-auto">
            <CandidatesTable jobId={job.id} candidates={candidates} />
          </TabsContent>
          <TabsContent value="tasks" className="min-h-0 flex-1 overflow-auto">
            <TasksPanel tasks={tasks} />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
