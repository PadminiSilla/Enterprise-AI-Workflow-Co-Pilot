"use client";

import { EmptyState, ProductSurface, SurfaceHeader } from "../../../components/platform/PlatformPrimitives";
import { AgentPackageCard } from "../components/AgentPackageCard";
import { useMarketplaceSnapshot } from "../hooks/useMarketplace";

export function MarketplaceAgents() {
  const { data, isLoading } = useMarketplaceSnapshot();
  if (isLoading || !data) return <EmptyState title="Loading agents" detail="Preparing AI agent packages." />;
  return (
    <ProductSurface>
      <SurfaceHeader title="AI Agent Marketplace" eyebrow="Installable agent packages" />
      <div className="grid gap-4 p-4 xl:grid-cols-3">
        {data.agents.map((agent) => <AgentPackageCard key={agent.packageId} agent={agent} />)}
      </div>
    </ProductSurface>
  );
}
