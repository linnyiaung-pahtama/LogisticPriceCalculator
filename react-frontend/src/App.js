import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { parsePath, pathFor, canViewPage, canViewTab, defaultPageFor, defaultTabFor, pageHasTabs } from './routes';
import { Trash2, Calculator, Database, FileText, Plus, Edit2, Download, Upload, X, History, Save, FileDown, LogOut, User, Users, List as ListIcon, Search, Clock, CheckCircle, Shield, Calendar, Percent, BarChart2, Key, Activity, ChevronRight, ChevronDown, Filter } from 'lucide-react';

const API_URL = 'http://app.pahtama.com:8000';

// --- Maintenance Mode ---
// Flip to true to show the maintenance screen to everyone except admins.
const MAINTENANCE_MODE = false;
const MAINTENANCE_MESSAGE = 'We are performing maintenance. Please check back shortly.';

const AVAILABLE_PERMISSIONS = [
  { id: 'view_calculator', label: 'View Calculator' },
  { id: 'view_waybill', label: 'View Way Bill' },
  { id: 'view_history', label: 'View History' },
  { id: 'view_dashboard', label: 'View Dashboard' },
  { id: 'view_users', label: 'View Users' },
  { id: 'add_user', label: 'Add User' },
  { id: 'edit_user', label: 'Edit User' },
  { id: 'delete_user', label: 'Delete User' },
  { id: 'view_roles', label: 'View Roles' },
  { id: 'add_role', label: 'Add Role' },
  { id: 'edit_role', label: 'Edit Role' },
  { id: 'delete_role', label: 'Delete Role' },
  { id: 'view_gates', label: 'View Gates' },
  { id: 'add_gate', label: 'Add Gate' },
  { id: 'edit_gate', label: 'Edit Gate' },
  { id: 'delete_gate', label: 'Delete Gate' },
  { id: 'view_items', label: 'View Items' },
  { id: 'add_item', label: 'Add Item' },
  { id: 'edit_item', label: 'Edit Item' },
  { id: 'delete_item', label: 'Delete Item' },
  { id: 'view_references', label: 'View References' },
  { id: 'add_reference', label: 'Add Reference' },
  { id: 'edit_reference', label: 'Edit Reference' },
  { id: 'delete_reference', label: 'Delete Reference' },
  { id: 'view_all_history', label: 'View All History' },
  { id: 'submit_calculation', label: 'Submit Calculation' },
  { id: 'claim_calculation', label: 'Claim Calculation' },
  { id: 'delete_history', label: 'Delete History' },
  { id: 'view_rate_carts', label: 'View Rate Carts' },
  { id: 'add_rate_cart', label: 'Add Rate Cart' },
  { id: 'edit_rate_cart', label: 'Edit Rate Cart' },
  { id: 'view_daily_report', label: 'View Daily Report' },
  { id: 'recalculate_daily_report', label: 'Recalculate Daily Report' },
  { id: 'view_activity_logs', label: 'View Activity Logs' },
  { id: 'view_branch_codes', label: 'View Branch Codes' },
  { id: 'add_branch_code', label: 'Add Branch Code' },
  { id: 'edit_branch_code', label: 'Edit Branch Code' },
  { id: 'delete_branch_code', label: 'Delete Branch Code' },
  { id: 'view_sd_codes', label: 'View SD Codes' },
  { id: 'add_sd_code', label: 'Add SD Code' },
  { id: 'edit_sd_code', label: 'Edit SD Code' },
  { id: 'delete_sd_code', label: 'Delete SD Code' },
];

// --- Manual Daily Report Recalculation ---
const RECALC_MAX_DAYS = 31;
const RECALC_STATUS_STYLES = {
  saved: { label: 'Saved', className: 'bg-green-100 text-green-800' },
  no_data: { label: 'No source data', className: 'bg-gray-100 text-gray-700' },
  no_match: { label: 'No match', className: 'bg-gray-100 text-gray-700' },
  failed: { label: 'Failed', className: 'bg-red-100 text-red-800' },
};

const MultiSelectFilter = ({ label, options, selected, onChange, disabled }) => {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const term = search.trim().toLowerCase();
  const filtered = term ? options.filter(o => o.label.toLowerCase().includes(term)) : options;
  const shown = filtered.slice(0, 200);
  const toggle = (value) => onChange(selected.includes(value) ? selected.filter(v => v !== value) : [...selected, value]);
  const summary = selected.length === 0 ? 'All' : selected.length <= 2 ? selected.join(', ') : `${selected.length} selected`;

  return (
    <div className="relative">
      <label className="block text-sm font-semibold mb-1">{label}</label>
      <button
        type="button"
        disabled={disabled}
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between gap-2 p-2 border rounded bg-white text-left text-sm disabled:bg-gray-100 disabled:cursor-not-allowed"
      >
        <span className={`truncate ${selected.length === 0 ? 'text-gray-500' : 'text-gray-800'}`}>{summary}</span>
        <ChevronDown size={16} className="text-gray-500 shrink-0" />
      </button>
      {open && !disabled && (
        <div className="absolute z-10 mt-1 w-full bg-white border rounded shadow-lg">
          <div className="p-2 border-b flex gap-2">
            <input
              autoFocus
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search..."
              className="flex-1 p-1 border rounded text-sm"
            />
            {selected.length > 0 && (
              <button type="button" onClick={() => onChange([])} className="text-xs text-blue-600 hover:underline">Clear</button>
            )}
          </div>
          <div className="max-h-56 overflow-y-auto p-1">
            {shown.length === 0 && <div className="p-2 text-sm text-gray-500">No options</div>}
            {shown.map(o => (
              <label key={o.value} className="flex items-center gap-2 text-sm p-1 rounded hover:bg-gray-100 cursor-pointer">
                <input type="checkbox" checked={selected.includes(o.value)} onChange={() => toggle(o.value)} className="rounded text-blue-600" />
                <span className="truncate">{o.label}</span>
              </label>
            ))}
            {filtered.length > shown.length && (
              <div className="p-2 text-xs text-gray-500">Showing {shown.length} of {filtered.length}. Type to narrow the list.</div>
            )}
          </div>
          <div className="p-2 border-t text-right">
            <button type="button" onClick={() => setOpen(false)} className="text-sm px-3 py-1 bg-gray-200 rounded hover:bg-gray-300">Done</button>
          </div>
        </div>
      )}
    </div>
  );
};

const RecalculateDailyReportModal = ({ authFetch, getErrorMessage, defaultStart, defaultEnd, onClose, onFinished }) => {
  const [startDate, setStartDate] = useState(defaultStart || '');
  const [endDate, setEndDate] = useState(defaultEnd || defaultStart || '');
  const [options, setOptions] = useState({ branches: [], drivers: [], principals: [], brands: [], items: [] });
  const [optionsError, setOptionsError] = useState('');
  const [isLoadingOptions, setIsLoadingOptions] = useState(false);
  const [selected, setSelected] = useState({ branches: [], drivers: [], principals: [], brands: [], item_codes: [] });
  const [confirming, setConfirming] = useState(false);
  const [isRunning, setIsRunning] = useState(false);
  const [runError, setRunError] = useState('');
  const [result, setResult] = useState(null);

  const dayCount = (() => {
    if (!startDate || !endDate) return 0;
    const diff = (new Date(endDate) - new Date(startDate)) / 86400000;
    return Number.isFinite(diff) ? Math.round(diff) + 1 : 0;
  })();
  const rangeError = !startDate || !endDate ? 'Choose a start and end date.'
    : dayCount < 1 ? 'Start date cannot be after end date.'
    : dayCount > RECALC_MAX_DAYS ? `Date range is limited to ${RECALC_MAX_DAYS} days.`
    : '';

  useEffect(() => {
    setConfirming(false);
    if (rangeError) return;
    let cancelled = false;
    const load = async () => {
      setIsLoadingOptions(true);
      setOptionsError('');
      try {
        const params = new URLSearchParams({ start_date: startDate, end_date: endDate });
        const response = await authFetch(`${API_URL}/account/daily-rate-cut-report/recalculate/options?${params}`);
        const data = await response.json();
        if (cancelled) return;
        if (!response.ok) { setOptionsError(getErrorMessage(data)); return; }
        setOptions(data);
        const keep = (vals, allowed) => vals.filter(v => allowed.includes(v));
        setSelected(prev => ({
          branches: keep(prev.branches, data.branches),
          drivers: keep(prev.drivers, data.drivers),
          principals: keep(prev.principals, data.principals),
          brands: keep(prev.brands, data.brands),
          item_codes: keep(prev.item_codes, data.items.map(i => i.code)),
        }));
      } catch (error) {
        if (!cancelled) setOptionsError(error.message);
      } finally {
        if (!cancelled) setIsLoadingOptions(false);
      }
    };
    load();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [startDate, endDate, rangeError]);

  const setFilter = (key) => (values) => { setSelected(prev => ({ ...prev, [key]: values })); setConfirming(false); };
  const toOptions = (vals) => vals.map(v => ({ value: v, label: v }));
  const activeFilters = [
    ['Branch', selected.branches], ['Driver', selected.drivers], ['Principal', selected.principals],
    ['Brand', selected.brands], ['Item Code', selected.item_codes],
  ].filter(([, v]) => v.length > 0);

  const runRecalc = async () => {
    setIsRunning(true);
    setRunError('');
    try {
      const response = await authFetch(`${API_URL}/account/daily-rate-cut-report/recalculate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ start_date: startDate, end_date: endDate, ...selected }),
      });
      const data = await response.json();
      if (!response.ok) { setRunError(getErrorMessage(data)); return; }
      setResult(data);
      onFinished(data);
    } catch (error) {
      setRunError(error.message);
    } finally {
      setIsRunning(false);
      setConfirming(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-2xl font-bold">Recalculate Allocation</h2>
          <button onClick={onClose} disabled={isRunning} className="text-gray-500 hover:text-gray-700 disabled:opacity-50"><X size={22} /></button>
        </div>

        {!result ? (
          <>
            <p className="text-sm text-gray-600 mb-4">
              Recalculates the saved Allocation by Item and Allocation by Township &amp; Customer rows from the source data, current rate carts and driver overrides.
              Leave a filter on <span className="font-semibold">All</span> to include everything.
            </p>
            <div className="grid grid-cols-2 gap-4 mb-4">
              <div>
                <label className="block text-sm font-semibold mb-1">Start Date <span className="text-red-500">*</span></label>
                <input type="date" value={startDate} disabled={isRunning} onChange={(e) => setStartDate(e.target.value)} className="w-full p-2 border rounded disabled:bg-gray-100" />
              </div>
              <div>
                <label className="block text-sm font-semibold mb-1">End Date <span className="text-red-500">*</span></label>
                <input type="date" value={endDate} disabled={isRunning} onChange={(e) => setEndDate(e.target.value)} className="w-full p-2 border rounded disabled:bg-gray-100" />
              </div>
            </div>
            {rangeError && <div className="text-sm text-red-600 mb-3">{rangeError}</div>}
            {optionsError && <div className="text-sm text-red-600 mb-3">Could not load filter options: {optionsError}</div>}
            {isLoadingOptions && <div className="text-sm text-gray-500 mb-3">Loading filter options...</div>}

            <div className="grid grid-cols-2 gap-4">
              <MultiSelectFilter label="Branch" options={toOptions(options.branches)} selected={selected.branches} onChange={setFilter('branches')} disabled={isRunning || isLoadingOptions || !!rangeError} />
              <MultiSelectFilter label="Driver Name" options={toOptions(options.drivers)} selected={selected.drivers} onChange={setFilter('drivers')} disabled={isRunning || isLoadingOptions || !!rangeError} />
              <MultiSelectFilter label="Principal" options={toOptions(options.principals)} selected={selected.principals} onChange={setFilter('principals')} disabled={isRunning || isLoadingOptions || !!rangeError} />
              <MultiSelectFilter label="Brand" options={toOptions(options.brands)} selected={selected.brands} onChange={setFilter('brands')} disabled={isRunning || isLoadingOptions || !!rangeError} />
              <div className="col-span-2">
                <MultiSelectFilter
                  label="Item Code"
                  options={options.items.map(i => ({ value: i.code, label: i.name ? `${i.code} - ${i.name}` : i.code }))}
                  selected={selected.item_codes}
                  onChange={setFilter('item_codes')}
                  disabled={isRunning || isLoadingOptions || !!rangeError}
                />
              </div>
            </div>

            {(selected.principals.length > 0 || selected.brands.length > 0 || selected.item_codes.length > 0) && (
              <div className="mt-4 text-xs text-gray-600 bg-blue-50 border border-blue-100 rounded p-2">
                Principal, Brand and Item Code pick the drivers who delivered those goods. Each of those drivers is recalculated in full for the day, because a driver's cost per carton and per kg depends on everything they carried.
              </div>
            )}

            {runError && <div className="mt-4 text-sm text-red-600 whitespace-pre-line">{runError}</div>}

            {confirming && (
              <div className="mt-4 text-sm bg-yellow-50 border border-yellow-200 rounded p-3">
                <div className="font-semibold text-yellow-900 mb-1">Replace saved rows?</div>
                <div className="text-yellow-900">
                  {dayCount} day(s), {startDate} to {endDate}.{' '}
                  {activeFilters.length === 0
                    ? 'Every driver on each day will be recalculated.'
                    : `Only drivers matching: ${activeFilters.map(([l, v]) => `${l} (${v.length})`).join(', ')}.`}
                  {' '}This cannot be undone, but you can run it again at any time.
                </div>
              </div>
            )}

            <div className="flex gap-2 mt-6">
              {!confirming ? (
                <button
                  onClick={() => setConfirming(true)}
                  disabled={!!rangeError || isLoadingOptions || isRunning}
                  className="flex-1 bg-orange-600 text-white py-2 rounded hover:bg-orange-700 disabled:opacity-70 disabled:cursor-not-allowed font-semibold"
                >
                  Recalculate
                </button>
              ) : (
                <button
                  onClick={runRecalc}
                  disabled={isRunning}
                  className="flex-1 bg-red-600 text-white py-2 rounded hover:bg-red-700 disabled:opacity-70 disabled:cursor-not-allowed font-semibold"
                >
                  {isRunning ? `Recalculating ${dayCount} day(s)...` : 'Yes, recalculate'}
                </button>
              )}
              <button
                onClick={confirming && !isRunning ? () => setConfirming(false) : onClose}
                disabled={isRunning}
                className="flex-1 bg-gray-300 text-gray-700 py-2 rounded hover:bg-gray-400 disabled:opacity-70 disabled:cursor-not-allowed"
              >
                {confirming ? 'Back' : 'Cancel'}
              </button>
            </div>
          </>
        ) : (
          <>
            <p className="text-sm text-gray-700 mb-3">
              {result.saved} day(s) saved{result.failed > 0 ? `, ${result.failed} failed (their existing rows are unchanged)` : ''}.
            </p>
            <div className="border rounded overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="text-left p-2">Date</th>
                    <th className="text-left p-2">Result</th>
                    <th className="text-right p-2">Drivers</th>
                    <th className="text-right p-2">Item rows</th>
                    <th className="text-right p-2">Township rows</th>
                  </tr>
                </thead>
                <tbody>
                  {result.results.map(r => {
                    const style = RECALC_STATUS_STYLES[r.status] || RECALC_STATUS_STYLES.failed;
                    return (
                      <tr key={r.date} className="border-t align-top">
                        <td className="p-2 whitespace-nowrap">{r.date}</td>
                        <td className="p-2">
                          <span className={`px-2 py-0.5 rounded text-xs font-semibold ${style.className}`}>{style.label}</span>
                          {r.message && <div className="text-xs text-gray-600 mt-1">{r.message}</div>}
                        </td>
                        <td className="p-2 text-right">{r.status === 'saved' ? r.drivers : '-'}</td>
                        <td className="p-2 text-right">{r.status === 'saved' ? r.item_rows : '-'}</td>
                        <td className="p-2 text-right">{r.status === 'saved' ? r.township_rows : '-'}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="flex gap-2 mt-6">
              <button onClick={() => { setResult(null); setConfirming(false); }} className="flex-1 bg-blue-600 text-white py-2 rounded hover:bg-blue-700">Run another</button>
              <button onClick={onClose} className="flex-1 bg-gray-300 text-gray-700 py-2 rounded hover:bg-gray-400">Close</button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

// --- Login Component ---
const LoginScreen = ({ onLogin }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setIsSubmitting(true);
    
    const formData = new FormData();
    formData.append('username', username);
    formData.append('password', password);

    try {
      const response = await fetch(`${API_URL}/token`, {
        method: 'POST',
        body: formData,
      });

      if (response.ok) {
        const data = await response.json();
        onLogin(data);
      } else {
        setError('Invalid username or password');
      }
    } catch (err) {
      setError('Login failed. Check server connection.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100">
      <div className="bg-white p-8 rounded-lg shadow-md w-96">
        <h1 className="text-2xl font-bold mb-6 text-center text-blue-600">Logistics Cost Calculator</h1>
        {error && <div className="bg-red-100 text-red-700 p-2 rounded mb-4 text-sm text-center">{error}</div>}
        <form onSubmit={handleSubmit}>
          <div className="mb-4">
            <label className="block text-gray-700 text-sm font-bold mb-2">Username <span className="text-red-500">*</span></label>
            <input type="text" value={username} onChange={(e) => setUsername(e.target.value)} className="w-full p-2 border rounded focus:outline-none focus:border-blue-500" placeholder="Enter username" required disabled={isSubmitting} />
          </div>
          <div className="mb-6">
            <label className="block text-gray-700 text-sm font-bold mb-2">Password <span className="text-red-500">*</span></label>
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full p-2 border rounded focus:outline-none focus:border-blue-500" placeholder="Enter password" required disabled={isSubmitting} />
          </div>
          <button type="submit" disabled={isSubmitting} className="w-full bg-blue-600 text-white py-2 rounded hover:bg-blue-700 transition font-semibold disabled:opacity-70 disabled:cursor-not-allowed">
            {isSubmitting ? 'Signing In...' : 'Sign In'}
          </button>
        </form>
      </div>
    </div>
  );
};


// Add this new component:
const MaintenanceScreen = () => (
  <div className="min-h-screen flex items-center justify-center bg-gray-100">
    <div className="bg-white p-8 rounded-lg shadow-md w-96 text-center">
      <Activity size={48} className="text-yellow-500 mx-auto mb-4" />
      <h1 className="text-2xl font-bold mb-2 text-gray-800">Under Maintenance</h1>
      <p className="text-gray-500 mb-6">{MAINTENANCE_MESSAGE}</p>
      <button onClick={() => window.location.reload()} className="w-full bg-blue-600 text-white py-2 rounded hover:bg-blue-700 transition font-semibold">
        Try Again
      </button>
    </div>
  </div>
);

// --- Main Application Component ---
const PricingApp = () => {
  useEffect(() => {
    document.documentElement.style.fontSize = '14px';
    return () => { document.documentElement.style.fontSize = ''; };
  }, []);

  const [token, setToken] = useState(localStorage.getItem('token') || null);
  const [userRole, setUserRole] = useState(localStorage.getItem('userRole') || null);
  const [username, setUsername] = useState(localStorage.getItem('username') || '');
  const [permissions, setPermissions] = useState(JSON.parse(localStorage.getItem('permissions')) || []);

  // --- Routing: the URL is the source of truth for the page and its tab (see routes.js) ---
  const location = useLocation();
  const navigate = useNavigate();
  const parsedRoute = parsePath(location.pathname);
  const routePermitted = !!token && !!parsedRoute.page && canViewPage(parsedRoute.page, permissions);
  const currentPage = routePermitted ? parsedRoute.page : '';
  const routeTab = routePermitted && parsedRoute.tab && canViewTab(parsedRoute.page, parsedRoute.tab, permissions) ? parsedRoute.tab : null;
  const lastTabRef = useRef({}); // last tab visited per page, so returning to a page reopens it
  const lostAccessFallbackRef = useRef(null); // set by the session sync when permissions change
  if (currentPage && routeTab) lastTabRef.current[currentPage] = routeTab;

  const setCurrentPage = (page, opts = {}) => {
    if (!page) return;
    const remembered = lastTabRef.current[page];
    const tab = pageHasTabs(page)
      ? (remembered && canViewTab(page, remembered, permissions) ? remembered : defaultTabFor(page, permissions))
      : null;
    goTo(pathFor(page, tab), opts);
  };
  // Re-clicking the current page/tab must not add a history entry (it did nothing before routing).
  const goTo = (path, opts = {}) => navigate(path, { replace: !!opts.replace || path === location.pathname });
  const tabSetterFor = (page) => (tab, opts = {}) => goTo(pathFor(page, tab), opts);

  const activeDataTab = currentPage === 'data' ? (routeTab || '') : '';
  const setActiveDataTab = tabSetterFor('data');
  // --- NEW: Background Permission Sync ---
  useEffect(() => {
    let isMounted = true;
    
    const syncSession = async () => {
      if (!token) return;
      try {
        // authFetch automatically handles 401s (session expiry / user deleted) and logs them out
        const response = await authFetch(`${API_URL}/users/me`);
        
        if (response.ok && isMounted) {
          const data = await response.json();
          
          // Only update state if there is an actual change to prevent unnecessary re-renders
          const currentPermsStr = localStorage.getItem('permissions');
          const newPermsStr = JSON.stringify(data.permissions);
          
          if (currentPermsStr !== newPermsStr || localStorage.getItem('userRole') !== data.role || localStorage.getItem('username') !== data.username) {
            setPermissions(data.permissions);
            setUserRole(data.role);
            setUsername(data.username);
            localStorage.setItem('permissions', newPermsStr);
            localStorage.setItem('userRole', data.role);
            localStorage.setItem('username', data.username);
            
            // Optional: If they lose access to their current page, boot them to dashboard
            if (!data.permissions.includes(`view_${currentPage}`) && currentPage !== '') {
               showNotification("Your permissions were updated by an administrator.", "info");
               // The routing effect does the redirect (only if this page is now forbidden),
               // to the same page as before: dashboard if allowed, else calculator.
               lostAccessFallbackRef.current = data.permissions.includes('view_dashboard') ? 'dashboard' : 'calculator';
            }
          }
        }
      } catch (error) {
        console.error("Failed to sync session:", error);
      }
    };

    // Run immediately on mount, and then poll every 30 seconds
    syncSession();
    const interval = setInterval(syncSession, 30000); 

    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, [token, currentPage]); // Re-bind if token or page changes
  // --- END NEW ---

  const getCurrentMonthString = () => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  };

  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isUploading, setIsUploading] = useState(false);

  // Dashboard State
  const activeDashboardTab = currentPage === 'dashboard' && routeTab ? routeTab : 'rate_cart';
  const setActiveDashboardTab = tabSetterFor('dashboard');
  const [dashboardMonth, setDashboardMonth] = useState(getCurrentMonthString());
  const [dashboardBranch, setDashboardBranch] = useState('');
  const [dashboardBranches, setDashboardBranches] = useState([]);
  const [dashboardToLoc, setDashboardToLoc] = useState(''); 
  const [dashboardToLocs, setDashboardToLocs] = useState([]); 
  const [isDashboardLoading, setIsDashboardLoading] = useState(false);
  const [allocationData, setAllocationData] = useState([]);
  const [calculatedData, setCalculatedData] = useState([]);
  const [selectedAllocBrand, setSelectedAllocBrand] = useState(''); 
  const [selectedCalcBrand, setSelectedCalcBrand] = useState('');


// Branch & SD Code States
  const [branchCodes, setBranchCodes] = useState([]);
  const [sdCodes, setSDCodes] = useState([]);
  const [branchCodeFilters, setBranchCodeFilters] = useState({ log_pric: '', code: '', name: '', dept: '', principal: '', description: '' });
  const [sdCodeFilters, setSDCodeFilters] = useState({ channel: '', code: '', name: '', description: '', dept: '', principal: '', log_pric: '' });
  const [showBranchCodeModal, setShowBranchCodeModal] = useState(false);
  const [showSDCodeModal, setShowSDCodeModal] = useState(false);
  const [editingBranchCode, setEditingBranchCode] = useState(null);
  const [editingSDCode, setEditingSDCode] = useState(null);


  const BranchCodeModal = ({ codeObj, onSave, onClose, isSaving }) => {
    const [formData, setFormData] = useState(codeObj || { log_pric: '', code: '', name: '', dept: '', principal: '', description: '' });
    const [searchResults, setSearchResults] = useState([]);
    const [isSearching, setIsSearching] = useState(false);
    const [isValidating, setIsValidating] = useState(false);
    const [searchTerm, setSearchTerm] = useState(codeObj ? codeObj.log_pric : '');

    const handleSearch = async (query) => {
        setSearchTerm(query);
        if (query.length < 2) { setSearchResults([]); return; }
        setIsSearching(true);
        try {
            const response = await authFetch(`${API_URL}/dwbi/principals/search?q=${encodeURIComponent(query)}`);
            if (response.ok) setSearchResults((await response.json()).principals);
        } catch (error) {} finally { setIsSearching(false); }
    };

    const selectPrincipal = (selectedName) => {
        setFormData({ ...formData, log_pric: selectedName });
        setSearchTerm(selectedName); 
        setSearchResults([]); 
    };

    const handleSaveButton = async () => {
        if (!searchTerm) { showNotification("Log-Pric required", "error"); return; }
        setIsValidating(true);
        try {
            const response = await authFetch(`${API_URL}/dwbi/principals/validate?name=${encodeURIComponent(searchTerm)}`);
            if (response.ok) {
                const result = await response.json();
                if (result.valid) onSave({ ...formData, log_pric: result.principal });
                else showNotification("Invalid Log-Pric (Not found in DWBI).", "error");
            } else showNotification("Validation check failed.", "error");
        } catch (error) { showNotification("Network error", "error"); } finally { setIsValidating(false); }
    };

    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div className="bg-white rounded-lg p-6 w-full max-w-md max-h-[90vh] overflow-y-auto">
          <h2 className="text-2xl font-bold mb-4">{codeObj ? 'Edit Branch Code' : 'Add Branch Code'}</h2>
          <div className="space-y-4">
            <div className="relative">
              <label className="block text-sm font-semibold mb-1">Log-Pric <span className="text-red-500">*</span></label>
              <div className="relative">
                <input disabled={isSaving || isValidating} type="text" value={searchTerm} onChange={(e) => handleSearch(e.target.value)} className="w-full p-2 border rounded pr-8" placeholder="Type to search..." />
                <div className="absolute right-2 top-2 text-gray-400"><Search size={18} /></div>
              </div>
              {searchResults.length > 0 && (
                <div className="absolute z-10 w-full bg-white border rounded shadow-lg max-h-48 overflow-y-auto mt-1">
                  {searchResults.map((res, idx) => (
                    <div key={idx} onClick={() => selectPrincipal(res)} className="p-2 hover:bg-blue-50 cursor-pointer border-b last:border-0 text-sm">
                      <div className="font-bold text-gray-800">{res}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div><label className="block text-sm font-semibold mb-1">Code</label><input disabled={isSaving} type="text" value={formData.code} onChange={(e) => setFormData({...formData, code: e.target.value})} className="w-full p-2 border rounded" /></div>
            <div><label className="block text-sm font-semibold mb-1">Name</label><input disabled={isSaving} type="text" value={formData.name} onChange={(e) => setFormData({...formData, name: e.target.value})} className="w-full p-2 border rounded" /></div>
            <div><label className="block text-sm font-semibold mb-1">Dept</label><input disabled={isSaving} type="text" value={formData.dept} onChange={(e) => setFormData({...formData, dept: e.target.value})} className="w-full p-2 border rounded" /></div>
            <div><label className="block text-sm font-semibold mb-1">Principal</label><input disabled={isSaving} type="text" value={formData.principal} onChange={(e) => setFormData({...formData, principal: e.target.value})} className="w-full p-2 border rounded" /></div>
            <div><label className="block text-sm font-semibold mb-1">Description</label><input disabled={isSaving} type="text" value={formData.description} onChange={(e) => setFormData({...formData, description: e.target.value})} className="w-full p-2 border rounded" /></div>
          </div>
          <div className="flex gap-2 mt-6">
            <button onClick={handleSaveButton} disabled={isValidating || isSaving} className="flex-1 bg-blue-600 text-white py-2 rounded hover:bg-blue-700 disabled:opacity-70 disabled:cursor-not-allowed">
              {isValidating ? "Validating..." : isSaving ? "Saving..." : "Save"}
            </button>
            <button onClick={onClose} disabled={isValidating || isSaving} className="flex-1 bg-gray-300 text-gray-700 py-2 rounded hover:bg-gray-400 disabled:opacity-70 disabled:cursor-not-allowed">Cancel</button>
          </div>
        </div>
      </div>
    );
  };

  const SDCodeModal = ({ codeObj, onSave, onClose, isSaving }) => {
    const [formData, setFormData] = useState(codeObj || { channel: '', code: '', name: '', description: '', dept: '', principal: '', log_pric: '' });
    const [searchResults, setSearchResults] = useState([]);
    const [isSearching, setIsSearching] = useState(false);
    const [isValidating, setIsValidating] = useState(false);
    const [searchTerm, setSearchTerm] = useState(codeObj ? codeObj.log_pric : '');

    const handleSearch = async (query) => {
        setSearchTerm(query);
        if (query.length < 2) { setSearchResults([]); return; }
        setIsSearching(true);
        try {
            const response = await authFetch(`${API_URL}/dwbi/principals/search?q=${encodeURIComponent(query)}`);
            if (response.ok) setSearchResults((await response.json()).principals);
        } catch (error) {} finally { setIsSearching(false); }
    };

    const selectPrincipal = (selectedName) => {
        setFormData({ ...formData, log_pric: selectedName });
        setSearchTerm(selectedName); 
        setSearchResults([]); 
    };

    const handleSaveButton = async () => {
        if (!searchTerm) { showNotification("Log-Pric required", "error"); return; }
        setIsValidating(true);
        try {
            const response = await authFetch(`${API_URL}/dwbi/principals/validate?name=${encodeURIComponent(searchTerm)}`);
            if (response.ok) {
                const result = await response.json();
                if (result.valid) onSave({ ...formData, log_pric: result.principal });
                else showNotification("Invalid Log-Pric (Not found in DWBI).", "error");
            } else showNotification("Validation check failed.", "error");
        } catch (error) { showNotification("Network error", "error"); } finally { setIsValidating(false); }
    };

    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div className="bg-white rounded-lg p-6 w-full max-w-md max-h-[90vh] overflow-y-auto">
          <h2 className="text-2xl font-bold mb-4">{codeObj ? 'Edit SD Code' : 'Add SD Code'}</h2>
          <div className="space-y-4">
            <div className="relative">
              <label className="block text-sm font-semibold mb-1">Log-Pric <span className="text-red-500">*</span></label>
              <div className="relative">
                <input disabled={isSaving || isValidating} type="text" value={searchTerm} onChange={(e) => handleSearch(e.target.value)} className="w-full p-2 border rounded pr-8" placeholder="Type to search..." />
                <div className="absolute right-2 top-2 text-gray-400"><Search size={18} /></div>
              </div>
              {searchResults.length > 0 && (
                <div className="absolute z-10 w-full bg-white border rounded shadow-lg max-h-48 overflow-y-auto mt-1">
                  {searchResults.map((res, idx) => (
                    <div key={idx} onClick={() => selectPrincipal(res)} className="p-2 hover:bg-blue-50 cursor-pointer border-b last:border-0 text-sm">
                      <div className="font-bold text-gray-800">{res}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div><label className="block text-sm font-semibold mb-1">Channel</label><input disabled={isSaving} type="text" value={formData.channel} onChange={(e) => setFormData({...formData, channel: e.target.value})} className="w-full p-2 border rounded" /></div>
            <div><label className="block text-sm font-semibold mb-1">Code</label><input disabled={isSaving} type="text" value={formData.code} onChange={(e) => setFormData({...formData, code: e.target.value})} className="w-full p-2 border rounded" /></div>
            <div><label className="block text-sm font-semibold mb-1">Name</label><input disabled={isSaving} type="text" value={formData.name} onChange={(e) => setFormData({...formData, name: e.target.value})} className="w-full p-2 border rounded" /></div>
            <div><label className="block text-sm font-semibold mb-1">Description</label><input disabled={isSaving} type="text" value={formData.description || ''} onChange={(e) => setFormData({...formData, description: e.target.value})} className="w-full p-2 border rounded" /></div>
            <div><label className="block text-sm font-semibold mb-1">Dept</label><input disabled={isSaving} type="text" value={formData.dept} onChange={(e) => setFormData({...formData, dept: e.target.value})} className="w-full p-2 border rounded" /></div>
            <div><label className="block text-sm font-semibold mb-1">Principal</label><input disabled={isSaving} type="text" value={formData.principal} onChange={(e) => setFormData({...formData, principal: e.target.value})} className="w-full p-2 border rounded" /></div>
          </div>
          <div className="flex gap-2 mt-6">
            <button onClick={handleSaveButton} disabled={isValidating || isSaving} className="flex-1 bg-blue-600 text-white py-2 rounded hover:bg-blue-700 disabled:opacity-70 disabled:cursor-not-allowed">
              {isValidating ? "Validating..." : isSaving ? "Saving..." : "Save"}
            </button>
            <button onClick={onClose} disabled={isValidating || isSaving} className="flex-1 bg-gray-300 text-gray-700 py-2 rounded hover:bg-gray-400 disabled:opacity-70 disabled:cursor-not-allowed">Cancel</button>
          </div>
        </div>
      </div>
    );
  };



  // NEW: Cost Comparison State
  const [costComparisonData, setCostComparisonData] = useState([]);
  const [isComparisonLoading, setIsComparisonLoading] = useState(false);
  const [activeCompFilterDropdown, setActiveCompFilterDropdown] = useState(null); // Tracks open dropdown
  const [comparisonStartDate, setComparisonStartDate] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;
  });
  const [comparisonEndDate, setComparisonEndDate] = useState(() => {
    const now = new Date();
    const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(lastDay.getDate()).padStart(2, '0')}`;
  });
  
  // Use arrays for multi-select Excel-style filtering
  const [comparisonFilters, setComparisonFilters] = useState({ 
    bu: [], branch: [], principal: [], brand: [], item_code: [], item_name: [] 
  });


  // Generate unique options for the Excel filters in Cost Comparison
  const compFilterOptions = useMemo(() => {
      const dateSet = new Set(), buSet = new Set(), branchSet = new Set();
      const princSet = new Set(), brandSet = new Set(), codeSet = new Set(), nameSet = new Set();
      
      costComparisonData.forEach(r => {
          if (r.date) dateSet.add(r.date);
          if (r.bu) buSet.add(r.bu);
          if (r.branch) branchSet.add(r.branch);
          if (r.principal) princSet.add(r.principal);
          if (r.brand) brandSet.add(r.brand);
          if (r.item_code) codeSet.add(r.item_code);
          if (r.item_name) nameSet.add(r.item_name);
      });
      
      return {
          date: Array.from(dateSet).sort(),
          bu: Array.from(buSet).sort(),
          branch: Array.from(branchSet).sort(),
          principal: Array.from(princSet).sort(),
          brand: Array.from(brandSet).sort(),
          item_code: Array.from(codeSet).sort(),
          item_name: Array.from(nameSet).sort()
      };
  }, [costComparisonData]);


  
  // Independent Deep Tree Table State
  const [principalAllocationData, setPrincipalAllocationData] = useState([]);
  const [isPrincipalAllocationLoading, setIsPrincipalAllocationLoading] = useState(false);
  const [expandedNodes, setExpandedNodes] = useState({});
  const [overviewStartDate, setOverviewStartDate] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;
  });
  const [overviewEndDate, setOverviewEndDate] = useState(() => {
    const now = new Date();
    const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(lastDay.getDate()).padStart(2, '0')}`;
  });

  // Dynamic Column Hierarchy State
  const DEFAULT_COLUMN_ORDER = ['bu', 'branch', 'principal', 'brand', 'item', 'date'];
  const [columnOrder, setColumnOrder] = useState(DEFAULT_COLUMN_ORDER);
  const [showColumnReorder, setShowColumnReorder] = useState(false);
  const [draggedCol, setDraggedCol] = useState(null);
  const [dragOverCol, setDragOverCol] = useState(null);

  // Deep Excel-like Filter State for Tree Table
  const [overviewFilters, setOverviewFilters] = useState({ bu: [], branch: [], principal: [], brand: [], item: [] });
  const [activeFilterDropdown, setActiveFilterDropdown] = useState(null);
  const [avgCostSortOrder, setAvgCostSortOrder] = useState(null); 

  // Flatten the nested API response into a list of leaf rows
  const flattenHierarchy = (data) => {
      const rows = [];
      (data || []).forEach(buData => {
          (buData.branches || []).forEach(bData => {
              (bData.principals || []).forEach(pData => {
                  (pData.brands || []).forEach(brData => {
                      (brData.items || []).forEach(iData => {
                          if ((iData.dates || []).length === 0) {
                              rows.push({ bu: buData.bu, branch: bData.branch, principal: pData.principal, brand: brData.brand, item: iData.item_name, date: null, total_cost: iData.total_cost || 0, total_ctns: iData.total_ctns || 0 });
                          } else {
                              (iData.dates || []).forEach(dData => {
                                  rows.push({ bu: buData.bu, branch: bData.branch, principal: pData.principal, brand: brData.brand, item: iData.item_name, date: dData.date, total_cost: dData.total_cost || 0, total_ctns: dData.total_ctns || 0 });
                              });
                          }
                      });
                  });
              });
          });
      });
      return rows;
  };

  // Build a dynamic nested tree from flat rows based on columnOrder
  const buildDynamicTree = (flatRows, order) => {
      const buildNode = (rows, levelIdx) => {
          if (levelIdx >= order.length) {
              const tc = rows.reduce((s, r) => s + (r.total_cost || 0), 0);
              const tn = rows.reduce((s, r) => s + (r.total_ctns || 0), 0);
              return { avg_cost: tn > 0 ? tc / tn : 0, total_cost: tc, total_ctns: tn, children: [] };
          }
          const colKey = order[levelIdx];
          const groups = {};
          rows.forEach(row => {
              const val = colKey === 'date' ? (row.date || '—') : (row[colKey] || '—');
              if (!groups[val]) groups[val] = [];
              groups[val].push(row);
          });
          const nodes = Object.entries(groups).map(([val, groupRows]) => {
              const child = buildNode(groupRows, levelIdx + 1);
              const tc = groupRows.reduce((s, r) => s + (r.total_cost || 0), 0);
              const tn = groupRows.reduce((s, r) => s + (r.total_ctns || 0), 0);
              const avg = tn > 0 ? tc / tn : 0;
              return { key: val, label: val, avg_cost: Math.round(avg * 100) / 100, total_cost: tc, total_ctns: tn, children: child.children, isLeaf: levelIdx === order.length - 1 };
          });
          nodes.sort((a, b) => String(a.label).localeCompare(String(b.label)));
          const tc2 = rows.reduce((s, r) => s + (r.total_cost || 0), 0);
          const tn2 = rows.reduce((s, r) => s + (r.total_ctns || 0), 0);
          return { avg_cost: tn2 > 0 ? tc2 / tn2 : 0, total_cost: tc2, total_ctns: tn2, children: nodes };
      };
      return buildNode(flatRows, 0).children;
  };

  const filterOptions = useMemo(() => {
      const buSet = new Set(), branchSet = new Set(), princSet = new Set(), brandSet = new Set(), itemSet = new Set();
      const flat = flattenHierarchy(principalAllocationData);
      flat.forEach(r => {
          buSet.add(r.bu); branchSet.add(r.branch); princSet.add(r.principal); brandSet.add(r.brand); itemSet.add(r.item);
      });
      return {
          bu: Array.from(buSet).sort(),
          branch: Array.from(branchSet).sort(),
          principal: Array.from(princSet).sort(),
          brand: Array.from(brandSet).sort(),
          item: Array.from(itemSet).sort()
      };
  }, [principalAllocationData]);

  const ExcelFilterDropdown = ({ columnKey, options, selectedOptions, onApply, onClose }) => {
      const [search, setSearch] = useState('');
      const [localSelection, setLocalSelection] = useState(
          selectedOptions.length > 0 ? selectedOptions : options
      );

      const filteredOptions = options.filter(o => String(o).toLowerCase().includes(search.toLowerCase()));
      const isAllSelected = localSelection.length === options.length;

      const handleToggleAll = () => {
          if (isAllSelected) setLocalSelection([]);
          else setLocalSelection([...options]);
      };

      const handleToggleOne = (val) => {
          if (localSelection.includes(val)) setLocalSelection(localSelection.filter(v => v !== val));
          else setLocalSelection([...localSelection, val]);
      };

      const handleApply = () => {
          if (localSelection.length === options.length) onApply(columnKey, []);
          else onApply(columnKey, localSelection);
          onClose();
      };

      const handleClear = () => {
          onApply(columnKey, []);
          onClose();
      };

      return (
          <div 
              className="absolute top-full left-0 mt-2 bg-white border border-gray-200 rounded-lg shadow-2xl z-50 w-64 p-3 text-gray-800 font-normal cursor-default"
              onClick={(e) => e.stopPropagation()}
          >
              <input
                  type="text"
                  placeholder="Search..."
                  className="w-full p-2 border rounded mb-3 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
                  value={search}
                  onChange={e => setSearch(e.target.value)}
              />
              <div className="max-h-48 overflow-y-auto mb-3 border rounded p-1">
                  <label className="flex items-center gap-2 p-1.5 hover:bg-gray-100 cursor-pointer text-sm font-semibold rounded transition">
                      <input type="checkbox" checked={isAllSelected} onChange={handleToggleAll} className="rounded text-blue-600 focus:ring-blue-500" />
                      (Select All)
                  </label>
                  {filteredOptions.map(opt => (
                      <label key={opt} className="flex items-center gap-2 p-1.5 hover:bg-gray-100 cursor-pointer text-sm rounded transition">
                          <input type="checkbox" checked={localSelection.includes(opt)} onChange={() => handleToggleOne(opt)} className="rounded text-blue-600 focus:ring-blue-500" />
                          <span className="truncate">{opt}</span>
                      </label>
                  ))}
                  {filteredOptions.length === 0 && <div className="p-3 text-gray-500 text-xs text-center italic">No matches</div>}
              </div>
              <div className="flex justify-between gap-2">
                  <button onClick={handleApply} className="bg-blue-600 text-white px-3 py-1.5 rounded text-sm hover:bg-blue-700 flex-1 font-semibold transition">Apply</button>
                  <button onClick={handleClear} className="bg-gray-100 border text-gray-700 px-3 py-1.5 rounded text-sm hover:bg-gray-200 flex-1 font-semibold transition">Clear Filter</button>
              </div>
          </div>
      );
  };

  const toggleNode = (nodeId) => {
    setExpandedNodes(prev => {
      const isExpanded = prev[nodeId];
      if (isExpanded) {
        const nextState = { ...prev };
        Object.keys(nextState).forEach(key => {
          if (key === nodeId || key.startsWith(nodeId + '::')) {
            nextState[key] = false;
          }
        });
        return nextState;
      } else {
        return { ...prev, [nodeId]: true };
      }
    });
  };

  // App State

  const [editedItems, setEditedItems] = useState({});
  
  const [docNums, setDocNums] = useState([]); 
  const [selectedDocNums, setSelectedDocNums] = useState([]);
  const [isDownloadingWaybill, setIsDownloadingWaybill] = useState(false);
  // Way Bill page keeps its own Doc Num selection, separate from the Calculator's.
  const [waybillDocNums, setWaybillDocNums] = useState([]);
  const [waybillBranch, setWaybillBranch] = useState('');
  const [waybillPreview, setWaybillPreview] = useState(null);
  const [waybillPreviewError, setWaybillPreviewError] = useState('');
  const [isLoadingWaybillPreview, setIsLoadingWaybillPreview] = useState(false);
  const [waybillSearchTerm, setWaybillSearchTerm] = useState('');
  const [showWaybillDropdown, setShowWaybillDropdown] = useState(false);
  const [docNumSearchTerm, setDocNumSearchTerm] = useState('');
  const [showDocNumDropdown, setShowDocNumDropdown] = useState(false);
  
  const [fromLocations, setFromLocations] = useState([]);
  const [toLocations, setToLocations] = useState([]);
  const [selectedFrom, setSelectedFrom] = useState('');
  const [selectedTo, setSelectedTo] = useState('');
  
  const [gates, setGates] = useState([]);
  const [selectedGate, setSelectedGate] = useState('');
  
  const [products, setProducts] = useState([]);
  const [totalWeight, setTotalWeight] = useState(0);
  const [calculationType, setCalculationType] = useState('');
  const [calculatedProducts, setCalculatedProducts] = useState([]);
  
  const [calculatedTotalCost, setCalculatedTotalCost] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [notification, setNotification] = useState(null);

  const [gateData, setGateData] = useState([]);
  const [selectedGateForPricing, setSelectedGateForPricing] = useState('');
  
  const [gateFilters, setGateFilters] = useState({ gate_name: '', from_loc: '', to_loc: '', destination: '', uom: '', unit: '', cost: '' });
  const [itemPricingData, setItemPricingData] = useState([]);
  const [itemFilters, setItemFilters] = useState({ bu: '', item_code: '', item_name: '', principal: '', brand: '', transportation_cost: '' });

  const [editingGate, setEditingGate] = useState(null);
  const [editingItem, setEditingItem] = useState(null);
  const [showAddGateModal, setShowAddGateModal] = useState(false);
  const [showAddItemModal, setShowAddItemModal] = useState(false);
  const [confirmDialog, setConfirmDialog] = useState(null);
  const [originalGateName, setOriginalGateName] = useState(null);
  const [originalItemCode, setOriginalItemCode] = useState(null);

  const [manualTotalCost, setManualTotalCost] = useState('');
  const [isManualTotalCostEnabled, setIsManualTotalCostEnabled] = useState(false);
  const [additionalCharges, setAdditionalCharges] = useState('');
  const [estimatedTotalCost, setEstimatedTotalCost] = useState(null);
  const [historicalGate, setHistoricalGate] = useState(null);

  // --- POSM Calculation state ---
  const [posmItems, setPosmItems] = useState([]); // {department, item_name, uom, quantity}
  const [posmTotalCost, setPosmTotalCost] = useState('');
  const [posmDraft, setPosmDraft] = useState({ department: '', item_name: '', uom: '', quantity: '' });
  const [calculatedPosmProducts, setCalculatedPosmProducts] = useState([]);

  const [historyData, setHistoryData] = useState([]);
  const [currentHistoryId, setCurrentHistoryId] = useState(null);
  const [historyFilters, setHistoryFilters] = useState({ id_status: '', date: '', route: '', doc_nums: '', total_cost: '', author: '' });
  
  const [rateCarts, setRateCarts] = useState([]);
  const [showRateCartModal, setShowRateCartModal] = useState(false);
  const [editingRateCart, setEditingRateCart] = useState(null);

  const [dailyReportDate, setDailyReportDate] = useState('');
  const [dailyReportStartDate, setDailyReportStartDate] = useState(''); 
  const [dailyReportEndDate, setDailyReportEndDate] = useState('');
  const [isDateRange, setIsDateRange] = useState(false);
  const [dailyReportData, setDailyReportData] = useState([]);
  const [dailyTownshipReportData, setDailyTownshipReportData] = useState([]);
  const [isDailyReportLoading, setIsDailyReportLoading] = useState(false);
  const activeDailyTab = currentPage === 'daily_report' && routeTab ? routeTab : 'item';
  const setActiveDailyTab = tabSetterFor('daily_report');
  const [showRecalcModal, setShowRecalcModal] = useState(false);
  
  const [dailyReportFilters, setDailyReportFilters] = useState({ 
    date_filter: '', bu: '', branch: '', item_code: '', item_name: '', principal: '', brand: '', driver_name: '',
    ctns: '', weight: '', volumetric_weight: '', driver_total_ctns: '', driver_total_weight: '', driver_total_volumetric_weight: '', override_ctns: '', rate_cart_cost: '', override_amount: '', cost_per_carton: '', allocated_cost: '', cost_per_kg: '', allocated_cost_weight: '', sales_amount: ''
  });
  
  const [townshipFilters, setTownshipFilters] = useState({ 
    date_filter: '', branch: '', driver_name: '', township: '', customer_code: '', contact_person: '', ctns: '', weight: '', volumetric_weight: '', driver_total_ctns: '', driver_total_weight: '', driver_total_volumetric_weight: '', override_ctns: '', rate_cart_cost: '', override_amount: '', total_drop_points: '', cost_per_drop_point: '', cost_per_carton: '', allocated_cost: '', cost_per_kg: '', allocated_cost_weight: '', sales_amount: ''
  });

  const [submittedAllocationData, setSubmittedAllocationData] = useState([]);
  const [isAllocationLoading, setIsAllocationLoading] = useState(false);
  const [allocationStartDate, setAllocationStartDate] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;
  });
  const [allocationEndDate, setAllocationEndDate] = useState(() => {
    const now = new Date();
    const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(lastDay.getDate()).padStart(2, '0')}`;
  });
  const [allocationFilters, setAllocationFilters] = useState({ 
    calc_id: '', date_filter: '', sin_no: '', gate_name: '', route: '', channel: '', bu: '', item_code: '', item_name: '', principal: '', brand: '', ctns: '', unit_cost: '', total_cost: '' 
  });

const [overrideDate, setOverrideDate] = useState('');
  const [overrideDriver, setOverrideDriver] = useState('');
  const [overrideAmount, setOverrideAmount] = useState('');
  const [overrideCtns, setOverrideCtns] = useState(''); // NEW
  const [overrideDriversList, setOverrideDriversList] = useState([]);
  const [overridesList, setOverridesList] = useState([]); // NEW: State for override list
  const [isSubmittingOverride, setIsSubmittingOverride] = useState(false);
  const [deletingOverrideId, setDeletingOverrideId] = useState(null);

  // Fetch drivers and existing overrides dynamically when a date is selected
  useEffect(() => {
      if (overrideDate) {
          authFetch(`${API_URL}/account/daily-override/drivers?target_date=${overrideDate}`)
              .then(res => res.json())
              .then(data => setOverrideDriversList(data.drivers || []))
              .catch(err => console.error(err));
              
          authFetch(`${API_URL}/account/daily-override/list?target_date=${overrideDate}`)
              .then(res => res.json())
              .then(data => setOverridesList(data || []))
              .catch(err => console.error(err));
      } else {
          setOverrideDriversList([]);
          setOverridesList([]);
      }
  }, [overrideDate, token]);

  const handleOverrideSubmit = async (e) => {
      e.preventDefault();
      if (!overrideDate || !overrideDriver || ((overrideAmount === '' || overrideAmount === null) && (overrideCtns === '' || overrideCtns === null))) return;

      // Prevent negative overrides from exceeding the original totals
      const driverData = dailyReportData.find(r => r.driver_name === overrideDriver) || dailyTownshipReportData.find(r => r.driver_name === overrideDriver);
      if (driverData) {
          const originalBranchCost = parseFloat(driverData.rate_cart_cost || 0);
          const originalDriverCtns = parseFloat(driverData.driver_total_ctns || 0);
          const inputOverrideAmount = overrideAmount !== '' && overrideAmount !== null ? parseFloat(overrideAmount) : 0;
          const inputOverrideCtns = overrideCtns !== '' && overrideCtns !== null ? parseFloat(overrideCtns) : 0;

          if (originalBranchCost + inputOverrideAmount < 0) {
              showNotification(`Negative Override Amount cannot exceed the Original Rate Cart Cost (${originalBranchCost}).`, 'error');
              return;
          }
          if (originalDriverCtns + inputOverrideCtns < 0) {
              showNotification(`Negative Override Ctns cannot exceed the Original Driver Total Ctns (${originalDriverCtns}).`, 'error');
              return;
          }
      }

      setIsSubmittingOverride(true);
      try {
          const res = await authFetch(`${API_URL}/account/daily-override`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                  target_date: overrideDate,
                  driver_name: overrideDriver,
                  override_amount: overrideAmount !== '' && overrideAmount !== null ? parseFloat(overrideAmount) : null,
                  override_ctns: overrideCtns !== '' && overrideCtns !== null ? parseFloat(overrideCtns) : null
              })
          });
          if (res.ok) {
              showNotification('Override saved and report recalculated', 'success');
              setOverrideAmount('');
              setOverrideCtns('');
              setOverrideDriver('');
              
              // Refresh override list
              const listRes = await authFetch(`${API_URL}/account/daily-override/list?target_date=${overrideDate}`);
              if (listRes.ok) setOverridesList(await listRes.json());

              // Immediately refresh data if we're looking at the same date
              if (dailyReportDate === overrideDate || isDateRange) {
                  fetchDailyReport(dailyReportDate, dailyReportStartDate, dailyReportEndDate, isDateRange);
              }
          } else {
              const err = await res.json();
              showNotification(getErrorMessage(err), 'error');
          }
      } catch (error) {
          showNotification(`Error: ${error.message}`, 'error');
      } finally {
          setIsSubmittingOverride(false);
      }
  };

  const handleEditOverride = (ov) => {
      setOverrideDriver(ov.driver_name);
      setOverrideAmount(ov.override_amount ?? '');
      setOverrideCtns(ov.override_ctns ?? '');
      // Auto scrolls up to form if far away
      window.scrollTo({ top: 0, behavior: 'smooth' }); 
  };

  const handleDeleteOverride = async (id, target_date) => {
      if (!window.confirm("Delete this override?")) return;
      
      setDeletingOverrideId(id); // Set the specific ID to loading state
      
      try {
          const res = await authFetch(`${API_URL}/account/daily-override/${id}?target_date=${target_date}`, {
              method: 'DELETE'
          });
          if (res.ok) {
              showNotification('Override deleted', 'success');
              
              // Refresh override list
              const listRes = await authFetch(`${API_URL}/account/daily-override/list?target_date=${target_date}`);
              if (listRes.ok) setOverridesList(await listRes.json());
              
              if (dailyReportDate === target_date || isDateRange) {
                  fetchDailyReport(dailyReportDate, dailyReportStartDate, dailyReportEndDate, isDateRange);
              }
          } else {
              const err = await res.json();
              showNotification(getErrorMessage(err), 'error');
          }
      } catch (error) {
          showNotification(`Error: ${error.message}`, 'error');
      } finally {
          setDeletingOverrideId(null); // Clear loading state when done
      }
  };

  const [usersList, setUsersList] = useState([]);
  const [showUserModal, setShowUserModal] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  // Add this new state line:
  const [userFilters, setUserFilters] = useState({ username: '', role: '' });

  const [rolesList, setRolesList] = useState([]);
  const [showRoleModal, setShowRoleModal] = useState(false);
  const [editingRole, setEditingRole] = useState(null);

  const [editingRef, setEditingRef] = useState({ type: null, id: null, originalValue: '', newValue: '' });

  const editReference = async (type, id, originalValue, newValue) => {
      const trimmedNewValue = newValue.trim();
      if(!trimmedNewValue || originalValue === trimmedNewValue) {
          setEditingRef({ type: null, id: null, originalValue: '', newValue: '' });
          return;
      }

      let isDuplicate = false;
      const lowerValue = trimmedNewValue.toLowerCase();
      if (type === 'locations') isDuplicate = refLocations.some(item => item.id !== id && item.name.toLowerCase() === lowerValue);
      else if (type === 'rate-cart-locations') isDuplicate = refRateCartLocations.some(item => item.id !== id && item.name.toLowerCase() === lowerValue);
      else if (type === 'waybill-branches') isDuplicate = refWaybillBranches.some(item => item.id !== id && item.name.toLowerCase() === lowerValue);
      else if (type === 'uoms') isDuplicate = refUOMs.some(item => item.id !== id && item.name.toLowerCase() === lowerValue);
      else if (type === 'channels') isDuplicate = refChannels.some(item => item.id !== id && item.name.toLowerCase() === lowerValue);
      else if (type === 'departments') isDuplicate = refDepartments.some(item => item.id !== id && item.name.toLowerCase() === lowerValue);

      if (isDuplicate) {
          showNotification(`${trimmedNewValue} already exists.`, 'error');
          return;
      }

      setIsSaving(true);
      try {
          const response = await authFetch(`${API_URL}/references/${type}`, {
              method: 'PUT', headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ id: id, new_name: trimmedNewValue })
          });
          if(response.ok) {
              showNotification('Updated successfully', 'success');
              setEditingRef({ type: null, id: null, originalValue: '', newValue: '' });
              loadReferenceData();
          } else { 
              const err = await response.json(); 
              showNotification(getErrorMessage(err), 'error'); 
          }
      } catch (error) { 
          showNotification(`Error: ${error.message}`, 'error'); 
      } finally { 
          setIsSaving(false); 
      }
  };

  const [editingMapRef, setEditingMapRef] = useState(null);

  const editLocationMapping = async (originalToLoc, newToLoc, newBranchCode) => {
      if (!newToLoc || !newBranchCode) {
          showNotification('Both fields are required', 'warning');
          return;
      }
      if (originalToLoc === newToLoc && editingMapRef.originalBranchCode === newBranchCode) {
          setEditingMapRef(null);
          return;
      }

      const isDuplicate = refLocationMappings.some(map => map.to_location !== originalToLoc && map.to_location.toLowerCase() === newToLoc.toLowerCase());
      if (isDuplicate) {
          showNotification(`Mapping for ${newToLoc} already exists.`, 'error');
          return;
      }

      setIsSaving(true);
      try {
          const response = await authFetch(`${API_URL}/references/location-mappings`, {
              method: 'PUT', headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ 
                  original_to_location: originalToLoc, 
                  new_to_location: newToLoc, 
                  new_branch_code: newBranchCode 
              })
          });
          if(response.ok) {
              showNotification('Mapping updated successfully', 'success');
              setEditingMapRef(null);
              loadReferenceData();
          } else { 
              const err = await response.json(); 
              showNotification(getErrorMessage(err), 'error'); 
          }
      } catch (error) { 
          showNotification(`Error: ${error.message}`, 'error'); 
      } finally { 
          setIsSaving(false); 
      }
  };
  const [refLocations, setRefLocations] = useState([]);
  const [refRateCartLocations, setRefRateCartLocations] = useState([]); 
  const [refWaybillBranches, setRefWaybillBranches] = useState([]);
  const [refUOMs, setRefUOMs] = useState([]);
  const [refChannels, setRefChannels] = useState([]); 
  const [selectedChannel, setSelectedChannel] = useState(''); 
  const [refDepartments, setRefDepartments] = useState([]);
  const [newRefValue, setNewRefValue] = useState('');
  const [refLocationMappings, setRefLocationMappings] = useState([]);
  const [newMapToLoc, setNewMapToLoc] = useState('');
  const [newMapBranch, setNewMapBranch] = useState('');

  const [refGeneralSettings, setRefGeneralSettings] = useState([]);
  const [newSettingKey, setNewSettingKey] = useState('');
  const [newSettingValue, setNewSettingValue] = useState('');

  const [showLogModal, setShowLogModal] = useState(false);
  const [logsData, setLogsData] = useState([]);
  const [currentLogGateName, setCurrentLogGateName] = useState('');

  const [showItemLogModal, setShowItemLogModal] = useState(false);
  const [itemLogsData, setItemLogsData] = useState([]);
  const [currentLogItemName, setCurrentLogItemName] = useState('');

  const [costReportData, setCostReportData] = useState({ gate_cost_changes: [], item_cost_changes: [] });
  const [isLoadingCostReport, setIsLoadingCostReport] = useState(false);
  const [costReportSubTab, setCostReportSubTab] = useState('gates');
  const [isExportingGateCostReport, setIsExportingGateCostReport] = useState(false);
  const [isExportingItemCostReport, setIsExportingItemCostReport] = useState(false);
  const [isDownloadingDailyReport, setIsDownloadingDailyReport] = useState(false);
  const [isDownloadingAllocation, setIsDownloadingAllocation] = useState(false);
  const [isDownloadingOverview, setIsDownloadingOverview] = useState(false);
  const [isDownloadingComparison, setIsDownloadingComparison] = useState(false);
  const [isDownloadingItemPricing, setIsDownloadingItemPricing] = useState(false);
  const [downloadingHistoryIds, setDownloadingHistoryIds] = useState([]);
  const [gateCostReportFilters, setGateCostReportFilters] = useState({ change_date: '', gate_name: '', from_loc: '', to_loc: '', changed_by: '', old_value: '', new_value: '' });
  const [itemCostReportFilters, setItemCostReportFilters] = useState({ change_date: '', item_code: '', item_name: '', principal: '', brand: '', gate_name: '', from_loc: '', to_loc: '', changed_by: '', old_value: '', new_value: '' });

  const [showRateCartLogModal, setShowRateCartLogModal] = useState(false);
  const [rateCartLogsData, setRateCartLogsData] = useState([]);
  const [currentLogRateCartLocation, setCurrentLogRateCartLocation] = useState('');
  const [showOverrideLogModal, setShowOverrideLogModal] = useState(false);
  const [overrideLogsData, setOverrideLogsData] = useState([]);
  const [currentLogOverrideName, setCurrentLogOverrideName] = useState('');

  const [showBranchCodeLogModal, setShowBranchCodeLogModal] = useState(false);
  const [branchCodeLogsData, setBranchCodeLogsData] = useState([]);
  const [currentLogBranchPric, setCurrentLogBranchPric] = useState('');

  const [showSDCodeLogModal, setShowSDCodeLogModal] = useState(false);
  const [sdCodeLogsData, setSDCodeLogsData] = useState([]);
  const [currentLogSDPric, setCurrentLogSDPric] = useState('');

  const fetchBranchCodeLogs = async (b) => {
      try {
          const response = await authFetch(`${API_URL}/account/branch-codes/${encodeURIComponent(b.log_pric)}/logs`);
          if(response.ok) { setBranchCodeLogsData(await response.json()); setCurrentLogBranchPric(b.log_pric); setShowBranchCodeLogModal(true); } 
          else showNotification('Failed to fetch logs', 'error');
      } catch (error) { showNotification(`Error: ${error.message}`, 'error'); }
  };

  const fetchSDCodeLogs = async (s) => {
      try {
          const response = await authFetch(`${API_URL}/account/sd-codes/${encodeURIComponent(s.log_pric)}/logs`);
          if(response.ok) { setSDCodeLogsData(await response.json()); setCurrentLogSDPric(s.log_pric); setShowSDCodeLogModal(true); } 
          else showNotification('Failed to fetch logs', 'error');
      } catch (error) { showNotification(`Error: ${error.message}`, 'error'); }
  };

  const [showChangePasswordModal, setShowChangePasswordModal] = useState(false);

  const [activityLogsData, setActivityLogsData] = useState([]);
  const [activityLogsTotal, setActivityLogsTotal] = useState(0);
  const [activityLogsPage, setActivityLogsPage] = useState(0);
  const [activityLogFilters, setActivityLogFilters] = useState({ timestamp: '', username: '', action: '', details: '' });
  const [isActivityLogsLoading, setIsActivityLogsLoading] = useState(false);
  const ACTIVITY_LOGS_LIMIT = 50;

  const INITIAL_LOAD_COUNT = 50;
  const [visibleCounts, setVisibleCounts] = useState({
    history: INITIAL_LOAD_COUNT,
    allocation: INITIAL_LOAD_COUNT,
    items: INITIAL_LOAD_COUNT,
    dailyItem: INITIAL_LOAD_COUNT,
    dailyTownship: INITIAL_LOAD_COUNT,
    comparison: INITIAL_LOAD_COUNT, // <-- Add this
    gateCostReport: INITIAL_LOAD_COUNT,
    itemCostReport: INITIAL_LOAD_COUNT
  });

  // Add the reset effect for the new filters
  useEffect(() => { setVisibleCounts(prev => ({ ...prev, comparison: INITIAL_LOAD_COUNT })); }, [comparisonFilters]);

  const loadMore = (key) => {
    setVisibleCounts(prev => ({ ...prev, [key]: prev[key] + INITIAL_LOAD_COUNT }));
  };

  useEffect(() => { setVisibleCounts(prev => ({ ...prev, history: INITIAL_LOAD_COUNT })); }, [historyFilters]);
  useEffect(() => { setVisibleCounts(prev => ({ ...prev, allocation: INITIAL_LOAD_COUNT })); }, [allocationFilters]);
  useEffect(() => { setVisibleCounts(prev => ({ ...prev, items: INITIAL_LOAD_COUNT })); }, [itemFilters]);
  useEffect(() => { setVisibleCounts(prev => ({ ...prev, dailyItem: INITIAL_LOAD_COUNT })); }, [dailyReportFilters]);
  useEffect(() => { setVisibleCounts(prev => ({ ...prev, gateCostReport: INITIAL_LOAD_COUNT, itemCostReport: INITIAL_LOAD_COUNT })); }, [costReportData]);
  useEffect(() => { setVisibleCounts(prev => ({ ...prev, gateCostReport: INITIAL_LOAD_COUNT })); }, [gateCostReportFilters]);
  useEffect(() => { setVisibleCounts(prev => ({ ...prev, itemCostReport: INITIAL_LOAD_COUNT })); }, [itemCostReportFilters]);
  useEffect(() => { setVisibleCounts(prev => ({ ...prev, dailyTownship: INITIAL_LOAD_COUNT })); }, [townshipFilters]);

  const formatNumber = (num) => {
    if (num === null || num === undefined || num === '') return '-';
    if (isNaN(num)) return num;
    return Number(num).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  };

  const getNotificationColor = (type) => {
    switch (type) {
      case 'success': return 'bg-green-500';
      case 'error': return 'bg-red-500';
      case 'info': return 'bg-blue-500';
      case 'warning': return 'bg-yellow-500';
      default: return 'bg-gray-800';
    }
  };

  const showNotification = (message, type = 'success') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 5000); 
  };

  const getErrorMessage = (error) => {
    if (!error?.detail) return 'An unknown error occurred';
    if (Array.isArray(error.detail)) return error.detail.map(e => `${e.loc ? e.loc.slice(-1) + ': ' : ''}${e.msg}`).join('\n');
    if (typeof error.detail === 'object') return JSON.stringify(error.detail);
    return String(error.detail);
  };

  const handleLogin = (data) => {
    setToken(data.access_token);
    setUserRole(data.role);
    setUsername(data.username);
    const perms = data.permissions || [];
    setPermissions(perms);
    localStorage.setItem('token', data.access_token);
    localStorage.setItem('userRole', data.role);
    localStorage.setItem('username', data.username);
    localStorage.setItem('permissions', JSON.stringify(perms));
    // No page choice here: the routing effect keeps the requested URL if it is
    // permitted, otherwise it replaces it with defaultPageFor(permissions).
  };

  // keepUrl: an expired/revoked session (401) keeps the URL so the user lands back
  // on it after signing in again; only the Logout button goes to /calculator.
  const handleLogout = ({ keepUrl = false } = {}) => {
    setToken(null);
    setUserRole(null);
    setUsername('');
    setPermissions([]);
    localStorage.removeItem('token');
    localStorage.removeItem('userRole');
    localStorage.removeItem('username');
    localStorage.removeItem('permissions');
    if (!keepUrl) navigate(pathFor('calculator'), { replace: true });
  };

  const authFetch = async (url, options = {}) => {
    const headers = options.headers || {};
    if (token) headers['Authorization'] = `Bearer ${token}`;
    const response = await fetch(url, { ...options, headers });
    if (response.status === 401) {
        handleLogout({ keepUrl: true });
        throw new Error("Session expired. Please login again.");
    }
    return response;
  };

  const loadDocNums = async () => {
    try {
      const response = await authFetch(`${API_URL}/doc-nums`);
      if (response.ok) { const data = await response.json(); setDocNums(data.doc_nums); }
    } catch (error) { showNotification(`Error loading Doc Nums: ${error.message}`, 'error'); }
  };

  const loadGates = async () => {
    try {
      const response = await authFetch(`${API_URL}/account/gates`);
      if (response.ok) { const data = await response.json(); setGates(data.gates); setGateData(data.gates); }
    } catch (error) { showNotification(`Error loading gates: ${error.message}`, 'error'); }
  };

  const loadFromLocations = async () => {
    try {
      const response = await authFetch(`${API_URL}/locations/from`);
      if (response.ok) { const data = await response.json(); setFromLocations(data.locations); }
    } catch (error) { showNotification(`Error loading locations: ${error.message}`, 'error'); }
  };

  const loadToLocations = async (fromLoc) => {
    try {
      let url = `${API_URL}/locations/to`;
      if (fromLoc) url += `?from_loc=${encodeURIComponent(fromLoc)}`;
      const response = await authFetch(url);
      if (response.ok) { const data = await response.json(); setToLocations(data.locations); }
    } catch (error) { showNotification(`Error loading destinations: ${error.message}`, 'error'); }
  };

  const loadItemPricing = async (gateId) => {
    if (!gateId) return;
    try {
      setItemFilters({ bu: '', item_code: '', item_name: '', principal: '', brand: '', transportation_cost: '' });
      const response = await authFetch(`${API_URL}/account/item-pricing/${gateId}`);
      if (response.ok) { const data = await response.json(); setItemPricingData(data.items); }
    } catch (error) { showNotification(`Error loading items: ${error.message}`, 'error'); }
  };

  const loadHistory = async () => {
    try {
      const response = await authFetch(`${API_URL}/history`);
      if (response.ok) { const data = await response.json(); setHistoryData(data.history); }
    } catch (error) { showNotification(`Error loading history: ${error.message}`, 'error'); }
  };


  // --- Branch Codes ---
  const loadBranchCodes = async () => {
      try {
          const response = await authFetch(`${API_URL}/account/branch-codes`);
          if (response.ok) setBranchCodes(await response.json());
      } catch (error) { showNotification(`Error loading branch codes: ${error.message}`, 'error'); }
  };

  const saveBranchCode = async (data) => {
      if (!data.log_pric) { showNotification('Log-Pric is required', 'error'); return; }
      setIsSaving(true);
      try {
          const payload = { ...data, original_log_pric: editingBranchCode ? editingBranchCode.log_pric : null };
          const response = await authFetch(`${API_URL}/account/branch-codes`, { 
              method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) 
          });
          if (response.ok) { showNotification('Branch code saved', 'success'); loadBranchCodes(); setShowBranchCodeModal(false); setEditingBranchCode(null); }
          else { const err = await response.json(); showNotification(getErrorMessage(err), 'error'); }
      } catch (error) { showNotification(`Error: ${error.message}`, 'error'); }
      finally { setIsSaving(false); }
  };

  const deleteBranchCode = async (log_pric) => {
      if (!window.confirm(`Delete Branch Code: ${log_pric}?`)) return;
      setIsDeleting(true);
      try {
          const response = await authFetch(`${API_URL}/account/branch-codes/${encodeURIComponent(log_pric)}`, { method: 'DELETE' });
          if (response.ok) { showNotification('Deleted successfully', 'success'); loadBranchCodes(); }
          else { const err = await response.json(); showNotification(getErrorMessage(err), 'error'); }
      } catch (error) { showNotification(`Error: ${error.message}`, 'error'); }
      finally { setIsDeleting(false); }
  };

  // --- SD Codes ---
  const loadSDCodes = async () => {
      try {
          const response = await authFetch(`${API_URL}/account/sd-codes`);
          if (response.ok) setSDCodes(await response.json());
      } catch (error) { showNotification(`Error loading SD codes: ${error.message}`, 'error'); }
  };

  const saveSDCode = async (data) => {
      if (!data.log_pric) { showNotification('Log-Pric is required', 'error'); return; }
      setIsSaving(true);
      try {
          const payload = { ...data, original_log_pric: editingSDCode ? editingSDCode.log_pric : null };
          const response = await authFetch(`${API_URL}/account/sd-codes`, { 
              method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) 
          });
          if (response.ok) { showNotification('SD code saved', 'success'); loadSDCodes(); setShowSDCodeModal(false); setEditingSDCode(null); }
          else { const err = await response.json(); showNotification(getErrorMessage(err), 'error'); }
      } catch (error) { showNotification(`Error: ${error.message}`, 'error'); }
      finally { setIsSaving(false); }
  };

  const deleteSDCode = async (log_pric) => {
      if (!window.confirm(`Delete SD Code: ${log_pric}?`)) return;
      setIsDeleting(true);
      try {
          const response = await authFetch(`${API_URL}/account/sd-codes/${encodeURIComponent(log_pric)}`, { method: 'DELETE' });
          if (response.ok) { showNotification('Deleted successfully', 'success'); loadSDCodes(); }
          else { const err = await response.json(); showNotification(getErrorMessage(err), 'error'); }
      } catch (error) { showNotification(`Error: ${error.message}`, 'error'); }
      finally { setIsDeleting(false); }
  };

  const fetchSubmittedAllocation = async (start = '', end = '') => {
    setIsAllocationLoading(true);
    try {
        let url = `${API_URL}/account/submitted-allocation-report`;
        const params = new URLSearchParams();
        if (start) params.append('start_date', start);
        if (end) params.append('end_date', end);
        
        const queryString = params.toString();
        if (queryString) url += `?${queryString}`;

        const response = await authFetch(url);
        if (response.ok) {
            const res = await response.json();
            setSubmittedAllocationData(res.data || []);
            showNotification('Allocation report loaded', 'success');
        } else {
            const err = await response.json();
            showNotification(getErrorMessage(err), 'error');
        }
    } catch (error) {
        showNotification(`Error fetching allocation report: ${error.message}`, 'error');
    } finally {
        setIsAllocationLoading(false);
    }
  };

  const handleDownloadDailyReportExcel = async (reportType) => {
    if (isDownloadingDailyReport) return;
    setIsDownloadingDailyReport(true);
    try {
        showNotification('Generating Excel file...', 'info');
        
        let url = `${API_URL}/account/daily-rate-cut-report/export?report_type=${reportType}`;
        const params = new URLSearchParams();
        
        if (isDateRange) {
            if (dailyReportStartDate) params.append('start_date', dailyReportStartDate);
            if (dailyReportEndDate) params.append('end_date', dailyReportEndDate);
        } else {
            if (dailyReportDate) params.append('target_date', dailyReportDate);
        }

        const activeFilters = reportType === 'item' ? dailyReportFilters : townshipFilters;
        Object.entries(activeFilters).forEach(([key, value]) => {
            if (value && String(value).trim() !== '') {
                params.append(key, String(value).trim());
            }
        });

        const queryString = params.toString();
        if (queryString) url += `&${queryString}`;

        const response = await authFetch(url);
        if (response.ok) {
            const blob = await response.blob();
            const downloadUrl = window.URL.createObjectURL(blob);
            const a = document.createElement('a'); 
            a.href = downloadUrl; 
            a.download = `${reportType}_allocation_report.xlsx`;
            document.body.appendChild(a); 
            a.click(); 
            window.URL.revokeObjectURL(downloadUrl); 
            document.body.removeChild(a);
            showNotification('Excel file downloaded successfully', 'success');
        } else {
            const error = await response.json(); 
            showNotification(getErrorMessage(error), 'error');
        }
    } catch (error) {
        showNotification(`Error downloading file: ${error.message}`, 'error');
    } finally { setIsDownloadingDailyReport(false); }
  };

  const handleDownloadSubmittedAllocationExcel = async () => {
    if (isDownloadingAllocation) return;
    setIsDownloadingAllocation(true);
    try {
        showNotification('Generating Excel file...', 'info');
        
        let url = `${API_URL}/account/submitted-allocation-report/export`;
        const params = new URLSearchParams();
        
        if (allocationStartDate) params.append('start_date', allocationStartDate);
        if (allocationEndDate) params.append('end_date', allocationEndDate);
        
        Object.entries(allocationFilters).forEach(([key, value]) => {
            if (value && String(value).trim() !== '') {
                params.append(key, String(value).trim());
            }
        });

        const queryString = params.toString();
        if (queryString) url += `?${queryString}`;

        const response = await authFetch(url);
        if (response.ok) {
            const blob = await response.blob();
            const downloadUrl = window.URL.createObjectURL(blob);
            const a = document.createElement('a'); 
            a.href = downloadUrl; 
            a.download = `submitted_allocation_report.xlsx`;
            document.body.appendChild(a); 
            a.click(); 
            window.URL.revokeObjectURL(downloadUrl); 
            document.body.removeChild(a);
            showNotification('Excel file downloaded successfully', 'success');
        } else {
            const error = await response.json(); 
            showNotification(getErrorMessage(error), 'error');
        }
    } catch (error) {
        showNotification(`Error downloading file: ${error.message}`, 'error');
    } finally { setIsDownloadingAllocation(false); }
  };

  // Downloads the "Allocation Overview" tree table — works for both
  // Rate Cart (Branch Allocation) and Third Party (Calculated Cost) tabs
  const handleDownloadAllocationOverviewExcel = async () => {
    if (isDownloadingOverview) return;
    setIsDownloadingOverview(true);
    try {
        showNotification('Generating Excel file...', 'info');

        const endpoint = activeDashboardTab === 'third_party' ? 'third-party-allocation' : 'principal-brand-allocation';
        let url = `${API_URL}/dashboard/${endpoint}/export`;
        const params = new URLSearchParams();

        if (overviewStartDate) params.append('start_date', overviewStartDate);
        if (overviewEndDate) params.append('end_date', overviewEndDate);
        // Send only the currently open columns, in the exact order shown on screen
        params.append('columns', columnOrder.join(','));

        const queryString = params.toString();
        if (queryString) url += `?${queryString}`;

        const response = await authFetch(url);
        if (response.ok) {
            const blob = await response.blob();
            const downloadUrl = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = downloadUrl;
            a.download = activeDashboardTab === 'third_party'
                ? 'third_party_calculated_cost.xlsx'
                : 'rate_cart_branch_allocation.xlsx';
            document.body.appendChild(a);
            a.click();
            window.URL.revokeObjectURL(downloadUrl);
            document.body.removeChild(a);
            showNotification('Excel file downloaded successfully', 'success');
        } else {
            const error = await response.json();
            showNotification(getErrorMessage(error), 'error');
        }
    } catch (error) {
        showNotification(`Error downloading file: ${error.message}`, 'error');
    } finally { setIsDownloadingOverview(false); }
  };

  // Downloads the Cost Comparison table
  const handleDownloadCostComparisonExcel = async () => {
    if (isDownloadingComparison) return;
    setIsDownloadingComparison(true);
    try {
        showNotification('Generating Excel file...', 'info');

        let url = `${API_URL}/dashboard/cost-comparison/export`;
        const params = new URLSearchParams();

        if (comparisonStartDate) params.append('start_date', comparisonStartDate);
        if (comparisonEndDate) params.append('end_date', comparisonEndDate);

        const queryString = params.toString();
        if (queryString) url += `?${queryString}`;

        const response = await authFetch(url);
        if (response.ok) {
            const blob = await response.blob();
            const downloadUrl = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = downloadUrl;
            a.download = 'cost_comparison.xlsx';
            document.body.appendChild(a);
            a.click();
            window.URL.revokeObjectURL(downloadUrl);
            document.body.removeChild(a);
            showNotification('Excel file downloaded successfully', 'success');
        } else {
            const error = await response.json();
            showNotification(getErrorMessage(error), 'error');
        }
    } catch (error) {
        showNotification(`Error downloading file: ${error.message}`, 'error');
    } finally { setIsDownloadingComparison(false); }
  };

  const loadUsers = async () => {
    try {
        const response = await authFetch(`${API_URL}/users`);
        if (response.ok) { const data = await response.json(); setUsersList(data); }
    } catch (error) { showNotification(`Error loading users: ${error.message}`, 'error'); }
  };

  const loadRoles = async () => {
    try {
        const response = await authFetch(`${API_URL}/roles`);
        if (response.ok) { const data = await response.json(); setRolesList(data); }
    } catch (error) { showNotification(`Error loading roles: ${error.message}`, 'error'); }
  };

  const loadReferenceData = async () => {
      try {
          const locResp = await authFetch(`${API_URL}/references/locations`);
          if (locResp.ok) setRefLocations(await locResp.json());
          
          const rcLocResp = await authFetch(`${API_URL}/references/rate-cart-locations`);
          if (rcLocResp.ok) setRefRateCartLocations(await rcLocResp.json()); 

          const wbBranchResp = await authFetch(`${API_URL}/references/waybill-branches`);
          if (wbBranchResp.ok) setRefWaybillBranches(await wbBranchResp.json());

          const uomResp = await authFetch(`${API_URL}/references/uoms`);
          if (uomResp.ok) setRefUOMs(await uomResp.json());

          const chanResp = await authFetch(`${API_URL}/references/channels`);
          if (chanResp.ok) setRefChannels(await chanResp.json());

          const deptResp = await authFetch(`${API_URL}/references/departments`);
          if (deptResp.ok) setRefDepartments(await deptResp.json());

          // NEW API CALL
          const mapResp = await authFetch(`${API_URL}/references/location-mappings`);
          if (mapResp.ok) setRefLocationMappings(await mapResp.json());

          const gsResp = await authFetch(`${API_URL}/references/general-settings`);
          if (gsResp.ok) setRefGeneralSettings(await gsResp.json());

      } catch (error) { showNotification('Error loading reference data', 'error'); }
  }

  // Add these two functions right below addReference and deleteReference
  const saveLocationMapping = async () => {
      if (!newMapToLoc || !newMapBranch) { showNotification('Both fields required', 'warning'); return; }
      
      const isDuplicate = refLocationMappings.some(map => map.to_location.toLowerCase() === newMapToLoc.toLowerCase());
      if (isDuplicate) {
          showNotification(`Mapping for ${newMapToLoc} already exists.`, 'error');
          return;
      }

      setIsSaving(true);
      try {
          const response = await authFetch(`${API_URL}/references/location-mappings`, {
              method: 'POST', headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ to_location: newMapToLoc, branch_code: newMapBranch })
          });
          if(response.ok) { 
              showNotification('Mapping saved successfully', 'success'); 
              setNewMapToLoc(''); setNewMapBranch(''); 
              loadReferenceData(); 
          } else { const err = await response.json(); showNotification(getErrorMessage(err), 'error'); }
      } catch (error) { showNotification(`Error: ${error.message}`, 'error'); }
      finally { setIsSaving(false); }
  }

  const deleteLocationMapping = async (toLoc) => {
      if(!window.confirm(`Delete mapping for ${toLoc}?`)) return;
      setIsDeleting(true);
      try {
          const response = await authFetch(`${API_URL}/references/location-mappings/${encodeURIComponent(toLoc)}`, { method: 'DELETE' });
          if(response.ok) { showNotification('Deleted successfully', 'success'); loadReferenceData(); }
      } catch (error) { showNotification(`Error: ${error.message}`, 'error'); }
      finally { setIsDeleting(false); }
  }

  const addGeneralSetting = async () => {
      const key = newSettingKey.trim();
      const val = newSettingValue.trim();
      if(!key || !val) return;
      setIsSaving(true);
      try {
          const response = await authFetch(`${API_URL}/references/general-settings`, {
              method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ setting_key: key, setting_value: val })
          });
          if(response.ok) { showNotification('Added successfully', 'success'); setNewSettingKey(''); setNewSettingValue(''); loadReferenceData(); } 
          else { const err = await response.json(); showNotification(getErrorMessage(err), 'error'); }
      } catch (error) { showNotification(`Error: ${error.message}`, 'error'); }
      finally { setIsSaving(false); }
  };

  const editGeneralSetting = async (key, newValue) => {
      const trimmedNewValue = newValue.trim();
      if(!trimmedNewValue) { setEditingRef({ type: null, id: null, originalValue: '', newValue: '' }); return; }
      setIsSaving(true);
      try {
          const response = await authFetch(`${API_URL}/references/general-settings/${encodeURIComponent(key)}`, {
              method: 'PUT', headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ new_value: trimmedNewValue })
          });
          if(response.ok) {
              showNotification('Updated successfully', 'success');
              setEditingRef({ type: null, id: null, originalValue: '', newValue: '' });
              loadReferenceData();
          } else { const err = await response.json(); showNotification(getErrorMessage(err), 'error'); }
      } catch (error) { showNotification(`Error: ${error.message}`, 'error'); } 
      finally { setIsSaving(false); }
  };

  const deleteGeneralSetting = async (key) => {
      if(!window.confirm(`Delete setting ${key}?`)) return;
      setIsDeleting(true);
      try {
          const response = await authFetch(`${API_URL}/references/general-settings/${encodeURIComponent(key)}`, { method: 'DELETE' });
          if(response.ok) { showNotification('Deleted successfully', 'success'); loadReferenceData(); }
          else { const err = await response.json(); showNotification(getErrorMessage(err), 'error'); }
      } catch (error) { showNotification(`Error: ${error.message}`, 'error'); }
      finally { setIsDeleting(false); }
  };

  const loadRateCarts = async () => {
      try {
          const response = await authFetch(`${API_URL}/account/rate-cuts`);
          if (response.ok) { const data = await response.json(); setRateCarts(data); }
      } catch (error) { showNotification(`Error loading rate carts: ${error.message}`, 'error'); }
  };

  const fetchPrincipalAllocation = async (start = overviewStartDate, end = overviewEndDate, tab = activeDashboardTab) => {
    setIsPrincipalAllocationLoading(true);
    try {
        const endpoint = tab === 'rate_cart' 
            ? '/dashboard/principal-brand-allocation' 
            : '/dashboard/third-party-allocation';
            
        let url = `${API_URL}${endpoint}?`;
        if (start) url += `&start_date=${start}`;
        if (end) url += `&end_date=${end}`;
        
        const response = await authFetch(url);
        const result = await response.json();
        if (result.status === 'success') {
            setPrincipalAllocationData(result.data);
            
            const defaultExpanded = {};
            result.data.forEach(buData => {
                const buId = buData.bu;
                defaultExpanded[buId] = true; 
            });
            
            setExpandedNodes(defaultExpanded); 
        }
    } catch (error) {
        console.error("Error fetching allocation data:", error);
    } finally {
        setIsPrincipalAllocationLoading(false);
    }
  };

// Fetches data for Rate Cart and Third Party tabs
  useEffect(() => {
    if (currentPage === 'dashboard' && activeDashboardTab !== 'cost_comparison') {
        fetchPrincipalAllocation(overviewStartDate, overviewEndDate, activeDashboardTab);
        setOverviewFilters({ bu: [], branch: [], principal: [], brand: [], item: [] }); 
    }
  }, [overviewStartDate, overviewEndDate, activeDashboardTab, currentPage]);

  const fetchCombinedDashboard = async (monthToFetch, branchToFetch = '', toLocToFetch = '') => {
    setIsDashboardLoading(true);
    try {
      let url = `${API_URL}/dashboard/combined?target_month=${encodeURIComponent(monthToFetch)}`;
      if (branchToFetch) url += `&branch=${encodeURIComponent(branchToFetch)}`;
      if (toLocToFetch) url += `&to_loc=${encodeURIComponent(toLocToFetch)}`;
      
      const response = await authFetch(url);
      if (response.ok) {
        const result = await response.json();
        
        setAllocationData(result.allocation_data || []);
        setCalculatedData(result.calculated_data || []);
        setDashboardBranches(result.available_branches || []);
        setDashboardToLocs(result.available_to_locs || []); 
        
        setSelectedAllocBrand(currentBrand => {
            if (result.allocation_data && result.allocation_data.length > 0) {
                const brandExists = result.allocation_data.some(d => d.brand === currentBrand);
                return brandExists ? currentBrand : result.allocation_data[0].brand;
            }
            return '';
        });
        
        setSelectedCalcBrand(currentBrand => {
            if (result.calculated_data && result.calculated_data.length > 0) {
                const brandExists = result.calculated_data.some(d => d.brand === currentBrand);
                return brandExists ? currentBrand : result.calculated_data[0].brand;
            }
            return '';
        });

      } else {
        const error = await response.json();
        showNotification(getErrorMessage(error), 'error');
      }
    } catch (error) {
      showNotification(`Error fetching dashboard: ${error.message}`, 'error');
    } finally {
      setIsDashboardLoading(false);
    }
  };


  const fetchCostComparison = async (start = comparisonStartDate, end = comparisonEndDate) => {
    setIsComparisonLoading(true);
    try {
        let url = `${API_URL}/dashboard/cost-comparison?`;
        if (start) url += `&start_date=${start}`;
        if (end) url += `&end_date=${end}`;
        
        const response = await authFetch(url);
        if (response.ok) {
            const result = await response.json();
            setCostComparisonData(result.data || []);
        } else {
            const error = await response.json();
            showNotification(getErrorMessage(error), 'error');
        }
    } catch (error) {
        showNotification(`Error fetching comparison data: ${error.message}`, 'error');
    } finally {
        setIsComparisonLoading(false);
    }
  };


// Auto-fetches Cost Comparison data when dates change
  useEffect(() => {
      if (currentPage === 'dashboard' && activeDashboardTab === 'cost_comparison') {
          fetchCostComparison(comparisonStartDate, comparisonEndDate);
      }
  }, [comparisonStartDate, comparisonEndDate, activeDashboardTab, currentPage]);
  

  const fetchDailyReport = async (targetDateVal, startDateVal = '', endDateVal = '', useRange = false) => {
      setIsDailyReportLoading(true);
      try {
          let url = `${API_URL}/account/daily-rate-cut-report`;
          const params = new URLSearchParams();
          
          if (useRange) {
              if (startDateVal) params.append('start_date', startDateVal);
              if (endDateVal) params.append('end_date', endDateVal);
          } else {
              if (targetDateVal) params.append('target_date', targetDateVal);
          }
          
          const queryString = params.toString();
          if (queryString) url += `?${queryString}`;
          
          const response = await authFetch(url);
          if (response.ok) {
              const data = await response.json();
              setDailyReportData(data.report || []);
              setDailyTownshipReportData(data.township_report || []);
              showNotification(`Report loaded for ${data.target_date}`, 'success');

              if (!useRange && !targetDateVal && data.target_date) {
                  setDailyReportDate(data.target_date);
              }
          } else {
              const error = await response.json();
              showNotification(getErrorMessage(error), 'error');
          }
      } catch (error) { showNotification(`Error fetching report: ${error.message}`, 'error'); } 
      finally { setIsDailyReportLoading(false); }
  };

  const fetchActivityLogs = async (page = 0) => {
    setIsActivityLogsLoading(true);
    try {
        const offset = page * ACTIVITY_LOGS_LIMIT;
        let url = `${API_URL}/admin/activity-logs?limit=${ACTIVITY_LOGS_LIMIT}&offset=${offset}`;
        
        if (activityLogFilters.timestamp) url += `&timestamp=${encodeURIComponent(activityLogFilters.timestamp)}`;
        if (activityLogFilters.username) url += `&username=${encodeURIComponent(activityLogFilters.username)}`;
        if (activityLogFilters.action) url += `&action=${encodeURIComponent(activityLogFilters.action)}`;
        if (activityLogFilters.details) url += `&details=${encodeURIComponent(activityLogFilters.details)}`;

        const response = await authFetch(url);
        if (response.ok) {
            const data = await response.json();
            setActivityLogsData(data.logs);
            setActivityLogsTotal(data.total);
            setActivityLogsPage(page);
        } else {
            const error = await response.json();
            showNotification(getErrorMessage(error), 'error');
        }
    } catch (error) {
        showNotification(`Error: ${error.message}`, 'error');
    } finally {
        setIsActivityLogsLoading(false);
    }
  };

  const addReference = async (type, value) => {
      const trimmedValue = value.trim();
      if(!trimmedValue) return;

      let isDuplicate = false;
      const lowerValue = trimmedValue.toLowerCase();
      if (type === 'locations') isDuplicate = refLocations.some(item => item.name.toLowerCase() === lowerValue);
      else if (type === 'rate-cart-locations') isDuplicate = refRateCartLocations.some(item => item.name.toLowerCase() === lowerValue);
      else if (type === 'waybill-branches') isDuplicate = refWaybillBranches.some(item => item.name.toLowerCase() === lowerValue);
      else if (type === 'uoms') isDuplicate = refUOMs.some(item => item.name.toLowerCase() === lowerValue);
      else if (type === 'channels') isDuplicate = refChannels.some(item => item.name.toLowerCase() === lowerValue);
      else if (type === 'departments') isDuplicate = refDepartments.some(item => item.name.toLowerCase() === lowerValue);

      if (isDuplicate) {
          showNotification(`${trimmedValue} already exists.`, 'error');
          return;
      }

      setIsSaving(true);
      try {
          const response = await authFetch(`${API_URL}/references/${type}`, {
              method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: trimmedValue })
          });
          if(response.ok) { showNotification('Added successfully', 'success'); setNewRefValue(''); loadReferenceData(); } 
          else { const err = await response.json(); showNotification(getErrorMessage(err), 'error'); }
      } catch (error) { showNotification(`Error: ${error.message}`, 'error'); }
      finally { setIsSaving(false); }
  }

  const deleteReference = async (type, id, displayName) => {
      if(!window.confirm(`Delete ${displayName}?`)) return;
      setIsDeleting(true);
      try {
          const response = await authFetch(`${API_URL}/references/${type}/${id}`, { method: 'DELETE' });
          if(response.ok) loadReferenceData();
          else { const err = await response.json(); showNotification(getErrorMessage(err), 'error'); }
      } catch (error) { showNotification(`Error: ${error.message}`, 'error'); }
      finally { setIsDeleting(false); }
  }

  const handleSaveCalculation = async (isUpdate = false) => {
    if (!selectedChannel) { showNotification('Channel is required to save.', 'error'); return; }
    setIsSaving(true);
      // Find the currently active gate details before saving
      const currentGate = gates.find(g => g.gate_name === selectedGate && g.from_loc === selectedFrom && g.to_loc === selectedTo);

      try {
      const payload = {
        id: isUpdate ? currentHistoryId : null, 
        gate_name: selectedGate, from_loc: selectedFrom, to_loc: selectedTo,
        doc_nums: selectedDocNums.map(String), 
        total_weight: calculatedProducts.reduce((sum, item) => sum + (item.weight || 0), 0),
        manual_total_cost: (manualTotalCost && isManualTotalCostEnabled) ? parseFloat(manualTotalCost) : null,
        additional_charges: additionalCharges ? parseFloat(additionalCharges) : 0, 
        final_total_cost: calculatedTotalCost, channel: selectedChannel, status: "saved",
        calculated_products: calculatedProducts,
        gate_cost: currentGate ? currentGate.cost : null,
        gate_uom: currentGate ? currentGate.uom : null,
        gate_unit: currentGate ? currentGate.unit : null,
        posm_total_cost: posmItems.length > 0 ? parseFloat(posmTotalCost || 0) : null,
        posm_products: calculatedPosmProducts,
      };
      const response = await authFetch(`${API_URL}/history/save`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      if (response.ok) { showNotification('Calculation saved successfully', 'success'); loadHistory(); } 
      else { const error = await response.json(); showNotification(getErrorMessage(error), 'error'); }
    } catch (error) { showNotification(`Error: ${error.message}`, 'error'); }
    finally { setIsSaving(false); }
  };

  const handleSubmitHistory = async (id) => {
    if(!window.confirm("Submit calculation? Account users will review it.")) return;
    setIsSaving(true);
    try {
      const response = await authFetch(`${API_URL}/history/${id}/submit`, { method: 'PUT' });
      if (response.ok) { showNotification('Calculation submitted', 'success'); loadHistory(); } 
      else { const err = await response.json(); showNotification(getErrorMessage(err), 'error'); }
    } catch (error) { showNotification(`Error: ${error.message}`, 'error'); }
    finally { setIsSaving(false); }
  };

  const handleClaimHistory = async (id) => {
    if(!window.confirm("Claim this calculation?")) return;
    setIsSaving(true);
    try {
      const response = await authFetch(`${API_URL}/history/${id}/claim`, { method: 'PUT' });
      if (response.ok) { showNotification('Calculation claimed', 'success'); loadHistory(); } 
      else { const err = await response.json(); showNotification(getErrorMessage(err), 'error'); }
    } catch (error) { showNotification(`Error: ${error.message}`, 'error'); }
    finally { setIsSaving(false); }
  };

  const deleteHistory = async (id) => {
    if(!window.confirm("Delete this saved calculation?")) return;
    setIsDeleting(true);
    try {
      const response = await authFetch(`${API_URL}/history/${id}`, { method: 'DELETE' });
      if (response.ok) { showNotification('Record deleted', 'success'); loadHistory(); } 
      else { showNotification('Error deleting record', 'error'); }
    } catch (error) { showNotification(`Error: ${error.message}`, 'error'); }
    finally { setIsDeleting(false); }
  };

  const saveGate = async (gateData) => {
    if (!gateData.gate_name?.trim() || !gateData.from_loc || !gateData.to_loc) { showNotification('Required fields missing.', 'error'); return; }
    
    const hasUom = Boolean(gateData.uom);
    const hasUnit = gateData.unit !== '' && gateData.unit !== null && gateData.unit !== undefined;
    
    if (hasUom && !hasUnit) { showNotification('Unit is required if UOM is selected.', 'error'); return; }
    if (!hasUom && hasUnit) { showNotification('UOM is required if Unit is provided.', 'error'); return; }

    setIsSaving(true);
    try {
      const payload = { 
        ...gateData, 
        gate_id: editingGate ? editingGate.gate_id : null,
        unit: gateData.unit === '' ? null : parseInt(gateData.unit), 
        cost: gateData.cost === '' ? null : parseFloat(gateData.cost)
      };
      
      const response = await authFetch(`${API_URL}/account/gates`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      if (response.ok) { showNotification('Gate saved', 'success'); loadGates(); loadFromLocations(); setShowAddGateModal(false); setEditingGate(null); } 
      else { const error = await response.json(); showNotification(getErrorMessage(error), 'error'); }
    } catch (error) { showNotification(`Error: ${error.message}`, 'error'); }
    finally { setIsSaving(false); }
  };

  const deleteGate = async (gateId) => {
    setConfirmDialog({
      message: `Delete this gate and all associated item pricing?`,
      onConfirm: async () => {
        setIsDeleting(true);
        try {
          const response = await authFetch(`${API_URL}/account/gates/${gateId}`, { method: 'DELETE' });
          if (response.ok) { showNotification('Gate deleted', 'success'); loadGates(); loadFromLocations(); } 
          else { const error = await response.json(); showNotification(getErrorMessage(error), 'error'); }
        } catch (error) { showNotification(`Error: ${error.message}`, 'error'); }
        finally { setIsDeleting(false); setConfirmDialog(null); }
      },
      onCancel: () => setConfirmDialog(null)
    });
  };

  const saveItem = async (itemData) => {
    setIsSaving(true);
    try {
      const payload = { ...itemData, gate_id: selectedGateForPricing, original_item_code: originalItemCode || itemData.item_code };
      const response = await authFetch(`${API_URL}/account/item-pricing`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      if (response.ok) { showNotification('Item saved', 'success'); loadItemPricing(selectedGateForPricing); setShowAddItemModal(false); setEditingItem(null); setOriginalItemCode(null); } 
      else { const error = await response.json(); showNotification(getErrorMessage(error), 'error'); }
    } catch (error) { showNotification(`Error: ${error.message}`, 'error'); }
    finally { setIsSaving(false); }
  };

  const deleteItem = async (itemCode) => {
    setConfirmDialog({
      message: `Delete item "${itemCode}"?`,
      onConfirm: async () => {
        setIsDeleting(true);
        try {
          const response = await authFetch(`${API_URL}/account/item-pricing/${selectedGateForPricing}/${encodeURIComponent(itemCode)}`, { method: 'DELETE' });
          if (response.ok) { showNotification('Item deleted', 'success'); loadItemPricing(selectedGateForPricing); } 
          else { const error = await response.json(); showNotification(getErrorMessage(error), 'error'); }
        } catch (error) { showNotification(`Error: ${error.message}`, 'error'); }
        finally { setIsDeleting(false); setConfirmDialog(null); }
      },
      onCancel: () => setConfirmDialog(null)
    });
  };

  const saveUser = async (userData) => {
    setIsSaving(true);
    try {
        let url = `${API_URL}/users`;
        let method = 'POST';
        if (editingUser) { url += `/${editingUser.id}`; method = 'PUT'; }
        const response = await authFetch(url, { method: method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(userData) });
        if (response.ok) { showNotification(editingUser ? 'User updated' : 'User created', 'success'); loadUsers(); setShowUserModal(false); setEditingUser(null); } 
        else { const error = await response.json(); showNotification(getErrorMessage(error), 'error'); }
    } catch (error) { showNotification(`Error: ${error.message}`, 'error'); }
    finally { setIsSaving(false); }
  };

  const deleteUser = async (userObj) => {
    if (userObj.username === username) return; 
    setConfirmDialog({
        message: `Delete user "${userObj.username}"?`,
        onConfirm: async () => {
            setIsDeleting(true);
            try {
                const response = await authFetch(`${API_URL}/users/${userObj.id}`, { method: 'DELETE' });
                if (response.ok) { showNotification('User deleted', 'success'); loadUsers(); } 
                else { const error = await response.json(); showNotification(getErrorMessage(error), 'error'); }
            } catch (error) { showNotification(`Error: ${error.message}`, 'error'); }
            finally { setIsDeleting(false); setConfirmDialog(null); }
        },
        onCancel: () => setConfirmDialog(null)
    });
  };

  const saveRole = async (roleData) => {
    setIsSaving(true);
    try {
      const isNew = !rolesList.find(r => r.name === roleData.name);
      const response = await authFetch(`${API_URL}/roles${isNew ? '' : `/${roleData.name}`}`, {
        method: isNew ? 'POST' : 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(roleData)
      });
      if (response.ok) { showNotification(isNew ? 'Role created' : 'Role updated', 'success'); loadRoles(); setShowRoleModal(false); } 
      else { const err = await response.json(); showNotification(getErrorMessage(err), 'error'); }
    } catch (error) { showNotification(`Error: ${error.message}`, 'error'); }
    finally { setIsSaving(false); }
  };

  const deleteRole = async (roleName) => {
    if(!window.confirm(`Delete role ${roleName}?`)) return;
    setIsDeleting(true);
    try {
      const response = await authFetch(`${API_URL}/roles/${roleName}`, { method: 'DELETE' });
      if (response.ok) { showNotification('Role deleted', 'success'); loadRoles(); } 
      else { const err = await response.json(); showNotification(getErrorMessage(err), 'error'); }
    } catch (error) { showNotification(`Error: ${error.message}`, 'error'); }
    finally { setIsDeleting(false); }
  };

  const saveRateCart = async (data) => {
    if (!data.location || data.cost === '') { showNotification('Both fields are required', 'error'); return; }
    setIsSaving(true);
    try {
        const response = await authFetch(`${API_URL}/account/rate-cuts`, {
            method: 'POST', headers: { 'Content-Type': 'application/json' }, 
            body: JSON.stringify({ location: data.location, cost: parseFloat(data.cost) })
        });
        if (response.ok) { showNotification('Rate cart saved', 'success'); loadRateCarts(); setShowRateCartModal(false); }
        else { const err = await response.json(); showNotification(getErrorMessage(err), 'error'); }
    } catch (error) { showNotification(`Error: ${error.message}`, 'error'); }
    finally { setIsSaving(false); }
  };

  const deleteRateCart = async (location) => {
      if (!window.confirm(`Delete rate cart for ${location}?`)) return;
      setIsDeleting(true);
      try {
          const response = await authFetch(`${API_URL}/account/rate-cuts/${encodeURIComponent(location)}`, { method: 'DELETE' });
          if (response.ok) { showNotification('Deleted successfully', 'success'); loadRateCarts(); }
          else { const err = await response.json(); showNotification(getErrorMessage(err), 'error'); }
      } catch (error) { showNotification(`Error: ${error.message}`, 'error'); }
      finally { setIsDeleting(false); }
  };

  useEffect(() => {
    if (token) { loadDocNums(); loadGates(); loadFromLocations(); loadReferenceData(); }
  }, [token]);

  useEffect(() => {
    if (token && selectedGateForPricing) loadItemPricing(selectedGateForPricing);
    else setItemPricingData([]);
  }, [selectedGateForPricing, token]);

  // Keep the URL valid: an unknown or forbidden page goes to the default page, and a
  // missing or forbidden tab goes to the page's default tab. Always a replace, so Back
  // doesn't bounce. (This also picks the first permitted Data tab, as before.)
  useEffect(() => {
    if (!token) return;
    const { page, tab } = parsePath(location.pathname);
    const lostAccessFallback = lostAccessFallbackRef.current;
    lostAccessFallbackRef.current = null;
    if (!page || !canViewPage(page, permissions)) {
      const fallback = lostAccessFallback && canViewPage(lostAccessFallback, permissions)
        ? lostAccessFallback
        : defaultPageFor(permissions);
      if (fallback) navigate(pathFor(fallback, defaultTabFor(fallback, permissions)), { replace: true });
      return;
    }
    if (pageHasTabs(page) && (!tab || !canViewTab(page, tab, permissions))) {
      const fallbackTab = defaultTabFor(page, permissions);
      if (fallbackTab) navigate(pathFor(page, fallbackTab), { replace: true });
    }
  }, [location.pathname, token, permissions, navigate]);

  useEffect(() => {
    if (token && currentPage === 'history' && permissions.includes('view_history')) loadHistory();
    if (token && currentPage === 'users' && permissions.includes('view_users')) { loadUsers(); loadRoles(); }
    if (token && currentPage === 'roles' && permissions.includes('view_roles')) loadRoles();
    if (token && currentPage === 'references' && permissions.includes('view_references')) loadReferenceData();
    if (token && currentPage === 'daily_report' && permissions.includes('view_daily_report')) { 
        fetchDailyReport(dailyReportDate, dailyReportStartDate, dailyReportEndDate, isDateRange); 
        if(activeDailyTab === 'submitted' && submittedAllocationData.length === 0) {
            fetchSubmittedAllocation(allocationStartDate, allocationEndDate);
        }
    }
    if (token && currentPage === 'dashboard' && permissions.includes('view_dashboard')) { 
        fetchCombinedDashboard(dashboardMonth, dashboardBranch, dashboardToLoc); 
    }
    if (token && currentPage === 'activity_logs' && permissions.includes('view_activity_logs')) fetchActivityLogs(0);
    
    // NEW: Handle loading based on the active tab within the Data page
    if (token && currentPage === 'data') {
        if (activeDataTab === 'rate_carts' && permissions.includes('view_rate_carts')) { loadRateCarts(); loadReferenceData(); }
        if (activeDataTab === 'branch_codes' && permissions.includes('view_branch_codes')) loadBranchCodes();
        if (activeDataTab === 'sd_codes' && permissions.includes('view_sd_codes')) loadSDCodes();
        if (activeDataTab === 'cost_reports' && (permissions.includes('view_gates') || permissions.includes('view_items'))) fetchCostChangeReport();
    }
  }, [currentPage, activeDataTab, token, permissions, activeDailyTab]);

  useEffect(() => {
    const checkManualCostStatus = async () => {
      if (currentPage !== 'calculator' || !token) return;
      if ((calculationType !== 'gate_pricing' && calculationType !== 'per_trip_pricing') || !selectedGate) { setIsManualTotalCostEnabled(false); return; }
      const gateInfo = gates.find(g => g.gate_name === selectedGate);
      if (!gateInfo) { setIsManualTotalCostEnabled(false); return; }

      try {
        const response = await authFetch(`${API_URL}/account/item-pricing/${gateInfo.gate_id}`);
        if (response.ok) {
          const data = await response.json();
          const hasDirectPricingItem = products.some(p => {
            const pricing = data.items.find(item => item.item_code === p.code);
            if (!pricing) return false;
            const tc = String(pricing.transportation_cost || '').trim().toLowerCase();
            return tc !== '' && tc !== 'nan' && tc !== 'none' && tc !== 'null';
          });
          setIsManualTotalCostEnabled(hasDirectPricingItem);
        } else setIsManualTotalCostEnabled(false);
      } catch (err) { setIsManualTotalCostEnabled(false); }
    };
    checkManualCostStatus();
  }, [selectedGate, calculationType, products, gates, token, currentPage]);

  const calculateCosts = async () => {
    if (selectedDocNums.length === 0 || !selectedFrom || !selectedTo || !selectedGate || !selectedChannel) { showNotification('Please select Doc Num(s), From, To, Gate, and Channel', 'error'); return; }
    if (posmItems.length > 0 && (!posmTotalCost || parseFloat(posmTotalCost) <= 0)) { showNotification('Enter a valid Total Cost for the POSM Calculation.', 'error'); return; }
    setIsLoading(true);
    try {
      let url = `${API_URL}/calculate-with-gate?gate_name=${encodeURIComponent(selectedGate)}&from_loc=${encodeURIComponent(selectedFrom)}&to_loc=${encodeURIComponent(selectedTo)}`;
      selectedDocNums.forEach(id => url += `&doc_nums=${encodeURIComponent(id)}`);
      if (manualTotalCost && isManualTotalCostEnabled) url += `&manual_total_cost=${manualTotalCost}`;
      if (additionalCharges) url += `&additional_charges=${additionalCharges}`;
      if (posmItems.length > 0) {
        url += `&posm_items_json=${encodeURIComponent(JSON.stringify(posmItems))}`;
        url += `&posm_total_cost=${encodeURIComponent(posmTotalCost)}`;
      }
      
      // --- NEW ---
      if (Object.keys(editedItems).length > 0) {
        url += `&edited_items_json=${encodeURIComponent(JSON.stringify(editedItems))}`;
      }
      
      const response = await authFetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' } });
      if (response.ok) {
        const data = await response.json();
        setCalculatedProducts(data.calculated_products); setCalculatedTotalCost(data.total_cost); setEstimatedTotalCost(data.estimated_total_cost);
        setCalculatedPosmProducts(data.posm_products || []);
        showNotification('Calculation completed successfully', 'success');
      } else { const error = await response.json(); showNotification(getErrorMessage(error), 'error'); }
    } catch (error) { showNotification(`Error: ${error.message}`, 'error'); } 
    finally { setIsLoading(false); }
  };

  const fetchAggregatedProducts = async (ids) => {
    if (ids.length === 0) { setProducts([]); setTotalWeight(0); return; }
    try {
      const queryString = ids.map(id => `doc_nums=${encodeURIComponent(id)}`).join('&');
      const response = await authFetch(`${API_URL}/products-by-doc-nums?${queryString}`);
      if (response.ok) {
        const data = await response.json();
        setProducts(data.products); setTotalWeight(data.total_weight || 0);
      } else showNotification('Failed to load products', 'error');
    } catch (error) { showNotification(`Error: ${error.message}`, 'error'); }
  };

  const handleAddDocNum = (docNum) => {
    setEditedItems({});
    if (!docNum) return;
    if (selectedDocNums.includes(docNum)) { showNotification('Doc Num already selected', 'info'); return; }
    const newSelection = [...selectedDocNums, docNum];
    setSelectedDocNums(newSelection); setSelectedFrom(''); setSelectedTo(''); setSelectedGate(''); setSelectedChannel(''); setCalculationType(''); setCalculatedProducts([]); setCalculatedTotalCost(null); setEstimatedTotalCost(null); setManualTotalCost(''); setAdditionalCharges(''); setCurrentHistoryId(null); setHistoricalGate(null); setCalculatedPosmProducts([]);
    fetchAggregatedProducts(newSelection);
  };
  const handleRemoveDocNum = (docNum) => {
    setEditedItems({});
    const newSelection = selectedDocNums.filter(id => id !== docNum);
    setSelectedDocNums(newSelection); setCalculatedProducts([]); setCalculatedTotalCost(null); setEstimatedTotalCost(null); setCurrentHistoryId(null); setHistoricalGate(null);
    fetchAggregatedProducts(newSelection);
  };
  const handleFromChange = (val) => {
    setEditedItems({});
    setSelectedFrom(val); setSelectedTo(''); setSelectedGate(''); setSelectedChannel(''); setCalculatedProducts([]); setCalculatedTotalCost(null); setEstimatedTotalCost(null); setManualTotalCost(''); setCurrentHistoryId(null); setHistoricalGate(null);
    if (val) loadToLocations(val); else setToLocations([]);
  };
  const handleToChange = (val) => { setEditedItems({}); setSelectedTo(val); setSelectedGate(''); setSelectedChannel(''); setCalculatedProducts([]); setCalculatedTotalCost(null); setEstimatedTotalCost(null); setManualTotalCost(''); setCurrentHistoryId(null); setHistoricalGate(null);};
  const handleGateChange = (gateName) => {
    setEditedItems({});
    setSelectedGate(gateName); setSelectedChannel(''); setCalculatedProducts([]); setCalculatedTotalCost(null); setEstimatedTotalCost(null); setManualTotalCost(''); setCurrentHistoryId(null); setHistoricalGate(null);
    const gateInfo = gates.find(g => g.gate_name === gateName && g.from_loc === selectedFrom && g.to_loc === selectedTo);
    if (gateInfo) setCalculationType(gateInfo.calculation_type);
  };

  const handleAddPosmItem = () => {
    setEditedItems({});
    if (!posmDraft.item_name.trim() || !posmDraft.department || !posmDraft.uom || !posmDraft.quantity || parseFloat(posmDraft.quantity) <= 0) {
      showNotification('Fill in Department, Item Name, Unit, and a valid Quantity for the POSM item.', 'error');
      return;
    }
    setPosmItems([...posmItems, { ...posmDraft, quantity: parseFloat(posmDraft.quantity) }]);
    setPosmDraft({ department: '', item_name: '', uom: '', quantity: '' });
    setCalculatedProducts([]); setCalculatedTotalCost(null); setEstimatedTotalCost(null); setCalculatedPosmProducts([]);
  };

  const handleRemovePosmItem = (index) => {
    setEditedItems({});
    setPosmItems(posmItems.filter((_, i) => i !== index));
    setCalculatedProducts([]); setCalculatedTotalCost(null); setEstimatedTotalCost(null); setCalculatedPosmProducts([]);
  };
  
  const loadSavedCalculation = async (record) => {
    try {
      setCurrentPage('calculator');
      setIsLoading(true);
      setCurrentHistoryId(record.id);

      const response = await authFetch(`${API_URL}/history/${record.id}`);
      if (response.ok) {
        const fullRecord = await response.json();
        
        // 1. Load all saved form inputs
        setSelectedDocNums(fullRecord.doc_nums); 
        setSelectedFrom(fullRecord.from_loc); 
        await loadToLocations(fullRecord.from_loc); 
        setSelectedTo(fullRecord.to_loc);
        setSelectedGate(fullRecord.gate_name); 
        setSelectedChannel(fullRecord.channel || ''); 
        setManualTotalCost(fullRecord.manual_total_cost || ''); 
        setAdditionalCharges(fullRecord.additional_charges || '');
        setPosmTotalCost(fullRecord.posm_total_cost || '');
        setCalculatedPosmProducts(fullRecord.posm_products || []);
        setPosmItems((fullRecord.posm_products || []).map(p => ({
          department: p.b_dept ? p.department : p.department, item_name: p.item_name, uom: p.uom, quantity: p.quantity
        })));

        setHistoricalGate({
            cost: fullRecord.gate_cost,
            uom: fullRecord.gate_uom,
            unit: fullRecord.gate_unit
        });
        
        // 2. Set calculation type
        const gateInfo = gates.find(g => 
          g.gate_name === fullRecord.gate_name && 
          g.from_loc === fullRecord.from_loc && 
          g.to_loc === fullRecord.to_loc
        );
        
        if (gateInfo) {
            setCalculationType(gateInfo.calculation_type);
        } else {
            // Fallback to saved calculation type if the gate was deleted from live gates
            setCalculationType(fullRecord.calculation_type || '');
        }

        // 3. LOAD HISTORICAL SNAPSHOT (Bypassing live recalculations)
        if (fullRecord.calculated_products && fullRecord.calculated_products.length > 0) {
            setCalculatedProducts(fullRecord.calculated_products);
            setProducts(fullRecord.calculated_products); 
            
            const calculatedWeight = fullRecord.calculated_products.reduce((acc, curr) => acc + (curr.weight || 0), 0);
            setTotalWeight(calculatedWeight);
            
            // CRITICAL FIX: Set the cost to the exact value saved in the database
            setCalculatedTotalCost(fullRecord.final_total_cost);
            
            showNotification(`Loaded historical saved calculation (ID: ${fullRecord.id}).`, 'success');
        } else {
            showNotification('No historical products found for this saved record.', 'error');
        }
        
      } else {
         showNotification('Failed to fetch full record details', 'error');
      }
      setIsLoading(false);
    } catch (error) { 
      setIsLoading(false);
      showNotification(`Error loading record: ${error.message}`, 'error'); 
    }
  };

  const handleDownloadHistoryExcel = async (record) => {
    if (downloadingHistoryIds.includes(record.id)) return;
    setDownloadingHistoryIds(prev => [...prev, record.id]);
    try {
      showNotification('Generating Excel file...', 'info');
      const response = await authFetch(`${API_URL}/history/${record.id}/download`);
      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a'); a.href = url; a.download = `Calculation_${record.id}.xlsx`;
        document.body.appendChild(a); a.click(); window.URL.revokeObjectURL(url); document.body.removeChild(a);
        showNotification('History Excel file downloaded', 'success');
      } else { const error = await response.json(); showNotification(getErrorMessage(error), 'error'); }
    } catch (error) { showNotification(`Error downloading file: ${error.message}`, 'error'); }
    finally { setDownloadingHistoryIds(prev => prev.filter(id => id !== record.id)); }
  };

  const waybillQuery = () => {
    let query = waybillDocNums.map(d => `doc_nums=${encodeURIComponent(d)}`).join('&');
    if (waybillBranch) query += `&branch=${encodeURIComponent(waybillBranch)}`;
    return query;
  };

  // Live preview: refresh shortly after the Doc Nums or SD/Branch Name change.
  useEffect(() => {
    if (currentPage !== 'waybill' || !token || waybillDocNums.length === 0) {
      setWaybillPreview(null); setWaybillPreviewError(''); setIsLoadingWaybillPreview(false);
      return;
    }
    let cancelled = false;
    setIsLoadingWaybillPreview(true);
    const timer = setTimeout(async () => {
      try {
        const response = await authFetch(`${API_URL}/waybill/preview?${waybillQuery()}`);
        const data = await response.json();
        if (cancelled) return;
        if (response.ok) { setWaybillPreview(data); setWaybillPreviewError(''); }
        else { setWaybillPreview(null); setWaybillPreviewError(getErrorMessage(data)); }
      } catch (error) {
        if (!cancelled) { setWaybillPreview(null); setWaybillPreviewError(`Could not load preview: ${error.message}`); }
      } finally {
        if (!cancelled) setIsLoadingWaybillPreview(false);
      }
    }, 300);
    return () => { cancelled = true; clearTimeout(timer); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentPage, token, waybillDocNums, waybillBranch]);

  const handleDownloadWaybill = async () => {
    if (waybillDocNums.length === 0 || isDownloadingWaybill) return;
    setIsDownloadingWaybill(true);
    try {
      const response = await authFetch(`${API_URL}/waybill?${waybillQuery()}`);
      if (response.ok) {
        const disposition = response.headers.get('Content-Disposition') || '';
        const match = disposition.match(/filename="?([^";]+)"?/);
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a'); a.href = url; a.download = match ? match[1] : 'WayBill.xlsx';
        document.body.appendChild(a); a.click(); window.URL.revokeObjectURL(url); document.body.removeChild(a);
        showNotification('Way Bill downloaded', 'success');
      } else { const error = await response.json(); showNotification(getErrorMessage(error), 'error'); }
    } catch (error) { showNotification(`Error downloading Way Bill: ${error.message}`, 'error'); }
    finally { setIsDownloadingWaybill(false); }
  };

  const handleExportExcel = async () => {
    if (!selectedGateForPricing) { showNotification('Please select a gate first', 'error'); return; }
    if (isDownloadingItemPricing) return;
    setIsDownloadingItemPricing(true);
    try {
      const response = await authFetch(`${API_URL}/account/item-pricing/export/${selectedGateForPricing}`);
      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a'); a.href = url; a.download = 'item_costing.xlsx';
        document.body.appendChild(a); a.click(); window.URL.revokeObjectURL(url); document.body.removeChild(a);
        showNotification('Excel file downloaded successfully', 'success');
      } else { const error = await response.json(); showNotification(getErrorMessage(error), 'error'); }
    } catch (error) { showNotification(`Error: ${error.message}`, 'error'); }
    finally { setIsDownloadingItemPricing(false); }
  };

  const handleExportGateCostReport = async () => {
    if (isExportingGateCostReport) return;
    setIsExportingGateCostReport(true);
    try {
      const response = await authFetch(`${API_URL}/account/reports/cost-changes/export/gates`);
      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a'); a.href = url; a.download = 'gate_cost_changes.xlsx';
        document.body.appendChild(a); a.click(); window.URL.revokeObjectURL(url); document.body.removeChild(a);
        showNotification('Excel file downloaded successfully', 'success');
      } else { const error = await response.json(); showNotification(getErrorMessage(error), 'error'); }
    } catch (error) { showNotification(`Error: ${error.message}`, 'error'); }
    finally { setIsExportingGateCostReport(false); }
  };

  const handleExportItemCostReport = async () => {
    if (isExportingItemCostReport) return;
    setIsExportingItemCostReport(true);
    try {
      const response = await authFetch(`${API_URL}/account/reports/cost-changes/export/items`);
      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a'); a.href = url; a.download = 'item_transport_cost_changes.xlsx';
        document.body.appendChild(a); a.click(); window.URL.revokeObjectURL(url); document.body.removeChild(a);
        showNotification('Excel file downloaded successfully', 'success');
      } else { const error = await response.json(); showNotification(getErrorMessage(error), 'error'); }
    } catch (error) { showNotification(`Error: ${error.message}`, 'error'); }
    finally { setIsExportingItemCostReport(false); }
  };

  const handleImportExcel = async (event) => {
    const file = event.target.files[0];
    if (!file) return;
    if (!selectedGateForPricing) { showNotification('Please select a gate first', 'error'); event.target.value = ''; return; }
    setIsUploading(true);
    try {
      const formData = new FormData(); formData.append('file', file);
      const response = await authFetch(`${API_URL}/account/item-pricing/import/${selectedGateForPricing}`, { method: 'POST', body: formData });
      if (response.ok) {
        const result = await response.json();
        showNotification(`Import successful! Updated: ${result.updates}, Added: ${result.inserts}, Deleted: ${result.deletes}`, 'success');
        await loadItemPricing(selectedGateForPricing);
      } else {
        const error = await response.json();
        if(Array.isArray(error.detail)) alert(`Import Errors:\n${error.detail.join('\n')}`); 
        else showNotification(getErrorMessage(error), 'error');
      }
    } catch (error) { showNotification(`Error: ${error.message}`, 'error'); } 
    finally { setIsUploading(false); event.target.value = ''; }
  };

  const fetchGateLogs = async (gate) => {
      try {
          const response = await authFetch(`${API_URL}/account/gates/${gate.gate_id}/logs`);
          if(response.ok) { setLogsData(await response.json()); setCurrentLogGateName(gate.gate_name); setShowLogModal(true); } 
          else showNotification('Failed to fetch logs', 'error');
      } catch (error) { showNotification(`Error: ${error.message}`, 'error'); }
  };

  const fetchItemLogs = async (item) => {
    try {
        const response = await authFetch(`${API_URL}/account/items/${item.pricing_id}/logs`);
        if (response.ok) { setItemLogsData(await response.json()); setCurrentLogItemName(item.item_name); setShowItemLogModal(true); } 
        else showNotification('Failed to fetch logs', 'error');
    } catch (error) { showNotification(`Error: ${error.message}`, 'error'); }
  };

  const fetchCostChangeReport = async () => {
    setIsLoadingCostReport(true);
    try {
        const response = await authFetch(`${API_URL}/account/reports/cost-changes`);
        if (response.ok) { setCostReportData(await response.json()); }
        else showNotification('Failed to fetch cost change report', 'error');
    } catch (error) { showNotification(`Error: ${error.message}`, 'error'); }
    finally { setIsLoadingCostReport(false); }
  };

  const fetchRateCartLogs = async (rc) => {
      try {
          const response = await authFetch(`${API_URL}/account/rate-cuts/${encodeURIComponent(rc.location)}/logs`);
          if (response.ok) { 
              setRateCartLogsData(await response.json()); 
              setCurrentLogRateCartLocation(rc.location); 
              setShowRateCartLogModal(true); 
          } 
          else showNotification('Failed to fetch rate cart logs', 'error');
      } catch (error) { showNotification(`Error: ${error.message}`, 'error'); }
  };


  const fetchOverrideLogs = async (ov) => {
      try {
          const response = await authFetch(`${API_URL}/account/daily-override/logs?target_date=${encodeURIComponent(ov.target_date)}&driver_name=${encodeURIComponent(ov.driver_name)}`);
          if (response.ok) { 
              setOverrideLogsData(await response.json()); 
              setCurrentLogOverrideName(`${ov.driver_name} (${ov.target_date})`); 
              setShowOverrideLogModal(true); 
          } 
          else showNotification('Failed to fetch override logs', 'error');
      } catch (error) { showNotification(`Error: ${error.message}`, 'error'); }
  };

  // Modals with loading constraints applied
  const GateModal = ({ gate, onSave, onClose, isSaving }) => {
    const [formData, setFormData] = useState(gate || { gate_name: '', from_loc: '', to_loc: '', destination: '', uom: '', unit: '', cost: '' });
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div className="bg-white rounded-lg p-6 w-full max-w-md">
          <h2 className="text-2xl font-bold mb-4">{gate ? 'Edit Gate' : 'Add New Gate'}</h2>
          <div className="space-y-4">
            <div><label className="block text-sm font-semibold mb-1">Gate Name <span className="text-red-500">*</span></label><input disabled={isSaving} type="text" value={formData.gate_name ?? ''} onChange={(e) => setFormData({...formData, gate_name: e.target.value})} className="w-full p-2 border rounded" /></div>
            <div><label className="block text-sm font-semibold mb-1">From <span className="text-red-500">*</span></label><select disabled={isSaving} value={formData.from_loc ?? ''} onChange={(e) => setFormData({...formData, from_loc: e.target.value})} className="w-full p-2 border rounded"><option value="">-- Select --</option>{refLocations.map((loc) => (<option key={loc.id} value={loc.name}>{loc.name}</option>))}</select></div>
            <div><label className="block text-sm font-semibold mb-1">To <span className="text-red-500">*</span></label><select disabled={isSaving} value={formData.to_loc ?? ''} onChange={(e) => setFormData({...formData, to_loc: e.target.value})} className="w-full p-2 border rounded"><option value="">-- Select --</option>{refLocations.map((loc) => (<option key={loc.id} value={loc.name}>{loc.name}</option>))}</select></div>
            <div><label className="block text-sm font-semibold mb-1">Destination (Optional)</label><input disabled={isSaving} type="text" value={formData.destination ?? ''} onChange={(e) => setFormData({...formData, destination: e.target.value})} className="w-full p-2 border rounded" placeholder="Enter destination..." /></div>
            <div className="grid grid-cols-2 gap-4">
                <div><label className="block text-sm font-semibold mb-1">UOM {(formData.unit !== '' && formData.unit !== null && formData.unit !== undefined) && <span className="text-red-500">*</span>}</label><select disabled={isSaving} value={formData.uom ?? ''} onChange={(e) => setFormData({...formData, uom: e.target.value})} className="w-full p-2 border rounded"><option value="">-- Select --</option>{refUOMs.map((u) => (<option key={u.id} value={u.name}>{u.name}</option>))}</select></div>
                <div><label className="block text-sm font-semibold mb-1">Unit {formData.uom && <span className="text-red-500">*</span>}</label><input disabled={isSaving} type="number" value={formData.unit ?? ''} onChange={(e) => setFormData({...formData, unit: e.target.value})} className="w-full p-2 border rounded" placeholder="1" /></div>
            </div>
            <div><label className="block text-sm font-semibold mb-1">Cost</label><input disabled={isSaving} type="number" value={formData.cost ?? ''} onChange={(e) => setFormData({...formData, cost: e.target.value})} className="w-full p-2 border rounded" /></div>
          </div>
          <div className="flex gap-2 mt-6">
            <button onClick={() => onSave(formData)} disabled={isSaving} className="flex-1 bg-blue-600 text-white py-2 rounded hover:bg-blue-700 disabled:opacity-70 disabled:cursor-not-allowed">
                {isSaving ? 'Saving...' : 'Save'}
            </button>
            <button onClick={onClose} disabled={isSaving} className="flex-1 bg-gray-300 text-gray-700 py-2 rounded hover:bg-gray-400 disabled:opacity-70 disabled:cursor-not-allowed">Cancel</button>
          </div>
        </div>
      </div>
    );
  };

  const ItemModal = ({ item, onSave, onClose, isSaving }) => {
    const [formData, setFormData] = useState(item || { bu: '', item_code: '', item_name: '', principal: '', brand: '', transportation_cost: '' });
    const [searchResults, setSearchResults] = useState([]);
    const [isSearching, setIsSearching] = useState(false);
    const [isValidating, setIsValidating] = useState(false);
    const [searchTerm, setSearchTerm] = useState(item ? item.item_code : '');

    const handleSearch = async (query) => {
        setSearchTerm(query);
        if (query.length < 2) { setSearchResults([]); return; }
        setIsSearching(true);
        try {
            const response = await authFetch(`${API_URL}/dwbi/items/search?q=${encodeURIComponent(query)}`);
            if (response.ok) setSearchResults((await response.json()).items);
        } catch (error) {} finally { setIsSearching(false); }
    };

    const selectItem = (selectedItem) => {
        setFormData({ 
            ...formData, 
            item_code: selectedItem.item_code, 
            item_name: selectedItem.item_name, 
            principal: selectedItem.principal || '', 
            brand: selectedItem.brand || '', 
            bu: selectedItem.bu || '' 
        });
        setSearchTerm(selectedItem.item_code); setSearchResults([]); 
    };

    const handleSaveButton = async () => {
        if (!searchTerm) { showNotification("Item Code required", "error"); return; }
        setIsValidating(true);
        try {
            const response = await authFetch(`${API_URL}/dwbi/items/validate?code=${encodeURIComponent(searchTerm)}`);
            if (response.ok) {
                const result = await response.json();
                if (result.valid) onSave({ 
                    ...formData, 
                    item_code: result.item.item_code, 
                    item_name: result.item.item_name, 
                    principal: result.item.principal, 
                    brand: result.item.brand, 
                    bu: result.item.bu || formData.bu 
                });
                else showNotification("Invalid Item Code.", "error");
            } else showNotification("Validation check failed.", "error");
        } catch (error) { showNotification("Network error", "error"); } finally { setIsValidating(false); }
    };

    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div className="bg-white rounded-lg p-6 w-full max-w-2xl max-h-screen overflow-y-auto">
          <h2 className="text-2xl font-bold mb-4">{item ? 'Edit Item' : 'Add New Item'}</h2>
          <div className="grid grid-cols-2 gap-4">
            <div className="relative">
              <label className="block text-sm font-semibold mb-1">Item Code (Search) <span className="text-red-500">*</span></label>
              <div className="relative"><input disabled={isSaving || isValidating} type="text" value={searchTerm} onChange={(e) => handleSearch(e.target.value)} className="w-full p-2 border rounded pr-8" placeholder="Type code or name..." /><div className="absolute right-2 top-2 text-gray-400"><Search size={18} /></div></div>
              {searchResults.length > 0 && (<div className="absolute z-10 w-full bg-white border rounded shadow-lg max-h-48 overflow-y-auto mt-1">{searchResults.map((res, idx) => (<div key={idx} onClick={() => selectItem(res)} className="p-2 hover:bg-blue-50 cursor-pointer border-b last:border-0 text-sm"><div className="font-bold text-gray-800">{res.item_code}</div><div className="text-gray-600 truncate">{res.item_name}</div></div>))}</div>)}
            </div>
            <div><label className="block text-sm font-semibold mb-1">BU</label><input type="text" value={formData.bu ?? ''} readOnly className="w-full p-2 border rounded bg-gray-50" /></div>
            <div><label className="block text-sm font-semibold mb-1">Item Name</label><input type="text" value={formData.item_name ?? ''} readOnly className="w-full p-2 border rounded bg-gray-50" /></div>
            <div><label className="block text-sm font-semibold mb-1">Principal</label><input type="text" value={formData.principal ?? ''} readOnly className="w-full p-2 border rounded bg-gray-50" /></div>
            <div><label className="block text-sm font-semibold mb-1">Brand</label><input type="text" value={formData.brand ?? ''} readOnly className="w-full p-2 border rounded bg-gray-50" /></div>
            <div><label className="block text-sm font-semibold mb-1">Transportation Cost</label><input disabled={isSaving || isValidating} type="number" step="any" value={formData.transportation_cost ?? ''} onChange={(e) => setFormData({...formData, transportation_cost: e.target.value})} className="w-full p-2 border rounded" /></div>
          </div>
          <div className="flex gap-2 mt-6">
            <button onClick={handleSaveButton} disabled={isValidating || isSaving} className="flex-1 bg-blue-600 text-white py-2 rounded hover:bg-blue-700 disabled:opacity-70 disabled:cursor-not-allowed">
              {isValidating ? "Validating..." : isSaving ? "Saving..." : "Save"}
            </button>
            <button onClick={onClose} disabled={isValidating || isSaving} className="flex-1 bg-gray-300 text-gray-700 py-2 rounded hover:bg-gray-400 disabled:opacity-70 disabled:cursor-not-allowed">Cancel</button>
          </div>
        </div>
      </div>
    );
  };

  const UserModal = ({ user, onSave, onClose, isSaving }) => {
    const [formData, setFormData] = useState(user ? { ...user, password: '' } : { username: '', password: '', role: rolesList.length > 0 ? rolesList[0].name : '' });
    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 w-full max-w-md">
                <h2 className="text-2xl font-bold mb-4">{user ? 'Edit User' : 'Add New User'}</h2>
                <div className="space-y-4">
                    <div><label className="block text-sm font-semibold mb-1">Username <span className="text-red-500">*</span></label><input disabled={isSaving} type="text" value={formData.username} onChange={(e) => setFormData({...formData, username: e.target.value})} className="w-full p-2 border rounded" /></div>
                    <div><label className="block text-sm font-semibold mb-1">Password {!user && <span className="text-red-500">*</span>}</label><input disabled={isSaving} type="password" value={formData.password} onChange={(e) => setFormData({...formData, password: e.target.value})} className="w-full p-2 border rounded" placeholder={user ? "Leave blank to keep" : "Required"} /></div>
                    <div>
                        <label className="block text-sm font-semibold mb-1">Role <span className="text-red-500">*</span></label>
                        <select disabled={isSaving} value={formData.role} onChange={(e) => setFormData({...formData, role: e.target.value})} className="w-full p-2 border rounded">
                            {rolesList.map(r => <option key={r.name} value={r.name}>{r.name}</option>)}
                        </select>
                    </div>
                </div>
                <div className="flex gap-2 mt-6">
                    <button onClick={() => onSave(formData)} className="flex-1 bg-blue-600 text-white py-2 rounded hover:bg-blue-700 disabled:opacity-70 disabled:cursor-not-allowed" disabled={(!user && !formData.password) || isSaving}>
                        {isSaving ? 'Saving...' : 'Save'}
                    </button>
                    <button onClick={onClose} disabled={isSaving} className="flex-1 bg-gray-300 text-gray-700 py-2 rounded hover:bg-gray-400 disabled:opacity-70 disabled:cursor-not-allowed">Cancel</button>
                </div>
            </div>
        </div>
    );
  };

  const RoleModal = ({ role, onSave, onClose, isSaving }) => {
    const [formData, setFormData] = useState(role || { name: '', permissions: [] });

    const handleToggle = (permId) => {
      const perms = formData.permissions;
      if (perms.includes(permId)) { setFormData({ ...formData, permissions: perms.filter(p => p !== permId) }); } 
      else { setFormData({ ...formData, permissions: [...perms, permId] }); }
    };

    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div className="bg-white rounded-lg p-6 w-full max-w-lg">
          <h2 className="text-2xl font-bold mb-4">{role ? 'Edit Role' : 'Add New Role'}</h2>
          <div className="space-y-4">
            <div><label className="block text-sm font-semibold mb-1">Role Name <span className="text-red-500">*</span></label><input disabled={!!role || isSaving} type="text" value={formData.name} onChange={(e) => setFormData({...formData, name: e.target.value})} className="w-full p-2 border rounded" /></div>
            <div>
              <label className="block text-sm font-semibold mb-2">Permissions</label>
              <div className="grid grid-cols-2 gap-2 max-h-60 overflow-y-auto border p-3 rounded bg-gray-50">
                {AVAILABLE_PERMISSIONS.map(perm => (
                  <label key={perm.id} className="flex items-center gap-2 text-sm cursor-pointer hover:bg-gray-100 p-1 rounded">
                    <input disabled={isSaving} type="checkbox" checked={formData.permissions.includes(perm.id)} onChange={() => handleToggle(perm.id)} className="rounded text-blue-600 focus:ring-blue-500"/>
                    {perm.label}
                  </label>
                ))}
              </div>
            </div>
          </div>
          <div className="flex gap-2 mt-6">
            <button onClick={() => onSave(formData)} disabled={!formData.name.trim() || isSaving} className="flex-1 bg-blue-600 text-white py-2 rounded hover:bg-blue-700 disabled:opacity-70 disabled:cursor-not-allowed">
              {isSaving ? 'Saving...' : 'Save'}
            </button>
            <button onClick={onClose} disabled={isSaving} className="flex-1 bg-gray-300 text-gray-700 py-2 rounded hover:bg-gray-400 disabled:opacity-70 disabled:cursor-not-allowed">Cancel</button>
          </div>
        </div>
      </div>
    );
  };

  const RateCartModal = ({ rateCart, onSave, onClose, isSaving }) => {
    const [formData, setFormData] = useState(rateCart || { location: '', cost: '' });
    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 w-full max-w-md">
                <h2 className="text-2xl font-bold mb-4">{rateCart ? 'Edit Rate Cart' : 'Add New Rate Cart'}</h2>
                <div className="space-y-4">
                    <div>
                        <label className="block text-sm font-semibold mb-1">Location <span className="text-red-500">*</span></label>
                        <select 
                            value={formData.location} 
                            onChange={(e) => setFormData({...formData, location: e.target.value})} 
                            className="w-full p-2 border rounded"
                            disabled={!!rateCart || isSaving}
                        >
                            <option value="">-- Select Location --</option>
                            {refRateCartLocations.map((loc) => (<option key={loc.id} value={loc.name}>{loc.name}</option>))}
                        </select>
                    </div>
                    <div>
                        <label className="block text-sm font-semibold mb-1">Cost <span className="text-red-500">*</span></label>
                        <input disabled={isSaving} type="number" step="any" value={formData.cost} onChange={(e) => setFormData({...formData, cost: e.target.value})} className="w-full p-2 border rounded" />
                    </div>
                </div>
                <div className="flex gap-2 mt-6">
                    <button onClick={() => onSave(formData)} disabled={!formData.location || formData.cost === '' || isSaving} className="flex-1 bg-blue-600 text-white py-2 rounded hover:bg-blue-700 disabled:opacity-70 disabled:cursor-not-allowed">
                        {isSaving ? 'Saving...' : 'Save'}
                    </button>
                    <button onClick={onClose} disabled={isSaving} className="flex-1 bg-gray-300 text-gray-700 py-2 rounded hover:bg-gray-400 disabled:opacity-70 disabled:cursor-not-allowed">Cancel</button>
                </div>
            </div>
        </div>
    );
  };

  const ChangePasswordModal = ({ onClose }) => {
    const [oldPassword, setOldPassword] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleSubmit = async (e) => {
      e.preventDefault();
      if (newPassword !== confirmPassword) {
        showNotification('New passwords do not match', 'error');
        return;
      }
      
      setIsSubmitting(true);
      try {
        const response = await authFetch(`${API_URL}/users/me/password`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ old_password: oldPassword, new_password: newPassword })
        });
        
        if (response.ok) {
          showNotification('Password changed successfully', 'success');
          onClose();
        } else {
          const err = await response.json();
          showNotification(getErrorMessage(err), 'error');
        }
      } catch (error) {
        showNotification(`Error: ${error.message}`, 'error');
      } finally {
        setIsSubmitting(false);
      }
    };

    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div className="bg-white rounded-lg p-6 w-full max-w-md">
          <h2 className="text-2xl font-bold mb-4">Change Password</h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-semibold mb-1">Current Password <span className="text-red-500">*</span></label>
              <input type="password" value={oldPassword} onChange={(e) => setOldPassword(e.target.value)} className="w-full p-2 border rounded" required disabled={isSubmitting} />
            </div>
            <div>
              <label className="block text-sm font-semibold mb-1">New Password <span className="text-red-500">*</span></label>
              <input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} className="w-full p-2 border rounded" required disabled={isSubmitting} />
            </div>
            <div>
              <label className="block text-sm font-semibold mb-1">Confirm New Password <span className="text-red-500">*</span></label>
              <input type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} className="w-full p-2 border rounded" required disabled={isSubmitting} />
            </div>
            <div className="flex gap-2 mt-6">
              <button type="submit" disabled={isSubmitting} className="flex-1 bg-blue-600 text-white py-2 rounded hover:bg-blue-700 disabled:opacity-70 disabled:cursor-not-allowed">
                {isSubmitting ? 'Saving...' : 'Save Password'}
              </button>
              <button type="button" onClick={onClose} disabled={isSubmitting} className="flex-1 bg-gray-300 text-gray-700 py-2 rounded hover:bg-gray-400 disabled:opacity-70 disabled:cursor-not-allowed">
                Cancel
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  };

  const ConfirmDialog = ({ message, onConfirm, onCancel, isDeleting }) => (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 w-full max-w-md">
        <h2 className="text-xl font-bold mb-4">Confirm Action</h2>
        <p className="text-gray-700 mb-6">{message}</p>
        <div className="flex gap-2">
          <button onClick={onConfirm} disabled={isDeleting} className="flex-1 bg-red-600 text-white py-2 rounded hover:bg-red-700 disabled:opacity-70 disabled:cursor-not-allowed">
              {isDeleting ? 'Processing...' : 'Confirm'}
          </button>
          <button onClick={onCancel} disabled={isDeleting} className="flex-1 bg-gray-300 text-gray-700 py-2 rounded hover:bg-gray-400 disabled:opacity-70 disabled:cursor-not-allowed">Cancel</button>
        </div>
      </div>
    </div>
  );

  const LogTableModal = ({ logs, title, onClose }) => (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div className="bg-white rounded-lg p-6 w-full max-w-4xl max-h-[80vh] overflow-hidden flex flex-col">
            <div className="flex justify-between items-center mb-4"><h2 className="text-2xl font-bold">Change Log: {title}</h2><button onClick={onClose} className="text-gray-500 hover:text-gray-700"><X size={24} /></button></div>
            <div className="overflow-y-auto flex-1 border rounded">
                <table className="w-full border-collapse">
                    <thead className="bg-gray-100 sticky top-0"><tr><th className="border p-3 text-left">Date</th><th className="border p-3 text-left">User</th><th className="border p-3 text-left">Field</th><th className="border p-3 text-left">Old Value</th><th className="border p-3 text-left">New Value</th></tr></thead>
                    <tbody>
                        {logs.length === 0 ? (<tr><td colSpan="5" className="p-4 text-center text-gray-500">No changes recorded.</td></tr>) : (
                            logs.map((log) => (<tr key={log.id} className="hover:bg-gray-50 text-sm"><td className="border p-3 whitespace-nowrap">{log.change_date}</td><td className="border p-3">{log.changed_by}</td><td className="border p-3 font-semibold">{log.field_name}</td><td className="border p-3 text-red-600 bg-red-50">{log.old_value || '(empty)'}</td><td className="border p-3 text-green-600 bg-green-50">{log.new_value || '(empty)'}</td></tr>))
                        )}
                    </tbody>
                </table>
            </div>
            <div className="mt-4 flex justify-end"><button onClick={onClose} className="bg-gray-300 text-gray-700 px-4 py-2 rounded hover:bg-gray-400">Close</button></div>
        </div>
    </div>
  );

  const renderNavigation = () => {
    const canViewData = permissions.some(p => ['view_gates', 'view_items', 'view_branch_codes', 'view_sd_codes', 'view_rate_carts'].includes(p));

    return (
      <>
        <div className="bg-white shadow-md mb-6">
          <div className="max-w-7xl mx-auto px-6 py-4 flex flex-wrap justify-between items-center gap-4">
            <div className="flex flex-wrap gap-2">
              {permissions.includes('view_calculator') && <button onClick={() => setCurrentPage('calculator')} className={`flex items-center gap-2 px-3 py-2 rounded transition ${currentPage === 'calculator' ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-700 hover:bg-gray-300'}`}><Calculator size={18} /> Calculator</button>}
              {permissions.includes('view_waybill') && <button onClick={() => setCurrentPage('waybill')} className={`flex items-center gap-2 px-3 py-2 rounded transition ${currentPage === 'waybill' ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-700 hover:bg-gray-300'}`}><FileDown size={18} /> Way Bill</button>}

              {/* NEW COMBINED DATA BUTTON */}
              {canViewData && (
                <button onClick={() => setCurrentPage('data')} className={`flex items-center gap-2 px-3 py-2 rounded transition ${currentPage === 'data' ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-700 hover:bg-gray-300'}`}><Database size={18} /> Data Management</button>
              )}
              
              {permissions.includes('view_daily_report') && <button onClick={() => setCurrentPage('daily_report')} className={`flex items-center gap-2 px-3 py-2 rounded transition ${currentPage === 'daily_report' ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-700 hover:bg-gray-300'}`}><Calendar size={18} /> Daily Report</button>}
              {permissions.includes('view_dashboard') && <button onClick={() => setCurrentPage('dashboard')} className={`flex items-center gap-2 px-3 py-2 rounded transition ${currentPage === 'dashboard' ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-700 hover:bg-gray-300'}`}><BarChart2 size={18} /> Dashboard</button>}
              {permissions.includes('view_history') && <button onClick={() => setCurrentPage('history')} className={`flex items-center gap-2 px-3 py-2 rounded transition ${currentPage === 'history' ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-700 hover:bg-gray-300'}`}><History size={18} /> History</button>}
              {permissions.includes('view_references') && (<button onClick={() => setCurrentPage('references')} className={`flex items-center gap-2 px-3 py-2 rounded transition ${currentPage === 'references' ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-700 hover:bg-gray-300'}`}><ListIcon size={18} /> References</button>)}
              {permissions.includes('view_users') && (<button onClick={() => setCurrentPage('users')} className={`flex items-center gap-2 px-3 py-2 rounded transition ${currentPage === 'users' ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-700 hover:bg-gray-300'}`}><Users size={18} /> Users</button>)}
              {permissions.includes('view_roles') && (<button onClick={() => setCurrentPage('roles')} className={`flex items-center gap-2 px-3 py-2 rounded transition ${currentPage === 'roles' ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-700 hover:bg-gray-300'}`}><Shield size={18} /> Roles</button>)}
              {permissions.includes('view_activity_logs') && (<button onClick={() => setCurrentPage('activity_logs')} className={`flex items-center gap-2 px-3 py-2 rounded transition ${currentPage === 'activity_logs' ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-700 hover:bg-gray-300'}`}><Activity size={18} /> System Logs</button>)}
            </div>
            {/* User Profile logic remains the same... */}
            <div className="flex items-center gap-4">
                <div className="text-right"><p className="text-xs text-gray-500">Logged in as</p><div className="flex items-center gap-1"><User size={14} className="text-blue-600"/><p className="font-bold text-sm text-blue-600 capitalize">{username} ({userRole})</p></div></div>
                <div className="flex gap-1 border-l pl-4 ml-2 border-gray-200">
                    <button onClick={() => setShowChangePasswordModal(true)} className="text-gray-500 hover:text-blue-600 transition p-2 hover:bg-blue-50 rounded-full" title="Change Password"><Key size={20} /></button>
                    <button onClick={handleLogout} className="text-gray-500 hover:text-red-500 transition p-2 hover:bg-red-50 rounded-full" title="Logout"><LogOut size={20} /></button>
                </div>
            </div>
          </div>
        </div>
        {showChangePasswordModal && <ChangePasswordModal onClose={() => setShowChangePasswordModal(false)} />}
      </>
    );
  };

  // --- Views ---
  if (MAINTENANCE_MODE && userRole !== 'admin') return <MaintenanceScreen />;

  if (!token) return <LoginScreen onLogin={handleLogin} />;

  if (currentPage === 'activity_logs' && permissions.includes('view_activity_logs')) {
    const totalPages = Math.ceil(activityLogsTotal / ACTIVITY_LOGS_LIMIT);

    return (
        <div className="min-h-screen bg-gray-50 p-6">
            <div className="max-w-7xl mx-auto">
                {notification && <div className={`fixed top-4 right-4 px-6 py-3 rounded-lg shadow-lg text-white z-50 ${getNotificationColor(notification.type)}`}>{notification.message}</div>}
                {renderNavigation()}
                <div className="bg-white rounded-lg shadow-md p-6">
                    <h1 className="text-3xl font-bold text-gray-800 mb-6">System Activity Logs</h1>

                    <div className="overflow-x-auto border rounded mb-4">
                        <table className="w-full border-collapse">
                            <thead className="bg-gray-100">
                                <tr>
                                    <th className="border p-2 text-left w-48">
                                        <div>Timestamp</div>
                                        <input type="text" placeholder="Filter..." className="w-full mt-1 p-1 border rounded text-xs font-normal" value={activityLogFilters.timestamp} onChange={(e) => setActivityLogFilters({...activityLogFilters, timestamp: e.target.value})} onKeyDown={e => e.key === 'Enter' && fetchActivityLogs(0)} />
                                    </th>
                                    <th className="border p-2 text-left w-48">
                                        <div>User</div>
                                        <input type="text" placeholder="Filter..." className="w-full mt-1 p-1 border rounded text-xs font-normal" value={activityLogFilters.username} onChange={(e) => setActivityLogFilters({...activityLogFilters, username: e.target.value})} onKeyDown={e => e.key === 'Enter' && fetchActivityLogs(0)} />
                                    </th>
                                    <th className="border p-2 text-left w-48">
                                        <div>Action</div>
                                        <input type="text" placeholder="Filter..." className="w-full mt-1 p-1 border rounded text-xs font-normal" value={activityLogFilters.action} onChange={(e) => setActivityLogFilters({...activityLogFilters, action: e.target.value})} onKeyDown={e => e.key === 'Enter' && fetchActivityLogs(0)} />
                                    </th>
                                    <th className="border p-2 text-left">
                                        <div>Details</div>
                                        <input type="text" placeholder="Filter..." className="w-full mt-1 p-1 border rounded text-xs font-normal" value={activityLogFilters.details} onChange={(e) => setActivityLogFilters({...activityLogFilters, details: e.target.value})} onKeyDown={e => e.key === 'Enter' && fetchActivityLogs(0)} />
                                    </th>
                                </tr>
                            </thead>
                            <tbody>
                                {isActivityLogsLoading ? (
                                    <tr><td colSpan="4" className="text-center p-8 text-gray-500 font-medium">Loading activity logs...</td></tr>
                                ) : activityLogsData.length === 0 ? (
                                    <tr><td colSpan="4" className="text-center p-8 text-gray-500 italic">No activity logs found matching your criteria.</td></tr>
                                ) : (
                                    activityLogsData.map((log) => (
                                        <tr key={log.id} className="hover:bg-gray-50 text-sm transition">
                                            <td className="border p-3 whitespace-nowrap text-gray-500">{log.timestamp}</td>
                                            <td className="border p-3 font-semibold text-blue-700">{log.username}</td>
                                            <td className="border p-3">
                                                <span className="bg-gray-200 text-gray-800 px-2 py-1 rounded text-xs font-bold uppercase tracking-wider">{log.action}</span>
                                            </td>
                                            <td className="border p-3 text-gray-700">{log.details}</td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>

                    {totalPages > 0 && (
                        <div className="flex items-center justify-between mt-6 bg-gray-50 p-4 rounded-lg border">
                            <p className="text-sm text-gray-600 font-medium">
                                Showing {activityLogsTotal === 0 ? 0 : (activityLogsPage * ACTIVITY_LOGS_LIMIT) + 1} to {Math.min((activityLogsPage + 1) * ACTIVITY_LOGS_LIMIT, activityLogsTotal)} of {activityLogsTotal} entries
                            </p>
                            <div className="flex gap-2">
                                <button 
                                    disabled={activityLogsPage === 0 || isActivityLogsLoading} 
                                    onClick={() => fetchActivityLogs(activityLogsPage - 1)} 
                                    className="px-4 py-2 border rounded bg-white text-gray-700 disabled:opacity-50 hover:bg-gray-100 transition font-medium"
                                >
                                    Previous
                                </button>
                                <button 
                                    disabled={activityLogsPage >= totalPages - 1 || isActivityLogsLoading} 
                                    onClick={() => fetchActivityLogs(activityLogsPage + 1)} 
                                    className="px-4 py-2 border rounded bg-white text-gray-700 disabled:opacity-50 hover:bg-gray-100 transition font-medium"
                                >
                                    Next
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
  }

  if (currentPage === 'dashboard' && permissions.includes('view_dashboard')) {
    
    const allocTheme = { 
        bg: 'bg-blue-50', border: 'border-blue-200', text: 'text-blue-800', 
        selectText: 'text-blue-900', barCurrent: 'bg-blue-600 shadow-md', barOther: 'bg-blue-300 hover:bg-blue-500 hover:shadow-md' 
    };
    const calcTheme = { 
        bg: 'bg-green-50', border: 'border-green-200', text: 'text-green-800', 
        selectText: 'text-green-900', barCurrent: 'bg-green-600 shadow-md', barOther: 'bg-green-300 hover:bg-green-500 hover:shadow-md' 
    };

    const month0Label = (allocationData.length > 0 ? allocationData[0].month_0_label : (calculatedData.length > 0 ? calculatedData[0].month_0_label : 'Selected Month'));
    const selectedAllocRow = allocationData.find(r => r.brand === selectedAllocBrand) || allocationData[0];
    const selectedCalcRow = calculatedData.find(r => r.brand === selectedCalcBrand) || calculatedData[0];

    // ---- Dynamic Hierarchy: flatten → filter → re-group by columnOrder ----
    const COL_META = {
        bu:        { label: 'BU',         filterKey: 'bu',        thClass: 'text-teal-900',   tdClass: 'font-bold text-teal-800 bg-white',        iconClass: 'text-teal-500' },
        branch:    { label: 'Branch',      filterKey: 'branch',    thClass: 'text-blue-900',   tdClass: 'font-semibold text-blue-800 bg-blue-50/30', iconClass: 'text-blue-500' },
        principal: { label: 'Principal',   filterKey: 'principal', thClass: 'text-indigo-900', tdClass: 'font-semibold text-indigo-800 bg-indigo-50/30', iconClass: 'text-indigo-500' },
        brand:     { label: 'Brand',       filterKey: 'brand',     thClass: 'text-purple-900', tdClass: 'font-semibold text-purple-800 bg-purple-50/30', iconClass: 'text-purple-500' },
        item:      { label: 'Item Name',   filterKey: 'item',      thClass: 'text-pink-900',   tdClass: 'font-semibold text-pink-800 bg-pink-50/30',   iconClass: 'text-pink-500' },
        date:      { label: 'Date',        filterKey: null,        thClass: 'text-gray-700',   tdClass: 'text-gray-700 font-medium bg-gray-50/50',    iconClass: 'text-gray-400' },
    };

    // Flatten
    let flatRows = flattenHierarchy(principalAllocationData);

    // Apply filters
    flatRows = flatRows.filter(r => {
        if (overviewFilters.bu.length > 0 && !overviewFilters.bu.includes(r.bu)) return false;
        if (overviewFilters.branch.length > 0 && !overviewFilters.branch.includes(r.branch)) return false;
        if (overviewFilters.principal.length > 0 && !overviewFilters.principal.includes(r.principal)) return false;
        if (overviewFilters.brand.length > 0 && !overviewFilters.brand.includes(r.brand)) return false;
        if (overviewFilters.item.length > 0 && !overviewFilters.item.includes(r.item)) return false;
        return true;
    });

    // Build dynamic tree
    const dynamicTree = buildDynamicTree(flatRows, columnOrder);

    // Build flat visible rows from dynamic tree
  const buildVisibleRows = (nodes, levelIdx, parentId, inheritedCells) => {
      const rows = [];
      nodes.forEach(node => {
          const nodeId = parentId ? `${parentId}::${node.key}` : node.key;
          const isExpanded = !!expandedNodes[nodeId];
          const isLastLevel = levelIdx === columnOrder.length - 1;
          const hasChildren = node.children && node.children.length > 0;

          const cells = Array(columnOrder.length).fill(null).map((_, i) => {
              if (i < levelIdx) return { isSkip: true };
              if (i === levelIdx) return { id: nodeId, label: node.label, isExpanded: isExpanded && hasChildren, rowSpan: 1, isLeaf: isLastLevel || !hasChildren };
              return { isPadding: true };
          });

          if (!isExpanded || !hasChildren) {
              // CHANGE HERE: Extract totalCost and totalCtns from the node
              rows.push({ 
                  key: nodeId, 
                  cells, 
                  avgCost: node.avg_cost,
                  totalCost: node.total_cost, 
                  totalCtns: node.total_ctns 
              });
          } else {
              const startIdx = rows.length;
              const childRows = buildVisibleRows(node.children, levelIdx + 1, nodeId, inheritedCells);
              childRows.forEach(r => rows.push(r));
              // Set the rowspan for this node's cell
              rows[startIdx].cells[levelIdx] = { id: nodeId, label: node.label, isExpanded: true, rowSpan: rows.length - startIdx };
          }
      });
      return rows;
  };

    // Sort tree nodes by avgCost if needed
    const sortTree = (nodes) => {
        if (!avgCostSortOrder) return nodes;
        const mod = avgCostSortOrder === 'desc' ? -1 : 1;
        return [...nodes].sort((a, b) => (a.avg_cost - b.avg_cost) * mod).map(n => ({ ...n, children: n.children ? sortTree(n.children) : [] }));
    };

    const sortedTree = sortTree(dynamicTree);
    const visibleRows = buildVisibleRows(sortedTree, 0, '', []);

    // Column reorder drag handlers
    const handleDragStart = (col) => setDraggedCol(col);
    const handleDragOver = (e, col) => { e.preventDefault(); setDragOverCol(col); };
    const handleDrop = (col) => {
        if (!draggedCol || draggedCol === col) { setDraggedCol(null); setDragOverCol(null); return; }
        const newOrder = [...columnOrder];
        const fromIdx = newOrder.indexOf(draggedCol);
        const toIdx = newOrder.indexOf(col);
        newOrder.splice(fromIdx, 1);
        newOrder.splice(toIdx, 0, draggedCol);
        setColumnOrder(newOrder);
        setExpandedNodes({});
        setDraggedCol(null);
        setDragOverCol(null);
    };
    const handleDragEnd = () => { setDraggedCol(null); setDragOverCol(null); };

    // Close (remove) a column from the active hierarchy - its data folds into
    // the remaining columns' totals, both on-screen and in the Excel export.
    const handleCloseColumn = (col) => {
        if (columnOrder.length <= 1) return; // keep at least one column open
        setColumnOrder(prev => prev.filter(c => c !== col));
        setExpandedNodes({});
    };

    // Re-open a previously closed column, appended at the end of the order.
    const handleOpenColumn = (col) => {
        setColumnOrder(prev => prev.includes(col) ? prev : [...prev, col]);
        setExpandedNodes({});
    };

    const closedColumns = DEFAULT_COLUMN_ORDER.filter(col => !columnOrder.includes(col));

    // Helper function to format the display text of selected filters
  const renderFilterValue = (selectedArr) => {
      if (!selectedArr || selectedArr.length === 0) return 'All';
      if (selectedArr.length === 1) return selectedArr[0];
      if (selectedArr.length === 2) return `${selectedArr[0]}, ${selectedArr[1]}`;
      return `${selectedArr[0]}, ${selectedArr[1]} +${selectedArr.length - 2}`;
  };

  const allocationOverviewTable = (
      <div className="mb-10 bg-white border rounded-lg shadow-sm">
          <div className="p-4 border-b bg-gray-50 flex flex-col xl:flex-row justify-between items-start xl:items-center gap-4 rounded-t-lg relative z-50">
              <div className="flex flex-wrap items-center gap-3 w-full">
                  <h2 className="text-xl font-bold text-gray-800 mr-2">Allocation Overview</h2>
                  
                  {/* Date Range Filter */}
                  <div className="flex items-center gap-2 bg-white px-2 py-1.5 border border-gray-300 rounded-lg shadow-sm shrink-0">
                      <input type="date" value={overviewStartDate} onChange={(e) => setOverviewStartDate(e.target.value)} disabled={isPrincipalAllocationLoading} className="border-none bg-transparent text-sm font-bold text-gray-700 focus:ring-0 outline-none cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed" />
                      <span className="text-gray-400">to</span>
                      <input type="date" value={overviewEndDate} onChange={(e) => setOverviewEndDate(e.target.value)} disabled={isPrincipalAllocationLoading} className="border-none bg-transparent text-sm font-bold text-gray-700 focus:ring-0 outline-none cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed" />
                  </div>

                  {/* Column Filters as Dropdowns */}
                  <div className="flex flex-wrap items-center gap-2 xl:border-l xl:pl-3 xl:ml-1 border-gray-300">
                      {['bu','branch','principal','brand','item'].map(colKey => {
                          const opts = filterOptions[colKey] || [];
                          const sel = overviewFilters[colKey] || [];
                          const label = COL_META[colKey]?.label || colKey;
                          return (
                              <div key={colKey} className="relative">
                                  <button onClick={() => setActiveFilterDropdown(activeFilterDropdown === colKey ? null : colKey)} 
                                      className={`flex items-center justify-between gap-2 px-3 py-1 border rounded-lg shadow-sm text-sm transition w-36 ${sel.length > 0 ? 'bg-blue-50 border-blue-300' : 'bg-white border-gray-300 hover:bg-gray-50'}`}>
                                      <div className="flex flex-col items-start overflow-hidden w-full">
                                          <span className="text-[10px] text-gray-500 font-bold uppercase leading-tight">{label}</span>
                                          <span className="text-sm font-bold text-gray-800 truncate w-full text-left" title={sel.length > 0 ? sel.join(', ') : 'All'}>
                                              {renderFilterValue(sel)}
                                          </span>
                                      </div>
                                      <Filter size={14} className={sel.length > 0 ? 'text-blue-600 shrink-0' : 'text-gray-400 shrink-0'} />
                                  </button>
                                  {activeFilterDropdown === colKey && (
                                      <ExcelFilterDropdown columnKey={colKey} options={opts} selectedOptions={sel} 
                                          onApply={(key, vals) => setOverviewFilters(prev => ({ ...prev, [key]: vals }))} 
                                          onClose={() => setActiveFilterDropdown(null)} />
                                  )}
                              </div>
                          );
                      })}
                      
                      {/* Clear All Filters Button */}
                      {(overviewFilters.bu.length > 0 || overviewFilters.branch.length > 0 || overviewFilters.principal.length > 0 || overviewFilters.brand.length > 0 || overviewFilters.item.length > 0) && (
                           <button onClick={() => setOverviewFilters({ bu: [], branch: [], principal: [], brand: [], item: [] })} className="text-sm text-red-500 hover:text-red-700 font-semibold ml-2 underline">
                              Clear Filters
                           </button>
                      )}
                  </div>

                  {/* Column Reorder Toggle */}
                  <button
                      onClick={() => setShowColumnReorder(v => !v)}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-sm font-semibold transition xl:border-l xl:ml-1 xl:pl-3 ${showColumnReorder ? 'bg-indigo-100 border-indigo-300 text-indigo-700' : 'bg-white border-gray-300 text-gray-600 hover:bg-gray-50'}`}
                      title="Reorder columns"
                  >
                      <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>
                      Reorder Columns
                  </button>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                  <button 
                      onClick={handleDownloadAllocationOverviewExcel}
                      disabled={isDownloadingOverview}
                      className="text-sm px-4 py-2 bg-green-100 text-green-700 hover:bg-green-200 rounded-lg font-semibold transition flex items-center gap-2 whitespace-nowrap disabled:opacity-70 disabled:cursor-not-allowed"
                  >
                      <Download size={16} /> {isDownloadingOverview ? 'Downloading...' : 'Download Excel'}
                  </button>
                  <button 
                      onClick={() => fetchPrincipalAllocation(overviewStartDate, overviewEndDate, activeDashboardTab)} 
                      disabled={isPrincipalAllocationLoading}
                      className="text-sm px-4 py-2 bg-blue-100 text-blue-700 hover:bg-blue-200 rounded-lg font-semibold transition disabled:opacity-70 disabled:cursor-not-allowed whitespace-nowrap"
                  >
                      {isPrincipalAllocationLoading ? 'Loading...' : 'Refresh Data'}
                  </button>
              </div>
          </div>

          {/* Column Reorder Panel */}
          {showColumnReorder && (
              <div className="border-b bg-indigo-50 px-4 py-3 flex flex-col gap-3">
                  <div className="flex flex-wrap items-center gap-3">
                      <span className="text-xs font-bold text-indigo-700 uppercase tracking-wide shrink-0">Drag to reorder (open columns):</span>
                      {columnOrder.map(col => (
                          <div
                              key={col}
                              draggable
                              onDragStart={() => handleDragStart(col)}
                              onDragOver={(e) => handleDragOver(e, col)}
                              onDrop={() => handleDrop(col)}
                              onDragEnd={handleDragEnd}
                              className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border-2 cursor-grab active:cursor-grabbing text-sm font-semibold select-none transition
                                  ${dragOverCol === col && draggedCol !== col ? 'border-indigo-500 bg-indigo-200 scale-105' : ''}
                                  ${draggedCol === col ? 'opacity-50 border-dashed border-gray-400 bg-gray-100' : 'border-white bg-white shadow-sm hover:shadow-md hover:border-indigo-300'}
                                  ${COL_META[col]?.thClass || 'text-gray-700'}
                              `}
                          >
                              <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="opacity-50"><circle cx="9" cy="5" r="1"/><circle cx="9" cy="12" r="1"/><circle cx="9" cy="19" r="1"/><circle cx="15" cy="5" r="1"/><circle cx="15" cy="12" r="1"/><circle cx="15" cy="19" r="1"/></svg>
                              {col === 'branch' && activeDashboardTab === 'third_party' ? 'To Location' : (COL_META[col]?.label || col)}
                              <button
                                  onClick={() => handleCloseColumn(col)}
                                  disabled={columnOrder.length <= 1}
                                  title="Close column"
                                  className="text-gray-400 hover:text-red-600 disabled:opacity-30 disabled:cursor-not-allowed ml-1"
                              >
                                  <X size={12} />
                              </button>
                          </div>
                      ))}
                      <button 
                          onClick={() => { setColumnOrder(DEFAULT_COLUMN_ORDER); setExpandedNodes({}); }}
                          className="text-xs text-red-500 hover:text-red-700 font-semibold underline ml-2"
                      >Reset</button>
                  </div>

                  {closedColumns.length > 0 && (
                      <div className="flex flex-wrap items-center gap-2 border-t border-indigo-200 pt-3">
                          <span className="text-xs font-bold text-gray-500 uppercase tracking-wide shrink-0">Closed (click to open):</span>
                          {closedColumns.map(col => (
                              <button
                                  key={col}
                                  onClick={() => handleOpenColumn(col)}
                                  className="flex items-center gap-1.5 px-3 py-1 rounded-lg border-2 border-dashed border-gray-300 bg-white text-gray-400 hover:text-gray-700 hover:border-gray-400 text-sm font-semibold transition"
                              >
                                  <Plus size={12} />
                                  {col === 'branch' && activeDashboardTab === 'third_party' ? 'To Location' : (COL_META[col]?.label || col)}
                              </button>
                          ))}
                      </div>
                  )}
              </div>
          )}
          
          {/* Invisible overlay to close filter dropdowns */}
          {activeFilterDropdown && (
              <div className="fixed inset-0 z-40" onClick={() => setActiveFilterDropdown(null)}></div>
          )}

          <div className="overflow-auto max-h-[550px] relative">
              {principalAllocationData.length === 0 ? (
                  <div className="text-center p-6 text-gray-500 italic">No allocation data available for this date range.</div>
              ) : (
                  <table className="w-full border-collapse text-xs relative">
                      <thead className="bg-gray-100 border-b-2 border-gray-200 sticky top-0 z-10">
                        <tr>
                            {columnOrder.map(col => (
                                <th key={col} className={`px-2 py-2 text-left font-bold border bg-gray-100 align-middle ${COL_META[col]?.thClass || ''} ${col === 'item' ? 'min-w-[150px]' : col === 'date' ? 'w-28' : 'w-28'}`}>
                                    {col === 'branch' && activeDashboardTab === 'third_party' ? 'To Location' : COL_META[col]?.label || col}
                                </th>
                            ))}
                            
                            <th 
                                className="px-2 py-2 text-right font-bold text-gray-700 border bg-gray-100 w-28 align-middle cursor-pointer hover:bg-gray-200 transition select-none"
                                onClick={() => {
                                    if (avgCostSortOrder === null) setAvgCostSortOrder('desc');
                                    else if (avgCostSortOrder === 'desc') setAvgCostSortOrder('asc');
                                    else setAvgCostSortOrder(null);
                                }}
                                title="Click to sort by Avg Cost"
                            >
                                <div className="flex items-center justify-end gap-1">
                                    <span>Avg Cost</span>
                                    <span className="text-gray-400 text-[10px] w-3 text-center">
                                        {avgCostSortOrder === 'asc' ? '▲' : avgCostSortOrder === 'desc' ? '▼' : '⇅'}
                                    </span>
                                </div>
                            </th>
                            <th className="px-2 py-2 text-right font-bold text-gray-700 border bg-gray-100 w-28 align-middle">
                                Total Cartons
                            </th>
                            <th className="px-2 py-2 text-right font-bold text-gray-700 border bg-gray-100 w-32 align-middle">
                                Total Allocated Cost
                            </th>
                        </tr>
                    </thead>
                      <tbody>
                        {visibleRows.map((row) => (
                            <tr key={row.key} className="hover:bg-gray-50 border-b transition-colors">
                                {row.cells.map((cell, colIdx) => {
                                    const col = columnOrder[colIdx];
                                    const meta = COL_META[col] || {};
                                    const isDate = col === 'date';

                                    if (cell.isSkip) return null;
                                    if (cell.isPadding) return <td key={colIdx} className="border px-2 py-1"></td>;

                                    return (
                                        <td
                                            key={colIdx}
                                            rowSpan={cell.rowSpan}
                                            onClick={!isDate && !cell.isLeaf ? () => toggleNode(cell.id) : undefined}
                                            className={`border px-2 py-1 align-top ${meta.tdClass || ''} ${!isDate && !cell.isLeaf ? 'cursor-pointer' : ''} ${col === 'item' ? 'truncate max-w-[150px]' : ''}`}
                                            title={cell.label}
                                        >
                                            <div className={`flex items-start gap-1 whitespace-nowrap mt-0.5 ${isDate ? 'ml-4' : ''}`}>
                                                {!isDate && !cell.isLeaf && (
                                                    cell.isExpanded
                                                        ? <ChevronDown size={14} className={`${meta.iconClass || 'text-gray-400'} shrink-0`} />
                                                        : <ChevronRight size={14} className={`${meta.iconClass || 'text-gray-400'} shrink-0`} />
                                                )}
                                                <span className={col === 'item' ? 'truncate' : ''}>{cell.label}</span>
                                            </div>
                                        </td>
                                    );
                                })}
                                
                                {/* MOVED: Avg Cost cell now comes first */}
                                <td className="border px-2 py-1 text-right font-medium text-gray-600 align-top">
                                    <div className="mt-0.5">{row.avgCost !== null && row.avgCost !== undefined ? formatNumber(row.avgCost) : '-'}</div>
                                </td>

                                {/* MOVED: Cartons and Cost cells now come after Avg Cost */}
                                <td className="border px-2 py-1 text-right font-medium text-gray-600 align-top">
                                    <div className="mt-0.5">{row.totalCtns !== null && row.totalCtns !== undefined ? formatNumber(row.totalCtns) : '-'}</div>
                                </td>
                                <td className="border px-2 py-1 text-right font-medium text-gray-600 align-top">
                                    <div className="mt-0.5">{row.totalCost !== null && row.totalCost !== undefined ? formatNumber(row.totalCost) : '-'}</div>
                                </td>
                                
                            </tr>
                        ))}
                    </tbody>
                  </table>
              )}
          </div>
      </div>
  );

  
    // Filter logic for Excel-style multi-select 
    const filteredComparisonData = costComparisonData.filter(row => {
        if (comparisonFilters.bu.length > 0 && !comparisonFilters.bu.includes(row.bu)) return false;
        if (comparisonFilters.branch.length > 0 && !comparisonFilters.branch.includes(row.branch)) return false;
        if (comparisonFilters.principal.length > 0 && !comparisonFilters.principal.includes(row.principal)) return false;
        if (comparisonFilters.brand.length > 0 && !comparisonFilters.brand.includes(row.brand)) return false;
        if (comparisonFilters.item_code.length > 0 && !comparisonFilters.item_code.includes(row.item_code)) return false;
        if (comparisonFilters.item_name.length > 0 && !comparisonFilters.item_name.includes(row.item_name)) return false;
        return true;
    });
    
    const displayedComparison = filteredComparisonData.slice(0, visibleCounts.comparison);

    return (
      <div className="min-h-screen bg-gray-50 p-6">
        <div className="max-w-7xl mx-auto">
          {notification && <div className={`fixed top-4 right-4 px-6 py-3 rounded-lg shadow-lg text-white z-50 ${getNotificationColor(notification.type)}`}>{notification.message}</div>}
          {renderNavigation()}
          
          <div className="bg-white rounded-lg shadow-md p-6">
            
            <div className="flex flex-col md:flex-row md:items-center justify-between mb-6 pb-4 border-b">
              <h1 className="text-3xl font-bold text-gray-800">Logistics Cost Dashboard</h1>
            </div>

            <div className="flex flex-wrap border-b mb-8 border-gray-200">
                <button
                    className={`py-3 px-6 font-semibold text-lg transition-colors border-b-2 ${
                        activeDashboardTab === 'rate_cart' 
                            ? 'border-blue-600 text-blue-600 bg-blue-50' 
                            : 'border-transparent text-gray-500 hover:text-gray-700 hover:bg-gray-50'
                    }`}
                    onClick={() => setActiveDashboardTab('rate_cart')}
                >
                    Rate Cart (Branch Allocation)
                </button>
                <button
                    className={`py-3 px-6 font-semibold text-lg transition-colors border-b-2 ${
                        activeDashboardTab === 'third_party' 
                            ? 'border-green-600 text-green-600 bg-green-50' 
                            : 'border-transparent text-gray-500 hover:text-gray-700 hover:bg-gray-50'
                    }`}
                    onClick={() => setActiveDashboardTab('third_party')}
                >
                    Third Party (Calculated Cost)
                </button>


                {/* NEW Cost Comparison Tab Button */}
              <button
                  className={`py-3 px-6 font-semibold text-lg transition-colors border-b-2 ${
                      activeDashboardTab === 'cost_comparison' 
                          ? 'border-purple-600 text-purple-600 bg-purple-50' 
                          : 'border-transparent text-gray-500 hover:text-gray-700 hover:bg-gray-50'
                  }`}
                  onClick={() => setActiveDashboardTab('cost_comparison')}
              >
                  Cost Comparison
              </button>
            </div>

            {activeDashboardTab === 'rate_cart' && (
                <div className="animation-fade-in">
                    
                    {allocationOverviewTable}

                    <div className="mb-10 w-full mt-8">
                        <h2 className="text-2xl font-bold text-blue-800 mb-4 border-l-4 border-blue-600 pl-3">Brand Dashboard: 12-Month Trend Analysis (Rate Cart)</h2>
                        
                        <div className={`flex flex-wrap items-end gap-4 ${allocTheme.bg} p-4 rounded-lg border ${allocTheme.border} mb-6`}>
                            <div className="flex flex-col gap-1 w-full md:w-auto flex-1">
                                <label className={`text-sm font-semibold ${allocTheme.text}`}>Month Filter:</label>
                                <div className="flex gap-2">
                                    <input 
                                        type="month"
                                        value={dashboardMonth}
                                        onChange={(e) => {
                                            setDashboardMonth(e.target.value);
                                            fetchCombinedDashboard(e.target.value, dashboardBranch, dashboardToLoc);
                                        }}
                                        className={`p-2 bg-white/80 border ${allocTheme.border} rounded focus:outline-none focus:ring-2 focus:ring-blue-500 w-full`}
                                    />
                                    <button 
                                        onClick={() => {
                                            fetchCombinedDashboard(dashboardMonth, dashboardBranch, dashboardToLoc);
                                            fetchPrincipalAllocation(overviewStartDate, overviewEndDate, activeDashboardTab);
                                        }}
                                        disabled={isDashboardLoading || isPrincipalAllocationLoading} 
                                        className="bg-blue-600 text-white px-4 py-2 rounded transition hover:bg-blue-700 disabled:bg-gray-400 font-semibold disabled:opacity-70 disabled:cursor-not-allowed"
                                    >
                                        Refresh
                                    </button>
                                </div>
                            </div>
                            <div className="flex flex-col gap-1 w-full md:w-auto flex-1">
                                <label className={`text-sm font-semibold ${allocTheme.text}`}>Branch Filter:</label>
                                <select
                                    value={dashboardBranch}
                                    onChange={(e) => {
                                        setDashboardBranch(e.target.value);
                                        fetchCombinedDashboard(dashboardMonth, e.target.value, dashboardToLoc);
                                    }}
                                    className={`p-2 bg-white/80 border ${allocTheme.border} rounded focus:outline-none ${allocTheme.selectText} cursor-pointer w-full`}
                                >
                                    <option value="">All Branches</option>
                                    {dashboardBranches.map(b => (
                                        <option key={b} value={b}>{b}</option>
                                    ))}
                                </select>
                            </div>
                            <div className="flex flex-col gap-1 w-full md:w-auto flex-1">
                                <label className={`text-sm font-semibold ${allocTheme.text}`}>Brand Filter:</label>
                                {allocationData.length > 0 ? (
                                    <select
                                        value={selectedAllocBrand}
                                        onChange={(e) => setSelectedAllocBrand(e.target.value)}
                                        className={`p-2 bg-white/80 border ${allocTheme.border} rounded focus:outline-none font-bold ${allocTheme.selectText} cursor-pointer w-full`}
                                    >
                                        {allocationData.map(r => (
                                            <option key={r.brand} value={r.brand}>{r.brand}</option>
                                        ))}
                                    </select>
                                ) : (
                                    <div className={`p-2 italic bg-white/50 border ${allocTheme.border} rounded ${allocTheme.text} text-sm flex items-center`}>
                                        No data available
                                    </div>
                                )}
                            </div>
                        </div>

                        {isDashboardLoading ? (
                        <div className="text-center p-8 text-gray-500 font-semibold border rounded-lg flex items-center justify-center bg-white">Loading trends...</div>
                        ) : !selectedAllocRow ? (
                        <div className="text-center p-6 text-gray-500 italic border rounded-lg flex items-center justify-center bg-white">No trend data available.</div>
                        ) : (
                        <div className="bg-white border rounded-lg p-6 shadow-sm">
                            {(() => {
                                if (!selectedAllocRow.trend || selectedAllocRow.trend.length === 0) {
                                    return <div className="text-center p-8 text-gray-500">No trend data available for {selectedAllocRow.brand}.</div>;
                                }

                                const maxVal = Math.max(...selectedAllocRow.trend.map(d => d.avg_cost));

                                return (
                                    <div className="w-full">
                                        <div className="flex justify-between items-center mb-8">
                                            <h3 className={`font-bold text-2xl ${allocTheme.text}`}>{selectedAllocRow.brand} Trend</h3>
                                        </div>
                                        
                                        <div className="flex items-end justify-between h-72 w-full gap-2 sm:gap-4 border-b-2 border-gray-200 pb-2 relative px-2">
                                            {selectedAllocRow.trend.map((tData, tIdx) => {
                                                const heightPct = maxVal > 0 ? (tData.avg_cost / maxVal) * 100 : 0;
                                                const isCurrentMonth = tIdx === selectedAllocRow.trend.length - 1;
                                                
                                                let monthAbbr = tData.month;
                                                try {
                                                    const dateObj = new Date(tData.month + "-01T00:00:00");
                                                    monthAbbr = dateObj.toLocaleString('default', { month: 'short', year: '2-digit' });
                                                } catch(e) {}

                                                return (
                                                    <div key={tIdx} className="relative flex flex-col items-center group w-full h-full justify-end cursor-pointer">
                                                        <div className="absolute bottom-full mb-3 hidden group-hover:block z-50 bg-gray-800 text-white p-3 rounded-lg shadow-xl whitespace-nowrap min-w-[140px] text-center border border-gray-600">
                                                            <div className="font-bold text-sm border-b border-gray-600 pb-1 mb-2">{tData.month}</div>
                                                            <div className="text-blue-300 font-bold mb-1">Avg: {formatNumber(tData.avg_cost)} MMK</div>
                                                            <div className="text-gray-300 text-xs mt-2">Total Cost: {formatNumber(tData.total_cost)}</div>
                                                            <div className="text-gray-300 text-xs">Total Ctns: {formatNumber(tData.total_ctns)}</div>
                                                        </div>
                                                        <div 
                                                            className={`w-full max-w-[60px] rounded-t-md transition-all duration-300 ${isCurrentMonth ? allocTheme.barCurrent : allocTheme.barOther}`}
                                                            style={{ height: `${Math.max(heightPct, 5)}%`, minHeight: '6px' }}
                                                        ></div>
                                                        <span className="text-xs sm:text-sm font-medium text-gray-500 absolute -bottom-8 w-full text-center truncate">{monthAbbr}</span>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                        <div className="h-10"></div>
                                    </div>
                                );
                            })()}
                        </div>
                        )}
                    </div>
                </div>
            )}

            {activeDashboardTab === 'third_party' && (
                <div className="animation-fade-in">
                    
                    {allocationOverviewTable}

                    <div className="mb-10 w-full mt-4">
                        <h2 className="text-2xl font-bold text-green-800 mb-4 border-l-4 border-green-600 pl-3">Brand Dashboard: 12-Month Trend Analysis (Third Party)</h2>
                        
                        <div className={`flex flex-wrap items-end gap-4 ${calcTheme.bg} p-4 rounded-lg border ${calcTheme.border} mb-6`}>
                            <div className="flex flex-col gap-1 w-full md:w-auto flex-1">
                                <label className={`text-sm font-semibold ${calcTheme.text}`}>Month Filter:</label>
                                <div className="flex gap-2">
                                    <input 
                                        type="month"
                                        value={dashboardMonth}
                                        onChange={(e) => {
                                            setDashboardMonth(e.target.value);
                                            fetchCombinedDashboard(e.target.value, dashboardBranch, dashboardToLoc);
                                        }}
                                        className={`p-2 bg-white/80 border ${calcTheme.border} rounded focus:outline-none focus:ring-2 focus:ring-green-500 w-full`}
                                    />
                                    <button 
                                        onClick={() => {
                                            fetchCombinedDashboard(dashboardMonth, dashboardBranch, dashboardToLoc);
                                            fetchPrincipalAllocation(overviewStartDate, overviewEndDate, activeDashboardTab);
                                        }}
                                        disabled={isDashboardLoading || isPrincipalAllocationLoading} 
                                        className="bg-green-600 text-white px-4 py-2 rounded transition hover:bg-green-700 disabled:bg-gray-400 font-semibold disabled:opacity-70 disabled:cursor-not-allowed"
                                    >
                                        Refresh
                                    </button>
                                </div>
                            </div>
                            <div className="flex flex-col gap-1 w-full md:w-auto flex-1">
                                <label className={`text-sm font-semibold ${calcTheme.text}`}>To Location Filter:</label>
                                <select
                                    value={dashboardToLoc}
                                    onChange={(e) => {
                                        setDashboardToLoc(e.target.value);
                                        fetchCombinedDashboard(dashboardMonth, dashboardBranch, e.target.value);
                                    }}
                                    className={`p-2 bg-white/80 border ${calcTheme.border} rounded focus:outline-none ${calcTheme.selectText} cursor-pointer w-full`}
                                >
                                    <option value="">All Locations</option>
                                    {dashboardToLocs.map(loc => (
                                        <option key={loc} value={loc}>{loc}</option>
                                    ))}
                                </select>
                            </div>
                            <div className="flex flex-col gap-1 w-full md:w-auto flex-1">
                                <label className={`text-sm font-semibold ${calcTheme.text}`}>Brand Filter:</label>
                                {calculatedData.length > 0 ? (
                                    <select
                                        value={selectedCalcBrand}
                                        onChange={(e) => setSelectedCalcBrand(e.target.value)}
                                        className={`p-2 bg-white/80 border ${calcTheme.border} rounded focus:outline-none font-bold ${calcTheme.selectText} cursor-pointer w-full`}
                                    >
                                        {calculatedData.map(r => (
                                            <option key={r.brand} value={r.brand}>{r.brand}</option>
                                        ))}
                                    </select>
                                ) : (
                                    <div className={`p-2 italic bg-white/50 border ${calcTheme.border} rounded ${calcTheme.text} text-sm flex items-center`}>
                                        No data available
                                    </div>
                                )}
                            </div>
                        </div>

                        {isDashboardLoading ? (
                        <div className="text-center p-8 text-gray-500 font-semibold border rounded-lg flex items-center justify-center bg-white">Loading trends...</div>
                        ) : !selectedCalcRow ? (
                        <div className="text-center p-6 text-gray-500 italic border rounded-lg flex items-center justify-center bg-white">No trend data available.</div>
                        ) : (
                        <div className="bg-white border rounded-lg p-6 shadow-sm">
                            {(() => {
                                if (!selectedCalcRow.trend || selectedCalcRow.trend.length === 0) {
                                    return <div className="text-center p-8 text-gray-500">No trend data available for {selectedCalcRow.brand}.</div>;
                                }

                                const maxVal = Math.max(...selectedCalcRow.trend.map(d => d.avg_cost));

                                return (
                                    <div className="w-full">
                                        <div className="flex justify-between items-center mb-8">
                                            <h3 className={`font-bold text-2xl ${calcTheme.text}`}>{selectedCalcRow.brand} Trend</h3>
                                        </div>
                                        
                                        <div className="flex items-end justify-between h-72 w-full gap-2 sm:gap-4 border-b-2 border-gray-200 pb-2 relative px-2">
                                            {selectedCalcRow.trend.map((tData, tIdx) => {
                                                const heightPct = maxVal > 0 ? (tData.avg_cost / maxVal) * 100 : 0;
                                                const isCurrentMonth = tIdx === selectedCalcRow.trend.length - 1;
                                                
                                                let monthAbbr = tData.month;
                                                try {
                                                    const dateObj = new Date(tData.month + "-01T00:00:00");
                                                    monthAbbr = dateObj.toLocaleString('default', { month: 'short', year: '2-digit' });
                                                } catch(e) {}

                                                return (
                                                    <div key={tIdx} className="relative flex flex-col items-center group w-full h-full justify-end cursor-pointer">
                                                        <div className="absolute bottom-full mb-3 hidden group-hover:block z-50 bg-gray-800 text-white p-3 rounded-lg shadow-xl whitespace-nowrap min-w-[140px] text-center border border-gray-600">
                                                            <div className="font-bold text-sm border-b border-gray-600 pb-1 mb-2">{tData.month}</div>
                                                            <div className="text-green-300 font-bold mb-1">Avg: {formatNumber(tData.avg_cost)} MMK</div>
                                                            <div className="text-gray-300 text-xs mt-2">Total Cost: {formatNumber(tData.total_cost)}</div>
                                                            <div className="text-gray-300 text-xs">Total Ctns: {formatNumber(tData.total_ctns)}</div>
                                                        </div>
                                                        <div 
                                                            className={`w-full max-w-[60px] rounded-t-md transition-all duration-300 ${isCurrentMonth ? calcTheme.barCurrent : calcTheme.barOther}`}
                                                            style={{ height: `${Math.max(heightPct, 5)}%`, minHeight: '6px' }}
                                                        ></div>
                                                        <span className="text-xs sm:text-sm font-medium text-gray-500 absolute -bottom-8 w-full text-center truncate">{monthAbbr}</span>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                        <div className="h-10"></div>
                                    </div>
                                );
                            })()}
                        </div>
                        )}
                    </div>
                </div>
            )}


            {activeDashboardTab === 'cost_comparison' && (
                <div className="animation-fade-in bg-white border rounded-lg shadow-sm mb-10">
                    
                    {/* Top Filter Bar */}
                    <div className="p-4 border-b bg-gray-50 flex flex-col xl:flex-row justify-between items-start xl:items-center gap-4 rounded-t-lg relative z-50">
                        <div className="flex flex-wrap items-center gap-3 w-full">
                            <h2 className="text-xl font-bold text-gray-800 mr-2">Rate Cart vs Calculated Cost</h2>
                            
                            {/* Date Range Selector */}
                            <div className="flex items-center gap-2 bg-white px-2 py-1.5 border border-gray-300 rounded-lg shadow-sm shrink-0">
                                <input type="date" value={comparisonStartDate} onChange={(e) => setComparisonStartDate(e.target.value)} disabled={isComparisonLoading} className="border-none bg-transparent text-sm font-bold text-gray-700 focus:ring-0 outline-none cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed" />
                                <span className="text-gray-400">to</span>
                                <input type="date" value={comparisonEndDate} onChange={(e) => setComparisonEndDate(e.target.value)} disabled={isComparisonLoading} className="border-none bg-transparent text-sm font-bold text-gray-700 focus:ring-0 outline-none cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed" />
                            </div>

                            {/* Excel-Style Dropdown Filters */}
                            <div className="flex flex-wrap items-center gap-2 xl:border-l xl:pl-3 xl:ml-1 border-gray-300">
                                {['bu', 'branch', 'principal', 'brand', 'item_code', 'item_name'].map(colKey => {
                                    const opts = compFilterOptions[colKey] || [];
                                    const sel = comparisonFilters[colKey] || [];
                                    const label = { 
                                        bu: 'BU', branch: 'Branch/To Loc', 
                                        principal: 'Principal', brand: 'Brand', 
                                        item_code: 'Item Code', item_name: 'Item Name' 
                                    }[colKey];
                                    
                                    return (
                                        <div key={colKey} className="relative">
                                            <button onClick={() => setActiveCompFilterDropdown(activeCompFilterDropdown === colKey ? null : colKey)} 
                                                className={`flex items-center justify-between gap-2 px-3 py-1 border rounded-lg shadow-sm text-sm transition w-36 ${sel.length > 0 ? 'bg-purple-50 border-purple-300' : 'bg-white border-gray-300 hover:bg-gray-50'}`}>
                                                <div className="flex flex-col items-start overflow-hidden w-full">
                                                    <span className="text-[10px] text-gray-500 font-bold uppercase leading-tight">{label}</span>
                                                    <span className="text-sm font-bold text-gray-800 truncate w-full text-left" title={sel.length > 0 ? sel.join(', ') : 'All'}>
                                                        {renderFilterValue(sel)}
                                                    </span>
                                                </div>
                                                <Filter size={14} className={sel.length > 0 ? 'text-purple-600 shrink-0' : 'text-gray-400 shrink-0'} />
                                            </button>
                                            
                                            {/* Render the Dropdown Component */}
                                            {activeCompFilterDropdown === colKey && (
                                                <ExcelFilterDropdown 
                                                    columnKey={colKey} 
                                                    options={opts} 
                                                    selectedOptions={sel} 
                                                    onApply={(key, vals) => setComparisonFilters(prev => ({ ...prev, [key]: vals }))} 
                                                    onClose={() => setActiveCompFilterDropdown(null)} 
                                                />
                                            )}
                                        </div>
                                    );
                                })}
                                
                                {/* Clear All Filters Button */}
                                {(comparisonFilters.bu.length > 0 || comparisonFilters.branch.length > 0 || comparisonFilters.principal.length > 0 || comparisonFilters.brand.length > 0 || comparisonFilters.item_code.length > 0 || comparisonFilters.item_name.length > 0) && (
                                    <button onClick={() => setComparisonFilters({ bu: [], branch: [], principal: [], brand: [], item_code: [], item_name: [] })} className="text-sm text-red-500 hover:text-red-700 font-semibold ml-2 underline">
                                        Clear Filters
                                    </button>
                                )}
                            </div>
                        </div>
                        
                        <div className="flex items-center gap-2 shrink-0">
                            <button 
                                onClick={handleDownloadCostComparisonExcel}
                                disabled={isDownloadingComparison}
                                className="text-sm px-4 py-2 bg-green-100 text-green-700 hover:bg-green-200 rounded-lg font-semibold transition flex items-center gap-2 whitespace-nowrap disabled:opacity-70 disabled:cursor-not-allowed"
                            >
                                <Download size={16} /> {isDownloadingComparison ? 'Downloading...' : 'Download Excel'}
                            </button>
                            <button 
                                onClick={() => fetchCostComparison(comparisonStartDate, comparisonEndDate)} 
                                disabled={isComparisonLoading} 
                                className="text-sm px-4 py-2 bg-purple-100 text-purple-700 hover:bg-purple-200 rounded-lg font-semibold transition disabled:opacity-70 disabled:cursor-not-allowed whitespace-nowrap"
                            >
                                {isComparisonLoading ? 'Loading...' : 'Refresh Data'}
                            </button>
                        </div>
                    </div>

                    {/* Invisible overlay to close filter dropdowns when clicking outside */}
                    {activeCompFilterDropdown && (
                        <div className="fixed inset-0 z-40" onClick={() => setActiveCompFilterDropdown(null)}></div>
                    )}

                    {/* Table Area */}
                    <div className="overflow-x-auto relative">
                        <table className="w-full border-collapse">
                            <thead className="bg-gray-100 border-b-2 border-gray-200 sticky top-0 z-10">
                                <tr>
                                    <th className="px-2 py-2 text-left font-bold border bg-gray-100 align-middle text-gray-700">Date</th>
                                    <th className="px-2 py-2 text-left font-bold border bg-gray-100 align-middle text-gray-700">BU</th>
                                    <th className="px-2 py-2 text-left font-bold border bg-gray-100 align-middle text-gray-700">Branch/To Loc</th>
                                    <th className="px-2 py-2 text-left font-bold border bg-gray-100 align-middle text-gray-700">Principal</th>
                                    <th className="px-2 py-2 text-left font-bold border bg-gray-100 align-middle text-gray-700">Brand</th>
                                    <th className="px-2 py-2 text-left font-bold border bg-gray-100 align-middle text-gray-700">Item Code</th>
                                    <th className="px-2 py-2 text-left font-bold border bg-gray-100 align-middle text-gray-700">Item Name</th>
                                    
                                    <th className="px-2 py-2 text-right border font-bold text-blue-700 w-28 align-middle bg-blue-50">Avg Cost <span className="text-xs font-normal">(WH to Customer - PG Logistic)</span></th>
                                    <th className="px-2 py-2 text-right border font-bold text-green-700 w-28 align-middle bg-green-50">Avg Cost <span className="text-xs font-normal">(WH to Branch - Third Party)</span></th>
                                    <th className="px-2 py-2 text-right border font-bold text-purple-700 w-28 align-middle bg-purple-50">Total Avg Cost</th>
                                </tr>
                            </thead>
                            <tbody>
                                {isComparisonLoading ? (
                                    <tr><td colSpan="10" className="text-center p-8 text-gray-500 font-medium">Loading comparison data...</td></tr>
                                ) : displayedComparison.length === 0 ? (
                                    <tr><td colSpan="10" className="text-center p-8 text-gray-500 italic">No data found matching your filters.</td></tr>
                                ) : (
                                    displayedComparison.map((row, idx) => (
                                        <tr key={idx} className="hover:bg-gray-50 text-sm border-b transition-colors">
                                            <td className="border px-2 py-2 whitespace-nowrap text-gray-600 font-medium">{row.date}</td>
                                            <td className="border px-2 py-2 font-bold text-gray-700">{row.bu}</td>
                                            <td className="border px-2 py-2 text-gray-700">{row.branch}</td>
                                            <td className="border px-2 py-2">{row.principal}</td>
                                            <td className="border px-2 py-2">{row.brand}</td>
                                            <td className="border px-2 py-2">{row.item_code}</td>
                                            <td className="border px-2 py-2 max-w-[200px] truncate" title={row.item_name}>{row.item_name}</td>
                                            <td className="border px-2 py-2 text-right text-blue-700 font-medium align-top">
                                                {row.avg_cost_rate_cart !== null ? formatNumber(row.avg_cost_rate_cart) : '-'}
                                            </td>
                                            <td className="border px-2 py-2 text-right text-green-700 font-medium align-top">
                                                {row.avg_cost_calculated !== null ? formatNumber(row.avg_cost_calculated) : '-'}
                                            </td>
                                            <td className="border px-2 py-2 text-right text-purple-700 font-bold bg-purple-50/30 align-top">
                                                {formatNumber(row.total_avg_cost)}
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                    {visibleCounts.comparison < filteredComparisonData.length && (
                        <div className="flex justify-center p-4 border-t">
                            <button onClick={() => loadMore('comparison')} className="px-6 py-2 bg-purple-100 text-purple-700 font-semibold rounded-lg hover:bg-purple-200 transition">
                                Load More ({filteredComparisonData.length - visibleCounts.comparison} remaining)
                            </button>
                        </div>
                    )}
                </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (currentPage === 'roles' && permissions.includes('view_roles')) {
    return (
      <div className="min-h-screen bg-gray-50 p-6">
        <div className="max-w-7xl mx-auto">
          {notification && <div className={`fixed top-4 right-4 px-6 py-3 rounded-lg shadow-lg text-white z-50 ${getNotificationColor(notification.type)}`}>{notification.message}</div>}
          {renderNavigation()}
          <div className="bg-white rounded-lg shadow-md p-6">
            <div className="flex items-center justify-between mb-6">
              <h1 className="text-3xl font-bold text-gray-800">Role Management</h1>
              {permissions.includes('add_role') && <button onClick={() => { setEditingRole(null); setShowRoleModal(true); }} className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition"><Plus size={20} /> Add Role</button>}
            </div>
            <table className="w-full border-collapse border">
              <thead className="bg-gray-100"><tr><th className="border p-3 text-left">Role Name</th><th className="border p-3 text-left">Permissions</th><th className="border p-3 text-center w-32">Actions</th></tr></thead>
              <tbody>{rolesList.map((r, i) => (<tr key={i} className="hover:bg-gray-50"><td className="border p-3 font-semibold text-gray-700">{r.name}</td><td className="border p-3 text-xs text-gray-600"><div className="flex flex-wrap gap-1">{r.permissions.map(p => <span key={p} className="bg-gray-200 px-2 py-1 rounded text-gray-700">{p.replace(/_/g, ' ')}</span>)}</div></td><td className="border p-3 text-center"><div className="flex justify-center gap-2">{permissions.includes('edit_role') && <button onClick={() => { setEditingRole(r); setShowRoleModal(true); }} className="p-2 bg-blue-100 text-blue-600 rounded"><Edit2 size={16} /></button>}{permissions.includes('delete_role') && <button onClick={() => deleteRole(r.name)} disabled={isDeleting} className="p-2 bg-red-100 text-red-600 rounded disabled:opacity-70 disabled:cursor-not-allowed"><Trash2 size={16} /></button>}</div></td></tr>))}</tbody>
            </table>
          </div>
        </div>
        {showRoleModal && <RoleModal role={editingRole} onSave={saveRole} onClose={() => setShowRoleModal(false)} isSaving={isSaving} />}
      </div>
    );
  }

  if (currentPage === 'users' && permissions.includes('view_users')) {
      // 1. Apply the filter logic
      const filteredUsers = usersList.filter(u => {
          const matchUsername = (u.username || '').toLowerCase().includes(userFilters.username.toLowerCase());
          const matchRole = (u.role || '').toLowerCase().includes(userFilters.role.toLowerCase());
          return matchUsername && matchRole;
      });

      return (
        <div className="min-h-screen bg-gray-50 p-6">
            <div className="max-w-7xl mx-auto">
                {notification && <div className={`fixed top-4 right-4 px-6 py-3 rounded-lg shadow-lg text-white z-50 ${getNotificationColor(notification.type)}`}>{notification.message}</div>}
                {renderNavigation()}
                <div className="bg-white rounded-lg shadow-md p-6">
                    <div className="flex items-center justify-between mb-6">
                        <h1 className="text-3xl font-bold text-gray-800">User Management</h1>
                        {permissions.includes('add_user') && <button onClick={() => { setEditingUser(null); setShowUserModal(true); }} className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition"><Plus size={20} /> Add User</button>}
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full border-collapse border text-sm">
                            <thead className="bg-gray-100">
                                <tr>
                                    {/* 2. Update Headers with Inputs */}
                                    <th className="border p-2 text-left">
                                        <div>Username</div>
                                        <input type="text" placeholder="Filter..." className="w-full mt-1 p-1 border rounded text-xs font-normal" value={userFilters.username} onChange={(e) => setUserFilters({...userFilters, username: e.target.value})} />
                                    </th>
                                    <th className="border p-2 text-left">
                                        <div>Role</div>
                                        <input type="text" placeholder="Filter..." className="w-full mt-1 p-1 border rounded text-xs font-normal" value={userFilters.role} onChange={(e) => setUserFilters({...userFilters, role: e.target.value})} />
                                    </th>
                                    <th className="border p-2 text-center w-32 align-top">Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {/* 3. Map over filteredUsers instead of usersList */}
                                {filteredUsers.length === 0 ? (
                                    <tr><td colSpan="3" className="text-center p-4 text-gray-500 italic">No users found matching your filters.</td></tr>
                                ) : (
                                    filteredUsers.map((u, index) => (
                                        <tr key={index} className="hover:bg-gray-50">
                                            <td className="border p-3 font-semibold text-gray-700">{u.username}</td>
                                            <td className="border p-3"><span className="px-2 py-1 rounded text-xs font-bold uppercase bg-blue-100 text-blue-700">{u.role}</span></td>
                                            <td className="border p-3 text-center">
                                                <div className="flex justify-center gap-2">
                                                    {permissions.includes('edit_user') && <button onClick={() => { setEditingUser(u); setShowUserModal(true); }} className="p-2 bg-blue-100 text-blue-600 rounded hover:bg-blue-200"><Edit2 size={16} /></button>}
                                                    {permissions.includes('delete_user') && u.username !== username && (
                                                        <button onClick={() => deleteUser(u)} disabled={isDeleting} className="p-2 bg-red-100 text-red-600 rounded hover:bg-red-200 disabled:opacity-70 disabled:cursor-not-allowed">
                                                            <Trash2 size={16} />
                                                        </button>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
            {showUserModal && <UserModal user={editingUser} onSave={saveUser} onClose={() => setShowUserModal(false)} isSaving={isSaving} />}
            {confirmDialog && <ConfirmDialog message={confirmDialog.message} onConfirm={confirmDialog.onConfirm} onCancel={confirmDialog.onCancel} isDeleting={isDeleting} />}
        </div>
      );
  }


  if (currentPage === 'daily_report' && permissions.includes('view_daily_report')) {
      const filteredDailyReportData = dailyReportData.filter(row => {
        const matchDate = (row.target_date || '').toLowerCase().includes((dailyReportFilters.date_filter || '').toLowerCase());
        const matchBu = (row.bu || '').toLowerCase().includes((dailyReportFilters.bu || '').toLowerCase());
        const matchBranch = (row.branch || '').toLowerCase().includes(dailyReportFilters.branch.toLowerCase());
        const matchItemCode = (row.item_code || '').toLowerCase().includes(dailyReportFilters.item_code.toLowerCase());
        const matchItemName = (row.item_name || '').toLowerCase().includes(dailyReportFilters.item_name.toLowerCase());
        const matchPrincipal = (row.principal || '').toLowerCase().includes(dailyReportFilters.principal.toLowerCase());
        const matchBrand = (row.brand || '').toLowerCase().includes(dailyReportFilters.brand.toLowerCase());
        const matchDriverName = (row.driver_name || '').toLowerCase().includes(dailyReportFilters.driver_name.toLowerCase());
        const matchCtns = String(row.ctns || '').toLowerCase().includes(dailyReportFilters.ctns.toLowerCase());
        
        const displayDriverTotal = row.override_driver_total_ctns != null ? row.override_driver_total_ctns : row.driver_total_ctns;
        const matchDriverTotal = String(displayDriverTotal || '').toLowerCase().includes(dailyReportFilters.driver_total_ctns.toLowerCase());
        
        const matchAdditionalCtns = String(row.override_ctns || '').toLowerCase().includes((dailyReportFilters.override_ctns || '').toLowerCase());
        
        const displayBranchCost = row.override_rate_cart_cost != null ? row.override_rate_cart_cost : row.rate_cart_cost;
        const matchBranchCost = String(displayBranchCost || '').toLowerCase().includes(dailyReportFilters.rate_cart_cost.toLowerCase());
        
        const matchAdditionalAmount = String(row.override_amount || '').toLowerCase().includes(dailyReportFilters.override_amount.toLowerCase());
        const matchCostPerCarton = String(row.cost_per_carton || '').toLowerCase().includes(dailyReportFilters.cost_per_carton.toLowerCase());
        const matchAllocatedCost = String(row.allocated_cost || '').toLowerCase().includes(dailyReportFilters.allocated_cost.toLowerCase());
        const matchCostPerKg = String(row.cost_per_kg || '').toLowerCase().includes((dailyReportFilters.cost_per_kg || '').toLowerCase());
        const matchAllocatedCostWeight = String(row.allocated_cost_weight || '').toLowerCase().includes((dailyReportFilters.allocated_cost_weight || '').toLowerCase());
        const matchSalesAmount = String(row.sales_amount || '').toLowerCase().includes(dailyReportFilters.sales_amount.toLowerCase());

        return matchDate && matchBu && matchBranch && matchItemCode && matchItemName && matchPrincipal && matchBrand && matchDriverName && matchCtns && matchDriverTotal && matchAdditionalCtns && matchBranchCost && matchAdditionalAmount && matchCostPerCarton && matchAllocatedCost && matchCostPerKg && matchAllocatedCostWeight && matchSalesAmount;
      });

      const filteredTownshipReportData = dailyTownshipReportData.filter(row => {
        const matchDate = (row.target_date || '').toLowerCase().includes((townshipFilters.date_filter || '').toLowerCase());
        const matchBranch = (row.branch || '').toLowerCase().includes(townshipFilters.branch.toLowerCase());
        const matchDriver = (row.driver_name || '').toLowerCase().includes(townshipFilters.driver_name.toLowerCase());
        const matchTownship = (row.township || '').toLowerCase().includes(townshipFilters.township.toLowerCase());
        const matchCustomer = (row.customer_code || '').toLowerCase().includes(townshipFilters.customer_code.toLowerCase());
        const matchContactPerson = (row.contact_person || '').toLowerCase().includes(townshipFilters.contact_person.toLowerCase());
        const matchCtns = String(row.ctns || '').toLowerCase().includes(townshipFilters.ctns.toLowerCase());
        
        const displayDriverTotal = row.override_driver_total_ctns != null ? row.override_driver_total_ctns : row.driver_total_ctns;
        const matchDriverTotal = String(displayDriverTotal || '').toLowerCase().includes(townshipFilters.driver_total_ctns.toLowerCase());
        
        const matchAdditionalCtns = String(row.override_ctns || '').toLowerCase().includes((townshipFilters.override_ctns || '').toLowerCase());
        
        const displayBranchCost = row.override_rate_cart_cost != null ? row.override_rate_cart_cost : row.rate_cart_cost;
        const matchBranchCost = String(displayBranchCost || '').toLowerCase().includes(townshipFilters.rate_cart_cost.toLowerCase());
        
        const matchAdditionalAmount = String(row.override_amount || '').toLowerCase().includes(townshipFilters.override_amount.toLowerCase());
        const matchTotalDropPoints = String(row.total_drop_points || '').toLowerCase().includes(townshipFilters.total_drop_points.toLowerCase());
        const matchCostPerDropPoint = String(row.cost_per_drop_point || '').toLowerCase().includes(townshipFilters.cost_per_drop_point.toLowerCase());
        const matchCostPerCarton = String(row.cost_per_carton || '').toLowerCase().includes(townshipFilters.cost_per_carton.toLowerCase());
        const matchAllocatedCost = String(row.allocated_cost || '').toLowerCase().includes(townshipFilters.allocated_cost.toLowerCase());
        const matchCostPerKg = String(row.cost_per_kg || '').toLowerCase().includes((townshipFilters.cost_per_kg || '').toLowerCase());
        const matchAllocatedCostWeight = String(row.allocated_cost_weight || '').toLowerCase().includes((townshipFilters.allocated_cost_weight || '').toLowerCase());
        const matchSalesAmount = String(row.sales_amount || '').toLowerCase().includes(townshipFilters.sales_amount.toLowerCase());
        
        return matchDate && matchBranch && matchDriver && matchTownship && matchCustomer && matchContactPerson && matchCtns && matchDriverTotal && matchAdditionalCtns && matchBranchCost && matchAdditionalAmount && matchTotalDropPoints && matchCostPerDropPoint && matchCostPerCarton && matchAllocatedCost && matchCostPerKg && matchAllocatedCostWeight && matchSalesAmount;
      });

      const filteredAllocation = submittedAllocationData.filter(row => {
          const matchCalcId = String(row.calc_id || '').toLowerCase().includes(allocationFilters.calc_id.toLowerCase());
          const matchDate = (row.submitted_at || '').toLowerCase().includes((allocationFilters.date_filter || '').toLowerCase());
          const matchSinNo = (row.sin_no || '').toLowerCase().includes(allocationFilters.sin_no.toLowerCase());
          const matchGateName = (row.gate_name || '').toLowerCase().includes(allocationFilters.gate_name.toLowerCase());
          const matchRoute = ((row.from_loc || '') + ' ' + (row.to_loc || '')).toLowerCase().includes(allocationFilters.route.toLowerCase());
          const matchChannel = (row.channel || '').toLowerCase().includes((allocationFilters.channel || '').toLowerCase());
          const matchBu = (row.bu || '').toLowerCase().includes(allocationFilters.bu.toLowerCase());
          const matchItemCode = (row.item_code || '').toLowerCase().includes(allocationFilters.item_code.toLowerCase());
          const matchItemName = (row.item_name || '').toLowerCase().includes(allocationFilters.item_name.toLowerCase());
          const matchPrincipal = (row.principal || '').toLowerCase().includes(allocationFilters.principal.toLowerCase());
          const matchBrand = (row.brand || '').toLowerCase().includes(allocationFilters.brand.toLowerCase());
          const matchCtns = String(row.ctns || '').toLowerCase().includes(allocationFilters.ctns.toLowerCase());
          const matchUnitCost = String(row.unit_cost || '').toLowerCase().includes(allocationFilters.unit_cost.toLowerCase());
          const matchTotalCost = String(row.total_cost || '').toLowerCase().includes(allocationFilters.total_cost.toLowerCase());

          return matchCalcId && matchDate && matchSinNo && matchGateName && matchRoute && matchChannel && matchBu && matchItemCode && matchItemName && matchPrincipal && matchBrand && matchCtns && matchUnitCost && matchTotalCost;
      });

      const displayedDailyItem = filteredDailyReportData.slice(0, visibleCounts.dailyItem);
      const displayedDailyTownship = filteredTownshipReportData.slice(0, visibleCounts.dailyTownship);
      const displayedAllocation = filteredAllocation.slice(0, visibleCounts.allocation);

      return (
          <div className="min-h-screen bg-gray-50 p-6">
              <div className="max-w-7xl mx-auto">
                  {notification && <div className={`fixed top-4 right-4 px-6 py-3 rounded-lg shadow-lg text-white z-50 ${getNotificationColor(notification.type)}`}>{notification.message}</div>}
                  {renderNavigation()}
                  <div className="bg-white rounded-lg shadow-md p-6">
                      <div className="flex flex-col md:flex-row items-start md:items-center justify-between mb-6 gap-4 border-b pb-4">
                          <h1 className="text-3xl font-bold text-gray-800">Daily Allocation Report</h1>
                          
                          {activeDailyTab !== 'submitted' ? (
                              <div className="flex flex-col items-end gap-2">
                                  <label className={`flex items-center gap-2 mr-auto md:mr-0 text-sm font-semibold text-gray-700 ${isDailyReportLoading ? 'cursor-not-allowed opacity-70' : 'cursor-pointer'}`}>
                                      <input 
                                          type="checkbox" 
                                          checked={isDateRange} 
                                          onChange={(e) => setIsDateRange(e.target.checked)}
                                          disabled={isDailyReportLoading}
                                          className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500 disabled:cursor-not-allowed"
                                      />
                                      Use Date Range
                                  </label>
                                  
                                  <div className="flex flex-wrap gap-4 items-center">
                                      {!isDateRange ? (
                                          <input 
                                              type="date" 
                                              value={dailyReportDate} 
                                              onChange={(e) => setDailyReportDate(e.target.value)}
                                              disabled={isDailyReportLoading}
                                              className="border p-2 rounded disabled:bg-gray-100 disabled:cursor-not-allowed"
                                          />
                                      ) : (
                                          <div className="flex items-center gap-2">
                                              <input 
                                                  type="date" 
                                                  value={dailyReportStartDate} 
                                                  onChange={(e) => setDailyReportStartDate(e.target.value)}
                                                  disabled={isDailyReportLoading}
                                                  className="border p-2 rounded disabled:bg-gray-100 disabled:cursor-not-allowed"
                                              />
                                              <span className="text-gray-500 font-semibold text-sm">to</span>
                                              <input 
                                                  type="date" 
                                                  value={dailyReportEndDate} 
                                                  onChange={(e) => setDailyReportEndDate(e.target.value)}
                                                  disabled={isDailyReportLoading}
                                                  className="border p-2 rounded disabled:bg-gray-100 disabled:cursor-not-allowed"
                                              />
                                          </div>
                                      )}
                                      
                                      <button 
                                          onClick={() => fetchDailyReport(dailyReportDate, dailyReportStartDate, dailyReportEndDate, isDateRange)} 
                                          disabled={isDailyReportLoading} 
                                          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition disabled:bg-gray-400 disabled:opacity-70 disabled:cursor-not-allowed font-semibold"
                                      >
                                          {isDailyReportLoading ? 'Loading...' : 'Fetch Report'}
                                      </button>

                                      <button 
                                          onClick={() => handleDownloadDailyReportExcel(activeDailyTab)} 
                                          disabled={isDailyReportLoading || isDownloadingDailyReport || (activeDailyTab === 'item' ? dailyReportData.length === 0 : dailyTownshipReportData.length === 0)} 
                                          className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition disabled:bg-gray-400 disabled:opacity-70 disabled:cursor-not-allowed font-semibold"
                                      >
                                          <Download size={18} /> {isDownloadingDailyReport ? 'Downloading...' : 'Download Excel'}
                                      </button>

                                      {permissions.includes('recalculate_daily_report') && (
                                          <button
                                              onClick={() => setShowRecalcModal(true)}
                                              disabled={isDailyReportLoading}
                                              className="flex items-center gap-2 px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 transition disabled:bg-gray-400 disabled:opacity-70 disabled:cursor-not-allowed font-semibold"
                                          >
                                              <Calculator size={18} /> Recalculate
                                          </button>
                                      )}
                                  </div>
                              </div>
                          ) : (
                              <div className="flex flex-col items-end gap-2">
                                  <div className="flex flex-wrap gap-4 items-center">
                                      <div className="flex items-center gap-2">
                                          <input 
                                              type="date" 
                                              value={allocationStartDate} 
                                              onChange={(e) => setAllocationStartDate(e.target.value)}
                                              disabled={isAllocationLoading}
                                              className="border p-2 rounded disabled:bg-gray-100 disabled:cursor-not-allowed"
                                          />
                                          <span className="text-gray-500 font-semibold text-sm">to</span>
                                          <input 
                                              type="date" 
                                              value={allocationEndDate} 
                                              onChange={(e) => setAllocationEndDate(e.target.value)}
                                              disabled={isAllocationLoading}
                                              className="border p-2 rounded disabled:bg-gray-100 disabled:cursor-not-allowed"
                                          />
                                      </div>
                                      <button 
                                          onClick={() => fetchSubmittedAllocation(allocationStartDate, allocationEndDate)} 
                                          disabled={isAllocationLoading} 
                                          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition disabled:bg-gray-400 disabled:opacity-70 disabled:cursor-not-allowed font-semibold"
                                      >
                                          {isAllocationLoading ? 'Loading...' : 'Fetch Report'}
                                      </button>

                                      <button 
                                          onClick={handleDownloadSubmittedAllocationExcel} 
                                          disabled={isAllocationLoading || isDownloadingAllocation || submittedAllocationData.length === 0} 
                                          className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition disabled:bg-gray-400 disabled:opacity-70 disabled:cursor-not-allowed font-semibold"
                                      >
                                          <Download size={18} /> {isDownloadingAllocation ? 'Downloading...' : 'Download Excel'}
                                      </button>
                                  </div>
                              </div>
                          )}
                      </div>

                      {(activeDailyTab === 'item' || activeDailyTab === 'township') && (
                          <div className="bg-white border border-gray-200 rounded-lg shadow-sm p-4 mb-6">
                              <h3 className="text-lg font-bold text-gray-800 mb-3 flex items-center gap-2"><Edit2 size={18} className="text-blue-600"/> Manage Manual Driver Overrides</h3>
                              <form onSubmit={handleOverrideSubmit} className="flex flex-wrap items-end gap-4 mb-4">
                                  <div className="flex-1 min-w-[150px]">
                                      <label className="block text-sm font-semibold mb-1 text-gray-700">Date <span className="text-red-500">*</span></label>
                                      <input type="date" value={overrideDate} onChange={e => setOverrideDate(e.target.value)} className="w-full p-2 border rounded focus:ring-2 focus:ring-blue-500" required />
                                  </div>
                                  <div className="flex-1 min-w-[200px]">
                                      <label className="block text-sm font-semibold mb-1 text-gray-700">Driver Name <span className="text-red-500">*</span></label>
                                      <select value={overrideDriver} onChange={e => setOverrideDriver(e.target.value)} className="w-full p-2 border rounded focus:ring-2 focus:ring-blue-500" required>
                                          <option value="">-- Select Driver --</option>
                                          {overrideDriversList.map(d => <option key={d} value={d}>{d}</option>)}
                                      </select>
                                  </div>
                                  <div className="flex-1 min-w-[150px]">
                                      <label className="block text-sm font-semibold mb-1 text-gray-700">Override Amount {!overrideCtns && <span className="text-red-500">*</span>}</label>
                                      <input type="number" step="any" value={overrideAmount} onChange={e => setOverrideAmount(e.target.value)} className="w-full p-2 border rounded focus:ring-2 focus:ring-blue-500" placeholder="e.g. 5000" required={!overrideCtns} />
                                  </div>
                                  <div className="flex-1 min-w-[150px]">
                                      <label className="block text-sm font-semibold mb-1 text-gray-700">Override Ctns {!overrideAmount && <span className="text-red-500">*</span>}</label>
                                      <input type="number" step="any" value={overrideCtns} onChange={e => setOverrideCtns(e.target.value)} className="w-full p-2 border rounded focus:ring-2 focus:ring-blue-500" placeholder="e.g. 10" required={!overrideAmount} />
                                  </div>
                                  <button type="submit" disabled={isSubmittingOverride || !overrideDate || !overrideDriver || (!overrideAmount && !overrideCtns)} className="bg-blue-600 text-white px-6 py-2 rounded font-semibold hover:bg-blue-700 disabled:opacity-50 transition">
                                      {isSubmittingOverride ? 'Saving...' : 'Save Override'}
                                  </button>
                              </form>

                              {/* NEW: Overrides Table */}
                              {overridesList.length > 0 && (
                                  <div className="mt-4 border-t pt-4">
                                      <h4 className="text-sm font-bold text-gray-700 mb-2">Existing Overrides for {overrideDate}</h4>
                                      <div className="overflow-x-auto border rounded">
                                          <table className="w-full border-collapse text-sm">
                                              <thead className="bg-gray-100">
                                                  <tr>
                                                      <th className="border p-2 text-left">Driver Name</th>
                                                      <th className="border p-2 text-left">Override Amount (MMK)</th>
                                                      <th className="border p-2 text-left">Override Ctns</th>
                                                      <th className="border p-2 text-center w-24">Actions</th>
                                                  </tr>
                                              </thead>
                                              <tbody>
                                                  {overridesList.map(ov => (
                                                      <tr key={ov.id} className="hover:bg-gray-50">
                                                          <td className="border p-2 font-semibold text-gray-700">{ov.driver_name}</td>
                                                          <td className="border p-2 text-blue-600 font-bold">{formatNumber(ov.override_amount)}</td>
                                                          <td className="border p-2 text-green-600 font-bold">{formatNumber(ov.override_ctns)}</td>
                                                          <td className="border p-2 text-center">
                                                              <div className="flex justify-center gap-2">
                                                                  <button type="button" onClick={() => fetchOverrideLogs(ov)} className="p-1 bg-gray-100 text-gray-600 rounded hover:bg-gray-200" title="View Change Logs">
                                                                      <Clock size={14} />
                                                                  </button>
                                                                  <button type="button" onClick={() => handleEditOverride(ov)} disabled={deletingOverrideId === ov.id} className="p-1 bg-blue-100 text-blue-600 rounded hover:bg-blue-200 disabled:opacity-50" title="Edit">
                                                                      <Edit2 size={14} />
                                                                  </button>
                                                                  <button type="button" onClick={() => handleDeleteOverride(ov.id, ov.target_date)} disabled={deletingOverrideId === ov.id} className="p-1 bg-red-100 text-red-600 rounded hover:bg-red-200 disabled:opacity-50 flex items-center justify-center min-w-[22px]" title="Delete">
                                                                      {deletingOverrideId === ov.id ? (
                                                                          <span className="text-[10px] font-bold px-1 animate-pulse">...</span>
                                                                      ) : (
                                                                          <Trash2 size={14} />
                                                                      )}
                                                                  </button>
                                                              </div>
                                                          </td>
                                                      </tr>
                                                  ))}
                                              </tbody>
                                          </table>
                                      </div>
                                  </div>
                              )}
                          </div>
                      )}

                      <div className="flex flex-wrap border-b mb-6 border-gray-200">
                          <button
                              className={`py-3 px-6 font-semibold text-lg transition-colors border-b-2 ${
                                  activeDailyTab === 'item' 
                                      ? 'border-blue-600 text-blue-600 bg-blue-50' 
                                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:bg-gray-50'
                              }`}
                              onClick={() => setActiveDailyTab('item')}
                          >
                              Allocation by Item
                          </button>
                          <button
                              className={`py-3 px-6 font-semibold text-lg transition-colors border-b-2 ${
                                  activeDailyTab === 'township' 
                                      ? 'border-blue-600 text-blue-600 bg-blue-50' 
                                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:bg-gray-50'
                              }`}
                              onClick={() => setActiveDailyTab('township')}
                          >
                              Allocation by Township & Customer
                          </button>
                          <button
                              className={`py-3 px-6 font-semibold text-lg transition-colors border-b-2 ${
                                  activeDailyTab === 'submitted' 
                                      ? 'border-blue-600 text-blue-600 bg-blue-50' 
                                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:bg-gray-50'
                              }`}
                              onClick={() => setActiveDailyTab('submitted')}
                          >
                              Submitted Calculation Report
                          </button>
                      </div>

                      {activeDailyTab === 'item' && (
                          <div className="animation-fade-in">
                              <div className="overflow-x-auto border rounded mb-4">
                                  <table className="w-full border-collapse">
                                      <thead className="bg-gray-100 sticky top-0">
                                        <tr>
                                            <th className="border p-2 text-left">
                                                <div>BU</div>
                                                <input type="text" placeholder="Filter..." className="w-full mt-1 p-1 border rounded text-xs font-normal" value={dailyReportFilters.bu || ''} onChange={(e) => setDailyReportFilters({...dailyReportFilters, bu: e.target.value})} />
                                            </th>
                                            <th className="border p-2 text-left">
                                                <div>Date</div>
                                                <input type="text" placeholder="Filter..." className="w-full mt-1 p-1 border rounded text-xs font-normal" 
                                                value={dailyReportFilters.date_filter || ''} 
                                                onChange={(e) => setDailyReportFilters({...dailyReportFilters, date_filter: e.target.value})} 
                                                />
                                            </th>
                                            <th className="border p-2 text-left">
                                                <div>Branch</div>
                                                <input type="text" placeholder="Filter..." className="w-full mt-1 p-1 border rounded text-xs font-normal" value={dailyReportFilters.branch} onChange={(e) => setDailyReportFilters({...dailyReportFilters, branch: e.target.value})} />
                                            </th>
                                            <th className="border p-2 text-left">
                                                <div>Driver Name</div>
                                                <input type="text" placeholder="Filter..." className="w-full mt-1 p-1 border rounded text-xs font-normal" value={dailyReportFilters.driver_name} onChange={(e) => setDailyReportFilters({...dailyReportFilters, driver_name: e.target.value})} />
                                            </th>
                                            <th className="border p-2 text-left">
                                                <div>Principal</div>
                                                <input type="text" placeholder="Filter..." className="w-full mt-1 p-1 border rounded text-xs font-normal" value={dailyReportFilters.principal} onChange={(e) => setDailyReportFilters({...dailyReportFilters, principal: e.target.value})} />
                                            </th>
                                            <th className="border p-2 text-left">
                                                <div>Brand</div>
                                                <input type="text" placeholder="Filter..." className="w-full mt-1 p-1 border rounded text-xs font-normal" value={dailyReportFilters.brand} onChange={(e) => setDailyReportFilters({...dailyReportFilters, brand: e.target.value})} />
                                            </th>
                                            <th className="border p-2 text-left">
                                                <div>Item Code</div>
                                                <input type="text" placeholder="Filter..." className="w-full mt-1 p-1 border rounded text-xs font-normal" value={dailyReportFilters.item_code} onChange={(e) => setDailyReportFilters({...dailyReportFilters, item_code: e.target.value})} />
                                            </th>
                                            <th className="border p-2 text-left">
                                                <div>Item Name</div>
                                                <input type="text" placeholder="Filter..." className="w-full mt-1 p-1 border rounded text-xs font-normal" value={dailyReportFilters.item_name} onChange={(e) => setDailyReportFilters({...dailyReportFilters, item_name: e.target.value})} />
                                            </th>
                                            <th className="border p-2 text-right">
                                                <div>Cartons</div>
                                                <input type="text" placeholder="Filter..." className="w-full mt-1 p-1 border rounded text-xs font-normal text-left" value={dailyReportFilters.ctns} onChange={(e) => setDailyReportFilters({...dailyReportFilters, ctns: e.target.value})} />
                                            </th>
                                            <th className="border p-2 text-right">
                                                <div>Weight</div>
                                                <input type="text" placeholder="Filter..." className="w-full mt-1 p-1 border rounded text-xs font-normal text-left" value={dailyReportFilters.weight} onChange={(e) => setDailyReportFilters({...dailyReportFilters, weight: e.target.value})} />
                                            </th>
                                            <th className="border p-2 text-right">
                                                <div>Volumetric Weight</div>
                                                <input type="text" placeholder="Filter..." className="w-full mt-1 p-1 border rounded text-xs font-normal text-left" value={dailyReportFilters.volumetric_weight} onChange={(e) => setDailyReportFilters({...dailyReportFilters, volumetric_weight: e.target.value})} />
                                            </th>
                                            <th className="border p-2 text-right">
                                                <div>Driver Total Weight</div>
                                                <input type="text" placeholder="Filter..." className="w-full mt-1 p-1 border rounded text-xs font-normal text-left" value={dailyReportFilters.driver_total_weight} onChange={(e) => setDailyReportFilters({...dailyReportFilters, driver_total_weight: e.target.value})} />
                                            </th>
                                            <th className="border p-2 text-right">
                                                <div>Driver Total Volumetric Weight</div>
                                                <input type="text" placeholder="Filter..." className="w-full mt-1 p-1 border rounded text-xs font-normal text-left" value={dailyReportFilters.driver_total_volumetric_weight} onChange={(e) => setDailyReportFilters({...dailyReportFilters, driver_total_volumetric_weight: e.target.value})} />
                                            </th>
                                            <th className="border p-2 text-right">
                                                <div>Driver Total (Ctns)</div>
                                                <input type="text" placeholder="Filter..." className="w-full mt-1 p-1 border rounded text-xs font-normal text-left" value={dailyReportFilters.driver_total_ctns} onChange={(e) => setDailyReportFilters({...dailyReportFilters, driver_total_ctns: e.target.value})} />
                                            </th>
                                            <th className="border p-2 text-right">
                                                <div>Original Driver Total (Ctns)</div>
                                                <input type="text" disabled className="w-full mt-1 p-1 border rounded text-xs font-normal text-left bg-gray-50 cursor-not-allowed" />
                                            </th>
                                            <th className="border p-2 text-right text-green-700">
                                                <div>Override Ctns</div>
                                                <input type="text" placeholder="Filter..." className="w-full mt-1 p-1 border rounded text-xs font-normal text-left" value={dailyReportFilters.override_ctns || ''} onChange={(e) => setDailyReportFilters({...dailyReportFilters, override_ctns: e.target.value})} />
                                            </th>
                                            <th className="border p-2 text-right">
                                                <div>Total Rate Cart Cost</div>
                                                <input type="text" placeholder="Filter..." className="w-full mt-1 p-1 border rounded text-xs font-normal text-left" value={dailyReportFilters.rate_cart_cost} onChange={(e) => setDailyReportFilters({...dailyReportFilters, rate_cart_cost: e.target.value})} />
                                            </th>
                                            <th className="border p-2 text-right">
                                                <div>Original Rate Cart Cost</div>
                                                <input type="text" disabled className="w-full mt-1 p-1 border rounded text-xs font-normal text-left bg-gray-50 cursor-not-allowed" />
                                            </th>
                                            <th className="border p-2 text-right text-indigo-700">
                                                <div>Override Amount</div>
                                                <input type="text" placeholder="Filter..." className="w-full mt-1 p-1 border rounded text-xs font-normal text-left" value={dailyReportFilters.override_amount} onChange={(e) => setDailyReportFilters({...dailyReportFilters, override_amount: e.target.value})} />
                                            </th>
                                            <th className="border p-2 text-right text-purple-700">
                                                <div>Cost per Carton</div>
                                                <input type="text" placeholder="Filter..." className="w-full mt-1 p-1 border rounded text-xs font-normal text-left" value={dailyReportFilters.cost_per_carton} onChange={(e) => setDailyReportFilters({...dailyReportFilters, cost_per_carton: e.target.value})} />
                                            </th>
                                            <th className="border p-2 text-right text-blue-700">
                                                <div>Allocated Cost (Carton)</div>
                                                <input type="text" placeholder="Filter..." className="w-full mt-1 p-1 border rounded text-xs font-normal text-left" value={dailyReportFilters.allocated_cost} onChange={(e) => setDailyReportFilters({...dailyReportFilters, allocated_cost: e.target.value})} />
                                            </th>
                                            <th className="border p-2 text-right text-purple-700">
                                                <div>Cost per Weight/Volumetric Weight</div>
                                                <input type="text" placeholder="Filter..." className="w-full mt-1 p-1 border rounded text-xs font-normal text-left" value={dailyReportFilters.cost_per_kg || ''} onChange={(e) => setDailyReportFilters({...dailyReportFilters, cost_per_kg: e.target.value})} />
                                            </th>
                                            <th className="border p-2 text-right text-blue-700">
                                                <div>Allocated Cost (Weight/Volumetric Weight)</div>
                                                <input type="text" placeholder="Filter..." className="w-full mt-1 p-1 border rounded text-xs font-normal text-left" value={dailyReportFilters.allocated_cost_weight || ''} onChange={(e) => setDailyReportFilters({...dailyReportFilters, allocated_cost_weight: e.target.value})} />
                                            </th>
                                            <th className="border p-2 text-right text-green-700">
                                                <div>Sales Amount</div>
                                                <input type="text" placeholder="Filter..." className="w-full mt-1 p-1 border rounded text-xs font-normal text-left" value={dailyReportFilters.sales_amount} onChange={(e) => setDailyReportFilters({...dailyReportFilters, sales_amount: e.target.value})} />
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {displayedDailyItem.length === 0 ? (
                                            <tr><td colSpan="19" className="text-center p-6 text-gray-500 italic">No allocation data found for the selected date/range or matching filters.</td></tr>
                                        ) : (
                                            displayedDailyItem.map((row, idx) => (
                                                <tr key={idx} className="hover:bg-gray-50 text-sm">
                                                    <td className="border p-2 font-bold text-gray-700">{row.bu || '-'}</td>
                                                    <td className="border p-2 text-gray-600 whitespace-nowrap">{row.target_date || '-'}</td>
                                                    <td className="border p-2 font-bold text-gray-700">{row.branch}</td>
                                                    <td className="border p-2">{row.driver_name}</td>
                                                    <td className="border p-2">{row.principal}</td>
                                                    <td className="border p-2">{row.brand}</td>
                                                    <td className="border p-2">{row.item_code}</td>
                                                    <td className="border p-2">{row.item_name}</td>
                                                    <td className="border p-2 text-right">{formatNumber(row.ctns)}</td>
                                                    <td className="border p-2 text-right text-indigo-700 font-medium">{formatNumber(row.weight)}</td>
                                                    <td className="border p-2 text-right text-indigo-700 font-medium">{formatNumber(row.volumetric_weight)}</td>
                                                    <td className="border p-2 text-right text-indigo-700 font-medium">{formatNumber(row.driver_total_weight)}</td>
                                                    <td className="border p-2 text-right text-indigo-700 font-medium">{formatNumber(row.driver_total_volumetric_weight)}</td>
                                                    <td className="border p-2 text-right text-gray-500">{formatNumber(row.override_driver_total_ctns != null ? row.override_driver_total_ctns : row.driver_total_ctns)}</td>
                                                    <td className="border p-2 text-right text-gray-500">{formatNumber(row.driver_total_ctns)}</td>
                                                    <td className="border p-2 text-right font-bold text-green-600">{formatNumber(row.override_ctns)}</td>
                                                    <td className="border p-2 text-right text-gray-500">{formatNumber(row.override_rate_cart_cost != null ? row.override_rate_cart_cost : row.rate_cart_cost)}</td>
                                                    <td className="border p-2 text-right text-gray-500">{formatNumber(row.rate_cart_cost)}</td>
                                                    <td className="border p-2 text-right font-bold text-indigo-600">{formatNumber(row.override_amount)}</td>
                                                    <td className="border p-2 text-right font-bold text-purple-600">{formatNumber(row.cost_per_carton)}</td>
                                                    <td className="border p-2 text-right font-bold text-blue-600">{formatNumber(row.allocated_cost)}</td>
                                                    <td className="border p-2 text-right font-bold text-purple-600">{formatNumber(row.cost_per_kg)}</td>
                                                    <td className="border p-2 text-right font-bold text-blue-600">{formatNumber(row.allocated_cost_weight)}</td>
                                                    <td className="border p-2 text-right font-bold text-green-600">{formatNumber(row.sales_amount)}</td>
                                                </tr>
                                            ))
                                        )}
                                    </tbody>
                                  </table>
                              </div>
                              {visibleCounts.dailyItem < filteredDailyReportData.length && (
                                  <div className="flex justify-center mb-6">
                                      <button onClick={() => loadMore('dailyItem')} className="px-6 py-2 bg-blue-100 text-blue-700 font-semibold rounded-lg hover:bg-blue-200 transition">
                                          Load More ({filteredDailyReportData.length - visibleCounts.dailyItem} remaining)
                                      </button>
                                  </div>
                              )}
                          </div>
                      )}

                      {activeDailyTab === 'township' && (
                          <div className="animation-fade-in">
                              <div className="overflow-x-auto border rounded mb-4">
                                  <table className="w-full border-collapse">
                                      <thead className="bg-gray-100 sticky top-0">
                                        <tr>
                                            <th className="border p-2 text-left">
                                                <div>Branch</div>
                                                <input type="text" placeholder="Filter..." className="w-full mt-1 p-1 border rounded text-xs font-normal" value={townshipFilters.branch} onChange={(e) => setTownshipFilters({...townshipFilters, branch: e.target.value})} />
                                            </th>
                                            <th className="border p-2 text-left">
                                                <div>Date</div>
                                                <input type="text" placeholder="Filter..." className="w-full mt-1 p-1 border rounded text-xs font-normal" 
                                                value={townshipFilters.date_filter || ''} 
                                                onChange={(e) => setTownshipFilters({...townshipFilters, date_filter: e.target.value})} 
                                                />
                                            </th>
                                            <th className="border p-2 text-left">
                                                <div>Driver Name</div>
                                                <input type="text" placeholder="Filter..." className="w-full mt-1 p-1 border rounded text-xs font-normal" value={townshipFilters.driver_name} onChange={(e) => setTownshipFilters({...townshipFilters, driver_name: e.target.value})} />
                                            </th>
                                            <th className="border p-2 text-left">
                                                <div>Township</div>
                                                <input type="text" placeholder="Filter..." className="w-full mt-1 p-1 border rounded text-xs font-normal" value={townshipFilters.township} onChange={(e) => setTownshipFilters({...townshipFilters, township: e.target.value})} />
                                            </th>
                                            <th className="border p-2 text-left">
                                                <div>Customer Code</div>
                                                <input type="text" placeholder="Filter..." className="w-full mt-1 p-1 border rounded text-xs font-normal" value={townshipFilters.customer_code} onChange={(e) => setTownshipFilters({...townshipFilters, customer_code: e.target.value})} />
                                            </th>
                                            <th className="border p-2 text-left">
                                                <div>Contact Person</div>
                                                <input type="text" placeholder="Filter..." className="w-full mt-1 p-1 border rounded text-xs font-normal" value={townshipFilters.contact_person} onChange={(e) => setTownshipFilters({...townshipFilters, contact_person: e.target.value})} />
                                            </th>
                                            <th className="border p-2 text-right">
                                                <div>Customer Total (Ctns)</div>
                                                <input type="text" placeholder="Filter..." className="w-full mt-1 p-1 border rounded text-xs font-normal text-left" value={townshipFilters.ctns} onChange={(e) => setTownshipFilters({...townshipFilters, ctns: e.target.value})} />
                                            </th>
                                            <th className="border p-2 text-right">
                                                <div>Customer Total Weight</div>
                                                <input type="text" placeholder="Filter..." className="w-full mt-1 p-1 border rounded text-xs font-normal text-left" value={townshipFilters.weight} onChange={(e) => setTownshipFilters({...townshipFilters, weight: e.target.value})} />
                                            </th>
                                            <th className="border p-2 text-right">
                                                <div>Customer Total Volumetric Weight</div>
                                                <input type="text" placeholder="Filter..." className="w-full mt-1 p-1 border rounded text-xs font-normal text-left" value={townshipFilters.volumetric_weight} onChange={(e) => setTownshipFilters({...townshipFilters, volumetric_weight: e.target.value})} />
                                            </th>
                                            <th className="border p-2 text-right">
                                                <div>Driver Total Weight</div>
                                                <input type="text" placeholder="Filter..." className="w-full mt-1 p-1 border rounded text-xs font-normal text-left" value={townshipFilters.driver_total_weight} onChange={(e) => setTownshipFilters({...townshipFilters, driver_total_weight: e.target.value})} />
                                            </th>
                                            <th className="border p-2 text-right">
                                                <div>Driver Total Volumetric Weight</div>
                                                <input type="text" placeholder="Filter..." className="w-full mt-1 p-1 border rounded text-xs font-normal text-left" value={townshipFilters.driver_total_volumetric_weight} onChange={(e) => setTownshipFilters({...townshipFilters, driver_total_volumetric_weight: e.target.value})} />
                                            </th>
                                            <th className="border p-2 text-right">
                                                <div>Driver Total (Ctns)</div>
                                                <input type="text" placeholder="Filter..." className="w-full mt-1 p-1 border rounded text-xs font-normal text-left" value={townshipFilters.driver_total_ctns} onChange={(e) => setTownshipFilters({...townshipFilters, driver_total_ctns: e.target.value})} />
                                            </th>
                                            <th className="border p-2 text-right">
                                                <div>Original Driver Total (Ctns)</div>
                                                <input type="text" disabled className="w-full mt-1 p-1 border rounded text-xs font-normal text-left bg-gray-50 cursor-not-allowed" />
                                            </th>
                                            <th className="border p-2 text-right text-green-700">
                                                <div>Override Ctns</div>
                                                <input type="text" placeholder="Filter..." className="w-full mt-1 p-1 border rounded text-xs font-normal text-left" value={townshipFilters.override_ctns || ''} onChange={(e) => setTownshipFilters({...townshipFilters, override_ctns: e.target.value})} />
                                            </th>
                                            <th className="border p-2 text-right">
                                                <div>Total Rate Cart Cost</div>
                                                <input type="text" placeholder="Filter..." className="w-full mt-1 p-1 border rounded text-xs font-normal text-left" value={townshipFilters.rate_cart_cost} onChange={(e) => setTownshipFilters({...townshipFilters, rate_cart_cost: e.target.value})} />
                                            </th>
                                            <th className="border p-2 text-right">
                                                <div>Original Rate Cart Cost</div>
                                                <input type="text" disabled className="w-full mt-1 p-1 border rounded text-xs font-normal text-left bg-gray-50 cursor-not-allowed" />
                                            </th>
                                            <th className="border p-2 text-right text-indigo-700">
                                                <div>Override Amount</div>
                                                <input type="text" placeholder="Filter..." className="w-full mt-1 p-1 border rounded text-xs font-normal text-left" value={townshipFilters.override_amount} onChange={(e) => setTownshipFilters({...townshipFilters, override_amount: e.target.value})} />
                                            </th>
                                            <th className="border p-2 text-right">
                                                <div>Total Drop Points</div>
                                                <input type="text" placeholder="Filter..." className="w-full mt-1 p-1 border rounded text-xs font-normal text-left" value={townshipFilters.total_drop_points} onChange={(e) => setTownshipFilters({...townshipFilters, total_drop_points: e.target.value})} />
                                            </th>
                                            <th className="border p-2 text-right text-orange-700">
                                                <div>Cost per Drop Point</div>
                                                <input type="text" placeholder="Filter..." className="w-full mt-1 p-1 border rounded text-xs font-normal text-left" value={townshipFilters.cost_per_drop_point} onChange={(e) => setTownshipFilters({...townshipFilters, cost_per_drop_point: e.target.value})} />
                                            </th>
                                            <th className="border p-2 text-right text-purple-700">
                                                <div>Cost per Carton</div>
                                                <input type="text" placeholder="Filter..." className="w-full mt-1 p-1 border rounded text-xs font-normal text-left" value={townshipFilters.cost_per_carton} onChange={(e) => setTownshipFilters({...townshipFilters, cost_per_carton: e.target.value})} />
                                            </th>
                                            <th className="border p-2 text-right text-blue-700">
                                                <div>Allocated Cost (Carton)</div>
                                                <input type="text" placeholder="Filter..." className="w-full mt-1 p-1 border rounded text-xs font-normal text-left" value={townshipFilters.allocated_cost} onChange={(e) => setTownshipFilters({...townshipFilters, allocated_cost: e.target.value})} />
                                            </th>
                                            <th className="border p-2 text-right text-purple-700">
                                                <div>Cost per Weight/Volumetric Weight</div>
                                                <input type="text" placeholder="Filter..." className="w-full mt-1 p-1 border rounded text-xs font-normal text-left" value={townshipFilters.cost_per_kg || ''} onChange={(e) => setTownshipFilters({...townshipFilters, cost_per_kg: e.target.value})} />
                                            </th>
                                            <th className="border p-2 text-right text-blue-700">
                                                <div>Allocated Cost (Weight/Volumetric Weight)</div>
                                                <input type="text" placeholder="Filter..." className="w-full mt-1 p-1 border rounded text-xs font-normal text-left" value={townshipFilters.allocated_cost_weight || ''} onChange={(e) => setTownshipFilters({...townshipFilters, allocated_cost_weight: e.target.value})} />
                                            </th>
                                            <th className="border p-2 text-right text-green-700">
                                                <div>Sales Amount</div>
                                                <input type="text" placeholder="Filter..." className="w-full mt-1 p-1 border rounded text-xs font-normal text-left" value={townshipFilters.sales_amount} onChange={(e) => setTownshipFilters({...townshipFilters, sales_amount: e.target.value})} />
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {displayedDailyTownship.length === 0 ? (
                                            <tr><td colSpan="19" className="text-center p-6 text-gray-500 italic">No allocation data found matching filters.</td></tr>
                                        ) : (
                                            displayedDailyTownship.map((row, idx) => (
                                                <tr key={idx} className="hover:bg-gray-50 text-sm">
                                                    <td className="border p-2 font-bold text-gray-700">{row.branch}</td>
                                                    <td className="border p-2 text-gray-600 whitespace-nowrap">{row.target_date || '-'}</td>
                                                    <td className="border p-2">{row.driver_name}</td>
                                                    <td className="border p-2">{row.township}</td>
                                                    <td className="border p-2">{row.customer_code}</td>
                                                    <td className="border p-2">{row.contact_person}</td>
                                                    <td className="border p-2 text-right">{formatNumber(row.ctns)}</td>
                                                    <td className="border p-2 text-right text-indigo-700 font-medium">{formatNumber(row.weight)}</td>
                                                    <td className="border p-2 text-right text-indigo-700 font-medium">{formatNumber(row.volumetric_weight)}</td>
                                                    <td className="border p-2 text-right text-indigo-700 font-medium">{formatNumber(row.driver_total_weight)}</td>
                                                    <td className="border p-2 text-right text-indigo-700 font-medium">{formatNumber(row.driver_total_volumetric_weight)}</td>
                                                    <td className="border p-2 text-right text-gray-500">{formatNumber(row.override_driver_total_ctns != null ? row.override_driver_total_ctns : row.driver_total_ctns)}</td>
                                                    <td className="border p-2 text-right text-gray-500">{formatNumber(row.driver_total_ctns)}</td>
                                                    <td className="border p-2 text-right font-bold text-green-600">{formatNumber(row.override_ctns)}</td>
                                                    <td className="border p-2 text-right text-gray-500">{formatNumber(row.override_rate_cart_cost != null ? row.override_rate_cart_cost : row.rate_cart_cost)}</td>
                                                    <td className="border p-2 text-right text-gray-500">{formatNumber(row.rate_cart_cost)}</td>
                                                    <td className="border p-2 text-right font-bold text-indigo-600">{formatNumber(row.override_amount)}</td>
                                                    <td className="border p-2 text-right text-gray-500">{formatNumber(row.total_drop_points)}</td>
                                                    <td className="border p-2 text-right font-bold text-orange-600">{formatNumber(row.cost_per_drop_point)}</td>
                                                    <td className="border p-2 text-right font-bold text-purple-600">{formatNumber(row.cost_per_carton)}</td>
                                                    <td className="border p-2 text-right font-bold text-blue-600">{formatNumber(row.allocated_cost)}</td>
                                                    <td className="border p-2 text-right font-bold text-purple-600">{formatNumber(row.cost_per_kg)}</td>
                                                    <td className="border p-2 text-right font-bold text-blue-600">{formatNumber(row.allocated_cost_weight)}</td>
                                                    <td className="border p-2 text-right font-bold text-green-600">{formatNumber(row.sales_amount)}</td>
                                                </tr>
                                            ))
                                        )}
                                    </tbody>
                                  </table>
                              </div>
                              {visibleCounts.dailyTownship < filteredTownshipReportData.length && (
                                  <div className="flex justify-center mb-6">
                                      <button onClick={() => loadMore('dailyTownship')} className="px-6 py-2 bg-blue-100 text-blue-700 font-semibold rounded-lg hover:bg-blue-200 transition">
                                          Load More ({filteredTownshipReportData.length - visibleCounts.dailyTownship} remaining)
                                      </button>
                                  </div>
                              )}
                          </div>
                      )}

                      {activeDailyTab === 'submitted' && (
                          <div className="animation-fade-in">
                              <div className="overflow-x-auto border rounded mb-4">
                                  <table className="w-full border-collapse">
                                      <thead className="bg-gray-100 sticky top-0">
                                          <tr>
                                              <th className="border p-2 text-left">
                                                  <div>Calc ID</div>
                                                  <input type="text" placeholder="Filter..." className="w-full mt-1 p-1 border rounded text-xs font-normal" value={allocationFilters.calc_id} onChange={(e) => setAllocationFilters({...allocationFilters, calc_id: e.target.value})} />
                                              </th>
                                              <th className="border p-2 text-left">
                                                  <div>Date</div>
                                                  <input type="text" placeholder="Filter..." className="w-full mt-1 p-1 border rounded text-xs font-normal" value={allocationFilters.date_filter || ''} onChange={(e) => setAllocationFilters({...allocationFilters, date_filter: e.target.value})} />
                                              </th>
                                              <th className="border p-2 text-left">
                                                  <div>SIN No</div>
                                                  <input type="text" placeholder="Filter..." className="w-full mt-1 p-1 border rounded text-xs font-normal" value={allocationFilters.sin_no} onChange={(e) => setAllocationFilters({...allocationFilters, sin_no: e.target.value})} />
                                              </th>
                                              <th className="border p-2 text-left">
                                                  <div>Gate Name</div>
                                                  <input type="text" placeholder="Filter..." className="w-full mt-1 p-1 border rounded text-xs font-normal" value={allocationFilters.gate_name} onChange={(e) => setAllocationFilters({...allocationFilters, gate_name: e.target.value})} />
                                              </th>
                                              <th className="border p-2 text-left">
                                                  <div>Route (From &rarr; To)</div>
                                                  <input type="text" placeholder="Filter..." className="w-full mt-1 p-1 border rounded text-xs font-normal" value={allocationFilters.route} onChange={(e) => setAllocationFilters({...allocationFilters, route: e.target.value})} />
                                              </th>
                                              <th className="border p-2 text-left">
                                                  <div>Channel</div>
                                                  <input type="text" placeholder="Filter..." className="w-full mt-1 p-1 border rounded text-xs font-normal" value={allocationFilters.channel || ''} onChange={(e) => setAllocationFilters({...allocationFilters, channel: e.target.value})} />
                                              </th>
                                              <th className="border p-2 text-left">
                                                  <div>BU</div>
                                                  <input type="text" placeholder="Filter..." className="w-full mt-1 p-1 border rounded text-xs font-normal" value={allocationFilters.bu} onChange={(e) => setAllocationFilters({...allocationFilters, bu: e.target.value})} />
                                              </th>
                                              <th className="border p-2 text-left">
                                                  <div>Item Code</div>
                                                  <input type="text" placeholder="Filter..." className="w-full mt-1 p-1 border rounded text-xs font-normal" value={allocationFilters.item_code} onChange={(e) => setAllocationFilters({...allocationFilters, item_code: e.target.value})} />
                                              </th>
                                              <th className="border p-2 text-left">
                                                  <div>Item Name</div>
                                                  <input type="text" placeholder="Filter..." className="w-full mt-1 p-1 border rounded text-xs font-normal" value={allocationFilters.item_name} onChange={(e) => setAllocationFilters({...allocationFilters, item_name: e.target.value})} />
                                              </th>
                                              <th className="border p-2 text-left">
                                                  <div>Principal</div>
                                                  <input type="text" placeholder="Filter..." className="w-full mt-1 p-1 border rounded text-xs font-normal" value={allocationFilters.principal} onChange={(e) => setAllocationFilters({...allocationFilters, principal: e.target.value})} />
                                              </th>
                                              <th className="border p-2 text-left">
                                                  <div>Brand</div>
                                                  <input type="text" placeholder="Filter..." className="w-full mt-1 p-1 border rounded text-xs font-normal" value={allocationFilters.brand} onChange={(e) => setAllocationFilters({...allocationFilters, brand: e.target.value})} />
                                              </th>
                                              <th className="border p-2 text-right">
                                                  <div>Cartons</div>
                                                  <input type="text" placeholder="Filter..." className="w-full mt-1 p-1 border rounded text-xs font-normal text-left" value={allocationFilters.ctns} onChange={(e) => setAllocationFilters({...allocationFilters, ctns: e.target.value})} />
                                              </th>
                                              <th className="border p-2 text-right text-purple-700">
                                                  <div>Cost per Carton</div>
                                                  <input type="text" placeholder="Filter..." className="w-full mt-1 p-1 border rounded text-xs font-normal text-left" value={allocationFilters.unit_cost} onChange={(e) => setAllocationFilters({...allocationFilters, unit_cost: e.target.value})} />
                                              </th>
                                              <th className="border p-2 text-right text-blue-700">
                                                  <div>Allocated Cost (Carton)</div>
                                                  <input type="text" placeholder="Filter..." className="w-full mt-1 p-1 border rounded text-xs font-normal text-left" value={allocationFilters.total_cost} onChange={(e) => setAllocationFilters({...allocationFilters, total_cost: e.target.value})} />
                                              </th>
                                          </tr>
                                      </thead>
                                      <tbody>
                                          {isAllocationLoading ? (
                                              <tr><td colSpan="13" className="text-center p-8 text-gray-500 font-medium">Loading allocation data...</td></tr>
                                          ) : displayedAllocation.length === 0 ? (
                                              <tr><td colSpan="13" className="text-center p-8 text-gray-500 italic">No allocation data found matching filters.</td></tr>
                                          ) : (
                                              displayedAllocation.map((row, idx) => (
                                                  <tr key={idx} className="hover:bg-gray-50 text-sm">
                                                      <td className="border p-2 whitespace-nowrap text-gray-600 font-bold">#{row.calc_id}</td>
                                                      <td className="border p-2 text-gray-600 whitespace-nowrap">{row.submitted_at ? row.submitted_at.substring(0, 10) : '-'}</td>
                                                      <td className="border p-2 font-semibold">{row.sin_no}</td>
                                                      <td className="border p-2 text-gray-700">{row.gate_name}</td>
                                                      <td className="border p-2 text-gray-500">{row.from_loc} &rarr; {row.to_loc}</td>
                                                      <td className="border p-2 text-gray-700">{row.channel || '-'}</td>
                                                      <td className="border p-2 font-bold text-gray-700">{row.bu}</td>
                                                      <td className="border p-2">{row.item_code}</td>
                                                      <td className="border p-2 max-w-[200px] truncate" title={row.item_name}>{row.item_name}</td>
                                                      <td className="border p-2">{row.principal}</td>
                                                      <td className="border p-2">{row.brand}</td>
                                                      <td className="border p-2 text-right">{formatNumber(row.ctns)}</td>
                                                      <td className="border p-2 text-right text-purple-700 font-bold">{formatNumber(row.unit_cost)}</td>
                                                      <td className="border p-2 text-right text-blue-700 font-bold">{formatNumber(row.total_cost)}</td>
                                                  </tr>
                                              ))
                                          )}
                                      </tbody>
                                  </table>
                              </div>
                              {visibleCounts.allocation < filteredAllocation.length && (
                                  <div className="flex justify-center mb-6">
                                      <button onClick={() => loadMore('allocation')} className="px-6 py-2 bg-blue-100 text-blue-700 font-semibold rounded-lg hover:bg-blue-200 transition">
                                          Load More ({filteredAllocation.length - visibleCounts.allocation} remaining)
                                      </button>
                                  </div>
                              )}
                          </div>
                      )}
                  </div>
              </div>
              {showOverrideLogModal && <LogTableModal logs={overrideLogsData} title={currentLogOverrideName} onClose={() => setShowOverrideLogModal(false)} />}
              {showRecalcModal && permissions.includes('recalculate_daily_report') && (
                  <RecalculateDailyReportModal
                      authFetch={authFetch}
                      getErrorMessage={getErrorMessage}
                      defaultStart={isDateRange ? dailyReportStartDate : dailyReportDate}
                      defaultEnd={isDateRange ? dailyReportEndDate : dailyReportDate}
                      onClose={() => setShowRecalcModal(false)}
                      onFinished={async (data) => {
                          await fetchDailyReport(dailyReportDate, dailyReportStartDate, dailyReportEndDate, isDateRange);
                          showNotification(
                              `Recalculation finished: ${data.saved} day(s) saved${data.failed ? `, ${data.failed} failed` : ''}. Report reloaded.`,
                              data.failed ? 'error' : 'success'
                          );
                      }}
                  />
              )}
          </div>
      );
  }

  if (currentPage === 'references' && permissions.includes('view_references')) {
      return (
        <div className="min-h-screen bg-gray-50 p-6">
            <div className="max-w-7xl mx-auto">
                {notification && <div className={`fixed top-4 right-4 px-6 py-3 rounded-lg shadow-lg text-white z-50 ${getNotificationColor(notification.type)}`}>{notification.message}</div>}
                {renderNavigation()}
                <h1 className="text-3xl font-bold text-gray-800 mb-6">Manage Reference Data</h1>
                
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
                    
                    <div className="bg-white rounded-lg shadow-md p-6">
                        <h2 className="text-xl font-bold mb-4 text-blue-700">Gate Locations</h2>
                        {permissions.includes('add_reference') && (
                            <div className="flex gap-2 mb-4">
                                <input disabled={isSaving} type="text" placeholder="New Location..." className="border p-2 rounded flex-1" id="new-loc" />
                                <button disabled={isSaving} onClick={() => { addReference('locations', document.getElementById('new-loc').value); document.getElementById('new-loc').value = ''; }} className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700 disabled:opacity-70 disabled:cursor-not-allowed">Add</button>
                            </div>
                        )}
                        <div className="border rounded max-h-96 overflow-y-auto">
                            {refLocations.map((loc) => (
                                <div key={loc.id} className="flex justify-between items-center p-3 border-b last:border-0 hover:bg-gray-50">
                                    {editingRef.type === 'locations' && editingRef.id === loc.id ? (
                                        <div className="flex gap-2 w-full">
                                            <input type="text" value={editingRef.newValue} onChange={e => setEditingRef({...editingRef, newValue: e.target.value})} className="border p-1 rounded flex-1 text-sm" />
                                            <button onClick={() => editReference('locations', loc.id, loc.name, editingRef.newValue)} className="text-green-600 hover:text-green-800"><CheckCircle size={18} /></button>
                                            <button onClick={() => setEditingRef({ type: null, id: null, originalValue: '', newValue: '' })} className="text-gray-500 hover:text-gray-700"><X size={18} /></button>
                                        </div>
                                    ) : (
                                        <>
                                            <span>{loc.name}</span>
                                            <div className="flex gap-2">
                                                {permissions.includes('edit_reference') && <button disabled={isDeleting || isSaving} onClick={() => setEditingRef({ type: 'locations', id: loc.id, originalValue: loc.name, newValue: loc.name })} className="text-blue-500 hover:text-blue-700"><Edit2 size={16} /></button>}
                                                {permissions.includes('delete_reference') && <button disabled={isDeleting || isSaving} onClick={() => deleteReference('locations', loc.id, loc.name)} className="text-red-500 hover:text-red-700"><X size={18} /></button>}
                                            </div>
                                        </>
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="bg-white rounded-lg shadow-md p-6">
                        <h2 className="text-xl font-bold mb-4 text-emerald-700">Rate Cart Locations</h2>
                        {permissions.includes('add_reference') && (
                            <div className="flex gap-2 mb-4">
                                <input disabled={isSaving} type="text" placeholder="New Location..." className="border p-2 rounded flex-1" id="new-rc-loc" />
                                <button disabled={isSaving} onClick={() => { addReference('rate-cart-locations', document.getElementById('new-rc-loc').value); document.getElementById('new-rc-loc').value = ''; }} className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700 disabled:opacity-70 disabled:cursor-not-allowed">Add</button>
                            </div>
                        )}
                        <div className="border rounded max-h-96 overflow-y-auto">
                            {refRateCartLocations.map((loc) => (
                                <div key={loc.id} className="flex justify-between items-center p-3 border-b last:border-0 hover:bg-gray-50">
                                    {editingRef.type === 'rate-cart-locations' && editingRef.id === loc.id ? (
                                        <div className="flex gap-2 w-full">
                                            <input type="text" value={editingRef.newValue} onChange={e => setEditingRef({...editingRef, newValue: e.target.value})} className="border p-1 rounded flex-1 text-sm" />
                                            <button onClick={() => editReference('rate-cart-locations', loc.id, loc.name, editingRef.newValue)} className="text-green-600 hover:text-green-800"><CheckCircle size={18} /></button>
                                            <button onClick={() => setEditingRef({ type: null, id: null, originalValue: '', newValue: '' })} className="text-gray-500 hover:text-gray-700"><X size={18} /></button>
                                        </div>
                                    ) : (
                                        <>
                                            <span>{loc.name}</span>
                                            <div className="flex gap-2">
                                                {permissions.includes('edit_reference') && <button disabled={isDeleting || isSaving} onClick={() => setEditingRef({ type: 'rate-cart-locations', id: loc.id, originalValue: loc.name, newValue: loc.name })} className="text-blue-500 hover:text-blue-700"><Edit2 size={16} /></button>}
                                                {permissions.includes('delete_reference') && <button disabled={isDeleting || isSaving} onClick={() => deleteReference('rate-cart-locations', loc.id, loc.name)} className="text-red-500 hover:text-red-700"><X size={18} /></button>}
                                            </div>
                                        </>
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="bg-white rounded-lg shadow-md p-6">
                        <h2 className="text-xl font-bold mb-4 text-indigo-700">Way Bill SD/Branch Names</h2>
                        <p className="text-sm text-gray-500 mb-4">Choices for "SD/Branch Name" on the Way Bill page.</p>
                        {permissions.includes('add_reference') && (
                            <div className="flex gap-2 mb-4">
                                <input disabled={isSaving} type="text" placeholder="New SD/Branch Name..." className="border p-2 rounded flex-1" id="new-wb-branch" />
                                <button disabled={isSaving} onClick={() => { addReference('waybill-branches', document.getElementById('new-wb-branch').value); document.getElementById('new-wb-branch').value = ''; }} className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700 disabled:opacity-70 disabled:cursor-not-allowed">Add</button>
                            </div>
                        )}
                        <div className="border rounded max-h-96 overflow-y-auto">
                            {refWaybillBranches.map((loc) => (
                                <div key={loc.id} className="flex justify-between items-center p-3 border-b last:border-0 hover:bg-gray-50">
                                    {editingRef.type === 'waybill-branches' && editingRef.id === loc.id ? (
                                        <div className="flex gap-2 w-full">
                                            <input type="text" value={editingRef.newValue} onChange={e => setEditingRef({...editingRef, newValue: e.target.value})} className="border p-1 rounded flex-1 text-sm" />
                                            <button onClick={() => editReference('waybill-branches', loc.id, loc.name, editingRef.newValue)} className="text-green-600 hover:text-green-800"><CheckCircle size={18} /></button>
                                            <button onClick={() => setEditingRef({ type: null, id: null, originalValue: '', newValue: '' })} className="text-gray-500 hover:text-gray-700"><X size={18} /></button>
                                        </div>
                                    ) : (
                                        <>
                                            <span>{loc.name}</span>
                                            <div className="flex gap-2">
                                                {permissions.includes('edit_reference') && <button disabled={isDeleting || isSaving} onClick={() => setEditingRef({ type: 'waybill-branches', id: loc.id, originalValue: loc.name, newValue: loc.name })} className="text-blue-500 hover:text-blue-700"><Edit2 size={16} /></button>}
                                                {permissions.includes('delete_reference') && <button disabled={isDeleting || isSaving} onClick={() => deleteReference('waybill-branches', loc.id, loc.name)} className="text-red-500 hover:text-red-700"><X size={18} /></button>}
                                            </div>
                                        </>
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* MAPPING CARD */}
                    <div className="bg-white rounded-lg shadow-md p-6 xl:col-span-2">
                        <h2 className="text-xl font-bold mb-4 text-rose-700">Location to Branch Mapping</h2>
                        <p className="text-sm text-gray-500 mb-4">Map full destination names to short branch codes (e.g. "Yangon" &rarr; "YGN") for accurate Dashboard comparison.</p>
                        
                        {permissions.includes('add_reference') && (
                            <div className="flex flex-col sm:flex-row gap-2 mb-4">
                                <select 
                                    disabled={isSaving} 
                                    value={newMapToLoc} 
                                    onChange={(e) => setNewMapToLoc(e.target.value)} 
                                    className="border p-2 rounded flex-1 bg-white"
                                >
                                    <option value="">-- Select Gate Location --</option>
                                    {refLocations.map((loc) => (
                                        <option key={loc.id} value={loc.name}>{loc.name}</option>
                                    ))}
                                </select>
                                
                                <span className="hidden sm:flex items-center text-gray-400">&rarr;</span>
                                
                                <select 
                                    disabled={isSaving} 
                                    value={newMapBranch} 
                                    onChange={(e) => setNewMapBranch(e.target.value)} 
                                    className="border p-2 rounded w-full sm:w-1/3 bg-white"
                                >
                                    <option value="">-- Select Rate Cart Location --</option>
                                    {refRateCartLocations.map((loc) => (
                                        <option key={loc.id} value={loc.name}>{loc.name}</option>
                                    ))}
                                </select>
                                
                                <button 
                                    disabled={isSaving || !newMapToLoc || !newMapBranch} 
                                    onClick={saveLocationMapping} 
                                    className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700 disabled:opacity-70 disabled:cursor-not-allowed whitespace-nowrap"
                                >
                                    Save Map
                                </button>
                            </div>
                        )}
                        
                        <div className="border rounded max-h-96 overflow-y-auto">
                            <table className="w-full text-left text-sm border-collapse">
                                <thead className="bg-gray-50 sticky top-0">
                                    <tr>
                                        <th className="p-3 border-b">To Location</th>
                                        <th className="p-3 border-b">Mapped Branch Code</th>
                                        <th className="p-3 border-b w-12"></th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {refLocationMappings.length === 0 ? (<tr><td colSpan="3" className="p-4 text-center text-gray-500">No mappings set.</td></tr>) : 
                                    refLocationMappings.map((mapItem, i) => (
                                        <tr key={i} className="border-b last:border-0 hover:bg-gray-50">
                                            {editingMapRef && editingMapRef.originalToLoc === mapItem.to_location ? (
                                                <>
                                                    <td className="p-2">
                                                        <select 
                                                            value={editingMapRef.newToLoc} 
                                                            onChange={(e) => setEditingMapRef({...editingMapRef, newToLoc: e.target.value})} 
                                                            className="border p-2 rounded w-full bg-white text-sm"
                                                        >
                                                            <option value="">-- Select Gate Location --</option>
                                                            {refLocations.map((loc) => (
                                                                <option key={loc.id} value={loc.name}>{loc.name}</option>
                                                            ))}
                                                        </select>
                                                    </td>
                                                    <td className="p-2">
                                                        <select 
                                                            value={editingMapRef.newBranchCode} 
                                                            onChange={(e) => setEditingMapRef({...editingMapRef, newBranchCode: e.target.value})} 
                                                            className="border p-2 rounded w-full bg-white text-sm"
                                                        >
                                                            <option value="">-- Select Rate Cart Location --</option>
                                                            {refRateCartLocations.map((loc) => (
                                                                <option key={loc.id} value={loc.name}>{loc.name}</option>
                                                            ))}
                                                        </select>
                                                    </td>
                                                    <td className="p-2 text-right whitespace-nowrap">
                                                        <button onClick={() => editLocationMapping(mapItem.to_location, editingMapRef.newToLoc, editingMapRef.newBranchCode)} className="text-green-600 hover:text-green-800 mr-2"><CheckCircle size={18} /></button>
                                                        <button onClick={() => setEditingMapRef(null)} className="text-gray-500 hover:text-gray-700"><X size={18} /></button>
                                                    </td>
                                                </>
                                            ) : (
                                                <>
                                                    <td className="p-3 font-medium text-gray-700">{mapItem.to_location}</td>
                                                    <td className="p-3">
                                                        <span className="bg-rose-100 text-rose-800 px-2 py-1 rounded font-bold">{mapItem.branch_code}</span>
                                                    </td>
                                                    <td className="p-3 text-right whitespace-nowrap">
                                                        {permissions.includes('edit_reference') && <button disabled={isDeleting || isSaving} onClick={() => setEditingMapRef({ originalToLoc: mapItem.to_location, originalBranchCode: mapItem.branch_code, newToLoc: mapItem.to_location, newBranchCode: mapItem.branch_code })} className="text-blue-500 hover:text-blue-700 mr-3"><Edit2 size={16} /></button>}
                                                        {permissions.includes('delete_reference') && <button disabled={isDeleting || isSaving} onClick={() => deleteLocationMapping(mapItem.to_location)} className="text-red-500 hover:text-red-700 disabled:opacity-70 disabled:cursor-not-allowed"><X size={18} /></button>}
                                                    </td>
                                                </>
                                            )}
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    <div className="bg-white rounded-lg shadow-md p-6">
                        <h2 className="text-xl font-bold mb-4 text-purple-700">Units of Measure</h2>
                        {permissions.includes('add_reference') && (
                            <div className="flex gap-2 mb-4">
                                <input disabled={isSaving} type="text" placeholder="New UOM..." className="border p-2 rounded flex-1" id="new-uom" />
                                <button disabled={isSaving} onClick={() => { addReference('uoms', document.getElementById('new-uom').value); document.getElementById('new-uom').value = ''; }} className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700 disabled:opacity-70 disabled:cursor-not-allowed">Add</button>
                            </div>
                        )}
                        <div className="border rounded max-h-96 overflow-y-auto">
                            {refUOMs.map((u) => (
                                <div key={u.id} className="flex justify-between items-center p-3 border-b last:border-0 hover:bg-gray-50">
                                    {editingRef.type === 'uoms' && editingRef.id === u.id ? (
                                        <div className="flex gap-2 w-full">
                                            <input type="text" value={editingRef.newValue} onChange={e => setEditingRef({...editingRef, newValue: e.target.value})} className="border p-1 rounded flex-1 text-sm" />
                                            <button onClick={() => editReference('uoms', u.id, u.name, editingRef.newValue)} className="text-green-600 hover:text-green-800"><CheckCircle size={18} /></button>
                                            <button onClick={() => setEditingRef({ type: null, id: null, originalValue: '', newValue: '' })} className="text-gray-500 hover:text-gray-700"><X size={18} /></button>
                                        </div>
                                    ) : (
                                        <>
                                            <span>{u.name}</span>
                                            <div className="flex gap-2">
                                                {permissions.includes('edit_reference') && <button disabled={isDeleting || isSaving} onClick={() => setEditingRef({ type: 'uoms', id: u.id, originalValue: u.name, newValue: u.name })} className="text-blue-500 hover:text-blue-700"><Edit2 size={16} /></button>}
                                                {permissions.includes('delete_reference') && <button disabled={isDeleting || isSaving} onClick={() => deleteReference('uoms', u.id, u.name)} className="text-red-500 hover:text-red-700"><X size={18} /></button>}
                                            </div>
                                        </>
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="bg-white rounded-lg shadow-md p-6">
                        <h2 className="text-xl font-bold mb-4 text-orange-700">Channels</h2>
                        {permissions.includes('add_reference') && (
                            <div className="flex gap-2 mb-4">
                                <input disabled={isSaving} type="text" placeholder="New Channel..." className="border p-2 rounded flex-1" id="new-chan" />
                                <button disabled={isSaving} onClick={() => { addReference('channels', document.getElementById('new-chan').value); document.getElementById('new-chan').value = ''; }} className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700 disabled:opacity-70 disabled:cursor-not-allowed">Add</button>
                            </div>
                        )}
                        <div className="border rounded max-h-96 overflow-y-auto">
                            {refChannels.map((c) => (
                                <div key={c.id} className="flex justify-between items-center p-3 border-b last:border-0 hover:bg-gray-50">
                                    {editingRef.type === 'channels' && editingRef.id === c.id ? (
                                        <div className="flex gap-2 w-full">
                                            <input type="text" value={editingRef.newValue} onChange={e => setEditingRef({...editingRef, newValue: e.target.value})} className="border p-1 rounded flex-1 text-sm" />
                                            <button onClick={() => editReference('channels', c.id, c.name, editingRef.newValue)} className="text-green-600 hover:text-green-800"><CheckCircle size={18} /></button>
                                            <button onClick={() => setEditingRef({ type: null, id: null, originalValue: '', newValue: '' })} className="text-gray-500 hover:text-gray-700"><X size={18} /></button>
                                        </div>
                                    ) : (
                                        <>
                                            <span>{c.name}</span>
                                            <div className="flex gap-2">
                                                {permissions.includes('edit_reference') && <button disabled={isDeleting || isSaving} onClick={() => setEditingRef({ type: 'channels', id: c.id, originalValue: c.name, newValue: c.name })} className="text-blue-500 hover:text-blue-700"><Edit2 size={16} /></button>}
                                                {permissions.includes('delete_reference') && <button disabled={isDeleting || isSaving} onClick={() => deleteReference('channels', c.id, c.name)} className="text-red-500 hover:text-red-700"><X size={18} /></button>}
                                            </div>
                                        </>
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="bg-white rounded-lg shadow-md p-6">
                        <h2 className="text-xl font-bold mb-4 text-orange-700">Departments</h2>
                        {permissions.includes('add_reference') && (
                            <div className="flex gap-2 mb-4">
                                <input disabled={isSaving} type="text" placeholder="New Department..." className="border p-2 rounded flex-1" id="new-dept" />
                                <button disabled={isSaving} onClick={() => { addReference('departments', document.getElementById('new-dept').value); document.getElementById('new-dept').value = ''; }} className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700 disabled:opacity-70 disabled:cursor-not-allowed">Add</button>
                            </div>
                        )}
                        <div className="border rounded max-h-96 overflow-y-auto">
                            {refDepartments.map((d) => (
                                <div key={d.id} className="flex justify-between items-center p-3 border-b last:border-0 hover:bg-gray-50">
                                    {editingRef.type === 'departments' && editingRef.id === d.id ? (
                                        <div className="flex gap-2 w-full">
                                            <input type="text" value={editingRef.newValue} onChange={e => setEditingRef({...editingRef, newValue: e.target.value})} className="border p-1 rounded flex-1 text-sm" />
                                            <button onClick={() => editReference('departments', d.id, d.name, editingRef.newValue)} className="text-green-600 hover:text-green-800"><CheckCircle size={18} /></button>
                                            <button onClick={() => setEditingRef({ type: null, id: null, originalValue: '', newValue: '' })} className="text-gray-500 hover:text-gray-700"><X size={18} /></button>
                                        </div>
                                    ) : (
                                        <>
                                            <span>{d.name}</span>
                                            <div className="flex gap-2">
                                                {permissions.includes('edit_reference') && <button disabled={isDeleting || isSaving} onClick={() => setEditingRef({ type: 'departments', id: d.id, originalValue: d.name, newValue: d.name })} className="text-blue-500 hover:text-blue-700"><Edit2 size={16} /></button>}
                                                {permissions.includes('delete_reference') && <button disabled={isDeleting || isSaving} onClick={() => deleteReference('departments', d.id, d.name)} className="text-red-500 hover:text-red-700"><X size={18} /></button>}
                                            </div>
                                        </>
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="bg-white rounded-lg shadow-md p-6 xl:col-span-2">
                        <h2 className="text-xl font-bold mb-4 text-indigo-700">General Settings</h2>
                        {permissions.includes('add_reference') && (
                            <div className="flex flex-col sm:flex-row gap-2 mb-4">
                                <input disabled={isSaving} type="text" placeholder="Setting Key..." value={newSettingKey} onChange={(e) => setNewSettingKey(e.target.value)} className="border p-2 rounded flex-1 bg-white" />
                                <input disabled={isSaving} type="text" placeholder="Setting Value..." value={newSettingValue} onChange={(e) => setNewSettingValue(e.target.value)} className="border p-2 rounded flex-1 bg-white" />
                                <button disabled={isSaving || !newSettingKey || !newSettingValue} onClick={addGeneralSetting} className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700 disabled:opacity-70 disabled:cursor-not-allowed whitespace-nowrap">Add</button>
                            </div>
                        )}
                        <div className="border rounded max-h-96 overflow-y-auto">
                            <table className="w-full text-left text-sm border-collapse">
                                <thead className="bg-gray-50 sticky top-0">
                                    <tr>
                                        <th className="p-3 border-b">Key</th>
                                        <th className="p-3 border-b">Value</th>
                                        <th className="p-3 border-b w-16 text-center">Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {refGeneralSettings.length === 0 ? (<tr><td colSpan="3" className="p-4 text-center text-gray-500">No settings found.</td></tr>) : 
                                    refGeneralSettings.map((setting, i) => (
                                        <tr key={i} className="border-b last:border-0 hover:bg-gray-50">
                                            {editingRef.type === 'general-settings' && editingRef.id === setting.setting_key ? (
                                                <>
                                                    <td className="p-3 font-medium text-gray-700">{setting.setting_key}</td>
                                                    <td className="p-2">
                                                        <input type="text" value={editingRef.newValue} onChange={e => setEditingRef({...editingRef, newValue: e.target.value})} className="border p-2 rounded w-full bg-white text-sm" />
                                                    </td>
                                                    <td className="p-2 text-right whitespace-nowrap">
                                                        <button onClick={() => editGeneralSetting(setting.setting_key, editingRef.newValue)} className="text-green-600 hover:text-green-800 mr-2"><CheckCircle size={18} /></button>
                                                        <button onClick={() => setEditingRef({ type: null, id: null, originalValue: '', newValue: '' })} className="text-gray-500 hover:text-gray-700"><X size={18} /></button>
                                                    </td>
                                                </>
                                            ) : (
                                                <>
                                                    <td className="p-3 font-medium text-gray-700">{setting.setting_key}</td>
                                                    <td className="p-3 text-gray-600 font-mono">{setting.setting_value}</td>
                                                    <td className="p-3 text-right whitespace-nowrap">
                                                        {permissions.includes('edit_reference') && <button disabled={isDeleting || isSaving} onClick={() => setEditingRef({ type: 'general-settings', id: setting.setting_key, originalValue: setting.setting_value, newValue: setting.setting_value })} className="text-blue-500 hover:text-blue-700 mr-3"><Edit2 size={16} /></button>}
                                                        {permissions.includes('delete_reference') && <button disabled={isDeleting || isSaving} onClick={() => deleteGeneralSetting(setting.setting_key)} className="text-red-500 hover:text-red-700 disabled:opacity-70 disabled:cursor-not-allowed"><X size={18} /></button>}
                                                    </td>
                                                </>
                                            )}
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>

                </div>

                {/* --- NEW: CALCULATION LOGIC EXPLANATIONS SECTION --- */}
                <div className="mt-8 bg-white rounded-lg shadow-md p-6">
                    <h2 className="text-2xl font-bold mb-6 text-gray-800 flex items-center gap-2">
                        <Calculator size={24} className="text-blue-600" /> 
                        Calculation Logic Reference
                    </h2>
                    
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                        
                        {/* 1. Logistics Cost Calculator Card */}
                        <div className="bg-blue-50 rounded-lg p-6 border border-blue-100 shadow-sm">
                            <h3 className="text-xl font-bold text-blue-800 mb-4 border-b border-blue-200 pb-2">
                                Logistics Cost Calculator (Calculated Cost)
                            </h3>
                            
                            <div className="space-y-5 text-sm text-gray-700">
                                <div>
                                    <h4 className="font-semibold text-gray-800 mb-1">1. Weight-Based Items</h4>
                                    <p className="text-xs text-gray-500 mb-2 italic">Items without a fixed price.</p>
                                    <div className="bg-white p-3 rounded-lg border border-blue-100 font-mono text-xs space-y-1 shadow-sm">
                                        <div><span className="text-blue-600 font-bold">Effective Rate</span> = Gate Total Cost ÷ Gate Unit Capacity (eg, 100000mmk ÷ 1000kg)</div>
                                        <div><span className="text-blue-600 font-bold">Item Cost</span> = Item Weight × Effective Rate</div>
                                    </div>
                                </div>
                                
                                <div>
                                    <h4 className="font-semibold text-gray-800 mb-1">2. Fixed-Price Items</h4>
                                    <p className="text-xs text-gray-500 mb-2 italic">Items with a predefined price.</p>
                                    <div className="bg-white p-3 rounded-lg border border-blue-100 font-mono text-xs shadow-sm">
                                        <span className="text-blue-600 font-bold">Item Cost</span> = Number of Cartons × Fixed Item Price
                                    </div>
                                </div>
                                
                                <div>
                                    <h4 className="font-semibold text-gray-800 mb-1">3. Manual Total Override</h4>
                                    <p className="text-xs text-gray-500 mb-2 italic">If a custom total cost is entered.</p>
                                    <div className="bg-white p-3 rounded-lg border border-blue-100 font-mono text-xs space-y-1 shadow-sm">
                                        <div><span className="text-blue-600 font-bold">Remaining Budget</span> = Manual Total Cost - Sum of all Weight-Based Costs</div>
                                        <div><span className="text-blue-600 font-bold">New Fixed Price per Carton</span> = Remaining Budget ÷ Total Fixed-Price Cartons</div>
                                        <div><span className="text-blue-600 font-bold">Item Cost (Fixed-Price)</span> = Number of Cartons × New Fixed Price per Carton</div>
                                    </div>
                                </div>
                                
                                <div>
                                    <h4 className="font-semibold text-gray-800 mb-1">4. Additional Charges Allocation</h4>
                                    <p className="text-xs text-gray-500 mb-2 italic">If extra fees are added to the route.</p>
                                    <div className="bg-white p-3 rounded-lg border border-blue-100 font-mono text-xs space-y-1 shadow-sm">
                                        <div><span className="text-blue-600 font-bold">Item Proportion</span> = Total Additional Charges ÷ Total Cartons in Shipment</div>
                                        <div><span className="text-blue-600 font-bold">Item Extra Fee</span> = Item Proportion × Item Cartons</div>
                                    </div>
                                </div>

                                <div className="pt-4 border-t border-blue-200 mt-4">
                                    <h4 className="font-bold text-gray-800 mb-2">Final Cost per Item</h4>
                                    <div className="bg-blue-600 text-white p-3 rounded-lg font-mono text-sm font-bold shadow-md">
                                        Final Item Cost = Item Cost + Item Extra Fee
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* 2. Daily Allocation Report Card */}
                        <div className="bg-green-50 rounded-lg p-6 border border-green-100 shadow-sm">
                            <h3 className="text-xl font-bold text-green-800 mb-4 border-b border-green-200 pb-2">
                                Daily Allocation Report (Rate Cart)
                            </h3>
                            
                            <div className="space-y-6 text-sm text-gray-700">
                                <div>
                                    <h4 className="font-semibold text-gray-800 mb-1">1. Driver's Cost per Carton</h4>
                                    <p className="text-xs text-gray-500 mb-2 italic">How much it costs the branch to deliver a single carton that day.</p>
                                    <div className="bg-white p-3 rounded-lg border border-green-100 font-mono text-xs shadow-sm">
                                        <span className="text-green-600 font-bold">Cost per Carton</span> = Rate Cart Cost ÷ Driver's Total Cartons for the Day
                                    </div>
                                </div>
                                
                                <div>
                                    <h4 className="font-semibold text-gray-800 mb-1">2. Item Allocated Cost</h4>
                                    <p className="text-xs text-gray-500 mb-2 italic">How much of the driver's total cost is assigned to a specific item.</p>
                                    <div className="bg-white p-3 rounded-lg border border-green-100 font-mono text-xs shadow-sm">
                                        <span className="text-green-600 font-bold">Allocated Cost</span> = Item Cartons × Cost per Carton
                                    </div>
                                </div>
                                
                                <div>
                                    <h4 className="font-semibold text-gray-800 mb-1">3. Cost per Drop Point</h4>
                                    <p className="text-xs text-gray-500 mb-2 italic">Used in Township Reports to calculate how much it costs to deliver to one specific customer location.</p>
                                    <div className="bg-white p-3 rounded-lg border border-green-100 font-mono text-xs shadow-sm">
                                        <span className="text-green-600 font-bold">Cost per Drop Point</span> = Rate Cart Cost ÷ Total Unique Customers Visited by Driver
                                    </div>
                                </div>
                            </div>
                        </div>

                    </div>
                </div>
            </div>
        </div>
      );
  }

  if (currentPage === 'history' && permissions.includes('view_history')) {
    const canSubmit = permissions.includes('submit_calculation');
    const canClaim = permissions.includes('claim_calculation');
    const canDeleteHistory = permissions.includes('delete_history');

    const filteredHistory = historyData.filter(record => {
      const matchIdStatus = (String(record.id) + ' ' + (record.status || '')).toLowerCase().includes(historyFilters.id_status.toLowerCase());
      const matchDate = (record.created_at || '').toLowerCase().includes(historyFilters.date.toLowerCase());
      const matchRoute = ((record.gate_name || '') + ' ' + (record.from_loc || '') + ' ' + (record.to_loc || '')).toLowerCase().includes(historyFilters.route.toLowerCase());
      const matchDocNums = (record.doc_nums ? record.doc_nums.join(', ') : '').toLowerCase().includes(historyFilters.doc_nums.toLowerCase());
      const matchTotalCost = (String(record.final_total_cost) || '').toLowerCase().includes(historyFilters.total_cost.toLowerCase());
      const matchAuthor = [record.created_by, record.submitted_by, record.claimed_by].filter(Boolean).join(' ').toLowerCase().includes((historyFilters.author || '').toLowerCase());
      return matchIdStatus && matchDate && matchRoute && matchDocNums && matchTotalCost && matchAuthor;
    });

    const displayedHistory = filteredHistory.slice(0, visibleCounts.history);

    return (
      <div className="min-h-screen bg-gray-50 p-6">
        <div className="max-w-7xl mx-auto">
          {notification && <div className={`fixed top-4 right-4 px-6 py-3 rounded-lg shadow-lg text-white z-50 ${getNotificationColor(notification.type)}`}>{notification.message}</div>}
          {renderNavigation()}
          <div className="bg-white rounded-lg shadow-md p-6">
            
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between mb-6 gap-4 border-b pb-4">
                <h1 className="text-3xl font-bold text-gray-800">Saved Calculations</h1>
            </div>

            <div className="animation-fade-in">
                <div className="overflow-x-auto mb-4">
                <table className="w-full border-collapse border">
                    <thead className="bg-gray-100">
                    <tr>
                        <th className="border p-2 text-left"><div>ID / Status</div><input type="text" placeholder="Filter..." className="w-full mt-1 p-1 border rounded text-xs font-normal" value={historyFilters.id_status} onChange={(e) => setHistoryFilters({...historyFilters, id_status: e.target.value})} /></th>
                        <th className="border p-2 text-left"><div>Date</div><input type="text" placeholder="Filter..." className="w-full mt-1 p-1 border rounded text-xs font-normal" value={historyFilters.date} onChange={(e) => setHistoryFilters({...historyFilters, date: e.target.value})} /></th>
                        <th className="border p-2 text-left"><div>Route</div><input type="text" placeholder="Filter..." className="w-full mt-1 p-1 border rounded text-xs font-normal" value={historyFilters.route} onChange={(e) => setHistoryFilters({...historyFilters, route: e.target.value})} /></th>
                        <th className="border p-2 text-left"><div>Doc Nums</div><input type="text" placeholder="Filter..." className="w-full mt-1 p-1 border rounded text-xs font-normal" value={historyFilters.doc_nums} onChange={(e) => setHistoryFilters({...historyFilters, doc_nums: e.target.value})} /></th>
                        <th className="border p-2 text-left"><div>Total Cost (MMK)</div><input type="text" placeholder="Filter..." className="w-full mt-1 p-1 border rounded text-xs font-normal" value={historyFilters.total_cost} onChange={(e) => setHistoryFilters({...historyFilters, total_cost: e.target.value})} /></th>
                        <th className="border p-2 text-left"><div>Author</div><input type="text" placeholder="Filter..." className="w-full mt-1 p-1 border rounded text-xs font-normal" value={historyFilters.author} onChange={(e) => setHistoryFilters({...historyFilters, author: e.target.value})} /></th>
                        <th className="border p-2 text-center align-top">Actions</th>
                    </tr>
                    </thead>
                    <tbody>{displayedHistory.length === 0 ? (<tr><td colSpan="7" className="text-center p-4 text-gray-500">No matching calculations found.</td></tr>) : (displayedHistory.map((record) => (
                        <tr key={record.id} className="hover:bg-gray-50">
                            <td className="border p-3"><span className="text-sm text-gray-600 font-bold block mb-1">#{record.id}</span><span className={`px-2 py-1 rounded text-xs font-bold uppercase ${record.status === 'claimed' ? 'bg-blue-100 text-blue-700' : record.status === 'submitted' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'}`}>{record.status}</span></td>
                            <td className="border p-3 text-sm text-gray-600"><div className="font-semibold">{record.created_at}</div></td>
                            <td className="border p-3"><span className="font-bold text-gray-700">{record.gate_name}</span> <br/><span className="text-xs text-gray-500">{record.from_loc} &rarr; {record.to_loc}</span></td>
                            <td className="border p-3 text-sm">{record.doc_nums.length} Doc(s): {record.doc_nums.join(', ')}</td>
                            <td className="border p-3 text-right font-bold text-blue-600">{formatNumber(record.final_total_cost)}</td>
                            <td className="border p-3 text-sm">
                                <div className="mb-1"><span className="text-gray-500 text-xs">Saved:</span> <span className="font-semibold text-gray-800">{record.created_by || 'unknown'}</span></div>
                                {record.submitted_by && <div className="mb-1"><span className="text-gray-500 text-xs">Submitted:</span> <span className="font-semibold text-blue-600">{record.submitted_by}</span></div>}
                                {record.claimed_by && <div><span className="text-gray-500 text-xs">Claimed:</span> <span className="font-semibold text-green-600">{record.claimed_by}</span></div>}
                            </td>
                            <td className="border p-3 text-center">
                                <div className="flex justify-center gap-2">
                                    <button onClick={() => handleDownloadHistoryExcel(record)} disabled={downloadingHistoryIds.includes(record.id)} className="px-3 py-1 bg-purple-100 text-purple-700 rounded hover:bg-purple-200 text-sm font-semibold flex items-center gap-1 disabled:opacity-50 disabled:cursor-not-allowed"><FileDown size={16} /></button>
                                    <button onClick={() => loadSavedCalculation(record)} className="px-3 py-1 bg-green-100 text-green-700 rounded hover:bg-green-200 text-sm font-semibold">Load</button>
                                    {canSubmit && record.status === 'saved' && (<button disabled={isSaving} onClick={() => handleSubmitHistory(record.id)} className="px-3 py-1 bg-blue-100 text-blue-700 rounded hover:bg-blue-200 text-sm font-semibold flex items-center gap-1 disabled:opacity-70 disabled:cursor-not-allowed" title="Submit"><CheckCircle size={16} /> Submit</button>)}
                                    {canClaim && record.status === 'submitted' && (<button disabled={isSaving} onClick={() => handleClaimHistory(record.id)} className="px-3 py-1 bg-indigo-100 text-indigo-700 rounded hover:bg-indigo-200 text-sm font-semibold flex items-center gap-1 disabled:opacity-70 disabled:cursor-not-allowed" title="Claim"><CheckCircle size={16} /> Claim</button>)}
                                    {canDeleteHistory && (<button disabled={isDeleting} onClick={() => deleteHistory(record.id)} className="p-1 text-red-500 hover:bg-red-50 rounded disabled:opacity-70 disabled:cursor-not-allowed"><Trash2 size={18} /></button>)}
                                </div>
                            </td>
                        </tr>)))}
                    </tbody>
                </table>
                </div>
                {visibleCounts.history < filteredHistory.length && (
                    <div className="flex justify-center mb-2">
                        <button onClick={() => loadMore('history')} className="px-6 py-2 bg-blue-100 text-blue-700 font-semibold rounded-lg hover:bg-blue-200 transition">
                            Load More ({filteredHistory.length - visibleCounts.history} remaining)
                        </button>
                    </div>
                )}
            </div>
            
          </div>
        </div>
      </div>
    );
  }

  if (currentPage === 'data' && permissions.some(p => ['view_gates', 'view_items', 'view_branch_codes', 'view_sd_codes', 'view_rate_carts'].includes(p))) {
      
      // Calculate derived data based on the active tab
      let tabData = {};
      if (activeDataTab === 'gates') {
          tabData.filteredGates = gateData.filter(gate => {
              return (gate.gate_name || '').toLowerCase().includes(gateFilters.gate_name.toLowerCase()) &&
                     (gate.from_loc || '').toLowerCase().includes(gateFilters.from_loc.toLowerCase()) &&
                     (gate.to_loc || '').toLowerCase().includes(gateFilters.to_loc.toLowerCase()) &&
                     (gate.destination || '').toLowerCase().includes(gateFilters.destination.toLowerCase()) &&
                     (gate.uom || '').toLowerCase().includes(gateFilters.uom.toLowerCase()) &&
                     String(gate.unit || '').toLowerCase().includes(gateFilters.unit.toLowerCase()) &&
                     String(gate.cost || '').toLowerCase().includes(gateFilters.cost.toLowerCase());
          });
      } else if (activeDataTab === 'items') {
          tabData.filteredItems = itemPricingData.filter(item => {
              return (item.bu || '').toLowerCase().includes(itemFilters.bu.toLowerCase()) &&
                     (item.item_code || '').toLowerCase().includes(itemFilters.item_code.toLowerCase()) &&
                     (item.item_name || '').toLowerCase().includes(itemFilters.item_name.toLowerCase()) &&
                     (item.principal || '').toLowerCase().includes(itemFilters.principal.toLowerCase()) &&
                     (item.brand || '').toLowerCase().includes(itemFilters.brand.toLowerCase()) &&
                     (String(item.transportation_cost) || '').toLowerCase().includes(itemFilters.transportation_cost.toLowerCase());
          });
          tabData.displayedItems = tabData.filteredItems.slice(0, visibleCounts.items);
      } else if (activeDataTab === 'branch_codes') {
          tabData.filteredBranches = branchCodes.filter(b => {
              return (b.log_pric || '').toLowerCase().includes(branchCodeFilters.log_pric.toLowerCase()) &&
                     (b.code || '').toLowerCase().includes(branchCodeFilters.code.toLowerCase()) &&
                     (b.name || '').toLowerCase().includes(branchCodeFilters.name.toLowerCase()) &&
                     (b.dept || '').toLowerCase().includes(branchCodeFilters.dept.toLowerCase()) &&
                     (b.principal || '').toLowerCase().includes(branchCodeFilters.principal.toLowerCase()) &&
                     (b.description || '').toLowerCase().includes(branchCodeFilters.description.toLowerCase());
          });
      } else if (activeDataTab === 'sd_codes') {
          tabData.filteredSDs = sdCodes.filter(s => {
              return (s.channel || '').toLowerCase().includes(sdCodeFilters.channel.toLowerCase()) &&
                     (s.code || '').toLowerCase().includes(sdCodeFilters.code.toLowerCase()) &&
                     (s.name || '').toLowerCase().includes(sdCodeFilters.name.toLowerCase()) &&
                     (s.description || '').toLowerCase().includes((sdCodeFilters.description || '').toLowerCase()) &&
                     (s.dept || '').toLowerCase().includes(sdCodeFilters.dept.toLowerCase()) &&
                     (s.principal || '').toLowerCase().includes(sdCodeFilters.principal.toLowerCase()) &&
                     (s.log_pric || '').toLowerCase().includes(sdCodeFilters.log_pric.toLowerCase());
          });
      } else if (activeDataTab === 'cost_reports') {
          tabData.filteredGateCostChanges = costReportData.gate_cost_changes.filter(log => {
              return (log.change_date || '').toLowerCase().includes(gateCostReportFilters.change_date.toLowerCase()) &&
                     (log.gate_name || '').toLowerCase().includes(gateCostReportFilters.gate_name.toLowerCase()) &&
                     (log.from_loc || '').toLowerCase().includes(gateCostReportFilters.from_loc.toLowerCase()) &&
                     (log.to_loc || '').toLowerCase().includes(gateCostReportFilters.to_loc.toLowerCase()) &&
                     (log.changed_by || '').toLowerCase().includes(gateCostReportFilters.changed_by.toLowerCase()) &&
                     (log.old_value || '').toLowerCase().includes(gateCostReportFilters.old_value.toLowerCase()) &&
                     (log.new_value || '').toLowerCase().includes(gateCostReportFilters.new_value.toLowerCase());
          });
          tabData.filteredItemCostChanges = costReportData.item_cost_changes.filter(log => {
              return (log.change_date || '').toLowerCase().includes(itemCostReportFilters.change_date.toLowerCase()) &&
                     (log.item_code || '').toLowerCase().includes(itemCostReportFilters.item_code.toLowerCase()) &&
                     (log.item_name || '').toLowerCase().includes(itemCostReportFilters.item_name.toLowerCase()) &&
                     (log.principal || '').toLowerCase().includes(itemCostReportFilters.principal.toLowerCase()) &&
                     (log.brand || '').toLowerCase().includes(itemCostReportFilters.brand.toLowerCase()) &&
                     (log.gate_name || '').toLowerCase().includes(itemCostReportFilters.gate_name.toLowerCase()) &&
                     (log.from_loc || '').toLowerCase().includes(itemCostReportFilters.from_loc.toLowerCase()) &&
                     (log.to_loc || '').toLowerCase().includes(itemCostReportFilters.to_loc.toLowerCase()) &&
                     (log.changed_by || '').toLowerCase().includes(itemCostReportFilters.changed_by.toLowerCase()) &&
                     (log.old_value || '').toLowerCase().includes(itemCostReportFilters.old_value.toLowerCase()) &&
                     (log.new_value || '').toLowerCase().includes(itemCostReportFilters.new_value.toLowerCase());
          });
          tabData.displayedGateCostChanges = tabData.filteredGateCostChanges.slice(0, visibleCounts.gateCostReport);
          tabData.displayedItemCostChanges = tabData.filteredItemCostChanges.slice(0, visibleCounts.itemCostReport);
      }

      return (
        <div className="min-h-screen bg-gray-50 p-6">
            <div className="max-w-7xl mx-auto">
                {notification && <div className={`fixed top-4 right-4 px-6 py-3 rounded-lg shadow-lg text-white z-50 ${getNotificationColor(notification.type)}`}>{notification.message}</div>}
                {renderNavigation()}
                
                <div className="bg-white rounded-lg shadow-md p-6">
                    <div className="flex flex-col md:flex-row md:items-center justify-between mb-6 pb-4 border-b">
                        <h1 className="text-3xl font-bold text-gray-800">Master Data Management</h1>
                    </div>

                    {/* Tab Selection Navigation */}
                    <div className="flex flex-wrap border-b mb-8 border-gray-200">
                        {permissions.includes('view_gates') && (
                            <button className={`py-3 px-6 font-semibold text-lg transition-colors border-b-2 ${activeDataTab === 'gates' ? 'border-blue-600 text-blue-600 bg-blue-50' : 'border-transparent text-gray-500 hover:text-gray-700 hover:bg-gray-50'}`} onClick={() => setActiveDataTab('gates')}>Gates</button>
                        )}
                        {permissions.includes('view_items') && (
                            <button className={`py-3 px-6 font-semibold text-lg transition-colors border-b-2 ${activeDataTab === 'items' ? 'border-blue-600 text-blue-600 bg-blue-50' : 'border-transparent text-gray-500 hover:text-gray-700 hover:bg-gray-50'}`} onClick={() => setActiveDataTab('items')}>Items</button>
                        )}
                        {permissions.includes('view_branch_codes') && (
                            <button className={`py-3 px-6 font-semibold text-lg transition-colors border-b-2 ${activeDataTab === 'branch_codes' ? 'border-blue-600 text-blue-600 bg-blue-50' : 'border-transparent text-gray-500 hover:text-gray-700 hover:bg-gray-50'}`} onClick={() => setActiveDataTab('branch_codes')}>Branch Codes</button>
                        )}
                        {permissions.includes('view_sd_codes') && (
                            <button className={`py-3 px-6 font-semibold text-lg transition-colors border-b-2 ${activeDataTab === 'sd_codes' ? 'border-blue-600 text-blue-600 bg-blue-50' : 'border-transparent text-gray-500 hover:text-gray-700 hover:bg-gray-50'}`} onClick={() => setActiveDataTab('sd_codes')}>SD Codes</button>
                        )}
                        {permissions.includes('view_rate_carts') && (
                            <button className={`py-3 px-6 font-semibold text-lg transition-colors border-b-2 ${activeDataTab === 'rate_carts' ? 'border-blue-600 text-blue-600 bg-blue-50' : 'border-transparent text-gray-500 hover:text-gray-700 hover:bg-gray-50'}`} onClick={() => setActiveDataTab('rate_carts')}>Rate Carts</button>
                        )}
                        {(permissions.includes('view_gates') || permissions.includes('view_items')) && (
                            <button className={`py-3 px-6 font-semibold text-lg transition-colors border-b-2 ${activeDataTab === 'cost_reports' ? 'border-blue-600 text-blue-600 bg-blue-50' : 'border-transparent text-gray-500 hover:text-gray-700 hover:bg-gray-50'}`} onClick={() => setActiveDataTab('cost_reports')}>Cost Reports</button>
                        )}
                    </div>

                    {/* Content: Gates */}
                    {activeDataTab === 'gates' && permissions.includes('view_gates') && (
                        <div className="animation-fade-in">
                            <div className="flex items-center justify-between mb-6">
                                <h2 className="text-2xl font-bold text-gray-800">Transportation Cost by Gate</h2>
                                {permissions.includes('add_gate') && (<button onClick={() => setShowAddGateModal(true)} className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition"><Plus size={20} /> Add Gate</button>)}
                            </div>
                            <div className="overflow-x-auto">
                                <table className="w-full border-collapse border text-sm">
                                    <thead className="bg-gray-100">
                                        <tr>
                                            <th className="border p-2 text-left"><div>Gate Name</div><input type="text" placeholder="Filter..." className="w-full mt-1 p-1 border rounded text-xs font-normal" value={gateFilters.gate_name} onChange={(e) => setGateFilters({...gateFilters, gate_name: e.target.value})} /></th>
                                            <th className="border p-2 text-left"><div>From</div><input type="text" placeholder="Filter..." className="w-full mt-1 p-1 border rounded text-xs font-normal" value={gateFilters.from_loc} onChange={(e) => setGateFilters({...gateFilters, from_loc: e.target.value})} /></th>
                                            <th className="border p-2 text-left"><div>To</div><input type="text" placeholder="Filter..." className="w-full mt-1 p-1 border rounded text-xs font-normal" value={gateFilters.to_loc} onChange={(e) => setGateFilters({...gateFilters, to_loc: e.target.value})} /></th>
                                            <th className="border p-2 text-left"><div>Destination</div><input type="text" placeholder="Filter..." className="w-full mt-1 p-1 border rounded text-xs font-normal" value={gateFilters.destination} onChange={(e) => setGateFilters({...gateFilters, destination: e.target.value})} /></th>
                                            <th className="border p-2 text-left"><div>UOM</div><input type="text" placeholder="Filter..." className="w-full mt-1 p-1 border rounded text-xs font-normal" value={gateFilters.uom} onChange={(e) => setGateFilters({...gateFilters, uom: e.target.value})} /></th>
                                            <th className="border p-2 text-left"><div>Unit</div><input type="text" placeholder="Filter..." className="w-full mt-1 p-1 border rounded text-xs font-normal" value={gateFilters.unit} onChange={(e) => setGateFilters({...gateFilters, unit: e.target.value})} /></th>
                                            <th className="border p-2 text-left"><div>Cost</div><input type="text" placeholder="Filter..." className="w-full mt-1 p-1 border rounded text-xs font-normal" value={gateFilters.cost} onChange={(e) => setGateFilters({...gateFilters, cost: e.target.value})} /></th>
                                            <th className="border p-2 text-center align-top">Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {tabData.filteredGates.length === 0 ? (
                                            <tr><td colSpan="7" className="text-center p-4 text-gray-500 italic">No gates found matching your filters.</td></tr>
                                        ) : (
                                            tabData.filteredGates.map((gate, index) => (
                                            <tr key={index} className="hover:bg-gray-50">
                                                <td className="border p-2">{gate.gate_name}</td><td className="border p-2">{gate.from_loc}</td><td className="border p-2">{gate.to_loc}</td><td className="border p-2">{gate.destination || '-'}</td><td className="border p-2">{gate.uom || '-'}</td><td className="border p-2">{gate.unit || '-'}</td><td className="border p-2">{formatNumber(gate.cost)}</td>
                                                <td className="border p-2 text-center">
                                                    <div className="flex items-center justify-center gap-2">
                                                        <button onClick={() => fetchGateLogs(gate)} className="p-1 bg-gray-100 text-gray-600 rounded hover:bg-gray-200" title="View Change Logs"><Clock size={14} /></button>
                                                        {permissions.includes('edit_gate') && <button onClick={() => { setOriginalGateName(gate.gate_name); setEditingGate(gate); setShowAddGateModal(true); }} className="p-1 bg-blue-500 text-white rounded hover:bg-blue-600"><Edit2 size={14} /></button>}
                                                        {permissions.includes('delete_gate') && <button onClick={() => deleteGate(gate.gate_id)} disabled={isDeleting} className="p-1 bg-red-500 text-white rounded hover:bg-red-600 disabled:opacity-70 disabled:cursor-not-allowed"><Trash2 size={14} /></button>}
                                                    </div>
                                                </td>
                                            </tr>
                                            ))
                                        )}
                                        {tabData.filteredGates.length === 0 && (<tr><td colSpan="8" className="text-center p-4 text-gray-500 italic">No records found.</td></tr>)}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}

                    {/* Content: Items */}
                    {activeDataTab === 'items' && permissions.includes('view_items') && (
                        <div className="animation-fade-in">
                            {isUploading && (
                                <div className="fixed inset-0 z-[9999] bg-black bg-opacity-60 flex flex-col items-center justify-center cursor-not-allowed backdrop-blur-sm">
                                    <div className="animate-spin rounded-full h-16 w-16 border-t-4 border-blue-500 border-solid mb-4"></div>
                                    <h2 className="text-white text-2xl font-bold tracking-wide">Processing Excel Upload...</h2>
                                    <p className="text-gray-200 mt-2">Please do not click anything or refresh the page.</p>
                                </div>
                            )}
                            <div className="flex items-center justify-between mb-6">
                                <h2 className="text-2xl font-bold text-gray-800">Transportation Cost by Item</h2>
                                <div className="flex gap-2">
                                    {selectedGateForPricing && (
                                    <>
                                        <button onClick={handleExportExcel} disabled={isDownloadingItemPricing} className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition disabled:opacity-70 disabled:cursor-not-allowed"><Download size={20} /> {isDownloadingItemPricing ? 'Downloading...' : 'Download Excel'}</button>
                                        {(permissions.includes('add_item') && permissions.includes('edit_item')) && <label className={`flex items-center gap-2 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition ${isSaving ? 'opacity-70 cursor-not-allowed' : 'cursor-pointer'}`}><Upload size={20} /> Upload Excel <input type="file" accept=".xlsx,.xls" onChange={handleImportExcel} disabled={isSaving} className="hidden" /></label>}
                                        {permissions.includes('add_item') && <button onClick={() => setShowAddItemModal(true)} className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition"><Plus size={20} /> Add Item</button>}
                                    </>
                                    )}
                                </div>
                            </div>
                            <div className="mb-6">
                                <label className="block text-sm font-semibold mb-2">Select Gate</label>
                                <select value={selectedGateForPricing} onChange={(e) => setSelectedGateForPricing(e.target.value)} disabled={isSaving || isDeleting} className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100 disabled:cursor-not-allowed">
                                    <option value="">-- Select a Gate --</option>
                                    {gates.map((gate) => (<option key={gate.gate_id} value={gate.gate_id}>{gate.gate_name} ({gate.from_loc} &rarr; {gate.to_loc})</option>))}
                                </select>
                            </div>

                            {selectedGateForPricing && (
                                <>
                                    <div className="overflow-x-auto mb-4">
                                        <table className="w-full border-collapse border text-sm">
                                            <thead className="bg-gray-100">
                                                <tr>
                                                    <th className="border p-2 text-left"><div>BU</div><input type="text" placeholder="Filter..." className="w-full mt-1 p-1 border rounded text-xs font-normal" value={itemFilters.bu} onChange={(e) => setItemFilters({...itemFilters, bu: e.target.value})} /></th>
                                                    <th className="border p-2 text-left"><div>Item Code</div><input type="text" placeholder="Filter..." className="w-full mt-1 p-1 border rounded text-xs font-normal" value={itemFilters.item_code} onChange={(e) => setItemFilters({...itemFilters, item_code: e.target.value})} /></th>
                                                    <th className="border p-2 text-left"><div>Item Name</div><input type="text" placeholder="Filter..." className="w-full mt-1 p-1 border rounded text-xs font-normal" value={itemFilters.item_name} onChange={(e) => setItemFilters({...itemFilters, item_name: e.target.value})} /></th>
                                                    <th className="border p-2 text-left"><div>Principal</div><input type="text" placeholder="Filter..." className="w-full mt-1 p-1 border rounded text-xs font-normal" value={itemFilters.principal} onChange={(e) => setItemFilters({...itemFilters, principal: e.target.value})} /></th>
                                                    <th className="border p-2 text-left"><div>Brand</div><input type="text" placeholder="Filter..." className="w-full mt-1 p-1 border rounded text-xs font-normal" value={itemFilters.brand} onChange={(e) => setItemFilters({...itemFilters, brand: e.target.value})} /></th>
                                                    <th className="border p-2 text-left"><div>Transport Cost</div><input type="text" placeholder="Filter..." className="w-full mt-1 p-1 border rounded text-xs font-normal" value={itemFilters.transportation_cost} onChange={(e) => setItemFilters({...itemFilters, transportation_cost: e.target.value})} /></th>
                                                    <th className="border p-2 text-left">Actions</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {tabData.displayedItems.map((item, index) => (
                                                    <tr key={index}>
                                                        <td className="border p-2">{item.bu}</td><td className="border p-2">{item.item_code}</td><td className="border p-2">{item.item_name}</td><td className="border p-2">{item.principal}</td><td className="border p-2">{item.brand}</td><td className="border p-2">{formatNumber(item.transportation_cost)}</td>
                                                        <td className="border p-2">
                                                            <div className="flex gap-2">
                                                                <button onClick={() => fetchItemLogs(item)} className="p-1 bg-gray-100 text-gray-600 rounded hover:bg-gray-200" title="View Change Logs"><Clock size={14} /></button>
                                                                {permissions.includes('edit_item') && <button onClick={() => { setOriginalItemCode(item.item_code); setEditingItem(item); setShowAddItemModal(true); }} className="p-1 bg-blue-500 text-white rounded hover:bg-blue-600"><Edit2 size={14} /></button>}
                                                                {permissions.includes('delete_item') && <button disabled={isDeleting} onClick={() => deleteItem(item.item_code)} className="p-1 bg-red-500 text-white rounded hover:bg-red-600 disabled:opacity-70 disabled:cursor-not-allowed"><Trash2 size={14} /></button>}
                                                            </div>
                                                        </td>
                                                    </tr>
                                                ))}
                                                {tabData.displayedItems.length === 0 && (<tr><td colSpan="7" className="text-center p-4 text-gray-500 italic">No items found matching your filters.</td></tr>)}
                                            </tbody>
                                        </table>
                                    </div>
                                    {visibleCounts.items < tabData.filteredItems.length && (
                                        <div className="flex justify-center mb-2">
                                            <button onClick={() => loadMore('items')} className="px-6 py-2 bg-blue-100 text-blue-700 font-semibold rounded-lg hover:bg-blue-200 transition">
                                                Load More ({tabData.filteredItems.length - visibleCounts.items} remaining)
                                            </button>
                                        </div>
                                    )}
                                </>
                            )}
                        </div>
                    )}

                    {/* Content: Branch Codes */}
                    {activeDataTab === 'branch_codes' && permissions.includes('view_branch_codes') && (
                        <div className="animation-fade-in">
                            <div className="flex items-center justify-between mb-6">
                                <h2 className="text-2xl font-bold text-gray-800">Branch Code Mapping</h2>
                                {permissions.includes('add_branch_code') && (<button onClick={() => { setEditingBranchCode(null); setShowBranchCodeModal(true); }} className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition"><Plus size={20} /> Add Branch Code</button>)}
                            </div>
                            <div className="overflow-x-auto">
                                <table className="w-full border-collapse border text-sm">
                                    <thead className="bg-gray-100">
                                        <tr>
                                            <th className="border p-2 text-left"><div>Log-Pric</div><input type="text" placeholder="Filter..." className="w-full mt-1 p-1 border rounded text-xs font-normal" value={branchCodeFilters.log_pric} onChange={e => setBranchCodeFilters({...branchCodeFilters, log_pric: e.target.value})} /></th>
                                            <th className="border p-2 text-left"><div>Code</div><input type="text" placeholder="Filter..." className="w-full mt-1 p-1 border rounded text-xs font-normal" value={branchCodeFilters.code} onChange={e => setBranchCodeFilters({...branchCodeFilters, code: e.target.value})} /></th>
                                            <th className="border p-2 text-left"><div>Name</div><input type="text" placeholder="Filter..." className="w-full mt-1 p-1 border rounded text-xs font-normal" value={branchCodeFilters.name} onChange={e => setBranchCodeFilters({...branchCodeFilters, name: e.target.value})} /></th>
                                            <th className="border p-2 text-left"><div>Dept</div><input type="text" placeholder="Filter..." className="w-full mt-1 p-1 border rounded text-xs font-normal" value={branchCodeFilters.dept} onChange={e => setBranchCodeFilters({...branchCodeFilters, dept: e.target.value})} /></th>
                                            <th className="border p-2 text-left"><div>Principal</div><input type="text" placeholder="Filter..." className="w-full mt-1 p-1 border rounded text-xs font-normal" value={branchCodeFilters.principal} onChange={e => setBranchCodeFilters({...branchCodeFilters, principal: e.target.value})} /></th>
                                            <th className="border p-2 text-left"><div>Description</div><input type="text" placeholder="Filter..." className="w-full mt-1 p-1 border rounded text-xs font-normal" value={branchCodeFilters.description} onChange={e => setBranchCodeFilters({...branchCodeFilters, description: e.target.value})} /></th>
                                            <th className="border p-2 text-center align-top">Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {tabData.filteredBranches.map((b, i) => (
                                            <tr key={i} className="hover:bg-gray-50">
                                                <td className="border p-2 font-bold">{b.log_pric}</td><td className="border p-2">{b.code}</td><td className="border p-2">{b.name}</td><td className="border p-2">{b.dept}</td><td className="border p-2">{b.principal}</td><td className="border p-2 text-gray-500">{b.description}</td>
                                                <td className="border p-2 text-center">
                                                    <div className="flex justify-center gap-2">
                                                        <button onClick={() => fetchBranchCodeLogs(b)} className="p-1 bg-gray-100 text-gray-600 rounded hover:bg-gray-200" title="View Change Logs"><Clock size={16} /></button>
                                                        {permissions.includes('edit_branch_code') && <button onClick={() => { setEditingBranchCode(b); setShowBranchCodeModal(true); }} className="p-1 bg-blue-100 text-blue-600 rounded hover:bg-blue-200"><Edit2 size={16} /></button>}
                                                        {permissions.includes('delete_branch_code') && <button onClick={() => deleteBranchCode(b.log_pric)} disabled={isDeleting} className="p-1 bg-red-100 text-red-600 rounded hover:bg-red-200 disabled:opacity-70 disabled:cursor-not-allowed"><Trash2 size={16} /></button>}
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                        {tabData.filteredBranches.length === 0 && (<tr><td colSpan="7" className="text-center p-4 text-gray-500 italic">No records found.</td></tr>)}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}

                    {/* Content: SD Codes */}
                    {activeDataTab === 'sd_codes' && permissions.includes('view_sd_codes') && (
                        <div className="animation-fade-in">
                            <div className="flex items-center justify-between mb-6">
                                <h2 className="text-2xl font-bold text-gray-800">SD Code Mapping</h2>
                                {permissions.includes('add_sd_code') && (<button onClick={() => { setEditingSDCode(null); setShowSDCodeModal(true); }} className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition"><Plus size={20} /> Add SD Code</button>)}
                            </div>
                            <div className="overflow-x-auto">
                                <table className="w-full border-collapse border text-sm">
                                    <thead className="bg-gray-100">
                                        <tr>
                                            <th className="border p-2 text-left"><div>Log-Pric</div><input type="text" placeholder="Filter..." className="w-full mt-1 p-1 border rounded text-xs font-normal" value={sdCodeFilters.log_pric} onChange={e => setSDCodeFilters({...sdCodeFilters, log_pric: e.target.value})} /></th>
                                            <th className="border p-2 text-left"><div>Channel</div><input type="text" placeholder="Filter..." className="w-full mt-1 p-1 border rounded text-xs font-normal" value={sdCodeFilters.channel} onChange={e => setSDCodeFilters({...sdCodeFilters, channel: e.target.value})} /></th>
                                            <th className="border p-2 text-left"><div>Code</div><input type="text" placeholder="Filter..." className="w-full mt-1 p-1 border rounded text-xs font-normal" value={sdCodeFilters.code} onChange={e => setSDCodeFilters({...sdCodeFilters, code: e.target.value})} /></th>
                                            <th className="border p-2 text-left"><div>Name</div><input type="text" placeholder="Filter..." className="w-full mt-1 p-1 border rounded text-xs font-normal" value={sdCodeFilters.name} onChange={e => setSDCodeFilters({...sdCodeFilters, name: e.target.value})} /></th>
                                            <th className="border p-2 text-left"><div>Description</div><input type="text" placeholder="Filter..." className="w-full mt-1 p-1 border rounded text-xs font-normal" value={sdCodeFilters.description || ''} onChange={e => setSDCodeFilters({...sdCodeFilters, description: e.target.value})} /></th>
                                            <th className="border p-2 text-left"><div>Dept</div><input type="text" placeholder="Filter..." className="w-full mt-1 p-1 border rounded text-xs font-normal" value={sdCodeFilters.dept} onChange={e => setSDCodeFilters({...sdCodeFilters, dept: e.target.value})} /></th>
                                            <th className="border p-2 text-left"><div>Principal</div><input type="text" placeholder="Filter..." className="w-full mt-1 p-1 border rounded text-xs font-normal" value={sdCodeFilters.principal} onChange={e => setSDCodeFilters({...sdCodeFilters, principal: e.target.value})} /></th>
                                            <th className="border p-2 text-center align-top">Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {tabData.filteredSDs.map((s, i) => (
                                            <tr key={i} className="hover:bg-gray-50">
                                                <td className="border p-2 font-bold">{s.log_pric}</td><td className="border p-2">{s.channel}</td><td className="border p-2">{s.code}</td><td className="border p-2">{s.name}</td><td className="border p-2 text-gray-500">{s.description || '-'}</td><td className="border p-2">{s.dept}</td><td className="border p-2">{s.principal}</td>
                                                <td className="border p-2 text-center">
                                                    <div className="flex justify-center gap-2">
                                                        <button onClick={() => fetchSDCodeLogs(s)} className="p-1 bg-gray-100 text-gray-600 rounded hover:bg-gray-200" title="View Change Logs"><Clock size={16} /></button>
                                                        {permissions.includes('edit_sd_code') && <button onClick={() => { setEditingSDCode(s); setShowSDCodeModal(true); }} className="p-1 bg-blue-100 text-blue-600 rounded hover:bg-blue-200"><Edit2 size={16} /></button>}
                                                        {permissions.includes('delete_sd_code') && <button onClick={() => deleteSDCode(s.log_pric)} disabled={isDeleting} className="p-1 bg-red-100 text-red-600 rounded hover:bg-red-200 disabled:opacity-70 disabled:cursor-not-allowed"><Trash2 size={16} /></button>}
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                        {tabData.filteredSDs.length === 0 && (<tr><td colSpan="8" className="text-center p-4 text-gray-500 italic">No records found.</td></tr>)}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}

                    {/* Content: Rate Carts */}
                    {activeDataTab === 'rate_carts' && permissions.includes('view_rate_carts') && (
                        <div className="animation-fade-in">
                            <div className="flex items-center justify-between mb-6">
                                <h2 className="text-2xl font-bold text-gray-800">Rate Carts</h2>
                                {permissions.includes('add_rate_cart') && <button onClick={() => { setEditingRateCart(null); setShowRateCartModal(true); }} className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition"><Plus size={20} /> Add Rate Cart</button>}
                            </div>
                            <div className="overflow-x-auto">
                                <table className="w-full border-collapse border">
                                    <thead className="bg-gray-100">
                                        <tr>
                                            <th className="border p-3 text-left">Location</th>
                                            <th className="border p-3 text-left">Rate Cart Amount</th>
                                            <th className="border p-3 text-center w-32">Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {rateCarts.length === 0 ? (<tr><td colSpan="3" className="text-center p-4 text-gray-500">No Rate Carts Found</td></tr>) : 
                                            rateCarts.map((rc, i) => (
                                                <tr key={i} className="hover:bg-gray-50">
                                                    <td className="border p-3 font-semibold text-gray-700">{rc.location}</td>
                                                    <td className="border p-3">{formatNumber(rc.cost)}</td>
                                                    <td className="border p-3 text-center">
                                                        <div className="flex justify-center gap-2">
                                                            <button onClick={() => fetchRateCartLogs(rc)} className="p-2 bg-gray-100 text-gray-600 rounded hover:bg-gray-200" title="View Change Logs"><Clock size={16} /></button>
                                                            {permissions.includes('edit_rate_cart') && <button onClick={() => { setEditingRateCart(rc); setShowRateCartModal(true); }} className="p-2 bg-blue-100 text-blue-600 rounded hover:bg-blue-200"><Edit2 size={16} /></button>}
                                                            {permissions.includes('delete_rate_cart') && <button onClick={() => deleteRateCart(rc.location)} disabled={isDeleting} className="p-2 bg-red-100 text-red-600 rounded hover:bg-red-200 disabled:opacity-70 disabled:cursor-not-allowed"><Trash2 size={16} /></button>}
                                                        </div>
                                                    </td>
                                                </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}

                    {/* Content: Cost Reports */}
                    {activeDataTab === 'cost_reports' && (permissions.includes('view_gates') || permissions.includes('view_items')) && (
                        <div className="animation-fade-in">
                            <div className="flex items-center justify-between mb-6">
                                <h2 className="text-2xl font-bold text-gray-800">Cost Change Reports</h2>
                            </div>

                            <div className="flex gap-2 mb-6 justify-between">
                                <div className="flex gap-2">
                                    {permissions.includes('view_gates') && (
                                        <button onClick={() => setCostReportSubTab('gates')} className={`px-4 py-2 rounded-lg font-medium transition ${costReportSubTab === 'gates' ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}>Gate Cost Changes</button>
                                    )}
                                    {permissions.includes('view_items') && (
                                        <button onClick={() => setCostReportSubTab('items')} className={`px-4 py-2 rounded-lg font-medium transition ${costReportSubTab === 'items' ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}>Item Transport Cost Changes</button>
                                    )}
                                </div>
                                {costReportSubTab === 'gates' && permissions.includes('view_gates') && (
                                    <button onClick={handleExportGateCostReport} disabled={isExportingGateCostReport} className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition disabled:opacity-70 disabled:cursor-not-allowed"><Download size={20} /> {isExportingGateCostReport ? 'Downloading...' : 'Download Excel'}</button>
                                )}
                                {costReportSubTab === 'items' && permissions.includes('view_items') && (
                                    <button onClick={handleExportItemCostReport} disabled={isExportingItemCostReport} className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition disabled:opacity-70 disabled:cursor-not-allowed"><Download size={20} /> {isExportingItemCostReport ? 'Downloading...' : 'Download Excel'}</button>
                                )}
                            </div>

                            {isLoadingCostReport ? (
                                <div className="text-center p-8 text-gray-500">Loading cost change report...</div>
                            ) : (
                                <>
                                    {costReportSubTab === 'gates' && permissions.includes('view_gates') && (
                                        <>
                                        <div className="overflow-x-auto">
                                            <table className="w-full border-collapse border text-sm">
                                                <thead className="bg-gray-100">
                                                    <tr>
                                                        <th className="border p-2 text-left"><div>Date</div><input type="text" placeholder="Filter..." className="w-full mt-1 p-1 border rounded text-xs font-normal" value={gateCostReportFilters.change_date} onChange={(e) => setGateCostReportFilters({...gateCostReportFilters, change_date: e.target.value})} /></th>
                                                        <th className="border p-2 text-left"><div>Gate Name</div><input type="text" placeholder="Filter..." className="w-full mt-1 p-1 border rounded text-xs font-normal" value={gateCostReportFilters.gate_name} onChange={(e) => setGateCostReportFilters({...gateCostReportFilters, gate_name: e.target.value})} /></th>
                                                        <th className="border p-2 text-left"><div>From</div><input type="text" placeholder="Filter..." className="w-full mt-1 p-1 border rounded text-xs font-normal" value={gateCostReportFilters.from_loc} onChange={(e) => setGateCostReportFilters({...gateCostReportFilters, from_loc: e.target.value})} /></th>
                                                        <th className="border p-2 text-left"><div>To</div><input type="text" placeholder="Filter..." className="w-full mt-1 p-1 border rounded text-xs font-normal" value={gateCostReportFilters.to_loc} onChange={(e) => setGateCostReportFilters({...gateCostReportFilters, to_loc: e.target.value})} /></th>
                                                        <th className="border p-2 text-left"><div>Changed By</div><input type="text" placeholder="Filter..." className="w-full mt-1 p-1 border rounded text-xs font-normal" value={gateCostReportFilters.changed_by} onChange={(e) => setGateCostReportFilters({...gateCostReportFilters, changed_by: e.target.value})} /></th>
                                                        <th className="border p-2 text-left"><div>Old Cost</div><input type="text" placeholder="Filter..." className="w-full mt-1 p-1 border rounded text-xs font-normal" value={gateCostReportFilters.old_value} onChange={(e) => setGateCostReportFilters({...gateCostReportFilters, old_value: e.target.value})} /></th>
                                                        <th className="border p-2 text-left"><div>New Cost</div><input type="text" placeholder="Filter..." className="w-full mt-1 p-1 border rounded text-xs font-normal" value={gateCostReportFilters.new_value} onChange={(e) => setGateCostReportFilters({...gateCostReportFilters, new_value: e.target.value})} /></th>
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {tabData.displayedGateCostChanges.length === 0 ? (
                                                        <tr><td colSpan="7" className="text-center p-4 text-gray-500 italic">No gate cost changes recorded.</td></tr>
                                                    ) : (
                                                        tabData.displayedGateCostChanges.map((log) => (
                                                            <tr key={log.id} className="hover:bg-gray-50">
                                                                <td className="border p-2 whitespace-nowrap">{log.change_date}</td>
                                                                <td className="border p-2 font-semibold">{log.gate_name}</td>
                                                                <td className="border p-2">{log.from_loc}</td>
                                                                <td className="border p-2">{log.to_loc}</td>
                                                                <td className="border p-2">{log.changed_by}</td>
                                                                <td className="border p-2 text-red-600 bg-red-50">{log.old_value || '(empty)'}</td>
                                                                <td className="border p-2 text-green-600 bg-green-50">{log.new_value || '(empty)'}</td>
                                                            </tr>
                                                        ))
                                                    )}
                                                </tbody>
                                            </table>
                                        </div>
                                        {visibleCounts.gateCostReport < tabData.filteredGateCostChanges.length && (
                                            <div className="flex justify-center mb-2">
                                                <button onClick={() => loadMore('gateCostReport')} className="px-6 py-2 bg-blue-100 text-blue-700 font-semibold rounded-lg hover:bg-blue-200 transition">
                                                    Load More ({tabData.filteredGateCostChanges.length - visibleCounts.gateCostReport} remaining)
                                                </button>
                                            </div>
                                        )}
                                        </>
                                    )}

                                    {costReportSubTab === 'items' && permissions.includes('view_items') && (
                                        <>
                                        <div className="overflow-x-auto">
                                            <table className="w-full border-collapse border text-sm">
                                                <thead className="bg-gray-100">
                                                    <tr>
                                                        <th className="border p-2 text-left"><div>Date</div><input type="text" placeholder="Filter..." className="w-full mt-1 p-1 border rounded text-xs font-normal" value={itemCostReportFilters.change_date} onChange={(e) => setItemCostReportFilters({...itemCostReportFilters, change_date: e.target.value})} /></th>
                                                        <th className="border p-2 text-left"><div>Item Code</div><input type="text" placeholder="Filter..." className="w-full mt-1 p-1 border rounded text-xs font-normal" value={itemCostReportFilters.item_code} onChange={(e) => setItemCostReportFilters({...itemCostReportFilters, item_code: e.target.value})} /></th>
                                                        <th className="border p-2 text-left"><div>Item Name</div><input type="text" placeholder="Filter..." className="w-full mt-1 p-1 border rounded text-xs font-normal" value={itemCostReportFilters.item_name} onChange={(e) => setItemCostReportFilters({...itemCostReportFilters, item_name: e.target.value})} /></th>
                                                        <th className="border p-2 text-left"><div>Principal</div><input type="text" placeholder="Filter..." className="w-full mt-1 p-1 border rounded text-xs font-normal" value={itemCostReportFilters.principal} onChange={(e) => setItemCostReportFilters({...itemCostReportFilters, principal: e.target.value})} /></th>
                                                        <th className="border p-2 text-left"><div>Brand</div><input type="text" placeholder="Filter..." className="w-full mt-1 p-1 border rounded text-xs font-normal" value={itemCostReportFilters.brand} onChange={(e) => setItemCostReportFilters({...itemCostReportFilters, brand: e.target.value})} /></th>
                                                        <th className="border p-2 text-left"><div>Gate</div><input type="text" placeholder="Filter..." className="w-full mt-1 p-1 border rounded text-xs font-normal" value={itemCostReportFilters.gate_name} onChange={(e) => setItemCostReportFilters({...itemCostReportFilters, gate_name: e.target.value})} /></th>
                                                        <th className="border p-2 text-left"><div>From</div><input type="text" placeholder="Filter..." className="w-full mt-1 p-1 border rounded text-xs font-normal" value={itemCostReportFilters.from_loc} onChange={(e) => setItemCostReportFilters({...itemCostReportFilters, from_loc: e.target.value})} /></th>
                                                        <th className="border p-2 text-left"><div>To</div><input type="text" placeholder="Filter..." className="w-full mt-1 p-1 border rounded text-xs font-normal" value={itemCostReportFilters.to_loc} onChange={(e) => setItemCostReportFilters({...itemCostReportFilters, to_loc: e.target.value})} /></th>
                                                        <th className="border p-2 text-left"><div>Changed By</div><input type="text" placeholder="Filter..." className="w-full mt-1 p-1 border rounded text-xs font-normal" value={itemCostReportFilters.changed_by} onChange={(e) => setItemCostReportFilters({...itemCostReportFilters, changed_by: e.target.value})} /></th>
                                                        <th className="border p-2 text-left"><div>Old Cost</div><input type="text" placeholder="Filter..." className="w-full mt-1 p-1 border rounded text-xs font-normal" value={itemCostReportFilters.old_value} onChange={(e) => setItemCostReportFilters({...itemCostReportFilters, old_value: e.target.value})} /></th>
                                                        <th className="border p-2 text-left"><div>New Cost</div><input type="text" placeholder="Filter..." className="w-full mt-1 p-1 border rounded text-xs font-normal" value={itemCostReportFilters.new_value} onChange={(e) => setItemCostReportFilters({...itemCostReportFilters, new_value: e.target.value})} /></th>
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {tabData.displayedItemCostChanges.length === 0 ? (
                                                        <tr><td colSpan="11" className="text-center p-4 text-gray-500 italic">No item transport cost changes recorded.</td></tr>
                                                    ) : (
                                                        tabData.displayedItemCostChanges.map((log) => (
                                                            <tr key={log.id} className="hover:bg-gray-50">
                                                                <td className="border p-2 whitespace-nowrap">{log.change_date}</td>
                                                                <td className="border p-2 font-semibold">{log.item_code}</td>
                                                                <td className="border p-2">{log.item_name}</td>
                                                                <td className="border p-2">{log.principal}</td>
                                                                <td className="border p-2">{log.brand}</td>
                                                                <td className="border p-2">{log.gate_name || '-'}</td>
                                                                <td className="border p-2">{log.from_loc || '-'}</td>
                                                                <td className="border p-2">{log.to_loc || '-'}</td>
                                                                <td className="border p-2">{log.changed_by}</td>
                                                                <td className="border p-2 text-red-600 bg-red-50">{log.old_value || '(empty)'}</td>
                                                                <td className="border p-2 text-green-600 bg-green-50">{log.new_value || '(empty)'}</td>
                                                            </tr>
                                                        ))
                                                    )}
                                                </tbody>
                                            </table>
                                        </div>
                                        {visibleCounts.itemCostReport < tabData.filteredItemCostChanges.length && (
                                            <div className="flex justify-center mb-2">
                                                <button onClick={() => loadMore('itemCostReport')} className="px-6 py-2 bg-blue-100 text-blue-700 font-semibold rounded-lg hover:bg-blue-200 transition">
                                                    Load More ({tabData.filteredItemCostChanges.length - visibleCounts.itemCostReport} remaining)
                                                </button>
                                            </div>
                                        )}
                                        </>
                                    )}
                                </>
                            )}
                        </div>
                    )}
                </div>

                {/* Modals rendered at the bottom of the data page to ensure they appear regardless of tab switching logic */}
                {showAddGateModal && <GateModal gate={editingGate} onSave={saveGate} isSaving={isSaving} onClose={() => { setShowAddGateModal(false); setEditingGate(null); setOriginalGateName(null); }} />}
                {showLogModal && <LogTableModal logs={logsData} title={currentLogGateName} onClose={() => setShowLogModal(false)} />}
                {showAddItemModal && <ItemModal item={editingItem} onSave={saveItem} isSaving={isSaving} onClose={() => { setShowAddItemModal(false); setEditingItem(null); setOriginalItemCode(null); }} />}
                {showItemLogModal && <LogTableModal logs={itemLogsData} title={currentLogItemName} onClose={() => setShowItemLogModal(false)} />}
                {showBranchCodeModal && <BranchCodeModal codeObj={editingBranchCode} onSave={saveBranchCode} isSaving={isSaving} onClose={() => setShowBranchCodeModal(false)} />}
                {showSDCodeModal && <SDCodeModal codeObj={editingSDCode} onSave={saveSDCode} isSaving={isSaving} onClose={() => setShowSDCodeModal(false)} />}
                {showRateCartModal && <RateCartModal rateCart={editingRateCart} onSave={saveRateCart} onClose={() => setShowRateCartModal(false)} isSaving={isSaving} />}
                {showRateCartLogModal && <LogTableModal logs={rateCartLogsData} title={currentLogRateCartLocation} onClose={() => setShowRateCartLogModal(false)} />}
                {showBranchCodeLogModal && <LogTableModal logs={branchCodeLogsData} title={currentLogBranchPric} onClose={() => setShowBranchCodeLogModal(false)} />}
                {showSDCodeLogModal && <LogTableModal logs={sdCodeLogsData} title={currentLogSDPric} onClose={() => setShowSDCodeLogModal(false)} />}
                {confirmDialog && <ConfirmDialog message={confirmDialog.message} onConfirm={confirmDialog.onConfirm} onCancel={confirmDialog.onCancel} isDeleting={isDeleting} />}
            </div>
        </div>
      );
  }


  // Way Bill View
  if (currentPage === 'waybill' && permissions.includes('view_waybill')) {
    const matchesSearch = (doc) => `${doc.doc_num} ${doc.doc_date || ''}`.toLowerCase().includes(waybillSearchTerm.toLowerCase());
    const available = docNums.filter(doc => !waybillDocNums.includes(doc.doc_num) && matchesSearch(doc));
    return (
      <div className="min-h-screen bg-gray-50 p-6">
        <div className="max-w-7xl mx-auto">
          {notification && <div className={`fixed top-4 right-4 px-6 py-3 rounded-lg shadow-lg text-white z-50 ${getNotificationColor(notification.type)}`}>{notification.message}</div>}
          {renderNavigation()}
          <h1 className="text-3xl font-bold text-gray-800 mb-2">Way Bill</h1>
          <p className="text-gray-600 mb-6">Choose the Doc Nums on the truck, then download the Way Bill. Cartons are added up per brand from the full transfer amounts.</p>
          <div className="bg-white rounded-lg border p-6 mb-6">
            <h2 className="text-xl font-bold mb-4">Select Doc Nums (Transfer IDs)</h2>
            <div className="relative mb-4">
              <div className="relative">
                <input type="text" placeholder="Search and add a Doc Num (e.g. PG - 22##### or PDG - 12####)..." value={waybillSearchTerm} onChange={(e) => { setWaybillSearchTerm(e.target.value); setShowWaybillDropdown(true); }} onFocus={() => setShowWaybillDropdown(true)} onBlur={() => setTimeout(() => setShowWaybillDropdown(false), 200)} className="w-full p-3 pl-10 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none" />
                <div className="absolute left-3 top-3 text-gray-400"><Search size={20} /></div>
              </div>
              {showWaybillDropdown && (
                <div className="absolute z-10 w-full mt-1 bg-white border rounded-lg shadow-xl max-h-60 overflow-y-auto">
                  {available.map((doc) => (
                    <div key={doc.doc_num} className="p-3 hover:bg-blue-50 cursor-pointer border-b last:border-0" onMouseDown={(e) => { e.preventDefault(); setWaybillDocNums(prev => [...prev, doc.doc_num]); setWaybillSearchTerm(''); setShowWaybillDropdown(false); }}>
                      <span className="font-semibold text-gray-800">{doc.doc_num}</span>{doc.doc_date && <span className="text-gray-500 ml-2">- {doc.doc_date}</span>}
                    </div>
                  ))}
                  {available.length === 0 && (<div className="p-3 text-gray-500 italic">No matching Doc Nums found.</div>)}
                </div>
              )}
            </div>
            <div className="flex flex-wrap gap-2 mb-6">
              {waybillDocNums.length === 0 && (<p className="text-gray-500 text-sm italic">No Doc Nums selected</p>)}
              {waybillDocNums.map(id => {
                const docObj = docNums.find(d => String(d.doc_num) === String(id));
                return (
                  <div key={id} className="flex items-center gap-2 bg-blue-100 text-blue-800 px-3 py-1 rounded-full border border-blue-200">
                    <span className="font-semibold">{docObj && docObj.doc_date ? `${id} - ${docObj.doc_date}` : id}</span>
                    <button onClick={() => setWaybillDocNums(prev => prev.filter(d => d !== id))} className="hover:text-red-600 transition" title="Remove"><X size={16} /></button>
                  </div>
                );
              })}
            </div>
            <div className="mb-6 max-w-md">
              <label htmlFor="waybill-branch" className="block text-sm font-semibold text-gray-700 mb-1">SD/Branch Name</label>
              <select id="waybill-branch" value={waybillBranch} onChange={(e) => setWaybillBranch(e.target.value)} className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none">
                <option value="">Auto (from the Doc Nums' warehouse)</option>
                {refWaybillBranches.map((b) => (<option key={b.id} value={b.name}>{b.name}</option>))}
              </select>
            </div>
            <div className="flex justify-end gap-3">
              {waybillDocNums.length > 0 && (<button type="button" onClick={() => setWaybillDocNums([])} className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition">Clear</button>)}
              <button type="button" onClick={handleDownloadWaybill} disabled={waybillDocNums.length === 0 || isDownloadingWaybill} className="flex items-center gap-2 px-5 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition disabled:bg-gray-300 disabled:cursor-not-allowed">
                <FileDown size={18} />{isDownloadingWaybill ? 'Preparing...' : 'Download Way Bill'}
              </button>
            </div>
          </div>
          {waybillDocNums.length > 0 && (() => {
            const fmt = (n) => Number(n).toLocaleString('en-US', { maximumFractionDigits: 2 });
            const columns = waybillPreview ? [waybillPreview.lines.slice(0, 20), waybillPreview.lines.slice(20)].filter(c => c.length) : [];
            return (
              <div className="bg-white rounded-lg border p-6 mb-6" data-testid="waybill-preview">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-xl font-bold">Preview</h2>
                  {isLoadingWaybillPreview && <span className="text-sm text-gray-500">Updating...</span>}
                </div>
                {waybillPreviewError && <p className="text-red-600">{waybillPreviewError}</p>}
                {!waybillPreviewError && !waybillPreview && <p className="text-gray-500 italic">Loading preview...</p>}
                {waybillPreview && (
                  <div className={isLoadingWaybillPreview ? 'opacity-60' : ''}>
                    <div className="flex flex-wrap gap-x-10 gap-y-1 mb-4 text-gray-800">
                      <span><span className="font-semibold">SD/Branch Name :</span> {waybillPreview.branch || '—'}</span>
                      <span><span className="font-semibold">Total Ton :</span> {fmt(waybillPreview.total_ton)}</span>
                      <span><span className="font-semibold">Date :</span> {waybillPreview.date}</span>
                    </div>
                    <div className={`grid gap-6 ${columns.length > 1 ? 'md:grid-cols-2' : 'max-w-xl'}`}>
                      {columns.map((col, ci) => (
                        <table key={ci} className="w-full border text-sm self-start">
                          <thead className="bg-gray-100">
                            <tr><th className="border px-3 py-2 text-left w-12">No.</th><th className="border px-3 py-2 text-left">Brand</th><th className="border px-3 py-2 text-right w-28">Carton</th></tr>
                          </thead>
                          <tbody>
                            {col.map((line, i) => (
                              <tr key={i}><td className="border px-3 py-1 text-gray-500">{ci * 20 + i + 1}</td><td className="border px-3 py-1">{line.name}</td><td className="border px-3 py-1 text-right">{fmt(line.ctns)}</td></tr>
                            ))}
                          </tbody>
                        </table>
                      ))}
                    </div>
                    <p className="mt-4 text-lg"><span className="font-semibold">Total Carton :</span> {fmt(waybillPreview.total_ctns)}</p>
                  </div>
                )}
              </div>
            );
          })()}
        </div>
      </div>
    );
  }

  // Calculator View
  if (currentPage === 'calculator' && permissions.includes('view_calculator')) {
    const hasCalculated = calculatedProducts.length > 0;
    const rawTableData = hasCalculated ? calculatedProducts : products;
    const hasDirectPricingItems = hasCalculated && calculatedProducts.some(p => p.system_rate !== undefined && p.system_rate !== null);

    const tableData = Object.values(rawTableData.reduce((acc, curr) => {
      if (!acc[curr.code]) { 
        acc[curr.code] = { 
            ...curr,
            original_ctns: curr.original_ctns != null ? curr.original_ctns : curr.ctns,
            original_weight: curr.original_weight != null ? curr.original_weight : curr.weight,
            used_ctns: curr.used_ctns || 0,
            used_weight: curr.used_weight || 0,
            original_total_ctns: curr.original_total_ctns != null ? curr.original_total_ctns : curr.ctns,
            original_total_weight: curr.original_total_weight != null ? curr.original_total_weight : curr.weight
        }; 
      } else {
        acc[curr.code].ctns = (acc[curr.code].ctns || 0) + (curr.ctns || 0);
        acc[curr.code].weight += curr.weight || 0;
        
        acc[curr.code].used_ctns = (acc[curr.code].used_ctns || 0) + (curr.used_ctns || 0);
        acc[curr.code].used_weight = (acc[curr.code].used_weight || 0) + (curr.used_weight || 0);
        
        const currOrigTotalCtns = curr.original_total_ctns != null ? curr.original_total_ctns : curr.ctns;
        const currOrigTotalWeight = curr.original_total_weight != null ? curr.original_total_weight : curr.weight;
        acc[curr.code].original_total_ctns = (acc[curr.code].original_total_ctns || 0) + currOrigTotalCtns;
        acc[curr.code].original_total_weight = (acc[curr.code].original_total_weight || 0) + currOrigTotalWeight;
        
        const currOrigCtns = curr.original_ctns != null ? curr.original_ctns : curr.ctns;
        const currOrigWeight = curr.original_weight != null ? curr.original_weight : curr.weight;
        acc[curr.code].original_ctns = (acc[curr.code].original_ctns || 0) + currOrigCtns;
        acc[curr.code].original_weight = (acc[curr.code].original_weight || 0) + currOrigWeight;
        
        if (curr.total_cost !== undefined) acc[curr.code].total_cost = (acc[curr.code].total_cost || 0) + curr.total_cost;
      }
      return acc;
    }, {})).map(item => {
      // Resolve overrides
      if (editedItems[item.code]) {
          item.display_ctns = editedItems[item.code].ctns;
          item.display_weight = editedItems[item.code].weight;
          item.is_edited = true;
      } else {
          item.display_ctns = item.ctns;
          item.display_weight = item.weight;
          item.is_edited = item.original_ctns !== undefined && Math.abs(item.ctns - item.original_ctns) > 0.001;
      }
      
      if (item.total_cost !== undefined && item.display_ctns > 0) item.display_calculated_rate = item.total_cost / item.display_ctns;
      else item.display_calculated_rate = item.unit_cost; 
      return item;
    }).sort((a, b) => a.code.localeCompare(b.code));

    // Determine accurate total weight (live tracked)
    const currentTotalWeight = tableData.reduce((sum, item) => sum + (item.display_weight || 0), 0);

    return (
      <div className="min-h-screen bg-gray-50 p-6">
        <div className="max-w-7xl mx-auto">
          {notification && <div className={`fixed top-4 right-4 px-6 py-3 rounded-lg shadow-lg text-white z-50 ${getNotificationColor(notification.type)}`}>{notification.message}</div>}
          {renderNavigation()}
          <div className="bg-white rounded-lg shadow-md p-6 mb-6">
            <h1 className="text-3xl font-bold text-gray-800 mb-6">
            Logistics Cost Calculator 
            {currentHistoryId !== null && (
                <span className="text-xl text-blue-600 ml-3 bg-blue-50 px-3 py-1 rounded border border-blue-200 align-middle">
                ID: #{currentHistoryId}
                </span>
            )}
            </h1>
            <div className="bg-white rounded-lg border p-6 mb-6">
              <h2 className="text-xl font-bold mb-4">Select Doc Nums (Transfer IDs) <span className="text-red-500">*</span></h2>
              <div className="relative mb-4">
                <div className="relative">
                  <input type="text" disabled={isLoading || isSaving} placeholder="Search and add a Doc Num (e.g. PG - 22##### or PDG - 12####)..." value={docNumSearchTerm} onChange={(e) => { setDocNumSearchTerm(e.target.value); setShowDocNumDropdown(true); }} onFocus={() => setShowDocNumDropdown(true)} onBlur={() => setTimeout(() => setShowDocNumDropdown(false), 200)} className="w-full p-3 pl-10 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none disabled:bg-gray-100 disabled:cursor-not-allowed" />
                  <div className="absolute left-3 top-3 text-gray-400"><Search size={20} /></div>
                </div>
                {showDocNumDropdown && (
                  <div className="absolute z-10 w-full mt-1 bg-white border rounded-lg shadow-xl max-h-60 overflow-y-auto">
                    {docNums.filter(doc => !selectedDocNums.includes(doc.doc_num)).filter(doc => `${doc.doc_num} ${doc.doc_date || ''}`.toLowerCase().includes(docNumSearchTerm.toLowerCase())).map((doc) => (
                        <div key={doc.doc_num} className="p-3 hover:bg-blue-50 cursor-pointer border-b last:border-0" onMouseDown={(e) => { e.preventDefault(); handleAddDocNum(doc.doc_num); setDocNumSearchTerm(''); setShowDocNumDropdown(false); }}>
                          <span className="font-semibold text-gray-800">{doc.doc_num}</span>{doc.doc_date && <span className="text-gray-500 ml-2">- {doc.doc_date}</span>}
                        </div>
                      ))}
                    {docNums.filter(doc => !selectedDocNums.includes(doc.doc_num) && `${doc.doc_num} ${doc.doc_date || ''}`.toLowerCase().includes(docNumSearchTerm.toLowerCase())).length === 0 && (<div className="p-3 text-gray-500 italic">No matching Doc Nums found.</div>)}
                  </div>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                {selectedDocNums.length === 0 && (<p className="text-gray-500 text-sm italic">No Doc Nums selected</p>)}
                
                {selectedDocNums.map(id => {
                  const docObj = docNums.find(d => String(d.doc_num) === String(id));
                  let displayDate = docObj ? docObj.doc_date : null;

                  if (!displayDate && calculatedProducts && calculatedProducts.length > 0) {
                      const matchedProd = calculatedProducts.find(p => {
                          const baseSinNo = String(p.sin_no).split(' - ')[1] || String(p.sin_no); 
                          const baseId = String(id).split(' - ')[1] || String(id);
                          return baseSinNo.trim() === baseId.trim();
                      });
                      if (matchedProd && matchedProd.doc_date) {
                          const dateStr = String(matchedProd.doc_date);
                          displayDate = dateStr.length >= 10 ? dateStr.substring(0, 10) : dateStr;
                      }
                  }

                  return (
                      <div key={id} className="flex items-center gap-2 bg-blue-100 text-blue-800 px-3 py-1 rounded-full border border-blue-200">
                          <span className="font-semibold">{displayDate ? `${id} - ${displayDate}` : id}</span>
                          <button onClick={() => handleRemoveDocNum(id)} className="hover:text-red-600 transition"><X size={16} /></button>
                      </div>
                  );
                })}
              </div>
            </div>
            
            {products.length > 0 && (
              <div className="flex flex-col gap-6 mb-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="bg-white rounded-lg border p-6"><h2 className="text-xl font-bold mb-4">Select From <span className="text-red-500">*</span></h2><select disabled={isLoading || isSaving} value={selectedFrom} onChange={(e) => handleFromChange(e.target.value)} className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100 disabled:cursor-not-allowed"><option value="">-- Select Origin --</option>{fromLocations.map((loc) => (<option key={loc} value={loc}>{loc}</option>))}</select></div>
                  <div className="bg-white rounded-lg border p-6"><h2 className="text-xl font-bold mb-4">Select To <span className="text-red-500">*</span></h2><select disabled={!selectedFrom || isLoading || isSaving} value={selectedTo} onChange={(e) => handleToChange(e.target.value)} className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100 disabled:cursor-not-allowed"><option value="">-- Select Destination --</option>{toLocations.map((loc) => (<option key={loc} value={loc}>{loc}</option>))}</select></div>
                </div>
                {(selectedFrom && selectedTo) && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="bg-white rounded-lg border p-6"><h2 className="text-xl font-bold mb-4">Select Gate <span className="text-red-500">*</span></h2><select disabled={isLoading || isSaving} value={selectedGate} onChange={(e) => handleGateChange(e.target.value)} className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100 disabled:cursor-not-allowed"><option value="">-- Select a Gate --</option>{gates.filter(gate => gate.from_loc === selectedFrom && gate.to_loc === selectedTo).map((gate) => (<option key={gate.gate_name} value={gate.gate_name}>{gate.gate_name} - {gate.calculation_type === 'gate_pricing' ? ' Gate Pricing' : gate.calculation_type === 'per_trip_pricing' ? ' Per Trip' : gate.calculation_type === 'direct_pricing' ? ' Direct Pricing' : ' Unknown'}</option>))}</select></div>
                    <div className="bg-white rounded-lg border p-6"><h2 className="text-xl font-bold mb-4">Select Channel <span className="text-red-500">*</span></h2><select disabled={isLoading || isSaving} value={selectedChannel} onChange={(e) => setSelectedChannel(e.target.value)} className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100 disabled:cursor-not-allowed"><option value="">-- Select a Channel --</option>{refChannels.map((chan) => (<option key={chan.id} value={chan.name}>{chan.name}</option>))}</select></div>
                  </div>
                )}
              </div>
            )}

            {products.length > 0 && selectedGate && (() => {
              // 1. Get the live gate for comparison
              const liveGate = gates.find(g => g.gate_name === selectedGate && g.from_loc === selectedFrom && g.to_loc === selectedTo);
              
              // 2. Check if we have a saved historical snapshot
              const isHistoricalRecord = currentHistoryId !== null && historicalGate?.cost !== null && historicalGate?.cost !== undefined;
              
              // 3. Determine if the live gate has changed compared to the snapshot
              let hasGateChanged = false;
              
              // NEW: ONLY run the comparison if the master gates list has actually loaded
              if (isHistoricalRecord && gates.length > 0) {
                if (!liveGate) {
                   hasGateChanged = true; // The gate was deleted entirely from the live database
                } else {
                   // Compare values (converted to Numbers to avoid string/decimal mismatch bugs)
                   const histCost = Number(historicalGate.cost);
                   const liveCost = Number(liveGate.cost);
                   
                   if (histCost !== liveCost || historicalGate.uom !== liveGate.uom || historicalGate.unit !== liveGate.unit) {
                       hasGateChanged = true;
                   }
                }
              }

              // 4. Decide what to display: Historical if loaded, otherwise Live
              const displayCost = isHistoricalRecord ? historicalGate.cost : (liveGate?.cost || null);
              const displayUom = isHistoricalRecord ? historicalGate.uom : (liveGate?.uom || null);
              const displayUnit = isHistoricalRecord ? historicalGate.unit : (liveGate?.unit || 1);
              const displayDestination = liveGate?.destination;

              return (
                <div className="bg-blue-50 rounded-lg border-2 border-blue-300 p-6 mb-6">
                  <div className="flex items-center justify-between flex-wrap gap-4">
                    <div>
                      <h3 className="text-lg font-semibold text-gray-800">Calculation Type</h3>
                      <p className="text-gray-600 mt-1">{calculationType === 'gate_pricing' ? 'Gate Pricing Calculation' : calculationType === 'per_trip_pricing' ? 'Per Trip Calculation' : calculationType === 'direct_pricing' ? 'Direct Pricing Calculation' : 'Unknown Type'}</p>
                    </div>
                    
                    {displayCost !== null && (
                      <div className="text-center">
                        <p className="text-sm text-gray-600">
                           Gate Cost {hasGateChanged && <span className="font-bold text-indigo-500">(Historical)</span>}
                        </p>
                        <p className="text-xl font-bold text-green-600">
                          {formatNumber(displayCost)} MMK {displayUom && <span className="text-sm font-medium text-gray-500 ml-1">/ {displayUnit} {displayUom}</span>}
                        </p>
                      </div>
                    )}
                    
                    <div className="text-right">
                      <p className="text-sm text-gray-600">Route</p>
                      <p className="text-xl font-bold text-blue-600">{selectedFrom} &rarr; {selectedTo}</p>
                      {displayDestination && <p className="text-sm font-medium text-gray-500 mt-1">Destination: {displayDestination}</p>}
                    </div>
                  </div>
                </div>
              );
            })()}

            {products.length > 0 && (
              <>
                <div className="bg-white rounded-lg border p-6 mb-6">
                  <h2 className="text-xl font-bold mb-4">{hasCalculated ? "Calculated Results" : "Product Details"}</h2>
                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse border">
                      <thead className="bg-gray-100">
                        <tr>
                          <th className="border p-2 text-left">BU</th>
                          <th className="border p-2 text-left">Item Code</th>
                          <th className="border p-2 text-left">Description</th>
                          <th className="border p-2 text-left">Cartons</th>
                          <th className="border p-2 text-left">Weight</th>
                          <th className="border p-2 text-left">UOM</th>
                          {hasDirectPricingItems && (<th className="border p-2 text-left">System Rate (Ctn)</th>)}
                          {hasCalculated && (<th className="border p-2 text-left">Calculated Rate (Ctn)</th>)}
                          {hasCalculated && (<th className="border p-2 text-left">Cost (MMK)</th>)}
                        </tr>
                      </thead>
                      <tbody>
                        {tableData.map((product, index) => (
                          <tr key={index}>
                            <td className="border p-2 font-semibold text-gray-700">{product.bu || '-'}</td>
                            <td className="border p-2">{product.code}</td>
                            <td className="border p-2">{product.name}</td>
                            <td className="border p-2">
                              {!hasCalculated && currentHistoryId === null ? (
                                <div className="flex flex-col gap-1">
                                  <input
                                    type="number"
                                    min="0"
                                    max={product.original_ctns}
                                    value={product.display_ctns}
                                    onChange={(e) => {
                                       let val = parseFloat(e.target.value);
                                       if (isNaN(val) || val < 0) val = 0;
                                       const origCtns = product.original_ctns;
                                       const origWeight = product.original_weight;
                                       if (val > origCtns) val = origCtns;
                                       
                                       setEditedItems(prev => ({
                                           ...prev,
                                           [product.code]: {
                                               ctns: val,
                                               weight: origCtns > 0 ? origWeight * (val / origCtns) : 0
                                           }
                                       }));
                                    }}
                                    className={`w-24 p-1 border rounded text-sm focus:ring-2 focus:ring-blue-500 outline-none ${product.display_ctns === 0 ? 'bg-red-50 text-red-700 font-bold' : ''}`}
                                  />
                                  {product.used_ctns > 0 && (
                                      <span className="text-xs text-orange-600 font-semibold bg-orange-50 px-1.5 py-0.5 rounded w-fit border border-orange-200">
                                          Submitted: {Number(product.used_ctns).toLocaleString()} / {Number(product.original_total_ctns).toLocaleString()}
                                      </span>
                                  )}
                                  {product.is_edited && (
                                      <span className="text-xs text-blue-500 font-semibold">Original: {Number(product.original_ctns).toLocaleString()}</span>
                                  )}
                                </div>
                              ) : (
                                <div className="flex flex-col gap-1">
                                  <span className={`font-semibold ${product.display_ctns === 0 ? 'text-red-500' : ''}`}>{Number(product.display_ctns).toLocaleString()}</span>
                                  {product.used_ctns > 0 && (
                                      <span className="text-xs text-orange-600 font-semibold bg-orange-50 px-1.5 py-0.5 rounded w-fit border border-orange-200">
                                          Submitted: {Number(product.used_ctns).toLocaleString()} / {Number(product.original_total_ctns).toLocaleString()}
                                      </span>
                                  )}
                                  {product.is_edited && (
                                      <span className="text-xs text-blue-500 font-semibold">Original: {Number(product.original_ctns).toLocaleString()}</span>
                                  )}
                                </div>
                              )}
                            </td>
                            <td className="border p-2">
                                <div className="flex flex-col gap-1">
                                  <span className={`${product.display_weight === 0 ? 'text-red-500 font-semibold' : ''}`}>{formatNumber(product.display_weight)}</span>
                                  {product.used_weight > 0 && (
                                      <span className="text-xs text-orange-600 font-semibold bg-orange-50 px-1.5 py-0.5 rounded w-fit border border-orange-200">
                                          Submitted: {formatNumber(product.used_weight)} / {formatNumber(product.original_total_weight)}
                                      </span>
                                  )}
                                  {product.is_edited && (
                                      <span className="text-xs text-blue-500 font-semibold">Original: {formatNumber(product.original_weight)}</span>
                                  )}
                                </div>
                            </td>
                            <td className="border p-2">Kg</td>
                            {hasDirectPricingItems && (<td className="border p-2">{product.system_rate !== undefined && product.system_rate !== null ? formatNumber(product.system_rate) : '-'}</td>)}
                            {hasCalculated && (<td className="border p-2">{product.display_calculated_rate !== undefined && product.display_calculated_rate !== null ? formatNumber(product.display_calculated_rate) : '-'}</td>)}
                            {hasCalculated && (<td className="border p-2 font-semibold">{product.total_cost !== undefined ? formatNumber(product.total_cost) : '-'}</td>)}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
                
                <div className="bg-white rounded-lg border p-6 mb-6">
                  <h2 className="text-xl font-bold mb-2">POSM Calculation <span className="text-sm font-normal text-gray-500">(Optional)</span></h2>
                  <p className="text-sm text-gray-500 mb-4">Add POSM items below. Their combined cost is allocated across items and added to the Total Cost.</p>

                  <div className="grid grid-cols-1 md:grid-cols-5 gap-3 mb-4">
                    <select disabled={currentHistoryId !== null || isLoading || isSaving} value={posmDraft.department} onChange={(e) => setPosmDraft({ ...posmDraft, department: e.target.value })} className="p-2 border rounded-lg disabled:bg-gray-100 disabled:cursor-not-allowed">
                      <option value="">-- Department --</option>
                      {refDepartments.map((d) => (<option key={d.id} value={d.name}>{d.name}</option>))}
                    </select>
                    <input disabled={currentHistoryId !== null || isLoading || isSaving} type="text" placeholder="Item Name" value={posmDraft.item_name} onChange={(e) => setPosmDraft({ ...posmDraft, item_name: e.target.value })} className="p-2 border rounded-lg md:col-span-2 disabled:bg-gray-100 disabled:cursor-not-allowed" />
                    <select disabled={currentHistoryId !== null || isLoading || isSaving} value={posmDraft.uom} onChange={(e) => setPosmDraft({ ...posmDraft, uom: e.target.value })} className="p-2 border rounded-lg disabled:bg-gray-100 disabled:cursor-not-allowed">
                      <option value="">-- Unit --</option>
                      {refUOMs.map((u) => (<option key={u.id} value={u.name}>{u.name}</option>))}
                    </select>
                    <div className="flex gap-2">
                      <input disabled={currentHistoryId !== null || isLoading || isSaving} type="number" min="0" placeholder="Qty" value={posmDraft.quantity} onChange={(e) => setPosmDraft({ ...posmDraft, quantity: e.target.value })} className="p-2 border rounded-lg w-full disabled:bg-gray-100 disabled:cursor-not-allowed" />
                      {currentHistoryId === null && (
                        <button disabled={isLoading || isSaving} onClick={handleAddPosmItem} className="px-3 bg-orange-600 text-white rounded-lg hover:bg-orange-700 disabled:opacity-70 disabled:cursor-not-allowed"><Plus size={18} /></button>
                      )}
                    </div>
                  </div>

                  {posmItems.length > 0 && (
                    <div className="overflow-x-auto mb-4">
                      <table className="w-full text-sm border">
                        <thead className="bg-gray-100">
                          <tr>
                            <th className="border p-2 text-left">Department</th>
                            <th className="border p-2 text-left">Item Name</th>
                            <th className="border p-2 text-left">Unit</th>
                            <th className="border p-2 text-right">Quantity</th>
                            {calculatedPosmProducts.length > 0 && <th className="border p-2 text-right">Unit Cost</th>}
                            {calculatedPosmProducts.length > 0 && <th className="border p-2 text-right">Total Cost</th>}
                            {currentHistoryId === null && <th className="border p-2"></th>}
                          </tr>
                        </thead>
                        <tbody>
                          {posmItems.map((item, i) => {
                            const calc = calculatedPosmProducts[i];
                            return (
                              <tr key={i}>
                                <td className="border p-2">{item.department}</td>
                                <td className="border p-2">{item.item_name}</td>
                                <td className="border p-2">{item.uom}</td>
                                <td className="border p-2 text-right">{formatNumber(item.quantity)}</td>
                                {calculatedPosmProducts.length > 0 && <td className="border p-2 text-right">{calc ? formatNumber(calc.unit_cost) : '-'}</td>}
                                {calculatedPosmProducts.length > 0 && <td className="border p-2 text-right">{calc ? formatNumber(calc.total_cost) : '-'}</td>}
                                {currentHistoryId === null && (
                                  <td className="border p-2 text-center">
                                    <button onClick={() => handleRemovePosmItem(i)} className="text-red-500 hover:text-red-700"><Trash2 size={16} /></button>
                                  </td>
                                )}
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}

                  <div className="max-w-xs">
                    <label className="block text-sm font-semibold mb-2 text-gray-700">Total Cost of POSM Calculation</label>
                    <input
                      type="number"
                      disabled={currentHistoryId !== null || isLoading || isSaving}
                      value={posmTotalCost}
                      onChange={(e) => { setPosmTotalCost(e.target.value); setCalculatedProducts([]); setCalculatedTotalCost(null); setCalculatedPosmProducts([]); }}
                      placeholder="Enter total POSM cost..."
                      className={`w-full p-3 border rounded-lg ${(currentHistoryId !== null || isLoading || isSaving) ? 'bg-gray-100 cursor-not-allowed text-gray-500' : ''}`}
                    />
                    <p className="text-xs text-gray-500 mt-1">Allocated across all POSM items above, and added to the final Total Cost.</p>
                  </div>
                </div>

                <div className="bg-white rounded-lg border p-6 mb-6">
                  <h2 className="text-xl font-bold mb-4">Total Summary</h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="bg-gradient-to-r from-purple-50 to-purple-100 rounded-lg border border-purple-200 p-6 flex flex-col justify-center"><div className="flex justify-between items-center mb-2"><span className="text-lg font-semibold text-gray-700 mb-2">Total Weight</span><span className="text-3xl font-bold text-purple-600">{formatNumber(currentTotalWeight)} Kg</span></div></div>
                    {calculatedTotalCost !== null && (
                      <div className="bg-gradient-to-r from-blue-50 to-blue-100 rounded-lg border border-blue-200 p-6 flex flex-col justify-center">
                        <div className="flex justify-between items-center mb-2"><span className="text-lg font-semibold text-gray-700">Total Cost</span><span className="text-3xl font-bold text-blue-600">{formatNumber(calculatedTotalCost)} MMK</span></div>
                        {(additionalCharges || posmTotalCost) && (
                          <div className="mt-2 pt-2 border-t border-blue-200 text-sm text-gray-600 space-y-1">
                            <div className="flex justify-between"><span>Subtotal (Transport):</span><span>{formatNumber(calculatedTotalCost - (parseFloat(additionalCharges) || 0) - (posmItems.length > 0 ? (parseFloat(posmTotalCost) || 0) : 0))} MMK</span></div>
                            {additionalCharges && (<div className="flex justify-between"><span>Additional Charges:</span><span>{formatNumber(additionalCharges)} MMK</span></div>)}
                            {posmItems.length > 0 && (<div className="flex justify-between"><span>POSM Calculation:</span><span>{formatNumber(posmTotalCost)} MMK</span></div>)}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                <div className="bg-white rounded-lg border p-6 mb-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label className={`block text-sm font-semibold mb-2 ${(!isManualTotalCostEnabled || currentHistoryId !== null) ? 'text-gray-400' : 'text-gray-700'}`}>Total Cost (Manual Override)</label>
                      <input 
                        type="number" 
                        value={manualTotalCost} 
                        onChange={(e) => setManualTotalCost(e.target.value)} 
                        placeholder={isManualTotalCostEnabled ? "Enter base transport amount..." : "Not applicable for selected items"} 
                        className={`w-full p-3 border rounded-lg ${(!isManualTotalCostEnabled || currentHistoryId !== null || isLoading || isSaving) ? 'bg-gray-100 cursor-not-allowed text-gray-500' : ''}`} 
                        disabled={!isManualTotalCostEnabled || currentHistoryId !== null || isLoading || isSaving} 
                      />
                      <p className={`text-xs mt-1 ${(!isManualTotalCostEnabled || currentHistoryId !== null) ? 'text-gray-400' : 'text-gray-500'}`}>
                        {isManualTotalCostEnabled ? "Overrides calculated item costs." : "Only enabled if selected items have specific transport costs."}
                      </p>
                    </div>
                    <div>
                      <label className={`block text-sm font-semibold mb-2 ${currentHistoryId !== null ? 'text-gray-400' : 'text-gray-700'}`}>Additional Charges (Optional)</label>
                      <input 
                        type="number" 
                        value={additionalCharges} 
                        onChange={(e) => setAdditionalCharges(e.target.value)} 
                        placeholder="e.g. Labor, Toll fees..." 
                        className={`w-full p-3 border rounded-lg ${(currentHistoryId !== null || isLoading || isSaving) ? 'bg-gray-100 cursor-not-allowed text-gray-500' : ''}`} 
                        disabled={currentHistoryId !== null || isLoading || isSaving} 
                      />
                      <p className={`text-xs mt-1 ${currentHistoryId !== null ? 'text-gray-400' : 'text-gray-500'}`}>Added to the final total.</p>
                    </div>
                    {estimatedTotalCost !== null && (manualTotalCost || additionalCharges) && (
                      <div className="bg-gray-50 p-4 rounded-lg border border-gray-200 flex flex-col justify-center col-span-1 md:col-span-2">
                        <span className="text-sm text-gray-600">Standard Estimated Total Cost (Inc. Extras):</span>
                        <span className="text-xl font-bold text-gray-700">{formatNumber(estimatedTotalCost)} MMK</span>
                      </div>
                    )}
                  </div>
                </div>
                 {currentHistoryId === null ? (
                    <div className="flex gap-4 mb-6">
                        <button onClick={calculateCosts} disabled={isLoading} className="flex-1 flex items-center justify-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition disabled:opacity-70 disabled:cursor-not-allowed">
                            <Calculator size={20} /> {isLoading ? 'Calculating...' : 'Calculate Costs'}
                        </button>
                        {calculatedTotalCost !== null && (
                            <button disabled={isSaving} onClick={() => handleSaveCalculation(false)} className="flex items-center justify-center gap-2 px-6 py-3 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition disabled:opacity-70 disabled:cursor-not-allowed">
                                <Save size={20} /> Save as New
                            </button>
                        )}
                    </div>
                ) : (
                    <div className="flex gap-4 mb-6 p-4 bg-gray-100 rounded-lg justify-center border border-gray-200">
                        <span className="text-gray-500 font-semibold flex items-center gap-2">
                            <History size={20} /> Loaded Saved Calculation ID: #{currentHistoryId} (View Only)
                        </span>
                    </div>
                )}
                </>
              )}
          </div>
          {confirmDialog && <ConfirmDialog message={confirmDialog.message} onConfirm={confirmDialog.onConfirm} onCancel={confirmDialog.onCancel} isDeleting={isDeleting} />}
        </div>
      </div>
    );
  }



  // --- Fallback View ---
  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto">
        {notification && <div className={`fixed top-4 right-4 px-6 py-3 rounded-lg shadow-lg text-white z-50 ${getNotificationColor(notification.type)}`}>{notification.message}</div>}
        {renderNavigation()}
        <div className="bg-white rounded-lg shadow-md p-6 flex flex-col items-center justify-center min-h-[50vh]">
            <Activity size={64} className="text-gray-300 mb-4" />
            <h2 className="text-2xl font-bold text-gray-700 mb-2">Welcome to Logistics Cost Calculator</h2>
            <p className="text-gray-500">Please select a module from the navigation menu above to get started.</p>
        </div>
      </div>
    </div>
  );
};

export default PricingApp;