const { createServer } = require('http');
const { createHash, randomUUID } = require('crypto');

const events = [];
const sockets = new Set();
const server = createServer(async (request, response) => {
  const url = new URL(request.url || '/', `http://${request.headers.host}`);
  const tenantId = String(request.headers['x-tenant-id'] || 'anonymous');
  const trace = { traceId: randomUUID(), spanId: randomUUID(), service: 'mock-platform' };

  if (url.pathname === '/health') return json(response, 200, { status: 'ok' });
  if (url.pathname === '/metrics') return text(response, 'workflow_execution_total 1\norchestration_bff_stream_chunks_total 3\n');
  if (url.pathname === '/workflows/execute') {
    const body = await readJson(request);
    return json(response, 200, {
      tenantId,
      correlationId: request.headers['x-correlation-id'],
      executionId: randomUUID(),
      workflowId: body.id,
      status: 'completed',
      steps: (body.steps || []).map((step) => ({ id: step.id, status: 'completed' })),
      trace
    });
  }
  if (url.pathname === '/stream/copilot') {
    response.writeHead(200, {
      'content-type': 'text/event-stream; charset=utf-8',
      'cache-control': 'no-cache',
      connection: 'keep-alive'
    });
    for (const [event, data] of [
      ['context', { tenantId, memoryHits: 2 }],
      ['chunk', { token: 'Validated' }],
      ['chunk', { token: ' orchestration' }],
      ['done', { finishReason: 'stop', trace }]
    ]) {
      response.write(`event: ${event}\n`);
      response.write(`data: ${JSON.stringify(data)}\n\n`);
    }
    response.end();
    return;
  }
  if (url.pathname === '/marketplace/packages') return json(response, 201, { tenantId, packageId: randomUUID(), status: 'published', trace });
  if (url.pathname === '/marketplace/imports') return json(response, 200, { tenantId, importId: randomUUID(), status: 'imported', trace });
  if (url.pathname === '/events') {
    const body = await readJson(request);
    const event = { id: randomUUID(), tenantId, type: body.type, payload: body.payload, trace };
    events.push(event);
    return json(response, 202, event);
  }
  if (url.pathname === '/events/replay') return json(response, 200, { tenantId, replayed: events.filter((event) => event.tenantId === tenantId), trace });
  if (url.pathname === '/authorization/check') {
    const roles = String(request.headers['x-user-roles'] || '').split(',');
    const allowed = roles.includes('platform_admin') || roles.includes('workflow_owner');
    return json(response, allowed ? 200 : 403, { tenantId, allowed, trace });
  }
  if (url.pathname === '/memory/query') {
    return json(response, 200, {
      tenantId,
      results: [
        { id: 'mem-1', score: 0.91, text: 'Renewal risk is elevated by unresolved support tickets.' },
        { id: 'mem-2', score: 0.84, text: 'Executive sponsor requested quarterly automation roadmap.' }
      ],
      trace
    });
  }
  if (url.pathname === '/traces/validate') return json(response, 200, { tenantId, valid: true, missingSpans: [], trace });
  if (url.pathname === '/resilience/failover') {
    return json(response, 200, {
      tenantId,
      status: 'recovered',
      retries: [
        { attempt: 1, result: 'retried' },
        { attempt: 2, result: 'failed-over' },
        { attempt: 3, result: 'recovered' }
      ],
      trace
    });
  }
  if (url.pathname === '/autoscaling/status') return json(response, 200, { tenantId, desiredReplicas: 3, readyReplicas: 3, p95LatencyMs: 180, trace });
  return json(response, 404, { error: 'not_found', path: url.pathname });
});

server.on('upgrade', (request, socket, head) => {
  const key = String(request.headers['sec-websocket-key'] || '');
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
  sockets.add(socket);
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
      for (const peer of sockets) {
        if (!peer.destroyed) peer.write(encodeFrame(envelope));
      }
    }
  });
  socket.on('close', () => sockets.delete(socket));
});

server.listen(process.env.PORT || 8090, '0.0.0.0', () => {
  console.log(`mock-platform listening on ${process.env.PORT || 8090}`);
});

async function readJson(request) {
  const chunks = [];
  for await (const chunk of request) chunks.push(Buffer.from(chunk));
  const body = Buffer.concat(chunks).toString('utf8');
  return body ? JSON.parse(body) : {};
}

function json(response, status, body) {
  response.writeHead(status, { 'content-type': 'application/json' });
  response.end(JSON.stringify(body));
}

function text(response, body) {
  response.writeHead(200, { 'content-type': 'text/plain; charset=utf-8' });
  response.end(body);
}

function encodeFrame(message) {
  const payload = Buffer.from(JSON.stringify(message), 'utf8');
  if (payload.length < 126) return Buffer.concat([Buffer.from([0x81, payload.length]), payload]);
  const header = Buffer.alloc(4);
  header[0] = 0x81;
  header[1] = 126;
  header.writeUInt16BE(payload.length, 2);
  return Buffer.concat([header, payload]);
}

function drainFrames(buffer) {
  const messages = [];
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
