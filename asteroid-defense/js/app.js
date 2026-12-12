/* =====================================================================
   app.js  —  THE CONDUCTOR
   ---------------------------------------------------------------------
   Plain English: this file connects everything. It
     1. listens to buttons and sliders,
     2. keeps track of the current settings ("state"),
     3. asks physics.js / deflection.js for answers,
     4. updates the summary, map, cards, deflection panel and logger.
   Flow: user moves a slider → update() → compute() → render()
   ===================================================================== */

(function () {
  'use strict';

  const $ = id => document.getElementById(id);
  const T = Translate;

  // ---- STATE: everything the app currently "remembers" --------------
  const state = {
    asteroids: [],
    selectedId: null,
    name: 'Custom scenario',
    diameterM: 50,
    entryKms: 19,
    vInfKms: Physics.vInfFromEntry(19),
    angleDeg: 45,
    comp: 'rock',
    density: Physics.COMPOSITIONS.rock.density,
    mode: 'control',          // 'control' = undeflected baseline, 'deflect' = DART push
    leadDays: 3652.5,         // 10 years
    dvMms: 5,
    res: null, defl: null, local: null
  };

  // ---- Slider helpers -----------------------------------------------
  // Some sliders are "logarithmic": each step multiplies instead of adds,
  // so one slider can cover 1 m to 10,000 m smoothly.
  const MAX_LEAD_DAYS = 30 * 365.25;
  const sliderMap = {
    dia:  { toValue: s => Math.pow(10, 4 * s / 1000),                        toSlider: v => 250 * Math.log10(v) },
    lead: { toValue: s => Math.pow(10, s / 1000 * Math.log10(MAX_LEAD_DAYS)), toSlider: v => 1000 * Math.log10(v) / Math.log10(MAX_LEAD_DAYS) },
    dv:   { toValue: s => Math.pow(10, -2 + 4 * s / 1000),                   toSlider: v => (Math.log10(v) + 2) * 250 }
  };

  function localDateString(d) {
    const z = n => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`;
  }

  // ================= STARTUP =================
  function init() {
    if (Globe.init('globe', { captionEl: $('globeCaption') })) {
      // Download sharp satellite photos of our area in the background (needs internet)
      Globe.loadImagery().then(ok => { if (ok) $('heroHint').textContent = 'Drag to spin · pinch or ＋/－ to zoom · sharp satellite view of our area loaded'; });
    }
    ImpactMap.init('map');
    renderLegend();
    bindEvents();
    bindPageUI();
    syncSliders();
    $('dateInput').value = localDateString(new Date());
    renderLogger();
    update();
    loadFeed($('dateInput').value);
  }

  // ================= NASA DATA =================
  async function loadFeed(date) {
    setStatus('wait', `Asking NASA about ${date}…`);
    const result = await NasaApi.fetchFeed(date);
    state.asteroids = result.asteroids;
    state.source = result.source;
    setStatus(result.source, result.message);
    renderList();
    afterListLoaded(result.source === 'backup' ? null : date);
    const first = visibleAsteroids()[0] || state.asteroids[0];
    if (first) selectAsteroid(first);
  }

  function loadBackup() {
    state.asteroids = FALLBACK_ASTEROIDS.slice();
    state.source = 'backup';
    setStatus('backup', 'BACKUP data: famous real asteroids (built in, works offline)');
    renderList();
    afterListLoaded(null);
    selectAsteroid(state.asteroids[0]);
  }

  function setStatus(kind, text) {
    const pill = $('statusPill');
    pill.className = 'pill pill-' + kind;
    pill.textContent = text;
    pill.title = text;
  }

  function visibleAsteroids() {
    return $('hazardOnly').checked ? state.asteroids.filter(a => a.hazardous) : state.asteroids;
  }

  function renderList() {
    const ul = $('asteroidList');
    const list = visibleAsteroids();
    if (list.length === 0) {
      ul.innerHTML = '<li class="empty">No asteroids match. Untick the filter or pick another date.</li>';
      return;
    }
    ul.innerHTML = '';
    list.forEach(a => {
      const li = document.createElement('li');
      const avg = (a.diameterMinM + a.diameterMaxM) / 2;
      const badge = a.impacted ? '<span class="badge hist">PAST IMPACT</span>'
                  : a.hazardous ? '<span class="badge">HAZARDOUS</span>' : '';
      li.innerHTML = `
        <div class="ast-name">${escapeHtml(a.name)} ${badge}</div>
        <div class="ast-size">≈ ${avg < 1000 ? T.num(avg, 0) + ' m' : T.num(avg / 1000, 1) + ' km'}</div>
        <div class="ast-meta">${a.impacted ? 'Hit Earth ' + escapeHtml(a.approachDate) : escapeHtml(T.flyby(a.missKm))}</div>`;
      li.dataset.id = a.id;
      if (a.id === state.selectedId) li.classList.add('selected');
      li.addEventListener('click', () => selectAsteroid(a));
      ul.appendChild(li);
    });
  }

  function selectAsteroid(a) {
    state.selectedId = a.id;
    state.name = a.name;
    state.selected = a;
    state.diameterM = (a.diameterMinM + a.diameterMaxM) / 2;
    state.vInfKms = Math.max(0.5, a.velocityKms);
    state.entryKms = Physics.entrySpeed(state.vInfKms);
    state.angleDeg = a.angleDeg || 45;
    state.comp = a.composition || 'rock';
    state.density = a.density || Physics.COMPOSITIONS[state.comp].density;
    document.querySelectorAll('#asteroidList li').forEach(li => li.classList.toggle('selected', li.dataset.id === a.id));
    Globe.highlight(a.id);
    syncSliders();
    update();
    renderProfile();
  }

  // Any slider change turns this into a custom "what-if" of that asteroid
  function markCustom() {
    if (state.selected && !state.name.endsWith('(modified)')) state.name = state.selected.name + ' (modified)';
    if (!state.selected) state.name = 'Custom scenario';
  }

  // ================= EVENTS =================
  function bindEvents() {
    $('diaSlider').addEventListener('input', e => { state.diameterM = sliderMap.dia.toValue(+e.target.value); markCustom(); update(); });
    $('velSlider').addEventListener('input', e => { state.entryKms = +e.target.value; state.vInfKms = Physics.vInfFromEntry(state.entryKms); markCustom(); update(); });
    $('angSlider').addEventListener('input', e => { state.angleDeg = +e.target.value; markCustom(); update(); });
    $('leadSlider').addEventListener('input', e => { state.leadDays = sliderMap.lead.toValue(+e.target.value); update(); });
    $('dvSlider').addEventListener('input', e => { state.dvMms = sliderMap.dv.toValue(+e.target.value); update(); });

    $('compSeg').addEventListener('click', e => {
      const c = e.target.dataset.comp; if (!c) return;
      state.comp = c; state.density = Physics.COMPOSITIONS[c].density; markCustom(); syncSliders(); update();
    });
    $('modeSeg').addEventListener('click', e => {
      const m = e.target.dataset.mode; if (!m) return;
      state.mode = m; syncSliders(); update();
    });

    $('dateInput').addEventListener('change', e => { if (e.target.value) loadFeed(e.target.value); });
    $('todayBtn').addEventListener('click', () => { $('dateInput').value = localDateString(new Date()); loadFeed($('dateInput').value); });
    $('fairBtn').addEventListener('click', () => { $('dateInput').value = '2027-01-19'; loadFeed('2027-01-19'); });
    $('backupBtn').addEventListener('click', loadBackup);
    $('hazardOnly').addEventListener('change', renderList);

    $('recordBtn').addEventListener('click', recordTrial);
    $('sweepBtn').addEventListener('click', runSweep);
    $('csvBtn').addEventListener('click', () => TrialLogger.download());
    $('undoBtn').addEventListener('click', () => { TrialLogger.undo(); renderLogger(); });
    // "Clear all" asks twice (no pop-up dialogs, which can freeze a live demo)
    let clearArmed = null;
    $('clearBtn').addEventListener('click', e => {
      if (clearArmed) {
        clearTimeout(clearArmed); clearArmed = null;
        TrialLogger.clear(); renderLogger();
        e.target.textContent = 'Clear all'; e.target.classList.remove('btn-danger');
      } else {
        e.target.textContent = 'Click again to clear'; e.target.classList.add('btn-danger');
        clearArmed = setTimeout(() => { clearArmed = null; e.target.textContent = 'Clear all'; e.target.classList.remove('btn-danger'); }, 3000);
      }
    });

    // Settings popup
    $('settingsBtn').addEventListener('click', () => {
      $('keyInput').value = '';
      $('keyNow').textContent = NasaApi.keyLabel();
      $('settingsModal').classList.remove('hidden');
      $('keyInput').focus();
    });
    $('keyCancel').addEventListener('click', () => $('settingsModal').classList.add('hidden'));
    $('keySave').addEventListener('click', () => {
      NasaApi.setKey($('keyInput').value);
      $('settingsModal').classList.add('hidden');
      loadFeed($('dateInput').value);
    });

    document.addEventListener('keydown', e => { if (e.key === 'Escape') $('settingsModal').classList.add('hidden'); });

    // Tooltips: tap to open on touch screens
    document.addEventListener('click', e => {
      document.querySelectorAll('.tip.open').forEach(t => { if (t !== e.target) t.classList.remove('open'); });
      if (e.target.classList.contains('tip')) e.target.classList.toggle('open');
    });

    window.addEventListener('resize', () => { trajCache = null; drawTrajectory(); drawResultChart(); ImpactMap.invalidate(); });
  }

  function syncSliders() {
    $('diaSlider').value = sliderMap.dia.toSlider(state.diameterM);
    $('velSlider').value = state.entryKms;
    $('angSlider').value = state.angleDeg;
    $('leadSlider').value = sliderMap.lead.toSlider(state.leadDays);
    $('dvSlider').value = sliderMap.dv.toSlider(state.dvMms);
    document.querySelectorAll('#compSeg button').forEach(b => b.classList.toggle('active', b.dataset.comp === state.comp));
    document.querySelectorAll('#modeSeg button').forEach(b => b.classList.toggle('active', b.dataset.mode === state.mode));
  }

  // ================= COMPUTE =================
  function update() {
    compute();
    render();
  }

  // Pure calculation: give it a scenario, get back all results.
  // (Used for the screen AND for the automatic experiment.)
  function evaluateScenario(sc) {
    const res = Physics.analyze({
      diameterM: sc.diameterM, velocityKms: sc.entryKms,
      angleDeg: sc.angleDeg, density: sc.density
    });
    const defl = Deflection.evaluate({
      vInfKms: sc.vInfKms, dvMms: sc.dvMms, leadDays: sc.leadDays, asteroidMassKg: res.massKg
    });

    // Effects AT Mountain House: control (direct hit) vs deflected
    // For ground impacts we measure pressure no closer than the crater rim
    // (inside the crater, "pressure" has no meaning — everything is gone).
    const pressureAt = km => Physics.overpressureAt(Math.max(km, res.craterRadiusKm) * 1000, res.blastEnergyJ, res.burstAltitudeM);
    const controlPa = pressureAt(0);
    let deflPa, deflEnergyMt, distKm;
    if (defl.status === 'direct') { deflPa = controlPa; deflEnergyMt = res.energyMt; distKm = 0; }
    else if (defl.status === 'hit') {
      distKm = defl.groundOffsetKm;
      deflPa = pressureAt(distKm);
      deflEnergyMt = res.energyMt;
    } else { deflPa = 0; deflEnergyMt = 0; distKm = null; }

    return {
      res, defl,
      local: {
        controlPa, deflPa, distKm,
        controlEnergyMt: res.energyMt, deflEnergyMt,
        blastReductionPct: controlPa > 0 ? 100 * (1 - deflPa / controlPa) : 0,
        energyReductionPct: res.energyMt > 0 ? 100 * (1 - deflEnergyMt / res.energyMt) : 0
      }
    };
  }

  function compute() {
    const out = evaluateScenario(state);
    state.res = out.res; state.defl = out.defl; state.local = out.local;
  }

  // ================= RENDER =================
  function render() {
    renderSliderLabels();
    renderSummary();
    renderMap();
    renderCards();
    renderDeflection();
    drawTrajectory();
  }

  function renderSliderLabels() {
    const d = state.diameterM;
    $('diaVal').textContent = d < 1000 ? `${T.num(d, 1)} m` : `${T.num(d / 1000, 2)} km`;
    $('diaNote').textContent = T.size(d);
    $('velVal').textContent = `${state.entryKms.toFixed(1)} km/s`;
    $('velNote').textContent = T.speed(state.entryKms);
    $('angVal').textContent = `${state.angleDeg}°` + (state.angleDeg === 90 ? ' (straight down)' : '');
    const c = Physics.COMPOSITIONS[state.comp];
    $('compVal').textContent = `${state.density.toLocaleString('en-US')} kg/m³`;
    $('compSeg').title = c.label;
    $('leadVal').textContent = T.duration(state.leadDays);
    $('dvVal').textContent = state.dvMms < 100 ? `${T.num(state.dvMms, 2)} mm/s` : `${T.num(state.dvMms / 10, 1)} cm/s`;
    $('dvNote').textContent = T.pushSpeed(state.dvMms);
  }

  function renderSummary() {
    const r = state.res;
    $('sumName').textContent = state.name;
    $('sumSize').textContent = `${T.num(state.diameterM, 0)} m — ${T.size(state.diameterM)}`;
    $('sumEnergy').textContent = T.energyShort(r.energyMt);
    $('sumEnergySub').textContent = T.energy(r.energyMt);
    if (r.severeRadiusKm > 0) {
      $('sumSevere').textContent = T.distLabel(r.severeRadiusKm);
      $('sumSevereSub').textContent = T.reach(r.severeRadiusKm);
    } else if (r.glassRadiusKm > 0) {
      $('sumSevere').textContent = 'Windows only';
      $('sumSevereSub').textContent = `Glass breaks out to ${T.distLabel(r.glassRadiusKm)}`;
    } else {
      $('sumSevere').textContent = 'None';
      $('sumSevereSub').textContent = 'Burns up harmlessly high in the sky';
    }
    if (r.airburst) {
      $('sumOutcome').textContent = `Airburst ${T.num(r.burstAltitudeKm, 1)} km up`;
      $('sumOutcomeSub').textContent = `${T.num(T.miles(r.burstAltitudeKm), 1)} miles up (airliners cruise at ~6.5 mi) · no crater`;
    } else {
      $('sumOutcome').textContent = `Crater ${T.distLabel(r.crater.finalM / 1000).split(' (')[0]} wide`;
      $('sumOutcomeSub').textContent = `Hits the ground at ${T.num(r.impactSpeedKms, 1)} km/s · ${r.crater.type}`;
    }
    const a = state.selected;
    $('whatIf').textContent = a && !state.name.endsWith('(modified)')
      ? `WHAT IF ${a.name.toUpperCase()} HIT MOUNTAIN HOUSE? ${a.impacted ? '(Recreating a real past impact.)' : 'Real path: ' + T.flyby(a.missKm) + '.'}`
      : 'WHAT-IF SCENARIO: a custom asteroid aimed at Mountain House';
  }

  function viewForMode() {
    const r = state.res, d = state.defl;
    const radii = { crater: r.craterRadiusKm, severe: r.severeRadiusKm, thermal: r.thermalRadiusKm, glass: r.glassRadiusKm };
    if (state.mode === 'control' || d.status === 'direct') return { radii, offsetKm: 0, miss: false };
    if (d.status === 'hit') return { radii, offsetKm: d.groundOffsetKm, miss: false };
    return { radii, offsetKm: 0, miss: true };
  }

  function renderMap() {
    const view = viewForMode();
    ImpactMap.draw(view);
    Globe.showZones(Object.assign({ airburst: state.res.airburst, burstAltKm: state.res.burstAltitudeKm }, view));
    const b = $('mapBanner'), d = state.defl, r = state.res;
    b.className = 'map-banner';
    if (state.mode === 'control' || d.status === 'direct') {
      b.innerHTML = `<b>${state.mode === 'control' ? 'CONTROL (no deflection):' : 'NO PUSH:'}</b> direct hit on Mountain House — ${r.airburst ? `explodes ${T.num(r.burstAltitudeKm, 1)} km overhead` : `crater ${T.num(r.crater.finalM / 1000, 2)} km wide`}.`;
    } else if (d.status === 'hit') {
      b.classList.add('moved');
      b.innerHTML = `<b>PARTIAL DEFLECTION:</b> impact moved ${T.distLabel(d.groundOffsetKm)} west. ${d.groundOffsetKm > 2500 ? 'It now lands far out in the Pacific — off this map, but still dangerous there.' : 'Mountain House is safer, but someone else is now in the path!'}`;
    } else {
      b.classList.add('safe');
      b.innerHTML = `<b>SAFE MISS:</b> the asteroid passes ${T.num(d.missAltitudeKm, 0)} km above Earth's surface. No damage in Mountain House.`;
    }
  }

  function renderLegend() {
    $('legend').innerHTML = ImpactMap.ZONES.slice().reverse().map(z =>
      `<span><i style="border-color:${z.color};background:${z.color}55"></i>${z.label}</span>`).join('') +
      '<span><i style="border-color:#fff;background:#00e5a0"></i>Mountain House</span>';
  }

  function placesList(radiusKm, offsetKm) {
    const p = T.placesWithin(radiusKm, offsetKm).map(x => x.name);
    if (p.length === 0) return '';
    return p.length > 5 ? `${p.slice(0, 5).join(', ')} + ${p.length - 5} more` : p.join(', ');
  }

  function renderCards() {
    const r = state.res, d = state.defl, L = state.local;
    const view = viewForMode();
    const isDeflectView = state.mode === 'deflect' && d.status !== 'direct';

    // ---------- Community & City ----------
    let civic = '';
    if (view.miss) {
      civic = `<div class="headline">✅ Mountain House is safe — the asteroid misses Earth.</div>
        <ul>
          <li>Closest approach: <b>${T.distLabel(d.missAltitudeKm)}</b> above the surface ${d.missAltitudeKm < Deflection.GEO_ALT_KM ? '(inside the satellite belt — close, but no impact)' : '(beyond the geostationary satellites)'}.</li>
          <li>No evacuation needed. Schools, homes and businesses keep running.</li>
          <li>Cost comparison: one DART-class mission cost about $325 million — far less than rebuilding a city.</li>
          <li>Early warning is the key: NASA's NEO Surveyor space telescope (planned launch ~2027) is built to find these asteroids years ahead.</li>
        </ul>`;
    } else {
      const dist = isDeflectView ? L.distKm : 0;
      const pa = isDeflectView ? L.deflPa : L.controlPa;
      const inCrater = !r.airburst && dist <= r.craterRadiusKm;
      const level = inCrater ? 'inside the crater — the area is gone' : T.pressure(pa).effect;
      const areaMi2 = Math.PI * Math.pow(T.miles(Math.max(r.glassRadiusKm, r.severeRadiusKm)), 2);
      civic = `<div class="headline">Mountain House: ${level}${inCrater ? '' : ` (${T.psi(pa)})`}</div><ul>`;
      if (r.severeRadiusKm > 0) civic += `<li><b>Severe damage</b> (houses collapse) out to <b>${T.distLabel(r.severeRadiusKm)}</b>${placesList(r.severeRadiusKm, view.offsetKm) ? ': ' + placesList(r.severeRadiusKm, view.offsetKm) : ''}.</li>`;
      if (r.glassRadiusKm > 0) civic += `<li><b>Windows shatter</b> out to <b>${T.distLabel(r.glassRadiusKm)}</b>${placesList(r.glassRadiusKm, view.offsetKm) ? ': ' + placesList(r.glassRadiusKm, view.offsetKm) : ''}. Flying glass caused most of the ~1,500 injuries at Chelyabinsk.</li>`;
      if (r.thermalRadiusKm > 0) civic += `<li><b>Heat flash</b> can cause 2nd-degree burns out to <b>${T.distLabel(r.thermalRadiusKm)}</b>.</li>`;
      if (areaMi2 > 0.5) civic += `<li><b>Evacuation zone:</b> about ${T.num(areaMi2, 0)} square miles would need to be cleared.</li>`;
      if (r.severeRadiusKm === 0 && r.glassRadiusKm > 0) civic += `<li><b>Public safety message:</b> if you see a bright flash, stay away from windows — the boom arrives up to a minute or two later.</li>`;
      if (r.glassRadiusKm === 0) civic += `<li>This one burns up high in the sky. Small asteroids like this hit Earth's atmosphere many times a year.</li>`;
      civic += `<li><b>Takeaway for the city:</b> ${isDeflectView ? 'a partial push only moved the danger to someone else — the mission must achieve a full miss.' : 'with years of warning, a DART-style mission could push it away instead of evacuating the city. Try step 4!'}</li></ul>`;
    }
    $('civicCard').innerHTML = civic;

    // ---------- Atmospheric & Biosphere ----------
    let bio;
    if (view.miss) {
      bio = `<div class="headline">No atmospheric entry — no ecological damage.</div>
        <ul><li>The asteroid stays in space, so there is no shockwave, heat, dust or fires.</li>
        <li>Delta wetlands, farmland and the Pacific Flyway birds that rest here are unaffected.</li></ul>`;
    } else {
      const rows = [
        ['Breaks apart at', r.breakup ? `${T.num(r.breakupAltitudeKm, 1)} km up` : 'stays in one piece'],
        [r.airburst ? 'Explodes (airburst) at' : 'Reaches the ground at', r.airburst ? `${T.num(r.burstAltitudeKm, 1)} km up` : `${T.num(r.impactSpeedKms, 1)} km/s`],
        [r.airburst ? 'Shockwave at ground zero' : 'Shockwave at crater rim', `${T.psi(state.local.controlPa)}`],
        ['Heat-flash burn radius', r.thermalRadiusKm > 0 ? T.distLabel(r.thermalRadiusKm) : 'none'],
        ['Earthquake size', r.seismicMagnitude ? `magnitude ${T.num(r.seismicMagnitude, 1)}` : 'none (airburst)']
      ];
      bio = `<div class="headline">${r.airburst ? `Airburst ${T.num(r.burstAltitudeKm, 1)} km above the ground` : `Ground impact — ${T.num(r.crater.finalM / 1000, 2)} km crater`}</div>`;
      bio += rows.map(([k, v]) => `<div class="kv"><span>${k}</span><b>${v}</b></div>`).join('');
      bio += `<ul style="margin-top:10px"><li><b>Dust &amp; sunlight:</b> ${dustText(r)}</li>${ecoBullets(r).map(t => `<li>${t}</li>`).join('')}</ul>`;
    }
    $('bioCard').innerHTML = bio;
  }

  function dustText(r) {
    const mt = r.energyMt;
    if (r.airburst) return 'little dust — the rock vaporizes high up. A thin dust belt can circle the globe in the stratosphere for weeks (seen after Chelyabinsk), with no real effect on sunlight.';
    if (mt < 1e3) return 'a local-to-regional dust cloud dims the sun nearby for days. No global climate effect.';
    if (mt < 1e5) return 'a large regional dust and smoke plume; some reaches the stratosphere and could cause short-term cooling.';
    if (mt < 1e7) return 'global dust and soot could block enough sunlight to disrupt photosynthesis and crops for months to years.';
    return 'mass-extinction scale (like Chicxulub): sunlight blocked for years, photosynthesis collapses and food chains break down.';
  }

  function ecoBullets(r) {
    const out = [];
    const reachKm = Math.max(r.severeRadiusKm, r.thermalRadiusKm);
    if (r.severeRadiusKm >= 5) out.push('<b>Delta wetlands:</b> the Sacramento–San Joaquin Delta borders Mountain House. Shockwave or ground shaking could damage levees, risking floods and saltwater moving inland — stressing endangered fish like the Delta smelt.');
    if (r.thermalRadiusKm >= 1) out.push('<b>Wildfire risk:</b> the heat flash can ignite the dry grass of the Altamont Hills and nearby farmland, destroying habitat and filling the air with smoke.');
    if (reachKm >= 3) out.push('<b>Wildlife:</b> birds on the Pacific Flyway (a major migration route through the Delta) and local animals would be killed or forced out of the damage zone.');
    if (r.glassRadiusKm > 0) out.push('<b>Air quality:</b> dust, smoke and debris raise fine particles (PM2.5), which harm lungs — especially for people with asthma.');
    if (out.length === 0) out.push('No measurable effect on ecosystems — the energy is released too high up.');
    return out;
  }

  function renderDeflection() {
    const d = state.defl, L = state.local;
    const st = $('dStatus');
    const labels = {
      direct: '💥 DIRECT HIT — no push yet',
      hit: '⚠ STILL HITS EARTH — moved, not missed',
      close: '🛰 NEAR MISS — passes inside the satellite belt',
      safe: '✅ SAFE MISS — Earth is protected'
    };
    st.textContent = labels[d.status];
    st.className = 'result big status-' + d.status;
    $('dShift').textContent = d.shiftKm < 1 ? `${T.num(d.shiftKm * 1000, 0)} m` : T.distLabel(d.shiftKm);
    $('dMiss').textContent = d.hitsEarth
      ? (d.status === 'direct' ? 'hits Mountain House' : `hits ${T.distLabel(d.groundOffsetKm)} away`)
      : `${T.num(d.missAltitudeKm, 0)} km up (${T.num(d.missLunar, 2)} × Moon dist.)`;
    $('dBlast').textContent = `${T.psi(L.controlPa)} → ${T.psi(L.deflPa)}`;
    $('dRisk').textContent = `${T.num(L.blastReductionPct, 1)}%`;
    const n = d.impactorsNeeded;
    $('dDarts').textContent = n < 1 ? '1 (less than one!)' : n > 1e6 ? 'over a million — not practical' : `${Math.ceil(n).toLocaleString('en-US')}`;
    $('dDarts').title = `One DART-like hit gives this asteroid about ${T.num(d.dvPerImpactorMms, 3)} mm/s. For a safe miss with this warning time you need about ${T.num(d.minSafeDvMms, 2)} mm/s.`;
  }

  // ================= TRAJECTORY CANVAS =================
  let trajCache = null, animStart = performance.now();

  function drawTrajectory() {
    const cv = $('trajCanvas');
    const dpr = window.devicePixelRatio || 1;
    const W = cv.clientWidth || 760, H = Math.round(W * 300 / 760);
    if (cv.width !== Math.round(W * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); trajCache = null; }
    const d = state.defl;
    const key = `${d.shiftKm.toFixed(3)}|${state.vInfKms.toFixed(3)}|${W}`;
    if (!trajCache || trajCache.key !== key) {
      const R = Deflection.R_EARTH_KM;
      const halfH = Math.max(d.captureRadiusKm * 1.8, d.shiftKm * 1.35, R * 2.5);
      const kmPerPx = halfH / (H / 2 - 8);
      const cx = W * 0.62, cy = H / 2;
      const startX = cx * kmPerPx + 2 * halfH, endX = (W - cx) * kmPerPx + halfH;
      trajCache = {
        key, W, H, kmPerPx, cx, cy, halfH,
        control: Deflection.trajectory(0, state.vInfKms, startX, endX),
        deflected: Deflection.trajectory(d.shiftKm, state.vInfKms, startX, endX)
      };
    }
    paintTrajectory();
  }

  function paintTrajectory() {
    const cv = $('trajCanvas'), ctx = cv.getContext('2d');
    const c = trajCache; if (!c) return;
    const dpr = cv.width / c.W;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, c.W, c.H);
    const toPx = ([x, y]) => [c.cx + x / c.kmPerPx, c.cy - y / c.kmPerPx];
    const R = Deflection.R_EARTH_KM, d = state.defl;

    // stars
    ctx.fillStyle = '#ffffff22';
    for (let i = 0; i < 60; i++) ctx.fillRect((i * 97) % c.W, (i * 53) % c.H, 1, 1);

    // Moon orbit (if it fits on screen)
    const moonPx = Deflection.MOON_KM / c.kmPerPx;
    if (moonPx < c.W * 1.5) {
      ctx.strokeStyle = '#8ea0c255'; ctx.setLineDash([2, 6]);
      ctx.beginPath(); ctx.arc(c.cx, c.cy, moonPx, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#8ea0c2'; ctx.font = '11px sans-serif';
      ctx.fillText("Moon's orbit", c.cx + moonPx * 0.7 + 4, c.cy - moonPx * 0.7);
    }
    // Gravity capture zone
    const capPx = d.captureRadiusKm / c.kmPerPx;
    ctx.strokeStyle = '#ff4d5e88'; ctx.setLineDash([5, 5]);
    ctx.beginPath(); ctx.arc(c.cx, c.cy, capPx, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    if (capPx > 25) { ctx.fillStyle = '#ff8a95'; ctx.font = '11px sans-serif'; ctx.fillText('gravity capture zone', c.cx - capPx + 2, c.cy - capPx - 4 < 12 ? 12 : c.cy - capPx - 4); }

    // Earth
    const ePx = Math.max(3, R / c.kmPerPx);
    const g = ctx.createRadialGradient(c.cx - ePx * 0.3, c.cy - ePx * 0.3, ePx * 0.1, c.cx, c.cy, ePx);
    g.addColorStop(0, '#6fd3ff'); g.addColorStop(0.6, '#1d6fb8'); g.addColorStop(1, '#0a2a52');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(c.cx, c.cy, ePx, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e8eefc'; ctx.font = 'bold 12px sans-serif';
    ctx.fillText('Earth', c.cx - 15, c.cy + ePx + 14);

    // Paths
    function path(pts, color, dash, width) {
      ctx.strokeStyle = color; ctx.lineWidth = width; ctx.setLineDash(dash);
      ctx.beginPath();
      pts.forEach((p, i) => { const [x, y] = toPx(p); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); });
      ctx.stroke(); ctx.setLineDash([]); ctx.lineWidth = 1;
    }
    path(c.control.pts, '#ff4d5e', [6, 5], 2);
    if (d.shiftKm > 0) path(c.deflected.pts, d.hitsEarth ? '#ffd166' : '#00e5a0', [], 2.5);

    // Animated asteroid dot on the active path
    const active = state.mode === 'deflect' ? c.deflected.pts : c.control.pts;
    const t = ((performance.now() - animStart) % 4000) / 4000;
    const [ax, ay] = toPx(active[Math.min(active.length - 1, Math.floor(t * active.length))]);
    ctx.fillStyle = '#ff7b39'; ctx.shadowColor = '#ff7b39'; ctx.shadowBlur = 12;
    ctx.beginPath(); ctx.arc(ax, ay, 5, 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = 0;

    // Labels + scale bar
    ctx.font = '12px sans-serif';
    ctx.fillStyle = '#ff8a95'; ctx.fillText('— — control path (no push)', 10, 18);
    ctx.fillStyle = d.hitsEarth ? '#ffd166' : '#00e5a0'; ctx.fillText('——— deflected path', 10, 34);
    const barKm = niceNumber(c.kmPerPx * 120), barPx = barKm / c.kmPerPx;
    ctx.fillStyle = '#8ea0c2'; ctx.fillRect(10, c.H - 14, barPx, 2);
    ctx.fillText(`${barKm.toLocaleString('en-US')} km`, 10, c.H - 20);
  }

  function niceNumber(x) {
    const p = Math.pow(10, Math.floor(Math.log10(x))), m = x / p;
    return (m < 2 ? 1 : m < 5 ? 2 : 5) * p;
  }

  function animate() { paintTrajectory(); requestAnimationFrame(animate); }

  // ================= TRIAL LOGGER =================
  // Build one logger row from a scenario + its results
  function trialRow(sc, out, experiment) {
    const r = out.res, d = out.defl, L = out.local;
    const round = (x, n = 2) => Math.round(x * 10 ** n) / 10 ** n;
    const outcome = r.airburst ? `Airburst at ${round(r.burstAltitudeKm, 1)} km` : `Ground impact, crater ${round(r.crater.finalM / 1000, 2)} km`;
    const deflOutcome = d.status === 'direct' ? 'Direct hit (no push)'
      : d.status === 'hit' ? `Hit Earth ${round(d.groundOffsetKm, 0)} km away`
      : d.status === 'close' ? 'Near miss (inside satellite belt)' : 'Safe miss';
    return {
      experiment,
      asteroid: sc.name,
      diameterM: round(sc.diameterM, 1),
      entrySpeedKms: round(sc.entryKms, 2),
      angleDeg: sc.angleDeg,
      composition: Physics.COMPOSITIONS[sc.comp].label,
      densityKgM3: sc.density,
      leadTimeDays: round(sc.leadDays, 1),
      dvMms: round(sc.dvMms, 3),
      controlEnergyMt: round(r.energyMt, 4),
      controlOutcome: outcome,
      controlSevereKm: round(r.severeRadiusKm, 2),
      controlCraterKm: r.crater ? round(r.crater.finalM / 1000, 3) : 0,
      controlBlastKpa: round(L.controlPa / 1000, 2),
      shiftKm: round(d.shiftKm, 1),
      deflectedOutcome: deflOutcome,
      missAltitudeKm: d.hitsEarth ? 'n/a (hit)' : round(d.missAltitudeKm, 0),
      deflectedBlastKpa: round(L.deflPa / 1000, 2),
      deflectedEnergyMt: round(L.deflEnergyMt, 4),
      blastReductionPct: round(L.blastReductionPct, 1),
      energyReductionPct: round(L.energyReductionPct, 1)
    };
  }

  function recordTrial() {
    TrialLogger.add(trialRow(state, { res: state.res, defl: state.defl, local: state.local }, 'Manual'));
    renderLogger(true);
  }

  // Automatic experiment: keep the asteroid the same (controlled variables),
  // change ONLY lead time, and repeat for 3 push strengths. 7 × 3 = 21 trials.
  const SWEEP_LEAD_DAYS = [30, 182.6, 365.25, 730.5, 1826.25, 3652.5, 7305];
  const SWEEP_DV_MMS = [1, 5, 20];
  let sweepCount = 0;
  function runSweep() {
    sweepCount = TrialLogger.all().reduce((m, t) => {
      const k = /Lead-time sweep #(\d+)/.exec(t.experiment || ''); return k ? Math.max(m, +k[1]) : m;
    }, 0) + 1;
    const label = `Lead-time sweep #${sweepCount}`;
    SWEEP_DV_MMS.forEach(dv => SWEEP_LEAD_DAYS.forEach(days => {
      const sc = Object.assign({}, state, { leadDays: days, dvMms: dv });
      TrialLogger.add(trialRow(sc, evaluateScenario(sc), label));
    }));
    renderLogger(true);
  }

  // Columns shown on screen (the CSV includes ALL columns)
  const SHOWN = ['trial', 'experiment', 'asteroid', 'diameterM', 'entrySpeedKms', 'angleDeg', 'densityKgM3', 'leadTimeDays', 'dvMms',
                 'controlEnergyMt', 'controlOutcome', 'controlBlastKpa', 'deflectedOutcome', 'deflectedBlastKpa',
                 'blastReductionPct', 'energyReductionPct'];

  function renderLogger(flash) {
    const cols = TrialLogger.COLUMNS.filter(c => SHOWN.includes(c[0]));
    $('logTable').querySelector('thead').innerHTML = '<tr>' + cols.map(c => `<th>${c[1]}</th>`).join('') + '</tr>';
    const rows = TrialLogger.all();
    const tb = $('logTable').querySelector('tbody');
    if (rows.length === 0) {
      tb.innerHTML = `<tr><td colspan="${cols.length}" class="empty">No trials yet. Set up a scenario and click <b>● Record Trial</b>.</td></tr>`;
    } else {
      tb.innerHTML = rows.map((r, i) => `<tr class="${flash && i === rows.length - 1 ? 'flash' : ''}">` +
        cols.map(c => `<td class="${/Pct$/.test(c[0]) && r[c[0]] >= 99.9 ? 'good' : ''}">${escapeHtml(String(r[c[0]]))}${/Pct$/.test(c[0]) ? '%' : ''}</td>`).join('') + '</tr>').join('');
      tb.parentElement.parentElement.scrollTop = 1e6;
    }
    const s = TrialLogger.stats();
    const fmt = m => s.blast.n ? `${T.num(m.mean, 1)}% ± ${T.num(m.sd, 1)}` : '—';
    $('logStats').innerHTML = `
      <div class="stat"><div class="stat-label">Trials recorded</div><div class="stat-big">${rows.length}</div></div>
      <div class="stat"><div class="stat-label">Avg blast reduction <span class="tip" tabindex="0" data-tip="Mean ± standard deviation across all trials. Standard deviation shows how spread out the results are.">i</span></div><div class="stat-big">${fmt(s.blast)}</div></div>
      <div class="stat"><div class="stat-label">Avg energy-to-Earth reduction</div><div class="stat-big">${fmt(s.energy)}</div></div>
      <div class="stat"><div class="stat-label">Trials ending in a miss</div><div class="stat-big">${s.misses} / ${rows.length}</div></div>`;
    drawResultChart();
  }

  // ---- Results chart: % blast reduction vs lead time (log scale) ----
  const CHART_COLORS = ['#00e5a0', '#4cc9f0', '#ffd166', '#ff7b39', '#c77dff', '#ff4d5e'];
  function drawResultChart() {
    const cv = $('resultChart'), ctx = cv.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    const W = cv.clientWidth || 1000, H = Math.round(W * 0.3);
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    const pad = { l: 48, r: 14, t: 12, b: 40 };
    const pw = W - pad.l - pad.r, ph = H - pad.t - pad.b;
    const minD = 1, maxD = MAX_LEAD_DAYS;
    const xOf = days => pad.l + pw * Math.log10(Math.max(minD, days) / minD) / Math.log10(maxD / minD);
    const yOf = pct => pad.t + ph * (1 - Math.max(0, Math.min(100, pct)) / 100);

    // grid + axes
    ctx.font = '11px sans-serif'; ctx.fillStyle = '#8ea0c2'; ctx.strokeStyle = '#22304f'; ctx.lineWidth = 1;
    [0, 25, 50, 75, 100].forEach(p => {
      const y = yOf(p); ctx.beginPath(); ctx.moveTo(pad.l, y); ctx.lineTo(W - pad.r, y); ctx.stroke();
      ctx.fillText(p + '%', 8, y + 4);
    });
    [[1, '1 day'], [7, '1 wk'], [30, '1 mo'], [365.25, '1 yr'], [3652.5, '10 yr'], [MAX_LEAD_DAYS, '30 yr']].forEach(([d, lab]) => {
      const x = xOf(d); ctx.beginPath(); ctx.moveTo(x, pad.t); ctx.lineTo(x, pad.t + ph); ctx.stroke();
      ctx.fillText(lab, x - 14, H - 22);
    });
    ctx.fillText('Warning lead time →', W / 2 - 50, H - 6);

    // group trials by asteroid + Δv
    const groups = new Map();
    TrialLogger.all().forEach(t => {
      const key = `${t.asteroid} · Δv ${t.dvMms} mm/s`;
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(t);
    });
    const keys = Array.from(groups.keys()).slice(-6);
    if (keys.length === 0) {
      ctx.fillStyle = '#8ea0c2'; ctx.font = '13px sans-serif';
      ctx.fillText('Record trials (or click ⚡ Run lead-time experiment) to see the graph here.', pad.l + 20, pad.t + ph / 2);
      return;
    }
    keys.forEach((k, i) => {
      const pts = groups.get(k).slice().sort((a, b) => a.leadTimeDays - b.leadTimeDays);
      const col = CHART_COLORS[i % CHART_COLORS.length];
      ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = 2;
      ctx.beginPath();
      pts.forEach((t, j) => { const x = xOf(t.leadTimeDays), y = yOf(t.blastReductionPct); j ? ctx.lineTo(x, y) : ctx.moveTo(x, y); });
      ctx.stroke();
      pts.forEach(t => { ctx.beginPath(); ctx.arc(xOf(t.leadTimeDays), yOf(t.blastReductionPct), 3.5, 0, Math.PI * 2); ctx.fill(); });
      // legend
      ctx.font = '11px sans-serif';
      const label = k.length > 48 ? k.slice(0, 46) + '…' : k;
      ctx.fillRect(pad.l + 8, pad.t + 8 + i * 15, 10, 3);
      ctx.fillText(label, pad.l + 24, pad.t + 12 + i * 15);
    });
    ctx.lineWidth = 1;
  }

  // ================= NEW PAGE UI (globe, profile, tabs, nav) =================
  function afterListLoaded(date) {
    Globe.setAsteroids(state.asteroids, a => {
      selectAsteroid(a);
      setTimeout(() => document.getElementById('choose').scrollIntoView({ behavior: 'smooth' }), 250);
    });
    const n = state.asteroids.length;
    $('hudCount').textContent = date
      ? `${n} real asteroids passing Earth on ${new Date(date + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`
      : `${n} famous asteroids (built-in backup)`;
  }

  // Everyday reference objects for the size picture (height in meters)
  const SIZE_REFS = [
    [1.8, 'a person'], [12, 'a school bus'], [33, 'a 10-story building'], [93, 'the Statue of Liberty'],
    [330, 'the Eiffel Tower'], [828, 'the Burj Khalifa'], [1173, 'Mount Diablo (from sea level)'], [8849, 'Mount Everest']
  ];

  function renderProfile() {
    const a = state.selected; if (!a) return;
    const avg = (a.diameterMinM + a.diameterMaxM) / 2;
    const ref = SIZE_REFS.reduce((best, r) => (r[0] <= avg * 1.6 ? r : best), SIZE_REFS[0]);
    const maxH = Math.max(avg, ref[0]);
    const px = v => Math.max(3, 58 * v / maxH);
    const badges = [a.impacted ? '<span class="badge hist">PAST IMPACT</span>' : '',
      a.hazardous ? '<span class="badge">POTENTIALLY HAZARDOUS</span>' : '',
      state.source === 'live' ? '<span class="badge ok">LIVE NASA</span>' : ''].join(' ');
    const range = a.diameterMinM !== a.diameterMaxM ? `${T.num(a.diameterMinM, 0)}–${T.num(a.diameterMaxM, 0)} m (estimated from brightness)` : `${T.num(avg, 0)} m`;
    $('profile').innerHTML = `
      <div class="profile-top">
        <div><h3>${escapeHtml(a.name)}</h3><div class="sub">${a.impacted ? 'Hit Earth: ' : 'Closest approach: '}${escapeHtml(a.approachDate)}</div></div>
        <div>${badges}</div>
      </div>
      <div class="size-bar" title="Size comparison">
        <div class="ref" style="left:22%;width:${Math.max(4, px(ref[0]) * 0.35)}px;height:${px(ref[0])}px"></div>
        <span class="cap" style="left:calc(22% + ${Math.max(4, px(ref[0]) * 0.35) + 6}px)">${ref[1]}</span>
        <div class="rock" style="left:62%;width:${px(avg)}px;height:${px(avg)}px"></div>
        <span class="cap" style="left:calc(62% + ${px(avg) + 6}px)">this asteroid</span>
      </div>
      <div class="facts">
        <div class="fact"><div class="fact-label">Size</div><div class="fact-big">≈ ${avg < 1000 ? T.num(avg, 0) + ' m' : T.num(avg / 1000, 1) + ' km'}</div><div class="fact-sub">${T.size(avg)}</div></div>
        <div class="fact"><div class="fact-label">Speed</div><div class="fact-big">${T.num(a.velocityKms, 1)} km/s</div><div class="fact-sub">${Math.round(a.velocityKms * 2236.94).toLocaleString('en-US')} mph before Earth's gravity speeds it up</div></div>
        <div class="fact"><div class="fact-label">${a.impacted ? 'History' : 'Real path'}</div><div class="fact-big">${a.impacted ? 'Impact' : a.missKm ? T.num(a.missKm / 384400, 2) + ' LD' : '—'}</div><div class="fact-sub">${a.impacted ? 'This one really hit Earth' : escapeHtml(T.flyby(a.missKm))}</div></div>
      </div>
      <p class="profile-note">${escapeHtml(a.note || '')} <span class="muted small">Size range: ${range}.</span></p>
      <div class="profile-actions">
        <a class="btn btn-primary" href="#impact">What if it hit Mountain House? →</a>
        ${a.jplUrl ? `<a class="btn" href="${escapeHtml(a.jplUrl)}" target="_blank" rel="noopener">NASA/JPL page ↗</a>` : ''}
      </div>`;
  }

  // Build the 4 captions for the impact movie from the current results
  function impactCaptions(view) {
    const r = state.res, d = state.defl;
    const cap = [];
    cap.push(`Target: <b>Mountain House, CA</b> · ${escapeHtml(state.name)} (${T.num(state.diameterM, 0)} m)`);
    if (view.miss) {
      cap.push(`DART pushed it ${d.shiftKm < 1 ? T.num(d.shiftKm * 1000, 0) + ' m' : T.distLabel(d.shiftKm)} off course, ${T.duration(state.leadDays)} early…`);
      cap.push(`✅ <b>SAFE MISS</b>: it passes ${T.num(d.missAltitudeKm, 0)} km above Earth. Mountain House is safe.`);
      cap.push(`✅ <b>SAFE MISS</b>: 100% risk reduction. Scroll down to record this trial ↓`);
      return cap;
    }
    cap.push(`Entering the atmosphere at <b>${state.entryKms.toFixed(1)} km/s</b> (${Math.round(state.entryKms * 2236.94).toLocaleString('en-US')} mph)…`);
    cap.push(r.airburst
      ? `💥 <b>Airburst ${T.num(r.burstAltitudeKm, 1)} km up</b>: ${T.energyShort(r.energyMt)}, ${T.energy(r.energyMt)}`
      : `💥 <b>Impact!</b> A ${T.num(r.crater.finalM / 1000, 2)} km crater: ${T.energyShort(r.energyMt)}, ${T.energy(r.energyMt)}`);
    const parts = [];
    if (r.severeRadiusKm > 0) parts.push(`houses collapse out to <b>${T.distLabel(r.severeRadiusKm)}</b>`);
    if (r.glassRadiusKm > 0) parts.push(`windows break out to <b>${T.distLabel(r.glassRadiusKm)}</b>`);
    if (view.offsetKm > 0) parts.unshift(`The push moved the impact ${T.distLabel(view.offsetKm)} west`);
    cap.push((parts.length ? parts.join(' · ') : 'It burns up high in the sky: little damage on the ground') + '. Scroll down for details ↓');
    return cap;
  }

  function watchImpact() {
    if (!Globe.isReady() || Globe.isPlaying()) return;
    const view = Object.assign({ airburst: state.res.airburst, burstAltKm: state.res.burstAltitudeKm }, viewForMode());
    const hero = $('hero');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    hero.classList.add('playing');
    Globe.setShifted(false);
    setTimeout(() => {
      Globe.playImpact({
        view, angleDeg: state.angleDeg, captions: impactCaptions(view),
        onDone: () => setTimeout(() => { hero.classList.remove('playing'); $('globeCaption').classList.remove('show'); }, 6000)
      });
    }, window.scrollY > 50 ? 700 : 50);
  }

  function bindPageUI() {
    $('watchBtn').addEventListener('click', watchImpact);
    $('watchBtnHero').addEventListener('click', watchImpact);
    $('launchBtn').addEventListener('click', () => { state.mode = 'deflect'; syncSliders(); update(); watchImpact(); });
    $('resetViewBtn').addEventListener('click', () => { $('hero').classList.remove('playing'); Globe.setShifted(true); Globe.resetView(); });
    $('lightBtn').addEventListener('click', () => {
      const mode = Globe.setLighting(Globe.getLighting() === 'daylight' ? 'realtime' : 'daylight');
      $('lightBtn').textContent = mode === 'daylight' ? '☀' : '🌗';
      $('lightBtn').title = mode === 'daylight' ? 'Showing: daylight view. Click for the real sun right now.' : 'Showing: real sun right now. Click for daylight view.';
    });
    $('zoomIn').addEventListener('click', () => Globe.zoomBy(0.7));
    $('zoomOut').addEventListener('click', () => Globe.zoomBy(1.4));

    // Tabs on the impact cards
    document.querySelectorAll('.tab').forEach(t => t.addEventListener('click', () => {
      document.querySelectorAll('.tab').forEach(x => x.classList.toggle('active', x === t));
      document.querySelectorAll('.tab-panel').forEach(p => p.classList.toggle('hidden', p.dataset.panel !== t.dataset.tab));
    }));

    // Nav bar turns solid after leaving the globe; highlight the current step
    const nav = $('topnav');
    const onScroll = () => nav.classList.toggle('solid', window.scrollY > window.innerHeight * 0.6);
    window.addEventListener('scroll', onScroll, { passive: true }); onScroll();
    if ('IntersectionObserver' in window) {
      const links = document.querySelectorAll('#stepsNav a');
      const io = new IntersectionObserver(es => es.forEach(e => {
        if (e.isIntersecting) links.forEach(l => l.classList.toggle('active', l.dataset.sec === e.target.id));
      }), { rootMargin: '-45% 0px -50% 0px' });
      document.querySelectorAll('.step-section').forEach(s => io.observe(s));
      // Sections fade in as you scroll to them
      const rv = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); rv.unobserve(e.target); ImpactMap.invalidate(); } }), { threshold: 0.08 });
      document.querySelectorAll('.reveal').forEach(el => rv.observe(el));
    } else {
      document.querySelectorAll('.reveal').forEach(el => el.classList.add('in'));
    }
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  }

  // Go!
  document.addEventListener('DOMContentLoaded', () => { init(); animate(); });
})();
