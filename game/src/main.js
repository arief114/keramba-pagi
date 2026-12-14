// Keramba Pagi — Morning Market Ledger.
// A bright-morning fishing game on floating keramba cages: choose your bait
// and spot before you cast (the shadow fish you can see are the ones you are
// hunting), fight the fish on a tension meter, count every catch in the
// ledger, and sell into a market whose prices drift every hour. The ledger,
// journal and shop never leave the screen — what the day is worth is always
// visible, because the market closes at noon.
import { SPECIES, BAITS, SPOTS, UPGRADES, DAYS } from './data.js';
import { sfx } from './audio.js';

const cv = document.getElementById('cv'), ctx = cv.getContext('2d');
const W = 1280, H = 720, SCENE = 856; // right 424px = ledger panel
const shot = new URLSearchParams(location.search).get('shot');

// Deterministic RNG so screenshots and autopilot runs are reproducible.
let seed = 20261214;
const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
const pick = (a) => a[Math.floor(rnd() * a.length)];

const S = {
  mode: 'aim', // aim | cast | wait | bite | fight | caught | dayend | title
  day: 0, clock: 6 * 60, coins: 25, earned: 0, catches: 0,
  basket: [], journal: {}, log: [], bait: 1, spot: 1,
  upgrades: { rod: 0, line: 0, basket: 0 },
  power: 0, powerDir: 1, bobber: null, fish: null, shadows: [],
  tension: 0.5, stamina: 1, dist: 1, msg: '', msgT: 0, t: 0,
  prices: SPECIES.map((s) => s.price), priceHour: 6, sold: 0,
  best: null, escaped: 0, autopilot: false, tab: 'ledger',
};
const basketCap = () => 6 + S.upgrades.basket * 4;
const basketValue = () => S.basket.reduce((a, c) => a + c.value, 0);
const quota = () => DAYS[Math.min(S.day, DAYS.length - 1)].quota;
const fmtClock = () => `${String(Math.floor(S.clock / 60)).padStart(2, '0')}:${String(S.clock % 60).padStart(2, '0')}`;

function driftPrices() {
  const h = Math.floor(S.clock / 60);
  if (h === S.priceHour) return;
  S.priceHour = h;
  S.prices = SPECIES.map((s) => Math.max(1, Math.round(s.price * (0.75 + rnd() * 0.7))));
  say(`Harga pasar berubah jam ${h}:00 — cek ledger!`);
}
function say(m) { S.msg = m; S.msgT = 3.2; }

function spawnShadows() {
  S.shadows = [];
  for (let i = 0; i < 7; i++) {
    const sp = weightedSpecies();
    S.shadows.push({ sp, x: 120 + rnd() * 640, y: 470 + rnd() * 190, vx: (rnd() - 0.5) * 26, ph: rnd() * 9 });
  }
}
function weightedSpecies() {
  const bait = BAITS[S.bait], spot = SPOTS[S.spot];
  let total = 0; const w = SPECIES.map((s) => {
    let x = (6 - s.rarity) * bait.boost[s.depth];
    if (s.depth === spot.depth) x *= 3; else if (Math.abs(s.depth - spot.depth) === 2) x *= 0.25;
    total += x; return x;
  });
  let r = rnd() * total;
  for (let i = 0; i < SPECIES.length; i++) { r -= w[i]; if (r <= 0) return SPECIES[i]; }
  return SPECIES[4];
}

function cast() {
  if (S.coins < BAITS[S.bait].price) { say('Koin tak cukup untuk umpan — jual ikan dulu (V)'); return; }
  if (S.basket.length >= basketCap()) { say('Keranjang penuh — jual dulu (V)'); return; }
  S.coins -= BAITS[S.bait].price;
  S.mode = 'cast'; S.power = 0; S.powerDir = 1; sfx.cast();
}
function releaseCast() {
  const tx = 240 + S.power * 520, ty = 500 + S.power * 130;
  S.bobber = { x: 196, y: 392, tx, ty, t: 0 };
  S.mode = 'wait'; S.waitT = 0.8 + rnd() * 2.2;
}
function bite() {
  const near = S.shadows.reduce((a, b) =>
    Math.abs(b.x - S.bobber.tx) < Math.abs(a.x - S.bobber.tx) ? b : a, S.shadows[0]);
  const sp = rnd() < 0.65 ? near.sp : weightedSpecies();
  const kg = +(sp.kg[0] + rnd() * (sp.kg[1] - sp.kg[0])).toFixed(2);
  S.fish = { sp, kg, x: S.bobber.tx, y: S.bobber.ty, ph: 0 };
  S.mode = 'bite'; S.biteT = 0.9; sfx.bite(); say('Ikan menyambar! Tekan SPASI / klik!');
}
function hook() {
  S.mode = 'fight'; S.tension = 0.45; S.stamina = 1; S.dist = 1;
  say(`${S.fish.sp.name} ${S.fish.kg} kg — tahan-lepas jaga tension di hijau!`);
}
function landFish() {
  const { sp, kg } = S.fish;
  const value = Math.max(1, Math.round(S.prices[sp.id] * (0.6 + kg)));
  S.basket.push({ sp, kg, value }); S.catches++;
  S.journal[sp.id] = (S.journal[sp.id] || 0) + 1;
  if (!S.best || value > S.best.value) S.best = { sp, kg, value };
  S.log.unshift(`${fmtClock()} ${sp.name} ${kg}kg · ${value} koin`);
  S.log = S.log.slice(0, 7);
  S.mode = 'caught'; S.caughtT = 1.6; sfx.catch();
  advance(14);
}
function advance(min) {
  S.clock += min; driftPrices();
  if (S.clock >= 12 * 60) endDay();
}
function sellAll() {
  if (!S.basket.length) { say('Keranjang kosong'); return; }
  const v = basketValue();
  S.coins += v; S.earned += v; S.sold += S.basket.length; S.basket = [];
  sfx.coin(); say(`Terjual! +${v} koin dari pasar pagi`);
}
function endDay() {
  sellAll();
  S.mode = 'dayend'; sfx.bell();
}
function nextDay() {
  S.day++; S.clock = 6 * 60; S.priceHour = 6; S.earned = 0;
  S.prices = SPECIES.map((s) => s.price);
  S.mode = 'aim'; spawnShadows();
  say(DAYS[Math.min(S.day, DAYS.length - 1)].label + ` — target ${quota()} koin sebelum 12:00`);
}

// ---------- input ----------
let held = false;
function press() {
  if (S.mode === 'title') { S.mode = 'aim'; return; }
  if (S.mode === 'aim') cast();
  else if (S.mode === 'bite') hook();
  else if (S.mode === 'dayend') nextDay();
  held = true;
}
function release() {
  if (S.mode === 'cast') releaseCast();
  held = false;
}
addEventListener('keydown', (e) => {
  if (e.repeat) return;
  const k = e.key.toLowerCase();
  if (k === ' ' || k === 'enter') { e.preventDefault(); press(); }
  if (k === '1' || k === '2' || k === '3') { S.bait = +k - 1; spawnShadows(); }
  if (k === 'q' || k === 'w' || k === 'e') { S.spot = 'qwe'.indexOf(k); spawnShadows(); }
  if (k === 'v') sellAll();
  if (k === 'tab') { e.preventDefault(); S.tab = S.tab === 'ledger' ? 'journal' : S.tab === 'journal' ? 'shop' : 'ledger'; }
  if (k === 'b' && S.tab === 'shop') buyNext();
});
addEventListener('keyup', (e) => { if (e.key === ' ' || e.key === 'Enter') release(); });
cv.addEventListener('mousedown', (e) => { const r = cv.getBoundingClientRect();
  const x = (e.clientX - r.left) * W / r.width, y = (e.clientY - r.top) * H / r.height;
  if (x > SCENE) { panelClick(x - SCENE, y); return; } press(); });
addEventListener('mouseup', release);
function panelClick(x, y) {
  if (y > 96 && y < 128) S.tab = x < 140 ? 'ledger' : x < 280 ? 'journal' : 'shop';
  else if (S.tab === 'shop' && y > 150 && y < 330) buyNext(Math.floor((y - 150) / 60));
  else if (y > 640) sellAll();
}
function buyNext(idx = -1) {
  const list = UPGRADES.filter((u) => S.upgrades[u.key] < 3);
  const u = idx >= 0 ? UPGRADES[idx] : list[0];
  if (!u || S.upgrades[u.key] >= 3) { say('Sudah maksimal'); return; }
  const price = u.prices[S.upgrades[u.key]];
  if (S.coins < price) { say(`Butuh ${price} koin untuk ${u.name}`); return; }
  S.coins -= price; S.upgrades[u.key]++; sfx.coin();
  say(`${u.name} naik ke level ${S.upgrades[u.key]}!`);
}

// ---------- update ----------
function update(dt) {
  S.t += dt; if (S.msgT > 0) S.msgT -= dt;
  for (const sh of S.shadows) {
    sh.x += sh.vx * dt; sh.ph += dt * 3;
    if (sh.x < 90 || sh.x > 820) sh.vx *= -1;
  }
  if (S.autopilot) autopilot(dt);
  if (S.mode === 'cast') {
    S.power += S.powerDir * dt * 1.4;
    if (S.power > 1) { S.power = 1; S.powerDir = -1; }
    if (S.power < 0) { S.power = 0; S.powerDir = 1; }
  } else if (S.mode === 'wait' && S.bobber) {
    S.bobber.t += dt * 2.2;
    if (S.bobber.t >= 1) { S.waitT -= dt; if (S.waitT <= 0) bite(); }
  } else if (S.mode === 'bite') {
    S.biteT -= dt;
    if (S.biteT <= 0) { S.mode = 'aim'; S.escaped++; say('Lepas! Ikan kabur…'); advance(6); }
  } else if (S.mode === 'fight' && S.fish) {
    const f = S.fish; f.ph += dt * (4 + f.sp.fight * 5);
    const surge = Math.sin(f.ph) * 0.5 + Math.sin(f.ph * 2.7) * 0.3;
    S.tension += ((held ? 0.85 : -0.55) + surge * f.sp.fight * 0.55) * dt;
    S.tension = Math.max(0, Math.min(1.15, S.tension));
    const zone = 0.16 + S.upgrades.rod * 0.045;
    const inGreen = Math.abs(S.tension - 0.55) < zone;
    if (inGreen) { S.stamina -= dt * (0.16 + (held ? 0.1 : 0)); S.dist -= dt * 0.14; }
    else if (S.tension > 0.92) {
      if (f.kg > 1.2 + S.upgrades.line * 1.6 && rnd() < dt * 1.4) {
        S.mode = 'aim'; S.escaped++; sfx.snap(); say('Senar putus! Ikan besar kabur'); advance(8); return;
      }
      S.stamina -= dt * 0.03;
    } else S.stamina = Math.min(1, S.stamina + dt * 0.05);
    f.x += ((196 + S.dist * 480) - f.x) * dt * 2;
    f.y = 520 + Math.sin(f.ph * 2) * 26 + S.dist * 90;
    if (S.stamina <= 0 || S.dist <= 0.05) landFish();
  } else if (S.mode === 'caught') {
    S.caughtT -= dt;
    if (S.caughtT <= 0 && S.mode === 'caught') { S.mode = 'aim'; spawnShadows(); }
  }
}
let autoT = 0;
function autopilot(dt) {
  autoT -= dt; if (autoT > 0) return; autoT = 0.25;
  if (S.mode === 'title') press();
  else if (S.mode === 'aim') { if (S.basket.length >= 4) sellAll(); else press(); }
  else if (S.mode === 'cast' && S.power > 0.55) release();
  else if (S.mode === 'bite') press();
  else if (S.mode === 'fight') held = S.tension < 0.55;
  else if (S.mode === 'dayend') press();
}

// ---------- drawing ----------
const R = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); };
const T = (s, x, y, size = 16, c = '#17352b', bold = false, align = 'left') => {
  ctx.fillStyle = c; ctx.font = `${bold ? '700 ' : ''}${size}px system-ui,sans-serif`;
  ctx.textAlign = align; ctx.fillText(s, x, y); ctx.textAlign = 'left';
};
function fishShape(x, y, len, colour, flip = 1, alpha = 1) {
  ctx.save(); ctx.globalAlpha = alpha; ctx.translate(x, y); ctx.scale(flip, 1);
  ctx.fillStyle = colour;
  ctx.beginPath(); ctx.ellipse(0, 0, len / 2, len / 5.2, 0, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-len / 2, 0); ctx.lineTo(-len * 0.78, -len / 4.5);
  ctx.lineTo(-len * 0.78, len / 4.5); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.55)';
  ctx.beginPath(); ctx.ellipse(len * 0.08, -len / 9, len / 3.4, len / 11, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#17352b'; ctx.beginPath(); ctx.arc(len * 0.34, -len / 14, Math.max(2, len / 22), 0, 7); ctx.fill();
  ctx.restore();
}
function scene() {
  // bright morning sky, sun, volcano + hills — deliberately NOT dusk
  const sky = ctx.createLinearGradient(0, 0, 0, 430);
  sky.addColorStop(0, '#7ec8f2'); sky.addColorStop(0.7, '#cdeffd'); sky.addColorStop(1, '#fff3c9');
  R(0, 0, SCENE, 430, sky);
  ctx.fillStyle = '#ffd94d'; ctx.beginPath(); ctx.arc(742, 86, 42, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(255,217,77,.35)'; ctx.beginPath(); ctx.arc(742, 86, 62, 0, 7); ctx.fill();
  ctx.fillStyle = '#ffffff';
  for (const [x, y, s] of [[140, 70, 1], [380, 48, 0.8], [590, 96, 0.7]]) {
    ctx.beginPath(); ctx.ellipse(x, y, 52 * s, 17 * s, 0, 0, 7);
    ctx.ellipse(x + 34 * s, y + 5, 38 * s, 13 * s, 0, 0, 7); ctx.fill();
  }
  ctx.fillStyle = '#5b8a72'; // volcano
  ctx.beginPath(); ctx.moveTo(430, 400); ctx.lineTo(600, 168); ctx.lineTo(770, 400); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#48755f';
  ctx.beginPath(); ctx.moveTo(600, 168); ctx.lineTo(770, 400); ctx.lineTo(640, 400); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#3f7d5c'; // hills
  ctx.beginPath(); ctx.moveTo(0, 400); ctx.quadraticCurveTo(180, 300, 430, 400); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(700, 400); ctx.quadraticCurveTo(800, 330, SCENE, 400); ctx.closePath(); ctx.fill();
  // lake
  const lake = ctx.createLinearGradient(0, 400, 0, H);
  lake.addColorStop(0, '#57b8c9'); lake.addColorStop(1, '#1d7f96');
  R(0, 400, SCENE, H - 400, lake);
  ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 2;
  for (let i = 0; i < 26; i++) {
    const y = 420 + (i * 53) % 280, x = (i * 137 + S.t * 22) % (SCENE + 80) - 40;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 34, y); ctx.stroke();
  }
  // keramba cages: bamboo frames + nets, three spots
  for (let i = 0; i < 3; i++) {
    const x = 300 + i * 185, y = 428 + i * 26, w = 160, h = 62;
    ctx.strokeStyle = i === S.spot ? '#ffdf6b' : '#a9743f'; ctx.lineWidth = i === S.spot ? 6 : 4;
    ctx.strokeRect(x, y, w, h);
    ctx.strokeStyle = 'rgba(23,53,43,.45)'; ctx.lineWidth = 1.5;
    for (let gx = x + 16; gx < x + w; gx += 16) { ctx.beginPath(); ctx.moveTo(gx, y); ctx.lineTo(gx, y + h); ctx.stroke(); }
    for (let gy = y + 14; gy < y + h; gy += 14) { ctx.beginPath(); ctx.moveTo(x, gy); ctx.lineTo(x + w, gy); ctx.stroke(); }
    // hut on cage
    R(x + w - 52, y - 34, 48, 34, '#c98d54');
    ctx.fillStyle = '#8a5a33'; ctx.beginPath();
    ctx.moveTo(x + w - 58, y - 34); ctx.lineTo(x + w - 28, y - 56); ctx.lineTo(x + w + 2, y - 34); ctx.closePath(); ctx.fill();
    T(SPOTS[i].name, x + 4, y + h + 18, 13, '#eafffb', i === S.spot);
  }
  // shadow fish you choose before casting
  for (const sh of S.shadows)
    fishShape(sh.x, sh.y + Math.sin(sh.ph) * 5, 34 + sh.sp.rarity * 9, 'rgba(10,60,70,.55)', sh.vx > 0 ? 1 : -1, 0.75);
  // dock + fisher
  R(0, 452, 230, 16, '#a9743f');
  for (let x = 8; x < 230; x += 30) R(x, 452, 5, 44, '#8a5a33');
  const fx = 168, fy = 452;
  ctx.strokeStyle = '#17352b'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(fx - 4, fy - 52); ctx.stroke(); // body
  ctx.beginPath(); ctx.moveTo(fx - 4, fy - 44); ctx.lineTo(fx + 30, fy - 58); ctx.stroke(); // arm
  ctx.fillStyle = '#f2c79b'; ctx.beginPath(); ctx.arc(fx - 6, fy - 66, 13, 0, 7); ctx.fill();
  ctx.fillStyle = '#f5c542'; ctx.beginPath(); ctx.ellipse(fx - 6, fy - 74, 24, 7, 0, 0, 7); ctx.fill(); // caping hat
  ctx.fillStyle = '#e4572e'; R(fx - 16, fy - 54, 22, 34, '#e4572e'); // shirt
  // rod + line + bobber/fish
  const bend = S.mode === 'fight' ? S.tension * 46 : S.mode === 'cast' ? S.power * 26 : 8;
  const tipX = fx + 128, tipY = fy - 128 + bend;
  ctx.strokeStyle = '#5a3a22'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(fx + 26, fy - 56);
  ctx.quadraticCurveTo(fx + 92, fy - 116, tipX, tipY); ctx.stroke();
  let lineEnd = null;
  if (S.mode === 'wait' || S.mode === 'bite') lineEnd = [S.bobber.tx, S.bobber.ty];
  if (S.mode === 'fight' || S.mode === 'caught') lineEnd = [S.fish.x, S.fish.y];
  if (lineEnd) {
    ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(tipX, tipY);
    ctx.quadraticCurveTo((tipX + lineEnd[0]) / 2, Math.min(tipY, lineEnd[1]) - 30, lineEnd[0], lineEnd[1]); ctx.stroke();
  }
  if (S.mode === 'wait' || S.mode === 'bite') {
    const b = S.bobber, p = Math.min(1, b.t);
    const bx = b.x + (b.tx - b.x) * p, by = b.y + (b.ty - b.y) * p - Math.sin(p * Math.PI) * 90;
    ctx.fillStyle = '#e4572e'; ctx.beginPath(); ctx.arc(bx, by, 8, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(bx, by - 3, 8, Math.PI, 0); ctx.fill();
    if (p >= 1) { ctx.strokeStyle = 'rgba(255,255,255,.7)';
      ctx.beginPath(); ctx.ellipse(b.tx, b.ty + 4, 20 + Math.sin(S.t * 5) * 5, 6, 0, 0, 7); ctx.stroke(); }
  }
  if ((S.mode === 'fight' || S.mode === 'caught') && S.fish) {
    const f = S.fish, len = 56 + f.kg * 26;
    fishShape(f.x, f.y, len, f.sp.colour, -1);
    ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(f.x, f.y + 16, len * 0.75, 13, 0, 0, 7); ctx.stroke();
    T(`${f.sp.name} · ${f.kg} kg`, f.x, f.y - 44, 19, '#ffffff', true, 'center');
  }
  if (S.mode === 'bite') T('!', S.bobber.tx, S.bobber.ty - 34, 44, '#ffdf6b', true, 'center');
  // title / day end overlays on scene
  if (S.mode === 'title') {
    R(0, 0, SCENE, H, 'rgba(10,50,60,.45)');
    T('KERAMBA PAGI', SCENE / 2, 240, 72, '#ffffff', true, 'center');
    T('Morning Market Ledger — pilih umpan, lawan ikannya, jual sebelum pasar tutup 12:00',
      SCENE / 2, 288, 20, '#eafffb', false, 'center');
    T('SPASI / klik untuk mulai · 1-3 umpan · Q/W/E spot · V jual · TAB ledger/jurnal/toko',
      SCENE / 2, 336, 17, '#ffdf6b', true, 'center');
  }
  if (S.mode === 'dayend') {
    R(60, 150, SCENE - 120, 400, 'rgba(255,251,235,.96)');
    const ok = S.earned >= quota();
    T(ok ? 'TARGET TERCAPAI! 🎉' : 'Pasar Tutup', SCENE / 2, 220, 44, '#17352b', true, 'center');
    T(`${DAYS[Math.min(S.day, DAYS.length - 1)].label}`, SCENE / 2, 262, 20, '#48755f', false, 'center');
    T(`Pendapatan hari ini ${S.earned} / target ${quota()} koin`, SCENE / 2, 316, 24, '#17352b', true, 'center');
    T(`Tangkapan terhitung: ${S.catches} ekor · terjual ${S.sold} · lepas ${S.escaped}`, SCENE / 2, 356, 19, '#17352b', false, 'center');
    if (S.best) T(`Terbaik: ${S.best.sp.name} ${S.best.kg} kg = ${S.best.value} koin`, SCENE / 2, 392, 19, '#b8860b', true, 'center');
    T('SPASI untuk hari berikutnya', SCENE / 2, 470, 20, '#e4572e', true, 'center');
  }
}
function hud() {
  R(0, 0, SCENE, 54, 'rgba(13,61,52,.92)');
  T(`☀ ${DAYS[Math.min(S.day, DAYS.length - 1)].label}`, 16, 35, 19, '#ffffff', true);
  T(`🕕 ${fmtClock()} / 12:00`, 330, 35, 19, '#ffdf6b', true);
  T(`🪙 ${S.coins}`, 500, 35, 19, '#ffffff', true);
  T(`🎣 ${S.catches} ekor`, 575, 35, 19, '#ffffff', true);
  T(`🧺 ${S.basket.length}/${basketCap()} = ${basketValue()}`, 690, 35, 17, '#aef3d8', true);
  // quota bar: earned vs target, always visible
  R(16, 60, 420, 14, 'rgba(13,61,52,.55)');
  R(16, 60, 420 * Math.min(1, S.earned / quota()), 14, '#ffb703');
  T(`target hari ini ${S.earned}/${quota()} koin`, 446, 72, 15, '#17352b', true);
  if (S.mode === 'cast') {
    R(240, 640, 380, 20, 'rgba(13,61,52,.7)');
    R(240, 640, 380 * S.power, 20, '#e4572e');
    T('LEPAS untuk lempar!', 430, 632, 17, '#ffffff', true, 'center');
  }
  if (S.mode === 'fight') {
    const zone = 0.16 + S.upgrades.rod * 0.045;
    R(190, 636, 480, 24, 'rgba(13,61,52,.8)');
    R(190 + 480 * (0.55 - zone), 636, 480 * zone * 2, 24, '#2ecc71');
    R(190 + 480 * 0.92, 636, 480 * 0.08, 24, '#e4572e');
    R(190 + 480 * Math.min(1, S.tension) - 3, 630, 6, 36, '#ffffff');
    T('TENSION — tahan/lepas SPASI, jaga jarum di hijau', 430, 626, 16, '#ffffff', true, 'center');
    R(190, 668, 480, 12, 'rgba(13,61,52,.8)');
    R(190, 668, 480 * S.stamina, 12, '#57b8c9');
    T('stamina ikan', 430, 700, 13, '#eafffb', false, 'center');
  }
  if (S.mode === 'aim') {
    T(`Umpan: ${BAITS[S.bait].name} (${BAITS[S.bait].price} koin) [1-3] · Spot: ${SPOTS[S.spot].name} [Q/W/E] · SPASI lempar`,
      16, 700, 16, '#ffffff', true);
  }
  if (S.msgT > 0 && S.msg) {
    ctx.fillStyle = 'rgba(13,61,52,.9)';
    const w = ctx.measureText(S.msg).width;
    R(SCENE / 2 - 320, 86, 640, 36, 'rgba(13,61,52,.9)');
    T(S.msg, SCENE / 2, 110, 18, '#ffdf6b', true, 'center');
  }
}
function panel() {
  const x = SCENE;
  R(x, 0, W - x, H, '#fff8e7');
  R(x, 0, 4, H, '#e8b34b');
  T('📒 LEDGER PASAR PAGI', x + 18, 38, 21, '#17352b', true);
  T(`hari senilai ${S.earned + basketValue()} koin · target ${quota()}`, x + 18, 64, 15, '#48755f');
  const tabs = [['ledger', 'Ledger'], ['journal', 'Jurnal 24'], ['shop', 'Toko']];
  tabs.forEach(([k, label], i) => {
    R(x + 14 + i * 136, 82, 128, 34, S.tab === k ? '#17352b' : '#e9dfc8');
    T(label, x + 78 + i * 136, 105, 16, S.tab === k ? '#ffdf6b' : '#17352b', true, 'center');
  });
  let y = 146;
  if (S.tab === 'ledger') {
    T('KERANJANG (belum dijual)', x + 18, y, 15, '#b8860b', true); y += 24;
    if (!S.basket.length) { T('— kosong, lempar kailmu! —', x + 18, y, 15, '#888'); y += 22; }
    for (const c of S.basket.slice(-6)) {
      fishShape(x + 34, y - 5, 34, c.sp.colour);
      T(`${c.sp.name} ${c.kg}kg`, x + 62, y, 15);
      T(`${c.value} 🪙`, x + 396, y, 15, '#17352b', true, 'right'); y += 23;
    }
    y += 8; T('LOG TANGKAPAN TERHITUNG', x + 18, y, 15, '#b8860b', true); y += 24;
    for (const l of S.log) { T(l, x + 18, y, 14, '#33544a'); y += 20; }
    y += 8; T(`HARGA PASAR jam ${S.priceHour}:00 (berubah tiap jam)`, x + 18, y, 15, '#b8860b', true); y += 24;
    const top = [...SPECIES].sort((a, b) => S.prices[b.id] - S.prices[a.id]).slice(0, 6);
    for (const s of top) {
      const d = S.prices[s.id] - s.price;
      T(s.name, x + 18, y, 15);
      T(`${S.prices[s.id]} 🪙 ${d > 0 ? '▲' : d < 0 ? '▼' : '·'}`, x + 396, y, 15,
        d > 0 ? '#1d9e6a' : d < 0 ? '#d64541' : '#888', true, 'right'); y += 21;
    }
  } else if (S.tab === 'journal') {
    const got = Object.keys(S.journal).length;
    T(`JURNAL IKAN ${got}/24 spesies`, x + 18, y, 15, '#b8860b', true); y += 26;
    SPECIES.forEach((s, i) => {
      const cx = x + 18 + (i % 2) * 204, cy = y + Math.floor(i / 2) * 34;
      const n = S.journal[s.id] || 0;
      fishShape(cx + 22, cy - 5, 40, n ? s.colour : 'rgba(120,130,125,.4)');
      T(n ? `${s.name} ×${n}` : '???', cx + 52, cy, 13.5, n ? '#17352b' : '#aaa');
      T(`${S.prices[s.id]}🪙`, cx + 196, cy, 12, '#b8860b', false, 'right');
    });
  } else {
    T('TOKO UMPAN & ALAT', x + 18, y, 15, '#b8860b', true); y += 10;
    UPGRADES.forEach((u, i) => {
      const lv = S.upgrades[u.key], yy = 160 + i * 60;
      R(x + 14, yy, 396, 52, '#f3ead2');
      T(`${u.name} Lv${lv}`, x + 26, yy + 22, 16, '#17352b', true);
      T(u.note, x + 26, yy + 42, 13, '#48755f');
      T(lv >= 3 ? 'MAX' : `${u.prices[lv]} 🪙`, x + 396, yy + 32, 17, '#b8860b', true, 'right');
    });
    y = 356;
    T('UMPAN [1-3] — pilih target sebelum cast', x + 18, y, 15, '#b8860b', true); y += 26;
    BAITS.forEach((b, i) => {
      R(x + 14, y - 18, 396, 40, i === S.bait ? '#ffe9a8' : '#f3ead2');
      T(`${i + 1}. ${b.name} — ${b.note}`, x + 26, y + 8, 15, '#17352b', i === S.bait);
      T(`${b.price} 🪙`, x + 396, y + 8, 15, '#b8860b', true, 'right'); y += 46;
    });
    y += 4; T('SPOT KERAMBA [Q/W/E]', x + 18, y, 15, '#b8860b', true); y += 26;
    SPOTS.forEach((s, i) => {
      R(x + 14, y - 18, 396, 40, i === S.spot ? '#cdeffd' : '#f3ead2');
      T(`${'QWE'[i]}. ${s.name} — ${s.note}`, x + 26, y + 8, 15, '#17352b', i === S.spot); y += 46;
    });
  }
  R(x + 14, 648, 396, 52, S.basket.length ? '#1d9e6a' : '#cfc7ae');
  T(S.basket.length ? `JUAL SEMUA +${basketValue()} koin [V]` : 'Keranjang kosong',
    x + 212, 681, 19, '#ffffff', true, 'center');
}
function draw() { scene(); hud(); panel(); }

// ---------- shot scenes (deterministic, real game state) ----------
function setupShot(name) {
  S.autopilot = false;
  if (name === 'cover') {
    S.coins = 86; S.earned = 132; S.catches = 9; S.clock = 8 * 60 + 40; S.priceHour = 8;
    S.basket = [4, 9, 10].map((id) => ({ sp: SPECIES[id], kg: 1.4, value: S.prices[id] * 2 }));
    S.journal = { 4: 3, 9: 2, 10: 1, 5: 2, 12: 1 };
    S.log = ['08:26 Gurame 2.1kg · 68 koin', '08:12 Mas Kancra 1.8kg · 52 koin', '07:58 Nila Merah 0.9kg · 21 koin'];
    S.fish = { sp: SPECIES[10], kg: 2.4, x: 560, y: 560, ph: 2 };
    S.mode = 'fight'; S.tension = 0.58; S.stamina = 0.55; S.dist = 0.62;
    say('Gurame 2.4 kg — tahan-lepas jaga tension di hijau!');
  } else if (name === 'journal') {
    setupShot('cover'); S.tab = 'journal'; S.mode = 'aim';
    S.journal = Object.fromEntries(SPECIES.slice(0, 17).map((s, i) => [s.id, 1 + (i % 4)]));
    S.msg = '';
  } else if (name === 'shop') {
    setupShot('cover'); S.tab = 'shop'; S.mode = 'aim'; S.coins = 214; S.msg = '';
    S.upgrades = { rod: 1, line: 1, basket: 0 };
  } else if (name === 'result') {
    setupShot('cover'); S.earned = 286; S.catches = 14; S.sold = 14; S.escaped = 2;
    S.best = { sp: SPECIES[21], kg: 1.9, value: 348 }; S.mode = 'dayend'; S.msg = '';
  }
}
spawnShadows();
if (shot) setupShot(shot); else S.mode = 'title';
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (!shot) update(dt); else { S.t += dt; }
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
window.__keramba = S; // playtest hook
