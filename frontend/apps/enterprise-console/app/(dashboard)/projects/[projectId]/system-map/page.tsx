"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { use, useEffect, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Button } from "../../../../components/ui/button";
import { Card } from "../../../../components/ui/card";
import { SectionHeader } from "../../../../components/SectionHeader";
import { createProjectSystemMap, getProjectDiagrams, type DiagramDetail } from "../../../../lib/api";

const Excalidraw = dynamic(
  () => import("@excalidraw/excalidraw").then((mod) => mod.Excalidraw),
  { ssr: false }
);

interface SystemMapPageProps {
  params: Promise<{
    projectId: string;
  }>;
}

export default function SystemMapPage({ params }: SystemMapPageProps) {
  const { projectId } = use(params);
  const [diagram, setDiagram] = useState<DiagramDetail | null>(null);

  const { data: diagrams, isLoading } = useQuery({
    queryKey: ["projectDiagrams", projectId],
    queryFn: () => getProjectDiagrams(projectId),
    staleTime: 10000
  });

  const mutation = useMutation({
    mutationFn: ({ prompt }: { prompt?: string }) => createProjectSystemMap(projectId, prompt),
    onSuccess: (result) => setDiagram(result)
  });

  useEffect(() => {
    if (!diagram && diagrams && diagrams.length > 0) {
      setDiagram(diagrams[0] as DiagramDetail);
    }
  }, [diagram, diagrams]);

  const diagramCount = diagrams?.length ?? 0;

  return (
    <div className="page-grid">
      <div className="flex flex-col gap-6">
        <div className="flex items-center justify-between gap-4">
          <SectionHeader title="Project system map" description={`Interactive architecture diagram for project ${projectId}.`} />
          <div className="flex items-center gap-3">
            <Link href="/projects" className="text-sm text-slate-400 hover:text-white">
              Back to projects
            </Link>
            <Button onClick={() => mutation.mutate({})} disabled={mutation.isPending}>
              {mutation.isPending ? "Generating..." : "Regenerate diagram"}
            </Button>
          </div>
        </div>

        <Card>
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm uppercase tracking-[0.3em] text-slate-500">Project ID</p>
                <p className="text-lg font-semibold text-white">{projectId}</p>
              </div>
              <p className="text-sm text-slate-400">
                {isLoading ? "Loading diagrams..." : `${diagramCount} saved diagram(s)`}
              </p>
            </div>
            {mutation.error ? (
              <div className="rounded-2xl bg-rose-950/80 p-4 text-sm text-rose-300">
                Failed to generate diagram. Try again later.
              </div>
            ) : null}
            <div className="min-h-[520px] rounded-3xl border border-white/10 bg-slate-950/90 p-4">
              {diagram ? (
                <div className="h-[760px] rounded-3xl bg-slate-950">
                  <Excalidraw initialData={diagram.scene as any} viewModeEnabled={false} />
                </div>
              ) : (
                <div className="flex min-h-[480px] flex-col items-center justify-center gap-3 text-slate-400">
                  <p className="text-lg font-semibold text-white">No diagram found yet.</p>
                  <p>Click Generate to create the first project system map.</p>
                </div>
              )}
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
