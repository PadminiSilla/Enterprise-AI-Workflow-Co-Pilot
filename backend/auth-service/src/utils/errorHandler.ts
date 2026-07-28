import type { FastifyInstance } from 'fastify';
import { ZodError } from 'zod';
import logger from './logger';
import type { AuthError } from '../types';

export async function registerErrorHandler(app: FastifyInstance) {
  app.setErrorHandler((error, request, reply) => {
    const traceId = request.headers['x-trace-id'] as string || 'unknown';

    let statusCode = 500;
    let code = 'INTERNAL_ERROR';
    let message = 'An unexpected error occurred';
    let details: Record<string, unknown> | undefined;

    if ((error as AuthError).code) {
      const authErr = error as AuthError;
      statusCode = authErr.statusCode;
      code = authErr.code;
      message = authErr.message;
      details = authErr.details;
    } else if (error instanceof ZodError) {
      statusCode = 400;
      code = 'INVALID_REQUEST';
      message = 'Request validation failed';
      details = { issues: error.issues };
    } else if ((error as any).statusCode) {
      statusCode = (error as any).statusCode;
      message = error.message;
      code = 'VALIDATION_ERROR';
    }

    // Log the error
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

    const response = {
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
