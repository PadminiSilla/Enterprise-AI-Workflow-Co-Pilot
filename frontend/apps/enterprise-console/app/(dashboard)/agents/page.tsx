import { AgentManagementConsole } from "../../features/agents/AgentManagementConsole";
import { getPlatformSnapshot } from "../../services/platform-api";

export default async function AgentsPage() {
  const snapshot = await getPlatformSnapshot();
  return <AgentManagementConsole snapshot={snapshot} />;
}
