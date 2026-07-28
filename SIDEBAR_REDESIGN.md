# Sidebar Redesign

Date: 2026-07-01

## Design Intent

The sidebar should become a calm, durable navigation system for an AI-first enterprise platform. It should make the first-time path obvious while preserving expert speed through Favorites, Command Center, and Advanced tools.

Inspired usability principles:

- Azure Portal: broad service surface, but grouped and searchable.
- Stripe Dashboard: sparse primary nav with deep contextual pages.
- Linear: fast keyboard-first navigation and workspace mental model.
- Vercel: project-centric IA and progressive disclosure.
- ChatGPT Enterprise / Copilot Studio: AI entry points as first-class workflows.
- Atlassian: admin and project boundaries are explicit.

## Proposed Sidebar Structure

Default expanded sidebar:

```text
Enterprise AI
Operating Platform

Favorites
  Dashboard
  Workflow Studio
  Runtime
  Copilot

Home

Workspace
  Projects
  Teams
  Workflows
  Assets

AI Copilot
  Copilot Workspace
  Agents
  Memory
  Recommendations
  Debug

Operations
  Runtime
  Observability
  Executions
  Events
  Traces

Marketplace
  Browse
  My Assets
  Publish

Analytics
  Analytics
  Runtime Analytics
  Reports

Administration
  Settings
  Billing
  Audit Logs
  Governance

Advanced
  Kubernetes
  Event Bus
  Memory Graph
  Integrations
  Agent Console
  Live Agents
```

Visible default rows when all accordions are closed:

- Favorites, if configured
- Home
- Workspace
- AI Copilot
- Operations
- Marketplace
- Analytics
- Administration
- Advanced

## Interaction Requirements

### Accordion Navigation

- Each primary section is a disclosure button.
- Section opens with Enter/Space.
- Arrow Up/Down moves between visible nav controls.
- Arrow Right expands a collapsed section.
- Arrow Left collapses an expanded section or moves to parent.
- Home is a direct link, not an accordion.

### Auto-Expand Active Section

- On route change, expand the section containing the active route.
- Preserve the user's manually expanded sections in `localStorage`.
- Active route always remains visible.

### Collapsible Sidebar

Expanded width:

- 280px desktop.

Collapsed width:

- 72px desktop.

Collapsed behavior:

- Show section icons only.
- Tooltips expose section names.
- Clicking a section in collapsed mode can either navigate to section landing page or temporarily expand a flyout.
- Use `aria-label` for icon-only controls.

Persistent state:

- `enterpriseConsole.sidebarCollapsed`
- `enterpriseConsole.expandedNavSections`
- `enterpriseConsole.favoriteRoutes`

### Responsive Behavior

Desktop:

- Persistent sidebar.
- Collapsible icon-only mode.

Tablet:

- Sidebar can collapse by default below 1024px.
- Expand as drawer if there is not enough horizontal room.

Mobile:

- Hide persistent sidebar.
- Use a menu button in the topbar.
- Drawer uses the same navigation configuration.
- Command Center remains available as the faster path.

### Favorites

Purpose:

- Preserve power-user speed while reducing default navigation density.

Behavior:

- User can pin/unpin supported pages from route header, breadcrumb menu, or Command Center result actions.
- Favorites appear above primary sections.
- Limit visible favorites to 5 by default with "More" overflow if needed.
- Store in localStorage initially; later move to user profile/preferences.

Suggested defaults:

- Dashboard
- Workflow Studio
- Runtime
- Copilot

### Active Route Highlighting

Rules:

- Exact active child gets selected styling.
- Parent section gets active-parent styling.
- Dynamic detail pages inherit parent route, such as `/executions/[id]` under Operations > Executions.
- Home treats `/` and `/dashboard` as equivalent.

### Breadcrumb Support

Add a route metadata utility:

```ts
type RouteMeta = {
  href: string;
  label: string;
  sectionId: string;
  parentHref?: string;
  dynamicPattern?: RegExp;
};
```

Breadcrumb component should use:

- Navigation config for static routes.
- Route metadata for dynamic/detail routes.
- Page-specific override for entity names when data is available.

## Configuration-Driven Menu

Recommended data model:

```ts
type NavItem = {
  id: string;
  label: string;
  href: string;
  icon: LucideIcon;
  keywords?: string[];
  roles?: string[];
  featureFlag?: string;
  advanced?: boolean;
  demoOnly?: boolean;
  children?: NavItem[];
};
```

Top-level sections:

- `home`
- `workspace`
- `ai-copilot`
- `operations`
- `marketplace`
- `analytics`
- `administration`
- `advanced`

The same config should power:

- Sidebar
- Mobile drawer
- Breadcrumbs
- Command Center page results
- Route grouping
- Favorites validation

## Command Center Improvements

Current Command Center is a useful modal but indexes only a subset of destinations and static objects.

Target search categories:

- Pages
- Agents
- Workflows
- Assets
- Projects
- Commands
- Settings

Recommended result groups:

```text
Ask AI
Pages
Workflows
Agents
Assets
Projects
Commands
Settings
```

Recommended commands:

- Ask AI about this page
- Create workflow
- Launch agent
- Search memory
- Investigate incident
- View latest failed executions
- Publish asset
- Invite teammate
- Open billing controls

Search should find hidden/advanced routes if the user has access, without forcing them into the visible sidebar.

## Visual Design Direction

Use a restrained enterprise operations aesthetic:

- Keep dark theme.
- Use one active cyan accent.
- Avoid making every item equally bright.
- Use small section labels and consistent 8px radii.
- Keep row height compact but touch-safe.
- Use lucide icons for primary sections.
- Avoid nested cards inside the sidebar.

## Accessibility Requirements

- `nav` landmark with `aria-label="Primary navigation"`.
- Accordion buttons use `aria-expanded`.
- Active links use `aria-current="page"`.
- Icon-only mode uses accessible labels and tooltips.
- Keyboard navigation supports Tab and roving-arrow behavior.
- Mobile drawer traps focus while open.
- Reduced motion respects `prefers-reduced-motion`.
- Collapsed state does not hide focus indicators.

## Success Metrics

- Visible default rows reduced by at least 60%.
- First-time user can identify where to create a workflow, ask AI, inspect runtime, and manage settings without reading all routes.
- Power user can reach any page through Favorites or Command Center within two interactions.
- Sidebar can support 100+ feature routes without showing 100+ rows.

