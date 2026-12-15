# POLITEX

React 19 + Vite 8 + TypeScript 7 + Tailwind CSS 4.

## Getting started

```bash
npm install
npm run dev        # http://localhost:3000
```

Copy `.env.example` to `.env` (or `.env.local`) and adjust values.

## Scripts

| Script              | What it does                    |
| ------------------- | ------------------------------- |
| `npm run dev`       | Start dev server (port 3000)    |
| `npm run build`     | Type-check and build to `dist/` |
| `npm run preview`   | Serve the production build      |
| `npm run typecheck` | TypeScript check only           |
| `npm run lint`      | Lint with oxlint                |
| `npm run format`    | Format with Prettier            |

## Structure

```
src/
  api/                 apiClient.ts + one xxxApi.ts per domain (types, service, React Query hooks)
    mastersApi.ts      Masters types, service (REST or mock), cache keys, hooks
    mastersMock.ts     in-memory mock of the Masters REST API
    mastersSeed.ts     mock seed data (Maharashtra geography, categories, departments…)
  app/                 providers + router setup
  assets/              static images, fonts, icons imported by code
  components/          REUSABLE building blocks — no business data inside
    ui/                primitives: Button, Badge, Panel, StatTile, StatusLabel, Dialog
    charts/            LineChart, BarList, DivergingBar, Sparkline
    layout/            AppLayout, Sidebar, Header, HeaderActions
  config/              app config, e.g. sidebar menu (navigation.ts)
  features/            MAIN (domain) components, one folder per feature
    dashboard/
      components/      PollChart, DistrictTable, AlertsPanel, NewsFeed, …
      data/            mock data (replace with src/api/dashboardApi.ts when the backend exists)
      types.ts
      index.ts         public API of the feature — import from '@/features/dashboard'
    masters/
      components/      MasterTable, MasterFormDialog, CsvImportDialog, GeographyView
      configs/         one file per master (geography.ts, category.ts, department.ts, …) + index.ts
      types.ts         MasterConfig, columns and field types, defineMaster()
  hooks/               shared hooks (useNow, useElementWidth)
  lib/                 query client, env, formatting, utils
  pages/               route pages that compose features (dashboard, masters)
  store/               zustand stores (theme-store: light/dark, ui-store: sidebar)
  styles/              index.css — centralized Tailwind theme: light + dark tokens
  test/                test setup
  types/               global type declarations
```

**Rules of thumb**

- A component goes in `components/` if it could be reused by any feature; it takes props and knows nothing about elections.
- A component goes in `features/<name>/components/` if it renders that feature's data.
- Pages only compose features and components; they hold no business logic.
- Colors come from theme tokens in `src/styles/index.css` (`bg-primary`, `text-muted-foreground`, `bg-series-1`…). Don't hard-code colors and don't use `dark:` variants: each token has a light value in `@theme` and a dark value in the `.dark` block, so components follow the theme automatically. To add a color, define it in both places.
- Theme switching goes through `useThemeStore` (`src/store/theme-store.ts`). It starts from the OS preference and remembers the user's choice for the session (sessionStorage, configured in `src/lib/storage.ts`). `<ThemeToggle />` is the reusable switch.
- To add a menu item, add it to `src/config/navigation.ts` and give it a route in `src/app/router.tsx`.

## Calling the API

Same pattern as `my-app`: one shared client, one file per domain.

- `src/api/apiClient.ts` — the only place that touches axios. `apiClient.get/post/put/patch/delete` resolve to the response body, add the `Bearer` token, and turn every failure into an `ApiError { status, code, message }`.
- `src/api/xxxApi.ts` — one file per domain (e.g. `districtsApi.ts`) holding the types, a `xxxService` with one function per endpoint, the cache keys and the `use…` React Query hooks:

```ts
// src/api/districtsApi.ts
import { useQuery } from '@tanstack/react-query'
import { apiClient } from './apiClient'

export interface District {
  id: number
  name: string
}

export const districtService = {
  list: () => apiClient.get<District[]>('/districts'),
  create: (district: Omit<District, 'id'>) => apiClient.post<District>('/districts', district),
}

export const districtKeys = { all: ['districts'] as const }

export const useDistricts = () =>
  useQuery({ queryKey: districtKeys.all, queryFn: districtService.list })
```

Components then just `import { useDistricts } from '@/api/districtsApi'`. Never call axios or `apiClient` from a component.

Import from `src` using the `@/` alias, e.g. `import { cn } from '@/lib/utils'`.

## Masters

The sidebar's **Masters** menu expands to one entry per master (Geography, Complaint categories, Departments, Officers, Users, Roles, Schemes, Holidays, Message templates…), each at `/masters/:key`. Each one supports search, filters, sorting, pagination, add / edit / duplicate, activate / deactivate, delete (only when nothing uses the record), CSV import with row-level errors, a CSV template and CSV export of all matching rows. List state lives in the URL, so links are shareable and Back works.

**One constituency per installation.** The product is sold to one MLA at a time, so every master is scoped to a single assembly constituency. The demo data is for **217 – Sangamner** (Ahilyanagar district, Shirdi Lok Sabha):

- **Constituency profile**: the one record that changes per customer: AC number, district, Lok Sabha seat, MLA name and office contact (used as `{mla_name}` / `{office_phone}` in message templates). Edit only.
- **Geography & booths**: the constituency at the top, then ZP gat > PS gan > Gram Panchayat > Village for rural areas and Municipal Council > Prabhag for the town, with polling booths (EC part numbers, voters on roll) under villages and prabhags. Voter totals roll up from booths.
- **Government offices** and **Officers** (Tahsil, Panchayat Samiti, Nagar Parishad, MSEDCL, PWD, ZP water supply, …; Talathis and Gram Sevaks with their jurisdiction), **grievance categories** an MLA office handles (drinking water, 7/12 and ferfar, roads, transformers, Ladki Bahin, crop insurance, canal water), **Cadre (karyakarta)** by ZP gat / PS gan / GP / booth, MLA-office **roles**, **channels** (Janata Darbar, office visit, karyakarta…), **statuses** and Marathi **message templates**.

The seed in `src/api/mastersSeed.ts` is sample data: village names are real Sangamner-area names, but the gat / gan / GP grouping, booth list, voter counts, codes and people are illustrative. For a new customer, edit `CONSTITUENCY` at the top of that file (or the Constituency profile screen) and load the official lists (EC part list, LGD directory, office contacts) with each master's CSV import.

**Mock or real API.** `VITE_USE_MOCK_API=true` (the default) uses the in-memory mock in `src/api/mastersMock.ts`, with 300 ms latency; set it to `false` to call the REST endpoints in `src/api/mastersApi.ts` (`GET /masters/:key`, `POST /masters/:key`, …). To simulate API failures, run `localStorage.setItem('mock-api-fail', '1')` in the browser console (remove the key to stop).

**Adding a master** — create `src/features/masters/configs/<key>.ts`, add it to the list in `configs/index.ts`, and add a sub-menu entry under Masters in `src/config/navigation.ts`:

```ts
export const wardCommittee = defineMaster({
  key: 'ward-committee',
  title: 'Ward committees',
  description: 'Committees per ward.',
  defaultSort: 'name.en',
  columns: [columns.name, columns.code, columns.status],
  fields: [fields.code, fields.name(), fields.active],
  schema: z.object({
    code: fieldSchemas.code,
    name: fieldSchemas.localName(),
    active: fieldSchemas.active,
  }),
  importMapping: { Code: 'code', ...nameImport, Active: 'active' },
})
```

Field types: `text`, `number`, `date`, `textarea`, `switch`, `tags`, `select`, `multi-select`, `async-select` (options from another master), `cascading-select`, `language-pair` (English + हिन्दी + मराठी) and `template` (message with placeholder chips). Add `readOnly: true` for system-managed lists, `hasHierarchy: true` for parent/child records and `detail` for an expandable related grid (as Departments do with Officers). The mock needs a seed table with the same key in `mastersSeed.ts`.
