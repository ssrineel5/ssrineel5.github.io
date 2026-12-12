# Planetary Defense Mission Control
### Live NASA Asteroid Impact & Deflection Simulator — Mountain House, CA

**Team:** Srineel Raghavendra & Sashan Santhosh · Mountain House High School, Computer Science pathway
**Event:** MHHS STEAM Fair, Tuesday January 19, 2027 (goal: advance to the SJCOE STEAM Fair)
**Category:** Investigative Project, Engineering & Computer Science

---

## 1. Engineering goal

> **How do warning lead time and push velocity (Δv) from a kinetic impactor reduce the blast reaching Mountain House, compared with an undeflected control?**

| Variable type | What it is in our app |
|---|---|
| **Independent variables** (we change these) | Warning lead time (days or years), push velocity Δv (mm/s) |
| **Controlled variables** (kept the same within a test) | Asteroid diameter, entry speed, entry angle, density, target (Mountain House) |
| **Dependent variables** (we measure these) | Shockwave pressure at Mountain House, energy delivered to Earth, miss distance |
| **Control group** | The *undeflected* run (Δv = 0): a direct hit on Mountain House. Every trial records the control next to the deflected result. |

---

## 2. How to run it (no installs needed)

1. Open the `asteroid-defense-sim` folder.
2. **Double-click `index.html`.** It opens in Chrome or Safari. That's it.
3. To check the math, double-click `tests/physics-tests.html`. All tests should show green **PASS**.

**Trial logger shortcut:** the **⚡ Run lead-time experiment** button records 21 trials at once for the asteroid you picked: 7 lead times (1 month → 20 years) × 3 push strengths (1, 5, 20 mm/s), with everything else held constant. The graph under the stats updates automatically, and **Download CSV** gives you all the numbers.

*Optional, in VS Code:* install the **Live Server** extension, right-click `index.html` and choose **Open with Live Server**. The page then reloads by itself every time you save a file.

**Internet:** the live NASA data and the street map need Wi-Fi. If the Wi-Fi drops, the app switches to backup data and a drawn map by itself, so the demo still works.

---

## 3. What each file does

| File | Plain-English job |
|---|---|
| `index.html` | The **skeleton**: what's on the page (cards, sliders, buttons, map box). |
| `css/styles.css` | The **look**: dark mission-control colors, fonts, layout. |
| `js/config.js` | **Your settings**: your personal NASA API key. Keep it off the board. |
| `js/physics.js` | The **impact engine**: energy, airburst vs. crater, crater size, shockwave, heat flash. |
| `js/deflection.js` | The **planetary defense math**: how far a DART-style push moves the asteroid, and whether it still hits Earth. |
| `js/translations.js` | The **translator**: turns science numbers into everyday comparisons ("as tall as a 17-story building"). |
| `js/nasaApi.js` | Talks to **NASA**, with a 3-level safety net (live → saved → backup). |
| `js/fallbackData.js` | **Backup asteroids**: Apophis, Bennu, Chelyabinsk, Tunguska, 2024 YR4 and others. |
| `js/map.js` | Draws the **Mountain House map** and the colored damage rings. |
| `js/trialLogger.js` | **Trial logger**: records trials, calculates mean ± standard deviation, exports a CSV file. |
| `js/app.js` | The **conductor**: listens to every button and slider and updates everything on screen. |
| `tests/physics-tests.html` | **26 automatic tests** against hand calculations, real events and a sample NASA response. |
| `tests/sample-nasa-feed.js` | A saved example of NASA's data format, so we can test without internet. |
| `TEST_PLAN.md` | Our test cases, results and bug/iteration log. |
| `DEV_LOG.md` | Our development and AI-use log (for the ISEF/SJCOE AI disclosure). |

**How data flows:** you move a slider → `app.js` calls `physics.js` and `deflection.js` → the results go to the summary, map, cards, deflection panel and logger.

---

## 4. The physics, explained simply

All impact formulas come from one peer-reviewed paper:
**Collins, G. S., Melosh, H. J., & Marcus, R. A. (2005). *Earth Impact Effects Program.* Meteoritics & Planetary Science, 40(6), 817–840.**

### 4.1 Mass and energy
- Volume of a sphere: **V = (π/6)·d³**
- Mass: **m = density × V**
- Kinetic energy: **E = ½·m·v²**
- 1 megaton of TNT = 4.184 × 10¹⁵ joules. The Hiroshima bomb was about 15 kilotons.

*Why this matters:* doubling the diameter makes it **8× heavier** (because of d³), so 8× the energy. Doubling the speed gives **4×** the energy (because of v²).

### 4.2 Earth's gravity speeds it up
NASA lists each asteroid's speed *relative to Earth, before Earth's gravity pulls on it* (v∞). As it falls in, it speeds up:
**v_entry = √(v∞² + 11.19²)** (11.19 km/s is Earth's escape speed). So nothing hits Earth slower than 11.2 km/s.

### 4.3 Airburst or crater?
As the asteroid falls, air presses on its front harder and harder. When that pressure beats the rock's strength, it **breaks apart**, spreads out like a pancake, slows down very fast, and explodes in the air: an **airburst** (Chelyabinsk 2013, Tunguska 1908).
- Strength depends on density: **Y = 10^(2.107 + 0.0624·√ρ)** Pa
- The app finds the breakup height, then the height where the pancake reaches 7× its width (the burst height).
- If that height is below the ground, the asteroid **reaches the ground and makes a crater**.

### 4.4 Crater size
**D_transient = 1.161 · (ρ_asteroid/ρ_ground)^(1/3) · L^0.78 · v^0.44 · g^(−0.22) · sin(θ)^(1/3)**
Small craters stay bowl-shaped (×1.25). Craters wider than 3.2 km collapse and form a central peak (a "complex" crater).

### 4.5 Shockwave (blast) zones
The overpressure formula comes from nuclear test data and is scaled by energy^(1/3):
- 🟠 **Severe zone, 5 psi:** most houses collapse.
- 🔵 **Window zone, about 0.2 psi:** many windows shatter. Flying glass caused most of the ~1,500 injuries at Chelyabinsk.

### 4.6 Heat flash
About 0.3% of the energy comes out as a flash of heat. 🟡 The **burn zone** is where the heat reaches the 2nd-degree-burn level.

### 4.7 Deflection (the engineering part)
- One DART-like spacecraft gives a push of **Δv = β · m_spacecraft · v_spacecraft / M_asteroid**. Real DART: 580 kg at 6.1 km/s, β ≈ 3.6. For Dimorphos our formula gives 2.9 mm/s; NASA measured about 2.7 mm/s.
- **Path shift ≈ k × Δv × lead time**, where k grows from 1 (short warning) to 3 (more than a year, because orbital mechanics multiplies a push along the orbit).
- **Gravity makes Earth a bigger target:** b_capture = R·√(1 + v_esc²/v∞²). Slow asteroids get pulled in from farther away.
- **Closest approach** if it misses (a hyperbolic flyby): r_p = (μ/v∞²)·(√(1 + (b·v∞²/μ)²) − 1)
- The trajectory picture is a real step-by-step gravity simulation, not a drawing.

### 4.8 Where we simplified (be honest with the judges!)
1. **Airburst blast:** we use the distance from the explosion point plus a ground-reflection boost of up to 2×, a standard rule of thumb. Real airburst blast waves are more complex.
2. **Airburst energy:** we count the energy the asteroid had when it broke apart as released in the blast.
3. **Heat flash:** we ignore Earth's curve hiding the flash at long distances.
4. **Deflection:** the 1×→3× rule is an approximation. Real missions use full orbit software (like JPL's). We also assume a partly deflected asteroid lands **west** of Mountain House, toward the Pacific.
5. **NASA sizes** are estimated from brightness, so NASA gives a min–max range. We use the middle.
6. **Composition:** NASA's feed doesn't include it, so we assume stony rock unless we know better.

How accurate is it? See `TEST_PLAN.md`. For example, Chelyabinsk comes out at 0.52 Mt (real: about 0.4–0.6 Mt), and Meteor Crater comes out at 1.46 km wide (real: 1.2 km).

---

## 5. NASA API architecture

```
 Pick a date ──► nasaApi.js ──► https://api.nasa.gov/neo/rest/v1/feed?start_date=…&end_date=…&api_key=…
                    │
                    ├─ Success ──► parse JSON ──► save a copy in the browser ──► LIVE list   (green pill)
                    ├─ Fail, but saved copy exists ──────────────────────────► SAVED list  (yellow pill)
                    └─ Fail, no saved copy ──► fallbackData.js ───────────────► BACKUP list (blue pill)
```
- **API** = a web address that sends back data (JSON) instead of a web page.
- **NeoWs** = NASA's Near Earth Object Web Service.
- From each asteroid we use: `estimated_diameter.meters`, `close_approach_data[0].relative_velocity`, `miss_distance`, and `is_potentially_hazardous_asteroid`.
- **API key:** `DEMO_KEY` works but allows only about 30 requests per hour for everyone sharing a Wi-Fi network. We use a free personal key stored in `js/config.js`. A different key can be pasted in ⚙ Settings; it is saved only in that browser. The key is never shown on screen (only its last 4 characters).
- **Timeout:** if NASA doesn't answer within 8 seconds, the app moves to the next safety level.

---

## 6. Team roles

| | **Srineel Raghavendra** — *Physics & Engineering Lead* | **Sashan Santhosh** — *Data, Map & Interface Lead* |
|---|---|---|
| **Owns these files** | `physics.js`, `deflection.js`, `tests/physics-tests.html` | `nasaApi.js`, `fallbackData.js`, `map.js`, `translations.js`, `trialLogger.js`, `index.html`, `styles.css` |
| **Explains to judges** | Energy, airburst vs. crater, blast zones, DART deflection, test results | NASA API and backup system, the map, plain-English comparisons, the trial logger and CSV |
| **Speaks to** | Biology and NASA-fan judges (biosphere card, deflection) | The Mayor and community judges (community card, map) |
| **Logbook duties** | Runs the experiment trials; writes the data analysis | Keeps `DEV_LOG.md` and the bug log in `TEST_PLAN.md` up to date |
| **Shared** | `app.js`, the tri-fold board, practicing the 20-second demo | ← same |

---

## 7. Sources
- NASA Near Earth Object Web Service (NeoWs), api.nasa.gov
- NASA/JPL Center for Near Earth Object Studies (CNEOS), cneos.jpl.nasa.gov
- Collins, Melosh & Marcus (2005), *Earth Impact Effects Program*, Meteoritics & Planetary Science 40(6)
- Daly et al. (2023), *Successful kinetic impact into an asteroid for planetary defence*, Nature 616 (DART results)
- Cheng et al. (2023), *Momentum transfer from the DART mission kinetic impact on asteroid Dimorphos*, Nature 616 (β ≈ 3.6)
- Map tiles © OpenStreetMap contributors, © CARTO · Map library: Leaflet (leafletjs.com)

**AI disclosure:** this project was built with help from Claude (Anthropic), a generative AI. See `DEV_LOG.md` for the full log.
