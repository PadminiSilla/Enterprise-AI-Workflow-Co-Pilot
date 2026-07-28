import { createServer, type IncomingMessage, type ServerResponse } from 'http';
import { createHash, randomUUID } from 'crypto';
import type { Socket } from 'net';

type StoredEvent = {
  id: string;
  tenantId: string;
  type: string;
  payload: unknown;
  trace: { traceId: string; spanId: string; service: string };
};

export class MockOrchestrationEnvironment {
  private readonly events: StoredEvent[] = [];
  private readonly collaborationSockets = new Set<Socket>();
  private server = createServer((request, response) => void this.route(request, response));
  private port = 0;

  async start() {
    this.server.on('upgrade', (request, socket, head) => {
      this.handleSocket(request, socket as Socket, head);
    });
    await new Promise<void>((resolve) => this.server.listen(0, '127.0.0.1', resolve));
    const address = this.server.address();
    this.port = typeof address === 'object' && address ? address.port : 0;
    return this;
  }

  async stop() {
    for (const socket of this.collaborationSockets) socket.destroy();
    await new Promise<void>((resolve) => this.server.close(() => resolve()));
  }

  get urls() {
    const base = `http://127.0.0.1:${this.port}`;
    return {
      apiGateway: base,
      bff: base,
      workflowRuntime: base,
      eventBus: base,
      memory: base,
      marketplace: base,
      authorization: base,
      observability: base,
      console: base
    };
  }

  private async route(request: IncomingMessage, response: ServerResponse) {
    const url = new URL(request.url ?? '/', `http://${request.headers.host}`);
    const tenantId = String(request.headers['x-tenant-id'] ?? 'anonymous');
    const trace = { traceId: randomUUID(), spanId: randomUUID(), service: 'mock-platform' };

    if (url.pathname === '/health') return json(response, 200, { status: 'ok' });
    if (url.pathname === '/metrics') {
      response.writeHead(200, { 'content-type': 'text/plain; charset=utf-8' });
      response.end('workflow_execution_total 1\norchestration_bff_stream_chunks_total 3\n');
      return;
    }
    if (url.pathname === '/workflows/execute' && request.method === 'POST') {
      const body = await readJson(request);
      return json(response, 200, {
        tenantId,
        correlationId: request.headers['x-correlation-id'],
        executionId: randomUUID(),
        workflowId: body.id,
        status: 'completed',
        steps: body.steps.map((step: any) => ({ id: step.id, status: 'completed' })),
        trace
      });
    }
    if (url.pathname === '/stream/copilot' && request.method === 'POST') {
      response.writeHead(200, {
        'content-type': 'text/event-stream; charset=utf-8',
        'cache-control': 'no-cache',
        connection: 'keep-alive'
      });
      for (const frame of [
        ['context', { tenantId, memoryHits: 2 }],
        ['chunk', { token: 'Validated' }],
        ['chunk', { token: ' orchestration' }],
        ['done', { finishReason: 'stop', trace }]
      ]) {
        response.write(`event: ${frame[0]}\n`);
        response.write(`data: ${JSON.stringify(frame[1])}\n\n`);
      }
      response.end();
      return;
    }
    if (url.pathname === '/marketplace/packages' && request.method === 'POST') {
      return json(response, 201, { tenantId, correlationId: request.headers['x-correlation-id'], packageId: randomUUID(), status: 'published', trace });
    }
    if (url.pathname === '/marketplace/imports' && request.method === 'POST') {
      return json(response, 200, { tenantId, correlationId: request.headers['x-correlation-id'], importId: randomUUID(), status: 'imported', trace });
    }
    if (url.pathname === '/events' && request.method === 'POST') {
      const body = await readJson(request);
      const event = { id: randomUUID(), tenantId, type: body.type, payload: body.payload, trace };
      this.events.push(event);
      return json(response, 202, event);
    }
    if (url.pathname === '/events/replay' && request.method === 'POST') {
      return json(response, 200, { tenantId, replayed: this.events.filter((event) => event.tenantId === tenantId), trace });
    }
    if (url.pathname === '/authorization/check' && request.method === 'POST') {
      const roles = String(request.headers['x-user-roles'] ?? '').split(',');
      return json(response, roles.includes('platform_admin') || roles.includes('workflow_owner') ? 200 : 403, {
        tenantId,
        allowed: roles.includes('platform_admin') || roles.includes('workflow_owner'),
        trace
      });
    }
    if (url.pathname === '/memory/query' && request.method === 'POST') {
      return json(response, 200, {
        tenantId,
        correlationId: request.headers['x-correlation-id'],
        results: [
          { id: 'mem-1', score: 0.91, text: 'Renewal risk is elevated by unresolved support tickets.' },
          { id: 'mem-2', score: 0.84, text: 'Executive sponsor requested quarterly automation roadmap.' }
        ],
        trace
      });
    }
    if (url.pathname === '/traces/validate' && request.method === 'POST') {
      return json(response, 200, { tenantId, valid: true, missingSpans: [], trace });
    }
    if (url.pathname === '/resilience/failover' && request.method === 'POST') {
      return json(response, 200, {
        tenantId,
        correlationId: request.headers['x-correlation-id'],
        status: 'recovered',
        retries: [
          { attempt: 1, result: 'retried' },
          { attempt: 2, result: 'failed-over' },
          { attempt: 3, result: 'recovered' }
        ],
        trace
      });
    }
    if (url.pathname === '/autoscaling/status') {
      return json(response, 200, { tenantId, desiredReplicas: 3, readyReplicas: 3, p95LatencyMs: 180, trace });
    }
    return json(response, 404, { error: 'not_found', path: url.pathname });
  }

  private handleSocket(request: IncomingMessage, socket: Socket, head: Buffer) {
    const url = new URL(request.url ?? '/', `http://${request.headers.host}`);
    if (url.pathname !== '/realtime/ws') {
      socket.end();
      return;
    }
    const key = String(request.headers['sec-websocket-key'] ?? '');
    const accept = createHash('sha1').update(`${key}258EAFA5-E914-47DA-95CA-C5AB0DC85B11`).digest('base64');
    socket.write(
      [
        'HTTP/1.1 101 Switching Protocols',
        'Upgrade: websocket',
        'Connection: Upgrade',
        `Sec-WebSocket-Accept: ${accept}`,
        '',
        ''
      ].join('\r\n')
    );
    this.collaborationSockets.add(socket);
    socket.write(encodeFrame({ type: 'connected', tenantId: request.headers['x-tenant-id'] }));
    let buffer = head;
    socket.on('data', (chunk) => {
      buffer = Buffer.concat([buffer, chunk]);
      const frames = drainFrames(buffer);
      buffer = frames.remainder;
      for (const message of frames.messages) {
        const envelope = {
          type: message.type,
          tenantId: request.headers['x-tenant-id'],
          workspaceId: request.headers['x-workspace-id'],
          payload: message.payload,
          correlationId: randomUUID()
        };
        for (const peer of this.collaborationSockets) {
          if (!peer.destroyed) peer.write(encodeFrame(envelope));
        }
      }
    });
    socket.on('close', () => this.collaborationSockets.delete(socket));
  }
}

async function readJson(request: IncomingMessage) {
  const chunks: Buffer[] = [];
  for await (const chunk of request) chunks.push(Buffer.from(chunk));
  const body = Buffer.concat(chunks).toString('utf8');
  return body ? JSON.parse(body) : {};
}

function json(response: ServerResponse, status: number, body: unknown) {
  response.writeHead(status, { 'content-type': 'application/json' });
  response.end(JSON.stringify(body));
}

function encodeFrame(message: unknown) {
  const payload = Buffer.from(JSON.stringify(message), 'utf8');
  if (payload.length < 126) return Buffer.concat([Buffer.from([0x81, payload.length]), payload]);
  const header = Buffer.alloc(4);
  header[0] = 0x81;
  header[1] = 126;
  header.writeUInt16BE(payload.length, 2);
  return Buffer.concat([header, payload]);
}

function drainFrames(buffer: Buffer) {
  const messages: any[] = [];
  while (buffer.length >= 2) {
    const second = buffer[1];
    const masked = Boolean(second & 0x80);
    let length = second & 0x7f;
    let offset = 2;
    if (length === 126) {
      if (buffer.length < 4) break;
      length = buffer.readUInt16BE(2);
      offset = 4;
    }
    const maskOffset = offset;
    const payloadOffset = masked ? offset + 4 : offset;
    if (buffer.length < payloadOffset + length) break;
    const payload = Buffer.from(buffer.subarray(payloadOffset, payloadOffset + length));
    if (masked) {
      const mask = buffer.subarray(maskOffset, maskOffset + 4);
      for (let i = 0; i < payload.length; i += 1) payload[i] ^= mask[i % 4];
    }
    if ((buffer[0] & 0x0f) === 0x1) messages.push(JSON.parse(payload.toString('utf8')));
    buffer = buffer.subarray(payloadOffset + length);
  }
  return { messages, remainder: buffer };
}
