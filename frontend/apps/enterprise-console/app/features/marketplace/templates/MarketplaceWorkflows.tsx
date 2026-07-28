"use client";

import { EmptyState, ProductSurface, SurfaceHeader } from "../../../components/platform/PlatformPrimitives";
import { MarketplaceSearch } from "../components/MarketplaceSearch";
import { WorkflowTemplateCard } from "../components/WorkflowTemplateCard";
import { useMarketplaceSnapshot } from "../hooks/useMarketplace";

export function MarketplaceWorkflows() {
  const { data, isLoading } = useMarketplaceSnapshot();
  if (isLoading || !data) return <EmptyState title="Loading workflows" detail="Preparing reusable workflow templates." />;
  return (
    <div className="space-y-4">
      <MarketplaceSearch />
      <ProductSurface>
        <SurfaceHeader title="Workflow Template Marketplace" eyebrow="Governed reusable automations" />
        <div className="grid gap-4 p-4 xl:grid-cols-3">
          {data.templates.map((template) => <WorkflowTemplateCard key={template.id} template={template} />)}
        </div>
      </ProductSurface>
    </div>
  );
}
