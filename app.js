/* © 2026 Srineel Raghavendra. All rights reserved. */
"use strict";
(() => {
const LAND = "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACAPwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAOD/H////wEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAL//4f///w8AAAAAAAAAAMABAAAAAAAAAAAAAAAAAPwf/v///wMAAB8AAAAAAAAYAAAAAAAAAAAAAAAAAOAP/P///wMAAAwAAAAAAAAwAAAAAAAAAAAAAACYYQwAAP7//wcAAAAAAIABAMD/BwBQAAAAAAAAAMAAAAAAAPz//wMAAAAAAGAAAPz/AwAAAAAAAAAAAOAfY7MbAPj//wEAAAAAABjAwP///z9AAAAAAAAAAAD8A+P/AOD/fwEAAAAAABDg/v///z//HwAAAPD/AQb4D4fhB9D//wAAAOAfAADg/v///////wcMAfz///8Hg56hB+D/BwAAAPz/A+z//f//////////H/D//3////+BP/D/AQAAAP7/x////v//////////GP7//z///7/AB+AfAH4AAD9++P//////////////AOD//////48AH8AfAAgAgJ////////////////9/APz////3/wMQAIAPAAAA8M9//////////////98fAPyf///3/wHwAQAEAAAA8M/L/////////////+ADAPAB8P///wHwMwAAAAAA8A/7//////////9/IBgAAIAAgP///wPgfwAAAAAwAAf///////////8fAA4AAAAAgP///x/gfwAAAAAwQMP///////////8PAA8AAAAAAP7////x/wEAAABIQMD//////////v8HAAcAAAAAAPz/n//5/wcAAADM8P////////9///8/AAMAAAAAAPj////7/wcAAADg+f////////////8/AAAAAAAAAPj/////LwAAAAAA/v////////////+/AAAAAAAAAMD//9//Hw4AAACA//////////////8fAAAAAAAAAOD//wf/HwAAAACA//////////////8PAAAAAAAAAOD//7/8PwAAAACA//9P/nj//f////8PAAAAAAAAAOD//5/8EwAAAACA3/wHfHz///////+DAAAAAAAAAOD//5/5AQAAAAD8g/ED8Pj//////3/AAAAAAAAAAOD/////AAAAAAD8Aebn+PH//////z8AAAAAAAAAAOD///8/AAAAAAD8AGD8//H//////xpgAAAAAAAAAMD///8fAAAAAAD8AMD8//H/////fzAgAAAAAAAAAID///8fAAAAAAAQdABo//P//////zE4AAAAAAAAAAD///8fAAAAAACQfwAA/////////zAeAAAAAAAAAAD+//8HAAAAAAD4fwAA/////////4AAAAAAAAAAAAD8//8DAAAAAAD8/8OA/////////4EAAAAAAAAAAADg//8DAAAAAAD8/+///////////wEAAAAAAAAAAADg/wACAAAAAAD+//////z//////wEAAAAAAAAAAADQfwACAAAAAAD///8///n//////wAAAAAAAAAAAACgfwAAAAAAAID///9//8H//////wAAAAAAAAAAAAAAfwAAAAAAAMD///9//iPg////fwAAAAAAAAAAAAAAfgAAAAAAAOD//////H/A////PwEAAAAAAAAAAAAAfAAIAAAAAOD//////f/A/+P/AgAAAAAAAAAAAAAAfDAgAAAAAOD/////+X8A/sN/AAAAAAAAAAAAAAAA+BgAAwAAAOD/////8T8A/oA/AAAAAAAAAAAAAAAA4B8AAAAAAOD/////8w8AfoB/AAEAAAAAAAAAAAAAAFwAAAAAAOD/////4wcAPgD+AAEAAAAAAAAAAAAAAPgAAAAAAOD/////7wAAHAD+AQAAAAAAAAAAAAAAAMAAAAAAAOD/////HwAAHAD0AQAAAAAAAAAAAAAAAICAAgAAAMD/////HwIAGADgAAAAAAAAAAAAAAAAAADBfgAAAID//////wMAGABAAAAAAAAAAAAAAAAAAADy/wAAAID//////wEAIAAEAAgAAAAAAAAAAAAAAADw/wEAAAD+/////wEAIAAAAAgAAAAAAAAAAAAAAADg/x8AAABM8P///wAAAAAYYAAAAAAAAAAAAAAAAADw/z8AAAAAwP//fwAAAAAaMAAAAAAAAAAAAAAAAADw/z8AAAAAgP//PwAAAAAUfAAAAAAAAAAAAAAAAAD4/z8AAAAAwP//HwAAAAAcfgAAAAAAAAAAAAAAAAD8//8AAAAAwP+fDwAAAAAYPgABAAAAAAAAAAAAAAD8//8DAAAAgP/fBwAAAAA4vAEZAAAAAAAAAAAAAAD8//8/AAAAgP//AwAAAABwAAL8AAAAAAAAAAAAAAD8////AAAAAP//AwAAAAAAAADwAQAAAAAAAAAAAAD4////AQAAAP7/AwAAAACAAQDwAwAAAAAAAAAAAAD4////AQAAAP7/AwAAAAAAAADgBgAAAAAAAAAAAADw////AAAAAP7/AwAAAAAAAAAACAAAAAAAAAAAAADw//9/AAAAAP7/BwAAAAAAAAAAAAAAAAAAAAAAAADg//8/AAAAAP7/BwAAAAAAAICHAAAAAAAAAAAAAADg//8/AAAAAP//BwEAAAAAANDDAAAAAAAAAAAAAACA//8/AAAAAP//hwEAAAAAAPjHAQAAAAAAAAAAAAAA//8/AAAAAP//wQEAAAAAAPzfAQAAAAAAAAAAAAAA/v8fAAAAAP//wAEAAAAAAP7/AwAAAAAAAAAAAAAA/v8fAAAAAP5/wAAAAAAAgP//BwAAAAAAAAAAAAAA/v8PAAAAAP5/4AAAAAAA4P//DwAAAAAAAAAAAAAA/v8DAAAAAPz/4AAAAAAA8P//HwAAAAAAAAAAAAAA/v8AAAAAAPx/YAAAAAAA8P//HwAAAAAAAAAAAAAA/v8AAAAAAPw/AAAAAAAA8P//PwAAAAAAAAAAAAAA/n8AAAAAAPg/AAAAAAAA8P//PwAAAAAAAAAAAAAA/38AAAAAAPgfAAAAAAAA4P//PwAAAAAAAAAAAAAA/z8AAAAAAPAPAAAAAAAA4P//PwAAAAAAAAAAAAAA/x8AAAAAAPAHAAAAAAAA4A/+PwAAAAAAAAAAAAAA/w8AAAAAAPABAAAAAAAA4AD0HwAAAAAAAAAAAAAA/wMAAAAAAAAAAAAAAAAAAADgDwAAAAAAAAAAAACA/wMAAAAAAAAAAAAAAAAAAADgDwAAAAAAAAAAAACA/wEAAAAAAAAAAAAAAAAAAACAAgBgAAAAAAAAAACAPwAAAAAAAAAAAAAAAAAAAAAAAAAwAAAAAAAAAACAHwAAAAAAAAAAAAAAAAAAAAAABgAIAAAAAAAAAAAAHwAAAAAAAAAAAAAAAAAAAAAAAgAEAAAAAAAAAACADwAAAAAAAAAAAAAAAAAAAAAAAAADAAAAAAAAAADABwAAAAAAAAAAAAAAAAAAAAAAAIADAAAAAAAAAADADwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADABwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADAAwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACAAwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACAAgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAYAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA8AAAAAAAAAAAADwAgO//Do4fAAAAAAAAAAAAAAAAeAAAAAAAAAAA4P9/4P//////AwAAAAAAAAAAAACAfwAAAACAAAb4/P///////////wcAAAAAAAAAAACA/wAAAAD///////////////////8AAAAAAAAA+B+Q/wAAAPD///////////////////8BAAAAAPgf8P//fwAAAP7//////////////////z8AAACA/////////wEAwP///////////////////w8AAID5/////////z8A/P///////////////////x8A////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////";
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement;
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const mouse = matchMedia("(hover: hover) and (pointer: fine)").matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
const store = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };
let ink = "255,255,255";

/* ---------- theme ---------- */
const themeBtn = $("#themeBtn");
function paintTheme() {
  const light = root.dataset.theme === "light";
  ink = light ? "0,0,0" : "255,255,255";
  themeBtn.setAttribute("aria-label", light ? "Switch to black mode" : "Switch to white mode");
  $('meta[name="theme-color"]').content = light ? "#ffffff" : "#000000";
}
function toggleTheme() {
  const flip = () => { root.dataset.theme = root.dataset.theme === "light" ? "dark" : "light"; store.set("srMode", root.dataset.theme); paintTheme(); still(); };
  if (calm || !document.startViewTransition) return flip();
  const r = themeBtn.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  document.startViewTransition(flip).ready.then(() => root.animate({ clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${far}px at ${x}px ${y}px)`] }, { duration: 750, easing: "cubic-bezier(.65,0,.2,1)", pseudoElement: "::view-transition-new(root)" })).catch(() => {});
}
themeBtn.addEventListener("click", toggleTheme);

/* ---------- letters that gain weight near the cursor ---------- */
const letters = [];
$$(".live").forEach((h) => {
  const label = h.textContent.trim(); h.setAttribute("aria-label", label);
  let i = 0;
  const split = (node) => {
    const words = node.textContent.trim().split(/\s+/); node.textContent = "";
    words.forEach((w, n) => {
      if (n) node.append(" ");
      const box = el("span", "word"); box.setAttribute("aria-hidden", "true");
      for (const c of w) { const l = el("span", "l", c); l.style.setProperty("--i", i++); box.append(l); letters.push({ n: l, w: 400, x: 0, y: 0, vx: 0, vy: 0, push: h.classList.contains("big") ? 1 : .5 }); }
      node.append(box);
    });
  };
  h.children.length ? [...h.children].forEach(split) : split(h);
});

/* ---------- statement: words light up as you scroll ---------- */
const say = $("#say"); let words = [];
if (!calm) { const t = say.textContent.split(" "); say.textContent = ""; words = t.map((w, i) => { const s = el("i", "", w); say.append(i ? " " : "", s); return s; }); }

/* ---------- neural net drawing ---------- */
{
  const g = $("#net"), NS = "http://www.w3.org/2000/svg", cols = [[110, 4], [250, 6], [390, 6], [530, 3]].map(([x, n]) => Array.from({ length: n }, (_, i) => [x, 200 + (i - (n - 1) / 2) * 54]));
  const add = (t, a) => { const n = document.createElementNS(NS, t); n.setAttribute("pathLength", "1"); for (const k in a) n.setAttribute(k, a[k]); g.append(n); };
  for (let c = 0; c < 3; c++) cols[c].forEach(([x, y]) => cols[c + 1].forEach(([X, Y], j) => { if ((y * 7 + j * 3) % 4 > .8) add("path", { d: `M${x + 11} ${y}L${X - 11} ${Y}`, "stroke-opacity": .45, "data-a": x + " " + y, "data-b": X + " " + Y }); }));
  cols.flat().forEach(([cx, cy]) => add("circle", { cx, cy, r: 11 }));
}

/* ---------- skills ---------- */
const projects = $$(".proj");
const jump = (n) => {
  // sticky panels report their stuck position, so measure from the stack instead
  let y = $(".stack").getBoundingClientRect().top + scrollY;
  for (const p of projects) { if (p === n) break; y += p.offsetHeight; }
  scrollTo({ top: y - 71, behavior: calm ? "auto" : "smooth" });
};
[...new Set(projects.flatMap((p) => p.dataset.skills.split(",")))].forEach((s) => {
  const b = el("button", "", s); b.type = "button";
  b.addEventListener("click", () => jump(projects.find((p) => p.dataset.skills.split(",").includes(s))));
  $("#skillset").append(b);
});

/* ---------- certifications (one list, kept in certs.json) ---------- */
const safeUrl = (u) => { try { const x = new URL(u, location.href); return /^https?:$/.test(x.protocol) ? x.href : null; } catch (e) { return null; } };
const certBox = $("#certs");
fetch("certs.json", { cache: "no-cache" }).then((r) => { if (!r.ok) throw 0; return r.json(); }).then((list) => {
  list.forEach((c) => {
    const url = c.u && safeUrl(c.u), li = el("li"), row = el(url ? "a" : "div", url ? "" : "row");
    if (url) { row.href = url; row.target = "_blank"; row.rel = "noopener noreferrer"; }
    row.append(el("b", "", c.t), el("span", "", `${c.o}. ${c.d}`)); if (url) row.append(el("em", "", "Verify"));
    li.append(row); certBox.append(li);
  });
  if (location.hash === "#certifications") $("#certifications").scrollIntoView();
}).catch(() => { certBox.append(el("li", "", "The list didn't load. Refresh the page to try again.")); });
certBox.addEventListener("pointerover", (e) => { const a = e.target.closest("a"); if (a) { const r = a.getBoundingClientRect(); a.style.setProperty("--o", e.clientY < r.top + r.height / 2 ? "0%" : "100%"); } });

/* ---------- copy email ---------- */
$("#copy").addEventListener("click", async () => {
  const s = $("#copied");
  try { await navigator.clipboard.writeText($("#mail").textContent); s.textContent = "Email copied"; } catch (e) { s.textContent = "Select the address to copy it"; }
  setTimeout(() => (s.textContent = "Copy email"), 2200);
});

/* ---------- menu ---------- */
const menu = $("#menu"), q = $("#q"), results = $("#results"); let sel = 0, shown = [];
const places = [...["Work", "Experience", "Skills", "Certifications", "Contact"].map((t) => [t, () => $("#" + t.toLowerCase()).scrollIntoView()]), ...projects.map((p) => [$("h3", p).textContent, () => jump(p)]), ["Switch black or white mode", toggleTheme]];
const mark = () => $$("button", results).forEach((b, i) => b.classList.toggle("sel", i === sel));
const list = () => {
  shown = places.filter((p) => p[0].toLowerCase().includes(q.value.trim().toLowerCase())); sel = 0; results.replaceChildren();
  shown.forEach((p) => { const li = el("li"), b = el("button", "", p[0]); b.type = "button"; b.addEventListener("click", () => { menu.close(); p[1](); }); li.append(b); results.append(li); });
  if (!shown.length) results.append(el("li", "", "Nothing matches. Try “work” or “skills”."));
  mark();
};
const openMenu = () => { q.value = ""; list(); menu.showModal(); q.focus(); };
$("#menuBtn").addEventListener("click", openMenu);
q.addEventListener("input", list);
menu.addEventListener("click", (e) => { if (e.target === menu) menu.close(); });
addEventListener("keydown", (e) => {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); menu.open ? menu.close() : openMenu(); }
  else if (menu.open && shown.length && (e.key === "ArrowDown" || e.key === "ArrowUp")) { e.preventDefault(); sel = (sel + (e.key === "ArrowDown" ? 1 : shown.length - 1)) % shown.length; mark(); }
  else if (menu.open && e.key === "Enter" && e.target === q && shown[sel]) { e.preventDefault(); menu.close(); shown[sel][1](); }
});

/* ---------- cursor ---------- */
const P = { x: -999, y: -999, ex: -999, ey: -999, seen: false }, ring = $("#ring"), ripples = [];
addEventListener("pointermove", (e) => {
  if (e.pointerType === "touch") return;
  if (!P.seen) { P.ex = e.clientX; P.ey = e.clientY; P.seen = true; }
  P.x = e.clientX; P.y = e.clientY; ring.classList.add("on");
  ring.classList.toggle("over", !!e.target.closest?.("a,button"));
  const b = e.target.closest?.(".btn"); if (b) { const r = b.getBoundingClientRect(); b.style.setProperty("--x", e.clientX - r.left + "px"); b.style.setProperty("--y", e.clientY - r.top + "px"); }
}, { passive: true });
root.addEventListener("pointerleave", () => { ring.classList.remove("on"); P.x = P.y = -999; P.seen = false; });
addEventListener("pointerdown", (e) => { ring.classList.add("down"); if (!calm) ripples.push({ x: e.clientX, y: e.clientY, t: 0 }); });
addEventListener("pointerup", () => ring.classList.remove("down"));

/* words inside the cursor, tilt, magnetic buttons, playable drawings */
const says = $("b", ring);
const sayAt = (n) => {
  const pic = n.closest?.(".pic"); if (!pic) return "";
  if (pic.dataset.go) return "Open";
  return { rocket: "Launch", led: pic.classList.contains("power") ? "Turn off" : "Turn on" }[pic.dataset.fx] || "";
};
addEventListener("pointermove", (e) => { if (e.pointerType === "touch") return; const t = sayAt(e.target); if (t) says.textContent = t; ring.classList.toggle("say", !!t); }, { passive: true });
$$(".pic").forEach((pic) => {
  const link = $(".btn", pic.parentNode), fxn = pic.dataset.fx;
  if (!fxn && link) pic.dataset.go = "1";
  pic.addEventListener("click", () => {
    if (pic.dataset.go) link.click();
    else if (fxn === "led") { pic.classList.toggle("power"); says.textContent = sayAt(pic); }
    else if (fxn === "rocket" && !calm && !pic.classList.contains("go")) { pic.classList.add("go"); setTimeout(() => pic.classList.remove("go"), 2400); }
  });
  if (calm) return;
  pic.addEventListener("pointermove", (e) => {
    if (e.pointerType === "touch") return;
    const r = pic.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
    pic.style.transform = `perspective(1100px) rotateY(${x * 9}deg) rotateX(${y * -9}deg)`;
    if (fxn === "sites") { pic.style.setProperty("--mx", x * 46 + "px"); pic.style.setProperty("--my", y * 34 + "px"); }
    if (fxn === "net") {
      const px = (x + .5) * 640, py = (y + .5) * 400; let best = null, m = 70;
      $$("#net circle").forEach((c) => { const d = Math.hypot(c.getAttribute("cx") - px, c.getAttribute("cy") - py); c.classList.remove("hot"); if (d < m) { m = d; best = c; } });
      const key = best && best.getAttribute("cx") + " " + best.getAttribute("cy");
      $$("#net path").forEach((l) => { const on = !!key && (l.dataset.a === key || l.dataset.b === key); l.classList.toggle("hot", on); if (on) $$("#net circle").forEach((c) => { const k = c.getAttribute("cx") + " " + c.getAttribute("cy"); if (k === l.dataset.a || k === l.dataset.b) c.classList.add("hot"); }); });
    }
  });
  pic.addEventListener("pointerleave", () => { pic.style.transform = ""; pic.style.removeProperty("--mx"); pic.style.removeProperty("--my"); $$(".hot", pic).forEach((n) => n.classList.remove("hot")); });
});
if (mouse && !calm) $$(".btn").forEach((b) => {
  b.addEventListener("pointermove", (e) => { const r = b.getBoundingClientRect(); b.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * .16}px,${(e.clientY - r.top - r.height / 2) * .28}px)`; });
  b.addEventListener("pointerleave", () => (b.style.transform = ""));
});

/* ---------- dot field behind everything ---------- */
const field = $("#field"), fx = field.getContext("2d"); let FW = 0, FH = 0, dirty = false;
function drawField() {
  if (dirty) { fx.clearRect(0, 0, FW, FH); dirty = false; }
  const S = 30, R = 190, vx = P.x - P.ex, vy = P.y - P.ey;
  const dots = (cx, cy, rad, f) => { for (let y = Math.floor((cy - rad) / S) * S; y < cy + rad; y += S) for (let x = Math.floor((cx - rad) / S) * S; x < cx + rad; x += S) f(x, y, Math.hypot(x - cx, y - cy)); };
  if (P.seen) {
    dirty = true;
    dots(P.ex, P.ey, R, (x, y, d) => {
      if (d > R) return; const k = 1 - d / R, s = 1 + k * 2.2;
      fx.fillStyle = `rgba(${ink},${k * .55})`;
      fx.fillRect(x + (x - P.ex) / (d || 1) * k * 12 - vx * k * .25 - s / 2, y + (y - P.ey) / (d || 1) * k * 12 - vy * k * .25 - s / 2, s, s);
    });
  }
  for (let i = ripples.length; i--;) {
    const r = ripples[i]; r.t += 1 / 50; if (r.t >= 1) { ripples.splice(i, 1); continue; } dirty = true; const rad = r.t * 340;
    dots(r.x, r.y, rad + 40, (x, y, d) => { const k = 1 - Math.abs(d - rad) / 40; if (k > 0) { const s = 1 + k * 2.5; fx.fillStyle = `rgba(${ink},${k * (1 - r.t) * .8})`; fx.fillRect(x - s / 2, y - s / 2, s, s); } });
  }
}

/* ---------- hero globe + asteroids ---------- */
const hero = $("#home"), gc = $("#globe"), g = gc.getContext("2d");
const bits = Uint8Array.from(atob(LAND), (c) => c.charCodeAt(0));
const pts = [];
{ const N = 13000, G = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < N; i++) { const y = 1 - 2 * (i + .5) / N, r = Math.sqrt(1 - y * y), a = (i * G) % (Math.PI * 2), px = Math.min(239, a / (Math.PI * 2) * 240 | 0), py = Math.min(119, Math.acos(y) / Math.PI * 120 | 0), k = py * 240 + px;
    if (bits[k >> 3] >> (k & 7) & 1) pts.push(-Math.cos(a) * r, y, Math.sin(a) * r); } }
let W = 0, H = 0, heroOn = true, spin = -.25, tilt = .35, scrollK = 0, rocks = [], probes = [], bursts = [], stars = [], saved = 0;
const best = { v: +store.get("srBest") || 0 };
const earth = () => { const wide = W > 820; return { x: W * (wide ? .7 : .62), y: H * (wide ? .46 : .3) + scrollK * H * .18, r: Math.min(W * (wide ? .3 : .46), H * (wide ? .37 : .27)) * (1 + scrollK * .5) }; };
function spawn(near) {
  const E = earth(), a = Math.random() * 6.283, d = near ? E.r * (1.5 + Math.random()) : Math.max(W, H) * .75, x = E.x + Math.cos(a) * d, y = E.y + Math.sin(a) * d;
  const h = Math.atan2(E.y - y, E.x - x) + (Math.random() - .5) * .3, s = .3 + Math.random() * .4;
  rocks.push({ x, y, vx: Math.cos(h) * s, vy: Math.sin(h) * s, r: 8 + Math.random() * 12, a: 0, va: (Math.random() - .5) * .03, p: Array.from({ length: 11 }, () => .72 + Math.random() * .42) });
}
const scoreText = $("#scoreText");
function drawGlobe(dt) {
  const E = earth(); g.clearRect(0, 0, W, H);
  for (const s of stars) { g.fillStyle = `rgba(${ink},${s.o})`; g.fillRect(s.x - (P.seen ? (P.ex - W / 2) * s.z : 0), s.y - scrollK * 160 * s.z * 10, s.s, s.s); }
  const halo = g.createRadialGradient(E.x, E.y, E.r * .9, E.x, E.y, E.r * 1.25); halo.addColorStop(0, `rgba(${ink},.13)`); halo.addColorStop(1, `rgba(${ink},0)`);
  g.fillStyle = halo; g.beginPath(); g.arc(E.x, E.y, E.r * 1.25, 0, 7); g.fill();
  g.fillStyle = root.dataset.theme === "light" ? "#fff" : "#000"; g.beginPath(); g.arc(E.x, E.y, E.r, 0, 7); g.fill();
  g.strokeStyle = `rgba(${ink},.28)`; g.lineWidth = 1; g.stroke();
  const cs = Math.cos(spin), sn = Math.sin(spin), ct = Math.cos(tilt), st = Math.sin(tilt), hy = P.ey + scrollY;
  for (let i = 0; i < pts.length; i += 3) {
    const x = pts[i] * cs + pts[i + 2] * sn, z0 = pts[i + 2] * cs - pts[i] * sn, y = pts[i + 1] * ct - z0 * st, z = pts[i + 1] * st + z0 * ct;
    if (z < -.15) continue;
    let X = E.x + x * E.r, Y = E.y - y * E.r, s = .8 + z * 1.15, o = z < 0 ? .1 : .24 + z * .8 * (.45 + .55 * clamp(.6 - x * .7 + y * .5));
    const dx = X - P.ex, dy = Y - hy, d = dx * dx + dy * dy;
    if (P.seen && d < 12100) { const k = 1 - Math.sqrt(d) / 110, m = Math.sqrt(d) || 1; X += dx / m * k * 26; Y += dy / m * k * 26; s += k * 1.6; o = Math.min(1, o + k * .6); }
    g.fillStyle = `rgba(${ink},${o.toFixed(2)})`; g.fillRect(X - s / 2, Y - s / 2, s, s);
  }
  if (Math.random() < .012 * dt && rocks.length < 7) spawn();
  for (const k of rocks) {
    k.x += k.vx * dt; k.y += k.vy * dt; k.a += k.va * dt;
    if (!k.safe && Math.hypot(k.x - E.x, k.y - E.y) < E.r + k.r * .4) { k.dead = 1; bursts.push({ x: k.x, y: k.y, t: 0 }); }
    if (k.x < -W || k.x > W * 2 || k.y < -H || k.y > H * 2) k.dead = 1;
    g.save(); g.translate(k.x, k.y); g.rotate(k.a); g.beginPath(); k.p.forEach((p, i) => { const a = i / k.p.length * 6.283; g[i ? "lineTo" : "moveTo"](Math.cos(a) * k.r * p, Math.sin(a) * k.r * p); }); g.closePath();
    g.fillStyle = root.dataset.theme === "light" ? "#fff" : "#000"; g.fill(); g.strokeStyle = `rgba(${ink},${k.safe ? .35 : .95})`; g.lineWidth = 1.4; g.stroke(); g.beginPath(); g.arc(k.r * .2, k.r * .1, k.r * .25, 0, 7); g.stroke(); g.restore();
  }
  g.strokeStyle = g.fillStyle = `rgba(${ink},1)`;
  for (const p of probes) {
    const t = p.k && !p.k.dead ? p.k : p, tx = p.k && !p.k.dead ? t.x : p.tx, ty = p.k && !p.k.dead ? t.y : p.ty, a = Math.atan2(ty - p.y, tx - p.x), v = 9 * dt;
    p.x += Math.cos(a) * v; p.y += Math.sin(a) * v; g.lineWidth = 1.5; g.beginPath(); g.moveTo(p.x - Math.cos(a) * 26, p.y - Math.sin(a) * 26); g.lineTo(p.x, p.y); g.stroke();
    if (Math.hypot(tx - p.x, ty - p.y) < 11) { p.dead = 1; bursts.push({ x: tx, y: ty, t: 0 });
      if (p.k && !p.k.dead && !p.k.safe) { const o = Math.atan2(p.k.y - E.y, p.k.x - E.x); p.k.safe = true; p.k.vx = Math.cos(o) * 2; p.k.vy = Math.sin(o) * 2; saved++; if (saved > best.v) { best.v = saved; store.set("srBest", saved); } scoreText.textContent = `${saved} deflected, best ${best.v}`; } }
  }
  for (const b of bursts) { b.t += dt / 34; if (b.t >= 1) { b.dead = 1; continue; } g.strokeStyle = `rgba(${ink},${1 - b.t})`; g.lineWidth = 1.4; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; g.beginPath(); g.moveTo(b.x + Math.cos(a) * b.t * 26, b.y + Math.sin(a) * b.t * 26); g.lineTo(b.x + Math.cos(a) * b.t * 48, b.y + Math.sin(a) * b.t * 48); g.stroke(); } }
  rocks = rocks.filter((k) => !k.dead); probes = probes.filter((k) => !k.dead); bursts = bursts.filter((k) => !k.dead);
}
const hold = { on: false, x: 0, y: 0, moved: 0, v: 0 };
gc.addEventListener("pointerdown", (e) => { hold.on = true; hold.x = e.clientX; hold.y = e.clientY; hold.moved = 0; hold.v = 0; gc.classList.add("held"); });
addEventListener("pointermove", (e) => { if (!hold.on) return; const dx = e.clientX - hold.x, dy = e.clientY - hold.y; hold.x = e.clientX; hold.y = e.clientY; hold.moved += Math.abs(dx) + Math.abs(dy); hold.v = dx / earth().r; spin += hold.v; tilt = clamp(tilt + dy / earth().r, -1.2, 1.2); still(); }, { passive: true });
["pointerup", "pointercancel"].forEach((n) => addEventListener(n, () => { hold.on = false; gc.classList.remove("held"); }));
gc.addEventListener("click", (e) => {
  if (calm || hold.moved > 6) return; const r = gc.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, E = earth(); let k = null, m = 46;
  for (const c of rocks) { const d = Math.hypot(c.x - x, c.y - y) - c.r; if (!c.safe && d < m) { m = d; k = c; } }
  const a = Math.atan2(y - E.y, x - E.x); probes.push({ x: E.x + Math.cos(a) * E.r, y: E.y + Math.sin(a) * E.r, k, tx: x, ty: y });
});
new IntersectionObserver(([e]) => (heroOn = e.isIntersecting)).observe(hero);

/* ---------- scroll ---------- */
const band = $("#band"); band.textContent = band.textContent.repeat(4); let bandX = 0, bandV = 0, lastY = scrollY;
const bar = $("#progress"), nav = $("nav"), imgs = $$(".pic img"), draws = $$(".draw"), rows = $$("#rows li"), heroText = $(".herotext"), links = $$(".navlinks a"), targets = links.map((a) => $(a.hash));
function onScroll() {
  const y = scrollY, max = root.scrollHeight - innerHeight; bar.style.transform = `scaleX(${max > 0 ? y / max : 0})`;
  nav.classList.toggle("solid", y > innerHeight * .7);
  let cur = -1; targets.forEach((t, i) => { if (t.getBoundingClientRect().top < innerHeight * .4) cur = i; }); links.forEach((a, i) => a.classList.toggle("here", i === cur));
  if (calm) return;
  scrollK = clamp(y / innerHeight); heroText.style.transform = `translateY(${scrollK * -90}px)`; heroText.style.opacity = 1 - clamp(scrollK * 1.5 - .3);
  const sr = say.getBoundingClientRect(), f = (innerHeight * .82 - sr.top) / (sr.height + innerHeight * .3) * words.length; words.forEach((w, i) => w.style.setProperty("--o", clamp(f - i, .16, 1)));
  imgs.forEach((m) => { const r = m.parentNode.getBoundingClientRect(); m.style.setProperty("--p", clamp((r.top + r.height / 2 - innerHeight / 2) / innerHeight, -1, 1) * 5 + "%"); });
  draws.forEach((d) => { const r = d.getBoundingClientRect(), k = clamp((innerHeight * .95 - r.top) / (innerHeight * .6)); d.style.setProperty("--d", k); d.classList.toggle("lit", k >= 1); });
  rows.forEach((l) => l.style.setProperty("--f", clamp((innerHeight * .92 - l.getBoundingClientRect().top) / (innerHeight * .4))));
  if (innerWidth >= 900 && innerHeight >= 640) projects.forEach((p, i) => { const n = projects[i + 1]; const k = n ? clamp(1 - (n.getBoundingClientRect().top - 72) / p.offsetHeight) : 0; p.style.transform = `scale(${1 - k * .06})`; p.style.setProperty("--fade", 1 - k * .85); });
  else projects.forEach((p) => { p.style.transform = ""; p.style.removeProperty("--fade"); });
}
addEventListener("scroll", onScroll, { passive: true });
const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { threshold: .1 });
$$("h2").forEach((h) => new IntersectionObserver(([e], o) => { if (e.isIntersecting) { h.classList.add("seen"); o.disconnect(); } }, { threshold: .3 }).observe(h));
$$(".lead,.learning,.clubs,#skillset,#copy,.elsewhere").forEach((n) => { n.classList.add("up"); io.observe(n); });

/* ---------- loop ---------- */
function resize() {
  const d = Math.min(2, devicePixelRatio || 1);
  FW = innerWidth; FH = innerHeight; field.width = FW * d; field.height = FH * d; fx.setTransform(d, 0, 0, d, 0, 0);
  if (hero.clientWidth !== W || Math.abs(hero.clientHeight - H) > 1) {
    W = hero.clientWidth; H = hero.clientHeight; gc.width = W * d; gc.height = H * d; g.setTransform(d, 0, 0, d, 0, 0);
    stars = Array.from({ length: W * H / 9000 | 0 }, () => ({ x: Math.random() * W, y: Math.random() * H, s: Math.random() < .12 ? 2 : 1, o: (.15 + Math.random() * .5).toFixed(2), z: .004 + Math.random() * .016 }));
  }
  onScroll(); still();
}
function still() { if (calm) drawGlobe(0); }
let last = 0;
function frame(now) {
  const dt = Math.min(3, (now - last) / 16.7 || 1); last = now;
  if (P.seen) { P.ex += (P.x - P.ex) * .2 * dt; P.ey += (P.y - P.ey) * .2 * dt; ring.style.transform = `translate(${P.ex}px,${P.ey}px)`; }
  if (heroOn) { if (!hold.on) { spin += (.0016 + hold.v) * dt; hold.v *= .95; } if (!hold.on) tilt += ((P.seen ? .35 + (P.ey / innerHeight - .5) * .35 : .35) - tilt) * .04 * dt; drawGlobe(dt); }
  drawField();
  bandV += ((scrollY - lastY) - bandV) * .12; lastY = scrollY; bandX -= (1.1 + Math.abs(bandV) * .55) * dt; const bw = band.offsetWidth / 4; if (bw) { bandX %= bw; band.style.transform = `translateX(${bandX}px) skewX(${clamp(-bandV * .25, -10, 10)}deg)`; }
  if (mouse) letters.forEach((l) => {
    if (!l.on) return;
    const r = l.n.getBoundingClientRect(), dx = r.left + r.width / 2 - l.x - P.ex, dy = r.top + r.height / 2 - l.y - P.ey, d = Math.hypot(dx, dy) || 1, size = Math.max(150, r.height * 1.1), k = P.seen ? clamp(1 - d / size) : 0;
    const w = 400 + k * 300; if (Math.abs(w - l.w) > 1) { l.w += (w - l.w) * .22; l.n.style.setProperty("--w", l.w | 0); }
    const f = k * k * r.height * .2 * l.push; l.vx = (l.vx + (dx / d * f - l.x) * .09) * .8; l.vy = (l.vy + (dy / d * f - l.y) * .09) * .8;
    if (Math.abs(l.vx) + Math.abs(l.vy) + Math.abs(l.x) + Math.abs(l.y) > .05) { l.x += l.vx; l.y += l.vy; l.n.style.transform = `translate(${l.x.toFixed(2)}px,${l.y.toFixed(2)}px) rotate(${(l.x * .12 * l.push).toFixed(2)}deg)`; }
  });
  requestAnimationFrame(frame);
}
{ const map = new Map(letters.map((l) => [l.n, l])), lo = new IntersectionObserver((es) => es.forEach((e) => (map.get(e.target).on = e.isIntersecting))); letters.forEach((l) => lo.observe(l.n)); }
paintTheme(); addEventListener("resize", resize); resize();
if (calm) scoreText.textContent = ""; else { for (let i = 0; i < 5; i++) spawn(true); requestAnimationFrame(frame); }
})();
