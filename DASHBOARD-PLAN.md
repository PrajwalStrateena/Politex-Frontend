# Dashboard re-layout plan

Status: **done 17 Dec 2026**: P1 to P4 built on `feature/dashboard-relayout` (decisions in §9 override earlier sections).
inspecting `ems-frontend` and `Politex-Backend`.

Goal: a new staff member knows what to do within 5 seconds. Complaints needing action come
first; election history moves to `/profile`.

---

## 1. What the inspection found (differs from the brief)

| Brief assumes                                                     | Actual state                                                                                                                                                                                                                                                                  | Effect on the plan                                                                                                                                                          |
| ----------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Material UI, Material React Table, "Tailwind + MUI layer setup"   | **Not installed.** Commit `6cc9ad0` removed "MUI grid, i18n and tests". UI is Tailwind 4 + our own `components/ui` (Button, Panel, Badge, StatTile, StatusLabel, Dialog) and lucide icons                                                                                     | Build with Tailwind and the existing components only. No MUI.                                                                                                               |
| Vitest and `dashboard-page.test.tsx`                              | **No test runner and no test files.** The `package.json` scripts are dev, build, typecheck, lint, format                                                                                                                                                                      | Tests need new dev dependencies → **Q1**                                                                                                                                    |
| "existing i18n setup" (EN / HI / MR)                              | **None.** All labels are hard-coded English. Marathi appears only as data (`nameMr` fields)                                                                                                                                                                                   | i18n needs a dependency or a small in-house dictionary → **Q2**                                                                                                             |
| Floating round button = assistant                                 | It is the **TanStack Query Devtools** launcher (the palm-tree logo), shown only in `npm run dev` (`app/providers.tsx`). The assistant is the sidebar item `/assistant` and has no floating button                                                                             | → **Q3**                                                                                                                                                                    |
| Import feature "not built yet", so the button shows "Coming soon" | **Import is built** (`/grievances/import`, finished today)                                                                                                                                                                                                                    | The empty state gets a working "Import register" link (for roles with `grievances.assign`)                                                                                  |
| A "coordinator" role                                              | Roles are ADMIN, MLA, PA, OFFICE_HEAD (named "Office coordinator"), OPERATOR, FIELD (named "Field coordinator"), VIEWER                                                                                                                                                       | Mapping in §5 → **Q4**                                                                                                                                                      |
| `/api/dashboard/summary` is area-limited                          | **Not area-limited and not permission-checked** (sign-in only). Field staff currently see constituency-wide counts                                                                                                                                                            | Fixed in P2 (§3)                                                                                                                                                            |
| Aggregate views can take the date filter and area limit           | `vw_ward_stats`, `vw_category_stats` and `vw_department_stats` are all-time and constituency-wide, with no date or area parameter. `vw_complaint_daily.since_resolved` counts complaints **received** that day that were later resolved, not complaints **resolved** that day | New endpoints aggregate over the existing `vw_complaint_list` view (already used by `/api/complaints` and the area limit) with `WHERE` clauses. Read-only, no schema change |
| Alerts appear automatically                                       | `dbo.usp_run_alert_rules` exists, but nothing runs it on a schedule (tracker F02, still to do), so `dbo.alert` is empty today                                                                                                                                                 | The Alerts panel will show its empty state until F02 runs. → **Q5**                                                                                                         |
| "Mark seen" is read-only                                          | It writes `acknowledged_by` / `acknowledged_at` on `dbo.alert` (the columns exist)                                                                                                                                                                                            | One small write endpoint → **Q6**                                                                                                                                           |
| Commit after each phase                                           | `ems-frontend` is on `main` with a lot of **uncommitted** earlier work (auth, complaints, import…). `Politex-Backend` is **not a git repository**                                                                                                                             | → **Q7**                                                                                                                                                                    |

Other notes:

- **Reusing election components unchanged** conflicts with removing the tags and trophy icon, showing full
  names and adding "last updated". The tags come from `Panel code=…` and are removed in the page itself.
  The trophy, the full names with tooltips and the "last updated" date need small edits to
  `result-table.tsx` and `profile-facts.tsx`. I'll keep those edits minimal (the trophy becomes the winner's
  initials avatar, which already exists in `party.tsx`).
- **"Candidates 3 and 4 and the other-votes line" and the "duplicate winner display"** are part of
  `ResultTable`. The duplicate winner is the hero card plus the result-table winner header. They move to
  `/profile` as one Result panel, not two.
- **"Resolved this week" link:** the Grievances page `from` / `to` filter on the **received** date. No URL key
  filters by resolved date, and the brief says not to change the Grievances page → **Q8**.

---

## 2. Grievances URL keys (read from `pages/grievances-page.tsx` and `routes/complaints.py`)

| Key                                                                        | Values                                                                    | Notes                             |
| -------------------------------------------------------------------------- | ------------------------------------------------------------------------- | --------------------------------- |
| `status`                                                                   | `open` (default) · `closed` · `all` · a status code (`NEW`, `FORWARDED`…) | `closed` = not open               |
| `overdue`                                                                  | `1`                                                                       | Open and past the due date        |
| `ward`, `category`, `department`, `priority`, `source`                     | master codes                                                              | Sent to the API as `filter.<key>` |
| `from`, `to`                                                               | `YYYY-MM-DD` (India time)                                                 | Received date                     |
| `q`, `sort` (`dueAt` default, `-receivedAt`, `priority`…), `page`, `new=1` |                                                                           |                                   |

Dashboard links:

| Number                  | Link                                                                                                                                              |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| Open                    | `/grievances?status=open`                                                                                                                         |
| Overdue                 | `/grievances?status=open&overdue=1`                                                                                                               |
| New today               | `/grievances?status=all&from=<today>&to=<today>&sort=-receivedAt`                                                                                 |
| Resolved this week      | **Q8** (best available: `/grievances?status=closed&sort=-updatedAt`)                                                                              |
| Active alerts           | scrolls to the Alerts panel (`#alerts`); there is no alerts page → **Q5**                                                                         |
| Needs action → View all | `/grievances?status=open&sort=dueAt` (the API has no "due within 24 h OR high priority" filter; open sorted by due date puts the same rows first) |
| Ward row                | `/grievances?status=open&ward=<code>`                                                                                                             |
| Category bar            | `/grievances?status=all&category=<code>&from=…&to=…` (the dashboard date range)                                                                   |
| Department bar          | `/grievances?status=all&department=<code>&from=…&to=…`                                                                                            |
| Alert "see complaints"  | one complaint → `/grievances/<ticket>`; ward/category alert → `/grievances?status=open&ward=…&category=…`                                         |

---

## 3. Data per block and endpoints

All new endpoints are in `app/api/routes/dashboard.py`. They are read-only (except Q6) and require `grievances.view`.

**Area limit:** when `user.geo_scope` is set, every endpoint adds
`AND geo_code IN (SELECT code FROM dbo.fn_geo_descendants(?))`, the same rule as `/api/complaints`.

**No contact data:** no `citizen_name`, `citizen_mobile` or `citizen_address` is selected, so they can't reach the dashboard.

| Block                 | Data                                                                                                    | Endpoint                                                                                                                                                                | Exists?                                                                                                    |
| --------------------- | ------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| 1 KPI strip           | open, overdue, new today, resolved this week, active alerts                                             | `GET /api/dashboard/summary`                                                                                                                                            | Exists. **Change:** add `newToday` and `resolvedThisWeek`, apply the area limit, require `grievances.view` |
| 2L Needs action today | top 5 open with (overdue OR due ≤ 24 h OR priority CRITICAL/HIGH), sorted overdue first then due date   | `GET /api/dashboard/needs-action?limit=5` → `{total, items:[{ticketNo, placeName, placeNameMr, categoryName, priority, priorityName, dueAt, isOverdue, assignedName}]}` | **New**                                                                                                    |
| 2R Alerts             | top 3 open alerts, newest first, plus the open count                                                    | `GET /api/dashboard/alerts?limit=3` → `{total, items:[{id, severity, title, detail, raisedAt, ticketNo?, ward?, category?, seen}]}`                                     | **New** (pending in tracker A05)                                                                           |
| 2R Mark seen          |                                                                                                         | `POST /api/dashboard/alerts/{id}/seen` (needs `grievances.assign`, audited, area-limited)                                                                               | **New write → Q6**                                                                                         |
| 3L Wards              | top 5 wards by open: overdue, received in range vs the same-length period before                        | `GET /api/dashboard/wards?from&to&limit=5`                                                                                                                              | **New** (over `vw_complaint_list`)                                                                         |
| 3R Trend              | per day in range: received (by `received_at`) and resolved (by `resolved_at`), India dates, zero-filled | `GET /api/dashboard/trend?from&to`                                                                                                                                      | **New** (not `vw_complaint_daily`, see §1)                                                                 |
| 4L Categories         | top 5 by complaints received in range, plus an "Other" total                                            | `GET /api/dashboard/breakdown?by=category&from&to`                                                                                                                      | **New**                                                                                                    |
| 4R Departments        | same, by department                                                                                     | `GET /api/dashboard/breakdown?by=department&from&to`                                                                                                                    | **New** (same endpoint)                                                                                    |
| 5 MLA line            | sitting MLA name and party, 2024 margin                                                                 | `GET /api/constituency` + `GET /api/elections?type=AC`                                                                                                                  | Exists                                                                                                     |
| `/profile`            | profile, elections, results, Lok Sabha segments, sources with `retrievedOn`                             | existing constituency endpoints                                                                                                                                         | Exists                                                                                                     |

The range is `from`/`to`, YYYY-MM-DD in India time, at most 366 days, validated server-side. It defaults to the last 30 days.

No schema change and no new backend dependency.

---

## 4. Files

New:

```
ems-frontend/src/
  pages/constituency-profile-page.tsx           election panels moved from the dashboard (P1)
  features/dashboard/components/
    sitting-mla-line.tsx                        P1
    kpi-strip.tsx                               P2 (replaces complaint-tiles.tsx, which is then deleted)
    needs-action-list.tsx  alerts-panel.tsx     P2
    ward-attention-table.tsx  trend-chart-card.tsx  breakdown-bars-card.tsx  date-range-filter.tsx   P3
    block.tsx                                   shared block frame: title, helper text, skeleton, error + Retry, empty
  features/dashboard/hooks/
    use-dashboard-summary.ts  use-needs-action.ts  use-alerts.ts                      P2
    use-ward-attention.ts  use-trend.ts  use-breakdown.ts  use-date-range.ts          P3
  api/dashboardApi.ts                           types + service for /api/dashboard/* (summary moves here from constituencyApi.ts)
  *.test.tsx next to each file                  P4, if Q1 is approved
```

Changed:

| File                                                                | Change                                                                                                                                                                          |
| ------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pages/dashboard-page.tsx`                                          | thin: header (title, "Updated 10:42", date filter) plus blocks in a 12-column grid                                                                                              |
| `app/router.tsx`                                                    | lazy `/profile` route                                                                                                                                                           |
| `config/navigation.ts`                                              | "Constituency profile" item under Overview, after Grievances. The Masters sub-item with the same label is renamed "Constituency details" to avoid two identical labels → **Q9** |
| `features/dashboard/index.ts`                                       | exports                                                                                                                                                                         |
| `features/dashboard/components/result-table.tsx`                    | trophy → initials avatar, full-name tooltip (`title`), source "last updated"                                                                                                    |
| `features/dashboard/components/profile-facts.tsx`                   | "last updated" beside each source                                                                                                                                               |
| `app/providers.tsx`, `lib/env.ts`, `types/env.d.ts`, `.env.example` | the floating-button flag → **Q3**                                                                                                                                               |
| `Politex-Backend/app/api/routes/dashboard.py`                       | new endpoints, area limit, permission                                                                                                                                           |
| `Politex-Backend/README.md`                                         | endpoint list                                                                                                                                                                   |

Not touched: theme (`styles/index.css`), layout shell (`components/layout/*`), the Grievances page, the chart
components. The line chart's default formatter is `%`, so I'll pass count formatters as props.

---

## 5. Role views

| Role (code)                                                | Sees                                                                                                                                                                      |
| ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ADMIN, MLA, PA, OFFICE_HEAD ("Office coordinator"), VIEWER | Everything, in the order of the brief                                                                                                                                     |
| OPERATOR                                                   | "Needs action today" first, then the KPI strip. A "Hide breakdowns" toggle for block 4 (stored per browser in `lib/storage`)                                              |
| FIELD ("Field coordinator")                                | Server-side area limit on every number. Shows KPI strip, Needs action and Alerts (own area). Hides Wards (one ward, or part of one), Breakdowns and the MLA line → **Q4** |

"Mark seen" is shown only with `grievances.assign`. Role checks use `usePermissions().can()` and `user.role` from `/api/auth/me`. No new role data is needed.

---

## 6. Behaviour

- **Date filter:** Today · 7 days · 30 days (default) · Custom (two date inputs), stored in the URL as `from`, `to`.
  - It affects blocks 3 and 4 only, through their query keys, so only those refetch.
  - Helper text under the KPI strip: "Current state, not affected by the date filter."
- **Refresh:** `refetchInterval: 60_000` and `refetchOnWindowFocus: true` on the dashboard hooks only, so the global default stays unchanged. The header shows "Updated 10:42" from the newest `dataUpdatedAt`.
- **States:**
  - Each block has a skeleton the same height as its loaded content, and its own error with Retry (`refetch`).
  - With zero complaints: "No complaints yet" with "Add first complaint" (`/grievances?new=1`) and "Import register" (`/grievances/import`), both shown only with `grievances.assign`.
- **Responsive:**
  - xl (≥ 1280): 7/5 columns.
  - Below xl: columns stack in the same order.
  - Below sm (390): blocks 1–3 shown; blocks 4–5 behind "Show more".
- **Numbers and dates:** `number` (`en-IN`, 2,89,934) and IST formatters from `lib/format.ts`.
- **Accessibility:**
  - Every coloured status has a word ("Overdue", "Critical"…), using `StatusLabel` and the chips in `features/grievances/components/status-chip.tsx`.
  - Focus rings as on existing links.
  - `aria-live="polite"` on the alerts count.
  - The trend card has a one-line text summary and a "Show table" toggle.
  - Bars are links with the value in the accessible name.
- **Theme:** existing tokens only (`good`, `warning`, `critical`, `series-*`, `muted`…), checked in light and dark.

---

## 7. Phases

P1–P4 as in the brief. After each phase I'll run `npm run lint`, `npm run typecheck`, `npm run build` (and `npm test` once it exists), then report and commit (Q7).

The backend has no automated tests. I'll verify endpoints with a scripted check under a temporary account, including a field-staff account with an area, and clean up only its own data.

---

## 8. Questions (please answer before I start)

1. **Tests:** add `vitest`, `@testing-library/react`, `@testing-library/user-event`, `@testing-library/jest-dom` and `jsdom` as **dev** dependencies, plus a `test` script? (Recommended. Otherwise there are no tests, as now.)
2. **i18n:** options:
   - (a) add `react-i18next` + `i18next`;
   - (b) a small typed dictionary in `src/lib/i18n.ts` (EN/HI/MR, no dependency) with a language switch in the header menu;
   - (c) English only for now.

   Recommended: (b). Hindi and Marathi wording would be my draft and needs a native speaker's check. Also, the language switch is a small change to the header (shell). Is that OK?

3. **Floating button:** it's React Query Devtools, dev-only. Should I:
   - (a) gate it behind `VITE_ENABLE_QUERY_DEVTOOLS` (default false), or
   - (b) use the name you gave, `VITE_ENABLE_ASSISTANT`, for it?

   Recommended: (a).

4. **Roles:** is "coordinator" = OFFICE_HEAD? Should FIELD lose the Wards and Breakdown blocks entirely (my plan), or see them limited to their area?
5. **Alerts:** nothing runs `usp_run_alert_rules` yet (tracker F02). Should I add a lightweight scheduled run to the backend in P2, or leave the panel empty until F02? And with no alerts page, is "View all alerts" OK as a link to a new simple `/alerts` list (one more read-only endpoint, P2), or should I drop it for now?
6. **Mark seen** writes `acknowledged_by`/`acknowledged_at` on an existing table (no schema change). Is this one write endpoint OK (needs `grievances.assign`, audited, area-limited)? Should a seen alert drop out of the panel, or stay with a "Seen" label?
7. **Git:**
   - `ems-frontend` has uncommitted earlier work. Should I commit that first as one baseline commit ("feat: auth, grievances, import"), then one commit per phase? Or include only the phase's own files in each commit?
   - `Politex-Backend` is not a repository. Should I `git init` it, or leave backend changes uncommitted?
8. **"Resolved this week":** no Grievances URL key filters by resolved date. Options:
   - (a) link to closed complaints sorted by last update (approximate);
   - (b) allow me to add a `resolvedFrom` key to the Grievances page (breaks "don't change Grievances");
   - (c) no link on this one number.

   Recommended: (a), with a hint "Opens resolved and closed complaints".

9. **Navigation label:** Masters already has a "Constituency profile" sub-item (`/masters/constituency`). Can I rename that one "Constituency details" so the new `/profile` item keeps the name "Constituency profile"?
10. **Default date range:** is 30 days OK? "Change vs previous 7 days" for wards is literal in the brief. Should it be the last 7 days vs the 7 days before, regardless of the filter? Or follow the selected range (e.g. 30 days vs the previous 30)? Recommended: follow the range, labelled "vs previous 30 days".

---

## 9. Decisions (answers of 17 Dec 2026, these override the sections above)

1. **Tests:** vitest 5.1.2, @testing-library/react 16.3.3, user-event 14.6.15, jest-dom 8.0.0 and jsdom 31.3.0 as
   devDependencies (exact versions), plus **@testing-library/dom 10.4.2**, a required peer of
   @testing-library/react. `npm test` runs `vitest run`. The old `dashboard-page.test.tsx` was deleted in
   `6cc9ad0` (it tested the MUI mock dashboard), so it is rewritten for the new layout.
2. **i18n:** a built-in dictionary in `src/lib/i18n/` (`en.ts`, `hi.ts`, `mr.ts`), English fallback, language
   stored per user (localStorage, keyed by user code). Hindi and Marathi are marked DRAFT for native review.
   Digits stay 0-9 with Indian grouping.
3. **Flags:** `VITE_SHOW_DEVTOOLS` (default false, and only with `import.meta.env.DEV`) for the React Query
   devtools button. `VITE_ENABLE_ASSISTANT` (default false) for the AI Assistant route and menu item.
4. **Roles:** "coordinator" = `OFFICE_HEAD` ("Office coordinator"). `FIELD` is "Field coordinator". FIELD sees every
   block limited to their area, enforced on the server. A block is hidden only when meaningless for one area
   (department breakdown; wards when the area is a single village). The ward block becomes "My villages" for them.
5. **Alerts:** `usp_run_alert_rules` runs hourly from the backend (APScheduler, single-instance guard,
   idempotent, each run logged). New `/alerts` page: list with status, rule and date filters, Mark seen, link to
   the matching complaints. Role-checked and area-limited.
6. **Mark seen:** `PATCH /api/alerts/{id}/seen`, permission and area check, audited, safe to repeat. A seen alert
   leaves the dashboard panel but stays on `/alerts` ("Seen by <name>, <time>"). The KPI is **"Unseen alerts"**.
7. **Git:** baseline commits on `main` (`06348aa` frontend, `d69fa5f` backend), then
   `feature/dashboard-relayout` in both. The backend was already a repository (no `git init` needed). `db/*.bak`
   added to its `.gitignore`. Secret scan clean. No remote is configured; use only a private one.
8. **Resolved this week:** a minimal `resolvedFrom` / `resolvedTo` filter on the Grievances page and the
   `/api/complaints` query, so the tile number equals the rows it opens.
9. **New page:** "Election history" at `/election-history` (not `/profile`). The Masters entry keeps its name.
10. **Dates:** 30-day default. Ward change compares with the preceding period of the same length ("vs previous
    30 days"). When the previous count is under 5, show the absolute change, not a percentage.

Also: there is no "Hide breakdowns" toggle for roles other than OPERATOR.

---

## 10. What was built (P1 to P4)

- P1: Election history page, EN/HI/MR dictionary, flags, Vitest.
- P2: KPI strip, Needs action today, Alerts panel, /alerts, hourly alert job, resolved-date filter on Grievances.
- P3: date filter, Wards needing attention / My villages, Received vs resolved, category and office breakdowns.
- P4: phone layout (tables fit at 390 px, blocks 4 and 5 behind "Show more"), "Hide breakdowns" for operators
  (remembered per person in this browser), translated units, "ago" and month names (digits stay 0-9).

Not changed on purpose: the shared line chart's date labels, the English text inside the election panels,
the "My villages" title for field staff. Hindi and Marathi wording is still DRAFT for native review.
