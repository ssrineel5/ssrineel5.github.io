/* =====================================================================
   globe.js  —  THE 3D EARTH (built with the free Three.js library)
   ---------------------------------------------------------------------
   Plain English: draws a realistic 3D Earth you can spin with your
   mouse or finger, with:
     • real NASA day and night images (city lights on the dark side),
     • the sun lighting the right half of Earth for the CURRENT time,
     • clouds, a glowing blue atmosphere, the Moon and thousands of stars,
     • satellites (low orbit, the ISS, and the geostationary ring),
     • today's real NASA asteroids circling at (squeezed) distances,
     • damage zones painted on the surface around Mountain House,
     • an impact animation: camera flies in, asteroid streaks down, BOOM.

   Distances are on a "log scale": every 10x farther in real life is
   only a few steps farther on screen. Otherwise the Moon would be
   60 Earths away and asteroids would be invisible specks.
   ===================================================================== */

const Globe = (function () {
  'use strict';

  const D2R = Math.PI / 180;
  const R_KM = 6371;
  const MOON_KM = 384400;
  const MH = { lat: 37.7739, lon: -121.5442 };

  let renderer, scene, camera, controls, container, labelLayer, captionEl, sunLight;
  let lightingMode = 'daylight';
  const patches = [];
  let earth, clouds, impactShell, mhMarker, mhPulse, flash, sunDir;
  let asteroidObjs = [], selectedId = null, onSelectCb = null, hoverEl;
  let leo = null, iss = null, moon = null;
  let labels = [];
  let anim = null;            // the impact animation currently playing
  let visible = true, ok = false;
  const clock = { last: performance.now() };

  // ---- helpers ------------------------------------------------------
  // Turn latitude/longitude into a 3D point on a sphere (matches the
  // way the Earth image wraps around the ball)
  function latLonToVec(lat, lon, r = 1) {
    const phi = (90 - lat) * D2R, theta = (lon + 180) * D2R;
    return new THREE.Vector3(-r * Math.sin(phi) * Math.cos(theta), r * Math.cos(phi), r * Math.sin(phi) * Math.sin(theta));
  }
  // Move a lat/lon point a distance (km) in a compass direction
  function destination(lat, lon, km, bearingDeg) {
    const d = km / R_KM, b = bearingDeg * D2R, la1 = lat * D2R, lo1 = lon * D2R;
    const la2 = Math.asin(Math.sin(la1) * Math.cos(d) + Math.cos(la1) * Math.sin(d) * Math.cos(b));
    const lo2 = lo1 + Math.atan2(Math.sin(b) * Math.sin(d) * Math.cos(la1), Math.cos(d) - Math.sin(la1) * Math.sin(la2));
    return { lat: la2 / D2R, lon: ((lo2 / D2R + 540) % 360) - 180 };
  }
  // Where the sun is directly overhead right now (good to ~1°)
  function subsolarPoint(date) {
    const start = Date.UTC(date.getUTCFullYear(), 0, 0);
    const dayOfYear = (date - start) / 86400000;
    const decl = -23.44 * Math.cos(2 * Math.PI / 365 * (dayOfYear + 10));
    const utcHours = date.getUTCHours() + date.getUTCMinutes() / 60;
    return { lat: decl, lon: -15 * (utcHours - 12) };
  }
  // Squeezed distance scale (in Earth radii on screen) for a distance in km
  function sceneRadius(km) {
    const ld = km / MOON_KM;
    return 2.4 + 3.2 * Math.log10(1 + 2 * ld);
  }
  function seeded(str) { // a repeatable random number generator from text
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return () => { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return ((h >>> 0) % 100000) / 100000; };
  }
  function glowTexture(inner = 'rgba(255,255,255,1)', outer = 'rgba(255,255,255,0)') {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d'), grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    grd.addColorStop(0, inner); grd.addColorStop(0.25, inner.replace(/[\d.]+\)$/, '0.6)')); grd.addColorStop(1, outer);
    g.fillStyle = grd; g.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  }
  function loadTex(dataUrl) {
    const t = new THREE.TextureLoader().load(dataUrl, () => { needsFrame = true; });
    t.anisotropy = 16;
    return t;
  }
  let needsFrame = true;

  // ================= SET UP THE SCENE =================
  function init(containerId, opts = {}) {
    container = document.getElementById(containerId);
    captionEl = opts.captionEl || null;
    if (!window.THREE || !hasWebGL()) { container.classList.add('no-webgl'); return false; }

    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    container.appendChild(renderer.domElement);

    labelLayer = document.createElement('div'); labelLayer.className = 'globe-labels'; container.appendChild(labelLayer);
    hoverEl = document.createElement('div'); hoverEl.className = 'globe-hover hidden'; container.appendChild(hoverEl);

    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(40, container.clientWidth / container.clientHeight, 0.001, 3000);
    const startDir = latLonToVec(MH.lat + 8, MH.lon - 25).normalize();
    camera.position.copy(startDir.multiplyScalar(window.innerWidth < 700 ? 6.2 : 4.4));

    controls = new THREE.OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true; controls.dampingFactor = 0.07;
    controls.enablePan = false;
    controls.minDistance = 1.03; controls.maxDistance = 25;
    // Mouse-wheel zoom is OFF so scrolling the page still works. Zoom with
    // the ＋/－ buttons, or pinch on a Mac trackpad (which sends Ctrl+wheel).
    controls.enableZoom = false;
    controls.rotateSpeed = 0.5; controls.zoomSpeed = 0.8;
    controls.autoRotate = !prefersReducedMotion(); controls.autoRotateSpeed = 0.35;
    controls.addEventListener('start', () => { controls.autoRotate = false; });
    controls.addEventListener('change', () => { needsFrame = true; });

    // Sun direction: "daylight view" (Mountain House in afternoon sun) by
    // default, or the REAL sun for the current date and time.
    sunDir = new THREE.Vector3();
    sunLight = new THREE.DirectionalLight(0xffffff, 1.3); scene.add(sunLight);
    setLighting(lightingMode);
    scene.add(new THREE.AmbientLight(0x404a60, 0.6));

    buildStars();
    buildEarth();
    buildMoon();
    buildSatellites();
    buildMountainHouse();
    buildImpactShell();

    renderer.domElement.addEventListener('wheel', e => {
      if (!(e.ctrlKey || e.metaKey)) return;     // normal scroll → scroll the page
      e.preventDefault();
      zoomBy(Math.exp(e.deltaY * 0.01));
    }, { passive: false });
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('click', onClick);
    renderer.domElement.addEventListener('pointerleave', () => hoverEl.classList.add('hidden'));
    window.addEventListener('resize', onResize);

    // Only draw while the globe is on screen (saves battery)
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(es => { visible = es[0].isIntersecting; }, { threshold: 0.02 }).observe(container);
    }
    ok = true;
    shifted = true; applyViewShift();
    requestAnimationFrame(loop);
    return true;
  }

  function setLighting(mode) {
    lightingMode = mode;
    if (mode === 'realtime') {
      const ss = subsolarPoint(new Date());
      sunDir.copy(latLonToVec(ss.lat, ss.lon).normalize());
    } else {
      // Sun high in the sky, a little south-west of Mountain House (about 2 pm)
      sunDir.copy(latLonToVec(MH.lat - 22, MH.lon - 28).normalize());
    }
    if (sunLight) sunLight.position.copy(sunDir.clone().multiplyScalar(50));
    needsFrame = true;
    return mode;
  }

  // ================= SHARP SATELLITE PHOTOS NEAR MOUNTAIN HOUSE =================
  // The whole-Earth photo is only ~10 km per pixel, so zooming in looks blurry.
  // When online, we download map "tiles" from Esri's free World Imagery service
  // (the same photos as the street map) and lay them on the globe like a decal.
  const TILE_URL = (z, x, y) => `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${z}/${y}/${x}`;
  const tileX = (lon, n) => (lon + 180) / 360 * n;
  const tileY = (lat, n) => { const r = lat * D2R; return (1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * n; };
  const tileLon = (x, n) => x / n * 360 - 180;
  const tileLat = (y, n) => Math.atan(Math.sinh(Math.PI * (1 - 2 * y / n))) / D2R;

  function loadImage(url, ms = 9000) {
    return new Promise(resolve => {
      const img = new Image(); img.crossOrigin = 'anonymous';
      const t = setTimeout(() => resolve(null), ms);
      img.onload = () => { clearTimeout(t); resolve(img); };
      img.onerror = () => { clearTimeout(t); resolve(null); };
      img.src = url;
    });
  }

  async function addImageryPatch(z, lonMin, lonMax, latMin, latMax, radius, order) {
    const n = Math.pow(2, z);
    const x0 = Math.floor(tileX(lonMin, n)), x1 = Math.floor(tileX(lonMax, n));
    const y0 = Math.floor(tileY(latMax, n)), y1 = Math.floor(tileY(latMin, n));
    const cols = x1 - x0 + 1, rows = y1 - y0 + 1;
    const canvas = document.createElement('canvas'); canvas.width = cols * 256; canvas.height = rows * 256;
    const g = canvas.getContext('2d');
    const jobs = [];
    for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) {
      jobs.push(loadImage(TILE_URL(z, x, y)).then(img => { if (img) g.drawImage(img, (x - x0) * 256, (y - y0) * 256); return !!img; }));
    }
    const ok = (await Promise.all(jobs)).filter(Boolean).length;
    if (ok < jobs.length * 0.6) return false;                 // offline or blocked: keep the normal globe
    try { g.getImageData(0, 0, 1, 1); } catch (e) { return false; } // browser refused the photos for 3D use

    // Build a curved patch of the sphere that exactly covers those tiles
    const L0 = tileLon(x0, n), L1 = tileLon(x1 + 1, n), A0 = tileLat(y1 + 1, n), A1 = tileLat(y0, n);
    const seg = 96, pos = [], uv = [], idx = [];
    for (let j = 0; j <= seg; j++) {
      const lat = A0 + (A1 - A0) * j / seg;
      const v = 1 - (tileY(lat, n) - y0) / rows;
      for (let i = 0; i <= seg; i++) {
        const lon = L0 + (L1 - L0) * i / seg;
        const p = latLonToVec(lat, lon, radius);
        pos.push(p.x, p.y, p.z); uv.push(i / seg, v);
      }
    }
    for (let j = 0; j < seg; j++) for (let i = 0; i < seg; i++) {
      const a = j * (seg + 1) + i, b = a + 1, c = a + seg + 1, d = c + 1;
      idx.push(a, b, c, b, d, c);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx); geo.computeVertexNormals();
    const tex = new THREE.CanvasTexture(canvas);
    tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    const mesh = new THREE.Mesh(geo, new THREE.ShaderMaterial({
      uniforms: { map: { value: tex }, sunDir: { value: sunDir } },
      vertexShader: `varying vec2 vUv; varying vec3 vN;
        void main(){ vUv = uv; vN = normalize(mat3(modelMatrix) * position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
      fragmentShader: `uniform sampler2D map; uniform vec3 sunDir; varying vec2 vUv; varying vec3 vN;
        void main(){
          vec4 t = texture2D(map, vUv);
          float d = dot(normalize(vN), sunDir);
          vec3 col = t.rgb * mix(0.04, 0.05 + 1.05 * max(d, 0.0), smoothstep(-0.10, 0.20, d));   // same lighting as the globe
          float edge = smoothstep(0.0, 0.06, min(min(vUv.x, 1.0 - vUv.x), min(vUv.y, 1.0 - vUv.y)));
          gl_FragColor = vec4(col, t.a * edge);
        }`,
      transparent: true, depthWrite: false, side: THREE.DoubleSide
    }));
    mesh.renderOrder = order;
    scene.add(mesh); patches.push(mesh);
    needsFrame = true;
    return true;
  }

  async function loadImagery() {
    if (!ok) return false;
    // 1) the whole West Coast, ~1.2 km per pixel   2) around Mountain House, ~150 m per pixel
    const a = await addImageryPatch(7, -129.5, -112.5, 31, 44.5, 1.0003, 1);
    const b = a ? await addImageryPatch(10, -122.55, -120.55, 37.15, 38.4, 1.0005, 2) : false;
    return a || b;
  }

  function hasWebGL() {
    try { const c = document.createElement('canvas'); return !!(c.getContext('webgl') || c.getContext('experimental-webgl')); }
    catch (e) { return false; }
  }
  function prefersReducedMotion() {
    return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  // ---- stars + Milky Way --------------------------------------------
  function buildStars() {
    const sky = new THREE.Mesh(
      new THREE.SphereGeometry(1000, 64, 32),
      new THREE.MeshBasicMaterial({ map: loadTex(EARTH_TEXTURES.sky), side: THREE.BackSide, color: 0x8a8a8a, depthWrite: false })
    );
    scene.add(sky);
    // 3 layers of stars: many faint, some medium, a few bright
    const rnd = seeded('stars');
    [[4500, 1.1, 0.55], [900, 1.8, 0.8], [140, 2.8, 1.0]].forEach(([n, size, bright]) => {
      const pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) {
        const u = rnd() * 2 - 1, th = rnd() * Math.PI * 2, r = 800, s = Math.sqrt(1 - u * u);
        pos.set([r * s * Math.cos(th), r * u, r * s * Math.sin(th)], i * 3);
        const t = rnd(); // star color temperature: blue-white → white → yellow-orange
        const c = t < 0.15 ? [0.7, 0.8, 1] : t < 0.75 ? [1, 1, 1] : t < 0.93 ? [1, 0.93, 0.78] : [1, 0.75, 0.55];
        const k = bright * (0.5 + rnd() * 0.5);
        col.set([c[0] * k, c[1] * k, c[2] * k], i * 3);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      g.setAttribute('color', new THREE.BufferAttribute(col, 3));
      scene.add(new THREE.Points(g, new THREE.PointsMaterial({ size, sizeAttenuation: false, vertexColors: true, depthWrite: false })));
    });
  }

  // ---- Earth with day/night shader ----------------------------------
  function buildEarth() {
    const geo = new THREE.SphereGeometry(1, 128, 64);
    const mat = new THREE.ShaderMaterial({
      uniforms: {
        dayTex: { value: loadTex(EARTH_TEXTURES.day) },
        nightTex: { value: loadTex(EARTH_TEXTURES.night) },
        waterTex: { value: loadTex(EARTH_TEXTURES.water) },
        sunDir: { value: sunDir }
      },
      vertexShader: `
        varying vec2 vUv; varying vec3 vN; varying vec3 vW;
        void main() {
          vUv = uv;
          vN = normalize(mat3(modelMatrix) * normal);
          vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz;
          gl_Position = projectionMatrix * viewMatrix * w;
        }`,
      fragmentShader: `
        uniform sampler2D dayTex, nightTex, waterTex; uniform vec3 sunDir;
        varying vec2 vUv; varying vec3 vN; varying vec3 vW;
        void main() {
          vec3 n = normalize(vN);
          float d = dot(n, sunDir);
          float dayMix = smoothstep(-0.10, 0.20, d);
          vec3 day = texture2D(dayTex, vUv).rgb;
          vec3 night = texture2D(nightTex, vUv).rgb;
          vec3 viewDir = normalize(cameraPosition - vW);
          vec3 lit = day * (0.05 + 1.05 * max(d, 0.0));
          float water = texture2D(waterTex, vUv).r;
          vec3 h = normalize(sunDir + viewDir);
          lit += vec3(1.0, 0.92, 0.8) * pow(max(dot(n, h), 0.0), 45.0) * water * 0.55 * step(0.0, d);
          vec3 lights = night * vec3(1.0, 0.82, 0.55) * 1.6;
          vec3 col = mix(lights + day * 0.10, lit, dayMix);
          // a thin orange band at sunset/sunrise
          col += vec3(1.0, 0.45, 0.15) * 0.08 * (1.0 - abs(d) * 6.0) * step(abs(d), 0.16);
          float rim = 1.0 - max(dot(n, viewDir), 0.0);
          col += vec3(0.30, 0.60, 1.0) * pow(rim, 3.0) * 0.7 * clamp(d + 0.35, 0.0, 1.0);
          gl_FragColor = vec4(col, 1.0);
        }`
    });
    earth = new THREE.Mesh(geo, mat);
    scene.add(earth);

    // Clouds (a slightly bigger see-through ball that slowly drifts)
    clouds = new THREE.Mesh(new THREE.SphereGeometry(1.006, 96, 48), new THREE.ShaderMaterial({
      uniforms: { cloudTex: { value: loadTex(EARTH_TEXTURES.clouds) }, sunDir: { value: sunDir }, fade: { value: 1 } },
      vertexShader: `varying vec2 vUv; varying vec3 vN;
        void main(){ vUv = uv; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
      fragmentShader: `uniform sampler2D cloudTex; uniform vec3 sunDir; uniform float fade; varying vec2 vUv; varying vec3 vN;
        void main(){ float a = texture2D(cloudTex, vUv).r; float d = dot(normalize(vN), sunDir);
          float light = 0.04 + 0.96 * smoothstep(-0.15, 0.35, d);
          gl_FragColor = vec4(vec3(light), a * 0.85 * fade); }`,
      transparent: true, depthWrite: false
    }));
    clouds.renderOrder = 6;
    scene.add(clouds);

    // Atmosphere glow (a bigger ball, lit from behind)
    const atmo = new THREE.Mesh(new THREE.SphereGeometry(1.06, 96, 48), new THREE.ShaderMaterial({
      uniforms: { sunDir: { value: sunDir } },
      vertexShader: `varying vec3 vN; varying vec3 vNW;
        void main(){ vN = normalize(normalMatrix * normal); vNW = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
      fragmentShader: `uniform vec3 sunDir; varying vec3 vN; varying vec3 vNW;
        void main(){ float i = pow(max(0.0, 0.66 - dot(vN, vec3(0.0,0.0,1.0))), 2.6);
          float sun = clamp(dot(vNW, sunDir) + 0.45, 0.12, 1.0);
          gl_FragColor = vec4(vec3(0.30, 0.60, 1.0) * i * 1.5 * sun, 1.0); }`,
      side: THREE.BackSide, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false
    }));
    scene.add(atmo);
  }

  // ---- Moon (cratered texture drawn with code) -----------------------
  function buildMoon() {
    const c = document.createElement('canvas'); c.width = 512; c.height = 256;
    const g = c.getContext('2d'), rnd = seeded('moon');
    g.fillStyle = '#9a9a96'; g.fillRect(0, 0, 512, 256);
    for (let i = 0; i < 14; i++) { g.fillStyle = `rgba(60,60,62,${0.25 + rnd() * 0.3})`; g.beginPath(); g.ellipse(rnd() * 512, 50 + rnd() * 150, 20 + rnd() * 60, 12 + rnd() * 35, 0, 0, 7); g.fill(); }
    for (let i = 0; i < 350; i++) { const r = 1 + rnd() * rnd() * 10, x = rnd() * 512, y = rnd() * 256; g.strokeStyle = `rgba(40,40,40,${0.2 + rnd() * 0.3})`; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); g.fillStyle = 'rgba(200,200,195,0.15)'; g.beginPath(); g.arc(x + r * 0.3, y + r * 0.3, r * 0.6, 0, 7); g.fill(); }
    moon = new THREE.Mesh(new THREE.SphereGeometry(0.27, 48, 24), new THREE.MeshStandardMaterial({ map: new THREE.CanvasTexture(c), roughness: 1, metalness: 0, emissive: 0x4a4a4a }));
    const mr = sceneRadius(MOON_KM);
    moon.position.set(-mr * 0.8, 0.5, -mr * 0.6);
    scene.add(moon);
    addLabel('Moon', () => moon.position, 'label-dim');
    // Faint Moon orbit circle
    scene.add(ringLine(mr, 0x8ea0c2, 0.12, new THREE.Vector3(0.06, 1, 0.1).normalize()));
  }

  function ringLine(radius, color, opacity, axis) {
    const pts = [];
    for (let i = 0; i <= 256; i++) { const t = i / 256 * Math.PI * 2; pts.push(new THREE.Vector3(Math.cos(t) * radius, 0, Math.sin(t) * radius)); }
    const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),
      new THREE.LineBasicMaterial({ color, transparent: true, opacity, depthWrite: false }));
    if (axis) line.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), axis);
    return line;
  }

  // ---- Satellites ----------------------------------------------------
  function buildSatellites() {
    const rnd = seeded('sats');
    // Low Earth orbit: ~180 satellites, 400–1,200 km up, many tilts
    const n = 180;
    const sats = [];
    for (let i = 0; i < n; i++) {
      const alt = 400 + rnd() * 800;
      const shell = rnd() < 0.5 ? 53 : rnd() < 0.5 ? 97 : rnd() * 90; // common tilts (Starlink 53°, polar ~97°)
      sats.push({ r: 1 + alt / R_KM, inc: shell * D2R, raan: rnd() * Math.PI * 2, u: rnd() * Math.PI * 2, w: (2 * Math.PI) / (30 + alt / 40) });
    }
    const pos = new Float32Array(n * 3);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    leo = { sats, pos, g, points: new THREE.Points(g, new THREE.PointsMaterial({ color: 0xdfe9ff, size: 2.0, sizeAttenuation: false, transparent: true, opacity: 0.85 })) };
    scene.add(leo.points);

    // The International Space Station: 51.6° tilt, ~420 km up
    iss = { r: 1 + 420 / R_KM, inc: 51.6 * D2R, raan: 1.1, u: 0, w: 2 * Math.PI / 36,
      mesh: new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture('rgba(120,255,200,1)', 'rgba(120,255,200,0)'), depthWrite: false, blending: THREE.AdditiveBlending })) };
    iss.mesh.scale.setScalar(0.05);
    scene.add(iss.mesh);
    addLabel('ISS', () => iss.mesh.position, 'label-iss');

    // Geostationary ring: 35,786 km up, above the equator. These stay over
    // the same spot on Earth, so they don't move in our view.
    const geoR = sceneRadius(42164);
    const gp = [];
    for (let i = 0; i < 70; i++) { const t = rnd() * Math.PI * 2; gp.push(Math.cos(t) * geoR, (rnd() - 0.5) * 0.01, Math.sin(t) * geoR); }
    const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(gp, 3));
    scene.add(new THREE.Points(gg, new THREE.PointsMaterial({ color: 0x9fd8ff, size: 2.2, sizeAttenuation: false, transparent: true, opacity: 0.7 })));
    scene.add(ringLine(geoR, 0x4cc9f0, 0.10));
    addLabel('Geostationary satellites', () => new THREE.Vector3(-geoR * 0.71, 0.02, geoR * 0.71), 'label-dim');
  }
  function orbitPos(o, out) {
    const x = Math.cos(o.u) * o.r, z = Math.sin(o.u) * o.r;
    // tilt by inclination, then rotate around the pole by raan
    const y1 = z * Math.sin(o.inc), z1 = z * Math.cos(o.inc);
    out.set(x * Math.cos(o.raan) + z1 * Math.sin(o.raan), y1, -x * Math.sin(o.raan) + z1 * Math.cos(o.raan));
    return out;
  }

  // ---- Mountain House marker -----------------------------------------
  function buildMountainHouse() {
    const p = latLonToVec(MH.lat, MH.lon, 1.0015);
    mhMarker = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 8), new THREE.MeshBasicMaterial({ color: 0x00e5a0 }));
    mhMarker.position.copy(p);
    scene.add(mhMarker);
    mhPulse = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture('rgba(0,229,160,1)', 'rgba(0,229,160,0)'), depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, transparent: true }));
    mhPulse.position.copy(p);
    scene.add(mhPulse);
    addLabel('Mountain House', () => mhMarker.position, 'label-mh', true);
  }

  // ---- Damage zones painted on the surface (one shader, very fast) ---
  function buildImpactShell() {
    impactShell = new THREE.Mesh(new THREE.SphereGeometry(1.0012, 256, 128), new THREE.ShaderMaterial({
      uniforms: {
        center: { value: latLonToVec(MH.lat, MH.lon).normalize() },
        radii: { value: new THREE.Vector4(0, 0, 0, 0) },   // crater, severe, thermal, glass (radians)
        progress: { value: 0 }, shock: { value: 0 }
      },
      vertexShader: `varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
      fragmentShader: `
        precision highp float;
        uniform vec3 center; uniform vec4 radii; uniform float progress; uniform float shock;
        varying vec3 vP;
        float edge(float a, float r) { float w = max(r * 0.035, 0.00025); return r > 0.0 ? 1.0 - smoothstep(0.0, w, abs(a - r)) : 0.0; }
        void main(){
          float chord = distance(normalize(vP), center);
          float a = 2.0 * asin(min(1.0, chord * 0.5));        // angle from ground zero (radians)
          vec4 r = radii * progress;
          vec3 col = vec3(0.0); float alpha = 0.0;
          if (a < r.w) { col = vec3(0.30, 0.79, 0.94); alpha = 0.08; }
          if (a < r.z) { col = vec3(1.00, 0.82, 0.40); alpha = 0.16; }
          if (a < r.y) { col = vec3(1.00, 0.48, 0.22); alpha = 0.26; }
          if (a < r.x) { col = vec3(1.00, 0.18, 0.30); alpha = 0.80; }
          float e1 = edge(a, r.w), e2 = edge(a, r.z), e3 = edge(a, r.y), e4 = edge(a, r.x);
          vec3 ec = vec3(0.30,0.79,0.94) * e1 + vec3(1.0,0.82,0.4) * e2 + vec3(1.0,0.48,0.22) * e3 + vec3(1.0,0.3,0.4) * e4;
          float e = max(max(e1, e2), max(e3, e4));
          float s = shock > 0.0 ? (1.0 - smoothstep(0.0, max(shock * 0.06, 0.0004), abs(a - shock))) * 0.9 : 0.0;
          col = mix(col, ec / max(e, 0.001), e) + vec3(1.0) * s;
          alpha = max(alpha, max(e * 0.95, s));
          if (alpha < 0.01) discard;
          gl_FragColor = vec4(col, alpha);
        }`,
      transparent: true, depthWrite: false
    }));
    impactShell.visible = false;
    impactShell.renderOrder = 5;
    scene.add(impactShell);

    flash = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture('rgba(255,240,200,1)', 'rgba(255,120,40,0)'), depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, transparent: true, opacity: 0 }));
    flash.renderOrder = 10;
    scene.add(flash);
  }

  // ================= ASTEROIDS =================
  function makeRock(seedStr) {
    const geo = new THREE.IcosahedronGeometry(1, 2);
    const p = geo.attributes.position, rnd = seeded(seedStr), v = new THREE.Vector3();
    const bumps = Array.from({ length: 6 }, () => new THREE.Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize());
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).normalize();
      let k = 1;
      bumps.forEach((b, j) => { k += (j % 2 ? -0.12 : 0.16) * Math.pow(Math.max(0, v.dot(b)), 3); });
      v.multiplyScalar(k * (0.9 + rnd() * 0.12));
      p.setXYZ(i, v.x, v.y * 0.85, v.z);
    }
    geo.computeVertexNormals();
    return geo;
  }

  let astGlowTex = null;
  function setAsteroids(list, onSelect) {
    if (!ok) return;
    onSelectCb = onSelect;
    asteroidObjs.forEach(o => { scene.remove(o.mesh); scene.remove(o.orbit); scene.remove(o.glow); });
    asteroidObjs = [];
    list.slice(0, 40).forEach((a, i) => {
      const rnd = seeded(String(a.id));
      const avg = (a.diameterMinM + a.diameterMaxM) / 2;
      const r = a.missKm ? sceneRadius(a.missKm) : 3.4 + (i % 8) * 0.55;
      const axis = new THREE.Vector3(rnd() - 0.5, 1.4 + rnd(), rnd() - 0.5).normalize();
      const size = Math.min(0.12, 0.03 + 0.032 * Math.log10(Math.max(avg, 5) / 5));
      const mat = new THREE.MeshStandardMaterial({ color: a.hazardous ? 0xb07a68 : 0x8f8679, roughness: 0.95, metalness: 0.05, flatShading: true,
        emissive: a.hazardous ? 0x3a0d06 : 0x000000 });
      const mesh = new THREE.Mesh(makeRock(String(a.id)), mat);
      mesh.scale.setScalar(size);
      const orbit = ringLine(r, a.hazardous ? 0xff7b39 : 0x8ea0c2, 0.07, axis);
      const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: astGlowTex || (astGlowTex = glowTexture('rgba(255,150,80,0.9)', 'rgba(255,90,30,0)')),
        depthWrite: false, blending: THREE.AdditiveBlending, transparent: true, opacity: a.hazardous ? 0.9 : 0.6 }));
      glow.scale.setScalar(size * 7);
      scene.add(orbit); scene.add(mesh); scene.add(glow);
      asteroidObjs.push({ data: a, mesh, orbit, glow, r, axis, size,
        q: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), axis),
        u: rnd() * Math.PI * 2, w: 0.012 + Math.min(a.velocityKms, 40) * 0.0025, spin: new THREE.Vector3(rnd(), rnd(), rnd()).multiplyScalar(0.8) });
    });
    highlight(selectedId);
  }

  function highlight(id) {
    selectedId = id;
    asteroidObjs.forEach(o => {
      const sel = o.data.id === id;
      o.orbit.material.opacity = sel ? 0.55 : 0.07;
      o.orbit.material.color.set(sel ? 0x00e5a0 : (o.data.hazardous ? 0xff7b39 : 0x8ea0c2));
      o.mesh.material.emissive.set(sel ? 0x0b5a40 : (o.data.hazardous ? 0x3a0d06 : 0x000000));
      o.mesh.scale.setScalar(o.size * (sel ? 1.6 : 1));
    });
    const sel = asteroidObjs.find(o => o.data.id === id);
    setSelectedLabel(sel);
  }

  let selLabel = null;
  function setSelectedLabel(o) {
    if (selLabel) { selLabel.el.remove(); labels = labels.filter(l => l !== selLabel); selLabel = null; }
    if (o) selLabel = addLabel('▸ ' + o.data.name, () => o.mesh.position, 'label-sel');
  }

  // ---- hover + click on asteroids (nearest one on screen) ------------
  function pickAt(clientX, clientY) {
    const rect = renderer.domElement.getBoundingClientRect();
    let best = null, bestD = 18;
    const v = new THREE.Vector3();
    asteroidObjs.forEach(o => {
      v.copy(o.mesh.position).project(camera);
      if (v.z > 1) return;
      const x = (v.x + 1) / 2 * rect.width + rect.left, y = (1 - v.y) / 2 * rect.height + rect.top;
      const d = Math.hypot(x - clientX, y - clientY);
      if (d < bestD && !hiddenByEarth(o.mesh.position)) { bestD = d; best = o; }
    });
    return best;
  }
  function onPointerMove(e) {
    if (anim) return;
    const o = pickAt(e.clientX, e.clientY);
    renderer.domElement.style.cursor = o ? 'pointer' : 'grab';
    if (!o) { hoverEl.classList.add('hidden'); return; }
    const a = o.data, avg = (a.diameterMinM + a.diameterMaxM) / 2;
    const rect = container.getBoundingClientRect();
    hoverEl.innerHTML = `<b>${escapeHtml(a.name)}</b>${a.hazardous ? ' <span class="badge">HAZARDOUS</span>' : ''}<br>
      ≈ ${Math.round(avg).toLocaleString('en-US')} m · ${a.velocityKms.toFixed(1)} km/s<br>
      <span class="muted">${a.impacted ? 'Past impact: ' + escapeHtml(a.approachDate) : escapeHtml(Translate.flyby(a.missKm))}</span><br><i>Click to simulate</i>`;
    hoverEl.style.left = (e.clientX - rect.left + 14) + 'px';
    hoverEl.style.top = (e.clientY - rect.top + 14) + 'px';
    hoverEl.classList.remove('hidden');
  }
  function onClick(e) {
    const o = pickAt(e.clientX, e.clientY);
    if (o && onSelectCb) onSelectCb(o.data);
  }
  function escapeHtml(s) { return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }

  // ---- HTML labels that follow 3D points -----------------------------
  function addLabel(text, getPos, cls, surface) {
    const el = document.createElement('div');
    el.className = 'globe-label ' + (cls || '');
    el.textContent = text;
    labelLayer.appendChild(el);
    const l = { el, getPos, surface };
    labels.push(l);
    return l;
  }
  const _v = new THREE.Vector3(), _c = new THREE.Vector3(), _d = new THREE.Vector3();
  function hiddenByEarth(p) {
    // Is the straight line from the camera to p blocked by the Earth ball?
    _c.copy(camera.position);
    const d = _d.copy(p).sub(_c); const len = d.length(); d.divideScalar(len);
    const b = _c.dot(d), cc = _c.lengthSq() - 1.0;
    const disc = b * b - cc;
    if (disc < 0) return false;
    const t = -b - Math.sqrt(disc);
    return t > 0 && t < len - 0.002;
  }
  function updateLabels() {
    const w = container.clientWidth, h = container.clientHeight;
    labels.forEach(l => {
      const p = l.getPos();
      const v = _v.copy(p).project(camera);
      const behind = v.z > 1 || (l.surface ? p.clone().normalize().dot(camera.position.clone().sub(p).normalize()) < 0.05 : hiddenByEarth(p));
      if (behind) { l.el.style.display = 'none'; return; }
      l.el.style.display = 'block';
      l.el.style.transform = `translate(${((v.x + 1) / 2 * w).toFixed(1)}px, ${((1 - v.y) / 2 * h).toFixed(1)}px)`;
    });
  }

  // ================= DAMAGE ZONES + IMPACT ANIMATION =================
  let currentView = null;
  // view = { radii: {crater, severe, thermal, glass} km, offsetKm, miss, burstAltKm, airburst }
  function showZones(view, progress = 1) {
    if (!ok) return;
    currentView = view;
    const u = impactShell.material.uniforms;
    if (view.miss) { impactShell.visible = false; return; }
    const c = view.offsetKm > 0 ? destination(MH.lat, MH.lon, view.offsetKm, 270) : MH;
    u.center.value.copy(latLonToVec(c.lat, c.lon).normalize());
    const r = view.radii;
    u.radii.value.set(r.crater / R_KM, r.severe / R_KM, r.thermal / R_KM, r.glass / R_KM);
    u.progress.value = progress;
    impactShell.visible = true;
    needsFrame = true;
  }

  // Fly the camera to look down on a spot from a given height (in Earth radii)
  function flyTo(dir, height, ms) {
    const from = camera.position.clone();
    const to = dir.clone().normalize().add(new THREE.Vector3(0, 0.12, 0).multiplyScalar(Math.min(height, 1))).normalize().multiplyScalar(1 + height);
    return { from, to, ms };
  }
  function ease(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }

  // The movie: camera → asteroid streak → flash → rings spread
  // opts = { view, caption: [..steps], onDone }
  function playImpact(opts) {
    if (!ok) { if (opts.onDone) opts.onDone(); return; }
    const view = opts.view;
    controls.autoRotate = false;
    const target = view.offsetKm > 0 ? destination(MH.lat, MH.lon, view.offsetKm, 270) : MH;
    const tDir = latLonToVec(target.lat, target.lon).normalize();
    const r = view.radii;
    const main = Math.max(r.severe, r.thermal, r.crater);
    const fitKm = main > 0 ? main * 1.3 : Math.max(r.glass, 30);
    const minH = patches.length > 1 && !view.offsetKm ? 0.045 : patches.length ? 0.12 : 0.28;
    const height = view.miss ? 3.2 : Math.min(2.6, Math.max(minH, (fitKm / R_KM) * 4));
    showZones(view, 0);
    if (view.miss) impactShell.visible = false;

    // Asteroid starts high above, coming in at the entry angle
    const side = new THREE.Vector3().crossVectors(tDir, new THREE.Vector3(0, 1, 0)).normalize();
    const angle = (opts.angleDeg || 45) * D2R;
    const approach = side.clone().multiplyScalar(Math.cos(angle)).add(tDir.clone().multiplyScalar(Math.sin(angle))).normalize();
    const burstR = 1 + (view.airburst ? Math.max(view.burstAltKm, 0) / R_KM : 0);
    const endPoint = tDir.clone().multiplyScalar(view.miss ? 1 : burstR);
    const startDist = Math.max(height * 2.2, 0.6);
    const start = endPoint.clone().add(approach.clone().multiplyScalar(startDist));
    let missEnd = null;
    if (view.miss) { // passes by Earth instead
      const passPoint = tDir.clone().multiplyScalar(1.35);
      start.copy(passPoint.clone().add(side.clone().multiplyScalar(-4)).add(tDir.clone().multiplyScalar(0.8)));
      missEnd = passPoint.clone().add(side.clone().multiplyScalar(4)).add(tDir.clone().multiplyScalar(0.8));
    }

    // it glows orange-hot from friction with the air
    const rock = new THREE.Mesh(makeRock('impactor'), new THREE.MeshStandardMaterial({ color: 0x8f8679, flatShading: true, roughness: 1, emissive: 0x9a3a0a }));
    rock.scale.setScalar(Math.max(0.004, height * 0.014));
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture('rgba(255,170,80,1)', 'rgba(255,80,20,0)'), depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, transparent: true }));
    glow.scale.setScalar(rock.scale.x * 14);
    const trailN = 60, trailPos = new Float32Array(trailN * 3);
    const trailGeo = new THREE.BufferGeometry(); trailGeo.setAttribute('position', new THREE.BufferAttribute(trailPos, 3));
    const trail = new THREE.Line(trailGeo, new THREE.LineBasicMaterial({ color: 0xffa050, transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending }));
    scene.add(rock); scene.add(glow); scene.add(trail);

    asteroidObjs.forEach(o => { o.mesh.visible = o.glow.visible = o.orbit.visible = false; });
    if (selLabel) selLabel.el.style.visibility = 'hidden';
    const fast = prefersReducedMotion();
    anim = {
      t0: performance.now(), stage: 'fly',
      cam: flyTo(view.miss ? tDir.clone().add(side.clone().multiplyScalar(0.0)) : tDir, height, fast ? 300 : 1800),
      fallMs: fast ? 300 : (view.miss ? 3200 : 1700), boomMs: fast ? 300 : 2600,
      start, endPoint, missEnd, rock, glow, trail, trailPos, trailN, view, opts
    };
    for (let i = 0; i < trailN; i++) trailPos.set([start.x, start.y, start.z], i * 3);
    rock.visible = glow.visible = trail.visible = false;
    caption(opts.captions && opts.captions[0]);
  }

  function caption(text) {
    if (!captionEl) return;
    if (!text) { captionEl.classList.remove('show'); return; }
    captionEl.innerHTML = text; captionEl.classList.add('show');
  }

  function stepAnimation(now) {
    const a = anim; if (!a) return;
    const el = now - a.t0;
    if (a.stage === 'fly') {
      const t = Math.min(1, el / a.cam.ms);
      camera.position.lerpVectors(a.cam.from, a.cam.to, ease(t));
      // keep the camera on a curved path outside the Earth
      const minR = 1 + (a.cam.to.length() - 1) * 0.6;
      if (camera.position.length() < minR) camera.position.setLength(minR);
      if (t >= 1) { a.stage = 'fall'; a.t0 = now; a.rock.visible = a.glow.visible = a.trail.visible = true; caption(a.opts.captions && a.opts.captions[1]); }
    } else if (a.stage === 'fall') {
      const t = Math.min(1, el / a.fallMs);
      const p = a.missEnd ? new THREE.Vector3().lerpVectors(a.start, a.missEnd, t) : new THREE.Vector3().lerpVectors(a.start, a.endPoint, t * t);
      a.rock.position.copy(p); a.glow.position.copy(p);
      a.rock.rotation.x += 0.08; a.rock.rotation.y += 0.05;
      a.glow.material.opacity = a.missEnd ? 0.5 : 0.4 + t * 0.6;
      a.trailPos.copyWithin(3, 0, (a.trailN - 1) * 3); a.trailPos.set([p.x, p.y, p.z], 0);
      a.trail.geometry.attributes.position.needsUpdate = true;
      if (t >= 1) {
        if (a.missEnd) { a.stage = 'done'; caption(a.opts.captions && a.opts.captions[2]); finish(1800); }
        else { a.stage = 'boom'; a.t0 = now; a.rock.visible = false; flash.position.copy(a.endPoint); caption(a.opts.captions && a.opts.captions[2]); }
      }
    } else if (a.stage === 'boom') {
      const t = Math.min(1, el / a.boomMs);
      const fh = camera.position.length() - 1;
      flash.material.opacity = t < 0.15 ? t / 0.15 : Math.max(0, 1 - (t - 0.15) / 0.5);
      flash.scale.setScalar(fh * (0.3 + t * 1.2));
      a.glow.material.opacity = Math.max(0, 1 - t * 3);
      a.trail.material.opacity = Math.max(0, 0.8 - t * 1.5);
      const u = impactShell.material.uniforms;
      u.progress.value = 1 - Math.pow(1 - Math.min(1, t * 1.3), 3);
      u.shock.value = (u.radii.value.w || u.radii.value.y) * Math.min(1.3, t * 1.6);
      if (t >= 1) { a.stage = 'done'; u.shock.value = 0; flash.material.opacity = 0; caption(a.opts.captions && a.opts.captions[3]); finish(200); }
    }
    needsFrame = true;
  }
  function finish(delay) {
    const a = anim;
    setTimeout(() => {
      [a.rock, a.glow, a.trail].forEach(o => scene.remove(o));
      asteroidObjs.forEach(o => { o.mesh.visible = o.glow.visible = o.orbit.visible = true; });
      if (selLabel) selLabel.el.style.visibility = '';
      anim = null;
      if (a.opts.onDone) a.opts.onDone();
    }, delay);
  }

  function resetView() {
    if (!ok) return;
    if (anim) { [anim.rock, anim.glow, anim.trail].forEach(o => scene.remove(o)); }
    asteroidObjs.forEach(o => { o.mesh.visible = o.glow.visible = o.orbit.visible = true; });
    if (selLabel) selLabel.el.style.visibility = '';
    impactShell.material.uniforms.progress.value = 1; flash.material.opacity = 0;
    anim = null; caption(null);
    const startDir = latLonToVec(MH.lat + 8, MH.lon - 25).normalize();
    const to = startDir.multiplyScalar(window.innerWidth < 700 ? 6.2 : 4.4);
    const from = camera.position.clone(), t0 = performance.now();
    (function step(now) {
      const t = Math.min(1, (now - t0) / 1200);
      camera.position.lerpVectors(from, to, ease(t));
      needsFrame = true;
      if (t < 1) requestAnimationFrame(step); else controls.autoRotate = !prefersReducedMotion();
    })(t0);
  }

  // Zoom toward Earth's center: factor < 1 = closer, > 1 = farther
  function zoomBy(factor) {
    if (!ok || anim) return;
    const h = Math.min(24, Math.max(0.03, (camera.position.length() - 1) * factor));
    camera.position.setLength(1 + h);
    controls.autoRotate = false;
    needsFrame = true;
  }

  // ================= THE DRAW LOOP =================
  function loop(now) {
    requestAnimationFrame(loop);
    const dt = Math.min(0.05, (now - clock.last) / 1000); clock.last = now;
    if (!visible) return;

    stepAnimation(now);
    controls.update();

    // Mountain House marker stays the same size on screen as you zoom
    const camH = Math.max(0.01, camera.position.length() - 1);
    mhMarker.scale.setScalar(camH * 0.006);
    mhPulse.scale.setScalar(camH * (0.022 + 0.01 * Math.sin(now / 400)));
    mhPulse.visible = mhMarker.position.clone().normalize().dot(camera.position.clone().sub(mhMarker.position).normalize()) > 0.05;
    iss.mesh.scale.setScalar(Math.min(0.05, camH * 0.02));

    clouds.rotation.y += dt * 0.004;
    // clouds fade away as you zoom in, so you can see the ground clearly
    clouds.material.uniforms.fade.value = Math.min(1, Math.max(0, (camH - 0.12) / 0.6));
    leo.sats.forEach((o, i) => { o.u += o.w * dt * 0.25; orbitPos(o, _v); leo.pos.set([_v.x, _v.y, _v.z], i * 3); });
    leo.g.attributes.position.needsUpdate = true;
    iss.u += iss.w * dt * 0.25; orbitPos(iss, iss.mesh.position);
    moon.rotation.y += dt * 0.01;

    asteroidObjs.forEach(o => {
      o.u += o.w * dt;
      o.mesh.position.set(Math.cos(o.u) * o.r, 0, Math.sin(o.u) * o.r).applyQuaternion(o.q);
      o.mesh.rotation.x += o.spin.x * dt; o.mesh.rotation.y += o.spin.y * dt;
      o.glow.position.copy(o.mesh.position);
    });

    updateLabels();
    renderer.render(scene, camera);
  }

  let shifted = false;
  function onResize() {
    if (!ok) return;
    const w = container.clientWidth, h = container.clientHeight;
    renderer.setSize(w, h); camera.aspect = w / h;
    applyViewShift();
  }
  // On wide screens, slide the picture right so the Earth sits beside the title
  function applyViewShift() {
    const w = container.clientWidth, h = container.clientHeight;
    if (shifted && w > 900) camera.setViewOffset(w, h, -w * 0.16, 0, w, h); else camera.clearViewOffset();
    camera.updateProjectionMatrix();
  }
  function setShifted(v) { shifted = v; if (ok) applyViewShift(); }

  return { init, setAsteroids, highlight, showZones, playImpact, resetView, zoomBy, setShifted, setLighting, loadImagery,
           getLighting: () => lightingMode, imageryPatches: () => patches.length, isReady: () => ok, isPlaying: () => !!anim,
           _debug: () => ({ camera, scene, renderer, latLonToVec, subsolarPoint }) };
})();
