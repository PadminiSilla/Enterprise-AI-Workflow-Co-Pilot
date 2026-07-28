import { TemplateDetail } from "../../../../features/marketplace/templates/TemplateDetail";

export default async function MarketplaceTemplatePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <TemplateDetail id={id} />;
}
