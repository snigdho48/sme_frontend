# Frontend — Universal AI Expense Platform

React + TypeScript dashboard for expense tracking, analytics, budgets, and AI assistant flows.

## Architecture

```text
Browser SPA
   |
   v
Router + Auth Guard
   |
   v
Feature Tabs (Overview / Transactions / Add / Budgets / AI)
   |
   v
React Query + Axios Service Layer
   |
   v
REST + SSE to /api/*
```

## Stack

- React 19
- TypeScript 5
- Vite 7
- Tailwind CSS v4
- shadcn/ui + Radix UI
- TanStack React Query
- React Router
- Axios
- Recharts
- Sonner

## Folder Architecture (What is used for what)

```text
frontend/
  package.json          # scripts + dependency definitions
  yarn.lock             # deterministic dependency resolution
  vite.config.ts        # build/dev server config
  tsconfig*.json        # TypeScript compiler rules
  index.html            # SPA shell
  src/
    main.tsx            # app bootstrap mount
    App.tsx             # providers + routes + auth gate
    lib/
      api.ts            # HTTP client, token refresh, streaming helpers
      auth.tsx          # auth context/provider and session state
      format.ts         # display formatters/constants
    components/
      ErrorState.tsx    # shared error/retry UI state
      ui/               # reusable primitive controls
    pages/
      Login.tsx         # login screen and flow
      ExpenseDashboard.tsx # tab shell and global dashboard controls
      dashboard/
        OverviewTab.tsx     # KPI/charts/insights/recurring
        TransactionsTab.tsx # list/filter/edit/delete/export/reparse
        AddExpenseTab.tsx   # receipt scan + manual entry flow
        BudgetsTab.tsx      # budget CRUD + progress/status
        AIAssistantTab.tsx  # streamed AI chat + fallback path
```

## Functionality → Module Placement (Where to edit)

| Functionality | Edit here first | Also review |
|---|---|---|
| Route/auth guard behavior | `src/App.tsx` | `src/lib/auth.tsx`, `src/pages/Login.tsx` |
| Login/session lifecycle | `src/lib/auth.tsx` | `src/lib/api.ts`, `src/pages/Login.tsx` |
| HTTP client / interceptors | `src/lib/api.ts` | affected feature tabs |
| Overview analytics UX | `src/pages/dashboard/OverviewTab.tsx` | `src/lib/api.ts` types |
| Transaction filters/edit/export/reparse | `src/pages/dashboard/TransactionsTab.tsx` | `src/lib/api.ts`, `src/lib/format.ts` |
| Receipt scan/manual add | `src/pages/dashboard/AddExpenseTab.tsx` | `src/lib/api.ts` |
| Budget UI behavior | `src/pages/dashboard/BudgetsTab.tsx` | `src/lib/api.ts`, `src/lib/format.ts` |
| AI chat streaming/fallback | `src/pages/dashboard/AIAssistantTab.tsx` | `src/lib/api.ts` |
| Shared error/retry rendering | `src/components/ErrorState.tsx` | tab modules |
| Design system primitives | `src/components/ui/*` | feature pages that consume them |

## Environment

Create `.env` (or `.env.local`) in repo root:

```bash
VITE_API_BASE_URL=http://localhost:8000/api
```

Production example:

```bash
VITE_API_BASE_URL=https://example.com/api
```

## Local Development

```bash
yarn install
yarn dev
```

Default local URL: `http://localhost:5173`

## Quality Commands

```bash
yarn lint
yarn typecheck
yarn build
```

## Production Build

```bash
yarn install --frozen-lockfile
yarn build
```

Output directory: `dist/`

## Production Steps (Nginx Static Hosting)

Assumptions:
- Source path: `/srv/frontend`
- Static publish path: `/var/www/frontend`
- Domain: `https://example.com`

1) Build:

```bash
cd /srv/frontend
export VITE_API_BASE_URL="https://example.com/api"
yarn install --frozen-lockfile
yarn build
```

2) Publish:

```bash
sudo mkdir -p /var/www/frontend
sudo rsync -av --delete /srv/frontend/dist/ /var/www/frontend/
sudo chown -R www-data:www-data /var/www/frontend
```

3) Nginx config:

```nginx
server {
    listen 80;
    server_name example.com;
    root /var/www/frontend;
    index index.html;

    location / {
        try_files $uri /index.html;
    }

    location /api/ {
        include proxy_params;
        proxy_pass http://unix:/run/api-upstream.sock:;
    }
}
```

```bash
sudo ln -sf /etc/nginx/sites-available/frontend.conf /etc/nginx/sites-enabled/frontend.conf
sudo nginx -t
sudo systemctl reload nginx
```

4) HTTPS:

```bash
sudo apt install -y certbot python3-certbot-nginx
sudo certbot --nginx -d example.com
sudo certbot renew --dry-run
```

## Production Checklist

- [ ] Correct `VITE_API_BASE_URL`
- [ ] Fresh `dist/` built from latest commit
- [ ] Nginx config valid (`nginx -t`)
- [ ] SPA fallback works (`try_files`)
- [ ] `/api` proxy reaches API service
- [ ] SSL active and renewable
# Frontend — Universal AI Expense Platform

React/TypeScript dashboard for expenses, analytics, budgets, and AI assistant.

## Architecture

```text
Browser SPA (React + Vite)
        |
        v
  Router + Auth Guard
        |
        v
 Dashboard Tabs (Overview/Transactions/Add/Budgets/AI)
        |
        v
 React Query + Axios client
        |
        v
 REST + SSE calls to API service (/api/*)
```

For complete folder-by-folder architecture and module mapping, see `ARCHITECTURE.md`.

## 1) Product Description

The frontend provides a Bangla-first dashboard with five primary workflows:
- Overview analytics
- Transactions management
- Receipt scan/manual add
- Budget tracking
- AI assistant chat with streaming responses

It communicates with API endpoints over REST and SSE, and handles JWT auth with refresh continuity.

## 2) Stack

- React 19
- TypeScript 5
- Vite 7
- Tailwind CSS v4
- shadcn/ui + Radix UI
- TanStack React Query
- React Router
- Axios
- Recharts
- Sonner

## 3) Directory Structure

```text
frontend/
  package.json
  index.html
  src/
    App.tsx
    lib/
      api.ts
      auth.tsx
      format.ts
    components/
      ui/
    pages/
      Login.tsx
      ExpenseDashboard.tsx
      dashboard/
        OverviewTab.tsx
        TransactionsTab.tsx
        AddExpenseTab.tsx
        BudgetsTab.tsx
        AIAssistantTab.tsx
```

For complete folder architecture details (what is used for what), see `ARCHITECTURE.md`.

## 4) Major Modules

- `src/App.tsx`: app shell, providers, route protection
- `src/lib/api.ts`: axios instance, auth headers, token refresh, stream/fallback helpers
- `src/lib/auth.tsx`: auth context, login/logout state
- `src/pages/ExpenseDashboard.tsx`: dashboard tab shell and lazy tab loading
- `src/pages/dashboard/*`: feature-level tab pages

## 5) UI Style & Coding Conventions

- Keep UI Bangla-first but allow mixed Bangla/English inputs.
- Prefer reusable primitives from `components/ui`.
- Keep tab pages feature-focused; avoid cross-tab coupling.
- Use React Query for server state and invalidation.
- Keep API/network logic in `lib/api.ts`, not scattered in components.
- Keep loading/empty/error/retry states explicit for each data block.

## 6) Environment

Create `.env` (or `.env.local`) in frontend repo root:

```bash
VITE_API_BASE_URL=http://localhost:8000/api
```

For production (single domain with API service reverse-proxied at `/api`):

```bash
VITE_API_BASE_URL=https://example.com/api
```

## 7) Local Development

```bash
yarn install
yarn dev
```

Default dev URL: `http://localhost:5173`

## 8) Quality Commands

```bash
yarn lint
yarn typecheck
yarn build
```

## 9) Production Build

```bash
yarn install --frozen-lockfile
yarn build
```

Build output: `dist/`

## 10) Production Deployment (Nginx Static Hosting)

Assumptions:
- Frontend source path: `/srv/frontend`
- Publish path: `/var/www/frontend`
- Domain: `https://example.com`
- API service proxied at `https://example.com/api`

### Step A — Build

```bash
cd /srv/frontend
export VITE_API_BASE_URL="https://example.com/api"
yarn install --frozen-lockfile
yarn build
```

### Step B — Publish files

```bash
sudo mkdir -p /var/www/frontend
sudo rsync -av --delete /srv/frontend/dist/ /var/www/frontend/
sudo chown -R www-data:www-data /var/www/frontend
```

### Step C — Nginx config

Create `/etc/nginx/sites-available/frontend.conf`:

```nginx
server {
    listen 80;
    server_name example.com;
    root /var/www/frontend;
    index index.html;

    location / {
        try_files $uri /index.html;
    }

    location /api/ {
        proxy_pass http://127.0.0.1:8000/api/;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

Enable and reload:

```bash
sudo ln -sf /etc/nginx/sites-available/frontend.conf /etc/nginx/sites-enabled/frontend.conf
sudo nginx -t
sudo systemctl reload nginx
```

### Step D — HTTPS

```bash
sudo apt install -y certbot python3-certbot-nginx
sudo certbot --nginx -d example.com
sudo certbot renew --dry-run
```

## 11) Production Checklist

- Correct `VITE_API_BASE_URL`
- `dist/` rebuilt from latest commit
- Nginx syntax valid (`nginx -t`)
- SPA fallback (`try_files`) works
- `/api` proxy reaches API service
- SSL certificate active and renewable

## 12) Documentation Index

- `README.md` — setup, run, deploy steps
- `ARCHITECTURE.md` — full frontend folder architecture and module responsibility map
