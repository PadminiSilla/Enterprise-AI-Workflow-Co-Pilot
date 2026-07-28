"use client";

import { EmptyState, ProductSurface, SurfaceHeader } from "../../../components/platform/PlatformPrimitives";
import { UsageAnalyticsPanel } from "../components/UsageAnalyticsPanel";
import { WorkflowTemplateCard } from "../components/WorkflowTemplateCard";
import { useMarketplaceSnapshot } from "../hooks/useMarketplace";

export function MyAssets() {
  const { data, isLoading } = useMarketplaceSnapshot();
  if (isLoading || !data) return <EmptyState title="Loading assets" detail="Preparing private and team-shared marketplace assets." />;
  return (
    <div className="space-y-4">
      <ProductSurface>
        <SurfaceHeader title="My Marketplace Assets" eyebrow="Private, enterprise, and team-shared" />
        <div className="grid gap-4 p-4 xl:grid-cols-3">
          {data.myAssets.map((template) => <WorkflowTemplateCard key={template.id} template={template} />)}
        </div>
      </ProductSurface>
      {data.myAssets[0] ? <UsageAnalyticsPanel template={data.myAssets[0]} /> : null}
    </div>
  );
}
