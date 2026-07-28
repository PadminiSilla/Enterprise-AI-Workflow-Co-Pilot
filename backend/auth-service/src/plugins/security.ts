import fastifyCookie from '@fastify/cookie';
import fastifyCors from '@fastify/cors';
import fastifyCsrf from '@fastify/csrf-protection';
import fastifyHelmet from '@fastify/helmet';
import fastifyRateLimit from '@fastify/rate-limit';
import type { FastifyInstance } from 'fastify';
import fp from 'fastify-plugin';
import { config } from '../config';

export const registerSecurityPlugins = fp(async function registerSecurityPlugins(app: FastifyInstance) {
  await app.register(fastifyHelmet, {
    global: true,
    contentSecurityPolicy: config.NODE_ENV === 'production' ? undefined : false,
  });

  await app.register(fastifyCors, {
    origin: config.CORS_ORIGINS.split(',').map((origin) => origin.trim()),
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  });

  await app.register(fastifyCookie, {
    secret: config.COOKIE_SECRET,
  });

  if (config.CSRF_ENABLED) {
    await app.register(fastifyCsrf, {
      cookieOpts: {
        signed: true,
        httpOnly: true,
        sameSite: 'strict',
        secure: config.COOKIE_SECURE,
      },
    });
  }

  await app.register(fastifyRateLimit, {
    max: config.RATE_LIMIT_MAX,
    timeWindow: config.RATE_LIMIT_WINDOW_MS,
    keyGenerator: (request) => `${request.ip}:${request.headers['x-tenant-id'] ?? 'public'}`,
  });
});

export default registerSecurityPlugins;
