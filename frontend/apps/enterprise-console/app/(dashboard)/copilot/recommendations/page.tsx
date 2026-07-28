import { CopilotWorkspace } from "../../../features/copilot/CopilotWorkspace";
import { getPlatformSnapshot } from "../../../services/platform-api";

export default async function CopilotRecommendationsPage() {
  const snapshot = await getPlatformSnapshot();
  return <CopilotWorkspace snapshot={snapshot} mode="recommendations" />;
}
