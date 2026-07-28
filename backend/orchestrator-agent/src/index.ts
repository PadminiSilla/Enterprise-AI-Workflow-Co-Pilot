import express from 'express';
import bodyParser from 'body-parser';
import { getQueue, defaultJobOptions } from '@enterprise-copilot/shared/agents/queue';
import IORedis from 'ioredis';
import { v4 as uuidv4 } from 'uuid';
import prisma from '@enterprise-copilot/shared/db/prismaClient';
import { initTelemetry, getMetricsRegistry, createHistogram } from '@enterprise-copilot/shared/telemetry';
import { requireTenantInContext, requireOwnerInContext } from '@enterprise-copilot/shared/auth/authorization';
import { auditEvent } from '@enterprise-copilot/shared/auth/audit';
import { requireInternal } from '@enterprise-copilot/shared/auth/middleware';

const app = express();
app.use(bodyParser.json() as express.RequestHandler);

const pub = new IORedis(process.env.REDIS_URL || 'redis://redis:6379');

const workflowDuration = createHistogram('workflow_duration_seconds', 'Workflow execution duration seconds', ['workflowId']);

app.post('/api/v1/workflows/execute', requireInternal, async (req, res) => {
  const { workflowId, input, context } = req.body;
  if (!workflowId) return res.status(400).json({ error: 'workflowId required' });

  const jobId = uuidv4();
  const tenantId = req.header('x-tenant-id') || (context && context.tenantId) || null;
  const ownerId = req.header('x-user-id') || (context && context.userId) || null;
  const rolesHeader = req.header('x-user-roles') || '';
  const roles = rolesHeader.split(',').map((s) => s.trim()).filter(Boolean);

  // enforce tenant/owner presence
  try {
    requireTenantInContext({ tenantId });
    requireOwnerInContext({ ownerId });
  } catch (err: any) {
    await auditEvent('workflow.create.denied', { reason: err.message, tenantId, ownerId, path: req.path });
    return res.status(403).json({ error: err.message });
  }

  // persist workflow run with tenant and owner for authorization/audit
  const run = await (prisma as any).workflowRun.create({
    data: { workflowId, input: input || {}, status: 'queued', tenantId, ownerId },
  });
  // audit
  await auditEvent('workflow.create', { runId: run.id, workflowId, tenantId, ownerId, correlationId: jobId });

  const q = getQueue('workflow:orchestrator');
  const jobData = { workflowTemplateId: workflowId, input, jobId, runId: run.id, context, tenantId, ownerId, roles, correlationId: jobId };
  await q.add('execute', jobData, defaultJobOptions());

  await pub.publish(`workflow:${jobId}:events`, JSON.stringify({ type: 'workflow.started', jobId, workflowId, runId: run.id, timestamp: new Date().toISOString() }));

  res.json({ jobId, runId: run.id });
});

app.get('/api/v1/workflows/:runId/status', async (req, res) => {
  const { runId } = req.params;
  const run = await (prisma as any).workflowRun.findUnique({ where: { id: runId } });
  if (!run) return res.status(404).json({ error: 'not found' });
  // authorization: ensure tenant and owner access
  const tenantHeader = req.header('x-tenant-id');
  const userId = req.header('x-user-id');
  const rolesHeader = req.header('x-user-roles') || '';
  const roles = rolesHeader.split(',').map((s) => s.trim()).filter(Boolean);
  if (run.tenantId && tenantHeader && run.tenantId !== tenantHeader) return res.status(403).json({ error: 'tenant_mismatch' });
  if (run.ownerId && userId && run.ownerId !== userId && !roles.includes('admin') && !roles.includes('manager')) return res.status(403).json({ error: 'forbidden' });

  res.json({ runId: run.id, status: run.status, updatedAt: run.updatedAt });
});

app.get('/api/v1/workflows/:jobId/stream', requireInternal, async (req, res) => {
  const { jobId } = req.params;
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');

  const sub = new IORedis(process.env.REDIS_URL || 'redis://redis:6379');
  await sub.subscribe(`workflow:${jobId}:events`);
  sub.on('message', (_, message) => {
    res.write(`data: ${message}\n\n`);
  });

  req.on('close', () => {
    sub.disconnect();
  });
});

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'orchestrator-agent' });
});

app.get('/metrics', async (req, res) => {
  res.setHeader('Content-Type', getMetricsRegistry().contentType);
  res.end(await getMetricsRegistry().metrics());
});

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'orchestrator-agent' });
});

(async () => {
  if (process.env.OTEL_EXPORTER_OTLP_ENDPOINT) {
    await initTelemetry('orchestrator-agent');
  }

  const port = process.env.PORT || 8120;
  app.listen(port, () => console.log(`Orchestrator-agent listening on ${port}`));
})();
