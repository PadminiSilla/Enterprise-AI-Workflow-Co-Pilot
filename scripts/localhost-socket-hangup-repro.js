const http = require('http');

const PORT = 3000;
let resetInjected = false;

function request(url) {
  return new Promise((resolve) => {
    const started = Date.now();
    const req = http.get(url, { timeout: 5000 }, (res) => {
      res.resume();
      res.on('end', () => resolve({
        url,
        ok: true,
        status: res.statusCode,
        elapsedMs: Date.now() - started,
      }));
    });
    req.on('timeout', () => req.destroy(new Error('timeout')));
    req.on('error', (error) => resolve({
      url,
      ok: false,
      error: error.message,
      elapsedMs: Date.now() - started,
    }));
  });
}

const server = http.createServer((req, res) => {
  if (!resetInjected && req.headers.host === `localhost:${PORT}`) {
    resetInjected = true;
    req.socket.destroy();
    return;
  }

  res.writeHead(200, { 'content-type': 'text/plain' });
  res.end('ok');
});

server.listen(PORT, '0.0.0.0', async () => {
  const listenAddress = server.address();
  const localhost = await request(`http://localhost:${PORT}`);
  const ipv4 = await request(`http://127.0.0.1:${PORT}`);
  const localhostRetry = await request(`http://localhost:${PORT}`);

  const result = {
    scenario: 'single localhost socket reset while listener remains available',
    listenAddress,
    checks: { localhost, ipv4, localhostRetry },
    reproduced: !localhost.ok
      && localhost.error === 'socket hang up'
      && ipv4.ok
      && ipv4.status === 200
      && localhostRetry.ok
      && localhostRetry.status === 200,
  };

  console.log(JSON.stringify(result, null, 2));
  server.close(() => process.exit(result.reproduced ? 0 : 1));
});

server.on('error', (error) => {
  console.error(error.stack || error.message);
  process.exit(1);
});
