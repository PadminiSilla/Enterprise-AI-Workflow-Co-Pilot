import { createWorker } from '@enterprise-copilot/shared/agents/queue';
import { streamChatCompletion } from '@enterprise-copilot/shared/openai/openaiClient';
import { appendMemory } from '@enterprise-copilot/shared/memory/redisMemory';
import IORedis from 'ioredis';

const pub = new IORedis(process.env.REDIS_URL || 'redis://redis:6379');

createWorker('agent:research', async (job: any) => {
  const { workflowId, jobId, input, tenantId, ownerId, correlationId } = job.data || {};
  // validate tenant/owner context
  if (!tenantId || !ownerId) {
    await pub.publish(`workflow:${jobId}:events`, JSON.stringify({ type: 'agent.failed', agent: 'research-agent', reason: 'missing_tenant_or_owner' }));
    throw new Error('missing_tenant_or_owner');
  }
  await pub.publish(`workflow:${jobId}:events`, JSON.stringify({ type: 'agent.started', agent: 'research-agent', jobId, correlationId }));

  const prompt = input?.prompt || 'Perform research';
  const stream = await streamChatCompletion(prompt);
  for await (const chunk of stream) {
    await pub.publish(`workflow:${jobId}:events`, JSON.stringify({ type: 'progress', chunk }));
  }

  const result = { summary: 'research complete' };
  // persist memory
  await appendMemory(`workflow:${workflowId}:memory`, { jobId, result, timestamp: new Date().toISOString(), tenantId, ownerId });
  await pub.publish(`workflow:${jobId}:events`, JSON.stringify({ type: 'agent.completed', agent: 'research-agent', result, correlationId }));
  return result;
});
