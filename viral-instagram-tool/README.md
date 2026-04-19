# ViralGram — Viral Instagram Keyword & Hashtag Search Tool

A fully client-side web app for discovering viral Instagram posts and
hashtags by keyword search. Built with pure HTML, CSS, and JavaScript
(no frameworks or build step required).

---

## Features

| Feature | Free | Pro |
|---------|------|-----|
| Keyword / hashtag search | ✓ | ✓ |
| Viral Score (0–10) per post | ✓ | ✓ |
| Likes / Comments / Views stats | ✓ | ✓ |
| Sort by Viral, Liked, Commented, Viewed, Recent | ✓ | ✓ |
| Hashtag suggestions with reach & difficulty | ✓ | ✓ |
| Search history (last 20 keywords) | ✓ | ✓ |
| Daily search limit | 5/day | Unlimited |
| Results per search | 12 | 12+ |

---

## Project Structure

```
viral-instagram-tool/
├── index.html        Landing page (hero, features, pricing, testimonials)
├── dashboard.html    Main search tool dashboard
├── login.html        Login page
├── register.html     Registration page with plan selection
│
├── style.css         Global styles + landing page (CSS variables, layout)
├── dashboard.css     Dashboard-specific layout and components
├── auth.css          Login / Register page styles
│
├── config.js         App-wide constants, API keys, storage keys
├── api.js            RapidAPI fetch logic + mock data engine
├── auth.js           Registration, login, logout, quota management
├── app.js            Dashboard logic: search, render, sort, history
│
└── README.md         This file
```

---

## Quick Start (Demo Mode)

1. **Clone or download** this folder.
2. **Open `index.html`** in any modern browser — no server needed.
3. Click **Get Started Free** and register an account (stored locally).
4. You'll land on the **Dashboard** — type any keyword and hit Search.

> The app runs in **Demo Mode** by default, generating realistic mock
> Instagram data so everything works without a real API key.

---

## Connecting to a Real Instagram API

1. Sign up at [RapidAPI](https://rapidapi.com) (free tier available).
2. Search for **"Instagram Scraper API"** by *letscrape-6bRB7*.
3. Subscribe and copy your API key.
4. Open **`config.js`** and replace the placeholder:

```js
RAPIDAPI_KEY: 'YOUR_RAPIDAPI_KEY_HERE',  // ← paste here
```

5. Also set:

```js
DEMO_MODE: false,
```

6. Reload the dashboard and search for real Instagram data.

---

## Authentication Notes

- User accounts are stored in **`localStorage`** — no backend required.
- Passwords are obfuscated (not cryptographically hashed).
- This is a **demo / prototype** implementation. For production use,
  add a real backend with proper password hashing (bcrypt) and JWT sessions.

---

## Search Quota System

- **Free users** get 5 searches per calendar day (resets at midnight local time).
- **Premium users** have unlimited searches.
- The counter is stored in `localStorage` and automatically resets each day.
- To simulate a premium account, register and select the "Pro" plan.

---

## Viral Score Algorithm

Each post receives a score from **1.0 to 10.0** based on engagement rate:

```
engagementRate = (likes + comments) / views × 100   (%)
normalised     = min(engagementRate / 15, 1)          (0–1)
viralScore     = normalised × 9 + 1                   (1–10)
```

- **8–10** (green)  = Highly viral
- **5–7**  (yellow) = Moderately engaging
- **1–4**  (grey)   = Low engagement

---

## Technologies Used

- **HTML5** — semantic markup
- **CSS3** — custom properties, grid, flexbox, animations, `backdrop-filter`
- **Vanilla JavaScript (ES2020+)** — modules, async/await, optional chaining
- **localStorage** — session, quota, and history persistence
- **RapidAPI** — Instagram Scraper (with mock-data fallback)
- **Google Fonts** — Inter typeface

No npm, no bundler, no framework. Open the HTML file and go.

---

## Browser Support

| Browser | Minimum Version |
|---------|----------------|
| Chrome  | 88+ |
| Firefox | 89+ |
| Safari  | 14+ |
| Edge    | 88+ |

---

## License

MIT — free to use and modify for personal or commercial projects.
