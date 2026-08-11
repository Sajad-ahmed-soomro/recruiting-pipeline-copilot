"use client";

import { Circle, CircleDot, CircleCheck } from "lucide-react";
import type { AgentTask } from "@/lib/types";

const STATUS_ICON = {
  pending: Circle,
  in_progress: CircleDot,
  done: CircleCheck,
} as const;

const STATUS_CLASS = {
  pending: "text-muted-foreground",
  in_progress: "text-blue-500",
  done: "text-green-600",
} as const;

export function TasksPanel({ tasks }: { tasks: AgentTask[] }) {
  if (tasks.length === 0) {
    return (
      <div className="flex h-full items-center justify-center p-8 text-center text-sm text-muted-foreground">
        The agent&apos;s plan for this job shows up here once it starts working.
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2 p-3">
      {tasks.map((task) => {
        const Icon = STATUS_ICON[task.status];
        return (
          <div
            key={task.id}
            className="flex items-start gap-2 rounded-md border px-3 py-2 text-sm"
          >
            <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${STATUS_CLASS[task.status]}`} />
            <span className={task.status === "done" ? "text-muted-foreground line-through" : ""}>
              {task.description}
            </span>
          </div>
        );
      })}
    </div>
  );
}
