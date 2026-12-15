# Masters module — plan (Step 0)

Status: **awaiting approval**. No code has been written. Baseline before any change:
`npm run lint` clean, `npm run typecheck` clean, `vitest run` 3 files / 4 tests passing.

---

## 1. What is actually installed

| Library | Brief assumes | Installed |
| --- | --- | --- |
| react / react-dom | yes | **19.3.1** |
| @mui/material | yes | **not installed** |
| material-react-table | yes | **not installed** |
| tailwindcss (+ @tailwindcss/vite) | yes | **4.3.5** |
| @tanstack/react-query | yes | **5.108.6** (+ devtools) |
| react-router | yes | **8.5.3** (`createBrowserRouter`, data router) |
| react-hook-form / @hookform/resolvers | yes | **7.93.0 / 7.0.12** |
| zod | yes | **4.6.7** |
| i18next / react-i18next | yes | **not installed** |
| vitest | yes | **5.1.2** (jsdom 29, Testing Library 16, jest-dom) |
| state library (src/store) | — | **zustand 5.1.0** (`persist` → sessionStorage via `src/lib/storage.ts`) |
| Playwright | "if present" | **not installed** |
| Others present | | axios 1.22, sonner (toasts), lucide-react (icons), cva + clsx + tailwind-merge (`cn`), oxlint, prettier, TypeScript 7.0.2, Vite 8.4.1 |

Three facts that change the brief:

1. **There is no Material UI in this project.** No MUI theme, no Emotion, and no CSS-layer setup for MUI.
   All UI is Tailwind + `cva` primitives (`Button`, `Badge`, `Panel`, `StatTile`, `StatusLabel`).
   "Use the existing MUI theme / layer setup" can't be done because neither exists. See Q1 and Q2.
2. **There is no i18n.** Every label in the app is a hard-coded English string, including nav labels. See Q3.
3. **The project is not a git repository** (`git status`: "not a git repository"). "Commit after each
   phase" isn't possible yet. See Q5.

---

## 2. Conventions observed (I will follow these)

- **Files:** kebab-case (`dashboard-page.tsx`, `use-element-width.ts`, `theme-store.ts`).
  **Exception:** `src/api/apiClient.ts`, and the README says each domain gets `src/api/xxxApi.ts` (camelCase).
- **Exports:** named exports only, no default exports. Function components (`export function X()`).
  Props are declared as a local `interface XProps`. Each feature has a barrel `features/<name>/index.ts`
  that is its public API, and pages import from `@/features/<name>`.
- **Imports:** the `@/` alias, with `import type` (`verbatimModuleSyntax`).
- **Strict TS:** `noUncheckedIndexedAccess`, `noUnused*`, `erasableSyntaxOnly`. No enums and no
  parameter properties, so I'll use `as const` unions.
- **Styling:** token classes only (`bg-card`, `text-muted-foreground`, `bg-critical`, `text-on-accent`…), and
  **no `dark:` variants**. Each token has a light value in `@theme` and a dark value in the `.dark` block of
  `src/styles/index.css`. Dense "terminal" look: `text-xs`/`text-[13px]`, `rounded-xl border bg-card shadow-card`
  cards, `Panel` with a mono `code` badge. Focus style: `focus-visible:ring-2 focus-visible:ring-primary/50`.
  Status is always icon + label (`StatusLabel`), never colour alone.
- **Routes:** `src/app/router.tsx`. Every `NavItem` in `src/config/navigation.ts` automatically gets a
  `PlaceholderPage` route (`placeholderRoutes = allNavItems.filter(path !== '/')`). Real pages are added as
  children of the `AppLayout` route.
- **Sidebar and header:** `mainNavigation: NavSection[]` (title + items `{label, path, icon, description?, badge?}`)
  and `footerNavigation`. The header title comes from `findNavItem(pathname)`, which is an **exact match** (see §5).
- **API:** components never touch axios. `apiClient.get/post/put/patch/delete` → body, errors are
  normalised to `ApiError {status, code, message, details}`, and lists use `Paginated<T> {items, page, pageSize, total}`.
  Per-domain file = types + `xxxService` + `xxxKeys` + `useXxx` React Query hooks.
- **Tests:** co-located `*.test.tsx`, Vitest globals (`describe/it/expect`), Testing Library with
  **role/name queries** (`getByRole('region', {name: /…/i})`). Short `it` sentences. Router-dependent
  components get wrapped in `MemoryRouter`. `src/test/setup.ts` only imports jest-dom.
- **Lint:** oxlint with react, jsx-a11y and import plugins. `no-console` warns, and so does `only-export-components`.

---

## 3. Recommended approach for the grid stack (needs your decision, Q1)

**Option A (as briefed, recommended):** install the Material React Table stack. These are the exact packages
because MRT has hard peer deps:

```
material-react-table@3.2.1   @mui/material@^7.3   @mui/icons-material@^7.3
@mui/x-date-pickers@^8       @emotion/react@^11  @emotion/styled@^11   dayjs@^1.11
```

- **Why MUI 7 and not the latest MUI 9:** MRT 3.2.1 declares `@mui/material >=6` but was built and tested against
  v6/v7. MUI 9 is outside what MRT has been tested with, and `@mui/x-date-pickers@9` requires MUI ≥7.3 anyway.
  If MRT works cleanly on 9, I can bump it later.
- **Bundle:** I'd lazy-load the Masters and styleguide routes (`lazy:` in the data router) and mount MUI's
  providers only inside them. The dashboard bundle then stays unchanged and pays nothing for MUI.
- **Theme bridge (new file `src/styles/mui-theme.ts`):** MUI palette, typography, shape and density read the
  existing tokens, with `colorSchemes` + `colorSchemeSelector: '.dark'` so MUI follows `theme-store`'s class.
  No `CssBaseline`, because it would reset the dashboard. I'll confirm after install whether MUI 7's
  CSS-variable mode accepts `oklch(...)`/`var(--color-*)` palette values with `alpha()` manipulation. If it
  doesn't, I'll resolve the tokens to concrete values at runtime when the theme changes.
- **Tailwind over MUI without `!important`:** `<StyledEngineProvider enableCssLayer>` puts Emotion styles in
  `@layer mui`, and **one line** is added at the top of `src/styles/index.css`:
  `@layer theme, base, mui, components, utilities;`. Utilities then beat MUI by layer order.
  This is the only theme-file change in this approach. It's unavoidable, because no layer setup exists today.

**Option B (alternative):** `@tanstack/react-table` (1 dependency, which MRT uses internally anyway) + Tailwind
+ the existing `cva` primitives. This matches the codebase, which has zero MUI today, and adds about 10× less
JavaScript. The cost: I hand-build the column menu, pinning UI, dialog focus-trap, combobox (async, multi and
cascading select) and the date filter. That adds roughly one extra phase of work and more accessibility
surface to own.

---

## 4. File list

`(new)` unless marked `(edit)`.

### P1 — DataGrid and helpers
```
src/components/data-grid/
  data-grid.tsx              MRT wrapper: server mode, URL state, states, mobile cards
  data-grid-toolbar.tsx      search, filters, saved views, density, columns, export, toolbarActions
  data-grid-bulk-bar.tsx     sticky bar: "N selected", bulk actions, clear
  data-grid-cards.tsx        <768px stacked-card renderer (split out to keep data-grid.tsx readable)
  data-grid-states.tsx       skeleton / empty (with CTA) / error (with Retry)
  use-grid-url-state.ts      GridQuery <-> URLSearchParams (namespaced, push vs replace)
  cells.tsx                  statusChip, priorityChip, dateCell, slaCell, maskedCell
  saved-views.ts             ViewStore interface + localStorage implementation
  types.ts                   GridColumn, GridQuery, GridResult, actions, permissions
  index.ts
  data-grid.test.tsx  use-grid-url-state.test.ts  cells.test.tsx  saved-views.test.ts
src/components/ui/
  dialog.tsx, confirm-dialog.tsx   thin token-styled wrappers over MUI Dialog (reused by P2)
src/hooks/use-media-query.ts       (if MUI's useMediaQuery isn't used directly)
src/lib/csv.ts (+ csv.test.ts)     RFC-4180 parse (quotes, CRLF, BOM, Devanagari), validate, export (UTF-8 BOM for Excel)
src/lib/permissions.ts             Permission type + can() helper (see Q6)
src/store/session-store.ts         mock current user/role (zustand), used by permissions
src/styles/mui-theme.ts            token bridge (Option A)
src/app/mui-provider.tsx           StyledEngineProvider(enableCssLayer) + ThemeProvider + LocalizationProvider
src/pages/styleguide-grid-page.tsx DataGrid in loading / empty / error / selected states (dev only)
src/test/render.tsx                renderWithProviders(ui, {route}): QueryClient(retry:false) + router + i18n + MUI
src/test/setup.ts         (edit)   add matchMedia + ResizeObserver stubs (jsdom lacks them)
src/styles/index.css      (edit)   one @layer order line (Option A only)
src/app/router.tsx        (edit)   /styleguide/grid (DEV only, lazy)
```

### P2 — MasterGrid, dialogs, CSV import, mock adapter
```
src/types/masters.ts                 MasterRecord base, entity types, ListParams, ImportResult (OpenAPI-replaceable)
src/api/mastersApi.ts                PUBLIC entry (README convention): picks the client, masterKeys, React Query hooks.
                                     Swapping to the real backend = change one line in this file.
src/api/masters/masters-client.ts    MastersClient interface + REST implementation over apiClient
src/api/masters/mock-adapter.ts      in-memory: 300 ms latency, filter/sort/paginate, error simulation
src/api/masters/seed/geography.ts  seed/catalog.ts (categories, departments, officers, lookups)  seed/admin.ts
src/api/masters/mock-adapter.test.ts
src/features/masters/
  define-master.ts                   defineMaster<T>() + MasterConfig/FieldDef types
  components/master-grid.tsx         DataGrid + add/edit/duplicate/deactivate/delete-if-safe/import/template
  components/master-form-dialog.tsx  generated from `fields` (RHF + zod)
  components/form-fields.tsx         text, number, select, multi-select, async-select, cascading-select,
                                     switch, textarea, language-pair
  components/csv-import-dialog.tsx   file → map columns → preview 20 → errors (line, reason) → import valid / download errors
  hooks/use-master-mutations.ts      create/update/setActive/remove with cache invalidation + sonner toasts
  index.ts
  *.test.tsx (form schema, csv import flow, master-grid smoke)
```

### P3 — Geography, Category, Department and routing
```
src/features/masters/components/geo-tree.tsx         ARIA treeview, lazy children, search with path expansion
src/features/masters/components/geography-screen.tsx tree + breadcrumb + counts + child grid; Add child / Move
src/features/masters/components/master-list-nav.tsx  left list of masters (collapses to a select on mobile)
src/features/masters/configs/{geography,complaint-category,department,officer}.ts
src/features/masters/configs/index.ts                registry: key → config (lazy-importable)
src/pages/masters-page.tsx                           /masters → redirect to the first master (or an index list, Q8)
src/pages/master-detail-page.tsx                     /masters/:key → registry lookup → MasterGrid or custom screen; 404 for unknown key
src/app/router.tsx        (edit)   lazy masters routes; exclude /masters from placeholderRoutes
src/config/navigation.ts  (edit)   add the Masters item; make findNavItem prefix-match (see §5)
```

### P4 — Remaining masters, i18n, polish
```
src/features/masters/configs/{priority,status,channel,language,user,role,cadre-member,scheme,holiday,message-template}.ts
src/features/masters/components/placeholder-chips.tsx   {ticket_no}… insert-at-cursor chips + unknown-placeholder validation
src/i18n/index.ts, src/i18n/locales/{en,hi,mr}/{common,grid,masters}.json   (Q3)
src/components/ui/language-switcher.tsx                  (Q4: where it lives)
docs/masters.md
e2e/*.spec.ts, playwright.config.ts                      (only if Q7 = yes)
```

---

## 5. Route and navigation changes (all small)

- `navigation.ts`: add `{ label: 'Masters', path: '/masters', icon: Database, description }` in a new
  **"Administration"** section, placed after "Operations" (Q8).
- `findNavItem` is an exact match today, so `/masters/geography` would show **"Not found"** in the header.
  The fix is to fall back to the longest `path + '/'` prefix match. That's a 3-line change, and no existing
  route has sub-paths, so nothing else is affected. `NavLink` already highlights on prefix.
- `/styleguide/grid` isn't in the sidebar, so I'll add a tiny DEV-only `hiddenNavItems` list that
  `findNavItem` also searches. This gives the header a title without showing a menu entry.
- `router.tsx`: `placeholderRoutes` skips `/masters`, and I add the following, using the data router's `lazy`
  so MUI and the masters code split away from the dashboard:
  ```
  { path: 'masters', lazy: → MastersPage }          // redirects to /masters/geography
  { path: 'masters/:key', lazy: → MasterDetailPage }
  ...(import.meta.env.DEV ? [{ path: 'styleguide/grid', lazy: → StyleguideGridPage }] : [])
  ```
  All other placeholders stay unchanged.

---

## 6. Component APIs

### 6.1 `DataGrid<T>`
```ts
export interface GridQuery {
  page: number                // 0-based internally, 1-based in the URL
  pageSize: number            // 10 | 25 | 50 | 100, default 25
  sort: { id: string; desc: boolean }[]
  search: string
  filters: Record<string, string | string[]>
}
export interface GridResult<T> { rows: T[]; total: number }

export type GridColumn<T extends object> = MRT_ColumnDef<T> & {
  sensitive?: boolean          // masked unless permissions.reveal; masked in export too
  filter?: { type: 'text' | 'select' | 'multi-select' | 'boolean' | 'date-range'; options?: Option[] }
  card?: 'title' | 'subtitle' | 'badge' | 'meta' | 'hidden'   // role in the <768px card
}

export interface DataGridProps<T extends object> {
  /** Stable id: namespaces URL params and saved views. (added: needed for two grids on one page) */
  id: string
  columns: GridColumn<T>[]
  fetcher: (query: GridQuery) => Promise<GridResult<T>>
  queryKey: QueryKey                        // query = [...queryKey, gridQuery]
  rowId: (row: T) => string
  toolbarActions?: ReactNode
  rowActions?: (row: T) => GridRowAction<T>[]   // {label, icon, onClick, hidden?, destructive?}
  bulkActions?: GridBulkAction<T>[]             // {label, icon, onClick(rows), destructive?}
  onRowClick?: (row: T) => void
  savedViews?: boolean | ViewStore              // true → localStorage store
  initialState?: Partial<GridQuery> & { columnVisibility?; columnPinning?; density? }
  permissions?: { export?: boolean; reveal?: boolean; select?: boolean }
  exportFileName?: string
  // additions (please confirm):
  syncUrl?: boolean                             // default true; false for nested grids (officers in a detail panel)
  renderDetailPanel?: (row: T) => ReactNode     // needed for department → officers
  empty?: { title: string; description?: string; action?: ReactNode }
  getRowLabel?: (row: T) => string              // accessible name for row checkboxes and cards
}
```
Behaviour:
- **Server mode:** MRT `manualPagination/Sorting/Filtering` + `useQuery({placeholderData: keepPreviousData})`.
- **URL:** `?{id}.q=&{id}.sort=name,-code&{id}.page=2&{id}.size=50&{id}.f.status=active`. Typing in search
  debounces 300 ms and uses `replace`. Page, sort and filter changes use `push`, so Back steps through them.
  Unknown or invalid params are dropped by a zod parse.
- **Defaults:** compact density, sticky header (max-height container), column pinning (select + actions pinned),
  visibility menu, density toggle, row selection → bulk bar, and MRT keyboard navigation (arrow keys between
  cells, Enter = row click).
- **Export:** fetches every page with the current query, in chunks of 500, then calls `lib/csv.ts` → download.
  It respects column visibility and masking.
- **Saved views:** `interface ViewStore { list(gridId); save(gridId, view); remove(gridId, viewId) }`, where a
  view is `{id, name, query, columnVisibility, columnOrder, columnPinning}`.
- **States:** skeleton rows that match the column count, an empty state with a CTA (e.g. "Add village"), and an
  error state showing the `ApiError` message with a Retry button.
- **Accessibility:** `aria-live="polite"` "Showing 1–25 of 412". Every icon button has an aria-label. Focus rings
  use the existing token ring. Masked values show `•••• 3210` with a "Reveal" button only when permitted.
- **<768px:** a card list built from `card` roles, with a selection checkbox, row actions in a menu, and the same
  pagination.

### 6.2 `defineMaster` and `MasterGrid`
```ts
export function defineMaster<T extends MasterRecord, I = Partial<T>>(config: {
  key: string                         // URL segment: /masters/:key
  titleKey: string                    // i18n key
  columns: GridColumn<T>[]
  fields: FieldDef<I>[]
  schema: z.ZodType<I>
  api: MasterApi<T, I>
  defaultSort: { id: string; desc?: boolean }
  permissions?: { create?: Permission; update?: Permission; deactivate?: Permission; delete?: Permission;
                  import?: Permission; export?: Permission; reveal?: Permission }
  importMapping?: Record<string /* CSV header */, keyof I & string>   // also drives the template download
  hasHierarchy?: boolean              // parentId-aware (category > subcategory; geography uses its own screen)
  readOnly?: boolean                  // status / channel / language (Q9)
  detailPanel?: (row: T) => ReactNode // department → officers
  icon?: LucideIcon; group?: string   // for master-list-nav
}): MasterConfig<T, I>

type FieldDef<I> = { name: keyof I & string; labelKey: string; required?: boolean; helpKey?: string;
                     colSpan?: 1 | 2; hidden?: (values: I) => boolean } & (
  | { type: 'text' | 'textarea' | 'number' | 'switch' }
  | { type: 'select' | 'multi-select'; options: Option[] }
  | { type: 'async-select'; load: (q: string) => Promise<Option[]>; multiple?: boolean }
  | { type: 'cascading-select'; levels: { name: string; labelKey: string; load: (parentId?: string) => Promise<Option[]> }[] }
  | { type: 'language-pair'; locales: ('hi' | 'mr')[] }   // value: { en, hi?, mr? }; local fields lang="hi"/"mr"
)
```
`MasterGrid` gives every master the following:
- search, filter, sort, add, edit, **duplicate** (opens Add prefilled with `code` cleared), active/inactive
  toggle + status filter, deactivate with confirm
- **delete only when `usageCount === 0`**, otherwise the action becomes "Deactivate" with a note on why
- CSV import, template download (headers from `importMapping` + one example row), export

### 6.3 Mock API — `MastersClient`
The brief's interface plus four methods the requirements imply (please confirm):
```ts
interface MasterApi<T, I> {
  list(params: ListParams): Promise<Paginated<T>>     // reuses the existing Paginated<T> envelope
  get(id: string): Promise<T>
  create(input: I): Promise<T>
  update(id: string, input: I): Promise<T>
  deactivate(id: string): Promise<T>
  activate(id: string): Promise<T>                    // + for the active/inactive toggle
  remove(id: string): Promise<void>                   // + rejects with ApiError 409 IN_USE when referenced
  importCsv(rows: I[], opts: { validOnly: boolean }): Promise<ImportResult>   // {created, updated, failed[{line, reason}]}
}
interface GeographyApi extends MasterApi<GeoNode, GeoInput> {
  children(parentId: string | null, params?: ListParams): Promise<Paginated<GeoNode>>   // + lazy tree
  path(id: string): Promise<GeoNode[]>                // + breadcrumb / search expansion
  move(id: string, newParentId: string): Promise<GeoNode>   // + Move
  searchTree(q: string): Promise<GeoNode[]>           // + search hits with their paths
}
```
- The `DataGrid` fetcher stays `{rows, total}` as briefed, and `MasterGrid` adapts `Paginated<T>` to it.
- The mock throws the same `ApiError` class as `apiClient`, so the UI paths are identical.
- **Error simulation:** `localStorage['mock:failRate']` (0–1) or `?mockFail=1`, plus a toggle on the styleguide page.
- **Latency** is 300 ms and configurable, and set to 0 in tests.
- **Seed:** 1 state (Maharashtra); 2 districts (Pune, Nashik); 6 talukas; **12 gram panchayats (assumed, Q10)**;
  40 villages; 1 ULB (under Pune) with 4 prabhags, 12 wards and 30 booths; 20 categories (≈5 parents +
  15 subcategories) with en/hi/mr; 8 departments; 25 officers; and small fixed lists for the lookups.
  LGD/Census/EC codes are **synthetic but well-formed**, not real codes.

---

## 7. Assumptions (I'll proceed on these unless you say otherwise)

1. "EMS" masters are grievance-management masters. The app shell is branded POLITEX, and I'm leaving the branding alone.
2. i18n covers **only the new data-grid and masters code**. I won't translate the dashboard, sidebar or header.
   The nav label "Masters" stays English like its siblings.
3. Saved views use **localStorage** as briefed, unlike existing preferences, which use sessionStorage.
4. Dates are formatted with `Intl` in the active locale (`en-IN`, `hi-IN`, `mr-IN`). `src/lib/format.ts` stays untouched.
5. CSV parsing and export are written in-house in `src/lib/csv.ts`, so there's no PapaParse dependency.
6. The geography tree is a custom ARIA `tree`, so there's no `@mui/x-tree-view` dependency.
7. MUI providers wrap only the lazy masters and styleguide routes. `providers.tsx` gets no MUI changes.
8. **Devanagari font:** Inter (which isn't actually loaded, it relies on being installed) has no Devanagari glyphs, so
   the browser falls back to the OS font. I'd append `'Nirmala UI', 'Noto Sans Devanagari'` to `--font-sans`.
   That's a one-token change, and I'll only make it if you agree (Q11).
9. Booths sit only under wards (urban), as the seed implies. "Move" only lets a node move to a parent of the correct level.
10. "Users & roles" are two configs (`user`, `role`). Role has a permission multi-select. User has role
    async-select + department + masked mobile.
11. The message-template placeholders allowed are `{ticket_no} {citizen_name} {category} {department}
    {officer_name} {due_date} {status} {link}`. Unknown placeholders fail validation.

---

## 8. Questions (blocking items are marked ●)

- **● Q1 Grid stack.** Option A (install the 7 MUI/MRT packages in §3, pinned to MUI 7) or Option B
  (`@tanstack/react-table` only, Tailwind-native)? I recommend **A**, because it's what you briefed and it gives
  accessible dialogs, comboboxes and menus for free. Choose **B** if you'd rather keep MUI out of a codebase that
  doesn't use it today.
- **● Q2 CSS layers.** With A, can I add the single `@layer theme, base, mui, components, utilities;` line to
  `src/styles/index.css`? Tailwind can't beat Emotion without `!important` otherwise.
- **● Q3 i18n.** Can I install `i18next@27` + `react-i18next@18`? And should locale files live in `src/i18n/locales/{en,hi,mr}/*.json`?
- **Q4 Language switcher.** Put it in `HeaderActions` (this touches a layout component, with a tiny change), or
  only on the Masters page toolbar? I'd default to the **Masters toolbar**, to keep the layout untouched.
- **● Q5 Git.** Can I run `git init` and make a **baseline commit of the current code** before P1, so each phase
  commit is a clean diff? `.gitignore` already exists, and I'll check it excludes `.env` and `dist` first.
- **Q6 Permissions.** No auth or permission model exists. Is it OK to use a mock `session-store` (role: admin /
  operator / viewer) plus a dev-only role switcher on the styleguide page? Permission keys would look like
  `masters.department.update` and `pii.reveal`.
- **● Q7 Playwright.** It isn't installed. Can I add `@playwright/test` + the Chromium browser (≈150 MB download)?
  It's also how I'd take the 1440/390, light/dark screenshots. Without it I'll skip the e2e specs and the
  screenshot pass, and say so.
- **Q8 Navigation.** Is a new "Administration" sidebar section OK, or would you rather Masters go into
  "Operations" or next to Settings in the footer? Should `/masters` redirect to `/masters/geography`, or show an
  overview of all masters with counts?
- **Q9 Read-only masters.** "Done means every master supports add/edit/deactivate/import" conflicts with
  status, channel and language being read-only. I'll exempt those three from mutations and import, but they still
  get search, filter, sort and export. OK?
- **Q10 Seed.** The gram-panchayat count isn't given. Is 12 (2 per taluka) fine? Should the ULB sit under Pune district?
- **Q11 Font.** Can I append the Devanagari fallbacks to `--font-sans` (one token)?
- **Q12 Grid prop additions.** Do `id`, `syncUrl`, `renderDetailPanel`, `empty` and `getRowLabel` on DataGrid,
  and `activate/remove/children/path/move/searchTree` on the API, look right?

---

## 9. Phase checklist (each ends with lint + typecheck + tests, a summary, and a commit if Q5 = yes)

- **P1** DataGrid, cells, URL state, saved views, `lib/csv`, MUI bridge, test render helper, and the
  `/styleguide/grid` page. Tests: URL-state round-trip/push-vs-replace, CSV parse/validate/export, saved views,
  and grid states.
- **P2** `defineMaster`, MasterGrid, form dialog plus all 9 field types, confirm dialog, CSV import wizard,
  mastersApi + mock adapter + seed. Tests: form schemas, import with a bad row (line and reason), and mock
  filter/sort/paginate.
- **P3** Geography (tree, breadcrumb, counts, add child, move), Complaint category, Department + officers detail
  panel, master-list nav, routes and nav.
- **P4** The remaining 10 configs, en/hi/mr (long Marathi strings checked for truncation and wrapping), the
  responsive and accessibility pass, e2e specs + screenshots (if Q7), `docs/masters.md`, and a list of the fixes made.
