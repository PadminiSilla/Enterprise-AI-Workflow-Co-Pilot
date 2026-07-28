import type { AgentMetadata } from "../types/agent";

export class CapabilityResolver {
  match(agents: AgentMetadata[], capability: string, fallbackCapabilities: string[] = []): AgentMetadata[] {
    const capabilities = [capability, ...fallbackCapabilities];
    return agents.filter((agent) => capabilities.some((candidate) => agent.capabilities.includes(candidate)));
  }
}
