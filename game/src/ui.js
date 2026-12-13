// HUD, panels and overlays: coin/catch counters, the day clock, quest tracker,
// tackle shop, collection log, catch card, title and day-summary screens.
// All panels are canvas-drawn glass cards; geometry helpers are exported so
// main.js can hit-test mouse clicks against exactly what was drawn.

import { SPECIES, RARITIES, GEAR, QUESTS } from './fishdata.js';
import { drawFish } from './fishdraw.js';
import { W, H } from './scene.js';

const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';
const GOLD = '#ffc94d';
const INK = '#f4f7fa';
const DIM = '#b9c7d4';

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, x, y, w, h, r = 18) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = 26;
  ctx.shadowOffsetY = 8;
  roundRect(ctx, x, y, w, h, r);
  ctx.fillStyle = 'rgba(15,23,38,0.90)';
  ctx.fill();
  ctx.restore();
  roundRect(ctx, x, y, w, h, r);
  ctx.strokeStyle = 'rgba(255,201,77,0.35)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
}

function text(ctx, str, x, y, size, color = INK, align = 'left', weight = 700) {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

export function drawCoin(ctx, x, y, r = 11) {
  const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.35, 1, x, y, r);
  g.addColorStop(0, '#ffe9a3');
  g.addColorStop(0.7, '#ffc94d');
  g.addColorStop(1, '#d99a1c');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#a8740f';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  text(ctx, 'c', x, y + 0.5, r * 1.05, '#8a5f08', 'center', 800);
}

function drawFishIcon(ctx, x, y, s, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, s, s * 0.52, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x + s * 0.8, y);
  ctx.lineTo(x + s * 1.45, y - s * 0.55);
  ctx.lineTo(x + s * 1.45, y + s * 0.55);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#16222f';
  ctx.beginPath(); ctx.arc(x - s * 0.45, y - s * 0.12, s * 0.13, 0, Math.PI * 2); ctx.fill();
}

export function formatClock(clock) {
  const h = Math.floor(clock);
  const m = Math.floor((clock - h) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function dayPhaseLabel(clock) {
  if (clock < 9) return 'Morning';
  if (clock < 16.5) return 'Afternoon';
  if (clock < 19.3) return 'Dusk';
  return 'Night';
}

// Clickable HUD buttons (also bound to keys B / L / M / P).
export function hudButtons() {
  return [
    { id: 'shop', label: 'Shop', key: 'B', x: W - 352, y: 14, w: 104, h: 40 },
    { id: 'log', label: 'Log', key: 'L', x: W - 238, y: 14, w: 104, h: 40 },
    { id: 'mute', label: '', key: 'M', x: W - 124, y: 14, w: 52, h: 40 },
    { id: 'pause', label: '', key: 'P', x: W - 62, y: 14, w: 52, h: 40 },
  ];
}

export function drawHUD(ctx, state) {
  // Top-left counters.
  panel(ctx, 14, 14, 330, 56, 14);
  drawCoin(ctx, 42, 42, 14);
  text(ctx, String(state.coins), 66, 43, 25, GOLD);
  drawFishIcon(ctx, 168, 42, 15, '#7fd0e8');
  text(ctx, `${state.caughtToday} caught`, 196, 34, 17);
  text(ctx, `${state.weightToday.toFixed(1)} kg today`, 196, 54, 14, DIM, 'left', 600);

  // Centre day clock with a sun arc.
  panel(ctx, W / 2 - 132, 14, 264, 56, 14);
  text(ctx, `Day ${state.day}`, W / 2 - 112, 42, 17, DIM);
  const arcCx = W / 2 + 6, arcCy = 58, arcR = 34;
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(arcCx, arcCy, arcR, Math.PI, 0); ctx.stroke();
  const dayT = Math.min(1, Math.max(0, (state.clock - 6) / 14));
  const ang = Math.PI + dayT * Math.PI;
  const sx = arcCx + Math.cos(ang) * arcR;
  const sy = arcCy + Math.sin(ang) * arcR;
  ctx.fillStyle = state.clock > 19.3 ? '#e8ecf4' : GOLD;
  ctx.shadowColor = GOLD;
  ctx.shadowBlur = state.clock > 19.3 ? 0 : 9;
  ctx.beginPath(); ctx.arc(sx, sy, 6, 0, Math.PI * 2); ctx.fill();
  ctx.shadowBlur = 0;
  text(ctx, formatClock(state.clock), W / 2 + 58, 34, 21);
  text(ctx, dayPhaseLabel(state.clock), W / 2 + 58, 55, 13.5, DIM, 'left', 600);

  // Buttons.
  for (const b of hudButtons()) {
    const active = (b.id === 'shop' && state.mode === 'shop') || (b.id === 'log' && state.mode === 'log');
    roundRect(ctx, b.x, b.y, b.w, b.h, 12);
    ctx.fillStyle = active ? 'rgba(255,201,77,0.92)' : 'rgba(15,23,38,0.82)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,201,77,0.45)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    const fg = active ? '#2a1f08' : INK;
    if (b.id === 'mute') {
      text(ctx, state.muted ? '✕♪' : '♪', b.x + b.w / 2, b.y + b.h / 2 + 1, 21, fg, 'center');
    } else if (b.id === 'pause') {
      text(ctx, state.paused ? '▶' : '❚❚', b.x + b.w / 2, b.y + b.h / 2 + 1, 16, fg, 'center');
    } else {
      text(ctx, b.label, b.x + 16, b.y + b.h / 2 + 1, 17, fg);
      roundRect(ctx, b.x + b.w - 34, b.y + 9, 24, 22, 6);
      ctx.fillStyle = active ? 'rgba(0,0,0,0.16)' : 'rgba(255,255,255,0.14)';
      ctx.fill();
      text(ctx, b.key, b.x + b.w - 22, b.y + b.h / 2 + 1, 13, fg, 'center');
    }
  }

  drawQuestTracker(ctx, state);
}

function questProgress(state, quest) {
  if (quest.metric === 'caught') return state.caughtToday;
  if (quest.metric === 'earned') return state.earnedToday;
  if (quest.metric === 'rare') return state.rareToday;
  return 0;
}

function drawQuestTracker(ctx, state) {
  if (state.mode === 'shop' || state.mode === 'log') return;
  const x = W - 352, y = 66, w = 342;
  panel(ctx, x, y, w, 34 + QUESTS.length * 27, 14);
  text(ctx, '★ Daily quests', x + 16, y + 20, 15.5, GOLD);
  QUESTS.forEach((q, i) => {
    const qy = y + 48 + i * 27;
    const prog = Math.min(questProgress(state, q), q.target);
    const done = state.questsDone.includes(q.id);
    text(ctx, done ? '✓' : '○', x + 18, qy, 16, done ? '#7fd08a' : DIM, 'center');
    text(ctx, q.text, x + 36, qy, 14.5, done ? DIM : INK, 'left', 600);
    text(ctx, done ? `+${q.reward}` : `${prog}/${q.target}`, x + w - 16, qy, 14, done ? '#7fd08a' : GOLD, 'right');
  });
}

// Bottom-centre contextual hint with a soft pill background.
export function drawHint(ctx, state) {
  if (!state.hint) return;
  ctx.font = `700 17px ${FONT}`;
  const w = ctx.measureText(state.hint).width + 44;
  const x = W / 2 - w / 2, y = H - 52;
  roundRect(ctx, x, y, w, 38, 19);
  ctx.fillStyle = 'rgba(12,19,32,0.78)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  text(ctx, state.hint, W / 2, y + 20, 17, INK, 'center');
}

export function drawToasts(ctx, state) {
  state.toasts.forEach((toast, i) => {
    const alpha = Math.min(1, toast.life * 2.4, (toast.maxLife - toast.life) * 1.6);
    ctx.globalAlpha = Math.max(0, alpha);
    ctx.font = `800 19px ${FONT}`;
    const w = ctx.measureText(toast.text).width + 48;
    const x = W / 2 - w / 2;
    const y = 150 + i * 48 - Math.min(10, toast.life * 26);
    roundRect(ctx, x, y, w, 40, 20);
    ctx.fillStyle = toast.color || 'rgba(20,34,28,0.92)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,201,77,0.55)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    text(ctx, toast.text, W / 2, y + 21, 19, '#fff6dd', 'center', 800);
    ctx.globalAlpha = 1;
  });
}

// Vertical cast-power meter with the predicted depth zone.
export function drawPowerMeter(ctx, state) {
  const x = 392, y = 268, w = 26, h = 196;
  panel(ctx, x - 12, y - 44, w + 96, h + 66, 14);
  text(ctx, 'POWER', x + w / 2 + 34, y - 24, 14.5, GOLD, 'center', 800);
  roundRect(ctx, x, y, w, h, 12);
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fill();
  const fillH = (state.power / 100) * h;
  const grad = ctx.createLinearGradient(0, y + h, 0, y);
  grad.addColorStop(0, '#58c472');
  grad.addColorStop(0.55, '#ffc94d');
  grad.addColorStop(1, '#e85d3d');
  ctx.save();
  roundRect(ctx, x, y, w, h, 12);
  ctx.clip();
  ctx.fillStyle = grad;
  ctx.fillRect(x, y + h - fillH, w, fillH);
  ctx.restore();
  // Zone ticks.
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  [0.34, 0.68].forEach(k => ctx.fillRect(x - 4, y + h * (1 - k), w + 8, 2));
  const zone = state.power < 34 ? 'Shallow' : state.power < 68 ? 'Mid-depth' : 'Deep water';
  text(ctx, zone, x + w + 14, y + h - fillH, 16, INK);
  text(ctx, 'release to cast!', x + w / 2 + 34, y + h + 18, 13.5, DIM, 'center', 600);
}

// Reel minigame meters: tension (keep it in the green), progress, fish stamina.
export function drawReelMeters(ctx, state) {
  const reel = state.reel;
  if (!reel) return;
  const x = W / 2 - 300, y = H - 158, w = 600;
  panel(ctx, x, y, w, 140, 16);
  text(ctx, reel.surge ? '⚠ IT SURGES — ease off!' : reel.slackWarn ? '⚠ Line going slack — reel!' : 'Hold to reel · release to ease tension',
    W / 2, y + 22, 16.5, reel.surge || reel.slackWarn ? '#ff9e7a' : INK, 'center', 800);

  // Tension bar with green safe zone and red snap zone.
  const bx = x + 34, bw = w - 68, by = y + 54, bh = 20;
  text(ctx, 'TENSION', bx, by - 11, 12.5, DIM, 'left', 800);
  roundRect(ctx, bx, by, bw, bh, 10);
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fill();
  const cap = reel.tensionCap;
  const greenFrom = 30 / cap, greenTo = 78 / cap;
  ctx.save();
  roundRect(ctx, bx, by, bw, bh, 10);
  ctx.clip();
  ctx.fillStyle = 'rgba(88,196,114,0.55)';
  ctx.fillRect(bx + bw * greenFrom, by, bw * (greenTo - greenFrom), bh);
  ctx.fillStyle = 'rgba(232,93,61,0.65)';
  ctx.fillRect(bx + bw * (92 / cap), by, bw * (1 - 92 / cap), bh);
  const tFill = Math.min(1, reel.tension / cap);
  const tGrad = ctx.createLinearGradient(bx, 0, bx + bw, 0);
  tGrad.addColorStop(0, '#58c472');
  tGrad.addColorStop(0.6, '#ffc94d');
  tGrad.addColorStop(1, '#e83d2e');
  ctx.fillStyle = tGrad;
  ctx.fillRect(bx, by, bw * tFill, bh);
  ctx.restore();
  const needleX = bx + bw * tFill;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(needleX - 6, by - 4); ctx.lineTo(needleX + 6, by - 4); ctx.lineTo(needleX, by + 4);
  ctx.closePath(); ctx.fill();

  // Progress + stamina bars.
  const py = y + 96;
  text(ctx, 'REELING IN', bx, py - 2, 12.5, DIM, 'left', 800);
  roundRect(ctx, bx + 104, py - 9, bw - 104, 15, 7);
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fill();
  roundRect(ctx, bx + 104, py - 9, (bw - 104) * Math.min(1, reel.progress / 100), 15, 7);
  ctx.fillStyle = '#5fb6e8';
  ctx.fill();
  drawFishIcon(ctx, bx + 104 + (bw - 104) * Math.min(1, reel.progress / 100), py - 1.5, 10, '#bfe6f2');

  const sy = y + 122;
  text(ctx, 'FISH STAMINA', bx, sy - 2, 12.5, DIM, 'left', 800);
  roundRect(ctx, bx + 104, sy - 9, bw - 104, 13, 6);
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fill();
  roundRect(ctx, bx + 104, sy - 9, (bw - 104) * Math.max(0, reel.stamina / reel.staminaMax), 13, 6);
  ctx.fillStyle = '#c792ea';
  ctx.fill();
}

// The celebration card shown for every landed fish.
export function drawCatchCard(ctx, state) {
  const c = state.lastCatch;
  if (!c) return;
  const pop = Math.min(1, c.anim * 3.2);
  const scale = 0.82 + 0.18 * (1 - Math.pow(1 - pop, 3));
  const w = 500 * scale, h = 318 * scale;
  const x = W / 2 - w / 2, y = 168;
  ctx.save();
  ctx.globalAlpha = pop;
  panel(ctx, x, y, w, h, 22);
  const rarity = RARITIES[c.sp.rarity];
  // Rarity ribbon.
  roundRect(ctx, x, y, w, 46 * scale, 22);
  ctx.fillStyle = rarity.color;
  ctx.fill();
  ctx.fillRect(x, y + 30 * scale, w, 16 * scale);
  text(ctx, `${'★'.repeat(rarity.stars)}  ${rarity.label.toUpperCase()}  ${'★'.repeat(rarity.stars)}`,
    W / 2, y + 24 * scale, 19 * scale, '#1c2733', 'center', 800);
  if (c.isNew) {
    ctx.save();
    ctx.translate(x + w - 66 * scale, y + 66 * scale);
    ctx.rotate(0.22);
    roundRect(ctx, -58 * scale, -16 * scale, 116 * scale, 32 * scale, 16 * scale);
    ctx.fillStyle = '#e85d3d';
    ctx.fill();
    text(ctx, 'NEW SPECIES!', 0, 1, 15 * scale, '#ffffff', 'center', 800);
    ctx.restore();
  }
  // The fish itself, gently wagging, over a soft spotlight.
  const spot = ctx.createRadialGradient(W / 2, y + 138 * scale, 8, W / 2, y + 138 * scale, 190 * scale);
  spot.addColorStop(0, 'rgba(255,240,200,0.28)');
  spot.addColorStop(1, 'rgba(255,240,200,0)');
  ctx.fillStyle = spot;
  ctx.fillRect(x, y + 46 * scale, w, 190 * scale);
  drawFish(ctx, c.sp, W / 2, y + 138 * scale, Math.min(300, c.sp.len * 2.1) * scale,
    { wag: state.t * 7, mouthOpen: 0.55 + Math.sin(state.t * 5) * 0.3 });
  text(ctx, c.sp.name, W / 2, y + 222 * scale, 31 * scale, INK, 'center', 800);
  text(ctx, `${c.kg.toFixed(2)} kg`, W / 2 - 108 * scale, y + 258 * scale, 21 * scale, '#7fd0e8', 'center');
  drawCoin(ctx, W / 2 + 52 * scale, y + 258 * scale, 12 * scale);
  text(ctx, `+${c.value} coins`, W / 2 + 126 * scale, y + 259 * scale, 21 * scale, GOLD, 'center');
  text(ctx, `Catch #${state.caughtToday} today · click or Space to cast again`,
    W / 2, y + h - 24 * scale, 14.5 * scale, DIM, 'center', 600);
  ctx.restore();
}

// Shop geometry shared with click handling.
export const SHOP = { x: 196, y: 96, w: 888, h: 528, rowH: 104, rowY: 196 };
export function shopBuyRects() {
  return GEAR.map((track, i) => ({
    id: track.id,
    x: SHOP.x + 452, y: SHOP.rowY + i * SHOP.rowH + 22, w: 168, h: 52,
  }));
}

const GEAR_ICONS = { rod: '🎣', line: '🧵', bait: '🪱', lure: '✨' };

export function drawShop(ctx, state, hoverId) {
  const { x, y, w, h } = SHOP;
  ctx.fillStyle = 'rgba(8,12,22,0.45)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, x, y, w, h, 22);
  text(ctx, '🛠  Tackle Shop', x + 34, y + 42, 30, INK, 'left', 800);
  drawCoin(ctx, x + w - 330, y + 42, 14);
  text(ctx, `${state.coins} coins`, x + w - 306, y + 43, 22, GOLD);
  text(ctx, 'Keys 1–4 buy · B / Esc to close', x + w - 34, y + h - 15, 14.5, DIM, 'right', 600);
  ctx.fillStyle = 'rgba(255,201,77,0.35)';
  ctx.fillRect(x + 34, y + 68, w - 68, 2);

  GEAR.forEach((track, i) => {
    const level = state.gearLevels[track.id];
    const current = track.tiers[level];
    const next = track.tiers[level + 1];
    const ry = SHOP.rowY + i * SHOP.rowH;
    roundRect(ctx, x + 28, ry, 612, SHOP.rowH - 14, 16);
    ctx.fillStyle = 'rgba(255,255,255,0.055)';
    ctx.fill();
    text(ctx, GEAR_ICONS[track.id], x + 66, ry + 46, 34, INK, 'center');
    text(ctx, track.name, x + 104, ry + 30, 20, INK, 'left', 800);
    // Tier pips.
    for (let p = 0; p < 3; p++) {
      ctx.fillStyle = p <= level ? GOLD : 'rgba(255,255,255,0.2)';
      ctx.beginPath(); ctx.arc(x + 196 + p * 20, ry + 30, 6.5, 0, Math.PI * 2); ctx.fill();
    }
    text(ctx, current.name, x + 104, ry + 58, 16.5, '#7fd0e8', 'left', 700);
    text(ctx, next ? `Next: ${next.blurb}` : current.blurb, x + 104, ry + 80, 14, DIM, 'left', 600);

    const btn = shopBuyRects()[i];
    if (next) {
      const afford = state.coins >= next.price;
      roundRect(ctx, btn.x, btn.y, btn.w, btn.h, 14);
      ctx.fillStyle = afford ? (hoverId === track.id ? '#ffd970' : GOLD) : 'rgba(255,255,255,0.13)';
      ctx.fill();
      text(ctx, next.name, btn.x + btn.w / 2, btn.y + 17, 14.5, afford ? '#2a1f08' : DIM, 'center', 800);
      drawCoin(ctx, btn.x + btn.w / 2 - 34, btn.y + 38, 9);
      text(ctx, String(next.price), btn.x + btn.w / 2 + 8, btn.y + 39, 17, afford ? '#2a1f08' : DIM, 'center', 800);
    } else {
      roundRect(ctx, btn.x, btn.y, btn.w, btn.h, 14);
      ctx.fillStyle = 'rgba(127,208,138,0.2)';
      ctx.fill();
      text(ctx, '★ MAX TIER', btn.x + btn.w / 2, btn.y + btn.h / 2 + 1, 16, '#7fd08a', 'center', 800);
    }
  });

  // Right sidebar: today's earnings and collection progress.
  const sx = x + 664, sw = w - 664 - 28;
  roundRect(ctx, sx, SHOP.rowY, sw, SHOP.rowH * 4 - 14, 16);
  ctx.fillStyle = 'rgba(255,201,77,0.08)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,201,77,0.3)';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  text(ctx, "Today's catch", sx + sw / 2, SHOP.rowY + 30, 18, GOLD, 'center', 800);
  const rows = [
    ['Fish caught', String(state.caughtToday)],
    ['Total weight', `${state.weightToday.toFixed(1)} kg`],
    ['Coins earned', `${state.earnedToday}`],
    ['Best today', state.bestToday ? `${state.bestToday.kg.toFixed(1)} kg` : '—'],
  ];
  rows.forEach(([label, value], i) => {
    const ry = SHOP.rowY + 66 + i * 38;
    text(ctx, label, sx + 18, ry, 14.5, DIM, 'left', 600);
    text(ctx, value, sx + sw - 18, ry, 16.5, INK, 'right', 800);
  });
  if (state.bestToday) {
    text(ctx, state.bestToday.name, sx + sw / 2, SHOP.rowY + 66 + 4 * 38 - 6, 13.5, '#7fd0e8', 'center', 600);
  }
  const found = Object.keys(state.log).length;
  text(ctx, 'Collection', sx + sw / 2, SHOP.rowY + 268, 18, GOLD, 'center', 800);
  text(ctx, `${found} / ${SPECIES.length} species`, sx + sw / 2, SHOP.rowY + 298, 17, INK, 'center');
  roundRect(ctx, sx + 18, SHOP.rowY + 318, sw - 36, 13, 6);
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.fill();
  roundRect(ctx, sx + 18, SHOP.rowY + 318, (sw - 36) * found / SPECIES.length, 13, 6);
  ctx.fillStyle = '#58c472';
  ctx.fill();
  text(ctx, 'Press L for the full log', sx + sw / 2, SHOP.rowY + 356, 13.5, DIM, 'center', 600);
}

export function drawLog(ctx, state) {
  const x = 116, y = 84, w = 1048, h = 552;
  ctx.fillStyle = 'rgba(8,12,22,0.45)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, x, y, w, h, 22);
  const found = Object.keys(state.log).length;
  text(ctx, '📖  Collection Log', x + 34, y + 42, 30, INK, 'left', 800);
  text(ctx, `${found} of ${SPECIES.length} species discovered`, x + 34, y + 74, 16, DIM, 'left', 600);
  text(ctx, `Today: ${state.caughtToday} fish · ${state.weightToday.toFixed(1)} kg · ${state.earnedToday} coins earned`,
    x + w - 34, y + 42, 17, GOLD, 'right');
  text(ctx, 'L / Esc to close', x + w - 34, y + 74, 14.5, DIM, 'right', 600);

  const cols = 5, cellW = (w - 68 - (cols - 1) * 14) / cols, cellH = 128;
  SPECIES.forEach((sp, i) => {
    const cx = x + 34 + (i % cols) * (cellW + 14);
    const cy = y + 100 + Math.floor(i / cols) * (cellH + 14);
    const entry = state.log[sp.id];
    roundRect(ctx, cx, cy, cellW, cellH, 14);
    ctx.fillStyle = entry ? 'rgba(255,255,255,0.07)' : 'rgba(255,255,255,0.03)';
    ctx.fill();
    ctx.strokeStyle = entry ? RARITIES[sp.rarity].color + '88' : 'rgba(255,255,255,0.09)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    drawFish(ctx, sp, cx + cellW / 2, cy + 44, Math.min(118, sp.len * 0.95),
      { wag: state.t * 5 + i, silhouette: !entry, alpha: entry ? 1 : 0.55 });
    if (entry) {
      text(ctx, sp.name, cx + cellW / 2, cy + 88, 14.5, INK, 'center', 800);
      text(ctx, `${'★'.repeat(RARITIES[sp.rarity].stars)}  ×${entry.count}  best ${entry.best.toFixed(2)} kg`,
        cx + cellW / 2, cy + 110, 12.5, RARITIES[sp.rarity].color, 'center', 700);
    } else {
      text(ctx, '???', cx + cellW / 2, cy + 88, 15, DIM, 'center', 800);
      text(ctx, `${'★'.repeat(RARITIES[sp.rarity].stars)}  not yet caught`, cx + cellW / 2, cy + 110, 12.5, DIM, 'center', 600);
    }
  });
}

export function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(8,12,26,0.34)';
  ctx.fillRect(0, 0, W, H);
  const pulse = 1 + Math.sin(state.t * 2.4) * 0.012;
  ctx.save();
  ctx.translate(W / 2, 168);
  ctx.scale(pulse, pulse);
  ctx.font = `800 76px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 5;
  const grad = ctx.createLinearGradient(0, -42, 0, 42);
  grad.addColorStop(0, '#fff3cf');
  grad.addColorStop(0.55, GOLD);
  grad.addColorStop(1, '#e88a3d');
  ctx.fillStyle = grad;
  ctx.fillText('TIDEWATER ANGLER', 0, 0);
  ctx.restore();
  text(ctx, '— one cast at dusk —', W / 2, 226, 24, '#ffe9c4', 'center', 600);

  const x = W / 2 - 360, y = 262, w = 720, h = 252;
  panel(ctx, x, y, w, h, 20);
  const lines = [
    ['🎣  Hold mouse / Space', 'charge your cast, release to throw'],
    ['💧  Watch the bobber', 'nibbles first… then a big splash and “!”'],
    ['⚡  Click / Space fast', 'hook the fish inside the window'],
    ['🐟  Hold & release', 'keep tension in the green to land it'],
    ['🛠  Spend coins (B)', 'better rod, line, bait and lure'],
    ['📖  Collection log (L)', `${SPECIES.length} species, dawn to night`],
  ];
  lines.forEach(([left, right], i) => {
    const ly = y + 40 + i * 36;
    text(ctx, left, x + 44, ly, 17.5, GOLD, 'left', 800);
    text(ctx, right, x + 330, ly, 16.5, INK, 'left', 600);
  });

  const blink = 0.72 + Math.sin(state.t * 3.4) * 0.28;
  ctx.globalAlpha = blink;
  roundRect(ctx, W / 2 - 230, 548, 460, 56, 28);
  ctx.fillStyle = GOLD;
  ctx.fill();
  text(ctx, 'Click or press Space to start fishing', W / 2, 577, 20, '#2a1f08', 'center', 800);
  ctx.globalAlpha = 1;
  text(ctx, 'M mute · P pause · R restart day · deeper casts and dusk bring rarer fish',
    W / 2, 636, 14.5, 'rgba(255,255,255,0.85)', 'center', 600);
}

export function drawDaySummary(ctx, state) {
  ctx.fillStyle = 'rgba(6,10,22,0.55)';
  ctx.fillRect(0, 0, W, H);
  const x = W / 2 - 300, y = 130, w = 600, h = 440;
  panel(ctx, x, y, w, h, 22);
  text(ctx, `🌙  Day ${state.day} complete`, W / 2, y + 52, 34, GOLD, 'center', 800);
  text(ctx, 'The lanterns are lit and the lake goes quiet.', W / 2, y + 90, 16, DIM, 'center', 600);
  const rows = [
    ['Fish caught', String(state.caughtToday)],
    ['Total weight', `${state.weightToday.toFixed(1)} kg`],
    ['Coins earned', `${state.earnedToday}`],
    ['Best catch', state.bestToday ? `${state.bestToday.name} · ${state.bestToday.kg.toFixed(2)} kg` : 'none today'],
    ['Species found', `${Object.keys(state.log).length} / ${SPECIES.length}`],
    ['Coin purse', `${state.coins}`],
  ];
  rows.forEach(([label, value], i) => {
    const ry = y + 140 + i * 42;
    text(ctx, label, x + 64, ry, 18, DIM, 'left', 600);
    text(ctx, value, x + w - 64, ry, 19, INK, 'right', 800);
  });
  roundRect(ctx, W / 2 - 200, y + h - 76, 400, 52, 26);
  ctx.fillStyle = GOLD;
  ctx.fill();
  text(ctx, `Start Day ${state.day + 1}  →`, W / 2, y + h - 49, 20, '#2a1f08', 'center', 800);
}

export function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(6,10,22,0.5)';
  ctx.fillRect(0, 0, W, H);
  text(ctx, '❚❚  Paused', W / 2, H / 2 - 16, 44, INK, 'center', 800);
  text(ctx, 'Press P or click to keep fishing', W / 2, H / 2 + 34, 18, DIM, 'center', 600);
}
