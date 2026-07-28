# UI Component Inventory — enterprise-console

Core components (located in `app/components` and `app/components/ui`):

- `ConsoleShell` — main application shell with `Sidebar`, `Topbar`, `NotificationPanel` and content area.
- `Sidebar` — primary navigation with route links and tenant selector.
- `Topbar` — search, user menu, quick actions, and theme toggle.
- `NotificationPanel` — notification center fed by realtime events.
- `SectionHeader` — small header used across cards and list views.

UI primitives in `app/components/ui`:
- `Button` — primary/secondary/ghost variants.
- `Card` — container for panels and charts.
- `Input` — styled input element.

Pages use `recharts` for charts and `react-hot-toast` for transient notifications.

Design tokens:
- TailwindCSS configured centrally in `frontend/apps/enterprise-console/tailwind.config.js` (if present) and `globals.css` defines base colors and spacing.

Accessibility:
- Interactive elements use semantic HTML and focus-visible styles; ensure ARIA attributes for custom controls.

