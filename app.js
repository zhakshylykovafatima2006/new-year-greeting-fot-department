"use strict";
// Тексты меняются в config.js, здесь только анимация
const C = window.CONFIG;
const $ = id => document.getElementById(id);
const canvas = $("scene"), ctx = canvas.getContext("2d");
const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ease = k => 1 - Math.pow(1 - clamp(k, 0, 1), 3);
const now = () => performance.now() / 1000;
const view = { zoom: 1, angle: 0, tilt: 0 };
let W, H, dpr, scene = "intro", since = now(), hits = [];
function resize() { dpr = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight; canvas.width = W*dpr; canvas.height = H*dpr; }
addEventListener("resize", resize); resize();

// фото (если в config.js PHOTOS = 0, сердце состоит из слов)
const sources = [], thumbs = [];
for (let i = 1; i <= C.PHOTOS; i++) {
  const src = `photos/photo/${String(i).padStart(2, "0")}.jpg`, img = new Image();
  img.onload = () => {
    const c = document.createElement("canvas"); c.width = c.height = 256;
    const g = c.getContext("2d"), s = Math.min(img.width, img.height);
    g.imageSmoothingQuality = "high";
    g.drawImage(img, (img.width - s)/2, (img.height - s)*.3, s, s, 0, 0, 256, 256);
    g.strokeStyle = "#ffe3ea"; g.lineWidth = 8; g.strokeRect(4, 4, 248, 248);
    thumbs.push(c); sources.push(src);
  };
  img.src = src;
}

const flakes = Array.from({ length: 140 }, () => ({ x: Math.random(), y: Math.random(), d: Math.random(), p: rand(0, 7) }));
function background(mid, edge) {
  const g = ctx.createRadialGradient(W/2, H*.46, 0, W/2, H*.46, Math.max(W, H)*.7);
  g.addColorStop(0, mid); g.addColorStop(1, edge);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
}
function snow(t, dt) {
  ctx.fillStyle = "#fff";
  for (const f of flakes) {
    f.y = (f.y + (.02 + f.d*.06)*dt) % 1;
    ctx.globalAlpha = .2 + f.d*.5;
    ctx.beginPath(); ctx.arc(f.x*W + Math.sin(t*.8 + f.p)*12, f.y*H, .5 + f.d*f.d*2.4, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
}
function project(x, y, z, scale, cy) {
  const c = Math.cos(view.angle), s = Math.sin(view.angle), ct = Math.cos(view.tilt), st = Math.sin(view.tilt);
  const rx = x*c + z*s, rz = z*c - x*s, ry = y*ct - rz*st, d = y*st + rz*ct, p = 4/(4 - Math.min(d, 2.8));
  return { x: W/2 + rx*scale*p, y: cy + ry*scale*p, z: d, p };
}

// ---------- сердце ----------
function heartPoint() {
  while (true) {
    const x = rand(-1.3, 1.3), y = rand(-1.2, 1.4), z = rand(-.7, .7);
    const f = k => Math.pow(x*x + 2.25*z*z*k + y*y - 1, 3) - x*x*y*y*y - .1125*z*z*k*y*y*y;
    if (f(1) <= 0 && (x*x + y*y + z*z*3 > .55 || Math.random() < .12)) return { x, y: .1 - y, z };
  }
}
const heart = Array.from({ length: 340 }, (_, i) => ({ ...heartPoint(), i, delay: rand(0, 1.4) }));
function drawHeart(t, age) {
  const scale = Math.min(W/3.3, H/4.2)*view.zoom, beat = 1 + .03*Math.pow(Math.max(0, Math.sin(t*4)), 6);
  const list = heart.map(q => {
    const k = ease((age - q.delay)/3.2);           // появляется из ниоткуда
    return { ...project(q.x*beat*k, q.y*beat*k, q.z*beat*k, scale, H*.47), i: q.i, k };
  }).sort((a, b) => a.z - b.z).filter(h => (C.PHOTOS && thumbs.length) || h.i % 2 === 0);   // слов меньше, чтобы читались
  hits = [];
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  for (const h of list) {
    ctx.globalAlpha = clamp(.75 + h.z*.45, .3, 1) * h.k;
    if (C.PHOTOS && thumbs.length) {
      const s = scale*.17*h.p*(.3 + .7*h.k), photo = h.i % thumbs.length;
      ctx.drawImage(thumbs[photo], h.x - s/2, h.y - s/2, s, s);
      hits.push({ x: h.x, y: h.y, s, photo });
    } else {
      ctx.fillStyle = ["#fff", "#ffc2d4", "#ff86ab", "#ffd98a"][h.i % 4];
      ctx.font = `bold ${scale*(h.i % 34 ? .058 : .095)*h.p}px "Segoe UI", sans-serif`;
      ctx.fillText(C.HEART_WORDS[h.i % C.HEART_WORDS.length], h.x, h.y);
    }
  }
  ctx.globalAlpha = 1;
}

// ---------- цветы в вазе ----------
const vase = Array.from({ length: 1500 }, () => {
  const k = Math.random(), a = rand(0, 7);
  const r = k < .74 ? .13 + .24*Math.sin(k/.74*Math.PI*.92 + .12) : .13 + (k - .74)*.36;
  return { x: Math.cos(a)*r, y: 1.02 - k*.76, z: Math.sin(a)*r, k };
});
const heads = [[0,-1.04,0,.46], [-.62,-.66,.14,.35], [.64,-.58,-.12,.35], [.24,-.34,.42,.26], [-.42,-1.16,-.22,.25], [.46,-1.12,.2,.24]]
  .map(([x, y, z, r], n) => ({ x, y, z, r, n, color: ["#fff0c4", "#ffffff", "#ffd3d9", "#ffe28a"][n % 4],
    rays: Array.from({ length: 140 }, (_, i) => {
      const v = 1 - 2*(i + .5)/140, a = i*2.39996, q = Math.sqrt(Math.max(0, 1 - v*v)), len = .45 + .7*Math.pow((i*13 % 17)/17, .65);
      return [q*Math.cos(a)*len, v*len, q*Math.sin(a)*len];
    }) }));
const ring = [];
[.5, .8, 1.12, 1.46, 1.8].forEach((r, n) => { const m = 8 + n*5; for (let i = 0; i < m; i++) ring.push({ r, a: i/m*6.283, n, i: ring.length }); });
const seeds = Array.from({ length: 90 }, () => ({ a: rand(0, 7), r: rand(.3, 1.7), y: Math.random(), v: rand(.02, .06) }));

function drawFlower(t, age) {
  const scale = Math.min(W/2.5, H/3.9)*view.zoom, cy = H*.52, P = (x, y, z) => project(x, y, z, scale, cy);
  hits = [];
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  for (const w of ring) {
    const a = w.a + t*.15*(w.n % 2 ? 1 : -1), q = P(Math.cos(a)*w.r, 1.03, Math.sin(a)*w.r);
    ctx.globalAlpha = ease(age - w.n*.2) * clamp(.5 + q.z*.3, .15, .9);
    ctx.fillStyle = w.n % 2 ? "#ffd479" : "#8fb8ff"; ctx.font = `${Math.max(9, scale*.058*q.p)}px sans-serif`;
    ctx.fillText(C.FLOWER_WORDS[w.i % C.FLOWER_WORDS.length], q.x, q.y);
  }
  ctx.globalCompositeOperation = "lighter";
  ctx.fillStyle = "#5a96ff";
  for (const v of vase) if (v.k < age/1.5) { const q = P(v.x, v.y, v.z), s = 2.3*q.p*view.zoom; ctx.globalAlpha = clamp(.35 + q.z*.4, .18, .85); ctx.fillRect(q.x, q.y, s, s); }
  const grow = ease((age - 1)/2);
  ctx.strokeStyle = "#3ce08e"; ctx.lineWidth = 2.4*view.zoom; ctx.globalAlpha = .85;
  for (const h of heads) {
    ctx.beginPath();
    for (let k = 0; k <= grow + .002; k += .04) { const q = P(h.x*k*k, .64 + (h.y - .64)*k, h.z*k*k); k ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y); }
    ctx.stroke();
  }
  const bloom = ease((age - 2.4)/2);
  if (bloom > 0) for (const h of heads) {
    const c = P(h.x, h.y, h.z);
    ctx.strokeStyle = ctx.fillStyle = h.color; ctx.lineWidth = .85;
    for (const [dx, dy, dz] of h.rays) {
      const r = h.r*bloom*(1 + .05*Math.sin(t*2 + dx*9 + h.n)), e = P(h.x + dx*r, h.y + dy*r, h.z + dz*r);
      ctx.globalAlpha = .4; ctx.beginPath(); ctx.moveTo(c.x, c.y); ctx.lineTo(e.x, e.y); ctx.stroke();
      ctx.globalAlpha = .95; ctx.fillRect(e.x - 1, e.y - 1, 2.1, 2.1);
    }
  }
  ctx.fillStyle = "#fff6dc";
  for (const d of seeds) {
    const k = (d.y + t*d.v) % 1, a = d.a + t*.2, q = P(Math.cos(a)*d.r, 1 - k*2.7, Math.sin(a)*d.r);
    ctx.globalAlpha = ease(age - 3)*.7; ctx.fillRect(q.x, q.y, 2, 2); ctx.fillRect(q.x - 3, q.y - 3, 1.5, 1.5); ctx.fillRect(q.x + 3, q.y - 3, 1.5, 1.5);
  }
  ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = 1;
}

// ---------- переходы ----------
const ORDER = ["heart", "flower", "letter"];
function go(name) {
  scene = name; since = now(); hits = [];
  Object.assign(view, { zoom: 1, angle: 0, tilt: 0 });
  $("intro").style.display = "none";
  $("letter").style.display = name === "letter" ? "flex" : "none";
  $("title").textContent = { heart: C.HEART_TITLE, flower: C.FLOWER_TITLE }[name] || "";
  $("bar").style.display = "flex";
  $("back").style.display = name === "heart" ? "none" : "";
  $("next").style.display = name === "letter" ? "none" : "";
}
$("from").textContent = C.FROM; $("head").textContent = C.HEAD;
$("hello").textContent = C.HELLO; $("text").textContent = C.LETTER; $("sign").textContent = C.SIGN;
$("next").onclick = () => go(ORDER[ORDER.indexOf(scene) + 1]);
$("back").onclick = () => go(ORDER[ORDER.indexOf(scene) - 1]);
$("viewer").onclick = () => $("viewer").style.display = "none";

// ---------- пальцы: крутить и приближать ----------
const fingers = new Map(); let moved = 0;
const zoom = f => view.zoom = clamp(view.zoom*f, .6, 4);
canvas.onpointerdown = e => { moved = fingers.size ? 99 : 0; fingers.set(e.pointerId, { x: e.clientX, y: e.clientY }); canvas.setPointerCapture(e.pointerId); };
canvas.onpointermove = e => {
  const a = fingers.get(e.pointerId); if (!a) return;
  const b = { x: e.clientX, y: e.clientY };
  if (fingers.size === 2) {
    const o = [...fingers].find(([id]) => id !== e.pointerId)[1], d0 = Math.hypot(a.x - o.x, a.y - o.y);
    if (d0 > 0) zoom(Math.hypot(b.x - o.x, b.y - o.y)/d0);
  } else {
    moved += Math.abs(b.x - a.x) + Math.abs(b.y - a.y);
    view.angle += (b.x - a.x)*.01; view.tilt = clamp(view.tilt - (b.y - a.y)*.008, -1.1, 1.1);
  }
  fingers.set(e.pointerId, b);
};
canvas.onpointercancel = e => fingers.delete(e.pointerId);
canvas.onpointerup = e => {
  fingers.delete(e.pointerId);
  if (fingers.size || moved > 8) return;
  const h = [...hits].reverse().find(h => Math.abs(e.clientX - h.x) < h.s/2 && Math.abs(e.clientY - h.y) < h.s/2);
  if (h) setTimeout(() => { $("viewer").querySelector("img").src = sources[h.photo]; $("viewer").style.display = "flex"; }, 50);
};
canvas.addEventListener("wheel", e => { e.preventDefault(); zoom(Math.exp(-e.deltaY*.0015)); }, { passive: false });

// ---------- музыка: music.mp3 или мелодия из кода ----------
let audio, muted = false;
function playBells() {
  if (audio) return;
  audio = new (window.AudioContext || window.webkitAudioContext)();
  const note = (n, at, len, vol) => [[1,1],[2,.3],[3,.1]].forEach(([mult, part]) => {
    const o = audio.createOscillator(), g = audio.createGain();
    o.frequency.value = 440*Math.pow(2, (n - 69)/12)*mult;
    g.gain.setValueAtTime(.0001, at); g.gain.exponentialRampToValueAtTime(vol*part, at + .015); g.gain.exponentialRampToValueAtTime(.0001, at + len);
    o.connect(g); g.connect(audio.destination); o.start(at); o.stop(at + len);
  });
  const melody = [[62,1],[67,1],[67,.5],[69,.5],[67,.5],[66,.5],[64,1],[64,1],[64,1],[69,1],[69,.5],[71,.5],[69,.5],[67,.5],[66,1],[62,1],[62,1],
    [71,1],[71,.5],[72,.5],[71,.5],[69,.5],[67,1],[64,1],[62,.5],[62,.5],[64,1],[69,1],[66,1],[67,3]];
  (function loop() {
    let at = audio.currentTime + .1;
    for (const [n, len] of melody) { note(n + 12, at, 1.4, .12); at += len*.42; }
    setTimeout(loop, (at - audio.currentTime + 1.2)*1000);
  })();
}
$("sound").onclick = () => {
  muted = !muted; $("music").muted = muted;
  if (audio) muted ? audio.suspend() : audio.resume();
  $("sound").textContent = muted ? "🔇" : "🔊";
};
$("start").onclick = () => { $("music").play().catch(playBells); go("heart"); };

let last = now();
(function frame() {
  const t = now(), dt = Math.min(t - last, .05), age = t - since; last = t;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (!fingers.size && (scene === "flower" || (scene === "heart" && age > 4))) view.angle += dt*(.15 + .5*Math.abs(Math.sin(view.angle)));
  if (scene === "heart") background(...C.HEART_BG);
  else if (scene === "flower") background("#141a3c", "#020308");
  else background("#1b2a5c", "#03040c");
  if (scene === "heart") drawHeart(t, age);
  if (scene === "flower") drawFlower(t, age);
  snow(t, dt);
  requestAnimationFrame(frame);
})();
