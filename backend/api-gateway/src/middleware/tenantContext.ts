import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import logger from '../utils/logger';
import type { RequestWithTenant, TenantContext } from '../types';

export async function registerTenantContextMiddleware(app: FastifyInstance) {
  app.addHook('onRequest', async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      // Extract tenant from path parameter or from JWT claims
      const params = request.params as { tenantId?: string };
      const query = request.query as { tenantId?: string };
      const tenantIdFromPath = params.tenantId;
      const tenantIdFromQuery = query.tenantId;
      
      let tenantId = tenantIdFromPath || tenantIdFromQuery;

      // If not in path/query, check if JWT has been verified
      if (!tenantId && (request as unknown as RequestWithTenant).tenant) {
        tenantId = (request as unknown as RequestWithTenant).tenant.tenantId;
      }

      // Set tenant on request for downstream handlers
      if (tenantId) {
        (request as unknown as RequestWithTenant).tenant = {
          ...(request as unknown as RequestWithTenant).tenant,
          tenantId,
        } as TenantContext;
      }

      // Add traceId for observability
      const traceId = request.headers['x-trace-id'] as string || generateTraceId();
      request.headers['x-trace-id'] = traceId;
      
      logger.debug(
        {
          path: request.url,
          tenantId,
          method: request.method,
        },
        'Incoming request'
      );
    } catch (err) {
      logger.error({ error: err }, 'Tenant context middleware error');
      reply.status(500).send({
        success: false,
        error: {
          code: 'INTERNAL_ERROR',
          message: 'Failed to process request context',
        },
      });
    }
  });
}

function generateTraceId(): string {
  return `${Date.now()}-${Math.random().toString(36).substring(2, 11)}`;
}
