import { MemorySearch } from "../../features/memory/MemorySearch";
import { getPlatformSnapshot } from "../../services/platform-api";

export default async function MemoryPage() {
  const snapshot = await getPlatformSnapshot();
  return <MemorySearch snapshot={snapshot} />;
}
