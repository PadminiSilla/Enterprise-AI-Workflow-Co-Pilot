import { getQueue } from './queue';
import { randomUUID } from 'node:crypto';
import type { AgentMessage } from './types';

type Handler = (msg: AgentMessage) => Promise<void> | void;

class AgentRegistry {
  private handlers = new Map<string, Handler>();

  register(name: string, handler: Handler) {
    this.handlers.set(name, handler);
  }

  async send(to: string, message: Partial<AgentMessage>) {
    const msg: AgentMessage = {
      id: message.id || randomUUID(),
      from: message.from || 'system',
      to,
      type: message.type || 'message',
      payload: message.payload,
      timestamp: new Date().toISOString(),
    } as AgentMessage;

    // enqueue to BullMQ for reliability
    const q = getQueue(`agent:${to}`);
    await q.add('message', msg, { attempts: 5, backoff: { type: 'exponential', delay: 1000 } });
  }

  list() {
    return Array.from(this.handlers.keys());
  }
}

export const agentRegistry = new AgentRegistry();
