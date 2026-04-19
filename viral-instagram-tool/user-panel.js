/**
 * ============================================================
 * user-panel.js — User Panel Logic
 * ============================================================
 * Shared across profile.html, user-dashboard.html,
 * settings.html, and upgrade.html.
 *
 * Each page calls the specific init function for that page
 * (e.g. initProfilePage(), initUserDashboardPage(), etc.)
 * after the DOMContentLoaded event.
 *
 * Depends on: config.js, auth.js (must be loaded first)
 * ============================================================
 */


/* ================================================================
   SECTION 1 — SHARED SIDEBAR / NAV INIT
   Called by every user panel page on load.
   ================================================================ */

/**
 * Populates the sidebar user info, sets the active nav link,
 * attaches the logout button handler, and wires the mobile toggle.
 */
function initPanelNav() {
  requireUser(); // redirect to login.html if not logged in

  const user = getCurrentUser();
  if (!user) return;

  /* -- Sidebar user info -- */
  setTxt('sidebarInitial', user.name.charAt(0).toUpperCase());
  setTxt('sidebarName',    user.name);
  setTxt('sidebarEmail',   user.email);

  /* -- Topbar info -- */
  setTxt('topbarUserName', user.name);
  const planBadge = document.getElementById('topbarPlanBadge');
  if (planBadge) {
    planBadge.textContent = user.plan === 'premium' ? '⭐ Pro' : 'Free';
    planBadge.className   = `plan-badge ${user.plan === 'premium' ? 'premium' : 'free'}`;
  }

  /* -- Hide upgrade box for premium users -- */
  if (user.plan === 'premium') {
    const box = document.getElementById('sidebarUpgradeBox');
    if (box) box.style.display = 'none';
  }

  /* -- Active nav link (detect by current filename) -- */
  const page = window.location.pathname.split('/').pop() || 'user-dashboard.html';
  document.querySelectorAll('.sidebar-nav-item[data-page]').forEach(link => {
    link.classList.toggle('active', link.dataset.page === page);
  });

  /* -- Logout -- */
  document.getElementById('panelLogoutBtn')?.addEventListener('click', logoutUser);

  /* -- Mobile sidebar toggle -- */
  document.getElementById('panelSidebarToggle')?.addEventListener('click', () => {
    document.getElementById('panelSidebar')?.classList.toggle('open');
  });

  /* -- Inject shared nav dropdown on pages that have it -- */
  initNavDropdown();
}

/** Attaches the profile dropdown in the topbar (shared util) */
function initNavDropdown() {
  const trigger = document.getElementById('navDropdownTrigger');
  const menu    = document.getElementById('navDropdownMenu');
  if (!trigger || !menu) return;

  const user = getCurrentUser();
  if (!user) return;

  setTxt('dropdownUserName',  user.name);
  setTxt('dropdownUserEmail', user.email);
  setTxt('dropdownInitial',   user.name.charAt(0).toUpperCase());
  setTxt('dropdownTriggerName', user.name.split(' ')[0]);

  trigger.addEventListener('click', (e) => {
    e.stopPropagation();
    const open = menu.classList.toggle('open');
    trigger.classList.toggle('open', open);
  });
  document.addEventListener('click', () => {
    menu.classList.remove('open');
    trigger.classList.remove('open');
  });

  document.getElementById('dropdownLogout')?.addEventListener('click', logoutUser);
}


/* ================================================================
   SECTION 2 — PROFILE PAGE  (profile.html)
   ================================================================ */

function initProfilePage() {
  initPanelNav();

  const user = getCurrentUser();
  if (!user) return;

  /* -- Profile hero -- */
  setTxt('profileInitial', user.name.charAt(0).toUpperCase());
  setTxt('profileName',    user.name);
  setTxt('profileEmail',   user.email);

  const planBadge = document.getElementById('profilePlanBadge');
  if (planBadge) {
    planBadge.textContent = user.plan === 'premium' ? '⭐ Pro Member' : '🆓 Free Plan';
    planBadge.className   = `profile-badge ${user.plan === 'premium' ? 'plan-premium' : 'plan-free'}`;
  }
  setTxt('profileJoinDate', formatDate(user.createdAt));

  /* -- Stats -- */
  const todayCount = parseInt(localStorage.getItem(CONFIG.STORAGE.SEARCH_COUNT) || '0', 10);
  setTxt('profileTotalSearches', user.searchCountTotal || 0);
  setTxt('profileTodaySearches', todayCount);
  setTxt('profileSavedHashtags', getSavedHashtags(user.email).length);
  setTxt('profileMemberSince',   formatDate(user.createdAt));

  /* -- Info rows -- */
  setTxt('infoName',  user.name);
  setTxt('infoEmail', user.email);
  setTxt('infoPlan',  user.plan === 'premium' ? 'Pro (Unlimited)' : `Free (${CONFIG.FREE_DAILY_SEARCHES} searches/day)`);
  setTxt('infoJoin',  formatDate(user.createdAt));
  setTxt('infoSearches', user.searchCountTotal || 0);
}


/* ================================================================
   SECTION 3 — USER DASHBOARD PAGE  (user-dashboard.html)
   ================================================================ */

function initUserDashboardPage() {
  initPanelNav();

  const user = getCurrentUser();
  if (!user) return;

  /* -- Welcome message -- */
  setTxt('welcomeName', user.name.split(' ')[0]);

  /* -- Stats cards -- */
  const todayCount = parseInt(localStorage.getItem(CONFIG.STORAGE.SEARCH_COUNT) || '0', 10);
  const remaining  = remainingSearches();
  const saved      = getSavedHashtags(user.email).length;

  setTxt('dashTotalSearches',  user.searchCountTotal || 0);
  setTxt('dashTodaySearches',  todayCount);
  setTxt('dashRemaining',      user.plan === 'premium' ? '∞' : remaining);
  setTxt('dashSavedHashtags',  saved);

  /* -- Search history -- */
  renderDashHistory();

  /* -- Saved hashtags -- */
  renderDashHashtags();
}

function renderDashHistory() {
  const list = document.getElementById('dashHistoryList');
  if (!list) return;

  let history = [];
  try { history = JSON.parse(localStorage.getItem(CONFIG.STORAGE.SEARCH_HISTORY)) || []; }
  catch { history = []; }

  if (history.length === 0) {
    list.innerHTML = '<p style="color:var(--txt-3);font-size:0.85rem;padding:8px 0;">No search history yet. <a href="dashboard.html" style="color:var(--purple-lt);">Start searching →</a></p>';
    return;
  }

  list.innerHTML = history.slice(0, 15).map((kw, i) => `
    <div class="history-list-item" onclick="goSearch('${escAttr(kw)}')">
      <div>
        <div class="history-list-kw">${escHtml(kw)}</div>
        <div class="history-list-meta">Search #${i + 1}</div>
      </div>
      <span class="history-list-go">Search again →</span>
    </div>
  `).join('');
}

function renderDashHashtags() {
  const user    = getCurrentUser();
  const grid    = document.getElementById('dashHashtagGrid');
  if (!grid || !user) return;

  const hashtags = getSavedHashtags(user.email);

  if (hashtags.length === 0) {
    grid.innerHTML = `
      <div class="empty-hashtags">
        <span>🏷️</span>
        No saved hashtags yet.<br>
        <a href="dashboard.html" style="color:var(--purple-lt);">Search and save hashtags →</a>
      </div>`;
    return;
  }

  grid.innerHTML = hashtags.map(tag => `
    <div class="hashtag-chip">
      <span onclick="goSearch('${escAttr(tag)}')">${escHtml(tag)}</span>
      <button class="chip-remove" onclick="removeSavedHashtag('${escAttr(tag)}')" title="Remove">✕</button>
    </div>
  `).join('');
}

function removeSavedHashtag(tag) {
  const user = getCurrentUser();
  if (!user) return;
  removeHashtag(user.email, tag);
  renderDashHashtags();
  const grid = document.getElementById('dashHashtagGrid');
  if (grid) showPanelToast('Hashtag removed.', 'success');
}

function goSearch(keyword) {
  window.location.href = `dashboard.html?q=${encodeURIComponent(keyword)}`;
}


/* ================================================================
   SECTION 4 — SETTINGS PAGE  (settings.html)
   ================================================================ */

function initSettingsPage() {
  initPanelNav();

  const user = getCurrentUser();
  if (!user) return;

  /* -- Pre-fill profile fields -- */
  const nameInput  = document.getElementById('settingsName');
  const emailInput = document.getElementById('settingsEmail');
  if (nameInput)  nameInput.value  = user.name;
  if (emailInput) emailInput.value = user.email;

  /* -- Profile form submit -- */
  document.getElementById('profileSettingsForm')?.addEventListener('submit', e => {
    e.preventDefault();
    const newName = document.getElementById('settingsName').value.trim();
    if (!newName || newName.length < 2) {
      showSettingsMsg('profileMsg', 'Name must be at least 2 characters.', 'error');
      return;
    }
    const result = updateUserProfile({ name: newName });
    if (result.success) {
      showSettingsMsg('profileMsg', 'Profile updated successfully!', 'success');
      initPanelNav(); // refresh sidebar name
    } else {
      showSettingsMsg('profileMsg', result.error, 'error');
    }
  });

  /* -- Password form submit -- */
  document.getElementById('passwordSettingsForm')?.addEventListener('submit', e => {
    e.preventDefault();
    const oldPw  = document.getElementById('settingsOldPassword').value;
    const newPw  = document.getElementById('settingsNewPassword').value;
    const confPw = document.getElementById('settingsConfirmPassword').value;

    if (newPw !== confPw) {
      showSettingsMsg('passwordMsg', 'New passwords do not match.', 'error');
      return;
    }
    const result = changePassword(oldPw, newPw);
    if (result.success) {
      document.getElementById('passwordSettingsForm').reset();
      showSettingsMsg('passwordMsg', 'Password changed successfully!', 'success');
    } else {
      showSettingsMsg('passwordMsg', result.error, 'error');
    }
  });

  /* -- Password toggles -- */
  document.querySelectorAll('.toggle-password').forEach(btn => {
    btn.addEventListener('click', () => {
      const input = btn.previousElementSibling;
      const isText = input.type === 'text';
      input.type = isText ? 'password' : 'text';
      btn.innerHTML = isText ? '&#128065;' : '&#128584;';
    });
  });

  /* -- Delete account -- */
  document.getElementById('deleteAccountBtn')?.addEventListener('click', () => {
    const confirmed = confirm('Are you sure you want to delete your account? This action cannot be undone.');
    if (confirmed) deleteAccount();
  });
}

function showSettingsMsg(elementId, message, type) {
  const el = document.getElementById(elementId);
  if (!el) return;
  el.textContent = message;
  el.className   = `settings-msg ${type}`;
  setTimeout(() => { el.className = 'settings-msg'; }, 4000);
}


/* ================================================================
   SECTION 5 — UPGRADE PAGE  (upgrade.html)
   ================================================================ */

function initUpgradePage() {
  initPanelNav();

  const user = getCurrentUser();
  if (!user) return;

  /* -- Current plan display -- */
  setTxt('currentPlanName', user.plan === 'premium' ? 'Pro (Unlimited)' : 'Free Plan');
  setTxt('currentPlanDesc',
    user.plan === 'premium'
      ? 'You already have Pro access. Enjoy unlimited searches!'
      : `You have ${CONFIG.FREE_DAILY_SEARCHES} searches per day on the Free plan.`
  );

  const upgradeCard = document.getElementById('upgradePaymentCard');
  if (user.plan === 'premium' && upgradeCard) {
    upgradeCard.innerHTML = `
      <h3>You're on Pro! 🎉</h3>
      <p>You already have unlimited access to all ViralGram features.</p>
      <a href="dashboard.html" class="razorpay-btn">Go to Dashboard →</a>`;
  }

  /* -- Razorpay placeholder button -- */
  document.getElementById('razorpayBtn')?.addEventListener('click', () => {
    alert('💳 Razorpay integration placeholder.\n\nTo enable real payments:\n1. Sign up at razorpay.com\n2. Get your API key\n3. Replace this handler with the Razorpay checkout script.');
    // Simulate upgrade for demo
    const simulate = confirm('Simulate a Pro upgrade for demo purposes?');
    if (simulate) {
      updateUserProfile({ plan: 'premium' });
      showPanelToast('🎉 Upgraded to Pro!', 'success');
      setTimeout(() => window.location.reload(), 1500);
    }
  });
}


/* ================================================================
   SECTION 6 — AUTO-SEARCH FROM URL  (dashboard.html integration)
   Reads ?q=keyword and pre-fills the search bar
   ================================================================ */
document.addEventListener('DOMContentLoaded', () => {
  const params = new URLSearchParams(window.location.search);
  const q = params.get('q');
  if (q) {
    const input = document.getElementById('searchInput');
    if (input) {
      input.value = decodeURIComponent(q);
      // Small delay to let app.js initialise
      setTimeout(() => {
        document.getElementById('searchForm')?.dispatchEvent(new Event('submit'));
      }, 400);
    }
  }
});


/* ================================================================
   SECTION 7 — UTILITY HELPERS
   ================================================================ */

function setTxt(id, text) {
  const el = document.getElementById(id);
  if (el) el.textContent = text;
}

function escHtml(str) {
  return String(str || '')
    .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}
function escAttr(str) { return String(str || '').replace(/'/g, "\\'"); }

function formatDate(ts) {
  if (!ts) return 'N/A';
  return new Date(ts).toLocaleDateString('en-US', { year:'numeric', month:'long', day:'numeric' });
}

function showPanelToast(message, type = 'success') {
  let toast = document.getElementById('panelToast');
  if (!toast) {
    toast = Object.assign(document.createElement('div'), { id: 'panelToast', className: 'panel-toast' });
    document.body.appendChild(toast);
  }
  toast.textContent = message;
  toast.className   = `panel-toast ${type} show`;
  setTimeout(() => toast.classList.remove('show'), 3000);
}
