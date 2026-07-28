# Authorization Model

Roles:
- `admin`: full access across tenants and workflows
- `manager`: elevated access for managing workflows within tenant
- `user`: standard access to own workflows
- `service`: internal service role for automated systems

Enforcement:
- API Gateway validates JWTs and enforces required roles per-route.
- Gateway forwards `x-user-id`, `x-user-roles`, and `x-tenant-id` to internal services.
- Internal services verify signed requests (`x-internal-signature`) and also perform tenant/owner checks before returning data.

Workflow visibility rules:
- Users may access their own workflows; managers and admins can access tenant workflows.
- Agents run under the orchestrator and are audited; agent actions are logged to `AgentExecutionLog`.
