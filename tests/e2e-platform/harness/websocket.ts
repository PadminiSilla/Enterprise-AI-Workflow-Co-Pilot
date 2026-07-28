import { randomBytes, createHash } from 'crypto';
import { Socket } from 'net';

export function connectWebSocket(url: string, headers: Record<string, string>) {
  const messages: any[] = [];
  const target = new URL(url);
  const socket = new Socket();
  const key = randomBytes(16).toString('base64');
  let opened = false;
  let handshakeBuffer = Buffer.alloc(0);
  let frameBuffer = Buffer.alloc(0);
  const openCallbacks: Array<() => void> = [];
  const messageCallbacks = new Set<(message: any) => void>();

  socket.connect(Number(target.port), target.hostname, () => {
    const requestHeaders = [
      `GET ${target.pathname}${target.search} HTTP/1.1`,
      `Host: ${target.host}`,
      'Upgrade: websocket',
      'Connection: Upgrade',
      `Sec-WebSocket-Key: ${key}`,
      'Sec-WebSocket-Version: 13',
      ...Object.entries(headers).map(([name, value]) => `${name}: ${value}`),
      '',
      ''
    ];
    socket.write(requestHeaders.join('\r\n'));
  });

  socket.on('data', (chunk) => {
    if (!opened) {
      handshakeBuffer = Buffer.concat([handshakeBuffer, chunk]);
      const splitAt = handshakeBuffer.indexOf('\r\n\r\n');
      if (splitAt === -1) return;
      const responseHead = handshakeBuffer.subarray(0, splitAt).toString('utf8');
      if (!responseHead.startsWith('HTTP/1.1 101')) {
        socket.destroy(new Error(`WebSocket upgrade failed: ${responseHead}`));
        return;
      }
      const expectedAccept = createHash('sha1')
        .update(`${key}258EAFA5-E914-47DA-95CA-C5AB0DC85B11`)
        .digest('base64');
      if (!responseHead.toLowerCase().includes(`sec-websocket-accept: ${expectedAccept}`.toLowerCase())) {
        socket.destroy(new Error('WebSocket upgrade returned an invalid accept key'));
        return;
      }
      opened = true;
      frameBuffer = handshakeBuffer.subarray(splitAt + 4);
      openCallbacks.splice(0).forEach((callback) => callback());
    } else {
      frameBuffer = Buffer.concat([frameBuffer, chunk]);
    }
    for (const message of drainFrames()) {
      messages.push(message);
      messageCallbacks.forEach((callback) => callback(message));
    }
  });

  return {
    socket,
    messages,
    waitOpen: () =>
      new Promise<void>((resolve, reject) => {
        if (opened) return resolve();
        openCallbacks.push(resolve);
        socket.once('error', reject);
      }),
    waitFor: (predicate: (message: any) => boolean, timeoutMs = 15000) =>
      new Promise<any>((resolve, reject) => {
        const timeout = setTimeout(() => {
          cleanup();
          reject(new Error('Timed out waiting for websocket message'));
        }, timeoutMs);
        const onMessage = (message: any) => {
          if (predicate(message)) {
            cleanup();
            resolve(message);
          }
        };
        const cleanup = () => {
          clearTimeout(timeout);
          messageCallbacks.delete(onMessage);
        };
        messageCallbacks.add(onMessage);
      }),
    close: () => socket.end(encodeFrame(Buffer.alloc(0), 0x8))
  };

  function drainFrames() {
    const parsed: any[] = [];
    while (frameBuffer.length >= 2) {
      const first = frameBuffer[0];
      const second = frameBuffer[1];
      let offset = 2;
      let length = second & 0x7f;
      if (length === 126) {
        if (frameBuffer.length < 4) break;
        length = frameBuffer.readUInt16BE(2);
        offset = 4;
      }
      if (frameBuffer.length < offset + length) break;
      const opcode = first & 0x0f;
      const payload = frameBuffer.subarray(offset, offset + length);
      frameBuffer = frameBuffer.subarray(offset + length);
      if (opcode === 0x1) parsed.push(JSON.parse(payload.toString('utf8')));
    }
    return parsed;
  }
}

function encodeFrame(payload: Buffer, opcode = 0x1) {
  const mask = randomBytes(4);
  const header = payload.length < 126 ? Buffer.from([0x80 | opcode, 0x80 | payload.length]) : Buffer.alloc(4);
  if (payload.length >= 126) {
    header[0] = 0x80 | opcode;
    header[1] = 0x80 | 126;
    header.writeUInt16BE(payload.length, 2);
  }
  const masked = Buffer.alloc(payload.length);
  for (let i = 0; i < payload.length; i += 1) masked[i] = payload[i] ^ mask[i % 4];
  return Buffer.concat([header, mask, masked]);
}

export function sendJson(socket: Socket, message: unknown) {
  socket.write(encodeFrame(Buffer.from(JSON.stringify(message), 'utf8')));
}
