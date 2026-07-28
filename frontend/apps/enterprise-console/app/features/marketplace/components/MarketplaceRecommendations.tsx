import { Lightbulb } from "lucide-react";
import { ProductSurface, SurfaceHeader } from "../../../components/platform/PlatformPrimitives";
import { WorkflowTemplateCard } from "./WorkflowTemplateCard";
import type { MarketplaceTemplate } from "../types";

export function MarketplaceRecommendations({ templates }: { templates: MarketplaceTemplate[] }) {
  return (
    <ProductSurface>
      <SurfaceHeader title="Marketplace Recommendations" eyebrow="Context-aware" action={<Lightbulb className="h-5 w-5 text-amber-300" />} />
      <div className="grid gap-4 p-4 lg:grid-cols-2">
        {templates.map((template) => <WorkflowTemplateCard key={template.id} template={template} />)}
      </div>
    </ProductSurface>
  );
}
