# Frontend URL Routing Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Every page, and every tab on Data, Dashboard and Daily Report, gets
its own clean URL. Refresh, Back/Forward and links then work, including on IIS.

**Architecture:** A pure module, `src/routes.js`, owns all of the following:
- the mapping from page and tab to URL path
- the per-page permission rules
- the default-page choice

`App.js` derives `currentPage` and the three tab values from `useLocation()`.
It keeps the existing setter names, which now call `navigate()`. Everything
else in `App.js` stays as it is. A `public/web.config` rewrite rule serves
`index.html` for deep URLs on IIS.

**Tech Stack:** Create React App 5, React 19, `react-router` v7 (declarative
mode, `BrowserRouter`), Jest via `react-scripts test`, IIS URL Rewrite.

**Spec:** `docs/superpowers/specs/2026-12-14-frontend-routing-design.md`

## Global Constraints

- Use `react-router` v7, imported from `react-router` and never from
  `react-router-dom`. v8 needs Node >= 22.22, and this machine has 22.16.
- Only the page and the tab go in the URL. No filters or dates.
- No visual changes. No backend changes. `App.js` is not split.
- The URL slugs are exactly the table in the spec. `/` redirects to
  `/calculator`.
- Redirects for unknown, forbidden or tab-less URLs use
  `navigate(..., { replace: true })`. Clicks use a normal push.
- Don't commit `react-frontend/src/App.js` line 4 (`API_URL` localhost) or
  `backend/main.py` `LogCalculatorTest`. Those are the user's local test edits.

## Review Focus

- **A logged-out user opens a deep URL.** They should see the login screen with
  the URL unchanged, and land on that page after login if they're permitted.
  Tested in Task 3, step 5.
- **A URL for a page the user can't see** (for example `/users` without
  `view_users`). It must never render, not even briefly, and must be replaced
  with the default page. Tested in Task 1 (`canViewPage`) and Task 3, step 5.
- **A tab-less or unknown tab URL** (`/data`, `/data/bogus`). It should be
  replaced with the page's default tab. For Data, that's the first tab the user
  is permitted to see. Tested in Task 1 (`parsePath`) and Task 3, step 5.
- **The 30-second `syncSession` removes a permission** while the user is on
  that page. They should be moved to the default page through the URL, as
  today. Tested in Task 3, step 5.
- **Trailing slashes and case** (`/Daily-Report/Township/`). These should
  resolve to the same page and tab. Tested in Task 1.

---

### Task 1: Route table module

**Files:**
- Create: `react-frontend/src/routes.js`
- Test: `react-frontend/src/routes.test.js`

**Interfaces:**
- Produces (all named exports, all pure):
  - `parsePath(pathname: string) -> { page: string | null, tab: string | null }`.
    Page and tab ids are the app's existing ids, such as `'daily_report'` and
    `'branch_codes'`. `page` is `null` for unknown paths and for `/`. `tab` is
    `null` when it's missing or unknown.
  - `pathFor(page: string, tab?: string | null) -> string`. Pages that have
    tabs get no tab segment when `tab` is null.
  - `canViewPage(page: string, permissions: string[]) -> boolean`.
  - `defaultPageFor(permissions: string[]) -> string`. Same order as the
    current `handleLogin` (`App.js` ~1048): `calculator`, then `history`, then
    `dashboard`, then `data` (any data permission). Returns `''` when the user
    has none of them.
  - `defaultTabFor(page: string, permissions: string[]) -> string | null`:
    - data: same order as `App.js:2250`, which is gates, items, branch_codes,
      sd_codes, rate_carts
    - dashboard: `'rate_cart'`
    - daily_report: `'item'`
    - every other page: `null`

Page-to-permission rules for `canViewPage`:
- `view_<page>` for calculator, history, dashboard, daily_report, references,
  users, roles and activity_logs.
- `data` needs any of `view_gates`, `view_items`, `view_branch_codes`,
  `view_sd_codes` or `view_rate_carts`.

- [ ] **Step 1: Write the failing tests** in `routes.test.js`

```js
import { parsePath, pathFor, canViewPage, defaultPageFor, defaultTabFor } from './routes';

test('parses page and tab, ignoring case and trailing slash', () => {
  expect(parsePath('/Daily-Report/Township/')).toEqual({ page: 'daily_report', tab: 'township' });
  expect(parsePath('/data/branch-codes')).toEqual({ page: 'data', tab: 'branch_codes' });
  expect(parsePath('/activity-logs')).toEqual({ page: 'activity_logs', tab: null });
});
test('unknown page, root and unknown tab', () => {
  expect(parsePath('/nope')).toEqual({ page: null, tab: null });
  expect(parsePath('/')).toEqual({ page: null, tab: null });
  expect(parsePath('/data/bogus')).toEqual({ page: 'data', tab: null });
});
test('pathFor round-trips every page and tab', () => {
  expect(pathFor('dashboard', 'cost_comparison')).toBe('/dashboard/cost-comparison');
  expect(pathFor('data', null)).toBe('/data');
  expect(pathFor('calculator')).toBe('/calculator');
  [['data','rate_carts'],['data','cost_reports'],['daily_report','submitted'],['dashboard','third_party'],['users',null]]
    .forEach(([p, t]) => expect(parsePath(pathFor(p, t))).toEqual({ page: p, tab: t }));
});
test('permissions', () => {
  expect(canViewPage('users', ['view_calculator'])).toBe(false);
  expect(canViewPage('data', ['view_sd_codes'])).toBe(true);
  expect(defaultPageFor(['view_history', 'view_dashboard'])).toBe('history');
  expect(defaultPageFor(['view_rate_carts'])).toBe('data');
  expect(defaultPageFor([])).toBe('');
  expect(defaultTabFor('data', ['view_sd_codes', 'view_rate_carts'])).toBe('sd_codes');
  expect(defaultTabFor('daily_report', [])).toBe('item');
});
```

- [ ] **Step 2: Run the tests and check they fail.** Run
  `npx react-scripts test --watchAll=false src/routes.test.js`. Expected: FAIL,
  "Cannot find module './routes'".
- [ ] **Step 3: Implement `routes.js`.** Use one `PAGES` table:
  `{ id, slug, tabs: { tabId: slug } }`. Parse with lower-case and a trimmed
  trailing `/`.
- [ ] **Step 4: Run the tests and check they pass.** Same command. Expected: 4
  tests pass.

---

### Task 2: Install the router, add the IIS rewrite, wrap the app

**Files:**
- Modify: `react-frontend/package.json` and `package-lock.json`, via npm
- Modify: `react-frontend/src/index.js`
- Create: `react-frontend/public/web.config`

- [ ] **Step 1:** Run `npm install react-router@7`. Expected: it installs
  without an engine warning.
- [ ] **Step 2:** In `index.js`, `import { BrowserRouter } from 'react-router'`,
  and wrap `<App />` in `<BrowserRouter>` inside `<React.StrictMode>`.
- [ ] **Step 3:** Create `public/web.config` with a `<rewrite>` rule named
  `SPA fallback`:
  - It matches `.*`.
  - It has two conditions with `logicalGrouping="MatchAll"`:
    `{REQUEST_FILENAME}` with `matchType="IsFile" negate="true"`, and
    `{REQUEST_FILENAME}` with `matchType="IsDirectory" negate="true"`.
  - Its action is `type="Rewrite" url="/index.html"`.
- [ ] **Step 4:** Run `npx react-scripts build`. Expected: "Compiled", and
  `build/web.config` exists.

---

### Task 3: Make the URL the source of truth in `App.js`

**Files:**
- Modify: `react-frontend/src/App.js`:
  - the state at ~427 (`currentPage`), ~433 (`activeDataTab`), ~955
    (`activeDailyTab`) and the `activeDashboardTab` declaration
  - `handleLogin` (~1043) and `handleLogout` (~1062)
  - the data default-tab effect (~2249)

**Interfaces:**
- Consumes: all of Task 1's exports, plus `useLocation` and `useNavigate` from
  `react-router`.
- Produces (inside `PricingApp`, with the same names as today so the other
  call sites don't change):
  - `currentPage: string` is `parsed.page` when the user is logged in and
    `canViewPage` allows it. Otherwise it's `''`. A forbidden page is never
    rendered.
  - `setCurrentPage(page: string, opts?: { replace?: boolean })` navigates to
    `pathFor(page, defaultTabFor(page, permissions))`.
  - `activeDataTab` is the URL tab when the page is data, otherwise `''`.
    `activeDashboardTab` is the URL tab or `'rate_cart'`. `activeDailyTab` is
    the URL tab or `'item'`.
  - `setActiveDataTab`, `setActiveDashboardTab` and `setActiveDailyTab` each
    take `(tab, opts?)` and navigate to `pathFor(<their page>, tab)`.

- [ ] **Step 1:** Replace the four `useState` declarations with the values
  derived from the URL and the setters listed above.
- [ ] **Step 2:** Add one effect, keyed on `location.pathname`, `token` and
  `permissions`. It runs only when a token exists:
  - Page unknown, or `!canViewPage` → `navigate(pathFor(defaultPageFor(permissions), …), { replace: true })`.
    Skip this when `defaultPageFor` returns `''`.
  - Page has tabs but `parsed.tab` is null → replace with
    `defaultTabFor(page, permissions)`. This makes the old data effect at
    ~2249 redundant, so delete it.
- [ ] **Step 3:**
  - `handleLogin` no longer picks a page. The effect from step 2 keeps a
    permitted requested URL, or redirects. Remove its `setCurrentPage` branch.
  - `handleLogout` calls `navigate('/calculator', { replace: true })`.
  - `syncSession`'s `setCurrentPage(...)` (~458) passes `{ replace: true }`.
- [ ] **Step 4:** Run `npx react-scripts build` and
  `npx eslint src/App.js src/routes.js src/index.js`. Expected: it compiles,
  with no warnings on changed lines.
- [ ] **Step 5: Browser check.** Serve the build with the faked API, using the
  same mock approach as the recalculate check (fetch stub, localStorage
  session), plus a static server that falls back to `index.html`. Confirm each
  of these:
  - `/daily-report/township` opens that tab.
  - Clicking the Item tab changes the URL to `/daily-report/item`, and Back
    returns to township.
  - Refresh keeps the page.
  - `/data` is replaced with the first permitted data tab.
  - `/users` without `view_users` goes to the default page, and the Users page
    never renders.
  - `/nope` goes to the default page.
  - Logged out on `/history`: the login screen shows, and after login you're
    on `/history`.
  - A `syncSession` that removes `view_daily_report` while on
    `/daily-report/item` moves you to the default page.
- [ ] **Step 6: Commit.** Stage only these files: `routes.js`,
  `routes.test.js`, `index.js`, `public/web.config`, `package.json`,
  `package-lock.json`, the `App.js` hunks except line 4, and the spec and plan
  docs. Message: `add URL routing for pages and tabs`.
