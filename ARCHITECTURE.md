# Frontend Architecture Reference

Detailed folder-by-folder guide for the frontend repository.

## Top-Level Layout

```text
frontend/
  package.json
  yarn.lock
  vite.config.ts
  tsconfig*.json
  index.html
  README.md
  ARCHITECTURE.md
  src/
```

## Root Files

- `package.json` — scripts, dependencies, toolchain metadata.
- `yarn.lock` — deterministic dependency resolution for Yarn.
- `vite.config.ts` — Vite bundler/dev server config.
- `tsconfig*.json` — TypeScript compiler rules.
- `index.html` — single SPA HTML shell.
- `README.md` — setup/deploy guide.
- `ARCHITECTURE.md` — this architecture map.

## `src/` (Application Code)

### App bootstrap

- `main.tsx` — React root mount + top-level app start.
- `App.tsx`
  - provider wiring (QueryClient/Auth/Toaster)
  - route setup and auth guard
  - lazy loaded route modules.

### `src/lib/` (Shared application services)

- `api.ts`
  - axios client config
  - auth header injection + token refresh handling
  - stream/fallback request helpers
  - shared API type definitions.
- `auth.tsx`
  - auth context/provider
  - login/logout state and cross-tab sync.
- `format.ts`
  - display formatting helpers and constants.

### `src/pages/` (Route-level modules)

- `Login.tsx` — authentication entry screen.
- `ExpenseDashboard.tsx`
  - shell for tabbed product experience
  - health badge/user menu/lazy tab rendering.

#### `src/pages/dashboard/` (Feature tabs)

- `OverviewTab.tsx`
  - KPI cards, charts, insights and recurring widgets.
- `TransactionsTab.tsx`
  - listing/filtering, edit/delete, export, receipt reparse.
- `AddExpenseTab.tsx`
  - receipt upload scan flow and manual expense entry.
- `BudgetsTab.tsx`
  - budget CRUD and progress visualization.
- `AIAssistantTab.tsx`
  - chat UI, SSE streaming response, fallback UX.

### `src/components/` (Reusable UI pieces)

- `ErrorState.tsx` — standardized error/retry UI block.
- `theme-provider.tsx` — theme context wrapper.

#### `src/components/ui/` (Design system primitives)

Reusable presentational primitives such as:
- `button.tsx`, `card.tsx`, `badge.tsx`
- `input.tsx`, `textarea.tsx`, `select.tsx`
- `dialog.tsx`, `alert-dialog.tsx`, `dropdown-menu.tsx`
- `tabs.tsx`, `progress.tsx`, `skeleton.tsx`

These are shared building blocks used by pages and feature modules.

## Data/Control Flow (High Level)

1. Route renders page/tab module.
2. Page requests data through React Query hooks.
3. Query/mutation calls centralized API client (`lib/api.ts`).
4. Token refresh and auth redirects are handled centrally.
5. Result state drives loading/empty/error/success UI blocks.
6. Mutations invalidate relevant query keys for consistency.

## Styling Strategy

- Tailwind utility-first classes for layout/styling.
- Component primitives (shadcn/Radix based) for consistency/accessibility.
- Domain-level styling and behavior lives in feature tab components.

## Engineering Conventions

- Keep networking logic in `lib/api.ts`.
- Keep pages feature-scoped and avoid cross-feature side effects.
- Prefer explicit UI states (loading/empty/error/retry) for all async sections.
- Keep shared UI controls in `components/ui/` and avoid duplicating primitives.

## Functionality → Module Placement (Where To Edit)

| Functionality | Primary Files | What To Update |
|---|---|---|
| App routing / protected routes | `src/App.tsx`, `src/lib/auth.tsx` | Route guards, redirect behavior, lazy route map |
| Login/session behavior | `src/pages/Login.tsx`, `src/lib/auth.tsx`, `src/lib/api.ts` | Login UX, token lifecycle, return-path behavior |
| API client / request policies | `src/lib/api.ts` | Base URL, interceptors, streaming/fallback helpers |
| Global formatting/constants | `src/lib/format.ts` | Currency/date/category formatters and option lists |
| Dashboard shell layout | `src/pages/ExpenseDashboard.tsx` | Tab wiring, global badges/menu, tab loading |
| Overview analytics UI | `src/pages/dashboard/OverviewTab.tsx` | KPI/charts, insights/recurring rendering, retries |
| Transactions behavior | `src/pages/dashboard/TransactionsTab.tsx` | Filters, pagination, edit/delete/export/reparse UX |
| Add expense flows | `src/pages/dashboard/AddExpenseTab.tsx` | Scan/manual form UX, upload progress, draft confirm |
| Budget UI | `src/pages/dashboard/BudgetsTab.tsx` | Create/delete flow, progress/status visuals |
| AI chat UX | `src/pages/dashboard/AIAssistantTab.tsx` | Streaming, stop/cancel, fallback response behavior |
| Shared error state | `src/components/ErrorState.tsx` | Error + retry visual behavior used across tabs |
| UI primitive behavior/style | `src/components/ui/*` | Reusable control APIs and styling consistency |

## Change Playbook (Quick)

1. **Pick feature row** in the table above.
2. **Edit feature page/module first** (tab/page/lib).
3. **Update shared API/types** in `src/lib/api.ts` if payload/contracts changed.
4. **Ensure UI state completeness** for loading/empty/error/retry.
5. **Run checks**:
   - `yarn lint`
   - `yarn typecheck`
   - `yarn build`

## Ownership By Layer

- **Routing/auth layer:** `src/App.tsx`, `src/lib/auth.tsx`, `src/pages/Login.tsx`
- **Data/service layer:** `src/lib/api.ts`, `src/lib/format.ts`
- **Feature layer:** `src/pages/dashboard/*`
- **Presentation layer:** `src/components/*`, `src/components/ui/*`
