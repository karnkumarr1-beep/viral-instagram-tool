/**
 * ============================================================
 * api.js — API Fetch Logic
 * ============================================================
 * Two modes:
 *  DEMO_MODE = true  → generates realistic mock Instagram data
 *  DEMO_MODE = false → hits the real RapidAPI Instagram Scraper
 *
 * Public functions consumed by app.js:
 *  searchInstagram(keyword)       → Promise<Post[]>
 *  getHashtagSuggestions(keyword) → SuggestionItem[]
 * ============================================================
 */

/* ================================================================
   SECTION 1 — MOCK DATA HELPERS
   Generates plausible-looking Instagram post objects so the UI
   works out of the box without a paid API subscription.
   ================================================================ */

/** Map of topic keywords → related hashtag arrays */
const HASHTAG_DB = {
  travel:      ['#travel','#wanderlust','#explore','#adventure','#travelgram',
                '#globetrotter','#instatravel','#travelphoto','#vacation','#roadtrip'],
  food:        ['#food','#foodporn','#foodie','#yummy','#delicious',
                '#instafood','#foodlover','#cooking','#recipe','#tasty'],
  fitness:     ['#fitness','#gym','#workout','#fitnessmotivation','#health',
                '#fit','#bodybuilding','#training','#motivation','#healthylifestyle'],
  fashion:     ['#fashion','#style','#ootd','#fashionista','#outfit',
                '#streetstyle','#fashionblogger','#clothing','#trendy','#vogue'],
  photography: ['#photography','#photo','#photooftheday','#photographer',
                '#picoftheday','#instaphoto','#naturephotography','#portrait','#landscape','#streetphotography'],
  nature:      ['#nature','#naturelover','#naturalbeauty','#outdoors',
                '#hiking','#mountains','#forest','#sunset','#sky','#earth'],
  business:    ['#business','#entrepreneur','#success','#motivation',
                '#startup','#marketing','#money','#hustle','#leadership','#growth'],
  beauty:      ['#beauty','#makeup','#skincare','#selfcare','#glam',
                '#cosmetics','#beautyblogger','#makeuptutorial','#skincareroutine','#glow'],
  music:       ['#music','#musician','#song','#hiphop','#newmusic',
                '#artist','#studio','#rap','#rnb','#beats'],
  lifestyle:   ['#lifestyle','#life','#instagood','#happy','#love',
                '#instagram','#positivity','#mindset','#goals','#dailylife'],
  tech:        ['#tech','#technology','#coding','#programming','#developer',
                '#software','#ai','#innovation','#gadgets','#digitalnomad'],
  art:         ['#art','#artist','#digitalart','#illustration','#design',
                '#creative','#artwork','#drawing','#painting','#arte'],
};

/** Random integer between min and max (inclusive) */
function randInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

/**
 * Calculates a Viral Score (1.0–10.0) based on engagement rate.
 * engagement = (likes + comments) / views × 100  (as a percentage)
 * Maps 0–15 % → score 1–10 with a curve that rewards high engagement.
 */
function calcViralScore(likes, comments, views) {
  const safeViews   = views || likes * 8;
  const engagement  = ((likes + comments) / safeViews) * 100;
  const normalised  = Math.min(engagement / 15, 1);       // clamp 0–1
  const raw         = normalised * 9 + 1;                  // scale 1–10
  return Math.round(raw * 10) / 10;
}

/**
 * Returns the array of hashtags relevant to a keyword.
 * Tries exact match → partial match → generic fallback.
 */
function resolveHashtags(keyword) {
  const key = keyword.replace(/^#/, '').toLowerCase();
  if (HASHTAG_DB[key]) return HASHTAG_DB[key];
  for (const [cat, tags] of Object.entries(HASHTAG_DB)) {
    if (key.includes(cat) || cat.includes(key)) return tags;
  }
  // Generic fallback
  return [`#${key}`,`#${key}life`,`#${key}gram`,`#${key}lover`,
          '#instagood','#photooftheday','#trending','#viral','#explore','#follow'];
}

/** Builds n mock post objects that look like real Instagram data */
function buildMockPosts(keyword, n = 12) {
  const captions = [
    `Living my best life ✨ ${keyword} vibes only!`,
    `Can't stop, won't stop 🔥 ${keyword}`,
    `This moment is everything 💫 ${keyword}`,
    `Making memories one day at a time 🌟 ${keyword}`,
    `Nothing beats this feeling 🙌 ${keyword} community`,
    `Dream big, work hard, stay humble 💪 ${keyword}`,
    `The journey continues… ${keyword} 🚀`,
    `Grateful for every single moment ❤️ ${keyword}`,
    `This is what passion looks like 🎯 ${keyword}`,
    `Creating something beautiful every day ✨ ${keyword}`,
    `Pushing limits, breaking barriers 💥 ${keyword}`,
    `Every day is a new opportunity 🌅 ${keyword}`,
  ];

  const usernames = [
    'creative_soul_ig','daily_dose_vibes','explore_withme','authentic_moments',
    'the_real_journey','positive_energy_hub','lifestyle_unlocked','passion_driven_life',
    'mindful_creator','bold_and_brave_ig','shine_daily_co','viral_content_hub',
  ];

  const tags = resolveHashtags(keyword);

  return Array.from({ length: n }, (_, i) => {
    const likes    = randInt(1_200, 98_000);
    const comments = randInt(30, Math.floor(likes * 0.06));
    const views    = randInt(likes * 3, likes * 18);
    const score    = calcViralScore(likes, comments, views);

    // Pick 3-5 hashtags for this post
    const postTags = tags.slice(0, randInt(3, 5));

    return {
      id:        `mock_${i}_${Date.now()}`,
      shortcode: Math.random().toString(36).slice(2, 10),
      thumbnail: `https://picsum.photos/seed/${keyword.replace(/\W/g,'')}${i}/400/400`,
      caption:   captions[i % captions.length],
      likes,
      comments,
      views,
      timestamp: Date.now() - randInt(600_000, 604_800_000), // within last 7 days
      author: {
        username:  usernames[i % usernames.length],
        avatar:    `https://picsum.photos/seed/avatar${i}${keyword}/50/50`,
        followers: randInt(5_000, 500_000),
      },
      hashtags:  postTags,
      viralScore: score,
      postUrl:   '#',
    };
  });
}


/* ================================================================
   SECTION 2 — HASHTAG SUGGESTIONS
   ================================================================ */

/**
 * Returns an array of enriched suggestion objects for the sidebar panel.
 * Each item has: { tag, reach, difficulty, trending }
 */
function getHashtagSuggestions(keyword) {
  const tags = resolveHashtags(keyword);
  return tags.map((tag, i) => ({
    tag,
    reach:      randInt(50_000, 5_000_000),
    difficulty: ['Easy','Medium','Hard'][i % 3],
    trending:   i < 3,   // first three are "trending"
  }));
}


/* ================================================================
   SECTION 3 — REAL API CALL
   Only executed when CONFIG.DEMO_MODE is false and a key exists.
   ================================================================ */

/**
 * Calls the RapidAPI Instagram Scraper and normalises the response
 * into the same shape that buildMockPosts() returns.
 */
/** Returns the effective API key: localStorage (admin-saved) first, then config.js */
function getEffectiveApiKey() {
  try {
    const saved = typeof getSiteSettings === 'function' ? getSiteSettings().apiKey : null;
    return (saved && saved.trim()) ? saved.trim() : CONFIG.RAPIDAPI_KEY;
  } catch { return CONFIG.RAPIDAPI_KEY; }
}

async function fetchFromAPI(keyword) {
  const apiKey = getEffectiveApiKey();
  const tag    = encodeURIComponent(keyword.replace(/^#/, ''));
  const url    = `https://instagram-scraper-stable-api.p.rapidapi.com/v1/hashtag?hashtag=${tag}`;

  let res;
  try {
    res = await fetch(url, {
      method: 'GET',
      headers: {
        'x-rapidapi-key':  apiKey,
        'x-rapidapi-host': CONFIG.RAPIDAPI_HOST,
      },
    });
  } catch (e) {
    throw new Error('Network error — check your internet connection.');
  }

  if (!res.ok) {
    let detail = `HTTP ${res.status}`;
    try {
      const errBody = await res.json();
      detail = errBody.message || errBody.error || errBody.info || detail;
    } catch { /* body wasn't JSON */ }
    throw new Error(`API error (${res.status}): ${detail}`);
  }

  const data = await res.json();
  console.log('[ViralGram] Raw API response:', data);

  /* Try all known response paths for this and compatible APIs */
  const edges =
    data?.data?.hashtag?.edge_hashtag_to_media?.edges ||
    data?.graphql?.hashtag?.edge_hashtag_to_media?.edges ||
    data?.data?.edges ||
    [];

  if (edges.length === 0) {
    console.warn('[ViralGram] No edges found — full response:', JSON.stringify(data).slice(0, 1000));
  }

  return edges.map(({ node }) => {
    const likes    = node.edge_liked_by?.count              || 0;
    const comments = node.edge_media_to_comment?.count      || 0;
    const views    = node.video_view_count                  || likes * 8;
    const caption  = node.edge_media_to_caption?.edges?.[0]?.node?.text || '';

    return {
      id:        node.id,
      shortcode: node.shortcode,
      thumbnail: node.display_url || node.thumbnail_src || '',
      caption,
      likes,
      comments,
      views,
      timestamp: (node.taken_at_timestamp || 0) * 1000,
      author: {
        username:  node.owner?.username                || 'unknown',
        avatar:    node.owner?.profile_pic_url         || '',
        followers: node.owner?.edge_followed_by?.count || 0,
      },
      hashtags:   (caption.match(/#\w+/g) || []),
      viralScore: calcViralScore(likes, comments, views),
      postUrl:    `https://www.instagram.com/p/${node.shortcode}/`,
    };
  });
}


/* ================================================================
   SECTION 4 — PUBLIC ENTRY POINT
   ================================================================ */

/**
 * Main function called by app.js when the user submits a search.
 * Returns a Promise that resolves to an array of post objects.
 */
async function searchInstagram(keyword) {
  if (CONFIG.DEMO_MODE) {
    await new Promise(r => setTimeout(r, 600 + Math.random() * 800));
    return buildMockPosts(keyword);
  }

  const apiKey = getEffectiveApiKey();
  if (!apiKey || apiKey.trim() === '') {
    throw new Error('Please add your RapidAPI key in Admin → Settings to see real results');
  }

  return fetchFromAPI(keyword);
}
