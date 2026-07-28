# Frontend Route Map (enterprise-console)

- `/` - Redirects to `/dashboard`
- `/dashboard` - Mission Control Dashboard home alias
- `/runtime` - Runtime Operations Center
- `/login` - Sign in page
- `/register` - Registration page
- `/projects` - Project list and detail routes
- `/projects/[projectId]/system-map` - Project system map (diagrams)
- `/meetings` - Meetings list and ingestion
- `/email-intelligence` - Email analysis and historical results
- `/integrations` - Connector management and OAuth flows
- `/analytics` - Dashboards and KPI exploration
- `/agents` - AI agents monitor and agent run explorer
- `/settings` - Tenant and admin settings

Notes: Routes under `(dashboard)` are protected and rendered inside the `ConsoleShell` layout with `Sidebar` and `Topbar`. The root route redirects to `/dashboard` so the shell has a single owner.
