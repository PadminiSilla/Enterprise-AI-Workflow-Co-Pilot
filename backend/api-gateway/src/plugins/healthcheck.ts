import type { FastifyInstance } from 'fastify';
import { createClient } from 'redis';
import { config } from '../config';
import logger from '../utils/logger';
import type { HealthCheckResponse } from '../types';

let redisClient: ReturnType<typeof createClient> | null = null;

async function checkService(url: string, timeoutMs = 5000): Promise<{ status: 'up' | 'down'; latency?: number }> {
  const startTime = Date.now();
  try {
    const response = await Promise.race([
      fetch(`${url}/health`),
      new Promise((_, reject) =>
        setTimeout(() => reject(new Error('Timeout')), timeoutMs)
      ),
    ]);
    
    if (!response || !(response as Response).ok) {
      return { status: 'down' };
    }
    
    return {
      status: 'up',
      latency: Date.now() - startTime,
    };
  } catch {
    return { status: 'down' };
  }
}

async function checkRedis(): Promise<{ status: 'up' | 'down'; latency?: number }> {
  if (!redisClient) {
    try {
      redisClient = createClient({ url: config.REDIS_URL });
      redisClient.on('error', (err) => logger.error({ error: err }, 'Redis error'));
      await redisClient.connect();
    } catch (err) {
      logger.warn({ error: err }, 'Failed to connect to Redis');
      return { status: 'down' };
    }
  }

  const startTime = Date.now();
  try {
    await redisClient.ping();
    return {
      status: 'up',
      latency: Date.now() - startTime,
    };
  } catch {
    return { status: 'down' };
  }
}

export async function registerHealthCheckPlugin(app: FastifyInstance) {
  app.get('/health', async (_request, reply) => {
    const startTime = Date.now();
    
    const [redisStatus, authStatus, workflowStatus, agentStatus] = await Promise.all([
      checkRedis(),
      checkService(config.AUTH_SERVICE_URL),
      checkService(config.WORKFLOW_SERVICE_URL),
      checkService(config.AGENT_SERVICE_URL),
    ]);

    const overallStatus =
      redisStatus.status === 'down' || 
      authStatus.status === 'down' || 
      workflowStatus.status === 'down' ||
      agentStatus.status === 'down'
        ? 'degraded'
        : 'healthy';

    const response: HealthCheckResponse = {
      status: overallStatus,
      checks: {
        redis: redisStatus,
        auth: authStatus,
        workflow: workflowStatus,
        agent: agentStatus,
      },
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
    };

    reply
      .status(overallStatus === 'healthy' ? 200 : 503)
      .send(response);
  });

  app.get('/health/ready', async (_request, reply) => {
    const redisStatus = await checkRedis();
    if (redisStatus.status === 'down') {
      return reply.status(503).send({ ready: false });
    }
    reply.send({ ready: true });
  });

  app.get('/health/live', (_request, reply) => {
    reply.send({ alive: true });
  });
}
