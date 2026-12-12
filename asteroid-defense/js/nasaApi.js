/* =====================================================================
   nasaApi.js  —  TALKS TO NASA (with a 3-level safety net)
   ---------------------------------------------------------------------
   Plain English: asks NASA's NeoWs ("Near Earth Object Web Service")
   which asteroids pass Earth on a chosen date. If that fails:
     Level 1: LIVE   – fresh data from api.nasa.gov
     Level 2: SAVED  – the last live data we got for that date (saved
                       in the browser), in case Wi-Fi drops mid-demo
     Level 3: BACKUP – the built-in famous asteroids (fallbackData.js)
   An "API" is just a web address that returns data instead of a page.
   ===================================================================== */

const NasaApi = (function () {

  const BASE_URL = 'https://api.nasa.gov/neo/rest/v1/feed';
  const KEY_STORAGE = 'pdmc_nasa_key';
  const CACHE_PREFIX = 'pdmc_feed_';
  const TIMEOUT_MS = 8000;

  // Browser storage can be blocked in some settings, so every use is
  // wrapped in try/catch — if it fails we just carry on without it.
  function storageGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function storageSet(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* ignore */ } }

  // Which key to use, in order: one typed in ⚙ Settings → the one in
  // config.js → NASA's shared DEMO_KEY.
  function configKey() {
    return (typeof APP_CONFIG !== 'undefined' && APP_CONFIG.NASA_API_KEY) ? APP_CONFIG.NASA_API_KEY : 'DEMO_KEY';
  }
  function getKey() { return storageGet(KEY_STORAGE) || configKey(); }
  function setKey(key) {
    const k = (key || '').trim();
    try { if (k) localStorage.setItem(KEY_STORAGE, k); else localStorage.removeItem(KEY_STORAGE); } catch (e) { /* ignore */ }
  }
  function keyLabel() {
    const k = getKey();
    return k === 'DEMO_KEY' ? 'DEMO_KEY (shared)' : 'personal key …' + k.slice(-4);
  }

  // Turn NASA's big nested JSON into a simple, flat list we can use
  function parseFeed(json, date) {
    const list = (json.near_earth_objects && json.near_earth_objects[date]) || [];
    return list.map(o => {
      const ca = (o.close_approach_data && o.close_approach_data[0]) || {};
      const d = o.estimated_diameter.meters;
      return {
        id: o.id,
        name: o.name.replace(/[()]/g, '').trim(),
        diameterMinM: d.estimated_diameter_min,
        diameterMaxM: d.estimated_diameter_max,
        velocityKms: parseFloat(ca.relative_velocity ? ca.relative_velocity.kilometers_per_second : 15),
        missKm: ca.miss_distance ? parseFloat(ca.miss_distance.kilometers) : null,
        approachDate: ca.close_approach_date_full || ca.close_approach_date || date,
        hazardous: !!o.is_potentially_hazardous_asteroid,
        absoluteMagnitude: o.absolute_magnitude_h,
        composition: 'rock', // NASA's feed doesn't give composition; stony is most common
        jplUrl: o.nasa_jpl_url,
        note: 'Live NASA data. Size is estimated from brightness, so NASA gives a min–max range.'
      };
    }).sort((a, b) => b.diameterMaxM - a.diameterMaxM);
  }

  // Main function: returns { asteroids, source, message }
  async function fetchFeed(date) {
    const url = `${BASE_URL}?start_date=${date}&end_date=${date}&api_key=${encodeURIComponent(getKey())}`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
    try {
      const res = await fetch(url, { signal: controller.signal });
      clearTimeout(timer);
      const remaining = res.headers.get('X-RateLimit-Remaining');
      if (res.status === 429) throw new Error('NASA rate limit reached (too many requests on this key)');
      if (res.status === 403) throw new Error('NASA rejected the API key — check it in Settings');
      if (!res.ok) throw new Error(`NASA server error ${res.status}`);
      const json = await res.json();
      const asteroids = parseFeed(json, date);
      if (asteroids.length === 0) throw new Error('NASA returned no asteroids for that date');
      storageSet(CACHE_PREFIX + date, JSON.stringify(asteroids));
      return {
        asteroids, source: 'live',
        message: `LIVE NASA data · ${asteroids.length} asteroids` + (remaining ? ` · ${remaining} requests left this hour` : '')
      };
    } catch (err) {
      clearTimeout(timer);
      const reason = err.name === 'AbortError' ? 'NASA took too long to answer' : err.message;
      const cached = storageGet(CACHE_PREFIX + date);
      if (cached) {
        try {
          return { asteroids: JSON.parse(cached), source: 'cache', message: `SAVED NASA data (${reason})` };
        } catch (e) { /* fall through */ }
      }
      return { asteroids: FALLBACK_ASTEROIDS.slice(), source: 'backup', message: `BACKUP data: famous real asteroids (${reason})` };
    }
  }

  return { fetchFeed, getKey, setKey, keyLabel, parseFeed };
})();

if (typeof module !== 'undefined') module.exports = NasaApi;
