/* =====================================================================
   physics.js  —  THE IMPACT PHYSICS ENGINE
   ---------------------------------------------------------------------
   Plain English: you give it an asteroid (size, speed, angle, density)
   and it tells you what happens when it hits the atmosphere and the
   ground: how much energy, whether it explodes in the air (airburst)
   or makes a crater, and how far the damage reaches.

   Every formula comes from one published, peer-reviewed paper:
   Collins, G. S., Melosh, H. J., & Marcus, R. A. (2005).
   "Earth Impact Effects Program." Meteoritics & Planetary Science 40(6).
   (The same model behind Purdue/Imperial College's online impact
   calculator.) Places where WE simplified are marked "SIMPLIFICATION".
   ===================================================================== */

const Physics = (function () {

  // ---- Constants (numbers that never change) ------------------------
  const C = {
    G: 9.81,                 // gravity at Earth's surface (m/s²)
    R_EARTH_KM: 6371,        // Earth's radius (km)
    V_ESC_KMS: 11.19,        // escape speed: anything falling to Earth hits at least this fast (km/s)
    SCALE_HEIGHT_M: 8000,    // air gets ~2.7x thinner every 8 km you go up
    RHO_AIR_SEA: 1.0,        // air density at sea level used by Collins (kg/m³)
    DRAG: 2.0,               // drag coefficient (how hard air pushes back)
    PANCAKE: 7,              // a breaking-up asteroid "pancakes" to ~7x its width before exploding
    RHO_GROUND: 2500,        // density of the ground it hits (sedimentary rock, kg/m³)
    J_PER_MT: 4.184e15,      // joules in 1 megaton of TNT
    J_PER_KT: 4.184e12,      // joules in 1 kiloton of TNT
    THERMAL_FRACTION: 3e-3,  // ~0.3% of the energy comes out as a heat flash
    SIMPLE_TO_COMPLEX_M: 3200, // craters wider than 3.2 km collapse into "complex" craters
    SEVERE_PA: 34474,        // 5 psi: most houses collapse
    GLASS_PA: 1400,          // ~0.2 psi: many windows shatter, flying-glass injuries
    BURN_JM2_AT_1MT: 2.5e5   // heat that causes 2nd-degree burns (for a 1-megaton flash)
  };

  // Density presets for the composition buttons (kg/m³)
  const COMPOSITIONS = {
    ice:    { label: 'Ice (comet-like)',          density: 1000 },
    rubble: { label: 'Rubble pile (carbon-rich)', density: 1200 },
    rock:   { label: 'Stony rock',                density: 3000 },
    iron:   { label: 'Iron-nickel metal',         density: 8000 }
  };

  // ---- Step 1: mass and energy --------------------------------------
  // Volume of a sphere = (π/6)·d³ ; mass = density × volume
  function mass(diameterM, density) {
    return density * (Math.PI / 6) * Math.pow(diameterM, 3);
  }

  // Kinetic energy E = ½ m v²   (v converted from km/s to m/s)
  function kineticEnergy(massKg, speedKms) {
    const v = speedKms * 1000;
    return 0.5 * massKg * v * v;
  }

  // NASA lists speed RELATIVE to Earth far away ("v-infinity").
  // Earth's gravity speeds it up as it falls: v_entry = √(v∞² + v_escape²)
  function entrySpeed(vInfKms) {
    return Math.sqrt(vInfKms * vInfKms + C.V_ESC_KMS * C.V_ESC_KMS);
  }
  function vInfFromEntry(entryKms) {
    return Math.max(0.5, Math.sqrt(Math.max(0, entryKms * entryKms - C.V_ESC_KMS * C.V_ESC_KMS)));
  }

  // ---- Step 2: the trip through the atmosphere ----------------------
  // Air pressure on the front of the asteroid grows as it falls. When
  // that pressure beats the rock's strength, it breaks apart, spreads
  // out like a pancake, slows down fast, and dumps its energy = airburst.
  function atmosphericEntry(L0, speedKms, rhoI, angleDeg) {
    const H = C.SCALE_HEIGHT_M, Cd = C.DRAG, rho0 = C.RHO_AIR_SEA;
    const v0 = speedKms * 1000;
    const sinT = Math.sin(angleDeg * Math.PI / 180);
    const m = mass(L0, rhoI);
    const E0 = kineticEnergy(m, speedKms);

    // Strength of the asteroid (Collins eq. 10): denser = stronger
    const strength = Math.pow(10, 2.107 + 0.0624 * Math.sqrt(rhoI));
    // "Breakup factor" If (eq. 12). If ≥ 1 it survives intact to the ground.
    const If = 4.07 * Cd * H * strength / (rhoI * L0 * v0 * v0 * sinT);

    const air = z => rho0 * Math.exp(-z / H);           // air density at height z

    let zStar = null;
    if (If < 1) {
      // Breakup altitude z* (eq. 11)
      zStar = -H * (Math.log(strength / (rho0 * v0 * v0)) + 1.308 - 0.314 * If - 1.303 * Math.sqrt(1 - If));
    }

    if (zStar === null || zStar <= 0) {
      // Stays in one piece: only slowed a bit by drag (eq. 8)
      const vGround = v0 * Math.exp(-3 * rho0 * Cd * H / (4 * rhoI * L0 * sinT));
      return {
        breakup: false, airburst: false, breakupAltitudeM: 0, burstAltitudeM: 0,
        impactSpeedKms: vGround / 1000,
        energyJ: E0,
        blastEnergyJ: 0.5 * m * vGround * vGround
      };
    }

    // Speed when it breaks up (eq. 8 evaluated at z*)
    const rhoStar = air(zStar);
    const vStar = v0 * Math.exp(-3 * rhoStar * Cd * H / (4 * rhoI * L0 * sinT));
    // "Dispersion length" l (eq. 14): how quickly the pancake spreads
    const l = L0 * sinT * Math.sqrt(rhoI / (Cd * rhoStar));
    // Airburst altitude: where the pancake reaches 7x its width (eq. 16)
    const zb = zStar - 2 * H * Math.log(1 + (l / (2 * H)) * Math.sqrt(C.PANCAKE * C.PANCAKE - 1));

    // Slow-down while pancaking (eq. 17), added up in 400 small slices
    const zEnd = Math.max(zb, 0);
    const n = 400, dz = (zStar - zEnd) / n;
    let integral = 0;
    for (let i = 0; i < n; i++) {
      const z = zStar - (i + 0.5) * dz;
      const grow = Math.exp((zStar - z) / (2 * H)) - 1;
      const widthRatioSq = Math.min(1 + Math.pow(2 * H / l, 2) * grow * grow, C.PANCAKE * C.PANCAKE);
      integral += Math.exp((zStar - z) / H) * widthRatioSq * dz;
    }
    const vEnd = vStar * Math.exp(-0.75 * Cd * rhoStar * integral / (rhoI * L0 * sinT));

    if (zb > 0) {
      // AIRBURST. SIMPLIFICATION: we count the energy it had at breakup
      // as released in the blast (nearly all of it is dumped right there).
      return {
        breakup: true, airburst: true,
        breakupAltitudeM: zStar, burstAltitudeM: zb,
        impactSpeedKms: vEnd / 1000,
        energyJ: E0,
        blastEnergyJ: 0.5 * m * vStar * vStar
      };
    }
    // Broke up but still reached the ground as a tight cluster
    return {
      breakup: true, airburst: false,
      breakupAltitudeM: zStar, burstAltitudeM: 0,
      impactSpeedKms: vEnd / 1000,
      energyJ: E0,
      blastEnergyJ: 0.5 * m * vEnd * vEnd
    };
  }

  // ---- Step 3: crater size (only if it reaches the ground) ----------
  // Transient crater (eq. 21), then final rim-to-rim size (eqs. 22, 27)
  function crater(L0, impactSpeedKms, rhoI, angleDeg) {
    const sinT = Math.sin(angleDeg * Math.PI / 180);
    const Dtc = 1.161 * Math.pow(rhoI / C.RHO_GROUND, 1 / 3) * Math.pow(L0, 0.78) *
                Math.pow(impactSpeedKms * 1000, 0.44) * Math.pow(C.G, -0.22) * Math.pow(sinT, 1 / 3);
    const simple = 1.25 * Dtc < C.SIMPLE_TO_COMPLEX_M;
    const Dfinal = simple ? 1.25 * Dtc
                          : 1.17 * Math.pow(Dtc, 1.13) / Math.pow(C.SIMPLE_TO_COMPLEX_M, 0.13);
    return { transientM: Dtc, finalM: Dfinal, type: simple ? 'simple (bowl-shaped)' : 'complex (central peak)' };
  }

  // ---- Step 4: the shockwave (air blast) ----------------------------
  // Overpressure = extra air pressure that slams into buildings.
  // Collins eq. 54 (based on nuclear test data), scaled by energy^(1/3).
  // SIMPLIFICATION for airbursts: we measure the "slant" distance from
  // the blast point and add a ground-reflection boost (up to 2x) that
  // grows with burst height — a standard rule of thumb from blast tests.
  function overpressureAt(groundRangeM, blastEnergyJ, burstAltM) {
    const Ekt = blastEnergyJ / C.J_PER_KT;
    if (Ekt <= 0) return 0;
    const cubeRoot = Math.cbrt(Ekt);
    const slant = Math.max(1, Math.sqrt(groundRangeM * groundRangeM + burstAltM * burstAltM));
    const r1 = slant / cubeRoot;                     // "scaled" distance
    const px = 75000, rx = 290;
    let p = (px * rx / (4 * r1)) * (1 + 3 * Math.pow(rx / r1, 1.3));
    if (burstAltM > 0) p *= 1 + Math.min(1, burstAltM / (200 * cubeRoot));
    return p; // pascals
  }

  // Find the distance where pressure drops to a threshold (bisection:
  // guess halfway, keep the half that contains the answer, repeat 60x)
  function radiusForPressure(thresholdPa, blastEnergyJ, burstAltM) {
    if (overpressureAt(0, blastEnergyJ, burstAltM) < thresholdPa) return 0;
    let lo = 0, hi = 2e7;
    for (let i = 0; i < 60; i++) {
      const mid = (lo + hi) / 2;
      if (overpressureAt(mid, blastEnergyJ, burstAltM) > thresholdPa) lo = mid; else hi = mid;
    }
    return lo; // meters
  }

  // ---- Step 5: heat flash -------------------------------------------
  // Heat per m² = (0.3% of energy) / (area of half-sphere 2πD²).
  // Burn threshold grows slowly with energy (E^(1/6)) because bigger
  // flashes last longer and skin can shed some heat (Collins eq. 33-35).
  // SIMPLIFICATION: we ignore Earth's curvature blocking the flash.
  function thermalRadiusM(blastEnergyJ, burstAltM) {
    const Emt = blastEnergyJ / C.J_PER_MT;
    if (Emt <= 0) return 0;
    const threshold = C.BURN_JM2_AT_1MT * Math.pow(Emt, 1 / 6);
    const D = Math.sqrt(C.THERMAL_FRACTION * blastEnergyJ / (2 * Math.PI * threshold));
    return D <= burstAltM ? 0 : Math.sqrt(D * D - burstAltM * burstAltM);
  }

  // ---- Earthquake size from a ground impact (Collins eq. 40) --------
  function seismicMagnitude(energyJ) {
    return 0.67 * Math.log10(energyJ) - 5.87;
  }

  // ---- Put it all together ------------------------------------------
  function analyze({ diameterM, velocityKms, angleDeg, density }) {
    const m = mass(diameterM, density);
    const atm = atmosphericEntry(diameterM, velocityKms, density, angleDeg);
    const E = atm.energyJ;
    const blastE = atm.blastEnergyJ;
    const burstAlt = atm.burstAltitudeM;
    const cr = atm.airburst ? null : crater(diameterM, atm.impactSpeedKms, density, angleDeg);

    return {
      inputs: { diameterM, velocityKms, angleDeg, density },
      massKg: m,
      energyJ: E,
      energyMt: E / C.J_PER_MT,
      blastEnergyJ: blastE,
      blastEnergyMt: blastE / C.J_PER_MT,
      airburst: atm.airburst,
      breakup: atm.breakup,
      breakupAltitudeKm: atm.breakupAltitudeM / 1000,
      burstAltitudeKm: burstAlt / 1000,
      burstAltitudeM: burstAlt,
      impactSpeedKms: atm.impactSpeedKms,
      crater: cr,
      craterRadiusKm: cr ? cr.finalM / 2000 : 0,
      severeRadiusKm: radiusForPressure(C.SEVERE_PA, blastE, burstAlt) / 1000,
      glassRadiusKm: radiusForPressure(C.GLASS_PA, blastE, burstAlt) / 1000,
      thermalRadiusKm: thermalRadiusM(blastE, burstAlt) / 1000,
      // pressure directly below an airburst, or at the crater rim for a ground impact
      groundZeroPressurePa: overpressureAt(cr ? cr.finalM / 2 : 0, blastE, burstAlt),
      seismicMagnitude: cr ? seismicMagnitude(blastE) : null,
      fireballRadiusKm: cr ? 0.002 * Math.cbrt(blastE) / 1000 : 0
    };
  }

  return { C, COMPOSITIONS, mass, kineticEnergy, entrySpeed, vInfFromEntry,
           atmosphericEntry, crater, overpressureAt, radiusForPressure,
           thermalRadiusM, seismicMagnitude, analyze };
})();

if (typeof module !== 'undefined') module.exports = Physics;
