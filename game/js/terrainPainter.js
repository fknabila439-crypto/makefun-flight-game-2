// terrainPainter.js — golden-hour / teal low-poly valley, chase view.
// Saturated flat-shaded facets, one hot accent (ring orange), readable at
// thumbnail: sun low right, teal ridges, patchwork fields scrolling under.

export const W = 1280;
export const H = 800;
export const HORIZON = 330;
const F = 880; // focal length for projection

export function project(x, alt, z, plane) {
  const zz = Math.max(18, z);
  return {
    sx: W / 2 + ((x - plane.x) * F) / zz,
    sy: HORIZON + ((plane.alt - alt) * F) / zz,
    scale: F / zz,
  };
}

function ridge(ctx, baseY, amp, color, offset, seed) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-40, baseY);
  let s = seed;
  const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  for (let x = -40; x <= W + 40; x += 90) {
    const px = x - (offset % 90);
    ctx.lineTo(px, baseY - amp * (0.35 + rnd() * 0.85));
    ctx.lineTo(px + 45, baseY - amp * (0.15 + rnd() * 0.4));
  }
  ctx.lineTo(W + 40, baseY);
  ctx.closePath();
  ctx.fill();
}

const FIELD_COLORS = ['#2e9e6b', '#37b06f', '#e8b93c', '#d98e2b', '#2b8f7a', '#57b84a', '#c96f2e', '#3fae8a'];

export function drawWorld(ctx, plane, dist, t, top = 0, bottom = H) {
  // Sky: teal up top melting into golden hour at the horizon.
  const sky = ctx.createLinearGradient(0, top, 0, HORIZON + 60);
  sky.addColorStop(0, '#0e5a6e');
  sky.addColorStop(0.45, '#2b93a4');
  sky.addColorStop(0.78, '#f2b04e');
  sky.addColorStop(1, '#ffd98a');
  ctx.fillStyle = sky;
  ctx.fillRect(0, top, W, HORIZON + 60 - top);

  // Sun, low right, with halo.
  const sunX = 1010 - plane.x * 0.35, sunY = 268;
  const halo = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 210);
  halo.addColorStop(0, 'rgba(255,236,170,0.95)');
  halo.addColorStop(0.25, 'rgba(255,190,90,0.55)');
  halo.addColorStop(1, 'rgba(255,170,70,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(sunX - 220, sunY - 220, 440, 440);
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath(); ctx.arc(sunX, sunY, 46, 0, Math.PI * 2); ctx.fill();

  // Clouds: flat warm slabs drifting with parallax.
  ctx.fillStyle = 'rgba(255,214,150,0.85)';
  for (let i = 0; i < 7; i++) {
    const cx = ((i * 263 - dist * (0.6 + i * 0.12) - plane.x * (1 + i * 0.3)) % 1500 + 1500) % 1500 - 110;
    const cy = 70 + (i % 3) * 62 + Math.sin(t * 0.3 + i) * 4;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 86 - i * 5, 15, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 46, cy + 8, 54, 12, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Ridges: far teal, near deep green-teal.
  ridge(ctx, HORIZON + 6, 150, '#1d7a86', plane.x * 0.6 + dist * 0.15, 12345);
  ridge(ctx, HORIZON + 14, 104, '#14665e', plane.x * 1.1 + dist * 0.3, 98765);
  ridge(ctx, HORIZON + 22, 62, '#0d5248', plane.x * 1.8 + dist * 0.55, 55511);

  // Ground: perspective patchwork strips scrolling toward camera.
  const stripLen = 130;
  const first = Math.floor(dist / stripLen);
  for (let i = 42; i >= 0; i--) {
    const zFar = (first + i + 1) * stripLen - dist;
    const zNear = (first + i) * stripLen - dist;
    if (zFar <= 20) continue;
    const row = first + i;
    for (let col = -6; col < 6; col++) {
      const x0 = col * 230, x1 = x0 + 230;
      const a = project(x0, 0, zFar, plane), b = project(x1, 0, zFar, plane);
      const c = project(x1, 0, Math.max(24, zNear), plane), d = project(x0, 0, Math.max(24, zNear), plane);
      ctx.fillStyle = FIELD_COLORS[Math.abs(row * 3 + col * 7) % FIELD_COLORS.length];
      ctx.beginPath();
      ctx.moveTo(a.sx, a.sy); ctx.lineTo(b.sx, b.sy); ctx.lineTo(c.sx, c.sy); ctx.lineTo(d.sx, d.sy);
      ctx.closePath(); ctx.fill();
    }
    // River glint down the middle-left, catching the sun.
    const r0 = project(-345, 0, zFar, plane), r1 = project(-300, 0, zFar, plane);
    const r2 = project(-300, 0, Math.max(24, zNear), plane), r3 = project(-345, 0, Math.max(24, zNear), plane);
    ctx.fillStyle = i % 2 ? '#37c8d8' : '#ffd98a';
    ctx.beginPath();
    ctx.moveTo(r0.sx, r0.sy); ctx.lineTo(r1.sx, r1.sy); ctx.lineTo(r2.sx, r2.sy); ctx.lineTo(r3.sx, r3.sy);
    ctx.closePath(); ctx.fill();
  }
  // Warm haze at horizon so distant rings pop against it.
  const haze = ctx.createLinearGradient(0, HORIZON - 30, 0, HORIZON + 90);
  haze.addColorStop(0, 'rgba(255,205,120,0)');
  haze.addColorStop(0.5, 'rgba(255,205,120,0.35)');
  haze.addColorStop(1, 'rgba(255,205,120,0)');
  ctx.fillStyle = haze;
  ctx.fillRect(0, HORIZON - 30, W, 120);
  if (bottom < H) { /* strip below is HUD territory */ }
}

export function drawRing(ctx, gate, plane, isNext, t) {
  const z = gate.z;
  if (z < 24 || z > 2600) return;
  const p = project(gate.x, gate.alt, z, plane);
  const r = gate.r * p.scale;
  if (r < 4) return;
  const hit = gate.state === 'hit', missed = gate.state === 'missed';
  const pulse = isNext ? 1 + Math.sin(t * 5) * 0.045 : 1;
  ctx.save();
  ctx.translate(p.sx, p.sy);
  // Outer glow for the next ring: the one decision on screen.
  if (isNext) {
    ctx.strokeStyle = 'rgba(255,140,40,0.35)';
    ctx.lineWidth = Math.max(6, r * 0.34);
    ctx.beginPath(); ctx.arc(0, 0, r * pulse, 0, Math.PI * 2); ctx.stroke();
  }
  // Segmented torus: orange / cream, flat-shaded.
  const segs = 12;
  for (let i = 0; i < segs; i++) {
    ctx.strokeStyle = hit ? '#39d98a' : missed ? 'rgba(120,130,130,0.6)' : i % 2 ? '#fff3d6' : '#ff7a1a';
    ctx.lineWidth = Math.max(3, r * 0.17);
    ctx.beginPath();
    ctx.arc(0, 0, r * pulse, (i / segs) * Math.PI * 2, ((i + 0.92) / segs) * Math.PI * 2);
    ctx.stroke();
  }
  // Centre dot + number so the judge reads order at thumbnail.
  ctx.fillStyle = hit ? '#39d98a' : '#ffffff';
  ctx.beginPath(); ctx.arc(0, 0, Math.max(2.5, r * 0.07), 0, Math.PI * 2); ctx.fill();
  if (r > 26) {
    ctx.fillStyle = '#08303a';
    ctx.font = `900 ${Math.min(30, r * 0.42)}px Verdana`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(String(gate.n), 0, -r - Math.max(12, r * 0.22));
  }
  ctx.restore();
  return p;
}

export function drawField(ctx, gate, plane, isNext, t) {
  const z = gate.z;
  if (z < 30 || z > 2400) return;
  const half = gate.w / 2;
  const a = project(gate.x - half, 0, z + 90, plane), b = project(gate.x + half, 0, z + 90, plane);
  const c = project(gate.x + half, 0, Math.max(28, z - 90), plane), d = project(gate.x - half, 0, Math.max(28, z - 90), plane);
  const done = gate.state === 'hit';
  ctx.fillStyle = done ? 'rgba(57,217,138,0.75)' : isNext ? 'rgba(255,210,63,0.85)' : 'rgba(255,210,63,0.45)';
  ctx.beginPath();
  ctx.moveTo(a.sx, a.sy); ctx.lineTo(b.sx, b.sy); ctx.lineTo(c.sx, c.sy); ctx.lineTo(d.sx, d.sy);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = done ? '#0d7a4a' : '#b35c00';
  ctx.lineWidth = Math.max(2, 90 / Math.max(60, z) * 6);
  ctx.stroke();
  // Crop rows inside the target.
  ctx.strokeStyle = 'rgba(90,60,10,0.5)';
  ctx.lineWidth = 2;
  for (let i = 1; i < 5; i++) {
    const fx = gate.x - half + (gate.w * i) / 5;
    const p0 = project(fx, 0, z + 90, plane), p1 = project(fx, 0, Math.max(28, z - 90), plane);
    ctx.beginPath(); ctx.moveTo(p0.sx, p0.sy); ctx.lineTo(p1.sx, p1.sy); ctx.stroke();
  }
  const mid = project(gate.x, 0, z, plane);
  if (mid.scale > 0.5) {
    ctx.fillStyle = '#5a3200';
    ctx.font = `900 ${Math.min(26, 15 * mid.scale)}px Verdana`;
    ctx.textAlign = 'center';
    ctx.fillText(done ? 'SEEDED ✓' : `SEED FIELD ${gate.n}`, mid.sx, mid.sy - 8);
  }
  // Beacon pillar for the next field so the drop decision reads early.
  if (isNext && !done) {
    const top = project(gate.x, 130, z, plane);
    const grad = ctx.createLinearGradient(0, top.sy, 0, mid.sy);
    grad.addColorStop(0, 'rgba(255,210,63,0)');
    grad.addColorStop(1, `rgba(255,210,63,${0.35 + Math.sin(t * 5) * 0.12})`);
    ctx.fillStyle = grad;
    const wdt = Math.max(8, 26 * mid.scale);
    ctx.fillRect(mid.sx - wdt / 2, top.sy, wdt, mid.sy - top.sy);
  }
}
