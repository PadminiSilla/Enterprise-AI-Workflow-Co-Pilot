import { actions, resources } from "../types";

export function defaultPermissionMatrix(tenantId: string) {
  return resources.flatMap((resource) =>
    actions.map((action) => ({
      tenantId,
      resource,
      action,
      scope: ["tenants", "analytics"].includes(resource) ? "tenant" : "resource",
      description: `${action} ${resource}`
    }))
  );
}
