# Masters module — plan (Step 0, revision 2)

Status: **approved** (font option a; other questions on the recommended defaults). **P1 done** — see §10.

This revision follows the updated brief (Vite/Vitest tooling rules, no Playwright, no MSW).

---

## 0. Current state of the repo

- **Git.** `git init` was run and the untouched project is committed as `c6a81b1 chore: baseline…`.
  The local identity is `user.name=$USERNAME`, `user.email=ai@strateena.com`.
- **Install.** The earlier install **did complete** (0 vulnerabilities). The uncommitted `package.json` /
  `package-lock.json` changes are:
  `material-react-table 3.2.1`, `@mui/material 7.3.11`, `@mui/icons-material 7.3.11`,
  `@mui/x-date-pickers 8.29.6`, `@emotion/react 11.14.0`, `@emotion/styled 11.14.1`, `dayjs 1.11.23`,
  `i18next 27.2.12`, `react-i18next 18.0.3`.
  - `@playwright/test` was added earlier and has now been **uninstalled**, per this brief.
  - These packages will be committed with P1 once you approve. If you'd rather not keep them,
    `git checkout package.json package-lock.json && npm ci` reverts them.
- **Health.** Lint, type-check and tests pass on the baseline (3 files, 4 tests).

### Baseline build (`npm run build`, before any Masters code)

| Output | Size | gzip |
| --- | --- | --- |
| `index.html` | 1.02 kB | 0.59 kB |
| `assets/index-*.css` | 33.52 kB | 6.98 kB |
| `assets/index-*.js` (single chunk: everything, including the dashboard) | **533.23 kB** | **163.98 kB** |

The baseline **already** triggers Vite's ">500 kB chunk" warning. It's a pre-existing issue and I won't touch it.
The target after each phase: this entry chunk stays ≤ 533.23 kB. All MUI, MRT and Masters code goes into lazy chunks.

---

## 1. Step 0 report

### 1.1 Installed versions

| Package | Version | Note |
| --- | --- | --- |
| react / react-dom | 19.3.1 | |
| @mui/material | 7.3.11 | **newly added** (not in the original project) |
| material-react-table | 3.2.1 | **newly added** |
| tailwindcss / @tailwindcss/vite | 4.3.5 / 4.3.5 | |
| @tanstack/react-query | 5.108.6 | + devtools |
| react-router | 8.5.3 | `createBrowserRouter` data router |
| react-hook-form / @hookform/resolvers | 7.93.0 / 7.0.12 | |
| zod | 4.6.7 | |
| i18next / react-i18next | 27.2.12 / 18.0.3 | **newly added** |
| vitest | 5.1.2 | jsdom 29.1.1, `globals: true`, `css: true`, setup `src/test/setup.ts` |
| @testing-library/react / user-event | 16.3.3 / 14.6.14 | + jest-dom 8 |
| State library (`src/store`) | zustand 5.1.0 | `persist` → sessionStorage (`src/lib/storage.ts`) |
| @fontsource/* | **not installed** | see Q3 |

### 1.2 Script names (the ones I'll run after each phase)

| Purpose | Command |
| --- | --- |
| Lint | `npm run lint` (→ `oxlint`) |
| Type-check | `npm run typecheck` (→ `tsc -b`) |
| Test | `npm run test:run` (→ `vitest run`; `npm test` is watch mode) |
| Build | `npm run build` (→ `tsc -b && vite build`) |

### 1.3 Differences between the brief and the repo

| The brief says | The repo actually has | What I'll do |
| --- | --- | --- |
| "existing MUI theme" | **No MUI theme.** The original project had no MUI at all. | Create `src/styles/mui-theme.ts`, which bridges to the existing tokens (§3) |
| "existing CSS layer setup (MUI layer before utilities)" | **None.** `index.css` is `@import 'tailwindcss'` + `@theme` + `@layer base`. | Add **one line** to `index.css` (Q1) |
| ESLint config | **No ESLint.** Lint is **oxlint** (`.oxlintrc.json`: react, typescript, oxc, import, jsx-a11y). It already enforces `react/only-export-components` (Fast Refresh) and `react/exhaustive-deps`. | Follow the oxlint rules. No ESLint will be added. |
| "existing loading fallback" | **None.** No `Suspense` or `lazy` anywhere. The only pulse is the "LIVE" dot. | Add `src/components/ui/page-loader.tsx` (token-styled skeleton) as the single fallback (Q4) |
| "fonts come from @fontsource imported in the entry" | No @fontsource. `--font-sans: 'Inter', …` but Inter is **never loaded**, so the dashboard renders in the OS font today. | Q3 |
| `.env` contents | `VITE_APP_NAME`, `VITE_API_BASE_URL`, `VITE_API_PROXY_TARGET`. No secrets. `.env` is gitignored. | Add `VITE_USE_MOCK_API=true` to `.env.example`, `env.ts`, `env.d.ts` and the README |
| `/public/templates/` | `public/` only has `favicon.svg` | Create it (§6) |

### 1.4 Conventions observed

- **Path alias.** `@/` → `src/` (vite `resolve.alias` + tsconfig `paths`). Used in every cross-folder
  import; sibling imports use `./`.
- **Exports.** Named exports only, and every component is a `function` declaration.
  Props live in a local `interface XProps`. Features expose a barrel (`features/dashboard/index.ts`),
  and pages import from `@/features/<name>`.
- **Files.** kebab-case. The exception is `src/api/apiClient.ts`; the README asks for `src/api/xxxApi.ts` per domain
  (types + `xxxService` + `xxxKeys` + `useXxx` hooks), and components never call axios or `apiClient`.
- **TypeScript.** Strict mode with `noUncheckedIndexedAccess`, `noUnused*`, `erasableSyntaxOnly` (no enums or
  parameter properties) and `verbatimModuleSyntax` (`import type`).
- **Styling.** Token classes only (`bg-card`, `text-muted-foreground`, `bg-critical`, `text-on-accent`,
  `shadow-card`…), with **no `dark:` variants**. Dark values live in the `.dark` block, toggled on `<html>` by
  `theme-store`. Status is always icon + label (`StatusLabel`). Focus style is
  `focus-visible:ring-2 focus-visible:ring-primary/50`. Primitives use `cva` (`Button`, `Badge`) + `cn()`.
- **Routes.** `router.tsx` auto-creates a `PlaceholderPage` route for every `allNavItems` entry except `/`.
  Real pages are added as children of the `AppLayout` route. `PlaceholderPage` reads the nav item for its
  icon, label and description.
- **Navigation.** `mainNavigation: NavSection[]` + `footerNavigation`. The header title comes from
  `findNavItem(pathname)`, which is an **exact match**, so `/masters/geography` would show "Not found" (§5).
- **Tests.** Co-located files using Vitest globals, Testing Library **role + name queries**
  (`getByRole('region', { name: /…/i })`), and one short `it` per behaviour. Router components are wrapped in
  `MemoryRouter`. `src/test/setup.ts` only imports jest-dom.
  jsdom lacks `matchMedia`, `ResizeObserver` and `IntersectionObserver`, so `use-element-width.ts` guards
  against the missing `ResizeObserver`.

---

## 2. Approach

- **Grid:** Material React Table 3.2.1 on MUI 7.3. I chose MUI 7 rather than 9 because MRT 3.x is tested on
  v6/v7, and `@mui/x-date-pickers` is a hard peer dependency of MRT.
- **Keeping the dashboard bundle flat:**
  - Everything that imports MUI, MRT or i18next is reached only through `React.lazy`.
  - `providers.tsx` and `main.tsx` get **no** MUI imports.
  - A `MuiProvider` (StyledEngineProvider + ThemeProvider + LocalizationProvider) is mounted inside the lazy
    masters and styleguide chunks.
  - Lazy-loaded: `masters-page`, `master-detail-page`, `styleguide-grid-page` and `csv-import-dialog`.
    The brief names only master-detail and the import dialog, but `masters-page` and the styleguide also pull in
    MUI, so they must be lazy too or the entry chunk grows.
- **`CssBaseline` is not used**, because it would restyle the dashboard.

---

## 3. MUI theme bridge and CSS layers

1. **CSS layers (needs approval, Q1).** I'd add one line at the top of `src/styles/index.css`:
   `@layer theme, base, mui, components, utilities;`. With `<StyledEngineProvider enableCssLayer>`, Emotion
   output goes into `@layer mui`, so Tailwind utilities override MUI **without `!important`**.
   No other line of `index.css` changes.
2. **Palette must be concrete colours.** MRT calls `alpha()` / `darken()` / `lighten()` on
   `theme.palette.primary.main`, `background.default`, `warning.*` and `info.main` (verified in
   `material-react-table/dist/index.esm.js`). MUI's colour helpers can't parse `var(--…)` or `oklch(…)`, so:
   - `mui-theme.ts` reads the tokens with `getComputedStyle(document.documentElement)`.
   - It converts `oklch` → `rgb` with a ~20-line pure function in `src/lib/color.ts` (unit-tested).
   - It rebuilds the theme when `theme-store` changes, which also gives `palette.mode` light/dark.
   - Token → MUI mapping:

     | MUI palette | Token |
     | --- | --- |
     | `primary` | `--color-primary` |
     | `background.paper` | `card` |
     | `background.default` | `background` |
     | `text.primary` / `text.secondary` | `foreground` / `muted-foreground` |
     | `divider` | `border` |
     | `error` / `warning` / `success` | `critical` / `warning` / `good` |
     | `info` | `series-1` |

   - Typography inherits `--font-sans`, and the shape radius matches `rounded-lg`.
   - No new colour values are introduced.

---

## 4. File list

`(new)` unless marked `(edit)`. Component files export components only. Hooks, constants, configs and types go
in their own files (Fast Refresh / `only-export-components`).

### P1 — DataGrid, cells, styleguide
```
src/components/data-grid/
  data-grid.tsx               MRT wrapper (component only)
  data-grid-toolbar.tsx       search, filters, saved views, density, columns, export, toolbarActions
  data-grid-bulk-bar.tsx      "N selected" + bulk actions + clear
  data-grid-cards.tsx         <768px stacked cards
  data-grid-states.tsx        skeleton / empty with CTA / error with Retry
  cells.tsx                   StatusChip, PriorityChip, DateCell, SlaCell, MaskedCell (components)
  cell-renderers.ts           statusChip(), priorityChip()… column `Cell` factories (non-component exports)
  use-grid-url-state.ts       GridQuery <-> URLSearchParams
  use-grid-export.ts          all-pages CSV export
  saved-views.ts              ViewStore interface + localStorage store
  types.ts                    GridColumn, GridQuery, GridResult, actions, permissions
  index.ts
  data-grid.test.tsx  use-grid-url-state.test.ts  saved-views.test.ts  cells.test.tsx
src/components/ui/page-loader.tsx      shared Suspense fallback (Q4)
src/components/ui/confirm-dialog.tsx   reused by P2
src/app/mui-provider.tsx               StyledEngineProvider(enableCssLayer) + ThemeProvider + LocalizationProvider
src/styles/mui-theme.ts                token bridge
src/lib/color.ts (+ .test.ts)          oklch → rgb
src/lib/csv.ts (+ .test.ts)            RFC 4180 parse (quotes, CRLF, BOM, Devanagari), validate, export (UTF-8 BOM)
src/lib/permissions.ts                 Permission type + can()
src/store/session-store.ts             mock current role (admin/operator/viewer)
src/i18n/index.ts, src/i18n/locales/{en,hi,mr}/{common,grid}.json   (only loaded by the lazy chunks)
src/pages/styleguide-grid-page.tsx     DEV only: loading, empty, error, selected states + role and failure toggles
src/test/render-with-providers.tsx     MUI theme + QueryClient(retry: false) + MemoryRouter + i18n
src/test/setup.ts          (edit)      matchMedia, ResizeObserver, IntersectionObserver mocks
src/styles/index.css       (edit)      the @layer order line (Q1)
src/app/router.tsx         (edit)      lazy /styleguide/grid behind import.meta.env.DEV
src/config/navigation.ts   (edit)      prefix-matching findNavItem + DEV-only hidden entry for the styleguide title
```

### P2 — MasterGrid, dialogs, CSV import, mock adapter
```
src/types/masters.ts                   MasterRecord, entity types, ListParams, ImportResult (OpenAPI-replaceable)
src/lib/env.ts             (edit)      VITE_USE_MOCK_API: z.stringbool().default(true)
src/types/env.d.ts         (edit)      declare VITE_USE_MOCK_API
.env.example, README.md    (edit)      document VITE_USE_MOCK_API
src/api/masters/masters-client.ts      MastersClient interface + REST implementation over apiClient
src/api/masters/mock-adapter.ts        in-memory store, 300 ms latency, filter/sort/paginate, failure flag
src/api/masters/index.ts               picks the client from env.VITE_USE_MOCK_API (the one-file swap)
src/api/masters/seed/{geography,catalog,people,lookups}.ts
src/api/masters/mock-adapter.test.ts
src/api/mastersApi.ts                  README convention: masterKeys + React Query hooks over api/masters
src/features/masters/
  define-master.ts                     defineMaster() + MasterConfig / FieldDef types
  components/master-grid.tsx
  components/master-form-dialog.tsx
  components/form-fields.tsx           one renderer per field type
  components/csv-import-dialog.tsx     lazy (React.lazy + Suspense + PageLoader)
  components/csv-worker.ts             new Worker(new URL('./csv-worker.ts', import.meta.url), { type: 'module' })
  hooks/use-master-mutations.ts, hooks/use-csv-parse.ts (main thread ≤ 5,000 rows, Worker above that)
  index.ts
  master-form-dialog.test.tsx, csv-import-dialog.test.tsx, define-master.test.ts (schemas)
public/templates/*.csv                 see §6
```

### P3 — Geography, Category, Department + routing
```
src/features/masters/components/geo-tree.tsx, geography-screen.tsx, master-list-nav.tsx, officer-grid.tsx
src/features/masters/configs/{geography,complaint-category,department,officer}.ts
src/features/masters/configs/index.ts  registry
src/pages/masters-page.tsx             /masters → redirect to /masters/geography
src/pages/master-detail-page.tsx       /masters/:key → registry lookup; unknown key → NotFoundPage
src/app/router.tsx         (edit)      lazy masters routes; /masters dropped from placeholderRoutes
src/config/navigation.ts   (edit)      Masters nav item
```

### P4 — Remaining masters, i18n, a11y and responsive pass, tests, docs
```
src/features/masters/configs/{priority,status,channel,language,user,role,cadre-member,scheme,holiday,message-template}.ts
src/features/masters/components/placeholder-chips.tsx
src/i18n/locales/{en,hi,mr}/masters.json
docs/masters.md
tests: add-village, edit-category, import-with-bad-row, filter-and-export (component tests, no Playwright)
```

---

## 5. Routes and navigation (minimal edits)

```ts
// router.tsx
const MastersPage = lazy(() => import('@/pages/masters-page').then((m) => ({ default: m.MastersPage })))
// …same for MasterDetailPage and StyleguideGridPage; each element is wrapped in <Suspense fallback={<PageLoader />}>
placeholderRoutes = allNavItems.filter((i) => i.path !== '/' && i.path !== '/masters')
children: [
  …,
  { path: 'masters', element: <MastersPage /> },
  { path: 'masters/:key', element: <MasterDetailPage /> },
  ...(import.meta.env.DEV ? [{ path: 'styleguide/grid', element: <StyleguideGridPage /> }] : []),
]
```

- **`navigation.ts`.** Add the Masters item (`Database` icon) in a new **"Administration"** section (Q6).
  `findNavItem` falls back to the longest `path + '/'` prefix, which is a 3-line change; no existing route has
  sub-paths. A DEV-only hidden entry gives `/styleguide/grid` a header title without adding a sidebar link.
- **No layout component changes.** The language switcher sits in the Masters toolbar (Q5).

---

## 6. Component and API contracts

### 6.1 `DataGrid<T>`
```ts
interface GridQuery { page: number; pageSize: number; sort: { id: string; desc: boolean }[];
                      search: string; filters: Record<string, string | string[]> }
type GridColumn<T> = MRT_ColumnDef<T> & {
  sensitive?: boolean                    // masked by default; masked in export unless reveal permission
  filter?: { type: 'text' | 'select' | 'multi-select' | 'boolean' | 'date-range'; options?: Option[] }
  card?: 'title' | 'subtitle' | 'badge' | 'meta' | 'hidden'
}
interface DataGridProps<T> {
  columns: GridColumn<T>[]
  fetcher: (q: GridQuery) => Promise<{ rows: T[]; total: number }>
  queryKey: QueryKey
  rowId: (row: T) => string
  toolbarActions?: ReactNode
  rowActions?: (row: T) => RowAction<T>[]
  bulkActions?: BulkAction<T>[]
  onRowClick?: (row: T) => void
  savedViews?: boolean | ViewStore
  initialState?: Partial<GridQuery> & { columnVisibility?; columnPinning?; density? }
  permissions?: { export?: boolean; reveal?: boolean; select?: boolean }
  exportFileName?: string
  // additions — Q7
  id: string                             // URL param namespace + saved-view namespace
  syncUrl?: boolean                      // default true; false for the nested officer grid
  renderDetailPanel?: (row: T) => ReactNode
  empty?: { title: string; description?: string; action?: ReactNode }
}
```

**Behaviour**
- **Server mode.** `manualPagination/Sorting/Filtering` + `useQuery({ placeholderData: keepPreviousData })`.
- **Row virtualization** is off by default (pages are ≤ 100 rows) and always off under Vitest, so rows render in tests.
- **URL state.** Params look like `?{id}.q=&{id}.sort=name,-code&{id}.page=2&{id}.size=50&{id}.f.status=active`.
  - Search is debounced 300 ms and uses `replace`. Page, sort and filter changes use `push`, so Back works.
  - Params are parsed with zod; bad values fall back to defaults.
- **Defaults.** Compact density, sticky header, select and actions columns pinned, visibility menu, density
  toggle, MRT keyboard cell navigation, and Enter opens the row.
- **Export.** Fetches all pages of the current query in chunks of 500, then `lib/csv.ts` → download.
  Masked columns stay masked unless the user has reveal permission.
- **Saved views.** `ViewStore { list(gridId); save(gridId, view); remove(gridId, id) }`, backed by localStorage.
- **Accessibility.** `aria-live="polite"` "Showing 1–25 of 412". Every icon button is labelled, and focus rings
  use the existing ring token.
- **Below 768px** rows render as stacked cards.

### 6.2 `defineMaster`
```ts
defineMaster<T extends MasterRecord, I>({
  key, titleKey, columns, fields, schema, api, defaultSort,
  permissions?,         // { create, update, deactivate, delete, import, export, reveal } → Permission keys
  importMapping?,       // { 'CSV header': field }
  hasHierarchy?,        // parentId-aware (category > subcategory)
  readOnly?,            // Q8
  detailPanel?, icon?, group?,
})
type FieldDef = { name; labelKey; required?; helpKey?; colSpan?: 1 | 2; hidden?: (v) => boolean } & (
  | { type: 'text' | 'textarea' | 'number' | 'switch' }
  | { type: 'select' | 'multi-select'; options: Option[] }
  | { type: 'async-select'; load: (q: string) => Promise<Option[]>; multiple?: boolean }
  | { type: 'cascading-select'; levels: { name; labelKey; load: (parentId?: string) => Promise<Option[]> }[] }
  | { type: 'language-pair'; locales: ('hi' | 'mr')[] })   // { en, hi?, mr? }; inputs carry lang="hi"/"mr"
```

`MasterGrid` gives every master the following:
- search, filter, sort, add, edit, duplicate (copies the row with `code` cleared)
- an active/inactive toggle and a status filter, plus deactivate with a confirm dialog
- delete only when `usageCount === 0`; otherwise only deactivate is offered, with the reason shown
- CSV import, template download and export

### 6.3 Mock API — the brief's interface plus additions (Q7)
```ts
interface MasterApi<T, I> {
  list(p: ListParams): Promise<Paginated<T>>   // reuses the existing Paginated<T> from apiClient.ts
  get(id); create(input); update(id, input); deactivate(id)
  activate(id)                                 // + toggle back
  remove(id)                                   // + rejects ApiError 409 'IN_USE' if referenced
  importCsv(rows, { validOnly }): Promise<ImportResult>   // { created, updated, failed: { line, reason }[] }
}
interface GeographyApi extends MasterApi<GeoNode, GeoInput> {
  children(parentId | null, p?); path(id); move(id, newParentId); searchTree(q)   // + tree support
}
```
- **Errors.** The mock throws the same `ApiError` as `apiClient`.
- **Latency** is 300 ms, set to 0 in tests.
- **Failure simulation.** `localStorage['mock:failRate']` (0–1), with a toggle on the styleguide page.
- **The one-file switch** is `src/api/masters/index.ts`:
  `export const mastersClient = env.VITE_USE_MOCK_API ? mockMastersClient : restMastersClient`.
- **Seed** follows the brief. Gram panchayats aren't specified, so I'd use **12 (2 per taluka)** (Q9).
  The ULB sits under Pune. Booths sit under wards.
  LGD, Census and EC codes are **synthetic**, well-formed but not real.

### 6.4 CSV
- **Parsing.** `lib/csv.ts` contains pure functions, tested directly.
  - Files of **5,000 data rows or fewer** parse on the main thread.
  - Larger files go to `csv-worker.ts`, which imports the same `lib/csv.ts`.
  - Rows are counted by a fast newline scan after reading the file.
  - jsdom has no `Worker`, so tests cover the parse functions plus a hook test with the Worker stubbed.
- **Templates (Q2).** Fetched from `/templates/{key}.csv`. I'll ship static templates for every importable master
  in `public/templates/`, plus a unit test asserting each template's headers equal the config's `importMapping`
  keys (catches drift). If a template is missing (404), the dialog generates one from `importMapping`.
  This keeps the "new master = one config file" promise, with a static template optional.

---

## 7. Assumptions

1. i18n covers only the new grid and masters code. The dashboard, sidebar and header stay English.
   The "Masters" nav label is English like its siblings.
2. Saved views use localStorage (as briefed). Existing preferences stay in sessionStorage.
3. Dates use `Intl` in the active locale (`en-IN` / `hi-IN` / `mr-IN`). `src/lib/format.ts` is untouched.
4. There's no PapaParse and no `@mui/x-tree-view`: the CSV parser and ARIA tree are in-house.
5. Permissions use a mock `session-store` role (admin / operator / viewer), switchable on the styleguide page.
   Keys look like `masters.<key>.<action>` and `pii.reveal`.
6. "Users & roles" are two configs, `user` and `role`.
7. Template placeholders: `{ticket_no} {citizen_name} {category} {department} {officer_name} {due_date}
   {status} {link}`. Unknown ones fail validation.
8. Manual check at 1440 and 390 widths, light and dark: I have no browser tool in this session, so I'll review
   layouts via the dev server plus code. **I'm not asking for a screenshot tool**, but say if you'd like one.

---

## 8. Questions (● = blocks P1)

- **● Q1 CSS layers.** The brief assumes an existing "MUI layer before utilities" setup, and none exists.
  Can I add the single line `@layer theme, base, mui, components, utilities;` at the top of
  `src/styles/index.css`? Without it, Tailwind can't override MUI without `!important`.
- **● Q2 Keep the installed packages?** The 9 packages listed in §0 are installed but uncommitted.
  Can I keep them? (MUI is pinned to 7.3 for MRT compatibility.)
- **● Q3 Fonts.** @fontsource isn't installed, and Inter is currently **not loaded at all**, so the dashboard uses
  the OS font. The options:
  - **(a)** Add `@fontsource/noto-sans-devanagari@5.3.2` only, imported from the **lazy masters chunk**. It fixes
    Marathi and Hindi rendering, and the dashboard is unchanged. *(recommended)*
  - **(b)** Also add `@fontsource/inter@5.3.2` in `main.tsx` as the brief says. This visibly changes the dashboard
    font and adds `@font-face` CSS to the entry, so "the dashboard bundle must not grow" can't be met for CSS.
  - **(c)** No fonts; rely on OS fallbacks.

  Option (a) still needs `'Noto Sans Devanagari'` appended to `--font-sans` in `index.css`, which is a token edit.
- **Q4 Loading fallback.** None exists. Is a new `src/components/ui/page-loader.tsx` OK as the shared one?
- **Q5 Language switcher.** Masters toolbar only (layout untouched), or `HeaderActions`?
  I'd default to the **Masters toolbar**.
- **Q6 Navigation.** Is a new "Administration" section OK? And should `/masters` redirect to `/masters/geography`?
- **Q7 API additions.** Do these extra props and methods look right?
  - DataGrid props: `id`, `syncUrl`, `renderDetailPanel`, `empty`
  - API methods: `activate`, `remove`, `children`, `path`, `move`, `searchTree`
- **Q8 Read-only masters.** "Every master supports add/edit/deactivate/import" conflicts with status, channel and
  language being read-only. I'd exempt those three from mutations and import, while they keep search, filter,
  sort and export.
- **Q9 Seed.** Are 12 gram panchayats and a ULB under Pune OK?

---

## 9. Phase gate (every phase)

Each phase ends with the following steps:
1. `npm run lint`, `npm run typecheck`, `npm run test:run` and `npm run build`, all passing.
2. Entry-chunk size compared with 533.23 kB.
3. A commit with a clear message.
4. A report of files created, files modified and why, commands and results, the bundle delta, and open questions.

---

## 10. Progress log

### P1 — DataGrid, cells, styleguide (done)

Deviations from the plan, each small:
- Locale files are typed `.ts` modules (`src/i18n/locales/{en,hi,mr}/*.ts`), not JSON. tsconfig has no
  `resolveJsonModule`, and the `Translation<typeof en>` type makes a missing hi/mr key a type error.
- Filters use one toolbar "Filters" panel plus removable chips, instead of MRT's per-column header filters.
  The same UI then works in both table and card layouts.
- The `date-range` filter type is deferred until a master needs it (none in P1).
- The `GridColumn.renderValue` / `exportValue` helpers render the same value in table cells, cards and CSV.

Bundle (production):

| Asset | Baseline | After P1 | Why it changed |
| --- | --- | --- | --- |
| Entry JS | 533.23 kB (163.98 gz) | 533.34 kB (164.02 gz) | +0.11 kB: `findNavItem` prefix lookup and the `PageLoader` import in the router |
| Entry CSS | 33.52 kB (6.98 gz) | 37.45 kB (7.60 gz) | Tailwind builds one global stylesheet from every class in `src`, including the new grid. Unavoidable without changing the Tailwind setup. |
| MUI, MRT, i18n | — | not in the production build | Only the DEV-only styleguide imports them so far |
