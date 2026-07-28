# Workflow Studio Over Mission Control Root Cause Analysis

Date: 2026-06-09

## Executive Finding

Workflow Studio is not appearing above Mission Control because of a `z-index`, drawer, modal, or `position: fixed` layer in the main app. The source-level cause is routing/render duplication around the dashboard shell:

- `/` now redirects to `/dashboard` in `frontend/apps/enterprise-console/app/page.tsx`.
- `/dashboard` renders the same dashboard through the `(dashboard)` route-group layout in `frontend/apps/enterprise-console/app/(dashboard)/layout.tsx`.
- `/workflows/studio` is a sibling route under the same `(dashboard)` layout in `frontend/apps/enterprise-console/app/(dashboard)/workflows/studio/page.tsx`.

The original failure mode was two dashboard entry paths with different layout ownership: the home route owned its shell manually, while dashboard/studio routes received the shell from the layout. The fix is to keep one shell owner and one dashboard route.

## Root Cause

### 1. Duplicate Shell Ownership

Previous `frontend/apps/enterprise-console/app/page.tsx`:

```tsx
import ConsoleShell from "./components/ConsoleShell";
import { MissionControlDashboard } from "./features/dashboard/MissionControlDashboard";

export default function Home() {
  return (
    <ConsoleShell>
      <MissionControlDashboard />
    </ConsoleShell>
  );
}
```

Current shell owner, `frontend/apps/enterprise-console/app/(dashboard)/layout.tsx`:

```tsx
export default function DashboardLayout({ children }: { children: ReactNode }) {
  return <ConsoleShell>{children}</ConsoleShell>;
}
```

Applied fix:

- `app/page.tsx` now redirects to `/dashboard`.

```tsx
import { redirect } from "next/navigation";

export default function Home() {
  redirect("/dashboard");
}
```

### 2. Dashboard And Studio Are Sibling Routes, Not Nested Views

Dashboard render:

- `frontend/apps/enterprise-console/app/(dashboard)/dashboard/page.tsx`
- `frontend/apps/enterprise-console/app/features/dashboard/MissionControlDashboard.tsx`

Workflow Studio render:

- `frontend/apps/enterprise-console/app/(dashboard)/workflows/studio/page.tsx`
- `frontend/apps/enterprise-console/app/features/platform/UnifiedPlatformView.tsx`

These routes should replace each other under `DashboardLayout`. If both are visible at once, that is not intended routing behavior; it means the app has retained one route tree while rendering another shell/page tree.

Fix:

- Keep both pages under the same `(dashboard)` layout.
- Keep `/` redirected to `/dashboard`.
- Add a smoke test that navigates `/workflows/studio` to `/dashboard` and asserts no `Workflow Studio` heading remains.

## Route Definitions Found

### Frontend App Routes

Defined by Next.js App Router files under `frontend/apps/enterprise-console/app`:

- `app/page.tsx` -> `/`
- `app/(dashboard)/dashboard/page.tsx` -> `/dashboard`
- `app/(dashboard)/workflows/studio/page.tsx` -> `/workflows/studio`
- `app/(dashboard)/workflows/builder/page.tsx` -> `/workflows/builder`
- `app/(dashboard)/runtime/page.tsx` -> `/runtime`
- `app/(dashboard)/observability/page.tsx` -> `/observability`
- `app/(dashboard)/copilot/page.tsx` -> `/copilot`
- `app/(dashboard)/marketplace/page.tsx` -> `/marketplace`
- `app/(dashboard)/agents/page.tsx` -> `/agents`
- `app/(dashboard)/agents/live/page.tsx` -> `/agents/live`
- `app/(dashboard)/event-bus/page.tsx` -> `/event-bus`
- `app/(dashboard)/collaboration/page.tsx` -> `/collaboration`
- `app/(dashboard)/memory-graph/page.tsx` -> `/memory-graph`
- `app/(dashboard)/kubernetes/page.tsx` -> `/kubernetes`
- `app/(dashboard)/deployments/page.tsx` -> `/deployments`
- `app/(dashboard)/billing/page.tsx` -> `/billing`
- `app/(dashboard)/governance/page.tsx` -> `/governance`
- `app/(dashboard)/approvals/page.tsx` -> `/approvals`
- `app/(dashboard)/analytics/page.tsx` -> `/analytics`
- `app/(dashboard)/analytics/runtime/page.tsx` -> `/analytics/runtime`
- `app/(dashboard)/executions/page.tsx` -> `/executions`
- `app/(dashboard)/executions/[id]/page.tsx` -> `/executions/[id]`
- `app/(dashboard)/events/page.tsx` -> `/events`
- `app/(dashboard)/traces/page.tsx` -> `/traces`
- `app/(dashboard)/integrations/page.tsx` -> `/integrations`
- `app/(dashboard)/projects/page.tsx` -> `/projects`
- `app/(dashboard)/projects/[projectId]/system-map/page.tsx` -> `/projects/[projectId]/system-map`
- `app/(dashboard)/workspace/page.tsx` -> `/workspace`
- `app/(dashboard)/workspace/audit/page.tsx` -> `/workspace/audit`
- `app/(dashboard)/workspace/organizations/page.tsx` -> `/workspace/organizations`
- `app/(dashboard)/workspace/projects/page.tsx` -> `/workspace/projects`
- `app/(dashboard)/workspace/settings/page.tsx` -> `/workspace/settings`
- `app/(dashboard)/workspace/teams/page.tsx` -> `/workspace/teams`
- `app/(dashboard)/demo/executive/page.tsx` -> `/demo/executive`
- `app/(dashboard)/demo/golden-path/page.tsx` -> `/demo/golden-path`
- `app/(dashboard)/email-intelligence/page.tsx` -> `/email-intelligence`
- `app/(dashboard)/meetings/page.tsx` -> `/meetings`
- `app/(dashboard)/memory/page.tsx` -> `/memory`
- `app/(dashboard)/settings/page.tsx` -> `/settings`
- `app/diagrams/page.tsx` -> `/diagrams`
- `app/diagrams/[id]/page.tsx` -> `/diagrams/[id]`
- `app/login/page.tsx` -> `/login`
- `app/register/page.tsx` -> `/register`
- `app/api/health/route.ts` -> `/api/health`

### Backend Route Definition Files

Route definitions were found in:

- `backend/api-gateway/src/index.ts`
- `backend/api-gateway/src/routes/index.ts`
- `backend/auth-service/src/routes/auth.ts`
- `backend/authorization-service/src/routes/authorizationRoutes.ts`
- `backend/workflow-runtime-engine/src/controllers/WorkflowRuntimeController.ts`
- `backend/workflow-runtime-engine/src/events/WebSocketGateway.ts`
- `backend/workflow-compiler-service/src/controllers/WorkflowController.ts`
- `backend/universal-event-bus-service/src/controllers/EventBusController.ts`
- `backend/universal-event-bus-service/src/events/WebSocketGateway.ts`
- `backend/orchestration-bff-service/src/controllers/OrchestrationController.ts`
- `backend/orchestration-bff-service/src/websocket/UnifiedRealtimeGateway.ts`
- `backend/agent-registry-service/src/controllers/AgentRegistryController.ts`
- `backend/ai-memory-knowledge-graph-service/src/controllers/MemoryController.ts`
- `backend/autonomous-planning-optimization-engine/src/controllers/PlanningController.ts`
- `backend/realtime-collaboration-service/src/controllers/RoomController.ts`
- `backend/realtime-collaboration-service/src/websocket/WebSocketGateway.ts`
- `backend/project-service/src/index.ts`
- `backend/user-service/src/index.ts`
- `backend/integration-service/src/index.ts`
- `backend/email-intelligence-service/src/index.ts`
- `backend/meeting-intelligence-service/src/index.ts`
- `backend/analytics-service/src/index.ts`
- `backend/diagram-agent-service/src/routes/diagramRoutes.ts`
- `backend/workspace-service/src/index.ts`
- `backend/environment-service/src/index.ts`
- `backend/orchestration-engine/src/index.ts`
- `backend/orchestrator-agent/src/index.ts`

## Outlet Usage

No React Router `Outlet` usage was found. The app uses Next.js App Router layout children as the outlet equivalent:

- `frontend/apps/enterprise-console/app/layout.tsx` renders `{children}` inside providers.
- `frontend/apps/enterprise-console/app/(dashboard)/layout.tsx` renders `{children}` inside `ConsoleShell`.
- `frontend/apps/enterprise-console/app/components/ConsoleShell.tsx` renders `{children}` inside `<main className="app-content">`.

## Dashboard Renders

- `frontend/apps/enterprise-console/app/page.tsx` redirects to `/dashboard`; it no longer renders `<MissionControlDashboard />` or `<ConsoleShell>`.
- `frontend/apps/enterprise-console/app/(dashboard)/dashboard/page.tsx` renders `<MissionControlDashboard />`.
- `frontend/apps/enterprise-console/app/features/dashboard/MissionControlDashboard.tsx` exports the dashboard component.

Applied fix:

- Removed the direct dashboard render from `app/page.tsx`; `/` redirects to `/dashboard`.

## Workflow Studio Renders

- `frontend/apps/enterprise-console/app/(dashboard)/workflows/studio/page.tsx` renders `<UnifiedPlatformView view="workflow-studio" />`.
- `frontend/apps/enterprise-console/app/features/platform/UnifiedPlatformView.tsx` renders `WorkflowGraph` when `view === "workflow-studio"`.

Fix:

- Keep this route as-is, but verify it only appears at `/workflows/studio`.

## Z-Index And Positioning Findings

### z-index

- `frontend/apps/enterprise-console/app/components/CommandCenter.tsx` uses `z-50` on the global command modal.
- No app source `z-index` or `zIndex` was found that would place Workflow Studio above Mission Control.

### position: fixed

- `frontend/apps/enterprise-console/app/components/CommandCenter.tsx` uses `fixed inset-0 z-50` for the command modal.
- No fixed Workflow Studio layer was found.

### position: absolute

- `frontend/apps/enterprise-console/app/features/dashboard/MissionControlDashboard.tsx` uses absolute decorative background/header elements.
- `frontend/apps/enterprise-console/app/features/platform/UnifiedPlatformView.tsx` uses absolute connector/graph labels inside bounded cards.
- `frontend/apps/enterprise-console/app/features/demo/GoldenPathDemo.tsx` and `ExecutiveDemo.tsx` use absolute connector lines.
- No absolute Workflow Studio container escapes into the dashboard route.

## Drawer And Modal Findings

Drawer implementation:

- No drawer implementation was found in app source.
- `NotificationPanel` is inline, not fixed and not a drawer.

Modal implementation:

- `frontend/apps/enterprise-console/app/components/CommandCenter.tsx` is the only explicit modal: `role="dialog"`, `aria-modal="true"`, `fixed inset-0 z-50`.
- `frontend/apps/enterprise-console/app/providers.tsx` mounts `react-hot-toast` `Toaster`, but this is toast infrastructure, not Workflow Studio.

Fix:

- Optional hardening: close `CommandCenter` on pathname change so it cannot visually persist across route transitions.

## Static Preview Note

`scripts/static-platform-preview.js` contains both `#dashboard` and `#workflow-studio` sections in one generated HTML document. It hides inactive sections with:

```css
.route { display: none; }
.route.active { display: grid; }
```

If Workflow Studio appears over/after the dashboard only in the static preview, the fix is to validate that `route()` runs after hydration and that only one `.route.active` exists.

## Recommended Fix Set

1. Done: `frontend/apps/enterprise-console/app/page.tsx` redirects to `/dashboard`.
2. Keep `ConsoleShell` ownership only in `frontend/apps/enterprise-console/app/(dashboard)/layout.tsx`.
3. Add a Playwright regression test:
   - open `/workflows/studio`;
   - assert heading `Workflow Studio`;
   - navigate to `/dashboard`;
   - assert heading `Mission Control Dashboard`;
   - assert `Workflow Studio` is not visible.
4. Optional: update `CommandCenter` to close on pathname changes.

## Confidence

High for source-level root cause: route/layout duplication is present, while no source `z-index`, fixed position, drawer, modal, or absolute Workflow Studio overlay exists.
