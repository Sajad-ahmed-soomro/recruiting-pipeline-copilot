"use server";

import { z } from "zod";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getSupabaseServerClient } from "@/lib/supabase/server";

const CreateJobInput = z.object({
  title: z.string().trim().min(1).max(200),
  description: z.string().trim().min(1).max(20000),
});

export async function createJob(input: { title: string; description: string }) {
  const parsed = CreateJobInput.parse(input);
  const supabase = getSupabaseServerClient();

  const { data, error } = await supabase
    .from("jobs")
    .insert({ title: parsed.title, description: parsed.description })
    .select("id")
    .single();

  if (error || !data) {
    throw new Error(error?.message ?? "Failed to create job.");
  }

  redirect(`/jobs/${data.id}`);
}

const AddCandidateInput = z.object({
  jobId: z.string().uuid(),
  name: z.string().trim().min(1).max(200),
  email: z.string().trim().email().max(320).optional().or(z.literal("")),
  resumeText: z.string().trim().min(1).max(20000),
});

export async function addCandidate(input: {
  jobId: string;
  name: string;
  email?: string;
  resumeText: string;
}) {
  const parsed = AddCandidateInput.parse(input);
  const supabase = getSupabaseServerClient();

  const { error } = await supabase.from("candidates").insert({
    job_id: parsed.jobId,
    name: parsed.name,
    email: parsed.email || null,
    resume_text: parsed.resumeText,
  });

  if (error) {
    throw new Error(error.message);
  }

  revalidatePath(`/jobs/${parsed.jobId}`);
}
