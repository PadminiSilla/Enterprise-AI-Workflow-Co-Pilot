import { CopilotWorkspace } from "../../../features/copilot/CopilotWorkspace";
import { getPlatformSnapshot } from "../../../services/platform-api";

export default async function CopilotWorkflowsPage() {
  const snapshot = await getPlatformSnapshot();
  return <CopilotWorkspace snapshot={snapshot} mode="workflows" />;
}
