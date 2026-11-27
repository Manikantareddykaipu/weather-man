/* fx.js: the cinematic layer (sky, clouds, jet, Weather Man, sound and story).
   script.js calls startFlight(), showWeather(), showError() and cityNotFound(). */

const $ = (id) => document.getElementById(id);
const rnd = (a, b) => a + Math.random() * (b - a);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const mk = (tag, cls, text) => {
  const n = document.createElement(tag);
  n.className = cls;
  n.textContent = text;
  return n;
};

const stage = $("stage");
const world = $("world");
const canvas = $("fx");
const g = canvas.getContext("2d");
const planeEl = $("plane");
const nozzleEl = $("nozzle");
const wmX = $("wm-x");
const wmY = $("wm-y");
const wmSvg = $("wm");
const bubble = $("bubble");
const banner = $("banner");
const resultEl = $("result");
const titleEl = $("title");
const flashEl = $("flash");
const form = $("cityform");
const input = $("userinput");

let W = 0, H = 0;
function resize() {
  W = canvas.width = innerWidth;
  H = canvas.height = innerHeight;
}
addEventListener("resize", resize);
resize();

const planeW = () => planeEl.offsetWidth || 420;
const HOVER = () => ({ x: W / 2 - planeW() / 2, y: H * 0.14, s: 1, r: 0 });
const feetY = () => H * 0.84; // Weather Man's feet sit at 16vh from the bottom

/* ---------- soft sprites for cloud, fog and smoke puffs ---------- */
function makeSprite(rgb) {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const x = c.getContext("2d");
  const grd = x.createRadialGradient(64, 64, 2, 64, 64, 63);
  grd.addColorStop(0, `rgba(${rgb},0.95)`);
  grd.addColorStop(0.45, `rgba(${rgb},0.5)`);
  grd.addColorStop(1, `rgba(${rgb},0)`);
  x.fillStyle = grd;
  x.beginPath();
  x.arc(64, 64, 63, 0, Math.PI * 2);
  x.fill();
  return c;
}
const SPRITE = {
  white: makeSprite("246,249,255"),
  grey: makeSprite("112,124,140"),
  dark: makeSprite("48,56,68"),
  fog: makeSprite("236,241,244"),
  gold: makeSprite("255,214,102"),
};

/* ---------- particles ---------- */
const parts = [];
let weatherField = "none"; // full-page weather: none | rain | storm | snow | fog
let trailKind = "off";     // what the jet throws out of its tail
let warpOn = false;        // speed lines during flybys
let speed = 1, speedTarget = 1; // parallax speed, boosted while flying
let fieldAcc = 0, warpAcc = 0, trailAcc = 0;
let bolt = null;
let stormTimer = null;
const nozzle = { x: 0, y: 0 };

const puff = (x, y, spr, s0, s1, a, life, vx = 0, vy = 0) =>
  parts.push({ k: "puff", x, y, vx, vy, spr, s0, s1, a, life, age: 0 });
const drop = (x, y, vx, vy, a, life) =>
  parts.push({ k: "drop", x, y, vx, vy, a, life, age: 0 });
const flake = (x, y, vx, vy, r, life) =>
  parts.push({ k: "flake", x, y, vx, vy, r, ph: rnd(0, 6.28), life, age: 0 });
const spark = (x, y, vx, vy, life) =>
  parts.push({ k: "spark", x, y, vx, vy, life, age: 0 });
const splash = (x, y) => parts.push({ k: "splash", x, y, life: 0.4, age: 0 });
const streak = (y) =>
  parts.push({ k: "streak", x: W + 40, y, len: rnd(160, 380), vx: -rnd(1400, 2000), a: rnd(0.25, 0.6), life: 0.6, age: 0 });

function step(dt) {
  for (let i = parts.length - 1; i >= 0; i--) {
    const p = parts[i];
    p.age += dt;
    if (p.age >= p.life) {
      parts.splice(i, 1);
      continue;
    }
    if (p.k === "puff") {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    } else if (p.k === "drop") {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.y > H * 0.9) {
        if (Math.random() < 0.6) splash(p.x, H * 0.9);
        parts.splice(i, 1);
      }
    } else if (p.k === "flake") {
      p.x += (p.vx + Math.sin(p.age * 2 + p.ph) * 26) * dt;
      p.y += p.vy * dt;
      if (p.y > H + 20) parts.splice(i, 1);
    } else if (p.k === "spark") {
      p.vy += 380 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    } else if (p.k === "streak") {
      p.x += p.vx * dt;
    }
  }
}

function draw() {
  g.clearRect(0, 0, W, H);
  for (const p of parts) {
    const t = p.age / p.life;
    if (p.k === "puff") {
      const s = p.s0 + (p.s1 - p.s0) * t;
      const fade = t < 0.15 ? t / 0.15 : 1 - (t - 0.15) / 0.85;
      g.globalAlpha = p.a * fade;
      g.drawImage(p.spr, p.x - s / 2, p.y - s / 2, s, s);
    } else if (p.k === "drop") {
      g.globalAlpha = p.a;
      g.strokeStyle = "#cfe6ff";
      g.lineWidth = 1.3;
      g.beginPath();
      g.moveTo(p.x, p.y);
      g.lineTo(p.x - p.vx * 0.03, p.y - p.vy * 0.03);
      g.stroke();
    } else if (p.k === "flake") {
      g.globalAlpha = 0.9;
      g.fillStyle = "#ffffff";
      g.beginPath();
      g.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      g.fill();
    } else if (p.k === "spark") {
      g.globalAlpha = 1 - t;
      g.drawImage(SPRITE.gold, p.x - 9, p.y - 9, 18, 18);
    } else if (p.k === "splash") {
      g.globalAlpha = 1 - t;
      g.strokeStyle = "#dcefff";
      g.lineWidth = 1.5;
      g.beginPath();
      g.ellipse(p.x, p.y, 4 + t * 26, 1 + t * 6, 0, 0, Math.PI * 2);
      g.stroke();
    } else if (p.k === "streak") {
      g.globalAlpha = p.a * (1 - t);
      g.strokeStyle = "#ffffff";
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(p.x, p.y);
      g.lineTo(p.x + p.len, p.y);
      g.stroke();
    }
  }
  g.globalAlpha = 1;
  drawBolt();
}

/* ---------- jet trail: a white contrail, plus the weather it is carrying ---------- */
function emitTrail(dt) {
  if (trailKind === "off") return;
  const r = nozzleEl.getBoundingClientRect();
  nozzle.x = r.left + r.width / 2;
  nozzle.y = r.top + r.height / 2;
  trailAcc += dt * 30;
  while (trailAcc >= 1 && parts.length < 1500) {
    trailAcc -= 1;
    const x = nozzle.x, y = nozzle.y;
    // every jet leaves a white smoke trail, like a fighter
    puff(x, y + rnd(-3, 3), SPRITE.white, rnd(12, 20), rnd(56, 84), 0.5, rnd(2.6, 3.8), rnd(-90, -160), rnd(-14, 6));
    switch (trailKind) {
      case "rain":
        drop(x, y, rnd(-70, -120), rnd(300, 420), 0.5, 2.2);
        puff(x, y, SPRITE.grey, rnd(18, 28), rnd(80, 120), 0.45, rnd(2, 3), rnd(-100, -170), rnd(-8, 26));
        break;
      case "storm":
        drop(x, y, rnd(-120, -180), rnd(380, 520), 0.6, 2.2);
        puff(x, y, SPRITE.dark, rnd(26, 40), rnd(110, 160), 0.6, rnd(2.5, 3.5), rnd(-140, -220), rnd(-8, 20));
        if (Math.random() < 0.2) spark(x, y, rnd(-220, -80), rnd(-120, 60), 0.5);
        break;
      case "snow":
        flake(x, y, rnd(-60, -20), rnd(30, 70), rnd(1.6, 3.2), 5);
        break;
      case "fog":
        puff(x, y, SPRITE.fog, rnd(90, 130), rnd(180, 240), 0.32, rnd(4.5, 6.5), rnd(-40, -80), rnd(-6, 6));
        break;
      case "sunny":
        spark(x, y, rnd(-180, -60), rnd(-70, 30), rnd(0.6, 1.0));
        break;
      case "cloudy":
        puff(x, y, SPRITE.grey, rnd(40, 60), rnd(120, 160), 0.35, rnd(3, 4.5), rnd(-60, -110), rnd(-10, 10));
        break;
      default:
        break; // contrail only
    }
  }
}

/* ---------- lightning: branching bolts that fade out ---------- */
function makeBolt(x1, y1, x2, y2, lw, depth, out) {
  if (depth <= 0 || Math.hypot(x2 - x1, y2 - y1) < 10) {
    out.push([x1, y1, x2, y2, lw]);
    return;
  }
  const mx = (x1 + x2) / 2 + rnd(-22, 22);
  const my = (y1 + y2) / 2 + rnd(-6, 6);
  makeBolt(x1, y1, mx, my, lw, depth - 1, out);
  makeBolt(mx, my, x2, y2, lw, depth - 1, out);
  if (depth > 3 && Math.random() < 0.4) {
    makeBolt(mx, my, mx + rnd(-160, 160), my + rnd(100, 220), lw * 0.5, depth - 3, out);
  }
}
function drawBolt() {
  if (!bolt) return;
  const t = (performance.now() - bolt.t0) / 1000;
  if (t > 0.5) {
    bolt = null;
    return;
  }
  g.globalAlpha = 1 - t * 2;
  g.shadowColor = "#bcd6ff";
  g.shadowBlur = 24;
  g.strokeStyle = "#f4f8ff";
  for (const s of bolt.segs) {
    g.lineWidth = s[4];
    g.beginPath();
    g.moveTo(s[0], s[1]);
    g.lineTo(s[2], s[3]);
    g.stroke();
  }
  g.shadowBlur = 0;
  g.globalAlpha = 1;
}

/* ---------- full-page weather fields ---------- */
function fieldSpawn(dt) {
  if (weatherField === "rain" || weatherField === "storm") {
    fieldAcc += (weatherField === "storm" ? 260 : 170) * dt;
    const wind = weatherField === "storm" ? 260 : 90;
    while (fieldAcc >= 1 && parts.length < 1600) {
      fieldAcc -= 1;
      drop(rnd(-120, W + 120), rnd(-40, 0), wind, rnd(900, 1300), rnd(0.25, 0.6), 2.2);
    }
  } else if (weatherField === "snow") {
    fieldAcc += 60 * dt;
    while (fieldAcc >= 1 && parts.length < 1600) {
      fieldAcc -= 1;
      flake(rnd(0, W), rnd(-30, 0), rnd(-25, 25), rnd(70, 120), rnd(1.6, 3.8), 16);
    }
  } else if (weatherField === "fog") {
    fieldAcc += 0.9 * dt;
    while (fieldAcc >= 1) {
      fieldAcc -= 1;
      puff(rnd(-300, W), rnd(H * 0.35, H), SPRITE.fog, 320, 520, 0.2, 9, rnd(25, 55), rnd(-4, 4));
    }
  }
}
function warpSpawn(dt) {
  if (!warpOn) return;
  warpAcc += 45 * dt;
  while (warpAcc >= 1) {
    warpAcc -= 1;
    streak(rnd(0, H));
  }
}

/* ---------- main render loop ---------- */
let last = performance.now();
function loop(now) {
  const dt = Math.min((now - last) / 1000, 0.05);
  last = now;
  speed += (speedTarget - speed) * Math.min(1, dt * 2.5);
  fieldSpawn(dt);
  warpSpawn(dt);
  emitTrail(dt);
  step(dt);
  draw();
  scenery(dt);
  requestAnimationFrame(loop);
}

/* ---------- parallax clouds and hills ---------- */
const clouds = [];
let farX = 0, nearX = 0;
function buildClouds() {
  const host = $("clouds");
  for (let i = 0; i < 16; i++) {
    const node = document.createElement("div");
    node.className = "cloud";
    const depth = Math.random(); // 0 = far away, 1 = close
    const w = 170 + depth * 300;
    node.style.width = w + "px";
    node.style.opacity = (0.35 + depth * 0.6).toFixed(2);
    node.innerHTML = '<svg viewBox="0 0 300 120"><use href="#cloud-shape"/></svg>';
    const c = { node, w, depth, x: rnd(-200, W + 200), y: rnd(0.03, 0.6) };
    node.style.top = c.y * H + "px";
    host.appendChild(node);
    clouds.push(c);
  }
}
function scenery(dt) {
  for (const c of clouds) {
    c.x -= (14 + c.depth * 110) * speed * dt;
    if (c.x < -c.w - 20) {
      c.x = W + rnd(0, 200);
      c.y = rnd(0.03, 0.6);
      c.node.style.top = c.y * H + "px";
    }
    c.node.style.transform = `translate3d(${c.x}px,0,0)`;
  }
  farX -= 26 * speed * dt;
  nearX -= 70 * speed * dt;
  if (farX <= -W) farX += W;
  if (nearX <= -W) nearX += W;
  $("band-far").style.transform = `translate3d(${farX}px,0,0)`;
  $("band-near").style.transform = `translate3d(${nearX}px,0,0)`;
}

/* ---------- weather tables (your switch output maps to these) ---------- */
const SCENE_OF = {
  sunny: "sunny", cloudy: "cloudy", fog: "fog", drizzle: "rain", rain: "rain",
  "rain showers": "rain", snow: "snow", "snow showers": "snow", thunderstorm: "storm", unknown: "cloudy",
};
const ICON = { sunny: "☀️", cloudy: "⛅", fog: "🌫️", rain: "🌧️", snow: "❄️", storm: "⛈️" };
const FIELD = { sunny: "none", cloudy: "none", fog: "fog", rain: "rain", snow: "snow", storm: "storm" };
const TRAIL = { sunny: "sunny", cloudy: "cloudy", fog: "fog", rain: "rain", snow: "snow", storm: "storm" };
const LINES = {
  sunny: [
    "Rise and shine, sunshine! Sunglasses are not optional today.",
    "Pro tip: be nice to the sun. It's doing its best up there.",
    "I'd wave at the sun, but it's way too bright to look at.",
  ],
  cloudy: [
    "The sky is wearing a grey sweater today.",
    "Lots of clouds, zero drama. A light jacket will do.",
    "Even the clouds look bored. Honestly, same.",
  ],
  fog: [
    "I can't see my own cape in this fog!",
    "Drive slow. The road is hiding behind a curtain.",
    "Spooky weather! Somebody call the ghost hunters.",
  ],
  rain: [
    "Huhu! It's raining! The sky is leaking!",
    "Grab an umbrella. Or a bucket. Either works.",
    "Don't worry, my cape is waterproof. Mostly.",
  ],
  snow: [
    "Brrr! It's snowing! Hide the hot chocolate... then drink it.",
    "Build a snowman and give him a tiny cape.",
    "I told the penguins to stay home today.",
  ],
  storm: [
    "WHOA! Thunder! Hold on to your hats!",
    "The clouds are having a tantrum up there!",
    "Stay inside. Lightning is not a fan of selfies.",
  ],
};

/* ---------- scene control ---------- */
function setScene(scene, isDay) {
  stage.classList.remove("scene-sunny", "scene-cloudy", "scene-fog", "scene-rain", "scene-snow", "scene-storm");
  stage.classList.add("scene-" + scene);
  stage.classList.toggle("night", !isDay);
  stage.classList.toggle("fog-on", scene === "fog");
}
function setWeather(field) {
  weatherField = field;
  fieldAcc = 0;
  clearTimeout(stormTimer);
  if (field === "storm") stormLoop();
}
function stormLoop() {
  if (weatherField !== "storm") return;
  strike();
  stormTimer = setTimeout(stormLoop, rnd(3500, 7000));
}
function strike() {
  const segs = [];
  makeBolt(rnd(W * 0.2, W * 0.8), -10, rnd(W * 0.3, W * 0.7), H * 0.78, 2.6, 7, segs);
  bolt = { segs, t0: performance.now() };
  flashEl.animate(
    [{ opacity: 0.8 }, { opacity: 0.12, offset: 0.3 }, { opacity: 0.55, offset: 0.4 }, { opacity: 0 }],
    { duration: 700, easing: "ease-out" }
  );
  shakeWorld();
  setTimeout(thunder, rnd(350, 1100));
}
function shakeWorld() {
  world.classList.remove("shake");
  void world.offsetWidth;
  world.classList.add("shake");
}

/* ---------- sound: generated live in the browser, no files needed ---------- */
let ac = null, master = null, sfxBus = null, ambBus = null, musicBus = null, noiseBuf = null;
let rainBed = null, windBed = null, jet = null;
let birdTimer = null, musicTimer = null, nextBar = 0, barIdx = 0;
let muted = false;
let voice = "speech"; // "speech" = the real words (default), "blip" = cartoon sounds only

// Browsers only allow sound after a click or tap, so this runs from the start button.
function unlock() {
  if (ac) {
    ac.resume();
    return;
  }
  ac = new (window.AudioContext || window.webkitAudioContext)();
  master = ac.createGain();
  master.gain.value = 0.9;
  master.connect(ac.destination);
  sfxBus = ac.createGain();
  sfxBus.gain.value = 0.9;
  sfxBus.connect(master);
  ambBus = ac.createGain(); // engine, rain, wind and music share this bus so we can duck them
  ambBus.gain.value = 1;
  ambBus.connect(master);
  musicBus = ac.createGain();
  musicBus.gain.value = 0;
  musicBus.connect(ambBus);

  noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;

  rainBed = loopNoise("bandpass", 3200, 0.6);
  windBed = loopNoise("lowpass", 500, 0.7);
  const roar = loopNoise("lowpass", 900, 0.7);
  const o = ac.createOscillator();
  o.type = "sawtooth";
  o.frequency.value = 160;
  const og = ac.createGain();
  og.gain.value = 0;
  o.connect(og).connect(ambBus);
  o.start();
  jet = { roar, o, og };
  ambience("cloudy");
}

function loopNoise(type, f, q) {
  const s = ac.createBufferSource();
  s.buffer = noiseBuf;
  s.loop = true;
  const flt = ac.createBiquadFilter();
  flt.type = type;
  flt.frequency.value = f;
  flt.Q.value = q;
  const gn = ac.createGain();
  gn.gain.value = 0;
  s.connect(flt).connect(gn).connect(ambBus);
  s.start();
  return { g: gn, f: flt };
}

// one-shot noise hit (whooshes, thumps, thunder)
function noiseHit({ type = "bandpass", f0, f1, q = 1, dur, peak, when = 0 }) {
  if (!ac) return;
  const t = ac.currentTime + when;
  const s = ac.createBufferSource();
  s.buffer = noiseBuf;
  const flt = ac.createBiquadFilter();
  flt.type = type;
  flt.Q.value = q;
  flt.frequency.setValueAtTime(f0, t);
  if (f1) flt.frequency.exponentialRampToValueAtTime(f1, t + dur);
  const gn = ac.createGain();
  gn.gain.setValueAtTime(0.0001, t);
  gn.gain.linearRampToValueAtTime(peak, t + Math.min(0.06, dur * 0.25));
  gn.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(flt).connect(gn).connect(sfxBus);
  s.start(t, Math.random());
  s.stop(t + dur + 0.05);
}

// one-shot tone with a pitch slide (boings, blips, chimes)
function toneHit({ type = "sine", f0, f1, dur, peak, when = 0 }) {
  if (!ac) return;
  const t = ac.currentTime + when;
  const o = ac.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(f0, t);
  if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  const gn = ac.createGain();
  gn.gain.setValueAtTime(0.0001, t);
  gn.gain.linearRampToValueAtTime(peak, t + 0.01);
  gn.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(gn).connect(sfxBus);
  o.start(t);
  o.stop(t + dur + 0.05);
}

const whoosh = () => noiseHit({ type: "bandpass", f0: 200, f1: 2600, q: 1.2, dur: 1.4, peak: 0.5 });
const riser = (sec) => noiseHit({ type: "bandpass", f0: 120, f1: 5000, q: 1.4, dur: sec, peak: 0.45 });
const flap = () => noiseHit({ type: "highpass", f0: 1500, f1: 4000, q: 0.5, dur: 0.25, peak: 0.25 });
function thump() {
  toneHit({ f0: 120, f1: 38, dur: 0.55, peak: 0.9 });
  noiseHit({ type: "lowpass", f0: 400, f1: 80, q: 0.7, dur: 0.3, peak: 0.5 });
}
function boing() {
  toneHit({ type: "triangle", f0: 260, f1: 900, dur: 0.18, peak: 0.25 });
  toneHit({ type: "triangle", f0: 900, f1: 300, dur: 0.45, peak: 0.2, when: 0.18 });
}
function thunder() {
  noiseHit({ type: "lowpass", f0: 200, f1: 50, q: 0.6, dur: 3.2, peak: 0.9 });
  toneHit({ f0: 55, f1: 28, dur: 2.6, peak: 0.5 });
}
function chime() {
  [1047, 1319, 1568, 2093].forEach((f, i) => toneHit({ f0: f, dur: 0.9, peak: 0.14, when: i * 0.11 }));
}
function chirp() {
  if (!ac || muted) return;
  const base = rnd(2400, 3400);
  for (let i = 0; i < 3; i++) toneHit({ f0: base, f1: base * 1.4, dur: 0.1, peak: 0.05, when: i * 0.14 });
}
// Cartoon voice: each letter becomes a short sung sound. Vowels are a tone shaped
// by two filters (like a mouth), consonants are small clicks. The pitch changes per
// letter, so it sounds like a silly character talking instead of a robot reading text.
const MOUTH = { a: [820, 1250], e: [520, 1900], i: [320, 2400], o: [520, 920], u: [360, 820] };
function babble(ch, loud) {
  if (!ac || muted || voice !== "blip") return;
  const c = ch.toLowerCase();
  if (!/[a-z0-9]/.test(c)) return;
  const t = ac.currentTime;
  const pitch = (250 + (c.charCodeAt(0) % 13) * 22) * (loud ? 1.35 : 1) * (0.9 + Math.random() * 0.2);
  const mouth = MOUTH[c];
  if (!mouth) {
    noiseHit({ type: "bandpass", f0: 1800 + Math.random() * 1500, q: 2, dur: 0.05, peak: 0.3 });
    return;
  }
  const o = ac.createOscillator();
  o.type = "sawtooth";
  o.frequency.setValueAtTime(pitch * 0.85, t);
  o.frequency.exponentialRampToValueAtTime(pitch * 1.25, t + 0.06);
  o.frequency.exponentialRampToValueAtTime(pitch * 0.95, t + 0.13);
  const f1 = ac.createBiquadFilter(), f2 = ac.createBiquadFilter();
  f1.type = "bandpass";
  f2.type = "bandpass";
  f1.frequency.value = mouth[0];
  f1.Q.value = 5;
  f2.frequency.value = mouth[1];
  f2.Q.value = 7;
  const mix = ac.createGain();
  mix.gain.value = 2.5;
  const env = ac.createGain();
  env.gain.setValueAtTime(0.0001, t);
  env.gain.linearRampToValueAtTime(0.35, t + 0.015);
  env.gain.setValueAtTime(0.35, t + 0.07);
  env.gain.exponentialRampToValueAtTime(0.0001, t + 0.15);
  o.connect(f1).connect(mix);
  o.connect(f2).connect(mix);
  mix.connect(env).connect(sfxBus);
  o.start(t);
  o.stop(t + 0.17);
}
// lowers the engine, rain, wind and music while Weather Man talks, so his voice comes through
function duck(on) {
  if (!ac) return;
  ambBus.gain.setTargetAtTime(on ? 0.2 : 1, ac.currentTime, 0.15);
}

function ambience(scene) {
  if (!ac) return;
  const t = ac.currentTime;
  rainBed.g.gain.setTargetAtTime({ rain: 0.16, storm: 0.26 }[scene] || 0, t, 0.8);
  windBed.g.gain.setTargetAtTime(
    { sunny: 0.05, cloudy: 0.08, fog: 0.05, rain: 0.07, snow: 0.1, storm: 0.2 }[scene] || 0.05, t, 0.8
  );
  clearInterval(birdTimer);
  birdTimer = null;
  if (scene === "sunny") birdTimer = setInterval(chirp, 2600);
}

// jet engine: level 0 (idle) to 1 (full afterburner)
function setJet(level) {
  if (!ac || !jet) return;
  const t = ac.currentTime;
  jet.roar.g.gain.setTargetAtTime(0.02 + 0.3 * level, t, 0.4);
  jet.roar.f.frequency.setTargetAtTime(500 + 900 * level, t, 0.4);
  jet.o.frequency.setTargetAtTime(150 + 170 * level, t, 0.4);
  jet.og.gain.setTargetAtTime(0.012 * level, t, 0.4);
}

/* ---------- background theme: a simple cinematic loop (minor chords, plucked arpeggio) ---------- */
const CHORDS = [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]]; // Am, F, C, G
const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);

function pad(f, t0, dur, peak = 0.018) {
  const o = ac.createOscillator();
  o.type = "sawtooth";
  o.frequency.value = f;
  const lp = ac.createBiquadFilter();
  lp.type = "lowpass";
  lp.frequency.value = 900;
  const gn = ac.createGain();
  gn.gain.setValueAtTime(0, t0);
  gn.gain.linearRampToValueAtTime(peak, t0 + 0.6);
  gn.gain.linearRampToValueAtTime(0, t0 + dur);
  o.connect(lp).connect(gn).connect(musicBus);
  o.start(t0);
  o.stop(t0 + dur + 0.05);
}
function pluck(f, t0) {
  const o = ac.createOscillator();
  o.type = "triangle";
  o.frequency.value = f;
  const gn = ac.createGain();
  gn.gain.setValueAtTime(0.0001, t0);
  gn.gain.exponentialRampToValueAtTime(0.05, t0 + 0.01);
  gn.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.35);
  o.connect(gn).connect(musicBus);
  o.start(t0);
  o.stop(t0 + 0.4);
}
function scheduleMusic() {
  const bar = 2.4;
  while (nextBar < ac.currentTime + 0.5) {
    const ch = CHORDS[barIdx % CHORDS.length];
    ch.forEach((m) => pad(mtof(m), nextBar, bar));
    pad(mtof(ch[0] - 12), nextBar, bar, 0.04); // low root note
    const pattern = [0, 1, 2, 1, 0, 2, 1, 2];
    for (let i = 0; i < 8; i++) {
      const note = ch[pattern[i]] + (i >= 6 ? 12 : 0);
      pluck(mtof(note), nextBar + (i * bar) / 8);
    }
    nextBar += bar;
    barIdx++;
  }
}
function musicOn() {
  if (!ac) return;
  musicBus.gain.setTargetAtTime(0.3, ac.currentTime, 2);
  nextBar = ac.currentTime + 0.2;
  musicTimer = setInterval(scheduleMusic, 300);
}

/* ---------- speech: the real words, read aloud by the browser ---------- */
let chosenVoice = null;
const VOICE_PREFS = [/Google UK English Male/i, /Microsoft (Guy|David|Mark)/i, /Daniel/i, /Google US English/i, /Alex/i, /Samantha/i];
function pickVoice() {
  if (!("speechSynthesis" in window)) return null;
  const list = speechSynthesis.getVoices();
  for (const re of VOICE_PREFS) {
    const v = list.find((x) => re.test(x.name));
    if (v) return v;
  }
  return list.find((x) => /^en/i.test(x.lang)) || null;
}
if ("speechSynthesis" in window) {
  chosenVoice = pickVoice();
  speechSynthesis.onvoiceschanged = () => {
    chosenVoice = pickVoice();
  };
}
// resolves when the line has been spoken (or after a safety timeout)
function speakLine(text) {
  return new Promise((resolve) => {
    if (voice !== "speech" || muted || !("speechSynthesis" in window)) return resolve();
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.volume = 1;  // the loudest the browser allows
    u.rate = 1.05; // a touch quicker than normal, so it never drags
    u.pitch = 1.2; // a bit brighter, like a hero
    if (chosenVoice) u.voice = chosenVoice;
    u.onend = resolve;
    u.onerror = resolve;
    setTimeout(resolve, text.length * 120 + 3000);
    speechSynthesis.speak(u);
  });
}

/* ---------- state for the story ---------- */
let wmPx = 0;
let started = false;
let arrivalDone = false;
let arrivalResolve = null;
let arrivalPromise = null;

/* ---------- plane motion ---------- */
const tf = (f) => `translate(${f.x ?? 0}px, ${f.y ?? 0}px) rotate(${f.r ?? 0}deg) scale(${f.s ?? 1})`;
function fly(frames, dur, easing = "ease-in-out") {
  const a = planeEl.animate(frames.map((f) => ({ transform: tf(f) })), { duration: dur, easing, fill: "forwards" });
  return a.finished.then(() => {
    planeEl.style.transform = tf(frames[frames.length - 1]);
    a.cancel();
  });
}

async function flyPass() {
  const y = H * rnd(0.12, 0.3);
  planeEl.style.opacity = "1";
  speedTarget = 9;
  warpOn = true;
  whoosh();
  await fly(
    [{ x: -planeW() - 80, y, s: 1, r: -2 }, { x: W + 80, y: y - H * 0.08, s: 1.08, r: -9 }],
    2400,
    "cubic-bezier(0.4, 0, 0.5, 1)"
  );
  warpOn = false;
  speedTarget = 1;
  planeEl.style.opacity = "0";
  await sleep(250);
}

async function landing() {
  const h = HOVER();
  planeEl.style.opacity = "1";
  await fly(
    [{ x: -planeW() - 80, y: H * 0.26, s: 0.9, r: -5 }, { x: h.x - 160, y: H * 0.2, s: 1, r: 3 }, h],
    2600,
    "ease-out"
  );
}

async function planeExit() {
  trailKind = "off";
  setJet(0.25);
  await fly([HOVER(), { x: W + 180, y: -H * 0.12, s: 1.15, r: -16 }], 2200, "ease-in");
  planeEl.style.opacity = "0";
  planeEl.classList.remove("flying");
  setJet(0.05);
}

/* ---------- Weather Man: sideways movement, jumps, talking and dancing ---------- */
const sideW = () => Math.min(W * 0.2, 220);
const sidePx = (i) => [-1, 1, 0][i % 3] * sideW();

function moveWM(px, dur = 1200) {
  const a = wmX.animate(
    [{ transform: `translateX(${wmPx}px)` }, { transform: `translateX(${px}px)` }],
    { duration: dur, easing: "cubic-bezier(0.65, 0, 0.25, 1)", fill: "forwards" }
  );
  return a.finished.then(() => {
    wmPx = px;
    wmX.style.transform = `translateX(${px}px)`;
    a.cancel();
  });
}
function fadeWM(show) {
  const a = wmX.animate([{ opacity: show ? 0 : 1 }, { opacity: show ? 1 : 0 }], { duration: 450, fill: "forwards" });
  return a.finished.then(() => {
    wmX.style.opacity = show ? "1" : "0";
    a.cancel();
  });
}
function dance(on) { wmSvg.classList.toggle("dance", on); }
function talking(on) { wmSvg.classList.toggle("talking", on); }

// Weather Man leaps out of the jet, spins, and lands on the cloud
async function jumpFromPlane() {
  const c = $("cockpit").getBoundingClientRect();
  const dx = c.left + c.width / 2 - W / 2;
  const dy = c.top + c.height / 2 + 60 - feetY();
  wmPx = 0;
  wmX.style.transform = "translateX(0px)";
  wmX.style.opacity = "1";
  wmSvg.classList.add("falling");
  flap();
  const a = wmY.animate(
    [
      { transform: `translate(${dx}px, ${dy}px) rotate(0deg) scale(0.6)`, opacity: 0, offset: 0 },
      { transform: `translate(${dx * 0.55}px, ${dy * 0.55 - 40}px) rotate(170deg) scale(0.85)`, opacity: 1, offset: 0.45 },
      { transform: "translate(0px, 0px) rotate(360deg) scale(1)", opacity: 1, offset: 1 },
    ],
    { duration: 1500, easing: "cubic-bezier(0.5, 0, 0.9, 0.6)", fill: "forwards" }
  );
  await a.finished;
  a.cancel();
  wmSvg.classList.remove("falling");
  await impact();
}

async function impact() {
  const k = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--k")) || 1;
  thump();
  setTimeout(boing, 160);
  burst(W / 2, feetY() - 8, "dust");
  shakeWorld();
  wmSvg.animate(
    [
      { transform: `scale(${1.14 * k}, ${0.84 * k})` },
      { transform: `scale(${0.97 * k}, ${1.04 * k})`, offset: 0.5 },
      { transform: `scale(${k})` },
    ],
    { duration: 650, easing: "ease-out" }
  );
  await sleep(650);
}

function burst(x, y, kind) {
  const n = kind === "dust" ? 26 : 14;
  for (let i = 0; i < n; i++) {
    const a = rnd(Math.PI, Math.PI * 2); // upward half circle
    const sp = rnd(120, 360);
    puff(x, y, SPRITE.white, rnd(40, 70), rnd(120, 190), 0.5, rnd(0.8, 1.4), Math.cos(a) * sp, Math.sin(a) * sp * 0.5 - 40);
  }
}

/* ---------- speech bubble: typed letter by letter with blips ---------- */
let speaking = false;
async function say(text) {
  speaking = true;
  duck(true);
  bubble.textContent = "";
  bubble.classList.add("show");
  talking(true);
  const spoken = speakLine(text); // the real words, read aloud (Speech mode)
  const loud = text.includes("!");
  const typed = (async () => {
    for (const ch of text) {
      bubble.textContent += ch;
      if (ch.trim()) babble(ch, loud); // only makes sound in Cartoon mode
      await sleep(ch === " " ? 25 : 40);
      if (".!?".includes(ch)) await sleep(140);
    }
  })();
  await Promise.all([typed, spoken]);
  talking(false);
  speaking = false;
  duck(false);
  await sleep(Math.max(1800, text.length * 50));
  bubble.classList.remove("show");
  await sleep(300);
}

/* ---------- banner (during flights) and title card (movie-style) ---------- */
function flashBanner(text) {
  banner.textContent = "";
  banner.classList.add("show");
  let i = 0;
  const t = setInterval(() => {
    banner.textContent += text[i];
    babble(text[i], true);
    i++;
    if (i >= text.length) clearInterval(t);
  }, 45);
}
function titleCard(text, ms = 2600) {
  titleEl.classList.remove("show");
  const word = titleEl.querySelector(".word");
  word.textContent = "";
  [...text].forEach((ch, i) => {
    const s = document.createElement("span");
    s.textContent = ch === " " ? "\u00a0" : ch;
    s.style.setProperty("--i", i);
    word.appendChild(s);
  });
  void titleEl.offsetWidth; // restart the letter animation
  titleEl.classList.add("show");
  setTimeout(() => titleEl.classList.remove("show"), ms);
}

/* ---------- the weather report (stays on screen until refresh) ---------- */
function countUp(node, to) {
  const t0 = performance.now();
  const dur = 2400;
  (function tick(now) {
    const p = Math.min((now - t0) / dur, 1);
    const e = 1 - Math.pow(1 - p, 3);
    node.textContent = (to * e).toFixed(1) + "°C";
    if (p < 1) requestAnimationFrame(tick);
  })(t0);
}
function showResult(r) {
  resultEl.textContent = "";
  const temp = mk("div", "temp", "0.0°C");
  resultEl.append(
    mk("div", "cond", `${ICON[r.scene]} ${r.label}`),
    temp,
    mk("div", "place", r.place),
    mk("div", "note", "Refresh the page to check another city")
  );
  resultEl.classList.add("show");
  chime();
  countUp(temp, r.temp);
}
function tempLine(t) {
  const v = Math.round(t);
  if (v >= 35) return `Whoa, ${v} degrees! The ice cream is sweating!`;
  if (v <= 5) return `Brrr, only ${v} degrees! My cape is shivering!`;
  return null;
}

// after the report: Weather Man talks while moving from side to side
async function reveal(r) {
  setScene(r.scene, r.isDay);
  setWeather(FIELD[r.scene]);
  ambience(r.scene);
  titleCard(r.label.toUpperCase(), 2800);
  planeExit();
  await sleep(1200);
  showResult(r);
  dance(true);
  const lines = [`Report from ${r.place}!`, ...LINES[r.scene]];
  const tl = tempLine(r.temp);
  if (tl) lines.push(tl);
  for (let i = 0; i < lines.length; i++) {
    await moveWM(sidePx(i), 1300);
    await say(lines[i]);
  }
  wander();
}
// after the talking is done he keeps dancing and drifting until the page is refreshed
function wander() {
  setInterval(() => {
    const s = sideW();
    moveWM([-s, s, 0, s * 0.5, -s * 0.5][Math.floor(Math.random() * 5)], 2400);
  }, 6000);
}

/* ---------- the story: intro, flight, arrival, report ---------- */
async function intro() {
  stage.classList.add("cinema");
  titleCard("WEATHER MAN", 4200);
  riser(3);
  trailKind = "contrail";
  planeEl.classList.add("flying");
  planeEl.style.opacity = "1";
  setJet(0.7);
  // the jet flies toward the camera, growing as it comes
  await fly(
    [{ x: W * 0.82, y: H * 0.4, s: 0.08, r: 0 }, { x: W * 0.42, y: H * 0.3, s: 0.55, r: -3 }, HOVER()],
    6200,
    "ease-out"
  );
  stage.classList.remove("cinema");
  await jumpFromPlane();
  planeEl.classList.remove("flying");
  setJet(0.1);
  planeExit();
  dance(true);
  await say("Hey there! I'm Weather Man!");
  await say("Which city should I fly to?");
  form.classList.add("show");
  input.focus();
}

function startFlight(city) {
  arrivalDone = false;
  arrivalPromise = new Promise((resolve) => (arrivalResolve = resolve));
  form.classList.remove("show");
  bubble.classList.remove("show");
  dance(false);
  talking(false);
  fadeWM(false);
  runFlight(city).catch((err) => console.error(err));
}

async function runFlight(city) {
  flashBanner(`Flying to ${city}!`);
  trailKind = "contrail";
  planeEl.classList.add("flying");
  planeEl.style.opacity = "1";
  setJet(1);
  whoosh();

  // keep flying laps until the data arrives (at least two laps)
  let passes = 0;
  do {
    await flyPass();
    passes++;
  } while (!arrivalDone || passes < 2);

  const r = await arrivalPromise;
  if (r.type === "ok") {
    trailKind = TRAIL[r.scene];          // the jet starts spraying the weather
    flashBanner(`${r.label} incoming!`);
    await flyPass();
  }
  banner.classList.remove("show");
  planeEl.classList.remove("flying");
  await landing();
  await jumpFromPlane();

  if (r.type === "error") {
    setJet(0.1);
    planeExit();
    await say(r.text);
    form.classList.add("show");
    input.focus();
    return;
  }
  await reveal(r);
}

function deliver(payload) {
  if (arrivalDone) return;
  arrivalDone = true;
  arrivalResolve(payload);
}
// called by your script.js
function showWeather(weathercondition, temperature, place, isDay) {
  const scene = SCENE_OF[weathercondition] || "cloudy";
  const label = weathercondition.charAt(0).toUpperCase() + weathercondition.slice(1);
  deliver({ type: "ok", scene, label, temp: temperature, place, isDay });
}
function showError(text) {
  deliver({ type: "error", text });
}
function cityNotFound() {
  showError("Hmm, I can't find that city! Check the spelling and try again?");
}

/* ---------- buttons ---------- */
$("go").addEventListener("click", () => {
  if (started) return;
  started = true;
  unlock();
  musicOn();
  $("start").classList.add("gone");
  intro();
});
$("mute").addEventListener("click", (e) => {
  muted = !muted;
  e.currentTarget.textContent = muted ? "🔇" : "🔊";
  if (ac) master.gain.setTargetAtTime(muted ? 0 : 0.9, ac.currentTime, 0.1);
  if (muted && "speechSynthesis" in window) speechSynthesis.cancel();
});
$("voice").addEventListener("click", (e) => {
  voice = voice === "blip" ? "speech" : "blip";
  e.currentTarget.textContent = voice === "blip" ? "Voice: Cartoon" : "Voice: Speech";
});

$("test").addEventListener("click", () => {
  if (!ac) unlock();
  if (!speaking) say("Testing, one, two! Can you hear your Weather Man?");
});

/* ---------- start the scene ---------- */
buildClouds();
requestAnimationFrame(loop);
