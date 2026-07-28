# Phase 3 Backlog — Production-Grade Syntax Highlighting

## Context

During Phase 2B, the decision was made to **not** introduce a third-party syntax
highlighting library (`highlight.js`, `Prism.js`, `shiki`, etc.) to:

- Keep the Phase 2B bundle lean
- Minimize regression risk
- Stay focused on interaction polish

The existing `StreamingResponseRenderer` uses an incremental custom regex-based
tokenizer that was significantly expanded in Phase 2B to cover 6 languages.

---

## Recommendation for Phase 3

### Option A — `shiki` (Preferred)

[shiki](https://shiki.matsu.io/) uses VS Code's TextMate grammars and produces
identical output to VS Code's syntax highlighting.

**Pros:**
- Best-in-class output quality
- Server-side rendering friendly (works with Next.js RSC / SSR)
- Supports 100+ languages
- No client-side runtime needed for static highlighting
- Tree-shakeable themes

**Cons:**
- Larger grammar files (~500 KB for common grammars, lazy-loadable)
- Requires async initialization

**Integration approach:**
```tsx
// In a Server Component or async utility:
import { codeToHtml } from 'shiki';
const html = await codeToHtml(code, { lang, theme: 'one-dark-pro' });
```

### Option B — `highlight.js`

Classic choice with synchronous highlighting.

**Pros:**
- Simple API, well-known
- 190+ languages
- Synchronous — no async required

**Cons:**
- Bundle size (full: ~900 KB, common subset: ~200 KB)
- Less fine-grained theming than shiki

### Option C — `Prism.js`

**Pros:**
- Very lightweight core with lazy language loading
- Good React integration via `prism-react-renderer`

**Cons:**
- Plugin ecosystem fragmentation
- Less active maintenance than shiki

---

## Suggested Work Items for Phase 3

1. **Evaluate `shiki` in a feature branch** — test SSR compatibility with Next.js 14 App Router
2. **Define language coverage requirements** — which languages appear in agent responses?
3. **Performance baseline** — measure Time-to-First-Byte impact of server-side highlighting
4. **Theme alignment** — select a shiki theme that matches the dark design system (`--ds-accent: #67e8f9`)
5. **Lazy load non-critical languages** — use dynamic import for Python/SQL/Go grammars
6. **Replace `tokenizeLanguage` in `StreamingResponseRenderer`** with shiki when streaming is not active; keep the regex tokenizer as a fast streaming fallback

---

## Files to modify in Phase 3

- `frontend/apps/enterprise-console/app/features/copilot/components/StreamingResponseRenderer.tsx`
- `frontend/apps/enterprise-console/package.json` (add `shiki`)
- `frontend/apps/enterprise-console/app/lib/` (new `highlight.ts` utility)

---

## Decision Required

Before beginning Phase 3 syntax highlighting work, confirm:

1. Preferred library (shiki recommended)
2. Language list to support
3. Acceptable TTFB budget for server-side highlighting
4. Whether the streaming cursor should use the regex tokenizer (fast) or wait for shiki (accurate)
