# Design System V2

Generated: 2026-06-08

## Foundations

Design tokens were added to `frontend/apps/enterprise-console/app/globals.css`.

| Token Group | Examples |
|---|---|
| Typography | `--ds-font-sans` |
| Surface | `--ds-bg-app`, `--ds-bg-surface`, `--ds-bg-elevated` |
| Borders | `--ds-border-subtle`, `--ds-border-strong` |
| Text | `--ds-text-primary`, `--ds-text-secondary`, `--ds-text-muted` |
| Status | `--ds-success`, `--ds-warning`, `--ds-danger` |
| Radius | `--ds-radius-sm` through `--ds-radius-xl` |
| Spacing | `--ds-space-1` through `--ds-space-6` |
| Shadow | `--ds-shadow-surface` |

## Components Standardized

- Card system: `.enterprise-card`, `.card-panel`, `.card-border`
- Inputs/search: `.enterprise-input`, shared focus-visible ring
- Empty/loading/error states: `.empty-state`, `.loading-state`, `.error-state`
- App spacing: `page-grid`, `app-content`
- Shell surfaces: existing `ProductSurface`, `SurfaceHeader`, and `MetricTile`

## UX Patterns

- Cards use a consistent border, elevation, and radius.
- Search and command experiences use the same dark elevated surface language.
- Keyboard focus is visible on buttons, links, inputs, textareas, and selects.
- Empty/loading/error states have reusable semantic classes for future route cleanup.

## Enterprise UX Result

The platform now reads as a unified operating console: one shell, one token baseline, consistent cards/tables/search affordances, and a global command model.
