import { config } from "../config";
import logger from "../utils/logger";

export class PlatformIntegrationClients {
  async publishOptimizationEvent(event: Record<string, unknown>): Promise<void> {
    await this.post(`${config.EVENT_BUS_URL}/events`, event);
  }

  async notifyObservability(signal: Record<string, unknown>): Promise<void> {
    await this.post(`${config.OBSERVABILITY_URL}/v1/traces`, signal);
  }

  async fetchAgentRegistry(): Promise<unknown> {
    return this.get(`${config.AGENT_REGISTRY_URL}/agents`);
  }

  async fetchWorkflowRuntimeState(executionId: string): Promise<unknown> {
    return this.get(`${config.WORKFLOW_RUNTIME_URL}/execution/${executionId}`);
  }

  async queryMemoryGraph(workflowId: string): Promise<unknown> {
    return this.get(`${config.MEMORY_GRAPH_URL}/workflows/${workflowId}/context`);
  }

  private async get(url: string): Promise<unknown> {
    const response = await fetch(url);
    if (!response.ok) {
      logger.warn({ url, status: response.status }, "Platform integration GET failed");
      return undefined;
    }
    return response.json();
  }

  private async post(url: string, body: Record<string, unknown>): Promise<void> {
    const response = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body)
    });
    if (!response.ok) {
      logger.warn({ url, status: response.status }, "Platform integration POST failed");
    }
  }
}
