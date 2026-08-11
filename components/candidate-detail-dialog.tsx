"use client";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { STAGE_LABELS, type Candidate } from "@/lib/types";

export function CandidateDetailDialog({
  candidate,
  open,
  onOpenChange,
}: {
  candidate: Candidate | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-2xl">
        {candidate && (
          <>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                {candidate.name}
                <Badge variant="outline">{STAGE_LABELS[candidate.stage]}</Badge>
                {candidate.score !== null && <Badge>{candidate.score}</Badge>}
              </DialogTitle>
            </DialogHeader>

            <div className="flex flex-col gap-4 text-sm">
              {candidate.email && (
                <p className="text-muted-foreground">{candidate.email}</p>
              )}

              {candidate.score_rationale && (
                <div>
                  <h4 className="mb-1 font-medium">Screening rationale</h4>
                  <p className="whitespace-pre-wrap text-muted-foreground">
                    {candidate.score_rationale}
                  </p>
                </div>
              )}

              {candidate.outreach_draft && (
                <div>
                  <h4 className="mb-1 font-medium">Outreach draft</h4>
                  <p className="whitespace-pre-wrap rounded-md border bg-muted/40 p-3 text-muted-foreground">
                    {candidate.outreach_draft}
                  </p>
                </div>
              )}

              <Separator />

              <div>
                <h4 className="mb-1 font-medium">Resume</h4>
                <p className="whitespace-pre-wrap text-muted-foreground">
                  {candidate.resume_text}
                </p>
              </div>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
