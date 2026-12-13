// The lakeside scene: time-of-day sky, sun and its reflection, layered
// mountains and pines, animated water over a visible underwater world,
// the wooden dock, and the angler with a bending rod. Everything is drawn
// with canvas vectors; palettes interpolate between keyframed hours so the
// lake visibly travels from dawn through dusk into night.

export const W = 1280;
export const H = 720;
export const WATER_Y = 472;
export const DOCK_DECK_Y = 458;
export const ANGLER_X = 288;

// hour -> palette keyframes
const KEYS = [
  { h: 5.5,  sky: ['#2c3a5e', '#7a5a7e', '#e8907a'], sun: '#ffb37a', water: ['#3d5a78', '#16283e'], far: '#4a5578', near: '#2e3c56', shore: '#22304a', dark: 0.45 },
  { h: 7.5,  sky: ['#6fb7e8', '#bfe3f2', '#ffe9c4'], sun: '#fff2c0', water: ['#4d94b8', '#1d4a66'], far: '#7d9bb8', near: '#4a6b84', shore: '#33506b', dark: 0.0 },
  { h: 12.5, sky: ['#4aa3e0', '#9fd4f0', '#e8f6fd'], sun: '#fffbe8', water: ['#3f96c4', '#17506e'], far: '#86a9c4', near: '#527a94', shore: '#385a74', dark: 0.0 },
  { h: 16.5, sky: ['#5a9fd8', '#a8cfe8', '#ffe3b0'], sun: '#ffe9a8', water: ['#468cb4', '#1a4a68'], far: '#7d9ab4', near: '#4c6e88', shore: '#344f68', dark: 0.05 },
  { h: 18.4, sky: ['#4a4a8a', '#c65f7e', '#ffb36b'], sun: '#ff9e4f', water: ['#5a6a9e', '#1c2c50'], far: '#5d5488', near: '#3c3a63', shore: '#2a2c4e', dark: 0.22 },
  { h: 19.6, sky: ['#1d2447', '#4a3a6e', '#c65f5e'], sun: '#ff7e47', water: ['#2e3c66', '#101c38'], far: '#33355e', near: '#22264a', shore: '#171c38', dark: 0.55 },
  { h: 21.0, sky: ['#0b1026', '#1a2145', '#2c2c52'], sun: '#f4f0dc', water: ['#1c2a4e', '#0a1428'], far: '#1c2142', near: '#141836', shore: '#0e1229', dark: 0.8 },
];

function hexRgb(hex) {
  return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
}
function mix(a, b, t) {
  const A = hexRgb(a), B = hexRgb(b);
  return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',')})`;
}

export function paletteAt(hour) {
  let i = 0;
  while (i < KEYS.length - 2 && hour > KEYS[i + 1].h) i++;
  const a = KEYS[i], b = KEYS[i + 1];
  const t = Math.min(1, Math.max(0, (hour - a.h) / (b.h - a.h)));
  return {
    sky: a.sky.map((c, j) => mix(c, b.sky[j], t)),
    sun: mix(a.sun, b.sun, t),
    water: a.water.map((c, j) => mix(c, b.water[j], t)),
    far: mix(a.far, b.far, t),
    near: mix(a.near, b.near, t),
    shore: mix(a.shore, b.shore, t),
    dark: a.dark + (b.dark - a.dark) * t,
  };
}

// Sun travels an arc; after 19.8 the moon takes over the same path end.
export function sunPosition(hour) {
  const t = Math.min(1, Math.max(0, (hour - 5.8) / 13.9));
  return { x: 170 + t * 900, y: WATER_Y - 26 - Math.sin(t * Math.PI) * 330, t };
}

function ridge(ctx, baseY, amp, seed, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, WATER_Y + 2);
  for (let x = 0; x <= W; x += 16) {
    const y = baseY
      - Math.abs(Math.sin(x * 0.004 + seed)) * amp
      - Math.sin(x * 0.011 + seed * 2.7) * amp * 0.32
      - Math.sin(x * 0.031 + seed * 5.1) * amp * 0.10;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(W, WATER_Y + 2);
  ctx.closePath();
  ctx.fill();
}

function pine(ctx, x, baseY, s, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x - 1.6 * s, baseY - 10 * s, 3.2 * s, 10 * s);
  for (let i = 0; i < 3; i++) {
    const wdt = (15 - i * 3.6) * s;
    const y = baseY - (8 + i * 11) * s;
    ctx.beginPath();
    ctx.moveTo(x - wdt / 2, y);
    ctx.lineTo(x, y - 15 * s);
    ctx.lineTo(x + wdt / 2, y);
    ctx.closePath();
    ctx.fill();
  }
}

// Deterministic pseudo-random from an integer seed (stable scenery).
function seeded(n) { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); }

export function drawBackground(ctx, state) {
  const { t, clock } = state;
  const pal = paletteAt(clock);
  const sun = sunPosition(clock);
  state._pal = pal;
  state._sun = sun;

  // Sky gradient.
  const sky = ctx.createLinearGradient(0, 0, 0, WATER_Y);
  sky.addColorStop(0, pal.sky[0]);
  sky.addColorStop(0.55, pal.sky[1]);
  sky.addColorStop(1, pal.sky[2]);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, WATER_Y + 2);

  // Stars fade in with darkness.
  if (pal.dark > 0.25) {
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 90; i++) {
      const sx = seeded(i * 3 + 1) * W;
      const sy = seeded(i * 3 + 2) * 300;
      const tw = 0.35 + 0.65 * Math.abs(Math.sin(t * 1.4 + i));
      ctx.globalAlpha = (pal.dark - 0.25) * tw;
      ctx.fillRect(sx, sy, 2, 2);
    }
    ctx.globalAlpha = 1;
  }

  // Drifting clouds, tinted by the hour.
  for (let i = 0; i < 7; i++) {
    const cx = ((seeded(i * 7 + 4) * 1500 + t * (6 + i * 1.7)) % 1560) - 140;
    const cy = 46 + seeded(i * 7 + 5) * 150;
    const s = 0.7 + seeded(i * 7 + 6) * 0.9;
    ctx.fillStyle = clock > 17.6 ? 'rgba(255,180,150,0.5)' : 'rgba(255,255,255,0.75)';
    ctx.beginPath();
    ctx.ellipse(cx, cy, 62 * s, 17 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx - 38 * s, cy + 5 * s, 40 * s, 13 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 42 * s, cy + 4 * s, 44 * s, 14 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 4 * s, cy - 12 * s, 38 * s, 15 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Birds crossing the evening sky.
  ctx.strokeStyle = 'rgba(30,34,54,0.75)';
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  for (let i = 0; i < 5; i++) {
    const bx = ((t * 26 + i * 260) % 1500) - 110;
    const by = 92 + i * 26 + Math.sin(t * 0.9 + i * 2) * 9;
    const flap = Math.sin(t * 7 + i * 1.8) * 6;
    ctx.beginPath();
    ctx.moveTo(bx - 13, by + flap);
    ctx.quadraticCurveTo(bx - 4, by - 4, bx, by);
    ctx.quadraticCurveTo(bx + 4, by - 4, bx + 13, by + flap);
    ctx.stroke();
  }

  // Mountain ridges and the far pine shore.
  ridge(ctx, WATER_Y - 118, 128, 1.7, pal.far);
  // Sun (or moon) with a soft glow.
  const isMoon = clock >= 19.9;
  const glow = ctx.createRadialGradient(sun.x, sun.y, 4, sun.x, sun.y, 190);
  glow.addColorStop(0, pal.sun);
  glow.addColorStop(0.25, 'rgba(255,190,110,0.35)');
  glow.addColorStop(1, 'rgba(255,170,90,0)');
  ctx.globalAlpha = isMoon ? 0.35 : 0.9;
  ctx.fillStyle = glow;
  ctx.fillRect(sun.x - 200, sun.y - 200, 400, 400);
  ctx.globalAlpha = 1;
  ctx.fillStyle = isMoon ? '#f2eeda' : pal.sun;
  ctx.beginPath(); ctx.arc(sun.x, sun.y, isMoon ? 26 : 38, 0, Math.PI * 2); ctx.fill();
  if (isMoon) {
    ctx.fillStyle = 'rgba(180,175,150,0.5)';
    [[-8, -4, 6], [9, 7, 4.5], [3, -12, 3.5]].forEach(([dx, dy, r]) => {
      ctx.beginPath(); ctx.arc(sun.x + dx, sun.y + dy, r, 0, Math.PI * 2); ctx.fill();
    });
  }

  ridge(ctx, WATER_Y - 52, 76, 4.3, pal.near);
  ctx.fillStyle = pal.shore;
  ctx.fillRect(0, WATER_Y - 16, W, 18);
  for (let i = 0; i < 46; i++) {
    const px = seeded(i * 11 + 2) * W;
    if (px > 330 && px < 420) continue; // keep the cast lane open
    pine(ctx, px, WATER_Y - 12, 0.75 + seeded(i * 11 + 3) * 0.85, pal.shore);
  }
}

export function drawWater(ctx, state) {
  const { t, clock } = state;
  const pal = state._pal;
  const sun = state._sun;

  // Underwater body.
  const grad = ctx.createLinearGradient(0, WATER_Y, 0, H);
  grad.addColorStop(0, pal.water[0]);
  grad.addColorStop(1, pal.water[1]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, WATER_Y, W, H - WATER_Y);

  // Light rays slanting down from the surface.
  ctx.save();
  ctx.beginPath(); ctx.rect(0, WATER_Y, W, H - WATER_Y); ctx.clip();
  ctx.fillStyle = clock > 17.6 ? 'rgba(255,170,100,0.07)' : 'rgba(190,235,255,0.09)';
  for (let i = 0; i < 6; i++) {
    const rx = 380 + i * 155 + Math.sin(t * 0.4 + i * 2.1) * 18;
    ctx.beginPath();
    ctx.moveTo(rx, WATER_Y);
    ctx.lineTo(rx + 44, WATER_Y);
    ctx.lineTo(rx - 36, H);
    ctx.lineTo(rx - 96, H);
    ctx.closePath();
    ctx.fill();
  }

  // Lake-bed plants and rocks (silhouettes).
  ctx.fillStyle = 'rgba(10,34,44,0.55)';
  for (let i = 0; i < 26; i++) {
    const px = 350 + seeded(i * 13 + 1) * 910;
    const ph = 34 + seeded(i * 13 + 2) * 62;
    const sway = Math.sin(t * 1.1 + i * 1.7) * 7;
    ctx.beginPath();
    ctx.moveTo(px - 4, H);
    ctx.quadraticCurveTo(px - 5, H - ph * 0.6, px + sway, H - ph);
    ctx.quadraticCurveTo(px + 5, H - ph * 0.6, px + 4, H);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(12,30,44,0.65)';
  [[430, 706, 58, 20], [720, 712, 84, 24], [1040, 708, 66, 21], [1210, 714, 52, 17]].forEach(([rx, ry, rw, rh]) => {
    ctx.beginPath(); ctx.ellipse(rx, ry, rw, rh, 0, Math.PI, 0); ctx.fill();
  });

  // Ambient bubbles.
  ctx.strokeStyle = 'rgba(220,245,255,0.5)';
  ctx.lineWidth = 1.3;
  for (let i = 0; i < 22; i++) {
    const bx = 370 + seeded(i * 17 + 3) * 880;
    const speed = 14 + seeded(i * 17 + 4) * 22;
    const by = H - ((t * speed + seeded(i * 17 + 5) * 260) % 238);
    ctx.beginPath(); ctx.arc(bx + Math.sin(t * 2 + i) * 3, by, 1.8 + seeded(i) * 2.6, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.restore();

}

export function drawSurface(ctx, state) {
  const { t, clock } = state;
  const sun = state._sun;
  // Sun reflection column: shimmering dashes under the sun.
  const reflAlpha = clock >= 19.9 ? 0.35 : 0.75;
  for (let row = 0; row < 26; row++) {
    const ry = WATER_Y + 8 + row * 9.2;
    const spread = 26 + row * 4.6;
    for (let k = 0; k < 3; k++) {
      const jitter = Math.sin(t * 2.6 + row * 1.9 + k * 4.2) * spread * 0.55;
      const wdt = (16 + seeded(row * 3 + k) * 30) * (1 - row / 44);
      ctx.fillStyle = clock > 17.6 ? 'rgba(255,166,88,0.55)' : 'rgba(255,246,200,0.5)';
      ctx.globalAlpha = reflAlpha * (1 - row / 30) * (0.55 + 0.45 * Math.sin(t * 3.4 + row + k * 2));
      ctx.fillRect(sun.x + jitter - wdt / 2, ry, wdt, 2.6);
    }
  }
  ctx.globalAlpha = 1;

  // Layered surface waves.
  for (let layer = 0; layer < 3; layer++) {
    ctx.strokeStyle = layer === 0
      ? (clock > 17.6 ? 'rgba(255,205,150,0.85)' : 'rgba(235,250,255,0.9)')
      : 'rgba(200,235,250,0.28)';
    ctx.lineWidth = layer === 0 ? 2.4 : 1.6;
    ctx.beginPath();
    const baseY = WATER_Y + layer * 13;
    for (let x = 0; x <= W; x += 10) {
      const y = baseY + Math.sin(x * 0.02 + t * (1.6 + layer * 0.5) + layer * 2) * (2.4 - layer * 0.5)
        + Math.sin(x * 0.006 - t * 0.8) * 1.8;
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  // Lily pads with one pink bloom.
  [[520, 512, 26], [566, 524, 18], [1128, 518, 30], [1180, 532, 20], [980, 540, 16]].forEach(([lx, ly, lr], i) => {
    const bob = Math.sin(t * 1.3 + i * 2.2) * 1.6;
    ctx.fillStyle = clock > 17.6 ? '#2e5a46' : '#3f7d54';
    ctx.beginPath();
    ctx.ellipse(lx, ly + bob, lr, lr * 0.34, 0, 0.35, Math.PI * 2 - 0.35);
    ctx.lineTo(lx, ly + bob);
    ctx.closePath(); ctx.fill();
    if (i === 2) {
      ctx.fillStyle = '#f2a7c3';
      for (let p = 0; p < 5; p++) {
        const a = (p / 5) * Math.PI * 2;
        ctx.beginPath();
        ctx.ellipse(lx + Math.cos(a) * 6, ly + bob - 5 + Math.sin(a) * 3, 6.5, 4, a, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#ffd94d';
      ctx.beginPath(); ctx.arc(lx, ly + bob - 5, 3.4, 0, Math.PI * 2); ctx.fill();
    }
  });
}

// Dock, props, reeds and the angler. `pose` carries the rod geometry the
// state machine computed: { tipX, tipY, ctrlX, ctrlY, lean, reelSpin }.
export function drawDockAndAngler(ctx, state, pose) {
  const { t, clock } = state;
  const dusk = clock > 17.6;

  // Dock posts going into the water.
  ctx.fillStyle = '#4a3524';
  [26, 128, 232, 322].forEach(px => ctx.fillRect(px, DOCK_DECK_Y, 15, 150));
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  [26, 128, 232, 322].forEach(px => ctx.fillRect(px + 10, DOCK_DECK_Y, 5, 150));

  // Deck planks with grain lines and a warm rim light at dusk.
  for (let i = 0; i < 9; i++) {
    const px = i * 40 - 6;
    ctx.fillStyle = i % 2 ? '#7d5a38' : '#8a6540';
    ctx.fillRect(px, DOCK_DECK_Y, 38, 15);
    ctx.fillStyle = 'rgba(60,38,20,0.5)';
    ctx.fillRect(px, DOCK_DECK_Y + 13, 38, 2);
    ctx.strokeStyle = 'rgba(90,60,34,0.55)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(px + 4, DOCK_DECK_Y + 5 + (i % 3));
    ctx.lineTo(px + 34, DOCK_DECK_Y + 4 + (i % 4));
    ctx.stroke();
  }
  ctx.fillStyle = dusk ? 'rgba(255,170,100,0.35)' : 'rgba(255,255,255,0.18)';
  ctx.fillRect(0, DOCK_DECK_Y, 356, 2.4);
  // Support beam under the deck edge.
  ctx.fillStyle = '#5d422a';
  ctx.fillRect(0, DOCK_DECK_Y + 15, 356, 9);

  // Lantern post with a glowing lamp at dusk.
  ctx.fillStyle = '#4a3524';
  ctx.fillRect(338, DOCK_DECK_Y - 108, 9, 108);
  ctx.fillRect(338, DOCK_DECK_Y - 108, 34, 8);
  const lampX = 366, lampY = DOCK_DECK_Y - 84;
  if (dusk || clock < 7) {
    const glow = ctx.createRadialGradient(lampX, lampY, 2, lampX, lampY, 74);
    glow.addColorStop(0, 'rgba(255,214,130,0.85)');
    glow.addColorStop(1, 'rgba(255,190,90,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(lampX - 76, lampY - 76, 152, 152);
    // Lantern reflection.
    ctx.fillStyle = 'rgba(255,196,110,0.4)';
    for (let i = 0; i < 7; i++) {
      const wdt = 12 + i * 5 + Math.sin(t * 3 + i * 2) * 5;
      ctx.globalAlpha = 0.5 - i * 0.06;
      ctx.fillRect(lampX - wdt / 2, WATER_Y + 10 + i * 11, wdt, 2.4);
    }
    ctx.globalAlpha = 1;
  }
  ctx.strokeStyle = '#2e2118';
  ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(lampX, DOCK_DECK_Y - 100); ctx.lineTo(lampX, lampY - 13); ctx.stroke();
  ctx.fillStyle = '#33261a';
  ctx.fillRect(lampX - 11, lampY - 14, 22, 5);
  ctx.fillRect(lampX - 11, lampY + 11, 22, 5);
  ctx.fillStyle = dusk ? '#ffd98a' : '#cfd8dc';
  ctx.fillRect(lampX - 8, lampY - 9, 16, 20);
  ctx.strokeStyle = '#33261a';
  ctx.lineWidth = 1.6;
  ctx.strokeRect(lampX - 8, lampY - 9, 16, 20);

  // Tackle box, bucket and coiled rope.
  ctx.fillStyle = '#b8452e';
  ctx.fillRect(196, DOCK_DECK_Y - 24, 46, 24);
  ctx.fillStyle = '#93351f';
  ctx.fillRect(196, DOCK_DECK_Y - 24, 46, 7);
  ctx.strokeStyle = '#5d2113';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(219, DOCK_DECK_Y - 24, 11, Math.PI, 0); ctx.stroke();
  ctx.fillStyle = '#e8c766';
  ctx.fillRect(214, DOCK_DECK_Y - 15, 10, 7);
  ctx.fillStyle = '#7e8b94';
  ctx.beginPath();
  ctx.moveTo(132, DOCK_DECK_Y - 30); ctx.lineTo(164, DOCK_DECK_Y - 30);
  ctx.lineTo(160, DOCK_DECK_Y); ctx.lineTo(136, DOCK_DECK_Y);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#5f6d76';
  ctx.fillRect(130, DOCK_DECK_Y - 33, 36, 5);
  ctx.strokeStyle = '#c9a86a';
  ctx.lineWidth = 3.4;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.ellipse(88, DOCK_DECK_Y - 4 - i * 4.5, 20 - i * 3.5, 5.5, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  drawAngler(ctx, state, pose);

  // Foreground reeds at the left edge.
  ctx.strokeStyle = dusk ? '#274d3a' : '#35684c';
  ctx.lineCap = 'round';
  for (let i = 0; i < 12; i++) {
    const rx = 6 + i * 9 + seeded(i * 5) * 6;
    const rh = 96 + seeded(i * 5 + 1) * 74;
    const sway = Math.sin(t * 1.2 + i * 1.3) * 6;
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(rx, H);
    ctx.quadraticCurveTo(rx + sway * 0.4, H - rh * 0.6, rx + sway, H - rh);
    ctx.stroke();
    if (i % 3 === 0) { // cattail head
      ctx.fillStyle = '#6b4a2c';
      ctx.beginPath();
      ctx.ellipse(rx + sway, H - rh + 12, 4.6, 15, sway * 0.02, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Fireflies drifting over the reeds and dock at dusk.
  if (clock > 17.9) {
    for (let i = 0; i < 26; i++) {
      const fx = 40 + seeded(i * 19 + 1) * 620 + Math.sin(t * 0.7 + i * 2.4) * 26;
      const fy = 380 + seeded(i * 19 + 2) * 150 + Math.cos(t * 0.9 + i * 1.7) * 16;
      const pulse = Math.max(0, Math.sin(t * 2.2 + i * 2.9));
      ctx.fillStyle = `rgba(255,236,150,${0.15 + pulse * 0.75})`;
      ctx.shadowColor = '#ffe98a';
      ctx.shadowBlur = 8 * pulse;
      ctx.beginPath(); ctx.arc(fx, fy, 2.1, 0, Math.PI * 2); ctx.fill();
    }
    ctx.shadowBlur = 0;
  }
}

function drawAngler(ctx, state, pose) {
  const { t } = state;
  const x = ANGLER_X;
  const feetY = DOCK_DECK_Y;
  const lean = pose.lean || 0;
  const bob = Math.sin(t * 1.6) * 1.4;
  const hipY = feetY - 74 + bob * 0.4;
  const shoulderX = x + 6 + lean * 16;
  const shoulderY = feetY - 128 + bob;
  const headX = shoulderX + 7;
  const headY = shoulderY - 24;

  ctx.lineCap = 'round';

  // Soft shadow on the deck.
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.beginPath(); ctx.ellipse(x + 8, feetY + 4, 44, 6, 0, 0, Math.PI * 2); ctx.fill();

  // Legs in waders and boots.
  ctx.strokeStyle = '#3f5a4c';
  ctx.lineWidth = 15;
  ctx.beginPath(); ctx.moveTo(x - 4, hipY); ctx.lineTo(x - 14, feetY - 26); ctx.lineTo(x - 15, feetY - 4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 8, hipY); ctx.lineTo(x + 20, feetY - 28); ctx.lineTo(x + 22, feetY - 4); ctx.stroke();
  ctx.fillStyle = '#2c2118';
  ctx.fillRect(x - 26, feetY - 8, 24, 8);
  ctx.fillRect(x + 12, feetY - 8, 26, 8);

  // Torso: teal jacket with a tan fishing vest.
  ctx.strokeStyle = '#2e6b74';
  ctx.lineWidth = 27;
  ctx.beginPath(); ctx.moveTo(x + 2, hipY + 4); ctx.lineTo(shoulderX, shoulderY + 8); ctx.stroke();
  ctx.fillStyle = '#c8a15e';
  ctx.beginPath();
  ctx.moveTo(shoulderX - 13, shoulderY + 2);
  ctx.lineTo(shoulderX + 13, shoulderY + 6);
  ctx.lineTo(x + 14, hipY + 8);
  ctx.lineTo(x - 10, hipY + 6);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#a87f42';
  ctx.fillRect(shoulderX - 2, shoulderY + 26, 15, 12);
  ctx.fillRect(shoulderX - 4, shoulderY + 44, 15, 12);
  ctx.fillStyle = '#8a6530';
  ctx.fillRect(shoulderX - 2, shoulderY + 26, 15, 3.4);
  ctx.fillRect(shoulderX - 4, shoulderY + 44, 15, 3.4);

  // Scarf fluttering behind.
  ctx.fillStyle = '#d96a4a';
  const flutter = Math.sin(t * 3.1) * 5;
  ctx.beginPath();
  ctx.moveTo(shoulderX - 8, shoulderY + 2);
  ctx.quadraticCurveTo(shoulderX - 34, shoulderY + 6 + flutter, shoulderX - 46, shoulderY + 20 + flutter);
  ctx.quadraticCurveTo(shoulderX - 30, shoulderY + 20, shoulderX - 10, shoulderY + 16);
  ctx.closePath(); ctx.fill();

  // Head, hair and a wide-brim hat.
  ctx.fillStyle = '#f0b98a';
  ctx.beginPath(); ctx.arc(headX, headY, 15.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#5a3d26';
  ctx.beginPath(); ctx.arc(headX - 6, headY - 4, 12, Math.PI * 0.65, Math.PI * 1.55); ctx.fill();
  ctx.fillStyle = '#8a6530';
  ctx.beginPath(); ctx.ellipse(headX + 2, headY - 11, 26, 6.4, -0.06, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#a87f42';
  ctx.beginPath();
  ctx.moveTo(headX - 13, headY - 11);
  ctx.quadraticCurveTo(headX, headY - 30, headX + 15, headY - 11);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#d96a4a';
  ctx.fillRect(headX - 13, headY - 15.5, 28, 4.6);
  // Eye and smile.
  ctx.fillStyle = '#26303a';
  ctx.beginPath(); ctx.arc(headX + 9, headY - 1, 2.1, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#a8663c';
  ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.arc(headX + 8, headY + 5, 5.5, 0.25, 1.35); ctx.stroke();
  ctx.fillStyle = 'rgba(240,140,110,0.55)';
  ctx.beginPath(); ctx.arc(headX + 4, headY + 5, 4.2, 0, Math.PI * 2); ctx.fill();

  // Arms reaching to the rod grip; the far arm cranks the reel.
  const gripX = shoulderX + 34 + lean * 10;
  const gripY = shoulderY + 34;
  ctx.strokeStyle = '#2e6b74';
  ctx.lineWidth = 12.5;
  ctx.beginPath();
  ctx.moveTo(shoulderX - 4, shoulderY + 10);
  ctx.quadraticCurveTo(shoulderX + 18, shoulderY + 34, gripX - 16, gripY + 12);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(shoulderX + 4, shoulderY + 8);
  ctx.quadraticCurveTo(shoulderX + 30, shoulderY + 22, gripX, gripY);
  ctx.stroke();
  ctx.fillStyle = '#f0b98a';
  ctx.beginPath(); ctx.arc(gripX, gripY, 6.4, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(gripX - 17, gripY + 13, 6, 0, Math.PI * 2); ctx.fill();

  // Rod: cork handle, reel, and a tapered blank bending through the control point.
  const buttX = gripX - 26, buttY = gripY + 17;
  ctx.strokeStyle = '#8a5a34';
  ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(buttX, buttY); ctx.lineTo(gripX + 12, gripY - 7); ctx.stroke();
  // Reel with a spinning handle while reeling.
  ctx.fillStyle = '#3c4754';
  ctx.beginPath(); ctx.arc(gripX - 8, gripY + 13, 9.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#c8d2da';
  ctx.beginPath(); ctx.arc(gripX - 8, gripY + 13, 5.4, 0, Math.PI * 2); ctx.fill();
  const spin = pose.reelSpin || 0;
  ctx.strokeStyle = '#3c4754';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(gripX - 8, gripY + 13);
  ctx.lineTo(gripX - 8 + Math.cos(spin) * 15, gripY + 13 + Math.sin(spin) * 15);
  ctx.stroke();
  ctx.fillStyle = '#d96a4a';
  ctx.beginPath();
  ctx.arc(gripX - 8 + Math.cos(spin) * 16, gripY + 13 + Math.sin(spin) * 16, 4, 0, Math.PI * 2);
  ctx.fill();

  const rodGrad = ctx.createLinearGradient(gripX, gripY, pose.tipX, pose.tipY);
  rodGrad.addColorStop(0, '#5a4632');
  rodGrad.addColorStop(1, '#2e6b74');
  ctx.strokeStyle = rodGrad;
  ctx.lineCap = 'round';
  for (let seg = 0; seg < 3; seg++) {
    ctx.lineWidth = 5.2 - seg * 1.5;
    ctx.beginPath();
    const t0 = seg / 3, t1 = (seg + 1) / 3;
    const p0 = quadPoint(gripX + 10, gripY - 6, pose.ctrlX, pose.ctrlY, pose.tipX, pose.tipY, t0);
    const p1 = quadPoint(gripX + 10, gripY - 6, pose.ctrlX, pose.ctrlY, pose.tipX, pose.tipY, t1);
    const pm = quadPoint(gripX + 10, gripY - 6, pose.ctrlX, pose.ctrlY, pose.tipX, pose.tipY, (t0 + t1) / 2);
    ctx.moveTo(p0.x, p0.y);
    ctx.quadraticCurveTo(pm.x, pm.y, p1.x, p1.y);
    ctx.stroke();
  }
  // Line guides.
  ctx.fillStyle = '#c8d2da';
  [0.35, 0.62, 0.86, 1].forEach(tt => {
    const p = quadPoint(gripX + 10, gripY - 6, pose.ctrlX, pose.ctrlY, pose.tipX, pose.tipY, tt);
    ctx.beginPath(); ctx.arc(p.x, p.y + 3.4, 2.6, 0, Math.PI * 2); ctx.fill();
  });

  pose.gripX = gripX;
  pose.gripY = gripY;
}

export function quadPoint(x0, y0, cx, cy, x1, y1, t) {
  const u = 1 - t;
  return {
    x: u * u * x0 + 2 * u * t * cx + t * t * x1,
    y: u * u * y0 + 2 * u * t * cy + t * t * y1,
  };
}

// Fishing line from rod tip to its end point, sagging when slack.
export function drawLine(ctx, tip, end, sag, taut = false) {
  ctx.strokeStyle = taut ? 'rgba(255,255,255,0.92)' : 'rgba(240,248,255,0.72)';
  ctx.lineWidth = taut ? 1.9 : 1.5;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  const midX = (tip.x + end.x) / 2;
  const midY = (tip.y + end.y) / 2 + sag;
  ctx.quadraticCurveTo(midX, midY, end.x, end.y);
  ctx.stroke();
}

export function drawBobber(ctx, x, y, dip = 0) {
  ctx.save();
  ctx.translate(x, y + dip);
  ctx.fillStyle = '#e8e2d4';
  ctx.beginPath(); ctx.arc(0, 0, 8.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#d93b2e';
  ctx.beginPath(); ctx.arc(0, 0, 8.5, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.beginPath(); ctx.ellipse(-3, -4.4, 3.2, 2, -0.6, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#7a2a20';
  ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(0, -15); ctx.stroke();
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath(); ctx.arc(0, -16.5, 3, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

// Lightweight particle pool: splash droplets, ripples, bubbles, sparkles.
export class Particles {
  constructor() { this.items = []; }
  spawn(kind, x, y, opts = {}) {
    this.items.push({ kind, x, y, vx: opts.vx || 0, vy: opts.vy || 0,
      life: 0, maxLife: opts.life || 1, size: opts.size || 3, color: opts.color || '#dff3ff' });
  }
  splash(x, y, strength = 1) {
    const n = Math.round(16 * strength);
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + (Math.random() - 0.5) * 1.7;
      const sp = (90 + Math.random() * 190) * strength;
      this.spawn('drop', x, y, { vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
        life: 0.55 + Math.random() * 0.5, size: 1.8 + Math.random() * 2.8 });
    }
    this.spawn('ripple', x, y + 3, { life: 1.15, size: 12 * strength });
    this.spawn('ripple', x, y + 3, { life: 1.5, size: 6 * strength });
  }
  ripple(x, y, size = 10) { this.spawn('ripple', x, y, { life: 1.3, size }); }
  bubbles(x, y, n = 5) {
    for (let i = 0; i < n; i++) {
      this.spawn('bubble', x + (Math.random() - 0.5) * 26, y + Math.random() * 14,
        { vy: -(16 + Math.random() * 26), life: 1.6, size: 1.6 + Math.random() * 2.6 });
    }
  }
  sparkles(x, y, n = 18, color = '#ffe98a') {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 26 + Math.random() * 90;
      this.spawn('sparkle', x, y, { vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 34,
        life: 0.7 + Math.random() * 0.7, size: 2 + Math.random() * 2.6, color });
    }
  }
  update(dt) {
    for (const p of this.items) {
      p.life += dt;
      if (p.kind === 'drop') { p.vy += 640 * dt; }
      if (p.kind === 'sparkle') { p.vy += 130 * dt; p.vx *= 0.985; }
      if (p.kind === 'bubble') { p.x += Math.sin(p.life * 7 + p.y * 0.1) * 14 * dt; }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
    this.items = this.items.filter(p => p.life < p.maxLife);
  }
  draw(ctx) {
    for (const p of this.items) {
      const k = 1 - p.life / p.maxLife;
      if (p.kind === 'drop') {
        ctx.fillStyle = `rgba(225,245,255,${0.9 * k})`;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size * (0.5 + k * 0.5), 0, Math.PI * 2); ctx.fill();
      } else if (p.kind === 'ripple') {
        const r = p.size + p.life * 46;
        ctx.strokeStyle = `rgba(230,248,255,${0.55 * k})`;
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.ellipse(p.x, p.y, r, r * 0.26, 0, 0, Math.PI * 2); ctx.stroke();
      } else if (p.kind === 'bubble') {
        ctx.strokeStyle = `rgba(220,245,255,${0.7 * k})`;
        ctx.lineWidth = 1.3;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.stroke();
      } else if (p.kind === 'sparkle') {
        ctx.fillStyle = p.color;
        ctx.globalAlpha = k;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.life * 4);
        const s = p.size * (0.6 + k);
        ctx.fillRect(-s, -s * 0.28, s * 2, s * 0.56);
        ctx.fillRect(-s * 0.28, -s, s * 0.56, s * 2);
        ctx.restore();
        ctx.globalAlpha = 1;
      }
    }
  }
}
