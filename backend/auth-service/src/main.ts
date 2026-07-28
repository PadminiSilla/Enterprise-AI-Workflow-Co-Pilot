import Fastify, { type FastifyInstance } from 'fastify';
import { randomUUID } from 'node:crypto';
import { config } from './config';
import logger from './utils/logger';
import { getPrismaClient, disconnectPrisma } from './utils/db';
import { registerErrorHandler } from './utils/errorHandler';
import { registerAuthMiddleware } from './middleware/auth';
import { registerRbacMiddleware } from './middleware/rbac';
import { registerAuthRoutes } from './routes/auth';
import { registerSecurityPlugins } from './plugins/security';
import { registerOpenApi } from './plugins/openapi';
import { closeRedisClient, getRedisClient } from './services/RedisSessionStore';
import { startTelemetry, stopTelemetry } from './telemetry';

const startTime = Date.now();

export async function buildServer() {
  const app = Fastify({
    logger: { level: config.LOG_LEVEL },
    genReqId: (request) =>
      (request.headers['x-request-id'] as string | undefined) ||
      (request.headers['x-correlation-id'] as string | undefined) ||
      randomUUID(),
    trustProxy: true,
  }) as FastifyInstance;

  await registerOpenApi(app);
  await registerSecurityPlugins(app);
  await registerErrorHandler(app);
  await registerAuthMiddleware(app);
  await registerRbacMiddleware();
  await registerAuthRoutes(app);

  app.get('/health', async () => ({
    status: 'healthy',
    service: 'auth-service',
    uptimeSeconds: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
  }));

  app.get('/ready', async (_request, reply) => {
    await getPrismaClient().$queryRaw`SELECT 1`;
    const redis = await getRedisClient();
    await redis.ping();
    reply.send({ status: 'ready', timestamp: new Date().toISOString() });
  });

  app.get('/api/v1', async () => ({
    success: true,
    data: {
      service: 'auth-service',
      version: '0.1.0',
      environment: config.NODE_ENV,
      uptime: `${((Date.now() - startTime) / 1000).toFixed(2)}s`,
      docs: '/docs',
    },
  }));

  return app;
}

async function bootstrap() {
  try {
    await startTelemetry();
    getPrismaClient();
    await getRedisClient();

    const app = await buildServer();
    await app.listen({ port: config.PORT, host: config.HOST });

    logger.info(
      { port: config.PORT, host: config.HOST, environment: config.NODE_ENV },
      'Auth Service started successfully'
    );

    const shutdown = async (signal: string) => {
      logger.info({ signal }, 'Shutting down Auth Service');
      await app.close();
      await closeRedisClient();
      await disconnectPrisma();
      await stopTelemetry();
      process.exit(0);
    };

    process.on('SIGTERM', () => void shutdown('SIGTERM'));
    process.on('SIGINT', () => void shutdown('SIGINT'));
  } catch (error) {
    logger.fatal({ error }, 'Failed to start Auth Service');
    process.exit(1);
  }
}

if (process.env.NODE_ENV !== 'test') {
  void bootstrap();
}
