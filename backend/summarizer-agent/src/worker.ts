import { createWorker } from '@enterprise-copilot/shared/agents/queue';
import { streamChatCompletion } from '@enterprise-copilot/shared/openai/openaiClient';
import { appendMemory } from '@enterprise-copilot/shared/memory/redisMemory';
import { initTelemetry, createHistogram } from '@enterprise-copilot/shared/telemetry';
import prisma from '@enterprise-copilot/shared/db/prismaClient';
import { auditEvent } from '@enterprise-copilot/shared/auth/audit';

void initTelemetry('summarizer-agent');

const execDuration = createHistogram('agent_execution_seconds', 'Agent execution duration', ['agent']);

createWorker('agent:summarizer', async (job: any) => {
  const start = Date.now();
  const { workflowId, jobId, input, runId, context, tenantId, ownerId, correlationId } = job.data || {};
  if (!tenantId || !ownerId) throw new Error('missing_tenant_or_owner');
  await auditEvent('agent.started', { agent: 'summarizer-agent', jobId, workflowId, tenantId, ownerId, correlationId });

  const prompt = `Summarize the following findings: ${JSON.stringify(input)}`;
  const stream = await streamChatCompletion(prompt);
  let accumulated = '';
  for await (const chunk of stream) {
    accumulated += chunk;
    await appendMemory(`workflow:${workflowId}:summary`, { jobId, chunk, tenantId, ownerId });
  }

  await (prisma as any).workflowStep.create({ data: { runId, name: 'summarize', agent: 'summarizer-agent', status: 'completed', output: { summary: accumulated } } });

  execDuration.labels('summarizer-agent').observe((Date.now() - start) / 1000);
  await auditEvent('agent.completed', { agent: 'summarizer-agent', jobId, workflowId, tenantId, ownerId, correlationId });
  return { summary: accumulated };
});
