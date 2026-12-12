/* =====================================================================
   map.js  —  THE MOUNTAIN HOUSE IMPACT MAP
   ---------------------------------------------------------------------
   Plain English: draws a real street map (using the free Leaflet
   library + map tiles from OpenStreetMap/CARTO) centered on Mountain
   House, then draws colored circles for each damage zone.
   If Leaflet can't load (no internet at all), it draws a simple
   diagram instead so the demo still works.
   ===================================================================== */

const ImpactMap = (function () {

  const MH = [37.7739, -121.5442];   // Mountain House, CA (lat, lon)
  let map = null, rings = null, useLeaflet = false, container = null;

  // Ring style for each zone (drawn biggest first so small ones sit on top)
  const ZONES = [
    { key: 'glass',   label: 'Window-shattering zone',          color: '#4cc9f0', dash: '6 6', fill: 0.06 },
    { key: 'thermal', label: 'Heat flash (2nd-degree burns)',   color: '#ffd166', dash: null,  fill: 0.10 },
    { key: 'severe',  label: 'Severe shockwave (houses collapse)', color: '#ff7b39', dash: null, fill: 0.18 },
    { key: 'crater',  label: 'Crater',                           color: '#ff2e4d', dash: null,  fill: 0.55 }
  ];

  // Free map tiles from Esri (no key needed). Satellite photos are the
  // default, with street and dark versions in the layer switcher.
  const ESRI = 'https://server.arcgisonline.com/ArcGIS/rest/services/';
  const esri = (path, extra = {}) => L.tileLayer(ESRI + path + '/MapServer/tile/{z}/{y}/{x}', Object.assign({ maxZoom: 19, maxNativeZoom: 18 }, extra));

  function init(id) {
    container = document.getElementById(id);
    if (window.L) {
      try {
        map = L.map(id, { zoomControl: true, scrollWheelZoom: false, zoomSnap: 0.25 }).setView(MH, 10);
        // A layer for place names that sits ABOVE the damage rings
        map.createPane('labels'); map.getPane('labels').style.zIndex = 450; map.getPane('labels').style.pointerEvents = 'none';

        const credit = 'Imagery &copy; Esri, Maxar, Earthstar Geographics, USDA, USGS';
        const satellite = L.layerGroup([
          esri('World_Imagery', { attribution: credit }),
          esri('Reference/World_Boundaries_and_Places', { pane: 'labels' })
        ]);
        const streets = esri('World_Street_Map', { attribution: 'Map &copy; Esri, HERE, Garmin, OpenStreetMap contributors' });
        const dark = L.layerGroup([
          esri('Canvas/World_Dark_Gray_Base', { attribution: 'Map &copy; Esri, HERE, Garmin, OpenStreetMap contributors', maxNativeZoom: 16 }),
          esri('Canvas/World_Dark_Gray_Reference', { pane: 'labels', maxNativeZoom: 16 })
        ]);
        satellite.addTo(map);
        L.control.layers({ 'Satellite': satellite, 'Streets': streets, 'Dark': dark }, null, { position: 'topright' }).addTo(map);
        watchTiles(satellite);

        rings = L.layerGroup().addTo(map);
        useLeaflet = true;
        return true;
      } catch (e) { useLeaflet = false; }
    }
    container.innerHTML = '<svg class="fallback-map" viewBox="0 0 600 420"></svg>';
    return false;
  }

  // If the satellite tiles can't load (blocked network), switch to
  // OpenStreetMap; if that fails too, show the offline diagram.
  function watchTiles(group) {
    let loaded = 0, failed = 0, switched = false;
    group.eachLayer(l => {
      l.on('tileload', () => { loaded++; });
      l.on('tileerror', () => { failed++; });
    });
    setTimeout(() => {
      if (switched || loaded > 0 || failed === 0) return;
      switched = true;
      map.removeLayer(group);
      const osm = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; OpenStreetMap contributors' }).addTo(map);
      let ok = 0, bad = 0;
      osm.on('tileload', () => ok++); osm.on('tileerror', () => bad++);
      setTimeout(() => { if (ok === 0 && bad > 0) showOfflineNote(); }, 6000);
    }, 7000);
  }
  function showOfflineNote() {
    const note = L.control({ position: 'bottomleft' });
    note.onAdd = () => { const d = L.DomUtil.create('div', 'map-offline'); d.textContent = 'Map pictures need internet. The damage rings are still correct.'; return d; };
    note.addTo(map);
  }

  // Move a point a distance (km) in a compass direction (degrees)
  function offset(latlng, km, bearingDeg) {
    const R = 6371, d = km / R, b = bearingDeg * Math.PI / 180;
    const lat1 = latlng[0] * Math.PI / 180, lon1 = latlng[1] * Math.PI / 180;
    const lat2 = Math.asin(Math.sin(lat1) * Math.cos(d) + Math.cos(lat1) * Math.sin(d) * Math.cos(b));
    const lon2 = lon1 + Math.atan2(Math.sin(b) * Math.sin(d) * Math.cos(lat1), Math.cos(d) - Math.sin(lat1) * Math.sin(lat2));
    return [lat2 * 180 / Math.PI, lon2 * 180 / Math.PI];
  }

  // view = { radii: {crater, severe, thermal, glass} in km, offsetKm, miss, note }
  function draw(view) {
    if (useLeaflet) drawLeaflet(view); else drawFallback(view);
  }

  function drawLeaflet(view) {
    rings.clearLayers();
    const home = L.circleMarker(MH, { radius: 6, color: '#fff', weight: 2, fillColor: '#00e5a0', fillOpacity: 1 })
      .bindTooltip('Mountain House', { permanent: true, direction: 'right', className: 'map-label' });
    rings.addLayer(home);

    if (view.miss || view.offsetKm > 2500) {
      map.setView(MH, 10);
      return;
    }
    // Impact moved west (toward the Pacific) when partly deflected
    const center = view.offsetKm > 0 ? offset(MH, view.offsetKm, 270) : MH;
    let biggest = 0;
    ZONES.forEach(z => {
      const rKm = view.radii[z.key];
      if (!rKm || rKm <= 0) return;
      biggest = Math.max(biggest, rKm);
      rings.addLayer(L.circle(center, {
        radius: rKm * 1000, color: z.color, weight: 3, dashArray: z.dash, opacity: 0.95,
        fillColor: z.color, fillOpacity: z.fill
      }).bindTooltip(`${z.label}: ${Translate.distLabel(rKm)} radius`));
    });
    rings.addLayer(L.circleMarker(center, { radius: 4, color: '#ff2e4d', fillOpacity: 1 })
      .bindTooltip(view.offsetKm > 0 ? 'New impact point' : 'Ground zero'));

    // Zoom to the most important zone: severe/heat/crater if any exist,
    // otherwise the window zone. (The huge window ring can extend past the edges.)
    const main = Math.max(view.radii.severe || 0, view.radii.thermal || 0, view.radii.crater || 0);
    const fitKm = Math.max(main > 0 ? main * 1.25 : biggest, 3);
    const bounds = L.latLng(center).toBounds(fitKm * 2000 * 1.1);
    if (view.offsetKm > 0) bounds.extend(MH);
    map.fitBounds(bounds, { animate: false, maxZoom: 13 });
  }

  // ---- Offline diagram (no Leaflet) ---------------------------------
  function drawFallback(view) {
    const svg = container.querySelector('svg');
    const W = 600, H = 420, cx = W / 2, cy = H / 2;
    const r = view.radii;
    const main = Math.max(r.thermal || 0, r.severe || 0, r.crater || 0);
    const fitKm = Math.max(main > 0 ? main * 1.25 : (r.glass || 0), 15);
    const scale = (Math.min(W, H) / 2 - 20) / (view.miss ? 40 : fitKm); // px per km
    const kmPerDegLon = 111.32 * Math.cos(MH[0] * Math.PI / 180);
    let out = `<rect width="${W}" height="${H}" fill="#0b1324"/>`;
    const ix = cx - (view.miss ? 0 : view.offsetKm) * scale;
    if (!view.miss && view.offsetKm <= 2500) {
      ZONES.forEach(z => {
        const rr = r[z.key]; if (!rr) return;
        out += `<circle cx="${ix}" cy="${cy}" r="${rr * scale}" fill="${z.color}" fill-opacity="${z.fill}" stroke="${z.color}" stroke-width="2" ${z.dash ? `stroke-dasharray="${z.dash}"` : ''}/>`;
      });
    }
    const used = [[cx, cy]];
    Translate.PLACES.forEach(p => {
      const x = cx + (p.lon - MH[1]) * kmPerDegLon * scale, y = cy - (p.lat - MH[0]) * 111.32 * scale;
      if (x < 0 || x > W || y < 0 || y > H) return;
      if (used.some(([ux, uy]) => Math.abs(ux - x) < 70 && Math.abs(uy - y) < 16)) return;
      used.push([x, y]);
      out += `<circle cx="${x}" cy="${y}" r="3" fill="#9fb3d1"/><text x="${x + 5}" y="${y - 5}" fill="#9fb3d1" font-size="11">${p.name}</text>`;
    });
    out += `<circle cx="${cx}" cy="${cy}" r="6" fill="#00e5a0" stroke="#fff" stroke-width="2"/><text x="${cx + 9}" y="${cy + 4}" fill="#fff" font-size="13" font-weight="700">Mountain House</text>`;
    out += `<text x="10" y="${H - 10}" fill="#6c7f9e" font-size="11">Offline diagram (map tiles unavailable) · scale: 10 km = ${Math.round(10 * scale)} px</text>`;
    svg.innerHTML = out;
  }

  function invalidate() { if (useLeaflet) map.invalidateSize(); }

  return { init, draw, invalidate, ZONES, isLeaflet: () => useLeaflet };
})();
