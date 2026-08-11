"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { AddCandidateDialog } from "@/components/add-candidate-dialog";
import { CandidateDetailDialog } from "@/components/candidate-detail-dialog";
import { STAGE_LABELS, type Candidate } from "@/lib/types";

export function CandidatesTable({
  jobId,
  candidates,
}: {
  jobId: string;
  candidates: Candidate[];
}) {
  const [selected, setSelected] = useState<Candidate | null>(null);

  return (
    <div className="flex h-full flex-col gap-3 p-3">
      <div className="flex justify-end">
        <AddCandidateDialog jobId={jobId} />
      </div>

      {candidates.length === 0 ? (
        <div className="flex flex-1 items-center justify-center text-center text-sm text-muted-foreground">
          No candidates yet.
        </div>
      ) : (
        <div className="overflow-hidden rounded-md border">
          <table className="w-full text-sm">
            <thead className="bg-muted/50 text-left text-xs uppercase text-muted-foreground">
              <tr>
                <th className="px-3 py-2 font-medium">Name</th>
                <th className="px-3 py-2 font-medium">Stage</th>
                <th className="px-3 py-2 font-medium">Score</th>
              </tr>
            </thead>
            <tbody>
              {candidates.map((c) => (
                <tr
                  key={c.id}
                  onClick={() => setSelected(c)}
                  className="cursor-pointer border-t hover:bg-accent"
                >
                  <td className="px-3 py-2">
                    <div className="font-medium">{c.name}</div>
                    {c.email && (
                      <div className="text-xs text-muted-foreground">{c.email}</div>
                    )}
                  </td>
                  <td className="px-3 py-2">
                    <Badge variant="outline">{STAGE_LABELS[c.stage]}</Badge>
                  </td>
                  <td className="px-3 py-2">{c.score ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <CandidateDetailDialog
        candidate={selected}
        open={selected !== null}
        onOpenChange={(open) => !open && setSelected(null)}
      />
    </div>
  );
}
