// URL <-> page/tab mapping, page permissions and default page/tab choice.
// Page and tab ids are the ids App.js already uses (e.g. 'daily_report', 'branch_codes').

const DATA_TAB_PERMISSIONS = [
  ['gates', 'view_gates'],
  ['items', 'view_items'],
  ['branch_codes', 'view_branch_codes'],
  ['sd_codes', 'view_sd_codes'],
  ['rate_carts', 'view_rate_carts'],
];

const PAGES = [
  { id: 'calculator', slug: 'calculator' },
  { id: 'waybill', slug: 'way-bill' },
  { id: 'history', slug: 'history' },
  { id: 'dashboard', slug: 'dashboard', tabs: { rate_cart: 'rate-cart', third_party: 'third-party', cost_comparison: 'cost-comparison' } },
  { id: 'daily_report', slug: 'daily-report', tabs: { item: 'item', township: 'township', submitted: 'submitted' } },
  {
    id: 'data', slug: 'data',
    tabs: { gates: 'gates', items: 'items', branch_codes: 'branch-codes', sd_codes: 'sd-codes', rate_carts: 'rate-carts', cost_reports: 'cost-reports' },
  },
  { id: 'references', slug: 'references' },
  { id: 'users', slug: 'users' },
  { id: 'roles', slug: 'roles' },
  { id: 'activity_logs', slug: 'activity-logs' },
];

const byId = Object.fromEntries(PAGES.map(p => [p.id, p]));
const bySlug = Object.fromEntries(PAGES.map(p => [p.slug, p]));

export const pageHasTabs = (page) => !!byId[page]?.tabs;

export function parsePath(pathname) {
  const [pageSlug = '', tabSlug = ''] = (pathname || '').toLowerCase().split('/').filter(Boolean);
  const page = bySlug[pageSlug];
  if (!page) return { page: null, tab: null };
  const tabEntry = page.tabs && Object.entries(page.tabs).find(([, slug]) => slug === tabSlug);
  return { page: page.id, tab: tabEntry ? tabEntry[0] : null };
}

export function pathFor(page, tab = null) {
  const p = byId[page];
  if (!p) return '/';
  const tabSlug = tab && p.tabs ? p.tabs[tab] : null;
  return tabSlug ? `/${p.slug}/${tabSlug}` : `/${p.slug}`;
}

export function canViewPage(page, permissions = []) {
  if (page === 'data') return DATA_TAB_PERMISSIONS.some(([, perm]) => permissions.includes(perm));
  return !!byId[page] && permissions.includes(`view_${page}`);
}

// Data tabs are shown per permission (cost_reports: gates or items); other pages' tabs follow the page.
export function canViewTab(page, tab, permissions = []) {
  if (page !== 'data') return canViewPage(page, permissions);
  if (tab === 'cost_reports') return permissions.includes('view_gates') || permissions.includes('view_items');
  const entry = DATA_TAB_PERMISSIONS.find(([id]) => id === tab);
  return !!entry && permissions.includes(entry[1]);
}

export function defaultPageFor(permissions = []) {
  return ['calculator', 'history', 'dashboard', 'data', 'waybill'].find(p => canViewPage(p, permissions)) || '';
}

export function defaultTabFor(page, permissions = []) {
  if (page === 'data') return (DATA_TAB_PERMISSIONS.find(([, perm]) => permissions.includes(perm)) || [null])[0];
  if (page === 'dashboard') return 'rate_cart';
  if (page === 'daily_report') return 'item';
  return null;
}
