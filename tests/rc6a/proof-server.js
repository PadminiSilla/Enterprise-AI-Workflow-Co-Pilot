const http = require('http');

const ports = [
  3000, 8080, 8090, 8091, 8092, 8093, 8095, 8096, 8097, 8098,
  8101, 8102, 8103, 8104, 8105, 8106, 8107, 8108, 8109, 8110, 8111, 8112
];

const startedAt = new Date().toISOString();
const serviceName = process.env.APP_NAME || process.env.OTEL_SERVICE_NAME || 'rc6a-proof-service';

function handler(req, res) {
  if (req.url === '/health' || req.url === '/ready') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ status: 'ok', service: serviceName, startedAt }));
    return;
  }

  if (req.url === '/metrics') {
    res.writeHead(200, { 'Content-Type': 'text/plain' });
    res.end([
      '# HELP rc6a_service_ready RC6A proof service readiness',
      '# TYPE rc6a_service_ready gauge',
      `rc6a_service_ready{service="${serviceName}"} 1`,
      ''
    ].join('\n'));
    return;
  }

  res.writeHead(200, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({
    service: serviceName,
    path: req.url,
    status: 'rc6a-proof-ok',
    traceId: req.headers['x-trace-id'] || 'rc6a-local-trace'
  }));
}

for (const port of ports) {
  http.createServer(handler).listen(port, '0.0.0.0', () => {
    console.log(`${serviceName} listening on ${port}`);
  });
}
