export async function collectSseEvents(
  url: string,
  options: { headers?: Record<string, string>; body?: unknown } = {},
  timeoutMs = 30000
) {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...options.headers },
    body: options.body === undefined ? undefined : JSON.stringify(options.body)
  });
  if (!response.ok || !response.body) {
    throw new Error(`SSE request failed with ${response.status}`);
  }

  const events: Array<{ event: string; data: any }> = [];
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  const deadline = Date.now() + timeoutMs;
  let buffer = '';

  while (Date.now() < deadline) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const frames = buffer.split('\n\n');
    buffer = frames.pop() ?? '';
    for (const frame of frames) {
      const event = frame
        .split('\n')
        .find((line) => line.startsWith('event:'))
        ?.replace('event:', '')
        .trim();
      const data = frame
        .split('\n')
        .find((line) => line.startsWith('data:'))
        ?.replace('data:', '')
        .trim();
      if (event && data) {
        events.push({ event, data: JSON.parse(data) });
        if (event === 'done') {
          await reader.cancel();
          return events;
        }
      }
    }
  }

  return events;
}
