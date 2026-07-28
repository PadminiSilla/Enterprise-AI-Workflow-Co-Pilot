import type { NextFunction, Request, Response } from "express";
import type { z } from "zod";
import { AppError } from "./errors";

export function validateBody<T extends z.ZodTypeAny>(schema: T) {
  return (req: Request, _res: Response, next: NextFunction) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      next(new AppError(400, "validation_error", "Invalid request body", result.error.flatten()));
      return;
    }

    req.body = result.data;
    next();
  };
}

export function requireTenant(req: Request) {
  const tenantId = req.header("x-tenant-id");
  if (!tenantId) {
    throw new AppError(400, "missing_tenant", "Missing x-tenant-id header");
  }
  return tenantId;
}
