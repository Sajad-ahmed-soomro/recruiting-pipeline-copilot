"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { PIPELINE_STAGES, STAGE_LABELS, type Candidate } from "@/lib/types";

function scoreVariant(score: number | null): "default" | "secondary" | "destructive" {
  if (score === null) return "secondary";
  if (score >= 80) return "default";
  if (score >= 60) return "secondary";
  return "destructive";
}

export function PipelineBoard({ candidates }: { candidates: Candidate[] }) {
  if (candidates.length === 0) {
    return (
      <div className="flex h-full items-center justify-center p-8 text-center text-sm text-muted-foreground">
        No candidates yet — add some from the Candidates tab.
      </div>
    );
  }

  return (
    <div className="grid h-full grid-cols-1 gap-3 p-3 sm:grid-cols-2 xl:grid-cols-5">
      {PIPELINE_STAGES.map((stage) => {
        const stageCandidates = candidates.filter((c) => c.stage === stage);
        return (
          <div key={stage} className="flex min-h-0 flex-col gap-2">
            <div className="flex items-center justify-between px-1">
              <h3 className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                {STAGE_LABELS[stage]}
              </h3>
              <span className="text-xs text-muted-foreground">{stageCandidates.length}</span>
            </div>
            <div className="flex flex-col gap-2">
              {stageCandidates.map((c) => (
                <Card key={c.id} className="gap-2 py-3">
                  <CardHeader className="px-3">
                    <CardTitle className="text-sm">{c.name}</CardTitle>
                  </CardHeader>
                  <CardContent className="flex items-center justify-between px-3">
                    {c.score !== null ? (
                      <Badge variant={scoreVariant(c.score)}>{c.score}</Badge>
                    ) : (
                      <span className="text-xs text-muted-foreground">Not screened</span>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
