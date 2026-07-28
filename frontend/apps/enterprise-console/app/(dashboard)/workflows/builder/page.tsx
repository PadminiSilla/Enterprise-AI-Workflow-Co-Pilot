import { VisualWorkflowBuilder } from "../../../features/workflow-builder/VisualWorkflowBuilder";
import { getPlatformSnapshot } from "../../../services/platform-api";

export default async function WorkflowBuilderPage() {
  const snapshot = await getPlatformSnapshot();
  return <VisualWorkflowBuilder snapshot={snapshot} />;
}
