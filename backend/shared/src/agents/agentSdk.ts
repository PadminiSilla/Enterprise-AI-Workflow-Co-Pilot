import { agentRegistry } from './registry';
import type { AgentMessage } from './types';

export abstract class Agent {
  constructor(public readonly id: string, public readonly name: string) {}

  abstract start(): Promise<void> | void;
  abstract stop(): Promise<void> | void;
  abstract handleMessage(message: AgentMessage): Promise<void> | void;

  protected async send(to: string, type: string, payload?: any) {
    await agentRegistry.send(to, { from: this.name, type, payload });
  }
}

export { agentRegistry };
