"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { createJob } from "@/app/actions";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export function CreateJobDialog() {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [isPending, startTransition] = useTransition();

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !description.trim()) return;

    startTransition(async () => {
      try {
        await createJob({ title, description });
        // createJob redirects on success; if we get here, nothing to do.
      } catch (err) {
        // redirect() throws internally as a control-flow signal — only
        // report real failures.
        if (err instanceof Error && err.message.startsWith("NEXT_REDIRECT")) {
          return;
        }
        toast.error(err instanceof Error ? err.message : "Failed to create job.");
      }
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button />}>New job</DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>Create a job</DialogTitle>
            <DialogDescription>
              The job title and description/requirements are what the agent
              screens every candidate against.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="job-title">Title</Label>
              <Input
                id="job-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Senior Backend Engineer"
                required
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="job-description">Description & requirements</Label>
              <Textarea
                id="job-description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Paste the job description, required skills, years of experience, etc."
                rows={8}
                className="max-h-64 overflow-y-auto"
                required
              />
            </div>
          </div>
          <DialogFooter>
            <Button type="submit" disabled={isPending}>
              {isPending ? "Creating…" : "Create job"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
