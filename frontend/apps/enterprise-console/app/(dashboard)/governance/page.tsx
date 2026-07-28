import { GovernanceDashboard } from "../../features/governance/GovernanceDashboard";
import { getPlatformSnapshot } from "../../services/platform-api";

export default async function GovernancePage() {
  const snapshot = await getPlatformSnapshot();
  return <GovernanceDashboard snapshot={snapshot} />;
}
