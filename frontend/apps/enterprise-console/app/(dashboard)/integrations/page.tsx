"use client";

import { ServerCog } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { Card } from "../../components/ui/card";
import { SectionHeader } from "../../components/SectionHeader";
import { getIntegrationsData } from "../../lib/api";

export default function IntegrationsPage() {
  const { data } = useQuery({ queryKey: ["integrations"], queryFn: getIntegrationsData, staleTime: 10000 });
  const integrations = data ?? [];

  return (
    <div className="page-grid">
      <Card>
        <SectionHeader title="Integrations" description="Maintain the tenant connections powering AI workflows." />
        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          {integrations.map((integration) => (
            <div key={integration.name} className="rounded-3xl border border-white/10 bg-slate-950/90 p-6">
              <div className="flex items-center gap-3 text-slate-400">
                <ServerCog className="h-5 w-5 text-sky-400" />
                <p className="text-sm uppercase tracking-[0.3em] text-slate-500">{integration.status}</p>
              </div>
              <h3 className="mt-4 text-xl font-semibold text-white">{integration.name}</h3>
              <p className="mt-3 text-sm leading-6 text-slate-400">{integration.detail}</p>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
