/* =====================================================================
   translations.js  —  "SCIENCE TO PLAIN ENGLISH" TRANSLATOR
   ---------------------------------------------------------------------
   Plain English: judges shouldn't need a science degree. Every function
   here takes a raw number (meters, km/s, joules, km) and turns it into
   an everyday comparison, like "as tall as a 12-story building".
   ===================================================================== */

const Translate = (function () {

  const MOUNTAIN_HOUSE = { name: 'Mountain House', lat: 37.7739, lon: -121.5442 };

  // Real places around us (lat/lon), used for "the damage reaches ___"
  const PLACES = [
    { name: 'Byron', lat: 37.8672, lon: -121.6380 },
    { name: 'Tracy', lat: 37.7397, lon: -121.4252 },
    { name: 'Discovery Bay', lat: 37.9085, lon: -121.6002 },
    { name: 'Livermore', lat: 37.6819, lon: -121.7680 },
    { name: 'Brentwood', lat: 37.9319, lon: -121.6958 },
    { name: 'Lathrop', lat: 37.8224, lon: -121.2766 },
    { name: 'Manteca', lat: 37.7974, lon: -121.2161 },
    { name: 'Pleasanton', lat: 37.6624, lon: -121.8747 },
    { name: 'Stockton', lat: 37.9577, lon: -121.2908 },
    { name: 'Dublin', lat: 37.7022, lon: -121.9358 },
    { name: 'San Ramon', lat: 37.7799, lon: -121.9780 },
    { name: 'Modesto', lat: 37.6391, lon: -120.9969 },
    { name: 'Walnut Creek', lat: 37.9101, lon: -122.0652 },
    { name: 'San Jose', lat: 37.3382, lon: -121.8863 },
    { name: 'Oakland', lat: 37.8044, lon: -122.2712 },
    { name: 'San Francisco', lat: 37.7749, lon: -122.4194 },
    { name: 'Sacramento', lat: 38.5816, lon: -121.4944 },
    { name: 'Fresno', lat: 36.7378, lon: -119.7871 },
    { name: 'Reno, NV', lat: 39.5296, lon: -119.8138 },
    { name: 'Los Angeles', lat: 34.0522, lon: -118.2437 }
  ];

  // Distance between two lat/lon points on a sphere (haversine formula)
  function distanceKm(a, b) {
    const R = 6371, toRad = d => d * Math.PI / 180;
    const dLat = toRad(b.lat - a.lat), dLon = toRad(b.lon - a.lon);
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLon / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(h));
  }
  PLACES.forEach(p => { p.distKm = distanceKm(MOUNTAIN_HOUSE, p); });
  PLACES.sort((a, b) => a.distKm - b.distKm);

  // ---- Number formatting --------------------------------------------
  function num(x, digits = 2) {
    if (!isFinite(x)) return '—';
    const ax = Math.abs(x);
    if (ax === 0) return '0';
    if (ax >= 1e6) return x.toExponential(1).replace('e+', ' × 10^');
    if (ax >= 1000) return Math.round(x).toLocaleString('en-US');
    if (ax >= 100) return x.toFixed(0);
    if (ax >= 10) return x.toFixed(digits > 1 ? 1 : 0);
    if (ax >= 0.01) return x.toFixed(digits);
    return x.toExponential(1);
  }
  const KM_PER_MILE = 1.609344;
  function miles(km) { return km / KM_PER_MILE; }
  function distLabel(km) {
    if (km <= 0) return 'none';
    if (km < 1) return `${Math.round(km * 1000)} m (${Math.round(km * 3280.84).toLocaleString('en-US')} ft)`;
    return `${num(miles(km), 1)} mi (${num(km, 1)} km)`;
  }

  // ---- Size ---------------------------------------------------------
  function size(m) {
    if (m < 2) return 'about the size of a refrigerator';
    if (m < 6) return 'about the size of a car';
    if (m < 15) return 'about the size of a school bus';
    if (m < 30) return 'about as long as a basketball court';
    if (m < 90) return `as tall as a ${Math.round(m / 3.3)}-story building`;
    if (m < 140) return `about as long as a football field (${Math.round(m / 3.3)} stories tall)`;
    if (m < 280) return `about ${num(m / 109.7, 1)} football fields long${m >= 227 ? ' — taller than the Golden Gate Bridge towers' : ''}`;
    if (m < 600) return `about ${num(m / 330, 1)}× the height of the Eiffel Tower`;
    if (m < 1500) return `about ${num(m / 828, 1)}× the world's tallest building (Burj Khalifa)`;
    return `${num(miles(m / 1000), 1)} miles wide — about ${Math.round(miles(m / 1000))} minutes of freeway driving to cross`;
  }

  // ---- Speed --------------------------------------------------------
  function speed(kms) {
    const mph = kms * 2236.94;
    const sfSeconds = 77 / kms; // Mountain House → San Francisco ≈ 77 km
    return `${Math.round(mph).toLocaleString('en-US')} mph — about ${Math.round(kms)}× faster than a rifle bullet; it would cross from Mountain House to San Francisco in ${sfSeconds < 10 ? sfSeconds.toFixed(1) : Math.round(sfSeconds)} seconds`;
  }

  // ---- Energy -------------------------------------------------------
  const HIROSHIMA_KT = 15;
  function energy(mt) {
    const kt = mt * 1000;
    const bombs = kt / HIROSHIMA_KT;
    if (bombs < 1) return `about ${Math.round(bombs * 100)}% of the Hiroshima bomb`;
    if (mt < 50) return `about ${num(bombs, 0)} Hiroshima bombs`;
    return `about ${num(bombs, 0)} Hiroshima bombs (${num(mt / 50, 1)}× the biggest nuclear bomb ever tested)`;
  }
  function energyShort(mt) {
    if (mt < 1) return `${num(mt * 1000, 1)} kilotons`;
    return `${num(mt, 1)} megatons`;
  }

  // ---- Distance from Earth (for real NASA flybys) -------------------
  const MOON_KM = 384400;
  function flyby(missKm) {
    if (missKm == null) return 'Exact pass distance still being refined';
    const ld = missKm / MOON_KM;
    if (ld < 1) return `Passes ${num(1 / ld, 1)}× CLOSER than the Moon (${num(missKm, 0)} km)`;
    return `Safe flyby ${num(ld, 1)}× farther than the Moon`;
  }

  // ---- Damage radius → named places ---------------------------------
  function placesWithin(radiusKm, centerOffsetKm = 0) {
    // centerOffsetKm: impact moved west of Mountain House by this much
    return PLACES.filter(p => {
      if (centerOffsetKm === 0) return p.distKm <= radiusKm;
      const c = { lat: MOUNTAIN_HOUSE.lat, lon: MOUNTAIN_HOUSE.lon - centerOffsetKm / (111.32 * Math.cos(MOUNTAIN_HOUSE.lat * Math.PI / 180)) };
      return distanceKm(c, p) <= radiusKm;
    });
  }
  function reach(radiusKm) {
    if (radiusKm <= 0) return 'Does not reach the ground';
    const inside = placesWithin(radiusKm);
    if (radiusKm < 2) return 'Stays inside Mountain House';
    if (inside.length === 0) return 'Covers all of Mountain House';
    const far = inside[inside.length - 1];
    return `Reaches as far as ${far.name}`;
  }

  // ---- Pressure → what it does --------------------------------------
  function psiText(pa) { return psi(pa); }
  function pressure(pa) {
    const psi = pa / 6895;
    let effect;
    if (pa < 700) effect = 'a loud boom, little damage';
    else if (pa < 1400) effect = 'some windows crack';
    else if (pa < 6900) effect = 'windows shatter; flying glass injures people';
    else if (pa < 34500) effect = 'doors, roofs and walls damaged';
    else if (pa < 140000) effect = 'most houses collapse';
    else effect = 'even concrete buildings are destroyed';
    return { psi, effect, text: `${psiText(pa)} — ${effect}` };
  }

  // Pressure in psi, written nicely (no "8.2e-3")
  function psi(pa) {
    const v = pa / 6895;
    if (v <= 0) return '0 psi';
    if (v < 0.01) return 'less than 0.01 psi';
    if (v < 1) return v.toFixed(2) + ' psi';
    return num(v, 1) + ' psi';
  }

  function duration(days) {
    if (days < 60) return `${Math.round(days)} days`;
    if (days < 730) return `${num(days / 30.44, 1)} months`;
    return `${num(days / 365.25, 1)} years`;
  }

  function pushSpeed(mms) {
    // Compare tiny push speeds to everyday slow things
    if (mms < 0.2) return `${num(mms, 3)} mm/s — slower than the tip of a clock's minute hand`;
    if (mms < 2) return `${num(mms, 2)} mm/s — slower than a snail (~1 mm/s)`;
    if (mms < 20) return `${num(mms, 1)} mm/s — about a snail's pace`;
    if (mms < 100) return `${num(mms / 10, 1)} cm/s — about an ant's walking pace`;
    return `${num(mms / 10, 1)} cm/s — a slow walk`;
  }

  return { MOUNTAIN_HOUSE, PLACES, distanceKm, num, miles, distLabel, size, speed, energy,
           energyShort, flyby, placesWithin, reach, pressure, psi, duration, pushSpeed };
})();

if (typeof module !== 'undefined') module.exports = Translate;
