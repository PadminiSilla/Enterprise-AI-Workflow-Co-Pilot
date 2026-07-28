"use client";

import { EmptyState } from "../../../components/platform/PlatformPrimitives";
import { DependencyVisualizer } from "../components/DependencyVisualizer";
import { TemplatePreview } from "../components/TemplatePreview";
import { TemplateVersionViewer } from "../components/TemplateVersionViewer";
import { UsageAnalyticsPanel } from "../components/UsageAnalyticsPanel";
import { WorkflowImporter } from "../components/WorkflowImporter";
import { useMarketplaceTemplate } from "../hooks/useMarketplace";

export function TemplateDetail({ id }: { id: string }) {
  const { data: template, isLoading } = useMarketplaceTemplate(id);
  if (isLoading || !template) return <EmptyState title="Loading template" detail="Preparing template preview, dependency graph, versions, reviews, and analytics." />;
  return (
    <div className="grid gap-4 xl:grid-cols-[1fr_360px]">
      <div className="space-y-4">
        <TemplatePreview template={template} />
        <DependencyVisualizer dependencies={template.dependencies} />
        <TemplateVersionViewer versions={template.versions} />
        <UsageAnalyticsPanel template={template} />
      </div>
      <WorkflowImporter templateId={template.id} />
    </div>
  );
}
