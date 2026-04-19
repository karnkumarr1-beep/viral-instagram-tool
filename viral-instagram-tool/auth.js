/**
 * ============================================================
 * auth.js — Authentication, Session & Multi-User Logic
 * ============================================================
 * Handles:
 *  • User registration, login, logout
 *  • Admin login / logout (separate session)
 *  • Daily search-quota system
 *  • Multi-user registry (vg_all_users) for admin panel
 *  • Block / unblock users
 *  • Site settings read/write
 *  • Saved hashtags per user
 *
 * ⚠️  Client-only demo — not suitable for storing real secrets.
 *
 * Globally available functions consumed by other files:
 *   isLoggedIn()            → boolean
 *   getCurrentUser()        → User | null
 *   logoutUser()            → void
 *   canSearch()             → boolean
 *   incrementSearchCount()  → void
 *   remainingSearches()     → number | Infinity
 *   isAdminLoggedIn()       → boolean
 *   logoutAdmin()           → void
 *   getAllUsers()            → User[]
 *   getSiteSettings()       → SiteSettings
 *   getSavedHashtags(email) → string[]
 * ============================================================
 */


/* ================================================================
   SECTION 1 — DEMO SEED DATA
   Pre-populates vg_all_users so the admin panel is never empty.
   ================================================================ */

const DEMO_USERS = [
  { name: 'Alice Johnson',  email: 'alice@example.com',  plan: 'premium', createdAt: Date.now() - 14*86400000, searchCountTotal: 89,  searchCountToday: 4,  lastLogin: Date.now() - 3600000,    blocked: false },
  { name: 'Bob Smith',      email: 'bob@example.com',    plan: 'free',    createdAt: Date.now() -  7*86400000, searchCountTotal: 27,  searchCountToday: 3,  lastLogin: Date.now() - 7200000,    blocked: false },
  { name: 'Carol White',    email: 'carol@example.com',  plan: 'premium', createdAt: Date.now() - 30*86400000, searchCountTotal: 214, searchCountToday: 8,  lastLogin: Date.now() - 1800000,    blocked: false },
  { name: 'David Brown',    email: 'david@example.com',  plan: 'free',    createdAt: Date.now() -  2*86400000, searchCountTotal: 8,   searchCountToday: 1,  lastLogin: Date.now() - 86400000,   blocked: false },
  { name: 'Eve Davis',      email: 'eve@example.com',    plan: 'free',    createdAt: Date.now() -  5*86400000, searchCountTotal: 15,  searchCountToday: 0,  lastLogin: Date.now() - 2*86400000, blocked: true  },
  { name: 'Frank Lee',      email: 'frank@example.com',  plan: 'premium', createdAt: Date.now() -  3*86400000, searchCountTotal: 52,  searchCountToday: 6,  lastLogin: Date.now() - 900000,     blocked: false },
];


/* ================================================================
   SECTION 2 — LOW-LEVEL STORAGE HELPERS
   ================================================================ */

function getStoredUser() {
  try { return JSON.parse(localStorage.getItem(CONFIG.STORAGE.USER)) || null; }
  catch { return null; }
}
function setStoredUser(user) {
  localStorage.setItem(CONFIG.STORAGE.USER, JSON.stringify(user));
}

/** Returns all registered users; seeds demo data on first call */
function getAllUsers() {
  try {
    const raw = localStorage.getItem(CONFIG.STORAGE.ALL_USERS);
    if (raw) return JSON.parse(raw);
    // First run — seed demo users
    localStorage.setItem(CONFIG.STORAGE.ALL_USERS, JSON.stringify(DEMO_USERS));
    return DEMO_USERS;
  } catch { return []; }
}

function setAllUsers(users) {
  localStorage.setItem(CONFIG.STORAGE.ALL_USERS, JSON.stringify(users));
}

/** Add or update a user entry in the all-users registry */
function upsertUserInRegistry(user) {
  const all   = getAllUsers();
  const idx   = all.findIndex(u => u.email === user.email);
  const entry = {
    name:             user.name,
    email:            user.email,
    plan:             user.plan || 'free',
    createdAt:        user.createdAt || Date.now(),
    searchCountTotal: user.searchCountTotal || 0,
    searchCountToday: 0,
    lastLogin:        Date.now(),
    blocked:          false,
  };
  /* Persist password hash so loginUser can validate against the registry */
  if (user.password)   entry.password   = user.password;
  if (user.googleUser) entry.googleUser = true;
  if (idx >= 0) { all[idx] = { ...all[idx], ...entry }; }
  else          { all.push(entry); }
  setAllUsers(all);
}

/** Update a specific field for a user in the registry */
function updateUserInRegistry(email, patch) {
  const all = getAllUsers();
  const idx = all.findIndex(u => u.email === email);
  if (idx >= 0) { all[idx] = { ...all[idx], ...patch }; setAllUsers(all); }
}

/* Blocked list helpers */
function getBlockedList() {
  try { return JSON.parse(localStorage.getItem(CONFIG.STORAGE.BLOCKED_USERS)) || []; }
  catch { return []; }
}
function isUserBlocked(email) {
  return getBlockedList().includes(email.toLowerCase());
}
function blockUser(email) {
  const list = getBlockedList();
  const lc   = email.toLowerCase();
  if (!list.includes(lc)) { list.push(lc); localStorage.setItem(CONFIG.STORAGE.BLOCKED_USERS, JSON.stringify(list)); }
  updateUserInRegistry(email, { blocked: true });
}
function unblockUser(email) {
  const list = getBlockedList().filter(e => e !== email.toLowerCase());
  localStorage.setItem(CONFIG.STORAGE.BLOCKED_USERS, JSON.stringify(list));
  updateUserInRegistry(email, { blocked: false });
}

/* Site settings */
function getSiteSettings() {
  try {
    return JSON.parse(localStorage.getItem(CONFIG.STORAGE.SITE_SETTINGS)) || {
      apiKey: CONFIG.RAPIDAPI_KEY,
      freeLimit: CONFIG.FREE_DAILY_SEARCHES,
      proLimit: 999,
      maintenanceMode: false,
    };
  } catch {
    return { apiKey: CONFIG.RAPIDAPI_KEY, freeLimit: 5, proLimit: 999, maintenanceMode: false };
  }
}
function saveSiteSettings(settings) {
  localStorage.setItem(CONFIG.STORAGE.SITE_SETTINGS, JSON.stringify(settings));
  // Update live config so other code picks it up immediately
  CONFIG.FREE_DAILY_SEARCHES = settings.freeLimit;
  CONFIG.RAPIDAPI_KEY        = settings.apiKey;
}

/* Saved hashtags (per user email) */
function getSavedHashtags(email) {
  try { return JSON.parse(localStorage.getItem(CONFIG.STORAGE.SAVED_HASHTAGS + '_' + email)) || []; }
  catch { return []; }
}
function saveHashtag(email, tag) {
  const tags = getSavedHashtags(email);
  if (!tags.includes(tag)) {
    tags.unshift(tag);
    localStorage.setItem(CONFIG.STORAGE.SAVED_HASHTAGS + '_' + email, JSON.stringify(tags.slice(0, 50)));
  }
}
function removeHashtag(email, tag) {
  const tags = getSavedHashtags(email).filter(t => t !== tag);
  localStorage.setItem(CONFIG.STORAGE.SAVED_HASHTAGS + '_' + email, JSON.stringify(tags));
}

/* Misc */
function isValidEmail(email) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email); }

/** Lightweight password obfuscation — NOT cryptographically secure */
function hashPassword(password) {
  let h = 5381;
  for (let i = 0; i < password.length; i++) h = ((h << 5) + h) ^ password.charCodeAt(i);
  return (h >>> 0).toString(16);
}


/* ================================================================
   SECTION 3 — USER REGISTRATION & LOGIN
   ================================================================ */

/**
 * Validates input and creates a new user in localStorage.
 * Returns { success: true } or { success: false, error: string }.
 */
function registerUser({ name, email, password, plan = 'free' }) {
  if (!name || name.trim().length < 2)
    return { success: false, error: 'Name must be at least 2 characters.' };
  if (!isValidEmail(email))
    return { success: false, error: 'Please enter a valid email address.' };
  if (password.length < 6)
    return { success: false, error: 'Password must be at least 6 characters.' };

  // Duplicate check against the all-users registry
  const all = getAllUsers();
  if (all.find(u => u.email === email.toLowerCase().trim()))
    return { success: false, error: 'An account with this email already exists.' };

  const user = {
    name:             name.trim(),
    email:            email.toLowerCase().trim(),
    password:         hashPassword(password),
    plan,
    createdAt:        Date.now(),
    searchCountTotal: 0,
  };

  setStoredUser(user);              // current session
  upsertUserInRegistry(user);       // multi-user registry for admin panel
  return { success: true };
}

/**
 * Checks credentials against the all-users registry (multi-account model).
 * Returns { success: true, user } or { success: false, error: string }.
 */
function loginUser({ email, password }) {
  if (!isValidEmail(email))
    return { success: false, error: 'Please enter a valid email address.' };
  if (!password)
    return { success: false, error: 'Password is required.' };

  const lc = email.toLowerCase().trim();

  if (isUserBlocked(lc))
    return { success: false, error: 'This account has been suspended. Contact support.' };

  // Search full registry — supports any number of registered accounts
  const all   = getAllUsers();
  let found   = all.find(u => u.email === lc);

  if (!found)
    return { success: false, error: 'No account found with this email.' };

  // Google-only account — must use Google Sign-In
  if (found.googleUser && !found.password)
    return { success: false, error: 'This account uses Google Sign-In. Please click "Continue with Google".' };

  // If registry entry is missing password (legacy data), fall back to stored session user
  if (!found.password) {
    const stored = getStoredUser();
    if (stored && stored.email === lc && stored.password) {
      /* Migrate: write password into registry so next login works natively */
      updateUserInRegistry(lc, { password: stored.password });
      found = { ...found, password: stored.password };
    }
  }

  if (!found.password || found.password !== hashPassword(password))
    return { success: false, error: 'Incorrect password. Please try again.' };

  // Establish session
  setStoredUser({ ...found });
  updateUserInRegistry(lc, { lastLogin: Date.now() });
  return { success: true, user: found };
}

/**
 * Google Sign-In simulation.
 * Looks up or auto-creates the account (no password required — trust based on Google).
 * Returns { success: true, user, isNew } or { success: false, error }.
 */
function loginWithGoogle(email) {
  if (!isValidEmail(email))
    return { success: false, error: 'Please enter a valid email address.' };

  const lc = email.toLowerCase().trim();

  if (isUserBlocked(lc))
    return { success: false, error: 'This account has been suspended. Contact support.' };

  const all   = getAllUsers();
  const found = all.find(u => u.email === lc);

  if (!found) {
    /* Auto-create — derive a display name from the email local part */
    const rawName = lc.split('@')[0].replace(/[._\-+]/g, ' ');
    const name    = rawName.replace(/\b\w/g, c => c.toUpperCase()).trim() || 'User';
    const newUser = {
      name,
      email:            lc,
      plan:             'free',
      createdAt:        Date.now(),
      searchCountTotal: 0,
      googleUser:       true,
    };
    setStoredUser(newUser);
    upsertUserInRegistry(newUser);
    return { success: true, user: newUser, isNew: true };
  }

  /* Existing account — log in */
  setStoredUser({ ...found });
  updateUserInRegistry(lc, { lastLogin: Date.now() });
  return { success: true, user: found, isNew: false };
}

function logoutUser() {
  localStorage.removeItem(CONFIG.STORAGE.USER);
  localStorage.removeItem(CONFIG.STORAGE.SEARCH_COUNT);
  localStorage.removeItem(CONFIG.STORAGE.SEARCH_DATE);
  window.location.href = 'login.html';
}
function isLoggedIn()    { return getStoredUser() !== null; }
function getCurrentUser(){ return getStoredUser(); }

/** Update the current user's profile (name and/or plan) */
function updateUserProfile(patch) {
  const user = getStoredUser();
  if (!user) return { success: false, error: 'Not logged in.' };
  const updated = { ...user, ...patch };
  setStoredUser(updated);
  updateUserInRegistry(user.email, patch);
  return { success: true };
}

/** Change the current user's password */
function changePassword(oldPassword, newPassword) {
  const user = getStoredUser();
  if (!user) return { success: false, error: 'Not logged in.' };
  if (user.password !== hashPassword(oldPassword))
    return { success: false, error: 'Current password is incorrect.' };
  if (newPassword.length < 6)
    return { success: false, error: 'New password must be at least 6 characters.' };
  user.password = hashPassword(newPassword);
  setStoredUser(user);
  return { success: true };
}

/** Delete the current user's account */
function deleteAccount() {
  const user = getStoredUser();
  if (!user) return;
  // Remove from registry
  const all = getAllUsers().filter(u => u.email !== user.email);
  setAllUsers(all);
  // Clear all user data
  Object.values(CONFIG.STORAGE).forEach(key => localStorage.removeItem(key));
  // Clear saved hashtags
  localStorage.removeItem(CONFIG.STORAGE.SAVED_HASHTAGS + '_' + user.email);
  window.location.href = 'index.html';
}


/* ================================================================
   SECTION 4 — DAILY SEARCH QUOTA
   ================================================================ */

function todayStr() { return new Date().toISOString().slice(0, 10); }

function getTodaySearchCount() {
  const savedDate = localStorage.getItem(CONFIG.STORAGE.SEARCH_DATE);
  if (savedDate !== todayStr()) {
    localStorage.setItem(CONFIG.STORAGE.SEARCH_DATE,  todayStr());
    localStorage.setItem(CONFIG.STORAGE.SEARCH_COUNT, '0');
    return 0;
  }
  return parseInt(localStorage.getItem(CONFIG.STORAGE.SEARCH_COUNT) || '0', 10);
}

function canSearch() {
  const user = getCurrentUser();
  if (!user) return false;
  if (user.plan === 'premium') return true;
  const settings = getSiteSettings();
  return getTodaySearchCount() < settings.freeLimit;
}

function incrementSearchCount() {
  const count = getTodaySearchCount();
  const newCount = count + 1;
  localStorage.setItem(CONFIG.STORAGE.SEARCH_COUNT, String(newCount));
  // Also update total count on user object and registry
  const user = getStoredUser();
  if (user) {
    user.searchCountTotal = (user.searchCountTotal || 0) + 1;
    setStoredUser(user);
    updateUserInRegistry(user.email, {
      searchCountTotal: user.searchCountTotal,
      searchCountToday: newCount,
    });
  }
}

function remainingSearches() {
  const user = getCurrentUser();
  if (!user || user.plan === 'premium') return Infinity;
  const settings = getSiteSettings();
  return Math.max(0, settings.freeLimit - getTodaySearchCount());
}


/* ================================================================
   SECTION 5 — ADMIN AUTHENTICATION
   ================================================================ */

function loginAdmin({ email, password }) {
  if (email === CONFIG.ADMIN.EMAIL && password === CONFIG.ADMIN.PASSWORD) {
    localStorage.setItem(CONFIG.STORAGE.ADMIN_SESSION, 'true');
    return { success: true };
  }
  return { success: false, error: 'Invalid admin credentials.' };
}

function logoutAdmin() {
  localStorage.removeItem(CONFIG.STORAGE.ADMIN_SESSION);
  window.location.href = 'admin-login.html';
}

function isAdminLoggedIn() {
  return localStorage.getItem(CONFIG.STORAGE.ADMIN_SESSION) === 'true';
}

/** Guard function — call at top of every admin page */
function requireAdmin() {
  if (!isAdminLoggedIn()) { window.location.href = 'admin-login.html'; }
}

/** Guard function — call at top of every user-panel page */
function requireUser() {
  if (!isLoggedIn()) { window.location.href = 'login.html'; }
}


/* ================================================================
   SECTION 6 — ADMIN STATS HELPERS
   ================================================================ */

function getAdminStats() {
  const users     = getAllUsers();
  const today     = todayStr();
  const settings  = getSiteSettings();

  return {
    totalUsers:       users.length,
    proUsers:         users.filter(u => u.plan === 'premium').length,
    freeUsers:        users.filter(u => u.plan === 'free').length,
    blockedUsers:     users.filter(u => u.blocked).length,
    searchesToday:    users.reduce((s, u) => s + (u.searchCountToday || 0), 0),
    totalSearches:    users.reduce((s, u) => s + (u.searchCountTotal || 0), 0),
    activeToday:      users.filter(u => u.searchCountToday > 0).length,
    maintenanceMode:  settings.maintenanceMode,
  };
}


/* ================================================================
   SECTION 7 — AUTH PAGE INITIALISER
   Runs on login.html and register.html
   ================================================================ */

document.addEventListener('DOMContentLoaded', () => {

  // Bounce logged-in users away from auth pages
  if (isLoggedIn() && (document.getElementById('loginForm') || document.getElementById('registerForm'))) {
    window.location.href = 'dashboard.html';
    return;
  }

  /* ---------- LOGIN FORM ---------- */
  const loginForm = document.getElementById('loginForm');
  if (loginForm) {
    loginForm.addEventListener('submit', e => {
      e.preventDefault();
      clearAuthMessages();
      const email    = document.getElementById('loginEmail').value.trim();
      const password = document.getElementById('loginPassword').value;
      const btn      = loginForm.querySelector('.auth-submit-btn');
      setButtonLoading(btn, true);
      setTimeout(() => {
        const result = loginUser({ email, password });
        setButtonLoading(btn, false);
        if (result.success) {
          showAuthSuccess('Login successful! Redirecting…');
          setTimeout(() => { window.location.href = 'dashboard.html'; }, 800);
        } else {
          showAuthError('loginError', result.error);
        }
      }, 600);
    });
  }

  /* ---------- REGISTER FORM ---------- */
  const registerForm = document.getElementById('registerForm');
  if (registerForm) {
    registerForm.addEventListener('submit', e => {
      e.preventDefault();
      clearAuthMessages();
      const name     = document.getElementById('regName').value.trim();
      const email    = document.getElementById('regEmail').value.trim();
      const password = document.getElementById('regPassword').value;
      const confirm  = document.getElementById('regConfirm').value;
      const plan     = document.querySelector('input[name="plan"]:checked')?.value || 'free';
      const btn      = registerForm.querySelector('.auth-submit-btn');
      if (password !== confirm) { showAuthError('regError', 'Passwords do not match.'); return; }
      setButtonLoading(btn, true);
      setTimeout(() => {
        const result = registerUser({ name, email, password, plan });
        setButtonLoading(btn, false);
        if (result.success) {
          showAuthSuccess('Account created! Redirecting to login…');
          setTimeout(() => { window.location.href = 'login.html'; }, 1200);
        } else {
          showAuthError('regError', result.error);
        }
      }, 600);
    });
  }

  /* ---------- Google Sign-In modal ---------- */
  const googleBtn      = document.querySelector('.social-btn[data-google]');
  const googleModal    = document.getElementById('googleSignInModal');
  const googleEmailIn  = document.getElementById('googleEmailInput');
  const googleErrEl    = document.getElementById('googleSignInError');
  const googleContBtn  = document.getElementById('googleContinueBtn');
  const googleCloseBtn = document.getElementById('googleModalClose');

  function openGoogleModal() {
    if (!googleModal) return;
    if (googleEmailIn)  googleEmailIn.value = '';
    if (googleErrEl)    { googleErrEl.textContent = ''; googleErrEl.style.display = 'none'; }
    googleModal.style.display = 'flex';
    setTimeout(() => googleEmailIn?.focus(), 80);
  }
  function closeGoogleModal() {
    if (googleModal) googleModal.style.display = 'none';
  }
  function doGoogleLogin() {
    const email  = googleEmailIn?.value.trim() || '';
    const result = loginWithGoogle(email);
    if (result.success) {
      closeGoogleModal();
      showAuthSuccess(result.isNew ? 'Account created! Redirecting…' : 'Login successful! Redirecting…');
      setTimeout(() => { window.location.href = 'dashboard.html'; }, 800);
    } else {
      if (googleErrEl) { googleErrEl.textContent = result.error; googleErrEl.style.display = 'flex'; }
    }
  }

  googleBtn?.addEventListener('click', openGoogleModal);
  googleCloseBtn?.addEventListener('click', closeGoogleModal);
  googleModal?.addEventListener('click', e => { if (e.target === googleModal) closeGoogleModal(); });
  googleContBtn?.addEventListener('click', doGoogleLogin);
  googleEmailIn?.addEventListener('keydown', e => { if (e.key === 'Enter') doGoogleLogin(); });

  /* ---------- Password toggles ---------- */
  document.querySelectorAll('.toggle-password').forEach(btn => {
    btn.addEventListener('click', () => {
      const input  = btn.previousElementSibling;
      const isText = input.type === 'text';
      input.type   = isText ? 'password' : 'text';
      btn.innerHTML = isText ? '&#128065;' : '&#128584;';
    });
  });

  /* ---------- Plan card selection (register) ---------- */
  document.querySelectorAll('.plan-card-option').forEach(card => {
    card.addEventListener('click', () => {
      document.querySelectorAll('.plan-card-option').forEach(c => c.classList.remove('selected'));
      card.classList.add('selected');
      card.querySelector('input[type="radio"]').checked = true;
    });
  });
});


/* ================================================================
   SECTION 8 — AUTH UI HELPERS
   ================================================================ */

function showAuthError(elementId, message) {
  const el = document.getElementById(elementId);
  if (el) { el.textContent = message; el.style.display = 'flex'; }
}
function showAuthSuccess(message) {
  const el = document.querySelector('.auth-success');
  if (el) { el.textContent = message; el.style.display = 'flex'; }
}
function clearAuthMessages() {
  document.querySelectorAll('.auth-error, .auth-success')
    .forEach(el => { el.style.display = 'none'; el.textContent = ''; });
}
function setButtonLoading(btn, loading) {
  if (!btn) return;
  if (loading) { btn.dataset.originalText = btn.textContent; btn.textContent = 'Please wait…'; btn.disabled = true; }
  else         { btn.textContent = btn.dataset.originalText || btn.textContent; btn.disabled = false; }
}
