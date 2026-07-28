const http = require('http');

const base = process.env.WORKSPACE_BASE_URL || 'http://localhost:8080';

function request(path, method = 'GET', body = undefined) {
  return new Promise((resolve, reject) => {
    const req = http.request(`${base}${path}`, { method, timeout: 5000, headers: { 'content-type': 'application/json' } }, (res) => {
      let raw = '';
      res.on('data', (chunk) => { raw += chunk; });
      res.on('end', () => {
        if (res.statusCode < 200 || res.statusCode >= 300) reject(new Error(`${method} ${path} failed: ${res.statusCode}`));
        else resolve(raw ? JSON.parse(raw) : {});
      });
    });
    req.on('timeout', () => req.destroy(new Error(`timeout: ${method} ${path}`)));
    req.on('error', reject);
    if (body) req.write(JSON.stringify(body));
    else if (method !== 'GET') req.write('{}');
    req.end();
  });
}

(async () => {
  const snapshot = await request('/api/v1/workspace');
  for (const field of ['organization', 'teams', 'projects', 'environments', 'members', 'auditEvents', 'apiKeys', 'serviceAccounts']) {
    if (!snapshot[field]) throw new Error(`Missing workspace field: ${field}`);
  }
  if (snapshot.teams.length < 3) throw new Error('Expected seeded teams');
  if (snapshot.projects.length < 3) throw new Error('Expected seeded projects');
  if (snapshot.environments.length < 3) throw new Error('Expected environment promotion path');

  const invited = await request('/api/v1/workspace/invitations', 'POST', { email: 'verify.member@acme.example', role: 'Developer' });
  if (!invited.members.some((member) => member.status === 'invited')) throw new Error('Invitation did not create invited member');

  const promoted = await request('/api/v1/workspace/promotions', 'POST', { projectId: 'proj-incident', from: 'staging', to: 'production' });
  if (!promoted.auditEvents.some((event) => event.action === 'environment.promotion.requested')) throw new Error('Promotion did not create audit event');

  const rotated = await request('/api/v1/workspace/api-keys/rotate', 'POST', { keyId: 'key-runtime' });
  if (!rotated.auditEvents.some((event) => event.action === 'api-key.rotated')) throw new Error('API key rotation did not create audit event');

  console.log('Workspace platform verification passed');
})();
