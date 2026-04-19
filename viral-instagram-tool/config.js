/**
 * ============================================================
 * config.js — ViralGram Application Configuration
 * ============================================================
 * All app-wide constants, API credentials, and storage keys
 * live here so you only ever change them in one place.
 *
 * HOW TO USE A REAL API:
 *  1. Sign up at https://rapidapi.com
 *  2. Search for "Instagram Scraper API" by letscrape-6bRB7
 *  3. Subscribe (free tier available)
 *  4. Copy your key into RAPIDAPI_KEY below
 *  5. Set DEMO_MODE to false
 * ============================================================
 */

const CONFIG = {

  /* ----------------------------------------------------------
   * RapidAPI Credentials
   * ---------------------------------------------------------- */
  RAPIDAPI_KEY:  'f42643d3b2mshdbe64d4788509aep1c9342jsn84207a5eb0fb',   // ← paste your RapidAPI key here
  RAPIDAPI_HOST: 'instagram-scraper-stable-api.p.rapidapi.com',
  BASE_URL:      'https://instagram-scraper-stable-api.p.rapidapi.com/v1',

  /* ----------------------------------------------------------
   * App Identity
   * ---------------------------------------------------------- */
  APP_NAME: 'ViralGram',
  VERSION:  '1.0.0',

  /* ----------------------------------------------------------
   * Plan Limits
   * Free users get this many searches per calendar day.
   * These values can be overridden via Admin > Settings and
   * saved into localStorage under STORAGE.SITE_SETTINGS.
   * ---------------------------------------------------------- */
  FREE_DAILY_SEARCHES: 5,
  PRO_DAILY_SEARCHES:  Infinity,  // effectively unlimited

  /* ----------------------------------------------------------
   * Admin Credentials
   * ⚠️  CLIENT-SIDE DEMO ONLY — credentials are readable in
   *     the source. Replace with a real backend for production.
   * ---------------------------------------------------------- */
  ADMIN: {
    EMAIL: 'admin@tool.com',
    PASSWORD: 'admin123',   // plain text — demo only
    NAME: 'Admin',
  },

  /* ----------------------------------------------------------
   * localStorage Keys
   * Using constants prevents typo-driven bugs across files.
   * ---------------------------------------------------------- */
  STORAGE: {
    /* ---- user session ---- */
    USER:           'vg_user',           // current logged-in user object
    SEARCH_COUNT:   'vg_search_count',   // integer, resets daily
    SEARCH_DATE:    'vg_search_date',    // YYYY-MM-DD string

    /* ---- user data ---- */
    SEARCH_HISTORY: 'vg_search_history', // JSON array of keyword strings
    SAVED_RESULTS:  'vg_saved_results',  // JSON array of saved post objects
    // Saved hashtags keyed per user email to avoid collision
    // Usage: STORAGE.SAVED_HASHTAGS + '_' + email
    SAVED_HASHTAGS: 'vg_saved_hashtags',

    /* ---- multi-user registry (used by admin panel) ---- */
    ALL_USERS:      'vg_all_users',      // JSON array of all registered users
    BLOCKED_USERS:  'vg_blocked',        // JSON array of blocked email strings

    /* ---- admin session ---- */
    ADMIN_SESSION:  'vg_admin',          // 'true' string when admin is logged in

    /* ---- site-wide settings (editable via Admin > Settings) ---- */
    SITE_SETTINGS:  'vg_site_settings',  // JSON object
  },

  /* ----------------------------------------------------------
   * Demo Mode
   * When true the app returns realistic mock data instead of
   * making real network requests.  Flip to false once you have
   * a valid RAPIDAPI_KEY.
   * ---------------------------------------------------------- */
  DEMO_MODE: false,
};
