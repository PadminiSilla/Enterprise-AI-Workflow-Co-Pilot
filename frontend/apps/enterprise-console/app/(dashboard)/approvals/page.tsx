import { ApprovalCenter } from "../../features/approvals/ApprovalCenter";
import { getPlatformSnapshot } from "../../services/platform-api";

export default async function ApprovalsPage() {
  const snapshot = await getPlatformSnapshot();
  return <ApprovalCenter snapshot={snapshot} />;
}
