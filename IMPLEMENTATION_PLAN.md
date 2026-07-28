# Implementation Plan

Date: 2026-07-01

## Scope

This plan covers the approved future refactor of navigation and information architecture. No implementation code should be changed until approval is given.

Goals:

- Reduce default visible navigation by at least 60%.
- Preserve all existing routes and functionality.
- Introduce accordion, collapsible, responsive, accessible navigation.
- Improve Command Center coverage.
- Add breadcrumbs and favorites.
- Move demo routes out of primary navigation.

## Phase 1: Navigation Model

Create a configuration source:

- `frontend/apps/enterprise-console/app/lib/navigation.ts`

Define:

- `NavSection`
- `NavItem`
- `RouteMeta`
- `CommandCenterEntry`

Include fields:

- `id`
- `label`
- `href`
- `icon`
- `children`
- `roles`
- `keywords`
- `featureFlag`
- `demoOnly`
- `advanced`
- `breadcrumbParent`
- `dynamicPatterns`

Acceptance criteria:

- Sidebar no longer owns hard-coded route inventory.
- Command Center can consume the same config.
- Route grouping and breadcrumbs come from one source of truth.

## Phase 2: Sidebar Refactor

Refactor:

- `frontend/apps/enterprise-console/app/components/Sidebar.tsx`

Add:

- Accordion sections.
- Active-section auto-expand.
- Persistent expanded/collapsed state.
- Collapsible icon-only desktop mode.
- Favorites region.
- Role and feature flag filtering.
- Reduced-motion friendly animations.

Local storage keys:

- `enterpriseConsole.sidebarCollapsed`
- `enterpriseConsole.expandedNavSections`
- `enterpriseConsole.favoriteRoutes`

Accessibility:

- `nav aria-label="Primary navigation"`
- `aria-expanded` on section buttons.
- `aria-current="page"` on active link.
- Keyboard support for Tab, Enter/Space, Arrow Up/Down, Arrow Left/Right.

Acceptance criteria:

- Default visible menu rows are reduced from about 40 to 8-10.
- Active route is always visible.
- Collapsed mode remains fully keyboard and screen-reader accessible.

## Phase 3: Responsive Navigation

Update shell layout:

- `ConsoleShell.tsx`
- `Topbar.tsx`
- Sidebar styles in `globals.css` if needed.

Add:

- Mobile menu trigger.
- Drawer behavior under tablet/mobile breakpoints.
- Focus trap for mobile drawer.
- Escape and backdrop close.

Acceptance criteria:

- Desktop: persistent sidebar.
- Tablet: collapsible sidebar or drawer depending width.
- Mobile: drawer navigation plus Command Center access.
- No page content overlap.

## Phase 4: Breadcrumbs

Add:

- `components/Breadcrumbs.tsx`
- `lib/navigation.ts` route metadata helpers.

Update:

- `ConsoleShell.tsx` or page header region to show breadcrumbs consistently.

Rules:

- Static routes from navigation config.
- Dynamic detail routes map to parent metadata.
- Entity names can override final crumb when page data is available.

Acceptance criteria:

- Users can always answer "where am I?"
- Detail routes are contextualized without adding sidebar entries.

## Phase 5: Command Center Expansion

Refactor:

- `components/CommandCenter.tsx`

Add searchable categories:

- Pages
- Agents
- Workflows
- Assets
- Projects
- Commands
- Settings

Add commands:

- Ask AI
- Create workflow
- Launch agent
- Search memory
- Investigate incident
- Publish asset
- Invite teammate
- Open billing controls

Implementation:

- Generate page entries from navigation config.
- Add static sample/domain entries initially.
- Later connect agents/workflows/assets/projects to APIs.

Acceptance criteria:

- Any route removed from visible sidebar remains reachable through Command Center.
- Search results are grouped and keyboard navigable.
- No duplicate overlays or focus regressions from prior Command Center work.

## Phase 6: Demo and Developer Mode

Remove from primary sidebar:

- `/demo/executive`
- `/demo/golden-path`

Add one of:

- Demo Workspace in workspace switcher.
- Developer Mode in user/settings.
- Feature flag-controlled Developer menu.

Suggested feature flags:

- `NEXT_PUBLIC_SHOW_DEMO_NAV`
- `NEXT_PUBLIC_ENABLE_DEVELOPER_MODE`

Acceptance criteria:

- Production primary nav has no demo routes.
- Demo routes remain accessible when enabled.
- No existing route is deleted.

## Phase 7: Page-Level IA Cleanup

Do not change routing until navigation refactor is stable.

Recommended follow-up consolidation:

- Merge `/projects` and `/workspace/projects`.
- Merge `/workspace/settings` into `/settings`.
- Merge `/copilot/memory` and `/memory`.
- Merge `/copilot/agents` and `/agents` into tabs.
- Convert marketplace workflow/agent pages into Browse tabs.
- Convert workflow builder into Workflow Studio mode.

Preserve compatibility:

- Keep old routes as redirects or route aliases.
- Avoid breaking bookmarks and tests.

## Phase 8: Testing and Evidence

Required commands:

- `corepack pnpm --filter enterprise-console exec tsc -p tsconfig.json --noEmit`
- `corepack pnpm --filter enterprise-console run lint`
- Existing Playwright regression suite or targeted navigation regression script.
- Keyboard accessibility checks.
- Responsive screenshot capture.

Known current caveat:

- Previous lint run failed on an existing generated `next-env.d.ts` triple-slash-reference rule unrelated to navigation. Reconfirm during implementation.

Required screenshot set:

- Before expanded desktop sidebar.
- After expanded desktop sidebar.
- After collapsed desktop sidebar.
- After tablet.
- After mobile drawer.
- Command Center expanded result set.

## Risk Management

| Risk | Mitigation |
| --- | --- |
| Breaking route access | Preserve all routes; change navigation exposure only first. |
| User disorientation | Add breadcrumbs, active parent state, and section landing pages. |
| Over-hiding expert tools | Keep Advanced and Command Center access. |
| Accessibility regression | Build keyboard model before visual polish; test with browser assertions. |
| State mismatch/hydration | Read localStorage only after mount or via guarded client state. |
| Sidebar scaling issues | Configuration-driven sections with feature flags and search. |

## Approval Decision Needed

Recommended approval scope:

1. Approve the 8-section IA.
2. Approve Demo pages moving out of primary nav.
3. Approve Favorites and Command Center as power-user paths.
4. Approve preserving routes while changing navigation exposure.
5. Approve implementation phases 1-6 as the first build slice.

