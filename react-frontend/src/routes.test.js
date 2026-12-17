import { parsePath, pathFor, canViewPage, canViewTab, defaultPageFor, defaultTabFor } from './routes';

test('data tabs follow their own permissions; other tabs follow the page', () => {
  expect(canViewTab('data', 'sd_codes', ['view_gates'])).toBe(false);
  expect(canViewTab('data', 'sd_codes', ['view_sd_codes'])).toBe(true);
  expect(canViewTab('data', 'cost_reports', ['view_items'])).toBe(true);
  expect(canViewTab('data', 'cost_reports', ['view_rate_carts'])).toBe(false);
  expect(canViewTab('dashboard', 'cost_comparison', ['view_dashboard'])).toBe(true);
});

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
  [['data', 'rate_carts'], ['data', 'cost_reports'], ['daily_report', 'submitted'], ['dashboard', 'third_party'], ['users', null]]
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

test('way bill page has its own URL and permission', () => {
  expect(parsePath('/way-bill')).toEqual({ page: 'waybill', tab: null });
  expect(pathFor('waybill')).toBe('/way-bill');
  expect(canViewPage('waybill', ['view_calculator'])).toBe(false);
  expect(canViewPage('waybill', ['view_waybill'])).toBe(true);
  expect(defaultPageFor(['view_waybill'])).toBe('waybill');
  expect(defaultPageFor(['view_waybill', 'view_calculator'])).toBe('calculator');
});
