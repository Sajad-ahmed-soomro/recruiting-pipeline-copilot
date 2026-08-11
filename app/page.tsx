import Link from "next/link";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CreateJobDialog } from "@/components/create-job-dialog";
import type { Job } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const supabase = getSupabaseServerClient();
  const { data: jobs } = await supabase
    .from("jobs")
    .select("id, title, description, created_at")
    .order("created_at", { ascending: false });

  const jobList = (jobs ?? []) as Job[];

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-8 px-6 py-16">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Recruiting Pipeline Copilot
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Pick a job to screen candidates, manage the pipeline, and draft
            outreach with your agent.
          </p>
        </div>
        <CreateJobDialog />
      </div>

      {jobList.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center gap-2 py-16 text-center text-muted-foreground">
            <p className="font-medium text-foreground">No jobs yet</p>
            <p className="text-sm">
              Create a job to start screening candidates against it.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {jobList.map((job) => (
            <Link key={job.id} href={`/jobs/${job.id}`}>
              <Card className="h-full transition-colors hover:border-foreground/30">
                <CardHeader>
                  <CardTitle className="text-base">{job.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="line-clamp-3 text-sm text-muted-foreground">
                    {job.description}
                  </p>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
