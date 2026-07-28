import { createWorker } from '@enterprise-copilot/shared/agents/queue';
import { streamChatCompletion } from '@enterprise-copilot/shared/openai/openaiClient';
import { appendMemory } from '@enterprise-copilot/shared/memory/redisMemory';
import { initTelemetry, createHistogram } from '@enterprise-copilot/shared/telemetry';
import prisma from '@enterprise-copilot/shared/db/prismaClient';
import { auditEvent } from '@enterprise-copilot/shared/auth/audit';

void initTelemetry('planning-agent');

const execDuration = createHistogram('agent_execution_seconds', 'Agent execution duration', ['agent']);

createWorker('agent:planning', async (job: any) => {
  const start = Date.now();
  const { workflowId, jobId, input, runId, context, tenantId, ownerId, correlationId } = job.data || {};
  if (!tenantId || !ownerId) {
    throw new Error('missing_tenant_or_owner');
  }
  await auditEvent('agent.started', { agent: 'planning-agent', jobId, workflowId, tenantId, ownerId, correlationId });

  // RBAC check (simple)
  if (context && context.roles && !context.roles.includes('planner')) {
    await auditEvent('agent.rbac.denied', { agent: 'planning-agent', jobId, reason: 'missing planner role', workflowId, tenantId, ownerId });
    throw new Error('RBAC: planner role required');
  }

  const prompt = `Create a plan for: ${JSON.stringify(input)}`;
  const stream = await streamChatCompletion(prompt);
  let accumulated = '';
  for await (const chunk of stream) {
    accumulated += chunk;
    await appendMemory(`workflow:${workflowId}:planning`, { jobId, chunk, tenantId, ownerId });
  }

  // persist step result
  await (prisma as any).workflowStep.create({ data: { runId, name: 'planning', agent: 'planning-agent', status: 'completed', output: { plan: accumulated } } });

  execDuration.labels('planning-agent').observe((Date.now() - start) / 1000);
  await auditEvent('agent.completed', { agent: 'planning-agent', jobId, workflowId, tenantId, ownerId, correlationId });
  return { plan: accumulated };
});
