import type { FastifyInstance } from "fastify";
import { AuthorizationController } from "../controllers/AuthorizationController";

export async function registerAuthorizationRoutes(app: FastifyInstance) {
  app.post("/roles", { onRequest: [app.authenticate] }, AuthorizationController.createRole);
  app.get("/roles", { onRequest: [app.authenticate] }, AuthorizationController.listRoles);
  app.post("/permissions", { onRequest: [app.authenticate] }, AuthorizationController.createPermission);
  app.get("/permissions", { onRequest: [app.authenticate] }, AuthorizationController.listPermissions);
  app.post("/assign-role", { onRequest: [app.authenticate] }, AuthorizationController.assignRole);
  app.post("/authorize", { onRequest: [app.authenticate] }, AuthorizationController.authorize);
  app.post("/policies", { onRequest: [app.authenticate] }, AuthorizationController.createPolicy);
  app.get("/policies", { onRequest: [app.authenticate] }, AuthorizationController.listPolicies);
  app.post("/api-tokens", { onRequest: [app.authenticate] }, AuthorizationController.createApiToken);

  app.post("/api/v1/authorization/roles", { onRequest: [app.authenticate] }, AuthorizationController.createRole);
  app.get("/api/v1/authorization/roles", { onRequest: [app.authenticate] }, AuthorizationController.listRoles);
  app.post("/api/v1/authorization/permissions", { onRequest: [app.authenticate] }, AuthorizationController.createPermission);
  app.get("/api/v1/authorization/permissions", { onRequest: [app.authenticate] }, AuthorizationController.listPermissions);
  app.post("/api/v1/authorization/assign-role", { onRequest: [app.authenticate] }, AuthorizationController.assignRole);
  app.post("/api/v1/authorization/authorize", { onRequest: [app.authenticate] }, AuthorizationController.authorize);
  app.post("/api/v1/authorization/policies", { onRequest: [app.authenticate] }, AuthorizationController.createPolicy);
  app.get("/api/v1/authorization/policies", { onRequest: [app.authenticate] }, AuthorizationController.listPolicies);
  app.post("/api/v1/authorization/api-tokens", { onRequest: [app.authenticate] }, AuthorizationController.createApiToken);
}
