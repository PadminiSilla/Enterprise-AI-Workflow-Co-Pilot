import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import fastifyHttpProxy from '@fastify/http-proxy';
import type { FastifyPluginCallback } from 'fastify';
import { config } from '../config';
import logger from '../utils/logger';
import type { ProxyRoute } from '../types';

const proxyRoutes: ProxyRoute[] = [
  {
    path: '/api/v1/auth',
    target: config.AUTH_SERVICE_URL,
    service: 'auth-service',
    description: 'Authentication and identity management',
  },
  {
    path: '/api/v1/workflows',
    target: config.WORKFLOW_SERVICE_URL,
    service: 'workflow-service',
    description: 'Workflow definitions and executions',
  },
  {
    path: '/api/v1/agents',
    target: config.AGENT_SERVICE_URL,
    service: 'agent-service',
    description: 'Agent orchestration and task management',
  },
];

export async function registerProxyRoutes(app: FastifyInstance) {
  for (const route of proxyRoutes) {
    try {
      await app.register(fastifyHttpProxy as FastifyPluginCallback, {
        upstream: route.target,
        prefix: route.path,
        http2: false,
        rewritePrefix: route.path,
        async preHandler(request: FastifyRequest, _reply: FastifyReply) {
          logger.debug(
            {
              path: request.url,
              method: request.method,
              service: route.service,
            },
            `Proxying to ${route.service}`
          );
        },
      } as any);

      logger.info(
        {
          path: route.path,
          target: route.target,
          service: route.service,
        },
        `Registered proxy route`
      );
    } catch (err) {
      logger.error(
        {
          error: err,
          path: route.path,
          service: route.service,
        },
        `Failed to register proxy route`
      );
    }
  }
}

export function getProxyRoutes(): ProxyRoute[] {
  return proxyRoutes;
}
