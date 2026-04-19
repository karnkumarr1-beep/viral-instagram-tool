/**
 * ============================================================
 * admin-panel.js — Admin Panel Logic
 * ============================================================
 * Drives all admin pages:
 *  • admin-login.html  → loginAdmin()
 *  • admin-dashboard.html → initAdminDashboard()
 *  • admin-users.html  → initAdminUsers()
 *  • admin-settings.html → initAdminSettings()
 *
 * Depends on: config.js, auth.js (must be loaded first)
 * ============================================================
 */


/* ================================================================
   SECTION 1 — SHARED ADMIN NAV INIT
   Called by every admin panel page
   ================================================================ */

/**
 * Sets up the admin topbar, sidebar active link, logout button,
 * and mobile sidebar toggle.
 */
function initAdminNav() {
  requireAdmin(); // redirect to admin-login.html if not authenticated

  /* -- Active sidebar link -- */
  const page = window.location.pathname.split('/').pop() || 'admin-dashboard.html';
  document.querySelectorAll('.admin-nav-item[data-page]').forEach(link => {
    link.classList.toggle('active', link.dataset.page === page);
  });

  /* -- Logout -- */
  document.getElementById('adminLogoutBtn')?.addEventListener('click', logoutAdmin);

  /* -- Mobile sidebar toggle -- */
  document.getElementById('adminSidebarToggle')?.addEventListener('click', () => {
    document.getElementById('adminSidebar')?.classList.toggle('open');
  });
}


/* ================================================================
   SECTION 2 — ADMIN LOGIN PAGE  (admin-login.html)
   ================================================================ */

document.addEventListener('DOMContentLoaded', () => {
  /* -- If already logged in as admin, skip login page -- */
  if (isAdminLoggedIn() && document.getElementById('adminLoginForm')) {
    window.location.href = 'admin-dashboard.html';
    return;
  }

  const loginForm = document.getElementById('adminLoginForm');
  if (!loginForm) return;

  /* -- Password toggle -- */
  loginForm.querySelectorAll('.toggle-password').forEach(btn => {
    btn.addEventListener('click', () => {
      const input  = btn.previousElementSibling;
      const isText = input.type === 'text';
      input.type   = isText ? 'password' : 'text';
      btn.innerHTML = isText ? '&#128065;' : '&#128584;';
    });
  });

  /* -- Login form submit -- */
  loginForm.addEventListener('submit', e => {
    e.preventDefault();
    const email    = document.getElementById('adminEmail').value.trim();
    const password = document.getElementById('adminPassword').value;
    const btn      = loginForm.querySelector('.admin-submit-btn');
    const errEl    = document.getElementById('adminLoginError');

    btn.textContent = 'Authenticating…';
    btn.disabled = true;
    if (errEl) errEl.style.display = 'none';

    setTimeout(() => {
      const result = loginAdmin({ email, password });
      btn.textContent = 'Access Admin Panel';
      btn.disabled = false;

      if (result.success) {
        btn.textContent = 'Redirecting…';
        setTimeout(() => { window.location.href = 'admin-dashboard.html'; }, 600);
      } else {
        if (errEl) { errEl.textContent = result.error; errEl.style.display = 'flex'; }
      }
    }, 700);
  });
});


/* ================================================================
   SECTION 3 — ADMIN DASHBOARD PAGE  (admin-dashboard.html)
   ================================================================ */

function initAdminDashboard() {
  initAdminNav();

  const stats = getAdminStats();

  /* -- Stats cards -- */
  setTxt('statTotalUsers',    stats.totalUsers);
  setTxt('statProUsers',      stats.proUsers);
  setTxt('statFreeUsers',     stats.freeUsers);
  setTxt('statActiveToday',   stats.activeToday);
  setTxt('statSearchesToday', stats.searchesToday);
  setTxt('statTotalSearches', stats.totalSearches);
  setTxt('statBlocked',       stats.blockedUsers);
  setTxt('statMaintenance',   stats.maintenanceMode ? 'ON' : 'OFF');

  /* -- Recent users table -- */
  renderRecentUsers();

  /* -- Mini activity bar chart -- */
  renderMiniChart();
}

function renderRecentUsers() {
  const tbody = document.getElementById('recentUsersBody');
  if (!tbody) return;

  const users = getAllUsers().slice(0, 6); // show latest 6
  if (users.length === 0) {
    tbody.innerHTML = '<tr><td colspan="5" class="table-empty"><span>👥</span>No users yet</td></tr>';
    return;
  }

  tbody.innerHTML = users.map(u => `
    <tr>
      <td>
        <div class="user-cell">
          <div class="user-cell-avatar">${(u.name || '?').charAt(0).toUpperCase()}</div>
          <div>
            <div class="user-cell-name">${escHtml(u.name)}</div>
            <div class="user-cell-email">${escHtml(u.email)}</div>
          </div>
        </div>
      </td>
      <td><span class="plan-pill ${u.plan === 'premium' ? 'premium' : 'free'}">${u.plan === 'premium' ? '⭐ Pro' : 'Free'}</span></td>
      <td>${formatDate(u.createdAt)}</td>
      <td>${u.searchCountTotal || 0}</td>
      <td><span class="status-pill ${u.blocked ? 'blocked' : 'active'}">${u.blocked ? 'Blocked' : 'Active'}</span></td>
    </tr>
  `).join('');
}

/** Generates a simple 7-day CSS bar chart from user activity data */
function renderMiniChart() {
  const chart = document.getElementById('activityChart');
  if (!chart) return;

  // Simulate 7-day search data (realistic random numbers)
  const days = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
  const values = [14, 22, 18, 31, 27, 9, 16];
  const max = Math.max(...values);

  chart.innerHTML = values.map((v, i) => `
    <div class="chart-bar-wrap">
      <div class="chart-bar" style="height: ${Math.round((v / max) * 100)}%"
           title="${v} searches on ${days[i]}"></div>
      <div class="chart-bar-label">${days[i]}</div>
    </div>
  `).join('');
}


/* ================================================================
   SECTION 4 — ADMIN USERS PAGE  (admin-users.html)
   ================================================================ */

let _allUsersCache = [];   // local copy for search filtering
let _currentPage   = 1;
const USERS_PER_PAGE = 10;

function initAdminUsers() {
  initAdminNav();

  _allUsersCache = getAllUsers();
  renderUsersTable(_allUsersCache, _currentPage);

  /* -- Search filter -- */
  document.getElementById('userSearchInput')?.addEventListener('input', e => {
    const q = e.target.value.trim().toLowerCase();
    const filtered = _allUsersCache.filter(u =>
      u.name.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q) ||
      u.plan.toLowerCase().includes(q)
    );
    _currentPage = 1;
    renderUsersTable(filtered, _currentPage);
  });
}

function renderUsersTable(users, page = 1) {
  const tbody = document.getElementById('usersTableBody');
  const info  = document.getElementById('paginationInfo');
  if (!tbody) return;

  const total = users.length;
  const start = (page - 1) * USERS_PER_PAGE;
  const end   = Math.min(start + USERS_PER_PAGE, total);
  const slice = users.slice(start, end);

  if (total === 0) {
    tbody.innerHTML = '<tr><td colspan="7" class="table-empty"><span>🔍</span>No users found</td></tr>';
    if (info) info.textContent = 'No results';
    return;
  }

  tbody.innerHTML = slice.map(u => `
    <tr id="user-row-${CSS.escape(u.email)}">
      <td>
        <div class="user-cell">
          <div class="user-cell-avatar">${(u.name || '?').charAt(0).toUpperCase()}</div>
          <div>
            <div class="user-cell-name">${escHtml(u.name)}</div>
            <div class="user-cell-email">${escHtml(u.email)}</div>
          </div>
        </div>
      </td>
      <td>${escHtml(u.email)}</td>
      <td><span class="plan-pill ${u.plan === 'premium' ? 'premium' : 'free'}">${u.plan === 'premium' ? '⭐ Pro' : 'Free'}</span></td>
      <td>${formatDate(u.createdAt)}</td>
      <td>${u.searchCountTotal || 0}</td>
      <td><span class="status-pill ${u.blocked ? 'blocked' : 'active'}">${u.blocked ? 'Blocked' : 'Active'}</span></td>
      <td>
        <div style="display:flex;gap:6px;">
          ${u.blocked
            ? `<button class="action-btn unblock" onclick="adminUnblockUser('${escAttr(u.email)}')">Unblock</button>`
            : `<button class="action-btn block"   onclick="adminBlockUser('${escAttr(u.email)}')">Block</button>`
          }
          ${u.plan !== 'premium'
            ? `<button class="action-btn upgrade" onclick="adminUpgradeUser('${escAttr(u.email)}')">→ Pro</button>`
            : ''
          }
        </div>
      </td>
    </tr>
  `).join('');

  if (info) info.textContent = `Showing ${start + 1}–${end} of ${total} users`;
  renderPagination(total, page);
}

function renderPagination(total, current) {
  const container = document.getElementById('paginationBtns');
  if (!container) return;

  const pages = Math.ceil(total / USERS_PER_PAGE);
  if (pages <= 1) { container.innerHTML = ''; return; }

  container.innerHTML = Array.from({ length: pages }, (_, i) => `
    <button class="pagination-btn ${i + 1 === current ? 'current' : ''}"
            onclick="goToPage(${i + 1})">${i + 1}</button>
  `).join('');
}

function goToPage(page) {
  _currentPage = page;
  const q = document.getElementById('userSearchInput')?.value.trim().toLowerCase() || '';
  const filtered = q
    ? _allUsersCache.filter(u => u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q))
    : _allUsersCache;
  renderUsersTable(filtered, page);
}

function adminBlockUser(email) {
  if (!confirm(`Block user "${email}"? They will not be able to log in.`)) return;
  blockUser(email);
  _allUsersCache = getAllUsers();
  renderUsersTable(_allUsersCache, _currentPage);
  showAdminToast(`User ${email} has been blocked.`, 'success');
}

function adminUnblockUser(email) {
  unblockUser(email);
  _allUsersCache = getAllUsers();
  renderUsersTable(_allUsersCache, _currentPage);
  showAdminToast(`User ${email} has been unblocked.`, 'success');
}

function adminUpgradeUser(email) {
  if (!confirm(`Upgrade "${email}" to Pro plan?`)) return;
  updateUserInRegistry(email, { plan: 'premium' });
  _allUsersCache = getAllUsers();
  renderUsersTable(_allUsersCache, _currentPage);
  showAdminToast(`User ${email} upgraded to Pro.`, 'success');
}


/* ================================================================
   SECTION 5 — ADMIN SETTINGS PAGE  (admin-settings.html)
   ================================================================ */

function initAdminSettings() {
  initAdminNav();

  const settings = getSiteSettings();

  /* -- Pre-fill inputs -- */
  setVal('settingsApiKey',    settings.apiKey);
  setVal('settingsFreeLimit', settings.freeLimit);
  setVal('settingsProLimit',  settings.proLimit === 999 ? 999 : settings.proLimit);
  const maintenanceToggle = document.getElementById('maintenanceToggle');
  if (maintenanceToggle) maintenanceToggle.checked = settings.maintenanceMode;

  /* -- API settings save -- */
  document.getElementById('apiSettingsForm')?.addEventListener('submit', e => {
    e.preventDefault();
    const newKey = document.getElementById('settingsApiKey').value.trim();
    if (!newKey) { showAdminSettingsMsg('apiMsg', 'API key cannot be empty.', 'error'); return; }
    saveSiteSettings({ ...getSiteSettings(), apiKey: newKey });
    /* Update CONFIG in memory so api.js picks it up immediately on this page */
    CONFIG.RAPIDAPI_KEY = newKey;
    showAdminSettingsMsg('apiMsg', '✓ API key saved! Changes apply immediately — no page reload needed.', 'success');
  });

  /* -- Test API key -- */
  document.getElementById('testApiBtn')?.addEventListener('click', async () => {
    const keyInput = document.getElementById('settingsApiKey').value.trim();
    const keyToTest = keyInput || getSiteSettings().apiKey || CONFIG.RAPIDAPI_KEY;
    const statusEl  = document.getElementById('apiKeyStatus');
    const btn       = document.getElementById('testApiBtn');

    if (!keyToTest) {
      showAdminSettingsMsg('apiMsg', 'Enter an API key first.', 'error');
      return;
    }

    btn.textContent = '⏳ Testing…';
    btn.disabled    = true;
    if (statusEl) statusEl.style.display = 'none';

    try {
      const res = await fetch(
        'https://instagram-scraper-stable-api.p.rapidapi.com/v1/hashtag?hashtag=instagram',
        {
          method: 'GET',
          headers: {
            'x-rapidapi-key':  keyToTest,
            'x-rapidapi-host': CONFIG.RAPIDAPI_HOST,
          },
        }
      );

      if (res.ok) {
        const data = await res.json();
        const hasData = !!(
          data?.data?.hashtag?.edge_hashtag_to_media?.edges?.length ||
          data?.graphql?.hashtag?.edge_hashtag_to_media?.edges?.length ||
          data?.data?.edges?.length
        );
        if (statusEl) {
          statusEl.textContent = hasData
            ? '✅ API key works! Real data is coming through.'
            : '⚠️ API responded (200 OK) but returned no post edges — check browser Console for raw response.';
          statusEl.className  = 'api-key-status ' + (hasData ? 'ok' : 'warn');
          statusEl.style.display = 'block';
        }
        if (hasData) showAdminSettingsMsg('apiMsg', 'API test passed!', 'success');
      } else {
        let detail = `HTTP ${res.status}`;
        try { const b = await res.json(); detail = b.message || b.error || detail; } catch {}
        if (statusEl) {
          statusEl.textContent = `❌ API error: ${detail}`;
          statusEl.className   = 'api-key-status error';
          statusEl.style.display = 'block';
        }
        showAdminSettingsMsg('apiMsg', `API test failed (${res.status}): ${detail}`, 'error');
      }
    } catch (err) {
      if (statusEl) {
        statusEl.textContent = '❌ Network error — check internet connection.';
        statusEl.className   = 'api-key-status error';
        statusEl.style.display = 'block';
      }
      showAdminSettingsMsg('apiMsg', 'Network error during test.', 'error');
    } finally {
      btn.textContent = '🔌 Test API Key';
      btn.disabled    = false;
    }
  });

  /* -- Plan limits save -- */
  document.getElementById('limitsForm')?.addEventListener('submit', e => {
    e.preventDefault();
    const freeLimit = parseInt(document.getElementById('settingsFreeLimit').value, 10);
    const proLimit  = parseInt(document.getElementById('settingsProLimit').value, 10);
    if (freeLimit < 1 || isNaN(freeLimit)) { showAdminSettingsMsg('limitsMsg', 'Free limit must be at least 1.', 'error'); return; }
    saveSiteSettings({ ...getSiteSettings(), freeLimit, proLimit });
    showAdminSettingsMsg('limitsMsg', 'Plan limits updated!', 'success');
  });

  /* -- Maintenance toggle -- */
  maintenanceToggle?.addEventListener('change', () => {
    saveSiteSettings({ ...getSiteSettings(), maintenanceMode: maintenanceToggle.checked });
    showAdminToast(
      maintenanceToggle.checked ? '🔧 Maintenance mode ON' : '✅ Maintenance mode OFF',
      'success'
    );
  });

  /* -- Reset all users -- */
  document.getElementById('resetUsersBtn')?.addEventListener('click', () => {
    if (!confirm('Reset all user data? This will clear vg_all_users and blocked list.')) return;
    localStorage.removeItem(CONFIG.STORAGE.ALL_USERS);
    localStorage.removeItem(CONFIG.STORAGE.BLOCKED_USERS);
    showAdminToast('All user data reset to demo seed.', 'success');
  });

  /* -- Reset site settings -- */
  document.getElementById('resetSettingsBtn')?.addEventListener('click', () => {
    if (!confirm('Reset all site settings to defaults?')) return;
    localStorage.removeItem(CONFIG.STORAGE.SITE_SETTINGS);
    window.location.reload();
  });

  /* -- Export users as JSON -- */
  document.getElementById('exportUsersBtn')?.addEventListener('click', () => {
    const data  = JSON.stringify(getAllUsers(), null, 2);
    const blob  = new Blob([data], { type: 'application/json' });
    const url   = URL.createObjectURL(blob);
    const a     = Object.assign(document.createElement('a'), { href: url, download: 'viralgram_users.json' });
    a.click();
    URL.revokeObjectURL(url);
    showAdminToast('Users exported as JSON.', 'success');
  });
}

function showAdminSettingsMsg(elementId, message, type) {
  const el = document.getElementById(elementId);
  if (!el) return;
  el.textContent = message;
  el.className   = `admin-settings-msg ${type}`;
  setTimeout(() => { el.className = 'admin-settings-msg'; }, 4000);
}


/* ================================================================
   SECTION 6 — UTILITY HELPERS
   ================================================================ */

function setTxt(id, text) {
  const el = document.getElementById(id);
  if (el) el.textContent = text;
}
function setVal(id, value) {
  const el = document.getElementById(id);
  if (el) el.value = value;
}
function escHtml(str) {
  return String(str || '')
    .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}
function escAttr(str) { return String(str || '').replace(/'/g, "\\'"); }

function formatDate(ts) {
  if (!ts) return '—';
  return new Date(ts).toLocaleDateString('en-US', { year:'numeric', month:'short', day:'numeric' });
}

function showAdminToast(message, type = 'success') {
  let toast = document.getElementById('adminToast');
  if (!toast) {
    toast = Object.assign(document.createElement('div'), { id: 'adminToast', className: 'admin-toast' });
    document.body.appendChild(toast);
  }
  toast.textContent = message;
  toast.className   = `admin-toast ${type} show`;
  setTimeout(() => toast.classList.remove('show'), 3200);
}
