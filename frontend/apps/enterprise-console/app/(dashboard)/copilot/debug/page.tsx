import { CopilotWorkspace } from "../../../features/copilot/CopilotWorkspace";
import { getPlatformSnapshot } from "../../../services/platform-api";

export default async function CopilotDebugPage() {
  const snapshot = await getPlatformSnapshot();
  return <CopilotWorkspace snapshot={snapshot} mode="debug" />;
}
