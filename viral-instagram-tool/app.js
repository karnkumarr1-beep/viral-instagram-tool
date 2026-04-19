/**
 * ============================================================
 * app.js — Dashboard Application Logic
 * ============================================================
 * Drives the entire search dashboard experience:
 *  • Enforces login guard and quota limits
 *  • Handles search form submission
 *  • Renders post result cards with skeleton loading
 *  • Sorting / filtering controls (viral, liked, commented, etc.)
 *  • Hashtag suggestions sidebar panel
 *  • Search history sidebar
 *  • Topbar user info & logout
 * ============================================================
 */


/* ================================================================
   SECTION 1 — APPLICATION STATE
   ================================================================ */

let currentPosts  = [];       // Raw post array from last search
let currentFilter = 'viral';  // Active sort key
let isSearching   = false;    // Debounce flag


/* ================================================================
   SECTION 2 — BOOT / INIT
   ================================================================ */

document.addEventListener('DOMContentLoaded', () => {

  // Guard: redirect to login if not authenticated
  if (!isLoggedIn()) {
    window.location.href = 'login.html';
    return;
  }

  initUserUI();          // Populate topbar with user details
  loadSearchHistory();   // Render saved searches in sidebar
  setupEventListeners(); // Attach all DOM event handlers
  showWelcomeState();    // Show the "start searching" placeholder
});


/* ================================================================
   SECTION 3 — USER INTERFACE INIT
   ================================================================ */

/** Populates topbar elements with the current user's data */
function initUserUI() {
  const user = getCurrentUser();
  if (!user) return;

  setTextContent('userName',    user.name);
  setTextContent('userInitial', user.name.charAt(0).toUpperCase());
  setTextContent('userPlanLabel',
    user.plan === 'premium' ? '⭐ Premium' : 'Free Plan');

  updateQuotaBadge();
}

/** Refreshes the "X searches left" badge in the topbar */
function updateQuotaBadge() {
  const user      = getCurrentUser();
  const badge     = document.getElementById('searchQuota');
  if (!badge) return;

  if (user?.plan === 'premium') {
    badge.textContent = '∞ Unlimited';
    badge.className   = 'quota-badge premium';
  } else {
    const left = remainingSearches();
    badge.textContent = `${left}/${CONFIG.FREE_DAILY_SEARCHES} searches left`;
    badge.className   = `quota-badge${left === 0 ? ' exhausted' : ''}`;
  }
}


/* ================================================================
   SECTION 4 — EVENT LISTENERS
   ================================================================ */

function setupEventListeners() {

  // Search form
  document.getElementById('searchForm')
    ?.addEventListener('submit', e => { e.preventDefault(); handleSearch(); });

  // Real-time keyword-in-search-bar hints (optional UX touch)
  document.getElementById('searchInput')
    ?.addEventListener('input', debounce(handleInputHint, 300));

  // Filter / sort buttons
  document.querySelectorAll('.filter-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      if (btn.classList.contains('active')) return;
      document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      currentFilter = btn.dataset.filter;
      sortAndRenderPosts();
    });
  });

  // Topbar logout
  document.getElementById('logoutBtn')
    ?.addEventListener('click', logoutUser);

  // Upgrade button (inside quota-exhausted banner)
  document.getElementById('upgradeBtn')
    ?.addEventListener('click', () => { window.location.href = 'index.html#pricing'; });

  // Clear history link in sidebar
  document.getElementById('clearHistoryBtn')
    ?.addEventListener('click', () => {
      clearSearchHistory();
    });

  // Close upgrade banner
  document.getElementById('closeBanner')
    ?.addEventListener('click', () => {
      const b = document.getElementById('upgradeBanner');
      if (b) b.style.display = 'none';
    });

  // Mobile sidebar toggle
  document.getElementById('sidebarToggle')
    ?.addEventListener('click', () => {
      document.getElementById('leftSidebar')?.classList.toggle('open');
    });
}

/** Shows a subtle hint when typing in the search box */
function handleInputHint() {
  const val = document.getElementById('searchInput')?.value.trim();
  const hint = document.getElementById('searchHint');
  if (!hint) return;
  if (val && val.length > 1) {
    hint.textContent = val.startsWith('#')
      ? `Search hashtag "${val}"`
      : `Search "${val}" or try "#${val}"`;
    hint.style.display = 'block';
  } else {
    hint.style.display = 'none';
  }
}


/* ================================================================
   SECTION 5 — SEARCH HANDLER
   ================================================================ */

async function handleSearch() {
  if (isSearching) return;  // prevent double-submit

  const input   = document.getElementById('searchInput');
  const keyword = input?.value.trim();
  if (!keyword) { shakeElement(input); return; }

  // Quota check
  if (!canSearch()) {
    showUpgradeBanner();
    return;
  }

  isSearching = true;
  document.getElementById('searchHint').style.display = 'none';

  showLoadingState();

  try {
    const posts = await searchInstagram(keyword);

    // Update quota and history
    incrementSearchCount();
    saveToHistory(keyword);
    updateQuotaBadge();

    // Store results globally
    currentPosts  = posts;
    currentFilter = 'viral';
    setActiveFilter('viral');

    if (posts.length === 0) {
      showEmptyState(keyword);
    } else {
      renderResults(keyword, posts);
      renderHashtagSuggestions(keyword);
    }

  } catch (err) {
    console.error('[ViralGram] Search error:', err);
    showErrorToast(err.message || 'Search failed. Check your connection and try again.');
    showWelcomeState();
  } finally {
    isSearching = false;
  }
}


/* ================================================================
   SECTION 6 — SORTING
   ================================================================ */

/** Returns a new sorted copy of `posts` based on `filter` key */
function sortPosts(posts, filter) {
  const arr = [...posts];
  switch (filter) {
    case 'liked':     return arr.sort((a, b) => b.likes     - a.likes);
    case 'commented': return arr.sort((a, b) => b.comments  - a.comments);
    case 'viewed':    return arr.sort((a, b) => b.views     - a.views);
    case 'recent':    return arr.sort((a, b) => b.timestamp - a.timestamp);
    case 'viral':
    default:          return arr.sort((a, b) => b.viralScore - a.viralScore);
  }
}

/** Re-sorts the existing results and re-renders them in place */
function sortAndRenderPosts() {
  if (!currentPosts.length) return;
  renderPostCards(sortPosts(currentPosts, currentFilter));
}

/** Marks the correct filter button as active */
function setActiveFilter(filter) {
  document.querySelectorAll('.filter-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.filter === filter);
  });
}


/* ================================================================
   SECTION 7 — RESULTS RENDERING
   ================================================================ */

function renderResults(keyword, posts) {
  document.getElementById('welcomeState').style.display   = 'none';
  document.getElementById('emptyState').style.display     = 'none';
  document.getElementById('resultsSection').style.display = 'block';

  setTextContent('resultCount', `${posts.length} results for "${keyword}"`);
  renderPostCards(sortPosts(posts, currentFilter));
}

/** Renders the post card grid */
function renderPostCards(posts) {
  const grid = document.getElementById('resultsGrid');
  if (!grid) return;

  grid.innerHTML = posts.map((p, i) => buildPostCard(p, i)).join('');

  // Stagger entrance animations
  grid.querySelectorAll('.post-card').forEach((card, i) => {
    card.style.setProperty('--delay', `${i * 55}ms`);
  });
}

/**
 * Builds the HTML string for a single post card.
 * Includes thumbnail, author info, stats, hashtags, viral score.
 */
function buildPostCard(post, index) {
  const scoreClass = post.viralScore >= 8 ? 'high'
                   : post.viralScore >= 5 ? 'mid' : 'low';
  const timeAgo    = formatTimeAgo(post.timestamp);
  const tagsHtml   = post.hashtags
    .slice(0, 4)
    .map(t => `<span class="tag-chip">${t}</span>`)
    .join('');

  // Score ring fill percentage (for the SVG circle animation)
  const pct = Math.round((post.viralScore / 10) * 100);

  return `
  <article class="post-card" style="animation-delay: var(--delay, 0ms)">

    <!-- Thumbnail -->
    <div class="card-media">
      <img
        src="${escHtml(post.thumbnail)}"
        alt="Instagram post by @${escHtml(post.author.username)}"
        loading="lazy"
        onerror="this.src='https://picsum.photos/seed/err${index}/400/400'"
      >
      <div class="viral-badge ${scoreClass}">
        <svg class="score-ring" viewBox="0 0 36 36">
          <circle class="ring-bg" cx="18" cy="18" r="15.9"/>
          <circle class="ring-fill" cx="18" cy="18" r="15.9"
                  stroke-dasharray="${pct} 100"/>
        </svg>
        <div class="score-text">
          <span class="score-num">${post.viralScore}</span>
          <span class="score-lbl">viral</span>
        </div>
      </div>
    </div>

    <!-- Author row -->
    <div class="card-author">
      <img
        class="author-avatar"
        src="${escHtml(post.author.avatar)}"
        alt="@${escHtml(post.author.username)}"
        onerror="this.src='https://picsum.photos/seed/av${index}/50/50'"
      >
      <div class="author-info">
        <span class="author-name">@${escHtml(post.author.username)}</span>
        <span class="author-followers">${formatNumber(post.author.followers)} followers</span>
      </div>
      <span class="post-time">${timeAgo}</span>
    </div>

    <!-- Caption -->
    <p class="card-caption">${escHtml(truncate(post.caption, 110))}</p>

    <!-- Engagement stats -->
    <div class="card-stats">
      <div class="stat-item">
        <span class="stat-icon likes">♥</span>
        <span class="stat-value">${formatNumber(post.likes)}</span>
        <span class="stat-label">Likes</span>
      </div>
      <div class="stat-item">
        <span class="stat-icon comments">💬</span>
        <span class="stat-value">${formatNumber(post.comments)}</span>
        <span class="stat-label">Comments</span>
      </div>
      <div class="stat-item">
        <span class="stat-icon views">👁</span>
        <span class="stat-value">${formatNumber(post.views)}</span>
        <span class="stat-label">Views</span>
      </div>
    </div>

    <!-- Hashtags -->
    <div class="card-tags">${tagsHtml}</div>

    <!-- CTA -->
    <a href="${escHtml(post.postUrl)}" target="_blank" rel="noopener noreferrer"
       class="card-view-btn">
      View on Instagram ↗
    </a>

  </article>`;
}


/* ================================================================
   SECTION 8 — HASHTAG SUGGESTIONS PANEL
   ================================================================ */

function renderHashtagSuggestions(keyword) {
  const panel = document.getElementById('suggestionsPanel');
  const list  = document.getElementById('suggestionsList');
  if (!panel || !list) return;

  const suggestions = getHashtagSuggestions(keyword);

  list.innerHTML = suggestions.map(s => `
    <div class="suggestion-item" role="button" tabindex="0"
         onclick="fillSearch('${escAttr(s.tag)}')"
         onkeypress="if(event.key==='Enter') fillSearch('${escAttr(s.tag)}')">
      <div class="sug-left">
        <span class="sug-tag">${escHtml(s.tag)}</span>
        ${s.trending ? '<span class="sug-trending">🔥 Trending</span>' : ''}
      </div>
      <div class="sug-right">
        <span class="sug-reach">${formatNumber(s.reach)} posts</span>
        <span class="sug-diff ${s.difficulty.toLowerCase()}">${s.difficulty}</span>
      </div>
    </div>
  `).join('');

  panel.classList.add('visible');
}

/** Fills the search input with `tag` and fires a search */
function fillSearch(tag) {
  const input = document.getElementById('searchInput');
  if (!input) return;
  input.value = tag;
  handleSearch();
}


/* ================================================================
   SECTION 9 — SEARCH HISTORY
   ================================================================ */

function saveToHistory(keyword) {
  let history = getSearchHistory();
  // De-duplicate and keep most recent first, cap at 20
  history = [keyword, ...history.filter(k => k !== keyword)].slice(0, 20);
  localStorage.setItem(CONFIG.STORAGE.SEARCH_HISTORY, JSON.stringify(history));
  renderSearchHistory(history);
}

function getSearchHistory() {
  try {
    return JSON.parse(localStorage.getItem(CONFIG.STORAGE.SEARCH_HISTORY)) || [];
  } catch { return []; }
}

function loadSearchHistory() {
  renderSearchHistory(getSearchHistory());
}

function renderSearchHistory(history) {
  const list = document.getElementById('historyList');
  if (!list) return;

  if (history.length === 0) {
    list.innerHTML = '<li class="history-empty">No searches yet</li>';
    return;
  }

  list.innerHTML = history.map(kw => `
    <li class="history-item" role="button" tabindex="0"
        onclick="fillSearch('${escAttr(kw)}')"
        onkeypress="if(event.key==='Enter') fillSearch('${escAttr(kw)}')">
      <span class="history-icon">⏱</span>
      <span class="history-kw">${escHtml(kw)}</span>
    </li>
  `).join('');
}

function clearSearchHistory() {
  localStorage.removeItem(CONFIG.STORAGE.SEARCH_HISTORY);
  loadSearchHistory();
}


/* ================================================================
   SECTION 10 — LOADING & STATE HELPERS
   ================================================================ */

function showWelcomeState() {
  document.getElementById('welcomeState').style.display   = 'flex';
  document.getElementById('resultsSection').style.display = 'none';
  document.getElementById('emptyState').style.display     = 'none';
}

/** Shows 6 skeleton placeholder cards while fetching */
function showLoadingState() {
  document.getElementById('welcomeState').style.display   = 'none';
  document.getElementById('emptyState').style.display     = 'none';
  document.getElementById('resultsSection').style.display = 'block';
  setTextContent('resultCount', 'Searching…');

  const grid = document.getElementById('resultsGrid');
  if (grid) {
    grid.innerHTML = Array(6).fill('').map(() => `
      <div class="post-card skeleton-card">
        <div class="sk sk-media"></div>
        <div class="sk sk-author"></div>
        <div class="sk sk-line"></div>
        <div class="sk sk-line short"></div>
        <div class="sk sk-stats"></div>
      </div>
    `).join('');
  }
}

function showEmptyState(keyword) {
  document.getElementById('welcomeState').style.display   = 'none';
  document.getElementById('resultsSection').style.display = 'none';
  document.getElementById('emptyState').style.display     = 'flex';
  setTextContent('emptyKeyword', `"${keyword}"`);
}

function showUpgradeBanner() {
  const banner = document.getElementById('upgradeBanner');
  if (banner) {
    banner.style.display = 'flex';
    banner.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
}

function showErrorToast(message) {
  let toast = document.getElementById('errorToast');
  if (!toast) {
    toast = Object.assign(document.createElement('div'), { id: 'errorToast', className: 'error-toast' });
    document.body.appendChild(toast);
  }
  toast.textContent = message;
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 3500);
}


/* ================================================================
   SECTION 11 — UTILITY FUNCTIONS
   ================================================================ */

/** Abbreviates large numbers: 1200 → "1.2K", 1500000 → "1.5M" */
function formatNumber(n) {
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(1) + 'M';
  if (n >= 1_000)     return (n / 1_000).toFixed(1) + 'K';
  return String(n || 0);
}

/** Converts a Unix-ms timestamp to a human-readable "X ago" string */
function formatTimeAgo(ts) {
  const diff = Date.now() - ts;
  const mins = Math.floor(diff / 60_000);
  const hrs  = Math.floor(diff / 3_600_000);
  const days = Math.floor(diff / 86_400_000);
  if (days > 0)  return `${days}d ago`;
  if (hrs  > 0)  return `${hrs}h ago`;
  if (mins > 0)  return `${mins}m ago`;
  return 'just now';
}

/** Safely truncates a string to `max` characters */
function truncate(str, max) {
  if (!str) return '';
  return str.length > max ? str.slice(0, max) + '…' : str;
}

/** Sets the textContent of an element by id, silently if not found */
function setTextContent(id, text) {
  const el = document.getElementById(id);
  if (el) el.textContent = text;
}

/** Plays a CSS shake animation on an element */
function shakeElement(el) {
  if (!el) return;
  el.classList.add('shake');
  el.addEventListener('animationend', () => el.classList.remove('shake'), { once: true });
}

/** Simple debounce: delays `fn` by `ms` ms after each call */
function debounce(fn, ms) {
  let timer;
  return (...args) => { clearTimeout(timer); timer = setTimeout(() => fn(...args), ms); };
}

/** Escape HTML special characters to prevent XSS in innerHTML */
function escHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/** Escape a string for use inside an HTML attribute value */
function escAttr(str) {
  return String(str || '').replace(/'/g, "\\'");
}
