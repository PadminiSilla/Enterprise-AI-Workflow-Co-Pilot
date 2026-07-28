import { createWorker } from '@enterprise-copilot/shared/agents/queue';
import { initTelemetry, createHistogram } from '@enterprise-copilot/shared/telemetry';
import prisma from '@enterprise-copilot/shared/db/prismaClient';
import { redis } from '@enterprise-copilot/shared/memory/redisMemory';
import { auditEvent } from '@enterprise-copilot/shared/auth/audit';

void initTelemetry('execution-agent');

const execDuration = createHistogram('agent_execution_seconds', 'Agent execution duration', ['agent']);

createWorker('agent:execution', async (job: any) => {
  const start = Date.now();
  const { workflowId, jobId, input, runId, context, tenantId, ownerId, correlationId } = job.data || {};
  if (!tenantId || !ownerId) {
    await auditEvent('agent.failed', { agent: 'execution-agent', jobId, reason: 'missing_tenant_or_owner' });
    throw new Error('missing_tenant_or_owner');
  }

  await auditEvent('agent.started', { agent: 'execution-agent', jobId, workflowId, tenantId, ownerId, correlationId });

  // final formatting and persistence
  const output = { formatted: `Final output for ${workflowId}` };

  await (prisma as any).workflowStep.create({ data: { runId, name: 'execute', agent: 'execution-agent', status: 'completed', output } });
  await (prisma as any).agentExecutionLog.create({ data: { runId, agent: 'execution-agent', status: 'completed', message: 'Execution finished', meta: { tenantId, ownerId, correlationId } } });

  execDuration.labels('execution-agent').observe((Date.now() - start) / 1000);
  // publish final event
  await redis.publish(`workflow:${jobId}:events`, JSON.stringify({ type: 'agent.completed', agent: 'execution-agent', output, correlationId }));
  await auditEvent('agent.completed', { agent: 'execution-agent', jobId, workflowId, tenantId, ownerId, correlationId });
  return output;
});
