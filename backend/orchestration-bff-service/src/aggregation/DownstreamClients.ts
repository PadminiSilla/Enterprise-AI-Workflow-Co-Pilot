import { config } from "../config";
import { ServiceClient } from "../utils/ServiceClient";

export type DownstreamClients = {
  runtime: ServiceClient;
  eventBus: ServiceClient;
  agents: ServiceClient;
  authorization: ServiceClient;
  memory: ServiceClient;
  planning: ServiceClient;
  collaboration: ServiceClient;
  marketplace: ServiceClient;
};

export function createDownstreamClients(): DownstreamClients {
  return {
    runtime: new ServiceClient(config.WORKFLOW_RUNTIME_URL, "workflow-runtime-engine"),
    eventBus: new ServiceClient(config.EVENT_BUS_URL, "universal-event-bus-service"),
    agents: new ServiceClient(config.AGENT_REGISTRY_URL, "agent-registry-service"),
    authorization: new ServiceClient(config.AUTHORIZATION_URL, "authorization-service"),
    memory: new ServiceClient(config.MEMORY_GRAPH_URL, "ai-memory-knowledge-graph-service"),
    planning: new ServiceClient(config.PLANNING_OPTIMIZATION_URL, "autonomous-planning-optimization-engine"),
    collaboration: new ServiceClient(config.COLLABORATION_URL, "collaboration-service"),
    marketplace: new ServiceClient(config.MARKETPLACE_URL, "marketplace-service")
  };
}
