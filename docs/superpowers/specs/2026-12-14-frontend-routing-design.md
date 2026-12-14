# Frontend URL routing: design

Date: 2026-12-14. Status: draft for approval.

## Intent

Today the React frontend (`react-frontend/src/App.js`) has no routing. The page
and the tab within a page are held only in memory (`currentPage`,
`activeDataTab`, `activeDashboardTab`, `activeDailyTab`). The address bar never
changes. That causes three problems:

- refreshing always returns to the Calculator
- the browser Back and Forward buttons leave the app
- you can't link to a page or tab

Every page and tab gets its own clean URL, so refresh, Back/Forward and links
all work.

## Goals

- One URL per page, plus one per tab on Data, Dashboard and Daily Report.
- Refresh keeps you on the same page and tab.
- Back and Forward move between pages and tabs.
- After login, you land on the URL you originally asked for, if you have access
  to it. Otherwise you land on your default page.
- Works under IIS on Windows Server: a refresh or a pasted link to a deep URL
  must not return a 404.

## Non-goals

- Splitting `App.js` into separate page components or files.
- Putting filters, dates or other page state into the URL. Only the page and
  the tab go in the URL.
- Any visual change.
- Any backend change.

## Anti-goals (a failure even if routing "works")

- A URL that shows a page or tab the user has no permission for. The existing
  permission checks must keep deciding what is shown.
- A refresh on a deep URL that returns an IIS 404.
- Any change to existing behaviour on the current page or tab, such as data
  loads, the 30-second session sync, or the maintenance screen.

## Constraints

- Create React App (`react-scripts` 5), React 19, one large `PricingApp`
  component.
- The app is served from the site root on IIS. The build already assumes `/`.
- IIS needs the URL Rewrite module for the fallback rule. The user is to
  confirm it is installed on the server.

## Approaches considered

- **A. React Router with clean URLs and an IIS rewrite rule.** Chosen by the
  user. Standard library, clean URLs. Needs URL Rewrite on IIS.
- **B. React Router with hash URLs (`/#/...`).** Needs no server setup, but the
  URLs look odd, and moving to clean URLs later breaks bookmarks.
- Splitting `App.js` into route components was ruled out as far bigger than
  routing needs.

## Design

**Library.** Add `react-router` v7 and wrap `<App />` in `<BrowserRouter>` in
`index.js`.

- v7 is used rather than the current v8, because v8 requires Node >= 22.22 and
  this machine has 22.16.
- Imports come from `react-router`, not `react-router-dom`, which v8 drops. That
  keeps a later upgrade simple.

**URL becomes the source of truth.**

- `currentPage` and the three tab states are derived from the URL through
  `useLocation`, instead of being held in `useState`.
- The existing setters are kept under the same names, but now call
  `navigate(...)`. The rest of `App.js` (17 `setCurrentPage` calls and the tab
  buttons) works unchanged.
- One route table maps each page id and tab id to a path.

| Page / tab | URL |
|---|---|
| calculator (default) | `/calculator` (`/` redirects here) |
| history | `/history` |
| dashboard: rate_cart, third_party, cost_comparison | `/dashboard/rate-cart`, `/dashboard/third-party`, `/dashboard/cost-comparison` |
| daily_report: item, township, submitted | `/daily-report/item`, `/daily-report/township`, `/daily-report/submitted` |
| data: gates, items, branch_codes, sd_codes, rate_carts, cost_reports | `/data/gates`, `/data/items`, `/data/branch-codes`, `/data/sd-codes`, `/data/rate-carts`, `/data/cost-reports` |
| references | `/references` |
| users | `/users` |
| roles | `/roles` |
| activity_logs | `/activity-logs` |

A page URL without a tab, such as `/data`, uses that page's current default
tab. For Data that is the first tab the user is allowed to see, using the
existing logic at `App.js:2250`. The URL is then replaced (not pushed) with the
full tab URL.

**Unknown URLs and missing permission.** These are handled the same way the app
handles a missing page today: the user is sent to their default page, as
`handleLogin` and `syncSession` already decide. This is a URL replace, not a
push, so Back doesn't loop.

**Login.**

- When there is no token, any URL shows the login screen, and the URL is kept.
- After login, if the requested page is permitted, the user stays there.
  Otherwise the existing `handleLogin` choice of default page applies.
- Logout goes to `/calculator`, as today's `setCurrentPage('calculator')` does.

**IIS.** Add `react-frontend/public/web.config` so every build includes it. It
holds a URL Rewrite rule: any request that is not an existing file or directory
is served `/index.html`.

## Left to the builder

- Exact React Router version and API details. Check current docs.
- Whether derived tab state needs small adjustments where code reads a tab
  before the URL settles.

## Verification

- `npm run build` passes, with no new lint warnings.
- With the API faked in the browser preview, the following all work:
  - each URL shows the right page and tab
  - tab clicks update the URL
  - Back and Forward work
  - refresh keeps the page
  - a forbidden or unknown URL falls back to the default page
  - login returns you to the URL you asked for
- The `web.config` rule can't be tested locally. The user checks it on IIS.
