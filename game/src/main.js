// Tidewater Angler — game state machine and main loop.
// Flow: title → idle → charging (aim/power) → casting → waiting (nibbles)
// → bite (hook window) → reeling (tension minigame) → caught card → idle.
// The shop (B) and collection log (L) overlay any moment; the day clock runs
// 06:00–20:00 and reshapes both the sky and which species are biting.
// ?demo=1..4 freezes four showcase states used for the entry screenshots.

import { SPECIES, GEAR, QUESTS, pickSpecies, rollWeight, fishValue, speciesById } from './fishdata.js';
import { drawFish } from './fishdraw.js';
import { W, H, WATER_Y, drawBackground, drawWater, drawSurface, drawDockAndAngler,
         drawLine, drawBobber, Particles } from './scene.js';
import { drawHUD, drawHint, drawToasts, drawPowerMeter, drawReelMeters, drawCatchCard,
         drawShop, drawLog, drawTitle, drawDaySummary, drawPaused, hudButtons, shopBuyRects } from './ui.js';
import { sfx, unlockAudio, setMuted, isMuted } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const demo = Number(params.get('demo') || 0);

// Deterministic RNG for demo scenes so screenshots are stable.
function mulberry32(seed) {
  return function () {
    seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
    let z = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    z = (z + Math.imul(z ^ (z >>> 7), 61 | z)) ^ z;
    return ((z ^ (z >>> 14)) >>> 0) / 4294967296;
  };
}
const rng = demo ? mulberry32(20261213) : Math.random;
const rand = (a, b) => a + rng() * (b - a);

const state = {
  t: 0,
  mode: 'title',
  returnMode: 'idle',
  paused: false,
  muted: false,
  day: 1,
  clock: 17.9, // title screen opens at golden hour
  coins: 60,
  caughtToday: 0,
  weightToday: 0,
  earnedToday: 0,
  rareToday: 0,
  bestToday: null,
  gearLevels: { rod: 0, line: 0, bait: 0, lure: 0 },
  log: {},
  questsDone: [],
  hint: '',
  toasts: [],
  power: 0,
  powerDir: 1,
  bobber: null,        // {x, y, dip}
  castAnim: null,      // {fromX, fromY, toX, k, dur}
  pendingSpecies: null,
  approachFish: null,  // the fish circling the bobber
  waitTimer: 0,
  nibblesLeft: 0,
  biteTimer: 0,
  reel: null,          // tension minigame state
  lastCatch: null,
  ambientFish: [],
  hoverShop: null,
  reelSpin: 0,
  castSwing: 0,
};
const particles = new Particles();
let inputHeld = false;
let needRelease = false;
let warnCooldown = 0;
let clickCooldown = 0;

function gearTier(id) {
  const track = GEAR.find(g => g.id === id);
  return track.tiers[state.gearLevels[id]];
}
function dayPhase() {
  if (state.clock < 9) return 0;
  if (state.clock < 16.5) return 1;
  if (state.clock < 19.3) return 2;
  return 3;
}
function depthZone(x) { return x < 700 ? 0 : x < 950 ? 1 : 2; }

function toast(text, color) {
  state.toasts.push({ text, life: 0, maxLife: 3.4, color });
  if (state.toasts.length > 3) state.toasts.shift();
}

// ---------- ambient fish ----------
function spawnAmbientFish() {
  const sp = SPECIES[Math.floor(rng() * SPECIES.length)];
  const dir = rng() < 0.5 ? 1 : -1;
  return {
    sp,
    x: rand(420, 1220),
    y: rand(522, 664),
    dir,
    speed: rand(16, 40) * (sp.len > 100 ? 0.7 : 1),
    wag: rand(0, 6),
    scale: rand(0.5, 0.8),
    bobPhase: rand(0, 6),
  };
}
for (let i = 0; i < 8; i++) state.ambientFish.push(spawnAmbientFish());

function updateAmbientFish(dt) {
  for (const f of state.ambientFish) {
    f.x += f.dir * f.speed * dt;
    f.wag += dt * (4 + f.speed * 0.08);
    if (f.x > 1330) { f.x = 1330; f.dir = -1; }
    if (f.x < 370) { f.x = 370; f.dir = 1; }
    if (rng() < dt * 0.05) f.dir *= -1;
  }
}

// ---------- flow ----------
function startDay() {
  state.clock = 6.2;
  state.caughtToday = 0;
  state.weightToday = 0;
  state.earnedToday = 0;
  state.rareToday = 0;
  state.bestToday = null;
  state.questsDone = [];
  state.bobber = null;
  state.reel = null;
  state.approachFish = null;
  state.mode = 'idle';
  toast(`☀ Day ${state.day} — the lake is waking up`);
}

function beginCharge() {
  state.mode = 'charging';
  state.power = 0;
  state.powerDir = 1;
}

function releaseCast() {
  const targetX = 470 + (state.power / 100) * 705;
  state.castAnim = {
    fromX: 492, fromY: 262, toX: targetX, k: 0,
    dur: 0.55 + (state.power / 100) * 0.5,
    height: 120 + state.power * 1.15,
  };
  state.mode = 'casting';
  state.castSwing = 1;
  sfx.cast();
}

function landBobber(x) {
  state.bobber = { x, y: WATER_Y, dip: 0 };
  state.mode = 'waiting';
  const bait = gearTier('bait');
  state.pendingSpecies = pickSpecies(rng, depthZone(x), dayPhase(), bait.rarityBoost);
  state.waitTimer = rand(2.4, 6.8) / bait.biteSpeed;
  state.nibblesLeft = 1 + Math.floor(rng() * 3);
  const fromLeft = rng() < 0.5;
  state.approachFish = {
    sp: state.pendingSpecies,
    x: x + (fromLeft ? -260 : 260),
    y: WATER_Y + rand(42, 74),
    wag: rand(0, 6),
    scale: 0.95,
  };
  particles.splash(x, WATER_Y, 0.65);
  sfx.splash(false);
}

function startBite() {
  state.mode = 'bite';
  state.biteTimer = gearTier('rod').hookWindow;
  if (state.bobber) state.bobber.dip = 17;
  particles.splash(state.bobber.x, WATER_Y, 0.9);
  sfx.bite();
}

function hookFish() {
  const sp = state.pendingSpecies;
  const lure = gearTier('lure');
  const kg = rollWeight(rng, sp, lure.sizeBoost);
  const staminaMax = 55 + sp.fight * 58 + kg * 4;
  state.reel = {
    sp, kg,
    progress: 22,
    tension: 34,
    tensionCap: gearTier('line').tensionCap,
    stamina: staminaMax,
    staminaMax,
    surge: false,
    surgeTimer: rand(1.6, 2.8),
    surgeLeft: 0,
    slackTime: 0,
    snapTime: 0,
    slackWarn: false,
    fishX: state.bobber.x,
    wag: 0,
    splashTimer: 0,
  };
  state.mode = 'reeling';
  particles.splash(state.bobber.x, WATER_Y, 1.15);
  sfx.hook();
  sfx.splash(true);
}

function loseFish(reason) {
  if (reason === 'snap') { sfx.snap(); toast('💥 The line snapped! Ease off during surges.', 'rgba(70,26,20,0.94)'); }
  if (reason === 'slack') { sfx.escape(); toast('🐟 It shook free — keep the line taut.', 'rgba(70,26,20,0.94)'); }
  if (reason === 'missed') { sfx.escape(); toast('💨 Too slow — it stole the bait.', 'rgba(70,26,20,0.94)'); }
  if (reason === 'scared') { toast('👀 Too soon — you scared it off.', 'rgba(70,26,20,0.94)'); }
  state.reel = null;
  state.bobber = null;
  state.approachFish = null;
  state.pendingSpecies = null;
  state.mode = 'idle';
}

function landCatch() {
  const { sp, kg } = state.reel;
  const value = fishValue(sp, kg, gearTier('lure').valueBoost);
  const isNew = !state.log[sp.id];
  if (isNew) state.log[sp.id] = { count: 0, best: 0 };
  state.log[sp.id].count += 1;
  state.log[sp.id].best = Math.max(state.log[sp.id].best, kg);
  state.coins += value;
  state.caughtToday += 1;
  state.weightToday += kg;
  state.earnedToday += value;
  if (sp.rarity >= 2) state.rareToday += 1;
  if (!state.bestToday || kg > state.bestToday.kg) state.bestToday = { name: sp.name, kg };
  state.lastCatch = { sp, kg, value, isNew, anim: 0, fromX: state.reel.fishX };
  state.reel = null;
  state.bobber = null;
  state.approachFish = null;
  state.pendingSpecies = null;
  state.mode = 'caught';
  particles.splash(state.lastCatch.fromX, WATER_Y, 1.5);
  particles.sparkles(W / 2, 306, sp.rarity >= 3 ? 34 : 16, sp.rarity >= 4 ? '#ffc94d' : '#ffe98a');
  sfx.catchJingle(sp.rarity);
  setTimeout(() => sfx.coin(), 420);
  checkQuests();
}

function checkQuests() {
  for (const q of QUESTS) {
    if (state.questsDone.includes(q.id)) continue;
    const prog = q.metric === 'caught' ? state.caughtToday
      : q.metric === 'earned' ? state.earnedToday : state.rareToday;
    if (prog >= q.target) {
      state.questsDone.push(q.id);
      state.coins += q.reward;
      toast(`★ Quest complete: ${q.text}  (+${q.reward} coins)`, 'rgba(24,52,34,0.95)');
      sfx.questDone();
    }
  }
}

function buyGear(trackId) {
  const track = GEAR.find(g => g.id === trackId);
  const level = state.gearLevels[trackId];
  const next = track.tiers[level + 1];
  if (!next) return;
  if (state.coins < next.price) {
    sfx.denied();
    toast(`Need ${next.price - state.coins} more coins for the ${next.name}`, 'rgba(70,26,20,0.94)');
    return;
  }
  state.coins -= next.price;
  state.gearLevels[trackId] += 1;
  sfx.buy();
  toast(`🛠 ${next.name} equipped — ${next.blurb}`, 'rgba(24,52,34,0.95)');
}

function togglePanel(panel) {
  if (state.mode === panel) {
    state.mode = state.returnMode;
  } else if (state.mode === 'shop' || state.mode === 'log') {
    state.mode = panel;
  } else if (!['title', 'dayend'].includes(state.mode)) {
    state.returnMode = state.mode;
    state.mode = panel;
  }
  sfx.click();
}

// ---------- input ----------
function pressAction() {
  if (needRelease || state.paused) return;
  switch (state.mode) {
    case 'title':
      state.day = 1;
      startDay();
      needRelease = true;
      break;
    case 'idle':
      beginCharge();
      break;
    case 'waiting':
      loseFish('scared');
      needRelease = true;
      break;
    case 'bite':
      hookFish();
      break;
    case 'caught':
      if (state.lastCatch && state.lastCatch.anim > 0.45) {
        state.mode = 'idle';
        needRelease = true;
      }
      break;
    case 'dayend':
      state.day += 1;
      startDay();
      needRelease = true;
      break;
    default:
      break;
  }
}

function releaseAction() {
  needRelease = false;
  if (state.mode === 'charging' && !state.paused) releaseCast();
}

function canvasPos(evt) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (evt.clientX - rect.left) * (W / rect.width),
    y: (evt.clientY - rect.top) * (H / rect.height),
  };
}
function inRect(p, r) { return p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h; }

canvas.addEventListener('pointerdown', evt => {
  unlockAudio();
  const p = canvasPos(evt);
  if (state.paused) { state.paused = false; return; }
  for (const b of hudButtons()) {
    if (inRect(p, b)) {
      if (b.id === 'shop') togglePanel('shop');
      if (b.id === 'log') togglePanel('log');
      if (b.id === 'mute') { state.muted = !state.muted; setMuted(state.muted); }
      if (b.id === 'pause' && state.mode !== 'title') state.paused = true;
      return;
    }
  }
  if (state.mode === 'shop') {
    for (const r of shopBuyRects()) if (inRect(p, r)) { buyGear(r.id); return; }
    return;
  }
  if (state.mode === 'log') return;
  inputHeld = true;
  pressAction();
});
window.addEventListener('pointerup', () => {
  if (inputHeld) { inputHeld = false; releaseAction(); }
});
canvas.addEventListener('pointermove', evt => {
  if (state.mode !== 'shop') { state.hoverShop = null; return; }
  const p = canvasPos(evt);
  const hit = shopBuyRects().find(r => inRect(p, r));
  state.hoverShop = hit ? hit.id : null;
});

window.addEventListener('keydown', evt => {
  if (evt.code === 'Space') evt.preventDefault();
  if (evt.repeat) return;
  unlockAudio();
  if (evt.code === 'Space') { inputHeld = true; pressAction(); }
  if (evt.code === 'KeyB') togglePanel('shop');
  if (evt.code === 'KeyL') togglePanel('log');
  if (evt.code === 'Escape' && (state.mode === 'shop' || state.mode === 'log')) state.mode = state.returnMode;
  if (evt.code === 'KeyM') { state.muted = !state.muted; setMuted(state.muted); }
  if (evt.code === 'KeyP' && state.mode !== 'title') state.paused = !state.paused;
  if (evt.code === 'KeyR' && !['title'].includes(state.mode)) { startDay(); toast('↻ Day restarted'); }
  if (state.mode === 'shop' && ['Digit1', 'Digit2', 'Digit3', 'Digit4'].includes(evt.code)) {
    buyGear(GEAR[Number(evt.code.slice(-1)) - 1].id);
  }
});
window.addEventListener('keyup', evt => {
  if (evt.code === 'Space') { inputHeld = false; releaseAction(); }
});

// ---------- per-mode updates ----------
function update(dt) {
  state.t += dt;
  warnCooldown -= dt;
  clickCooldown -= dt;
  for (const toastItem of state.toasts) toastItem.life += dt;
  state.toasts = state.toasts.filter(t => t.life < t.maxLife);
  particles.update(dt);
  updateAmbientFish(dt);
  if (state.castSwing > 0) state.castSwing = Math.max(0, state.castSwing - dt * 2.6);
  if (demo || state.paused) return;

  // Day clock: 06:00 → 20:00 over about seven minutes of fishing.
  if (!['title', 'dayend', 'shop', 'log'].includes(state.mode)) {
    state.clock += dt * (14 / 420);
    if (state.clock >= 20 && ['idle', 'waiting', 'charging'].includes(state.mode)) {
      state.clock = 20;
      state.bobber = null;
      state.approachFish = null;
      state.mode = 'dayend';
    }
  }

  switch (state.mode) {
    case 'charging': {
      state.power += state.powerDir * dt * 92;
      if (state.power >= 100) { state.power = 100; state.powerDir = -1; }
      if (state.power <= 0) { state.power = 0; state.powerDir = 1; }
      break;
    }
    case 'casting': {
      const c = state.castAnim;
      c.k += dt / c.dur;
      if (c.k >= 1) { landBobber(c.toX); state.castAnim = null; }
      break;
    }
    case 'waiting': {
      const f = state.approachFish;
      if (f && state.bobber) {
        const tx = state.bobber.x + Math.sin(state.t * 0.9) * 46;
        const ty = WATER_Y + 40 + Math.sin(state.t * 1.7) * 12;
        f.x += (tx - f.x) * Math.min(1, dt * 1.5);
        f.y += (ty - f.y) * Math.min(1, dt * 1.5);
        f.wag += dt * 6;
        if (rng() < dt * 0.5) particles.ripple(state.bobber.x + rand(-16, 16), WATER_Y + 4, 7);
      }
      if (state.bobber) state.bobber.dip = Math.max(0, state.bobber.dip - dt * 26);
      const prev = state.waitTimer;
      state.waitTimer -= dt;
      // Nibbles telegraph the real bite.
      if (state.nibblesLeft > 0 && state.waitTimer < prev && state.waitTimer < state.nibblesLeft * 0.85) {
        state.nibblesLeft -= 1;
        if (state.bobber) {
          state.bobber.dip = 7;
          particles.ripple(state.bobber.x, WATER_Y + 3, 9);
        }
        sfx.nibble();
      }
      if (state.waitTimer <= 0) startBite();
      break;
    }
    case 'bite': {
      state.biteTimer -= dt;
      if (state.approachFish) state.approachFish.wag += dt * 11;
      if (rng() < dt * 6) particles.splash(state.bobber.x, WATER_Y, 0.4);
      if (state.biteTimer <= 0) loseFish('missed');
      break;
    }
    case 'reeling': {
      updateReel(dt);
      break;
    }
    case 'caught': {
      if (state.lastCatch) state.lastCatch.anim += dt;
      break;
    }
    default:
      break;
  }

  // Contextual hint line.
  state.hint = {
    idle: 'Hold mouse / Space to charge your cast',
    charging: '',
    casting: '',
    waiting: 'Wait for the splash and the “!” …',
    bite: 'NOW! Click / Space to hook it!',
    reeling: '',
    caught: '',
    shop: '',
    log: '',
    title: '',
    dayend: '',
  }[state.mode] || '';
}

function updateReel(dt) {
  const reel = state.reel;
  const sp = reel.sp;
  reel.wag += dt * (reel.surge ? 15 : 9);

  // Surge scheduling: the fish lunges, tension spikes, ground is lost.
  reel.surgeTimer -= dt;
  if (!reel.surge && reel.surgeTimer <= 0) {
    reel.surge = true;
    reel.surgeLeft = rand(0.65, 1.0);
    particles.splash(reel.fishX, WATER_Y, 0.9);
    sfx.splash(false);
  }
  if (reel.surge) {
    reel.surgeLeft -= dt;
    if (reel.surgeLeft <= 0) {
      reel.surge = false;
      reel.surgeTimer = rand(1.7, 3.2) * (reel.stamina < reel.staminaMax * 0.3 ? 1.7 : 1);
    }
  }
  const surgePower = reel.surge ? (reel.stamina < reel.staminaMax * 0.25 ? 0.45 : 1) : 0;

  if (inputHeld) {
    const tired = reel.stamina < reel.staminaMax * 0.3;
    reel.progress += gearTier('rod').reelRate * (1.18 - sp.fight * 0.16) * (tired ? 1.3 : 1) * dt;
    reel.tension += (16 + sp.fight * 8) * dt;
    state.reelSpin += dt * 17;
    if (clickCooldown <= 0) { sfx.reelClick(); clickCooldown = 0.085; }
    if (reel.tension >= 30 && reel.tension <= 82) {
      reel.stamina = Math.max(0, reel.stamina - (8 + sp.fight * 3.2) * dt);
    }
  } else {
    reel.tension -= 47 * dt;
    reel.progress -= 1.6 * dt;
  }
  if (reel.surge) {
    reel.tension += 30 * surgePower * dt;
    reel.progress -= 6.5 * surgePower * dt;
  }
  reel.tension = Math.max(0, reel.tension);
  reel.progress = Math.max(4, reel.progress);

  // Slack and snap failure tracks.
  reel.slackWarn = reel.tension < 12;
  if (reel.tension < 7) {
    reel.slackTime += dt;
    if (reel.slackTime > 1.7) { loseFish('slack'); return; }
  } else {
    reel.slackTime = Math.max(0, reel.slackTime - dt * 1.6);
  }
  if (reel.tension >= reel.tensionCap) {
    reel.snapTime += dt;
    if (warnCooldown <= 0) { sfx.tensionWarn(); warnCooldown = 0.3; }
    if (reel.snapTime > 0.35) { loseFish('snap'); return; }
  } else {
    reel.snapTime = Math.max(0, reel.snapTime - dt * 2);
  }

  // Fish position follows progress; thrashing throws spray.
  const targetX = 1180 - (reel.progress / 100) * 760;
  reel.fishX += (targetX - reel.fishX) * Math.min(1, dt * 2.4);
  reel.splashTimer -= dt;
  if (reel.splashTimer <= 0) {
    particles.splash(reel.fishX, WATER_Y, reel.surge ? 0.85 : 0.45);
    reel.splashTimer = rand(0.24, 0.5);
  }
  if (reel.progress >= 100) landCatch();
}

// ---------- rod pose ----------
function rodPose() {
  const bob = Math.sin(state.t * 1.6) * 3;
  const pose = { tipX: 480, tipY: 274 + bob, ctrlX: 428, ctrlY: 296 + bob, lean: 0.12, reelSpin: state.reelSpin };
  if (state.mode === 'charging') {
    const k = state.power / 100;
    pose.tipX = 480 - 96 * k;
    pose.tipY = 274 - 52 * k;
    pose.ctrlX = 428 - 60 * k;
    pose.ctrlY = 292 - 40 * k;
    pose.lean = 0.12 - 0.42 * k;
  } else if (state.castSwing > 0) {
    const k = state.castSwing;
    pose.tipX = 480 + 66 * k;
    pose.tipY = 274 + 44 * k;
    pose.ctrlX = 448;
    pose.ctrlY = 306;
    pose.lean = 0.12 + 0.5 * k;
  } else if (state.mode === 'waiting') {
    pose.tipX = 488;
    pose.tipY = 288 + bob + (state.bobber ? state.bobber.dip * 0.5 : 0);
    pose.ctrlX = 436;
    pose.ctrlY = 304;
    pose.lean = 0.2;
  } else if (state.mode === 'bite') {
    pose.tipX = 492;
    pose.tipY = 308 + Math.sin(state.t * 26) * 2.4;
    pose.ctrlX = 440;
    pose.ctrlY = 316;
    pose.lean = 0.34;
  } else if (state.mode === 'reeling' && state.reel) {
    const strain = state.reel.tension / state.reel.tensionCap;
    pose.tipX = 498 + strain * 26;
    pose.tipY = 300 + strain * 42 + Math.sin(state.t * 19) * strain * 3;
    pose.ctrlX = 438 + strain * 30;
    pose.ctrlY = 300 + strain * 26;
    pose.lean = 0.3 + strain * 0.4;
  } else if (state.mode === 'caught') {
    pose.tipX = 466;
    pose.tipY = 246 + bob;
    pose.ctrlX = 420;
    pose.ctrlY = 278;
    pose.lean = -0.06;
  }
  return pose;
}

// ---------- render ----------
function render() {
  drawBackground(ctx, state);
  drawWater(ctx, state);

  // Ambient underwater fish (silhouettes).
  for (const f of state.ambientFish) {
    drawFish(ctx, f.sp, f.x, f.y + Math.sin(state.t * 1.3 + f.bobPhase) * 5,
      f.sp.len * f.scale, { flip: f.dir > 0, wag: f.wag, silhouette: true, alpha: 0.52 });
  }
  // The fish circling the bobber.
  if (state.approachFish && ['waiting', 'bite'].includes(state.mode)) {
    const f = state.approachFish;
    const facingLeft = state.bobber && f.x > state.bobber.x;
    drawFish(ctx, f.sp, f.x, f.y, f.sp.len * f.scale,
      { flip: !facingLeft, wag: f.wag, silhouette: true, alpha: 0.88 });
  }

  drawSurface(ctx, state);

  const pose = rodPose();
  drawDockAndAngler(ctx, state, pose);
  const tip = { x: pose.tipX, y: pose.tipY };

  // Line + end tackle per mode.
  if (state.mode === 'charging') {
    const targetX = 470 + (state.power / 100) * 705;
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    for (let i = 1; i <= 14; i++) {
      const k = i / 15;
      const px = tip.x + (targetX - tip.x) * k;
      const py = tip.y + (WATER_Y - tip.y) * k - Math.sin(k * Math.PI) * (120 + state.power * 1.15);
      ctx.globalAlpha = 0.25 + k * 0.6;
      ctx.beginPath(); ctx.arc(px, py, 3.2, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.strokeStyle = 'rgba(255,201,77,0.85)';
    ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.ellipse(targetX, WATER_Y + 4, 30, 8, 0, 0, Math.PI * 2); ctx.stroke();
    drawLine(ctx, tip, { x: tip.x + 16, y: tip.y + 74 }, 12);
    drawBobber(ctx, tip.x + 16, tip.y + 80);
  } else if (state.mode === 'casting' && state.castAnim) {
    const c = state.castAnim;
    const k = Math.min(1, c.k);
    const bx = c.fromX + (c.toX - c.fromX) * k;
    const by = c.fromY + (WATER_Y - c.fromY) * k - Math.sin(k * Math.PI) * c.height;
    drawLine(ctx, tip, { x: bx, y: by }, 26 * (1 - k));
    drawBobber(ctx, bx, by);
  } else if (['waiting', 'bite'].includes(state.mode) && state.bobber) {
    const b = state.bobber;
    const bobY = b.y + Math.sin(state.t * 2.2) * 2.2 + b.dip;
    drawLine(ctx, tip, { x: b.x, y: bobY - 8 }, 34);
    drawBobber(ctx, b.x, bobY, 0);
    if (state.mode === 'bite') {
      const pop = 1 + Math.sin(state.t * 18) * 0.14;
      ctx.save();
      ctx.translate(b.x, bobY - 62);
      ctx.scale(pop, pop);
      ctx.fillStyle = '#e83d2e';
      ctx.beginPath(); ctx.arc(0, 0, 21, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 27px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('!', 0, 1);
      ctx.restore();
      // Hook-window ring draining around the bobber.
      const frac = Math.max(0, state.biteTimer / gearTier('rod').hookWindow);
      ctx.strokeStyle = '#ffc94d';
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.arc(b.x, bobY, 24, -Math.PI / 2, -Math.PI / 2 + frac * Math.PI * 2);
      ctx.stroke();
    }
  } else if (state.mode === 'reeling' && state.reel) {
    const reel = state.reel;
    const fy = WATER_Y + 4 + Math.sin(state.t * (reel.surge ? 13 : 8)) * 7;
    const len = reel.sp.len * 1.12;
    drawLine(ctx, tip, { x: reel.fishX - len * 0.46, y: fy - 4 }, 4, true);
    drawFish(ctx, reel.sp, reel.fishX, fy, len,
      { wag: reel.wag, angle: Math.sin(state.t * 9) * 0.16 - 0.1, mouthOpen: 0.85 });
  } else if (state.mode === 'caught' && state.lastCatch && state.lastCatch.anim < 0.95) {
    // Victory leap from the water toward the bucket.
    const c = state.lastCatch;
    const k = Math.min(1, c.anim / 0.95);
    const lx = c.fromX + (148 - c.fromX) * k;
    const ly = WATER_Y - Math.sin(k * Math.PI) * 215 - k * 44;
    drawFish(ctx, c.sp, lx, ly, c.sp.len * 1.05,
      { wag: state.t * 13, angle: -0.7 + k * 1.5, mouthOpen: 0.7 });
  } else if (['idle', 'title', 'shop', 'log', 'dayend'].includes(state.mode)) {
    const sway = Math.sin(state.t * 1.8) * 7;
    drawLine(ctx, tip, { x: tip.x + 18 + sway, y: tip.y + 82 }, 14);
    drawBobber(ctx, tip.x + 18 + sway, tip.y + 88);
  }

  particles.draw(ctx);

  if (state.mode !== 'title') drawHUD(ctx, state);
  if (state.mode === 'charging') drawPowerMeter(ctx, state);
  if (state.mode === 'reeling') drawReelMeters(ctx, state);
  if (state.mode === 'caught') drawCatchCard(ctx, state);
  if (state.mode === 'shop') drawShop(ctx, state, state.hoverShop);
  if (state.mode === 'log') drawLog(ctx, state);
  drawToasts(ctx, state);
  if (!['shop', 'log', 'title', 'dayend'].includes(state.mode)) drawHint(ctx, state);
  if (state.mode === 'title') drawTitle(ctx, state);
  if (state.mode === 'dayend') drawDaySummary(ctx, state);
  if (state.paused) drawPaused(ctx);
}

// ---------- demo showcase states (screenshots) ----------
function setupDemo(n) {
  state.clock = 18.22;
  state.day = 3;
  state.coins = 246;
  state.caughtToday = 3;
  state.weightToday = 4.6;
  state.earnedToday = 168;
  state.rareToday = 0;
  state.bestToday = { name: 'Silver Trout', kg: 1.9 };
  state.log = {
    minnow: { count: 4, best: 0.24 }, bluegill: { count: 3, best: 0.71 },
    perch: { count: 2, best: 1.12 }, sunfish: { count: 2, best: 0.62 },
    trout: { count: 1, best: 1.9 }, pike: { count: 1, best: 2.6 },
    koi: { count: 1, best: 1.4 }, catfish: { count: 1, best: 2.2 },
  };
  state.t = 12.4;
  if (n === 1) {
    state.mode = 'waiting';
    state.bobber = { x: 858, y: WATER_Y, dip: 3 };
    state.pendingSpecies = speciesById('carp');
    state.approachFish = { sp: speciesById('carp'), x: 792, y: WATER_Y + 46, wag: 2.1, scale: 1.02 };
    state.hint = 'A golden shadow circles your bobber…';
    particles.ripple(858, WATER_Y + 4, 12);
    particles.ripple(830, WATER_Y + 6, 7);
  } else if (n === 2) {
    state.mode = 'reeling';
    state.caughtToday = 5;
    state.weightToday = 8.9;
    state.earnedToday = 342;
    state.coins = 402;
    const sp = speciesById('bass');
    state.reel = {
      sp, kg: 3.4, progress: 47, tension: 57, tensionCap: 100,
      stamina: 62, staminaMax: 118, surge: false, surgeTimer: 9, surgeLeft: 0,
      slackTime: 0, snapTime: 0, slackWarn: false, fishX: 884, wag: 1.3, splashTimer: 9,
    };
    particles.splash(884, WATER_Y, 1.0);
    particles.splash(838, WATER_Y, 0.6);
  } else if (n === 3) {
    state.mode = 'caught';
    state.caughtToday = 7;
    state.weightToday = 15.8;
    state.earnedToday = 864;
    state.rareToday = 2;
    state.coins = 858;
    state.questsDone = ['catch5', 'rare1'];
    state.bestToday = { name: 'Crystal Arowana', kg: 4.82 };
    state.log.arowana = { count: 1, best: 4.82 };
    state.lastCatch = { sp: speciesById('arowana'), kg: 4.82, value: 612, isNew: true, anim: 1.4, fromX: 812 };
    particles.splash(812, WATER_Y, 1.3);
    particles.sparkles(W / 2, 300, 22, '#ffc94d');
  } else if (n === 4) {
    state.mode = 'shop';
    state.returnMode = 'idle';
    state.gearLevels = { rod: 1, line: 1, bait: 1, lure: 0 };
    state.coins = 386;
    state.caughtToday = 6;
    state.weightToday = 11.4;
    state.earnedToday = 512;
    state.rareToday = 1;
    state.questsDone = ['catch5'];
    state.bestToday = { name: 'Golden Carp', kg: 3.9 };
    state.log.carp = { count: 2, best: 3.9 };
  }
}
if (demo >= 1 && demo <= 4) setupDemo(demo);

// ---------- loop ----------
let lastTs = performance.now();
function frame(ts) {
  const dt = Math.min(0.05, (ts - lastTs) / 1000);
  lastTs = ts;
  if (!state.paused) update(dt);
  render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
