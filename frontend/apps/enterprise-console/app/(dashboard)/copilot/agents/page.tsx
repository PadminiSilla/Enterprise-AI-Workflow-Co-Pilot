import { CopilotWorkspace } from "../../../features/copilot/CopilotWorkspace";
import { getPlatformSnapshot } from "../../../services/platform-api";

export default async function CopilotAgentsPage() {
  const snapshot = await getPlatformSnapshot();
  return <CopilotWorkspace snapshot={snapshot} mode="agents" />;
}
