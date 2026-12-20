// planePainter.js — the hero: a big crop-duster, rear three-quarter, lower
// third. Crates visibly leave the wing rack as you drop, so the weight twist
// is readable in a still frame: full rack = truck, empty rack = feather.

export function drawPlane(ctx, sx, sy, size, bankRad, crates, t, opts = {}) {
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(bankRad);
  const s = size / 100;
  ctx.scale(s, s);

  // Wing shadow-side first (far wing), then fuselage, then near wing.
  const wing = (dir, shade) => {
    ctx.fillStyle = shade;
    ctx.beginPath();
    ctx.moveTo(dir * 14, -6);
    ctx.lineTo(dir * 168, -34);
    ctx.lineTo(dir * 178, -18);
    ctx.lineTo(dir * 30, 12);
    ctx.closePath(); ctx.fill();
    // Wing tip stripe.
    ctx.fillStyle = '#ff7a1a';
    ctx.beginPath();
    ctx.moveTo(dir * 140, -29); ctx.lineTo(dir * 168, -34);
    ctx.lineTo(dir * 178, -18); ctx.lineTo(dir * 148, -13);
    ctx.closePath(); ctx.fill();
  };
  wing(-1, '#e8a020');
  wing(1, '#f7b733');

  // Tailplane + fin.
  ctx.fillStyle = '#e8a020';
  ctx.beginPath();
  ctx.moveTo(-58, 26); ctx.lineTo(58, 26); ctx.lineTo(44, 40); ctx.lineTo(-44, 40);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ff7a1a';
  ctx.beginPath();
  ctx.moveTo(-7, 30); ctx.lineTo(0, -34); ctx.lineTo(10, 30);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#fff3d6';
  ctx.font = '900 13px Verdana'; ctx.textAlign = 'center';
  ctx.fillText('S', 1, 12);

  // Fuselage: tapered body toward camera (we see it from behind-above).
  const body = ctx.createLinearGradient(0, -46, 0, 46);
  body.addColorStop(0, '#ffd23f');
  body.addColorStop(0.55, '#f7b733');
  body.addColorStop(1, '#d98e2b');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.ellipse(0, 0, 34, 48, 0, 0, Math.PI * 2);
  ctx.fill();
  // Hopper (seed tank) with fill level = crates left.
  ctx.fillStyle = '#0e5a6e';
  roundRect(ctx, -24, -34, 48, 30, 8); ctx.fill();
  ctx.fillStyle = '#39d98a';
  const fillW = 44 * (crates / 8);
  if (fillW > 2) { roundRect(ctx, -22, -31, fillW, 24, 6); ctx.fill(); }
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 12px Verdana';
  ctx.fillText('SEED', 0, -15);
  // Cockpit glass.
  ctx.fillStyle = '#bfeef7';
  ctx.beginPath(); ctx.ellipse(0, 8, 17, 15, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.beginPath(); ctx.ellipse(-6, 2, 7, 5, -0.5, 0, Math.PI * 2); ctx.fill();
  // Pilot helmet dot.
  ctx.fillStyle = '#c0392b';
  ctx.beginPath(); ctx.arc(0, 10, 6.5, 0, Math.PI * 2); ctx.fill();

  // Crate rack under the wing: one crate per 80 kg still aboard.
  for (let i = 0; i < 8; i++) {
    const side = i < 4 ? -1 : 1;
    const idx = i % 4;
    const cx = side * (52 + idx * 30);
    const cy = 6 - idx * 4;
    if (i < crates) {
      ctx.fillStyle = '#8a5a2b';
      ctx.fillRect(cx - 11, cy - 8, 22, 17);
      ctx.strokeStyle = '#5a3a17'; ctx.lineWidth = 2;
      ctx.strokeRect(cx - 11, cy - 8, 22, 17);
      ctx.beginPath();
      ctx.moveTo(cx - 11, cy - 8); ctx.lineTo(cx + 11, cy + 9);
      ctx.moveTo(cx + 11, cy - 8); ctx.lineTo(cx - 11, cy + 9);
      ctx.stroke();
    } else {
      // Empty hook: the missing weight, drawn.
      ctx.strokeStyle = 'rgba(40,40,40,0.55)'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(cx, cy - 8); ctx.lineTo(cx, cy + 2);
      ctx.arc(cx + 3, cy + 4, 3.4, Math.PI, Math.PI * 2.4); ctx.stroke();
    }
  }

  // Spray bar + seed mist when dropping.
  ctx.strokeStyle = '#37474f'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(-150, 14); ctx.lineTo(150, 14); ctx.stroke();
  if (opts.spraying) {
    for (let i = 0; i < 26; i++) {
      const px = -145 + i * 11.6 + Math.sin(t * 22 + i * 2.1) * 5;
      const py = 20 + ((t * 260 + i * 37) % 64);
      ctx.fillStyle = `rgba(120,230,160,${0.75 - py / 110})`;
      ctx.beginPath(); ctx.arc(px, py, 3.4, 0, Math.PI * 2); ctx.fill();
    }
  }

  // Prop blur at the nose (far side, small) + exhaust puffs.
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath(); ctx.ellipse(0, -52, 30, 7, Math.sin(t * 40) * 0.12, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  // Ground shadow: shrinks as you climb, the altitude cue.
  if (opts.shadowY) {
    const sh = Math.max(0.25, 1 - (opts.shadowY - sy) / 700);
    ctx.fillStyle = 'rgba(6,40,36,0.35)';
    ctx.beginPath();
    ctx.ellipse(sx + 26, opts.shadowY, 150 * sh * (size / 190), 17 * sh * (size / 190), 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
export { roundRect };
