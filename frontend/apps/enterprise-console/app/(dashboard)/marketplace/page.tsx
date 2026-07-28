import { WorkflowMarketplace } from "../../features/marketplace/WorkflowMarketplace";
import { getPlatformSnapshot } from "../../services/platform-api";

export default async function MarketplacePage() {
  const snapshot = await getPlatformSnapshot();
  return <WorkflowMarketplace snapshot={snapshot} />;
}
