/**
 * ============================================================
 * editor.js — Visual Site Editor
 * ============================================================
 * Drives the split-screen editor (editor.html).
 * Left sidebar controls update siteConfig in real time.
 * Right iframe shows a live preview of index.html.
 *
 * Storage key: localStorage['SITE_CONFIG']
 * index.html reads this key on load and applies it.
 *
 * Depends on: config.js, auth.js (must load first)
 * ============================================================
 */


/* ================================================================
   SECTION 1 — CONSTANTS & DEFAULT CONFIG
   ================================================================ */

const SITE_CONFIG_KEY = 'SITE_CONFIG';

/** Full default configuration matching the original index.html content */
const DEFAULT_CONFIG = {
  navbar: {
    logoEmoji: '📊',
    logoText: 'ViralGram',
    sticky: true,
    ctaText: 'Get Started Free',
    ctaHref: 'register.html',
    links: [
      { text: 'Features',     href: '#features'    },
      { text: 'How It Works', href: '#how-it-works' },
      { text: 'Pricing',      href: '#pricing'      },
    ],
  },

  hero: {
    badge: 'Now with AI-powered Viral Scoring',
    heading: 'Find Viral Instagram\nContent Instantly',
    headingGradientWord: 'Instantly',
    subheading: 'Search any keyword or hashtag and instantly see the top-performing Instagram posts ranked by viral score, engagement, and reach. Stop guessing — start trending.',
    primaryBtnText:    '🚀 Start for Free',
    primaryBtnHref:    'register.html',
    secondaryBtnText:  'See How It Works',
    secondaryBtnHref:  '#how-it-works',
    gradFrom: '#7c3aed',
    gradTo:   '#ec4899',
    stats: [
      { num: '2M+',  label: 'Posts Analysed' },
      { num: '50K+', label: 'Happy Users'    },
      { num: '98%',  label: 'Accuracy Rate'  },
    ],
  },

  features: {
    heading:    'Everything You Need to Go Viral',
    subheading: 'All the data and insights a content creator, marketer, or brand needs — in one simple tool.',
    cards: [
      { emoji: '🔍', title: 'Keyword & Hashtag Search',  desc: 'Type any keyword or hashtag to instantly surface the most viral Instagram posts matching your niche.' },
      { emoji: '🔥', title: 'Viral Score (out of 10)',   desc: 'Every post gets a Viral Score calculated from likes, comments, views, and engagement rate — so you can spot hits instantly.' },
      { emoji: '📊', title: 'Full Engagement Metrics',   desc: 'See likes, comments, and view counts at a glance on every card. Sort by any metric with a single click.' },
      { emoji: '🏷️', title: 'Hashtag Suggestions',       desc: 'Get 10 related hashtags for every search, with reach estimates and competition difficulty ratings (Easy / Medium / Hard).' },
      { emoji: '⚡', title: 'Smart Filters & Sorting',   desc: 'Sort results by Viral Score, Most Liked, Most Commented, Most Viewed, or Most Recent — in one click.' },
      { emoji: '📜', title: 'Search History',            desc: 'Your recent searches are saved locally so you can revisit any keyword or hashtag without retyping it.' },
    ],
  },

  pricing: {
    heading:    'Simple, Transparent Pricing',
    subheading: 'Start free. Upgrade when you\'re ready to scale.',
    plans: [
      {
        name: 'Free', price: '0', currency: '$', billingPeriod: 'month',
        badgeText: '', showBadge: false, highlighted: false,
        ctaText: 'Get Started Free', ctaHref: 'register.html', trialDays: 0,
        /* Actual enforced limits — changes here update vg_site_settings automatically */
        dailySearches:    5,   // 0 = unlimited
        resultsPerSearch: 12,
        features: [
          { text: '5 searches per day',       included: true  },
          { text: '12 results per search',    included: true  },
          { text: 'Viral Score for every post', included: true },
          { text: 'Hashtag suggestions',      included: true  },
          { text: 'Search history (last 20)', included: true  },
          { text: 'Unlimited searches',       included: false },
          { text: 'Export results to CSV',    included: false },
          { text: 'Priority support',         included: false },
        ],
      },
      {
        name: 'Pro', price: '12', currency: '$', billingPeriod: 'month',
        badgeText: 'Most Popular', showBadge: true, highlighted: true,
        ctaText: 'Upgrade to Pro', ctaHref: 'register.html?plan=premium', trialDays: 0,
        /* Actual enforced limits */
        dailySearches:    0,   // 0 = unlimited
        resultsPerSearch: 50,
        features: [
          { text: 'Unlimited searches',            included: true },
          { text: '50 results per search',         included: true },
          { text: 'Viral Score for every post',    included: true },
          { text: 'Advanced hashtag suggestions',  included: true },
          { text: 'Full search history',           included: true },
          { text: 'Export results to CSV',         included: true },
          { text: 'Trending hashtag alerts',       included: true },
          { text: 'Priority support',              included: true },
        ],
      },
    ],
  },

  footer: {
    logoEmoji: '📊',
    logoText:  'ViralGram',
    tagline:   'Find viral Instagram content and hashtags instantly. Data-driven tools for creators and marketers.',
    copyright: '© 2026 ViralGram. All rights reserved.',
    socials: {
      instagram: { enabled: true,  href: '#', label: 'Instagram', emoji: '📷' },
      twitter:   { enabled: true,  href: '#', label: 'Twitter',   emoji: '🐦' },
      linkedin:  { enabled: true,  href: '#', label: 'LinkedIn',  emoji: '💼' },
      youtube:   { enabled: false, href: '#', label: 'YouTube',   emoji: '▶️' },
      facebook:  { enabled: false, href: '#', label: 'Facebook',  emoji: '📘' },
    },
    columns: [
      { heading: 'Product', links: [
          { text: 'Features',  href: '#features' },
          { text: 'Pricing',   href: '#pricing'  },
          { text: 'Dashboard', href: 'dashboard.html' },
        ],
      },
      { heading: 'Account', links: [
          { text: 'Log in',     href: 'login.html'              },
          { text: 'Sign up',    href: 'register.html'           },
          { text: 'Go Premium', href: 'register.html?plan=premium' },
        ],
      },
      { heading: 'Legal', links: [
          { text: 'Privacy Policy',   href: '#' },
          { text: 'Terms of Service', href: '#' },
          { text: 'Cookie Policy',    href: '#' },
        ],
      },
    ],
  },

  theme: {
    primaryColor: '#7c3aed',
    accentColor:  '#ec4899',
    bgColor:      '#08080f',
    cardColor:    '#111120',
    textColor:    '#f1f0ff',
    borderColor:  '#1a1a2e',
    buttonRadius: 12,
    fontSize:     16,
  },

  admin: {
    title: 'ViralGram Admin',
    navLabels: {
      overview:   'Overview',
      users:      'Users',
      settings:   'Settings',
      searchTool: 'Search Tool',
    },
    statsLabels: {
      totalUsers:    'Total Users',
      proUsers:      'Pro Users',
      freeUsers:     'Free Users',
      activeToday:   'Active Today',
      searchesToday: 'Searches Today',
      totalSearches: 'Total Searches',
      blockedUsers:  'Blocked Users',
      maintenance:   'Maintenance',
    },
    maintenanceMode:    false,
    maintenanceMessage: 'We are currently performing maintenance. Please check back soon.',
  },
};

const THEME_PRESETS = {
  'dark-purple': { primaryColor: '#7c3aed', accentColor: '#ec4899', bgColor: '#08080f', cardColor: '#111120', textColor: '#f1f0ff', borderColor: '#1a1a2e' },
  'dark-blue':   { primaryColor: '#3b82f6', accentColor: '#06b6d4', bgColor: '#070d1f', cardColor: '#0f1a30', textColor: '#e8f0ff', borderColor: '#142040' },
  'dark-green':  { primaryColor: '#10b981', accentColor: '#34d399', bgColor: '#071a0f', cardColor: '#0f2218', textColor: '#ecfdf5', borderColor: '#0f2d1a' },
  'light':       { primaryColor: '#7c3aed', accentColor: '#ec4899', bgColor: '#f8f8ff', cardColor: '#ffffff', textColor: '#1a1a2a', borderColor: '#e5e5f0' },
};


/* ================================================================
   SECTION 2 — GLOBAL STATE
   ================================================================ */
let siteConfig  = null;   // current working copy
let iframeReady = false;  // true once iframe fires 'load'
let autoSaveTimer = null;
let dragSrcIdx = null;    // for drag-to-reorder


/* ================================================================
   SECTION 3 — INITIALISE
   ================================================================ */
document.addEventListener('DOMContentLoaded', () => {
  requireAdmin(); // redirect to admin-login.html if not authenticated

  siteConfig = loadConfig();
  populateControls(siteConfig);
  attachSectionNav();
  attachTopbarActions();
  attachChangeListeners();
  scheduleAutoSave();

  /* Wire up iframe load event */
  const iframe = document.getElementById('editorIframe');
  iframe.addEventListener('load', () => {
    iframeReady = true;
    applyConfigToIframe(siteConfig);
  });

  document.getElementById('previewReloadBtn').addEventListener('click', () => {
    iframeReady = false;
    iframe.src = iframe.src; // reload
  });
});


/* ================================================================
   SECTION 4 — CONFIG LOAD / SAVE
   ================================================================ */

function loadConfig() {
  try {
    const raw = localStorage.getItem(SITE_CONFIG_KEY);
    if (raw) {
      /* Deep-merge saved config onto defaults so new keys are always present */
      return deepMerge(JSON.parse(JSON.stringify(DEFAULT_CONFIG)), JSON.parse(raw));
    }
  } catch (e) { /* ignore parse errors */ }
  return JSON.parse(JSON.stringify(DEFAULT_CONFIG));
}

function saveConfig(silent = false) {
  localStorage.setItem(SITE_CONFIG_KEY, JSON.stringify(siteConfig));
  setSaveStatus('saved');
  if (!silent) showEditorToast('Site config saved!', 'success');
}

function setSaveStatus(state) {
  const el = document.getElementById('editorSaveStatus');
  if (!el) return;
  if (state === 'saved') {
    el.textContent = '✓ Saved';
    el.classList.add('saved');
  } else {
    el.textContent = '● Unsaved';
    el.classList.remove('saved');
  }
}

/** Shallow + nested merge: target keys survive, source adds missing keys */
function deepMerge(target, source) {
  if (typeof source !== 'object' || source === null) return source;
  const out = { ...target };
  for (const key of Object.keys(source)) {
    if (Array.isArray(source[key])) {
      out[key] = source[key]; // arrays come wholesale from saved config
    } else if (typeof source[key] === 'object' && source[key] !== null && typeof target[key] === 'object') {
      out[key] = deepMerge(target[key], source[key]);
    } else {
      out[key] = source[key];
    }
  }
  return out;
}


/* ================================================================
   SECTION 5 — POPULATE ALL CONTROLS FROM CONFIG
   ================================================================ */
function populateControls(cfg) {
  /* ── Navbar ── */
  sv('cfg-navbar-logoEmoji', cfg.navbar.logoEmoji);
  sv('cfg-navbar-logoText',  cfg.navbar.logoText);
  sc('cfg-navbar-sticky',    cfg.navbar.sticky);
  sv('cfg-navbar-ctaText',   cfg.navbar.ctaText);
  sv('cfg-navbar-ctaHref',   cfg.navbar.ctaHref);

  /* ── Hero ── */
  sv('cfg-hero-badge',                cfg.hero.badge);
  sv('cfg-hero-heading',              cfg.hero.heading);
  sv('cfg-hero-headingGradientWord',  cfg.hero.headingGradientWord);
  sv('cfg-hero-subheading',           cfg.hero.subheading);
  sv('cfg-hero-primaryBtnText',       cfg.hero.primaryBtnText);
  sv('cfg-hero-primaryBtnHref',       cfg.hero.primaryBtnHref);
  sv('cfg-hero-secondaryBtnText',     cfg.hero.secondaryBtnText);
  sv('cfg-hero-secondaryBtnHref',     cfg.hero.secondaryBtnHref);
  setColorPair('cfg-hero-gradFrom',   cfg.hero.gradFrom);
  setColorPair('cfg-hero-gradTo',     cfg.hero.gradTo);

  /* ── Features ── */
  sv('cfg-features-heading',    cfg.features.heading);
  sv('cfg-features-subheading', cfg.features.subheading);

  /* ── Pricing ── */
  sv('cfg-pricing-heading',    cfg.pricing.heading);
  sv('cfg-pricing-subheading', cfg.pricing.subheading);

  /* ── Footer ── */
  sv('cfg-footer-logoEmoji', cfg.footer.logoEmoji);
  sv('cfg-footer-logoText',  cfg.footer.logoText);
  sv('cfg-footer-tagline',   cfg.footer.tagline);
  sv('cfg-footer-copyright', cfg.footer.copyright);

  /* ── Theme ── */
  setColorPair('cfg-theme-primaryColor', cfg.theme.primaryColor);
  setColorPair('cfg-theme-accentColor',  cfg.theme.accentColor);
  setColorPair('cfg-theme-bgColor',      cfg.theme.bgColor);
  setColorPair('cfg-theme-cardColor',    cfg.theme.cardColor);
  setColorPair('cfg-theme-textColor',    cfg.theme.textColor);
  setColorPair('cfg-theme-borderColor',  cfg.theme.borderColor);
  setSlider('cfg-theme-buttonRadius', cfg.theme.buttonRadius);
  setSlider('cfg-theme-fontSize',     cfg.theme.fontSize);

  /* ── Admin ── */
  sv('cfg-admin-title',                cfg.admin.title);
  sv('cfg-admin-nav-overview',         cfg.admin.navLabels.overview);
  sv('cfg-admin-nav-users',            cfg.admin.navLabels.users);
  sv('cfg-admin-nav-settings',         cfg.admin.navLabels.settings);
  sv('cfg-admin-nav-searchTool',       cfg.admin.navLabels.searchTool);
  sv('cfg-admin-stats-totalUsers',     cfg.admin.statsLabels.totalUsers);
  sv('cfg-admin-stats-proUsers',       cfg.admin.statsLabels.proUsers);
  sv('cfg-admin-stats-freeUsers',      cfg.admin.statsLabels.freeUsers);
  sv('cfg-admin-stats-activeToday',    cfg.admin.statsLabels.activeToday);
  sv('cfg-admin-stats-searchesToday',  cfg.admin.statsLabels.searchesToday);
  sv('cfg-admin-stats-totalSearches',  cfg.admin.statsLabels.totalSearches);
  sv('cfg-admin-stats-blockedUsers',   cfg.admin.statsLabels.blockedUsers);
  sv('cfg-admin-stats-maintenance',    cfg.admin.statsLabels.maintenance);
  sc('cfg-admin-maintenanceMode',      cfg.admin.maintenanceMode);
  sv('cfg-admin-maintenanceMessage',   cfg.admin.maintenanceMessage);

  /* ── Dynamic lists ── */
  renderNavLinks();
  renderHeroStats();
  renderFeatureCards();
  renderPricingPlans();
  renderFooterSocials();
  renderFooterColumns();
}

/* Shorthand setters */
function sv(id, val)  { const el = document.getElementById(id); if (el) el.value = val ?? ''; }
function sc(id, bool) { const el = document.getElementById(id); if (el) el.checked = !!bool; }
function setColorPair(baseId, hex) {
  const swatch = document.getElementById(baseId);
  const text   = document.getElementById(baseId + '-text');
  const safe   = toSafeHex(hex);
  if (swatch) swatch.value = safe;
  if (text)   text.value   = hex ?? '';
}
function setSlider(id, val) {
  const el   = document.getElementById(id);
  const disp = document.getElementById(id + '-val');
  if (el)   el.value   = val;
  if (disp) disp.textContent = val;
}
/* Convert any color to a 6-digit hex that <input type=color> accepts */
function toSafeHex(c) {
  if (!c || c === 'transparent') return '#000000';
  if (/^#[0-9a-fA-F]{6}$/.test(c)) return c;
  if (/^#[0-9a-fA-F]{3}$/.test(c)) {
    return '#' + c.slice(1).split('').map(x => x+x).join('');
  }
  return '#000000';
}


/* ================================================================
   SECTION 6 — RENDER DYNAMIC LIST CONTROLS
   ================================================================ */

/* ── Nav links ─────────────────────────────────────────────────── */
function renderNavLinks() {
  const list = document.getElementById('navLinksList');
  if (!list) return;
  list.innerHTML = siteConfig.navbar.links.map((lnk, i) => `
    <div class="ed-list-item ed-nav-link-item">
      <div class="ed-item-row">
        <input type="text" class="ed-input ed-input-sm flex-1"
               value="${ea(lnk.text)}" placeholder="Link text"
               data-action="update-navlink-text" data-idx="${i}">
        <input type="text" class="ed-input ed-input-sm flex-1"
               value="${ea(lnk.href)}" placeholder="href"
               data-action="update-navlink-href" data-idx="${i}">
        <button class="ed-delete-btn" data-action="delete-navlink" data-idx="${i}">✕</button>
      </div>
    </div>
  `).join('');
  delegateListEvents(list);
}

/* ── Hero stats ─────────────────────────────────────────────────── */
function renderHeroStats() {
  const list = document.getElementById('heroStatsList');
  if (!list) return;
  list.innerHTML = siteConfig.hero.stats.map((s, i) => `
    <div class="ed-list-item ed-stat-item">
      <div class="ed-item-row">
        <input type="text" class="ed-input ed-input-sm ed-stat-num-input"
               value="${ea(s.num)}" placeholder="50K+"
               data-action="update-stat-num" data-idx="${i}">
        <input type="text" class="ed-input ed-input-sm flex-1"
               value="${ea(s.label)}" placeholder="Happy Users"
               data-action="update-stat-label" data-idx="${i}">
      </div>
    </div>
  `).join('');
  delegateListEvents(list);
}

/* ── Feature cards (drag to reorder) ───────────────────────────── */
function renderFeatureCards() {
  const list = document.getElementById('featureCardsList');
  if (!list) return;
  list.innerHTML = siteConfig.features.cards.map((card, i) => `
    <div class="ed-list-item" draggable="true" data-idx="${i}" data-drag-list="features">
      <div class="ed-item-row">
        <span class="ed-drag-handle" title="Drag to reorder">⋮⋮</span>
        <input type="text" class="ed-input ed-input-sm ed-feature-emoji-input"
               value="${ea(card.emoji)}" placeholder="🔍"
               data-action="update-feature-emoji" data-idx="${i}">
        <input type="text" class="ed-input ed-input-sm flex-1"
               value="${ea(card.title)}" placeholder="Feature title"
               data-action="update-feature-title" data-idx="${i}">
        <button class="ed-delete-btn" data-action="delete-feature" data-idx="${i}">✕</button>
      </div>
      <textarea class="ed-textarea ed-textarea-sm" rows="2"
                style="margin-top:5px;"
                placeholder="Description"
                data-action="update-feature-desc" data-idx="${i}">${eh(card.desc)}</textarea>
    </div>
  `).join('');
  delegateListEvents(list);
  attachDragDrop(list, 'features.cards', renderFeatureCards);
}

/* ── Pricing plans (accordion) ─────────────────────────────────── */
function renderPricingPlans() {
  const list = document.getElementById('pricingPlansList');
  if (!list) return;
  list.innerHTML = siteConfig.pricing.plans.map((plan, pi) => `
    <div class="ed-list-item ed-plan-item" id="plan-item-${pi}">
      <div class="ed-plan-header" data-action="toggle-plan" data-idx="${pi}">
        <span class="ed-plan-name">${eh(plan.name)}</span>
        <span class="ed-plan-price-label">${eh(plan.currency)}${eh(plan.price)}/${eh(plan.billingPeriod)}</span>
        <button class="ed-delete-btn" data-action="delete-plan" data-idx="${pi}">✕</button>
        <span class="ed-plan-chevron">▾</span>
      </div>
      <div class="ed-plan-body" id="plan-body-${pi}">

        <!-- ── ACTUAL PLAN LIMITS (functional — controls what users really get) ── -->
        <div class="ed-plan-limits-box">
          <div class="ed-plan-limits-title">⚡ Actual Plan Limits <span class="ed-plan-limits-hint">(controls what users actually get)</span></div>
          <div class="ed-plan-limits-row">
            <div class="ed-plan-limit-group">
              <label class="ed-label">🔍 Searches / Day</label>
              <div class="ed-limit-input-wrap">
                <input type="number" class="ed-input" min="0"
                       value="${plan.dailySearches ?? 5}"
                       placeholder="5 (0=unlimited)"
                       data-action="update-plan-dailySearches" data-idx="${pi}">
                <span class="ed-limit-note">${(plan.dailySearches ?? 5) === 0 ? 'Unlimited' : (plan.dailySearches ?? 5) + '/day'}</span>
              </div>
            </div>
            <div class="ed-plan-limit-group">
              <label class="ed-label">📄 Results / Search</label>
              <div class="ed-limit-input-wrap">
                <input type="number" class="ed-input" min="1"
                       value="${plan.resultsPerSearch ?? 12}"
                       placeholder="12"
                       data-action="update-plan-resultsPerSearch" data-idx="${pi}">
                <span class="ed-limit-note">${plan.resultsPerSearch ?? 12} per search</span>
              </div>
            </div>
          </div>
        </div>

        <!-- ── PRICING CARD DISPLAY ── -->
        <div class="ed-group">
          <label class="ed-label">Plan Name</label>
          <input type="text" class="ed-input" value="${ea(plan.name)}"
                 data-action="update-plan-name" data-idx="${pi}">
        </div>
        <div class="ed-group">
          <label class="ed-label">Price</label>
          <div class="ed-price-row">
            <input type="text" class="ed-input ed-input-currency" value="${ea(plan.currency)}"
                   placeholder="$" data-action="update-plan-currency" data-idx="${pi}">
            <input type="text" class="ed-input ed-input-price" value="${ea(plan.price)}"
                   placeholder="0" data-action="update-plan-price" data-idx="${pi}">
            <span class="text-dim"> / </span>
            <input type="text" class="ed-input flex-1" value="${ea(plan.billingPeriod)}"
                   placeholder="month" data-action="update-plan-period" data-idx="${pi}">
          </div>
        </div>
        <div class="ed-group">
          <label class="ed-label">Badge Text</label>
          <input type="text" class="ed-input" value="${ea(plan.badgeText)}"
                 placeholder="Most Popular" data-action="update-plan-badge" data-idx="${pi}">
        </div>
        <div class="ed-group ed-group-row">
          <label class="ed-label">Show Badge</label>
          <label class="ed-toggle">
            <input type="checkbox" ${plan.showBadge ? 'checked' : ''}
                   data-action="update-plan-showBadge" data-idx="${pi}">
            <span class="ed-toggle-track"></span>
          </label>
        </div>
        <div class="ed-group ed-group-row">
          <label class="ed-label">Highlight (featured)</label>
          <label class="ed-toggle">
            <input type="checkbox" ${plan.highlighted ? 'checked' : ''}
                   data-action="update-plan-highlighted" data-idx="${pi}">
            <span class="ed-toggle-track"></span>
          </label>
        </div>
        <div class="ed-group">
          <label class="ed-label">CTA Button Text</label>
          <input type="text" class="ed-input" value="${ea(plan.ctaText)}"
                 data-action="update-plan-ctaText" data-idx="${pi}">
        </div>
        <div class="ed-group">
          <label class="ed-label">CTA Button Link</label>
          <input type="text" class="ed-input" value="${ea(plan.ctaHref)}"
                 data-action="update-plan-ctaHref" data-idx="${pi}">
        </div>
        <div class="ed-group">
          <label class="ed-label">Free Trial Days (0 = none)</label>
          <input type="number" class="ed-input" value="${plan.trialDays || 0}"
                 min="0" data-action="update-plan-trialDays" data-idx="${pi}">
        </div>

        <!-- ── FEATURES LIST (display text on pricing card) ── -->
        <div class="ed-group">
          <div class="ed-group-header">
            <label class="ed-label">Features List <span class="ed-hint">(shown on pricing card)</span></label>
            <button class="ed-add-btn" data-action="add-plan-feature" data-idx="${pi}">+ Add</button>
          </div>
          <div class="ed-plan-limits-hint" style="margin-bottom:6px;">
            ✏️ Edit text • ✓/✕ = included/excluded • tip: use the limits above to auto-update
          </div>
          <div class="ed-feature-list">
            ${plan.features.map((f, fi) => `
              <div class="ed-feature-list-item">
                <input type="checkbox" class="ed-feature-included-toggle"
                       ${f.included ? 'checked' : ''}
                       data-action="update-plan-feat-included" data-plan="${pi}" data-feat="${fi}"
                       title="${f.included ? 'Included — click to exclude' : 'Excluded — click to include'}">
                <input type="text" class="ed-input flex-1"
                       value="${ea(f.text)}" placeholder="Feature text"
                       data-action="update-plan-feat-text" data-plan="${pi}" data-feat="${fi}">
                <button class="ed-delete-btn"
                        data-action="delete-plan-feature" data-plan="${pi}" data-feat="${fi}">✕</button>
              </div>
            `).join('')}
          </div>
        </div>

      </div>
    </div>
  `).join('');
  delegateListEvents(list);
}

/* ── Footer socials (fixed list with on/off toggle + href) ──────── */
function renderFooterSocials() {
  const list = document.getElementById('socialLinksList');
  if (!list) return;
  list.innerHTML = Object.entries(siteConfig.footer.socials).map(([key, soc]) => `
    <div class="ed-list-item ed-social-item">
      <span class="ed-social-label">${soc.emoji} ${soc.label}</span>
      <label class="ed-toggle" title="Enable/disable">
        <input type="checkbox" ${soc.enabled ? 'checked' : ''}
               data-action="update-social-enabled" data-key="${key}">
        <span class="ed-toggle-track"></span>
      </label>
      <input type="text" class="ed-input ed-input-sm flex-1"
             value="${ea(soc.href)}" placeholder="https://…"
             data-action="update-social-href" data-key="${key}">
    </div>
  `).join('');
  delegateListEvents(list);
}

/* ── Footer columns (accordion + link management) ──────────────── */
function renderFooterColumns() {
  const list = document.getElementById('footerColumnsList');
  if (!list) return;
  list.innerHTML = siteConfig.footer.columns.map((col, ci) => `
    <div class="ed-list-item ed-col-item" id="col-item-${ci}">
      <div class="ed-col-header" data-action="toggle-col" data-idx="${ci}">
        <span class="ed-col-name">${eh(col.heading)}</span>
        <button class="ed-delete-btn" data-action="delete-col" data-idx="${ci}">✕</button>
        <span class="ed-plan-chevron">▾</span>
      </div>
      <div class="ed-col-body" id="col-body-${ci}">
        <div class="ed-group" style="margin-top:8px;">
          <label class="ed-label">Column Heading</label>
          <input type="text" class="ed-input" value="${ea(col.heading)}"
                 data-action="update-col-heading" data-idx="${ci}">
        </div>
        <div class="ed-group">
          <div class="ed-group-header">
            <label class="ed-label">Links</label>
            <button class="ed-add-btn" data-action="add-col-link" data-idx="${ci}">+ Add</button>
          </div>
          ${col.links.map((lnk, li) => `
            <div class="ed-col-link-row">
              <input type="text" class="ed-input flex-1"
                     value="${ea(lnk.text)}" placeholder="Link text"
                     data-action="update-col-link-text" data-col="${ci}" data-link="${li}">
              <input type="text" class="ed-input flex-1"
                     value="${ea(lnk.href)}" placeholder="href"
                     data-action="update-col-link-href" data-col="${ci}" data-link="${li}">
              <button class="ed-delete-btn"
                      data-action="delete-col-link" data-col="${ci}" data-link="${li}">✕</button>
            </div>
          `).join('')}
        </div>
      </div>
    </div>
  `).join('');
  delegateListEvents(list);
}


/* ================================================================
   SECTION 7 — EVENT DELEGATION FOR DYNAMIC LISTS
   ================================================================ */

/**
 * Attach a single delegated listener to a list container.
 * Handles input, change, and click events via data-action attributes.
 */
function delegateListEvents(container) {
  /* Remove old listener to avoid duplicates */
  container.removeEventListener('input',  container._inputHandler);
  container.removeEventListener('change', container._changeHandler);
  container.removeEventListener('click',  container._clickHandler);

  container._inputHandler = e => handleListInput(e);
  container._changeHandler = e => handleListChange(e);
  container._clickHandler = e => handleListClick(e);

  container.addEventListener('input',  container._inputHandler);
  container.addEventListener('change', container._changeHandler);
  container.addEventListener('click',  container._clickHandler);
}

function handleListInput(e) {
  const el  = e.target;
  const act = el.dataset.action;
  if (!act) return;

  const i   = parseInt(el.dataset.idx ?? el.dataset.col ?? 0, 10);
  const fi  = parseInt(el.dataset.feat ?? el.dataset.link ?? 0, 10);
  const pi  = parseInt(el.dataset.plan ?? 0, 10);
  const key = el.dataset.key;

  switch (act) {
    /* Navbar links */
    case 'update-navlink-text': siteConfig.navbar.links[i].text = el.value; break;
    case 'update-navlink-href': siteConfig.navbar.links[i].href = el.value; break;

    /* Hero stats */
    case 'update-stat-num':   siteConfig.hero.stats[i].num   = el.value; break;
    case 'update-stat-label': siteConfig.hero.stats[i].label = el.value; break;

    /* Feature cards */
    case 'update-feature-emoji': siteConfig.features.cards[i].emoji = el.value; break;
    case 'update-feature-title': siteConfig.features.cards[i].title = el.value; break;
    case 'update-feature-desc':  siteConfig.features.cards[i].desc  = el.value; break;

    /* Pricing plans */
    case 'update-plan-name':      siteConfig.pricing.plans[i].name          = el.value; break;
    case 'update-plan-currency':  siteConfig.pricing.plans[i].currency      = el.value; break;
    case 'update-plan-price':     siteConfig.pricing.plans[i].price         = el.value; break;
    case 'update-plan-period':    siteConfig.pricing.plans[i].billingPeriod = el.value; break;
    case 'update-plan-badge':     siteConfig.pricing.plans[i].badgeText     = el.value; break;
    case 'update-plan-ctaText':   siteConfig.pricing.plans[i].ctaText       = el.value; break;
    case 'update-plan-ctaHref':   siteConfig.pricing.plans[i].ctaHref       = el.value; break;
    case 'update-plan-trialDays': siteConfig.pricing.plans[i].trialDays = parseInt(el.value, 10) || 0; break;

    /* Actual plan limits — updates feature text + real vg_site_settings */
    case 'update-plan-dailySearches': {
      const val = parseInt(el.value, 10);
      if (isNaN(val) || val < 0) break;
      siteConfig.pricing.plans[i].dailySearches = val;
      const featureText = val === 0 ? 'Unlimited searches' : `${val} searches per day`;
      autoUpdatePlanFeatureText(i, ['searches per day', 'unlimited searches', 'searches/day'], featureText);
      syncPlanLimitsToSettings();
      /* Update the hint note next to the input */
      const note = el.closest('.ed-limit-input-wrap')?.querySelector('.ed-limit-note');
      if (note) note.textContent = val === 0 ? 'Unlimited' : val + '/day';
      break;
    }
    case 'update-plan-resultsPerSearch': {
      const val = parseInt(el.value, 10);
      if (isNaN(val) || val < 1) break;
      siteConfig.pricing.plans[i].resultsPerSearch = val;
      const featureText = `${val} results per search`;
      autoUpdatePlanFeatureText(i, ['results per search', 'results/search'], featureText);
      /* Update the hint note */
      const note = el.closest('.ed-limit-input-wrap')?.querySelector('.ed-limit-note');
      if (note) note.textContent = val + ' per search';
      break;
    }

    /* Plan feature text (manual edit) */
    case 'update-plan-feat-text': siteConfig.pricing.plans[pi].features[fi].text = el.value; break;

    /* Socials */
    case 'update-social-href': siteConfig.footer.socials[key].href = el.value; break;

    /* Footer columns */
    case 'update-col-heading':    siteConfig.footer.columns[i].heading           = el.value; break;
    case 'update-col-link-text':  siteConfig.footer.columns[i].links[fi].text   = el.value; break;
    case 'update-col-link-href':  siteConfig.footer.columns[i].links[fi].href   = el.value; break;

    default: return; // not a list action
  }

  /* Sync plan header label without full re-render */
  if (act.startsWith('update-plan-')) {
    const planHeader = document.querySelector(`#plan-item-${i} .ed-plan-price-label`);
    if (planHeader) {
      const p = siteConfig.pricing.plans[i];
      planHeader.textContent = `${p.currency}${p.price}/${p.billingPeriod}`;
    }
    const planName = document.querySelector(`#plan-item-${i} .ed-plan-name`);
    if (planName && act === 'update-plan-name') planName.textContent = el.value;
  }

  markUnsaved();
  debouncedApply();
}

function handleListChange(e) {
  const el  = e.target;
  const act = el.dataset.action;
  if (!act) return;

  const i   = parseInt(el.dataset.idx ?? el.dataset.col ?? 0, 10);
  const fi  = parseInt(el.dataset.feat ?? el.dataset.link ?? 0, 10);
  const pi  = parseInt(el.dataset.plan ?? 0, 10);
  const key = el.dataset.key;

  switch (act) {
    case 'update-plan-showBadge':    siteConfig.pricing.plans[i].showBadge    = el.checked; break;
    case 'update-plan-highlighted':  siteConfig.pricing.plans[i].highlighted  = el.checked; break;
    case 'update-plan-feat-included':
      siteConfig.pricing.plans[pi].features[fi].included = el.checked;
      break;
    case 'update-social-enabled': siteConfig.footer.socials[key].enabled = el.checked; break;
    default: return;
  }

  markUnsaved();
  debouncedApply();
}

function handleListClick(e) {
  const btn = e.target.closest('[data-action]');
  if (!btn) return;
  const act = btn.dataset.action;
  const i   = parseInt(btn.dataset.idx  ?? btn.dataset.col  ?? 0, 10);
  const fi  = parseInt(btn.dataset.feat ?? btn.dataset.link ?? 0, 10);
  const pi  = parseInt(btn.dataset.plan ?? 0, 10);

  /* Stop event so it doesn't bubble into toggle headers */
  if (act.startsWith('delete-') || act.startsWith('add-')) e.stopPropagation();

  switch (act) {
    /* Add / delete nav links */
    case 'add-navlink':
      siteConfig.navbar.links.push({ text: 'New Link', href: '#' });
      renderNavLinks(); markUnsaved(); debouncedApply(); break;

    case 'delete-navlink':
      siteConfig.navbar.links.splice(i, 1);
      renderNavLinks(); markUnsaved(); debouncedApply(); break;

    /* Delete feature cards */
    case 'delete-feature':
      siteConfig.features.cards.splice(i, 1);
      renderFeatureCards(); markUnsaved(); debouncedApply(); break;

    /* Delete pricing plans */
    case 'delete-plan':
      if (!confirm(`Delete plan "${siteConfig.pricing.plans[i].name}"?`)) break;
      siteConfig.pricing.plans.splice(i, 1);
      renderPricingPlans(); markUnsaved(); debouncedApply(); break;

    /* Toggle pricing plan accordion */
    case 'toggle-plan':
      document.getElementById(`plan-item-${i}`)?.classList.toggle('open');
      break;

    /* Add plan feature */
    case 'add-plan-feature':
      siteConfig.pricing.plans[i].features.push({ text: 'New feature', included: true });
      renderPricingPlans();
      /* Re-open the accordion */
      document.getElementById(`plan-item-${i}`)?.classList.add('open');
      markUnsaved(); debouncedApply(); break;

    /* Delete plan feature */
    case 'delete-plan-feature':
      siteConfig.pricing.plans[pi].features.splice(fi, 1);
      renderPricingPlans();
      document.getElementById(`plan-item-${pi}`)?.classList.add('open');
      markUnsaved(); debouncedApply(); break;

    /* Add / delete footer columns */
    case 'add-footer-col':
      siteConfig.footer.columns.push({ heading: 'Column', links: [] });
      renderFooterColumns(); markUnsaved(); debouncedApply(); break;

    case 'delete-col':
      if (!confirm('Delete this column?')) break;
      siteConfig.footer.columns.splice(i, 1);
      renderFooterColumns(); markUnsaved(); debouncedApply(); break;

    /* Toggle footer column accordion */
    case 'toggle-col':
      document.getElementById(`col-item-${i}`)?.classList.toggle('open');
      break;

    /* Add link to footer column */
    case 'add-col-link':
      siteConfig.footer.columns[i].links.push({ text: 'Link', href: '#' });
      renderFooterColumns();
      document.getElementById(`col-item-${i}`)?.classList.add('open');
      markUnsaved(); debouncedApply(); break;

    /* Delete link from footer column — i = col index (data-col), fi = link index (data-link) */
    case 'delete-col-link':
      siteConfig.footer.columns[i].links.splice(fi, 1);
      renderFooterColumns();
      document.getElementById(`col-item-${i}`)?.classList.add('open');
      markUnsaved(); debouncedApply(); break;
  }
}


/* ================================================================
   SECTION 8 — DRAG-TO-REORDER (Feature Cards)
   ================================================================ */
function attachDragDrop(listEl, configPath, rerenderFn) {
  listEl.querySelectorAll('[draggable]').forEach(item => {
    item.addEventListener('dragstart', e => {
      dragSrcIdx = parseInt(item.dataset.idx, 10);
      item.classList.add('dragging');
      e.dataTransfer.effectAllowed = 'move';
    });

    item.addEventListener('dragend', () => {
      dragSrcIdx = null;
      listEl.querySelectorAll('[draggable]').forEach(el => {
        el.classList.remove('dragging', 'drag-over');
      });
    });

    item.addEventListener('dragover', e => {
      e.preventDefault();
      e.dataTransfer.dropEffect = 'move';
      listEl.querySelectorAll('[draggable]').forEach(el => el.classList.remove('drag-over'));
      if (dragSrcIdx !== null && parseInt(item.dataset.idx, 10) !== dragSrcIdx) {
        item.classList.add('drag-over');
      }
    });

    item.addEventListener('drop', e => {
      e.preventDefault();
      const destIdx = parseInt(item.dataset.idx, 10);
      if (dragSrcIdx === null || dragSrcIdx === destIdx) return;

      /* Reorder the array in config */
      const arr   = getNestedVal(siteConfig, configPath);
      const moved = arr.splice(dragSrcIdx, 1)[0];
      arr.splice(destIdx, 0, moved);

      dragSrcIdx = null;
      rerenderFn();
      markUnsaved();
      debouncedApply();
    });
  });
}

/** Get a nested value from an object via dot-path ("features.cards") */
function getNestedVal(obj, path) {
  return path.split('.').reduce((o, k) => o?.[k], obj);
}


/* ================================================================
   SECTION 9 — SIMPLE INPUT CHANGE LISTENERS
   ================================================================ */
function attachChangeListeners() {
  /* Map element IDs to config paths */
  const textMappings = {
    'cfg-navbar-logoEmoji':        ['navbar', 'logoEmoji'],
    'cfg-navbar-logoText':         ['navbar', 'logoText'],
    'cfg-navbar-ctaText':          ['navbar', 'ctaText'],
    'cfg-navbar-ctaHref':          ['navbar', 'ctaHref'],
    'cfg-hero-badge':              ['hero', 'badge'],
    'cfg-hero-heading':            ['hero', 'heading'],
    'cfg-hero-headingGradientWord':['hero', 'headingGradientWord'],
    'cfg-hero-subheading':         ['hero', 'subheading'],
    'cfg-hero-primaryBtnText':     ['hero', 'primaryBtnText'],
    'cfg-hero-primaryBtnHref':     ['hero', 'primaryBtnHref'],
    'cfg-hero-secondaryBtnText':   ['hero', 'secondaryBtnText'],
    'cfg-hero-secondaryBtnHref':   ['hero', 'secondaryBtnHref'],
    'cfg-features-heading':        ['features', 'heading'],
    'cfg-features-subheading':     ['features', 'subheading'],
    'cfg-pricing-heading':         ['pricing', 'heading'],
    'cfg-pricing-subheading':      ['pricing', 'subheading'],
    'cfg-footer-logoEmoji':        ['footer', 'logoEmoji'],
    'cfg-footer-logoText':         ['footer', 'logoText'],
    'cfg-footer-tagline':          ['footer', 'tagline'],
    'cfg-footer-copyright':        ['footer', 'copyright'],
    'cfg-admin-title':             ['admin', 'title'],
    'cfg-admin-nav-overview':      ['admin', 'navLabels', 'overview'],
    'cfg-admin-nav-users':         ['admin', 'navLabels', 'users'],
    'cfg-admin-nav-settings':      ['admin', 'navLabels', 'settings'],
    'cfg-admin-nav-searchTool':    ['admin', 'navLabels', 'searchTool'],
    'cfg-admin-stats-totalUsers':  ['admin', 'statsLabels', 'totalUsers'],
    'cfg-admin-stats-proUsers':    ['admin', 'statsLabels', 'proUsers'],
    'cfg-admin-stats-freeUsers':   ['admin', 'statsLabels', 'freeUsers'],
    'cfg-admin-stats-activeToday': ['admin', 'statsLabels', 'activeToday'],
    'cfg-admin-stats-searchesToday':['admin', 'statsLabels', 'searchesToday'],
    'cfg-admin-stats-totalSearches':['admin', 'statsLabels', 'totalSearches'],
    'cfg-admin-stats-blockedUsers':['admin', 'statsLabels', 'blockedUsers'],
    'cfg-admin-stats-maintenance': ['admin', 'statsLabels', 'maintenance'],
    'cfg-admin-maintenanceMessage':['admin', 'maintenanceMessage'],
  };

  Object.entries(textMappings).forEach(([id, path]) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener('input', () => {
      setNestedVal(siteConfig, path, el.value);
      markUnsaved();
      debouncedApply();
    });
  });

  /* Checkboxes */
  const checkboxMappings = {
    'cfg-navbar-sticky':         ['navbar', 'sticky'],
    'cfg-admin-maintenanceMode': ['admin', 'maintenanceMode'],
  };
  Object.entries(checkboxMappings).forEach(([id, path]) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener('change', () => {
      setNestedVal(siteConfig, path, el.checked);
      markUnsaved();
      applyConfigToIframe(siteConfig); // immediate for toggles
    });
  });

  /* Color pickers: pair swatch + hex text */
  const colorMappings = {
    'cfg-hero-gradFrom':        ['hero', 'gradFrom'],
    'cfg-hero-gradTo':          ['hero', 'gradTo'],
    'cfg-theme-primaryColor':   ['theme', 'primaryColor'],
    'cfg-theme-accentColor':    ['theme', 'accentColor'],
    'cfg-theme-bgColor':        ['theme', 'bgColor'],
    'cfg-theme-cardColor':      ['theme', 'cardColor'],
    'cfg-theme-textColor':      ['theme', 'textColor'],
    'cfg-theme-borderColor':    ['theme', 'borderColor'],
  };
  Object.entries(colorMappings).forEach(([baseId, path]) => {
    const swatch = document.getElementById(baseId);
    const text   = document.getElementById(baseId + '-text');

    if (swatch) swatch.addEventListener('input', () => {
      if (text) text.value = swatch.value;
      setNestedVal(siteConfig, path, swatch.value);
      markUnsaved();
      applyConfigToIframe(siteConfig); // immediate for colors
    });
    if (text) text.addEventListener('input', () => {
      const hex = text.value.trim();
      if (/^#[0-9a-fA-F]{6}$/.test(hex)) {
        if (swatch) swatch.value = hex;
        setNestedVal(siteConfig, path, hex);
        markUnsaved();
        applyConfigToIframe(siteConfig);
      }
    });
  });

  /* Sliders */
  const sliderMappings = {
    'cfg-theme-buttonRadius': ['theme', 'buttonRadius'],
    'cfg-theme-fontSize':     ['theme', 'fontSize'],
  };
  Object.entries(sliderMappings).forEach(([id, path]) => {
    const el   = document.getElementById(id);
    const disp = document.getElementById(id + '-val');
    if (!el) return;
    el.addEventListener('input', () => {
      const val = parseInt(el.value, 10);
      if (disp) disp.textContent = val;
      setNestedVal(siteConfig, path, val);
      markUnsaved();
      applyConfigToIframe(siteConfig);
    });
  });

  /* Add buttons for nav links, feature cards, plans, footer columns */
  document.getElementById('addNavLink')?.addEventListener('click', () => {
    siteConfig.navbar.links.push({ text: 'New Link', href: '#' });
    renderNavLinks(); markUnsaved(); debouncedApply();
  });
  document.getElementById('addFeatureCard')?.addEventListener('click', () => {
    siteConfig.features.cards.push({ emoji: '⭐', title: 'New Feature', desc: 'Feature description.' });
    renderFeatureCards(); markUnsaved(); debouncedApply();
  });
  document.getElementById('addPricingPlan')?.addEventListener('click', () => {
    siteConfig.pricing.plans.push({
      name: 'New Plan', price: '0', currency: '$', billingPeriod: 'month',
      badgeText: '', showBadge: false, highlighted: false,
      ctaText: 'Get Started', ctaHref: 'register.html', trialDays: 0,
      dailySearches: 5, resultsPerSearch: 12,
      features: [{ text: 'Feature one', included: true }],
    });
    renderPricingPlans(); markUnsaved(); debouncedApply();
  });
  document.getElementById('addFooterColumn')?.addEventListener('click', () => {
    siteConfig.footer.columns.push({ heading: 'New Column', links: [{ text: 'Link', href: '#' }] });
    renderFooterColumns(); markUnsaved(); debouncedApply();
  });

  /* Theme presets */
  document.querySelectorAll('.ed-preset-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const preset = THEME_PRESETS[btn.dataset.preset];
      if (!preset) return;
      Object.assign(siteConfig.theme, preset);
      /* Update color control pairs */
      Object.keys(preset).forEach(k => {
        setColorPair(`cfg-theme-${k}`, preset[k]);
      });
      markUnsaved();
      applyConfigToIframe(siteConfig);
      showEditorToast(`Applied "${btn.dataset.preset}" theme`, 'info');
    });
  });
}

/** Set a value at a dot-path in an object */
function setNestedVal(obj, path, value) {
  const keys = Array.isArray(path) ? path : path.split('.');
  const last  = keys.pop();
  const target = keys.reduce((o, k) => o[k], obj);
  if (target) target[last] = value;
}


/* ================================================================
   SECTION 10 — SECTION NAV TABS
   ================================================================ */
function attachSectionNav() {
  document.querySelectorAll('.ed-nav-btn[data-section]').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.ed-nav-btn').forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.ed-section').forEach(s => s.classList.remove('active'));
      btn.classList.add('active');
      const sec = document.getElementById(`ed-section-${btn.dataset.section}`);
      if (sec) sec.classList.add('active');
    });
  });

  /* Mouse wheel scrolls the tab bar horizontally.
     Browsers only fire horizontal scroll natively on trackpads;
     for a normal mouse wheel we must convert deltaY → scrollLeft. */
  const nav = document.querySelector('.ed-section-nav');
  if (nav) {
    nav.addEventListener('wheel', e => {
      /* If the user is actually scrolling horizontally (trackpad), let it pass */
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      e.preventDefault();
      nav.scrollLeft += e.deltaY * 0.8;
    }, { passive: false });
  }
}


/* ================================================================
   SECTION 11 — TOPBAR ACTIONS (Save, Reset, Export, Import, Preview)
   ================================================================ */
function attachTopbarActions() {
  /* Save */
  document.getElementById('editorSaveBtn')?.addEventListener('click', () => saveConfig());

  /* Reset */
  document.getElementById('editorResetBtn')?.addEventListener('click', () => {
    if (!confirm('Reset all content to defaults? This cannot be undone.')) return;
    siteConfig = JSON.parse(JSON.stringify(DEFAULT_CONFIG));
    populateControls(siteConfig);
    saveConfig(true); // save silently
    applyConfigToIframe(siteConfig);
    showEditorToast('Reset to defaults.', 'info');
  });

  /* Export JSON */
  document.getElementById('editorExportBtn')?.addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(siteConfig, null, 2)], { type: 'application/json' });
    const url  = URL.createObjectURL(blob);
    const a    = Object.assign(document.createElement('a'), { href: url, download: 'site-config.json' });
    a.click();
    URL.revokeObjectURL(url);
    showEditorToast('Config exported as site-config.json', 'success');
  });

  /* Import JSON */
  const importBtn   = document.getElementById('editorImportBtn');
  const importInput = document.getElementById('editorImportInput');

  importBtn?.addEventListener('click', () => importInput?.click());
  importInput?.addEventListener('change', e => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => {
      try {
        const parsed = JSON.parse(ev.target.result);
        siteConfig = deepMerge(JSON.parse(JSON.stringify(DEFAULT_CONFIG)), parsed);
        populateControls(siteConfig);
        saveConfig(true);
        applyConfigToIframe(siteConfig);
        showEditorToast('Config imported successfully!', 'success');
      } catch {
        showEditorToast('Invalid JSON file.', 'error');
      }
    };
    reader.readAsText(file);
    importInput.value = ''; // allow re-import of same file
  });

  /* Desktop / Mobile preview toggle */
  document.querySelectorAll('.preview-toggle-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.preview-toggle-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const outer = document.getElementById('editorIframeOuter');
      if (btn.dataset.mode === 'mobile') {
        outer.classList.add('mobile-mode');
      } else {
        outer.classList.remove('mobile-mode');
      }
    });
  });
}


/* ================================================================
   SECTION 12 — APPLY CONFIG TO IFRAME (live preview update)
   ================================================================ */

/** Escape helpers for injecting into the iframe DOM */
function eh(str) {
  return String(str ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
}
function ea(str) {
  return String(str ?? '').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
}

/** Main apply function — directly manipulates iframe.contentDocument */
function applyConfigToIframe(cfg) {
  if (!iframeReady) return;
  const doc = document.getElementById('editorIframe')?.contentDocument;
  if (!doc || !doc.body) return;

  const q  = sel => doc.querySelector(sel);
  const qa = sel => doc.querySelectorAll(sel);

  try {
    /* ── THEME (first — so color vars apply to all below) ── */
    applyThemeToDoc(doc, cfg.theme);

    /* ── NAVBAR ── */
    qa('.logo-icon').forEach(el => el.textContent = cfg.navbar.logoEmoji);
    qa('.logo-text').forEach(el => el.textContent = cfg.navbar.logoText);

    const navList = q('.nav-links');
    if (navList) {
      navList.innerHTML = cfg.navbar.links.map(l =>
        `<li><a href="${ea(l.href)}">${eh(l.text)}</a></li>`
      ).join('');
    }

    const navCtaPrimary = q('#navCta .btn-primary');
    if (navCtaPrimary) {
      navCtaPrimary.textContent = cfg.navbar.ctaText;
      navCtaPrimary.href = cfg.navbar.ctaHref;
    }

    const navbar = q('#navbar');
    if (navbar) {
      if (cfg.navbar.sticky) {
        navbar.style.position = 'fixed';
      } else {
        navbar.style.position = 'relative';
      }
    }

    /* ── HERO ── */
    const heroBadge = q('.hero-badge');
    if (heroBadge) {
      const dot = heroBadge.querySelector('.hero-badge-dot');
      heroBadge.textContent = cfg.hero.badge;
      if (dot) heroBadge.prepend(dot);
    }

    const heroTitle = q('.hero-title');
    if (heroTitle) {
      /* Build heading with gradient word highlighted */
      const raw  = cfg.hero.heading.replace(/\\n/g, '\n');
      const gw   = cfg.hero.headingGradientWord?.trim();
      let html   = eh(raw).replace(/\n/g, '<br>');
      if (gw && gw.length > 0) {
        html = html.replace(eh(gw), `<span class="gradient-text">${eh(gw)}</span>`);
      }
      heroTitle.innerHTML = html;
    }

    const heroSub = q('.hero-sub');
    if (heroSub) heroSub.textContent = cfg.hero.subheading;

    const heroPrimaryBtn = q('.hero-cta .btn-primary');
    if (heroPrimaryBtn) {
      heroPrimaryBtn.textContent = cfg.hero.primaryBtnText;
      heroPrimaryBtn.href = cfg.hero.primaryBtnHref;
    }
    const heroSecondaryBtn = q('.hero-cta .btn-outline');
    if (heroSecondaryBtn) {
      heroSecondaryBtn.textContent = cfg.hero.secondaryBtnText;
      heroSecondaryBtn.href = cfg.hero.secondaryBtnHref;
    }

    /* Orb gradient colors */
    const orb1 = q('.orb-1');
    const orb2 = q('.orb-2');
    if (orb1) orb1.style.background = cfg.hero.gradFrom;
    if (orb2) orb2.style.background = cfg.hero.gradTo;

    /* Hero stats */
    const heroStats = q('.hero-stats');
    if (heroStats) {
      const statDivs = heroStats.querySelectorAll(':scope > div');
      cfg.hero.stats.forEach((s, i) => {
        if (statDivs[i]) {
          const numEl = statDivs[i].querySelector('.hero-stat-num');
          const lblEl = statDivs[i].querySelector('.hero-stat-lbl');
          if (numEl) numEl.textContent = s.num;
          if (lblEl) lblEl.textContent = s.label;
        }
      });
    }

    /* ── FEATURES ── */
    const featTitle = q('#features .section-title');
    if (featTitle) featTitle.textContent = cfg.features.heading;
    const featSub = q('#features .section-sub');
    if (featSub) featSub.textContent = cfg.features.subheading;

    const featGrid = q('.features-grid');
    if (featGrid) {
      featGrid.innerHTML = cfg.features.cards.map(c => `
        <div class="feature-card">
          <div class="feature-icon">${eh(c.emoji)}</div>
          <h3 class="feature-title">${eh(c.title)}</h3>
          <p class="feature-desc">${eh(c.desc)}</p>
        </div>
      `).join('');
    }

    /* ── PRICING ── */
    const pricTitle = q('#pricing .section-title');
    if (pricTitle) pricTitle.textContent = cfg.pricing.heading;
    const pricSub = q('#pricing .section-sub');
    if (pricSub) pricSub.textContent = cfg.pricing.subheading;

    const pricGrid = q('.pricing-grid');
    if (pricGrid) {
      pricGrid.innerHTML = cfg.pricing.plans.map(p => `
        <div class="pricing-card${p.highlighted ? ' featured' : ''}">
          ${p.showBadge && p.badgeText ? `<span class="pricing-badge">${eh(p.badgeText)}</span>` : ''}
          <div class="pricing-plan">${eh(p.name)}</div>
          <div class="pricing-price">${eh(p.currency)}${eh(p.price)} <span>/ ${eh(p.billingPeriod)}</span></div>
          ${p.trialDays > 0 ? `<p style="font-size:0.8rem;color:var(--green);margin-bottom:8px;">${p.trialDays}-day free trial</p>` : ''}
          <p class="pricing-desc"></p>
          <ul class="pricing-features">
            ${p.features.map(f => `<li${f.included ? '' : ' class="no"'}>${eh(f.text)}</li>`).join('')}
          </ul>
          <a href="${ea(p.ctaHref)}" class="btn ${p.highlighted ? 'btn-primary' : 'btn-outline'} pricing-cta">${eh(p.ctaText)}</a>
        </div>
      `).join('');
    }

    /* ── FOOTER ── */
    const footerInner = q('.footer-inner');
    if (footerInner) {
      footerInner.innerHTML = `
        <div class="footer-brand">
          <a href="index.html" class="logo" style="font-size:1.1rem;">
            <div class="logo-icon">${eh(cfg.footer.logoEmoji)}</div>
            <span class="logo-text">${eh(cfg.footer.logoText)}</span>
          </a>
          <p>${eh(cfg.footer.tagline)}</p>
        </div>
        ${cfg.footer.columns.map(col => `
          <div class="footer-col">
            <h4>${eh(col.heading)}</h4>
            <ul>${col.links.map(l => `<li><a href="${ea(l.href)}">${eh(l.text)}</a></li>`).join('')}</ul>
          </div>
        `).join('')}
      `;
    }

    const footerCopyright = q('.footer-bottom span');
    if (footerCopyright) footerCopyright.textContent = cfg.footer.copyright;

    const footerSocial = q('.footer-social');
    if (footerSocial) {
      const socials = Object.entries(cfg.footer.socials)
        .filter(([, v]) => v.enabled)
        .map(([k, v]) => `<a href="${ea(v.href)}" title="${eh(v.label)}">${eh(v.emoji)}</a>`)
        .join('');
      footerSocial.innerHTML = socials +
        `<a href="admin-login.html" title="Admin" style="font-size:0.7rem;padding:0 8px;border-radius:6px;opacity:0.5;">🛡️ Admin</a>`;
    }

  } catch (err) {
    /* Silently ignore DOM errors (e.g. iframe navigated away) */
  }
}

/** Inject a <style> tag with CSS custom property overrides into the iframe document */
function applyThemeToDoc(doc, theme) {
  let tag = doc.getElementById('vg-site-config-theme');
  if (!tag) {
    tag = doc.createElement('style');
    tag.id = 'vg-site-config-theme';
    doc.head?.appendChild(tag);
  }

  const r = v => parseInt(v.slice(1), 16);
  const primary = theme.primaryColor || '#7c3aed';
  const accent  = theme.accentColor  || '#ec4899';
  const bg      = theme.bgColor      || '#08080f';
  const card    = theme.cardColor    || '#111120';
  const txt     = theme.textColor    || '#f1f0ff';
  const bdr     = theme.borderColor  || '#1a1a2e';
  const radius  = theme.buttonRadius ?? 12;
  const fsize   = theme.fontSize     ?? 16;

  tag.textContent = `
    :root {
      --purple:    ${primary};
      --purple-lt: ${lighten(primary, 0.3)};
      --pink:      ${accent};
      --pink-lt:   ${lighten(accent, 0.2)};
      --bg-root:   ${bg};
      --bg-card:   ${card};
      --bg-card2:  ${lighten(card, 0.05)};
      --txt-1:     ${txt};
      --txt-2:     ${alphaMix(txt, 0.6)};
      --txt-3:     ${alphaMix(txt, 0.35)};
      --border:    rgba(255,255,255,0.07);
      --border-2:  ${alpha(primary, 0.3)};
      --grad:      linear-gradient(135deg, ${primary} 0%, ${accent} 100%);
      --grad-soft: linear-gradient(135deg, ${alpha(primary,0.15)} 0%, ${alpha(accent,0.15)} 100%);
      --grad-text: linear-gradient(135deg, ${lighten(primary,0.3)} 0%, ${lighten(accent,0.2)} 100%);
      --glow:      0 0 60px ${alpha(primary,0.25)};
      --glow-sm:   0 0 20px ${alpha(primary,0.2)};
      --radius:    ${radius}px;
      --radius-lg: ${Math.round(radius * 1.66)}px;
      --radius-xl: ${Math.round(radius * 2.33)}px;
    }
    html { font-size: ${fsize}px; }
    body { background: ${bg}; color: ${txt}; }
  `;
}

/* Tiny color helpers (no external library) */
function alpha(hex, a) {
  const v = parseHex(hex);
  return v ? `rgba(${v[0]},${v[1]},${v[2]},${a})` : hex;
}
function lighten(hex, amt) {
  const v = parseHex(hex);
  if (!v) return hex;
  return '#' + v.map(c => Math.min(255, Math.round(c + (255-c)*amt)).toString(16).padStart(2,'0')).join('');
}
function alphaMix(hex, strength) {
  /* Mix the hex color with white at given strength for use as text */
  return alpha(hex, strength);
}
function parseHex(hex) {
  if (!hex || hex[0] !== '#') return null;
  const h = hex.slice(1);
  if (h.length === 3) return [parseInt(h[0]+h[0],16), parseInt(h[1]+h[1],16), parseInt(h[2]+h[2],16)];
  if (h.length === 6) return [parseInt(h.slice(0,2),16), parseInt(h.slice(2,4),16), parseInt(h.slice(4,6),16)];
  return null;
}


/* ================================================================
   SECTION 12b — PLAN LIMIT HELPERS
   ================================================================ */

/**
 * Find the first feature in a plan whose text matches one of the given
 * keywords (case-insensitive) and replace its text with newText.
 * If no match found, does nothing (does not add a new feature).
 */
function autoUpdatePlanFeatureText(planIdx, keywords, newText) {
  const features = siteConfig.pricing.plans[planIdx]?.features;
  if (!features) return;
  const idx = features.findIndex(f =>
    keywords.some(kw => f.text.toLowerCase().includes(kw.toLowerCase()))
  );
  if (idx >= 0) {
    features[idx].text = newText;
    /* Refresh the feature list rows in the sidebar to show updated text */
    renderPricingPlans();
    document.getElementById(`plan-item-${planIdx}`)?.classList.add('open');
  }
}

/**
 * Read each plan's dailySearches and write them into vg_site_settings
 * so the actual search quota enforced by auth.js matches what the
 * pricing editor says.
 * Free plan  → freeLimit
 * Highlighted (Pro) plan → proLimit  (0 means 999 = unlimited)
 */
function syncPlanLimitsToSettings() {
  if (typeof getSiteSettings !== 'function' || typeof saveSiteSettings !== 'function') return;
  const settings = getSiteSettings();

  const freePlan = siteConfig.pricing.plans.find(p => !p.highlighted);
  const proPlan  = siteConfig.pricing.plans.find(p =>  p.highlighted);

  if (freePlan && freePlan.dailySearches !== undefined) {
    settings.freeLimit = freePlan.dailySearches === 0 ? 999 : freePlan.dailySearches;
  }
  if (proPlan && proPlan.dailySearches !== undefined) {
    settings.proLimit = proPlan.dailySearches === 0 ? 999 : proPlan.dailySearches;
  }

  saveSiteSettings(settings);
}


/* ================================================================
   SECTION 13 — AUTO-SAVE & DEBOUNCE
   ================================================================ */

/** Debounced wrapper — waits 400ms of quiet before calling applyConfigToIframe */
let _debTimer = null;
function debouncedApply() {
  clearTimeout(_debTimer);
  _debTimer = setTimeout(() => applyConfigToIframe(siteConfig), 400);
}

function markUnsaved() {
  setSaveStatus('unsaved');
}

/** Auto-save to localStorage every 30 seconds */
function scheduleAutoSave() {
  clearInterval(autoSaveTimer);
  autoSaveTimer = setInterval(() => {
    saveConfig(true); // silent — no toast
    showEditorToast('Auto-saved', 'info');
  }, 30000);
}


/* ================================================================
   SECTION 14 — TOAST NOTIFICATION
   ================================================================ */
function showEditorToast(message, type = 'success') {
  const toast = document.getElementById('editorToast');
  if (!toast) return;
  toast.textContent = message;
  toast.className   = `editor-toast ${type} show`;
  clearTimeout(toast._timer);
  toast._timer = setTimeout(() => toast.classList.remove('show'), 3000);
}
