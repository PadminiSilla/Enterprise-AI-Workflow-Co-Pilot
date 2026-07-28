import Fastify from 'fastify';
import fastifyCors from '@fastify/cors';
import fastifyHelmet from '@fastify/helmet';
import fastifyRateLimit from '@fastify/rate-limit';
import { config } from './config';
import logger from './utils/logger';
import { initOpenTelemetry } from './plugins/otel';
import { registerHealthCheckPlugin } from './plugins/healthcheck';
import { registerAuthMiddleware } from './middleware/auth';
import { registerTenantContextMiddleware } from './middleware/tenantContext';
import { registerErrorHandler } from './middleware/errorHandler';
import { registerProxyRoutes, getProxyRoutes } from './routes';

const startTime = Date.now();

async function bootstrap() {
  try {
    // Initialize OpenTelemetry if enabled
    await initOpenTelemetry();

    // Create Fastify instance with logging
    const app = Fastify({
      logger: { level: config.LOG_LEVEL },
    });

    // Register core plugins
    await app.register(fastifyHelmet, {
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'"],
          scriptSrc: ["'self'"],
          imgSrc: ["'self'", 'data:', 'https:'],
        },
      },
    });

    await app.register(fastifyCors, {
      origin: config.CORS_ORIGINS.split(','),
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    });

    await app.register(fastifyRateLimit, {
      max: config.RATE_LIMIT_MAX,
      timeWindow: config.RATE_LIMIT_WINDOW_MS,
      allowList: ['/health', '/health/live', '/health/ready'],
    });

    // Register middleware
    await registerErrorHandler(app);
    await registerAuthMiddleware(app);
    await registerTenantContextMiddleware(app);

    // Register health check plugin
    await registerHealthCheckPlugin(app);

    // Register proxy routes
    await registerProxyRoutes(app);

    // Root endpoint with service info
    app.get('/api/v1', async (_request, reply) => {
      const uptime = Date.now() - startTime;
      const routes = getProxyRoutes();

      return reply.send({
        success: true,
        data: {
          service: 'api-gateway',
          version: '0.1.0',
          uptime: `${(uptime / 1000).toFixed(2)}s`,
          environment: config.NODE_ENV,
          proxyRoutes: routes.map((r) => ({
            path: r.path,
            service: r.service,
            target: r.target,
            description: r.description,
          })),
        },
        meta: {
          timestamp: new Date().toISOString(),
          traceId: 'root',
        },
      });
    });

    // Start server
    await app.listen({ port: config.PORT, host: config.HOST });

    logger.info(
      {
        port: config.PORT,
        host: config.HOST,
        environment: config.NODE_ENV,
        uptime: `${((Date.now() - startTime) / 1000).toFixed(2)}s`,
      },
      '✅ API Gateway started successfully'
    );
  } catch (err) {
    logger.fatal({ error: err }, '❌ Failed to start API Gateway');
    process.exit(1);
  }
}

// Handle graceful shutdown
process.on('SIGTERM', async () => {
  logger.info('SIGTERM received, shutting down gracefully');
  process.exit(0);
});

process.on('SIGINT', async () => {
  logger.info('SIGINT received, shutting down gracefully');
  process.exit(0);
});

// Start the application
bootstrap();
