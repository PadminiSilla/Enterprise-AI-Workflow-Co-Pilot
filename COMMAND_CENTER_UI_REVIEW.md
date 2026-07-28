# Command Center UI Review

Date: 2026-06-30

## Summary

The Command Center overlay lived in `frontend/apps/enterprise-console/app/components/CommandCenter.tsx`. The observed readability issue came from the original single wrapper:

- `fixed inset-0 z-50 bg-black/60 p-4 backdrop-blur-sm`
- No explicit backdrop element.
- Rendered inline from the `Topbar` component tree rather than through a portal.
- Pointer blocking depended on the same translucent wrapper that also carried the dialog layout.

The fix separates overlay responsibilities: a body-level portal, a dedicated high-opacity backdrop, an elevated dialog surface, scroll lock, focus return, and a lightweight focus trap.

## Implementation Review

| Area | Before | After |
| --- | --- | --- |
| Component | `CommandCenter.tsx` | Same component, locally scoped fix |
| Background color | `bg-black/60` | dedicated `bg-slate-950/90` backdrop |
| Opacity | 60% black | 90% slate, dark-theme aligned |
| Backdrop blur | `backdrop-blur-sm` | `backdrop-blur-xl` |
| Z-index | `z-50` | `z-[1000]` |
| Modal implementation | wrapper was both backdrop and dialog container | explicit overlay, backdrop, and dialog nodes |
| Portal usage | none | `createPortal(overlay, document.body)` |
| Backdrop element | none | `button[data-testid="command-center-backdrop"]` |
| Background pointer events | visually covered but not separated | backdrop captures outside clicks and blocks background interaction |
| Scroll behavior | background could remain scrollable | body overflow is locked while open |

## Files Changed

- `frontend/apps/enterprise-console/app/components/CommandCenter.tsx`
- `COMMAND_CENTER_UI_REVIEW.md`

Generated evidence:

- `verification-results/command-center-ui/before-desktop.png`
- `verification-results/command-center-ui/before-tablet.png`
- `verification-results/command-center-ui/before-mobile.png`
- `verification-results/command-center-ui/after-desktop.png`
- `verification-results/command-center-ui/after-tablet.png`
- `verification-results/command-center-ui/after-mobile.png`

## Breakpoint Test Results

| Breakpoint | Viewport | Result |
| --- | ---: | --- |
| Desktop | 1440 x 1000 | Pass. Dashboard text no longer competes with dialog content. |
| Tablet | 834 x 1112 | Pass. Dialog remains readable and centered with a strong backdrop. |
| Mobile | 390 x 844 | Pass. Dialog fits the viewport width, command labels remain readable, and the search placeholder no longer clips. |

## Accessibility Impact

Positive impact:

- `aria-modal="true"` remains on the dialog.
- Dialog now has `aria-labelledby="command-center-title"`.
- Focus returns to the Command Center trigger when the overlay closes.
- Tab and Shift+Tab are contained inside the dialog while open.
- Escape still closes the overlay.
- The backdrop is keyboard/screen-reader reachable as "Close Command Center" and supports outside-click dismissal.
- Page scroll is locked while the modal is open, reducing focus and reading context drift.

Residual consideration:

- The background is visually and pointer-blocked, but the rest of the app is not marked `inert`. The focus trap prevents normal keyboard escape from the dialog, but adding `inert` to the app shell would make the modal isolation stricter if a shared modal manager is introduced later.

## UX Rationale

The Command Center is a high-priority command surface, so it should feel visually above Mission Control rather than blended into it. The stronger slate backdrop preserves the dark theme while suppressing high-density dashboard cards and metric text behind the modal. The portal avoids header stacking-context surprises, and the dedicated backdrop makes outside-click behavior and pointer blocking explicit.

The dialog surface remains compact and operational: no decorative cards, no light-theme jump, and no marketing-style treatment. Mobile uses a two-column command row so long category labels do not crowd titles or subtitles.

## Verification

- `corepack pnpm --filter enterprise-console exec tsc -p tsconfig.json --noEmit` passed.
- `corepack pnpm --filter enterprise-console run lint` was attempted but failed on an existing generated `next-env.d.ts` triple-slash-reference rule, unrelated to this change.
- Screenshots were captured against `http://127.0.0.1:3001/dashboard`.

