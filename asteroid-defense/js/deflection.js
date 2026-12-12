/* =====================================================================
   deflection.js  —  PLANETARY DEFENSE (KINETIC IMPACTOR) MATH
   ---------------------------------------------------------------------
   Plain English: NASA's DART mission (2022) proved that crashing a
   spacecraft into an asteroid gives it a tiny push (Δv, "delta-v").
   A tiny push, given years early, adds up to a huge shift by the time
   the asteroid reaches Earth. This file calculates:
     1. how far the push moves the asteroid's path (the "shift"),
     2. whether Earth's gravity still pulls it in (capture radius),
     3. how close it passes if it misses,
     4. how many DART-sized spacecraft that push would take.
   ===================================================================== */

const Deflection = (function () {

  const MU_EARTH = 398600.4418;   // Earth's gravity strength G·M (km³/s²)
  const R_EARTH_KM = 6371;
  const ATMOSPHERE_KM = 100;      // below 100 km altitude = it enters the air = still a hit
  const GEO_ALT_KM = 35786;       // height of geostationary satellites
  const MOON_KM = 384400;
  const DAYS_PER_YEAR = 365.25;

  // Real DART numbers: ~580 kg spacecraft hit Dimorphos at ~6.1 km/s.
  // Flying debris made the push ~3.6x stronger than the hit alone (β ≈ 3.6).
  const DART = { massKg: 580, speedKms: 6.1, beta: 3.6 };

  // ---- 1. How far does the push move the path? ----------------------
  // Short warning: shift ≈ Δv × time (like nudging a car going straight).
  // Long warning (≥ ~1 year): orbital mechanics amplifies a push along
  // the orbit to ≈ 3 × Δv × time. SIMPLIFICATION: we blend smoothly
  // from 1x to 3x over the first year.
  function amplification(leadDays) {
    const years = leadDays / DAYS_PER_YEAR;
    return 1 + 2 * Math.min(1, years);
  }
  function shiftKm(dvMms, leadDays) {
    const dvKms = dvMms / 1e6;              // 1 mm/s = 0.000001 km/s
    const seconds = leadDays * 86400;
    return amplification(leadDays) * dvKms * seconds;
  }

  // ---- 2. Gravity "capture radius" ----------------------------------
  // Earth's gravity bends paths inward, so Earth acts like a bigger
  // target than its real size: b_capture = R·√(1 + v_esc²/v∞²)
  // Slow asteroids get pulled in from farther away.
  function captureRadiusKm(vInfKms) {
    const vEsc2 = 2 * MU_EARTH / R_EARTH_KM;
    return R_EARTH_KM * Math.sqrt(1 + vEsc2 / (vInfKms * vInfKms));
  }

  // ---- 3. Closest approach if it misses (hyperbolic flyby) ----------
  // r_p = (μ/v∞²)·(√(1 + (b·v∞²/μ)²) − 1)
  function closestApproachKm(bKm, vInfKms) {
    const a = MU_EARTH / (vInfKms * vInfKms);
    return a * (Math.sqrt(1 + Math.pow(bKm / a, 2)) - 1);
  }

  // ---- 4. Push from ONE DART-like spacecraft ------------------------
  // Momentum: Δv = β · m_spacecraft · v_spacecraft / M_asteroid
  function dvPerImpactorMms(asteroidMassKg) {
    return 1000 * DART.beta * DART.massKg * (DART.speedKms * 1000) / asteroidMassKg; // mm/s
  }

  // ---- Put it all together ------------------------------------------
  function evaluate({ vInfKms, dvMms, leadDays, asteroidMassKg }) {
    const shift = shiftKm(dvMms, leadDays);
    const bCap = captureRadiusKm(vInfKms);
    const rp = closestApproachKm(shift, vInfKms);
    const altitudeKm = rp - R_EARTH_KM;

    let status, groundOffsetKm = 0;
    if (shift < 0.001) {
      status = 'direct';                        // no push: hits Mountain House
    } else if (altitudeKm < ATMOSPHERE_KM) {
      status = 'hit';                           // still hits Earth, somewhere else
      // SIMPLIFICATION: map the shift onto Earth's surface
      groundOffsetKm = R_EARTH_KM * Math.asin(Math.min(1, shift / bCap));
    } else if (altitudeKm < GEO_ALT_KM) {
      status = 'close';                         // misses, but closer than GPS/TV satellites
    } else {
      status = 'safe';                          // comfortable miss
    }

    const perOne = dvPerImpactorMms(asteroidMassKg);
    return {
      shiftKm: shift,
      amplification: amplification(leadDays),
      captureRadiusKm: bCap,
      closestApproachKm: rp,
      missAltitudeKm: altitudeKm,
      missLunar: rp / MOON_KM,
      status,
      hitsEarth: status === 'direct' || status === 'hit',
      groundOffsetKm,
      dvPerImpactorMms: perOne,
      impactorsNeeded: dvMms / perOne,
      // the smallest push that would give a safe miss (beyond GEO) with this warning time
      minSafeDvMms: minDvFor(GEO_ALT_KM + R_EARTH_KM, vInfKms, leadDays)
    };
  }

  // Solve backwards: what Δv makes closest approach = target? (bisection)
  function minDvFor(targetRpKm, vInfKms, leadDays) {
    let lo = 0, hi = 1e7;
    for (let i = 0; i < 80; i++) {
      const mid = (lo + hi) / 2;
      if (closestApproachKm(shiftKm(mid, leadDays), vInfKms) < targetRpKm) lo = mid; else hi = mid;
    }
    return hi;
  }

  // ---- Trajectory for the animation ---------------------------------
  // Real 2D gravity simulation (Earth at the origin). Starts far to the
  // left, offset sideways by b, and steps forward in time.
  function trajectory(bKm, vInfKms, startXKm, endXKm) {
    let x = -startXKm, y = bKm;
    const r0 = Math.hypot(x, y);
    let vx = Math.sqrt(vInfKms * vInfKms + 2 * MU_EARTH / r0), vy = 0;
    const pts = [[x, y]];
    let hit = false;
    for (let i = 0; i < 40000; i++) {
      const r = Math.hypot(x, y);
      if (r <= R_EARTH_KM) { hit = true; break; }
      if (x > endXKm) break;
      const dt = 0.002 * r / Math.hypot(vx, vy);
      const a = MU_EARTH / (r * r * r);
      vx -= a * x * dt; vy -= a * y * dt;
      x += vx * dt; y += vy * dt;
      if (i % 4 === 0) pts.push([x, y]);
    }
    pts.push([x, y]);
    return { pts, hit };
  }

  return { MU_EARTH, R_EARTH_KM, MOON_KM, GEO_ALT_KM, DART, shiftKm, amplification,
           captureRadiusKm, closestApproachKm, dvPerImpactorMms, evaluate, minDvFor, trajectory };
})();

if (typeof module !== 'undefined') module.exports = Deflection;
