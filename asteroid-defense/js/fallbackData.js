/* =====================================================================
   fallbackData.js  —  BUILT-IN BACKUP ASTEROIDS (works with no internet)
   ---------------------------------------------------------------------
   Plain English: if school Wi-Fi drops or NASA's free key runs out,
   the app loads these famous real objects instead, so the demo never
   breaks. Values come from NASA/JPL and published studies; many are
   rounded estimates (marked "estimate" in the note).

   velocityKms = speed relative to Earth before Earth's gravity speeds
   it up (the same kind of number NASA's live feed gives).
   ===================================================================== */

const FALLBACK_ASTEROIDS = [
  {
    id: 'fb-apophis', name: '99942 Apophis', diameterMinM: 330, diameterMaxM: 370,
    velocityKms: 7.42, missKm: 38000, approachDate: '2029-04-13', hazardous: true,
    composition: 'rock',
    note: 'Will pass closer than many satellites on April 13, 2029 — visible to the naked eye. NASA has ruled out an impact for at least the next 100 years.',
    jplUrl: 'https://ssd.jpl.nasa.gov/tools/sbdb_lookup.html#/?sstr=99942'
  },
  {
    id: 'fb-bennu', name: '101955 Bennu', diameterMinM: 480, diameterMaxM: 500,
    velocityKms: 6.3, missKm: null, approachDate: '2135-09-25', hazardous: true,
    composition: 'rubble', density: 1190,
    note: 'Visited by NASA\'s OSIRIS-REx, which brought a sample home in 2023. About a 1-in-2,700 chance of hitting Earth between 2178 and 2290 (speed is an estimate).',
    jplUrl: 'https://ssd.jpl.nasa.gov/tools/sbdb_lookup.html#/?sstr=101955'
  },
  {
    id: 'fb-chelyabinsk', name: 'Chelyabinsk meteor (2013)', diameterMinM: 17, diameterMaxM: 20,
    velocityKms: 15.5, missKm: 0, approachDate: '2013-02-15', hazardous: false,
    composition: 'rock', density: 3300, angleDeg: 18, impacted: true,
    note: 'Exploded about 30 km above Russia. The shockwave broke windows in thousands of buildings and injured about 1,500 people, mostly from flying glass.',
    jplUrl: 'https://cneos.jpl.nasa.gov/fireballs/'
  },
  {
    id: 'fb-tunguska', name: 'Tunguska event (1908)', diameterMinM: 50, diameterMaxM: 60,
    velocityKms: 10, missKm: 0, approachDate: '1908-06-30', hazardous: false,
    composition: 'rock', impacted: true,
    note: 'Airburst over Siberia that flattened roughly 80 million trees across ~2,000 km² of forest (size and speed are estimates).',
    jplUrl: 'https://cneos.jpl.nasa.gov/'
  },
  {
    id: 'fb-yr4', name: '2024 YR4', diameterMinM: 53, diameterMaxM: 67,
    velocityKms: 13, missKm: null, approachDate: '2032-12-22', hazardous: false,
    composition: 'rock',
    note: 'Briefly had the highest impact odds ever recorded in early 2025. Earth impact has since been ruled out; it may still hit the Moon (speed is an estimate).',
    jplUrl: 'https://ssd.jpl.nasa.gov/tools/sbdb_lookup.html#/?sstr=2024YR4'
  },
  {
    id: 'fb-2019ok', name: '2019 OK', diameterMinM: 57, diameterMaxM: 130,
    velocityKms: 24.5, missKm: 72000, approachDate: '2019-07-25', hazardous: false,
    composition: 'rock',
    note: 'Spotted only about a day before it zipped past at less than 1/5 of the Moon\'s distance — a lesson in why early warning matters.',
    jplUrl: 'https://ssd.jpl.nasa.gov/tools/sbdb_lookup.html#/?sstr=2019OK'
  },
  {
    id: 'fb-dimorphos', name: 'Dimorphos (DART target)', diameterMinM: 145, diameterMaxM: 160,
    velocityKms: 6, missKm: 10700000, approachDate: '2022-10-04', hazardous: false,
    composition: 'rubble', density: 2400,
    note: 'NASA crashed the DART spacecraft into it on Sept 26, 2022, shortening its orbit by about 32 minutes — the first test of planetary defense (speed is an estimate).',
    jplUrl: 'https://ssd.jpl.nasa.gov/tools/sbdb_lookup.html#/?sstr=Dimorphos'
  },
  {
    id: 'fb-meteorcrater', name: 'Meteor Crater impactor (Arizona)', diameterMinM: 40, diameterMaxM: 60,
    velocityKms: 6.2, missKm: 0, approachDate: '~50,000 years ago', hazardous: false,
    composition: 'iron', impacted: true,
    note: 'An iron asteroid that dug Barringer (Meteor) Crater, about 1.2 km wide. Great test of the crater formula (size and speed are estimates).',
    jplUrl: 'https://cneos.jpl.nasa.gov/'
  },
  {
    id: 'fb-chicxulub', name: 'Chicxulub impactor (dinosaur killer)', diameterMinM: 10000, diameterMaxM: 10000,
    velocityKms: 16.6, missKm: 0, approachDate: '66 million years ago', hazardous: false,
    composition: 'rock', impacted: true,
    note: 'Hit Mexico\'s Yucatán Peninsula and helped wipe out ~75% of species, including non-bird dinosaurs (size and speed are estimates).',
    jplUrl: 'https://cneos.jpl.nasa.gov/'
  }
];

if (typeof module !== 'undefined') module.exports = FALLBACK_ASTEROIDS;
