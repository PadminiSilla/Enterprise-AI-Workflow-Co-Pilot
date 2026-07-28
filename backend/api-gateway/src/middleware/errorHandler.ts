import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import logger from '../utils/logger';
import type { ApiResponse } from '../types';

export class ApiError extends Error {
  constructor(
    public code: string,
    public statusCode: number,
    message: string,
    public details?: Record<string, unknown>
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export async function registerErrorHandler(app: FastifyInstance) {
  app.setErrorHandler((error, request, reply) => {
    const traceId = request.headers['x-trace-id'] as string || 'unknown';
    
    let statusCode = 500;
    let code = 'INTERNAL_ERROR';
    let message = 'An unexpected error occurred';
    let details: Record<string, unknown> | undefined;

    if (error instanceof ApiError) {
      statusCode = error.statusCode;
      code = error.code;
      message = error.message;
      details = error.details;
    } else if (error.statusCode) {
      statusCode = error.statusCode;
      message = error.message;
      code = 'VALIDATION_ERROR';
    }

    logger.error(
      {
        error: {
          name: error.name,
          message: error.message,
          stack: error.stack,
        },
        statusCode,
        code,
        path: request.url,
        method: request.method,
        traceId,
      },
      'Request error'
    );

    const response: ApiResponse<null> = {
      success: false,
      error: {
        code,
        message,
        ...(details && { details }),
      },
      meta: {
        timestamp: new Date().toISOString(),
        traceId,
      },
    };

    reply.status(statusCode).send(response);
  });
}
