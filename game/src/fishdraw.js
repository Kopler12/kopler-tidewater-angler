// Vector fish renderer. One parametric body plan (body, tail, fins, eye) is
// dressed per species: bars, spots, patches, scales, glow dots, whiskers,
// armour plates or a golden crown. `silhouette` renders the underwater shadow
// version; `wag` animates the tail; `flip` mirrors the fish.

function bodyPath(ctx, len, h) {
  ctx.beginPath();
  ctx.moveTo(-len * 0.5, 0);                                   // nose
  ctx.bezierCurveTo(-len * 0.28, -h * 0.62, len * 0.18, -h * 0.58, len * 0.42, -h * 0.14);
  ctx.bezierCurveTo(len * 0.47, -h * 0.04, len * 0.47, h * 0.04, len * 0.42, h * 0.14);
  ctx.bezierCurveTo(len * 0.18, h * 0.58, -len * 0.28, h * 0.62, -len * 0.5, 0);
  ctx.closePath();
}

export function drawFish(ctx, sp, x, y, len, opts = {}) {
  const { flip = false, wag = 0, angle = 0, silhouette = false, alpha = 1, mouthOpen = 0 } = opts;
  const h = len * (sp.id === 'eel' ? 0.20 : sp.id === 'bluegill' || sp.id === 'sunfish' ? 0.52 : 0.40);
  const tailSwing = Math.sin(wag) * len * 0.10;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  if (flip) ctx.scale(-1, 1);
  ctx.globalAlpha = alpha;

  const body = silhouette ? '#17384a' : sp.body;
  const belly = silhouette ? '#17384a' : sp.belly;
  const fin = silhouette ? '#122c3c' : sp.fin;
  const accent = silhouette ? '#17384a' : sp.stripe;

  // Tail fin (behind body), swinging with the wag phase.
  ctx.fillStyle = fin;
  ctx.beginPath();
  ctx.moveTo(len * 0.40, 0);
  ctx.quadraticCurveTo(len * 0.62, -h * 0.55 + tailSwing, len * 0.72, -h * 0.72 + tailSwing);
  ctx.quadraticCurveTo(len * 0.62, tailSwing * 0.6, len * 0.72, h * 0.72 + tailSwing);
  ctx.quadraticCurveTo(len * 0.62, h * 0.55 + tailSwing, len * 0.40, 0);
  ctx.fill();

  // Dorsal fin.
  ctx.beginPath();
  ctx.moveTo(-len * 0.12, -h * 0.46);
  ctx.quadraticCurveTo(len * 0.10, -h * 0.95, len * 0.30, -h * 0.40);
  ctx.quadraticCurveTo(len * 0.08, -h * 0.34, -len * 0.12, -h * 0.46);
  ctx.fill();

  // Body with a top-to-belly gradient.
  const grad = ctx.createLinearGradient(0, -h * 0.6, 0, h * 0.6);
  grad.addColorStop(0, body);
  grad.addColorStop(0.55, body);
  grad.addColorStop(1, belly);
  ctx.fillStyle = grad;
  bodyPath(ctx, len, h);
  ctx.fill();

  // Pattern layer, clipped to the body.
  if (!silhouette) {
    ctx.save();
    bodyPath(ctx, len, h);
    ctx.clip();
    ctx.fillStyle = accent;
    ctx.strokeStyle = accent;
    switch (sp.pattern) {
      case 'bars':
        ctx.globalAlpha = alpha * 0.55;
        for (let i = 0; i < 5; i++) {
          const bx = -len * 0.30 + i * len * 0.17;
          ctx.fillRect(bx, -h * 0.62, len * 0.07, h * 1.24);
        }
        break;
      case 'spots':
        ctx.globalAlpha = alpha * 0.65;
        for (let i = 0; i < 16; i++) {
          const sx = -len * 0.38 + ((i * 37) % 80) / 100 * len;
          const sy = -h * 0.42 + ((i * 53) % 70) / 100 * h;
          ctx.beginPath(); ctx.arc(sx, sy, len * 0.022 + (i % 3) * 1.2, 0, Math.PI * 2); ctx.fill();
        }
        break;
      case 'patches':
        ctx.globalAlpha = alpha * 0.9;
        [[-0.28, -0.18, 0.16], [0.02, 0.16, 0.20], [0.26, -0.22, 0.14], [-0.05, -0.34, 0.12]].forEach(([px, py, pr]) => {
          ctx.beginPath(); ctx.ellipse(px * len, py * h, pr * len, pr * h * 0.9, 0.4, 0, Math.PI * 2); ctx.fill();
        });
        break;
      case 'scales':
        ctx.globalAlpha = alpha * 0.35;
        ctx.lineWidth = 1.6;
        for (let row = 0; row < 4; row++) {
          for (let col = 0; col < 7; col++) {
            const cx = -len * 0.34 + col * len * 0.12 + (row % 2) * len * 0.06;
            const cy = -h * 0.36 + row * h * 0.24;
            ctx.beginPath(); ctx.arc(cx, cy, len * 0.065, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
          }
        }
        break;
      case 'stripe':
        ctx.globalAlpha = alpha * 0.8;
        ctx.fillRect(-len * 0.5, -h * 0.10, len, h * 0.20);
        break;
      case 'glow':
        ctx.globalAlpha = alpha;
        ctx.shadowColor = '#ffe9a3';
        ctx.shadowBlur = 9;
        for (let i = 0; i < 7; i++) {
          ctx.beginPath();
          ctx.arc(-len * 0.36 + i * len * 0.13, Math.sin(i * 1.7) * h * 0.16, len * 0.028, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.shadowBlur = 0;
        break;
      case 'plates':
        ctx.globalAlpha = alpha * 0.75;
        for (let i = 0; i < 6; i++) {
          const px = -len * 0.32 + i * len * 0.14;
          ctx.beginPath();
          ctx.moveTo(px, -h * 0.30); ctx.lineTo(px + len * 0.055, -h * 0.08);
          ctx.lineTo(px, h * 0.14); ctx.lineTo(px - len * 0.055, -h * 0.08);
          ctx.closePath(); ctx.fill();
        }
        break;
      case 'crown':
        ctx.globalAlpha = alpha * 0.5;
        for (let i = 0; i < 4; i++) ctx.fillRect(-len * 0.26 + i * len * 0.18, -h * 0.62, len * 0.08, h * 1.24);
        break;
      default:
        break;
    }
    ctx.restore();
    ctx.globalAlpha = alpha;
  }

  // Pectoral fin, flapping gently.
  ctx.fillStyle = fin;
  ctx.save();
  ctx.translate(-len * 0.16, h * 0.16);
  ctx.rotate(0.5 + Math.sin(wag * 1.4) * 0.25);
  ctx.beginPath();
  ctx.ellipse(len * 0.07, 0, len * 0.11, h * 0.16, 0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Gill curve.
  if (!silhouette) {
    ctx.strokeStyle = 'rgba(0,0,0,0.18)';
    ctx.lineWidth = Math.max(1.4, len * 0.014);
    ctx.beginPath();
    ctx.arc(-len * 0.20, 0, h * 0.42, -1.1, 1.1);
    ctx.stroke();
  }

  // Catfish whiskers.
  if (sp.pattern === 'whiskers' && !silhouette) {
    ctx.strokeStyle = accent;
    ctx.lineWidth = Math.max(1.2, len * 0.012);
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(-len * 0.48, s * h * 0.08);
      ctx.quadraticCurveTo(-len * 0.66, s * h * 0.30, -len * 0.78, s * h * 0.52);
      ctx.stroke();
    }
  }

  // Golden crown for the Old King.
  if (sp.pattern === 'crown' && !silhouette) {
    ctx.fillStyle = '#ffc94d';
    ctx.strokeStyle = '#c47f10';
    ctx.lineWidth = 1.4;
    const cx = -len * 0.34, cy = -h * 0.52, cw = len * 0.20, ch = h * 0.34;
    ctx.beginPath();
    ctx.moveTo(cx - cw / 2, cy);
    ctx.lineTo(cx - cw / 2, cy - ch * 0.7); ctx.lineTo(cx - cw * 0.22, cy - ch * 0.25);
    ctx.lineTo(cx, cy - ch); ctx.lineTo(cx + cw * 0.22, cy - ch * 0.25);
    ctx.lineTo(cx + cw / 2, cy - ch * 0.7); ctx.lineTo(cx + cw / 2, cy);
    ctx.closePath(); ctx.fill(); ctx.stroke();
  }

  // Eye and mouth.
  if (!silhouette) {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(-len * 0.36, -h * 0.14, len * 0.045, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#1c2733';
    ctx.beginPath(); ctx.arc(-len * 0.375, -h * 0.14, len * 0.026, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(-len * 0.385, -h * 0.19, len * 0.010, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    ctx.lineWidth = Math.max(1.3, len * 0.013);
    ctx.beginPath();
    if (mouthOpen > 0.05) {
      ctx.ellipse(-len * 0.485, h * 0.06, len * 0.035, h * 0.16 * mouthOpen, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(90,30,30,0.75)';
      ctx.fill();
    } else {
      ctx.arc(-len * 0.44, h * 0.05, len * 0.055, 0.3, 1.5);
      ctx.stroke();
    }
  }

  ctx.restore();
}
