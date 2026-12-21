// main.js — SEEDLINE. Chase-view crop-duster: thread 12 rings, rain seed on
// 8 fields, land empty. Every crate dropped (80 kg) makes the plane faster,
// twitchier and floatier — handling() in flightModel.js is the whole twist.
// Views: play (default), ?shot=hero|cockpit|map|debrief for staged captures,
// keys C cockpit / M valley map / SPACE drop / arrows steer.

import { handling, WINDS, VALLEYS, MAX_CRATES } from './flightModel.js';
import { makeCourse, UPGRADES, BADGES, rankFor } from './courseGen.js';
import { drawWorld, drawRing, drawField, project, W, H } from './terrainPainter.js';
import { drawPlane, roundRect } from './planePainter.js';
import { missionChecklist, decisionPanel, instrumentStrip, bigLabel, panel, PANEL, CREAM, ACCENT, GOOD } from './hudInstruments.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');

const S = {
  view: shot || 'play',
  valley: 0, wind: 2,
  plane: { x: -30, alt: 128 },
  bank: -0.16, dist: 0, crates: MAX_CRATES, fuel: 100,
  ringsHit: 0, fieldsHit: 0, score: 0, landed: false,
  spray: 0, label: null, labelT: 0, t: 0, started: false,
  earnings: 0, upgrades: {},
};
let course = makeCourse(S.valley, S.wind);

function resetFlight(staged) {
  course = makeCourse(S.valley, S.wind);
  S.plane = { x: -30, alt: 128 };
  S.bank = -0.16; S.dist = 0; S.crates = MAX_CRATES; S.fuel = 100;
  S.ringsHit = 0; S.fieldsHit = 0; S.score = 0; S.landed = false;
  S.spray = 0; S.label = null;
  if (staged) {
    // Deterministic hero moment: 5 rings threaded, 3 fields seeded, 3 crates
    // gone (plane already livelier), next ring dead ahead, field beyond it.
    const rings = course.gates.filter((g) => g.kind === 'ring');
    const fields = course.gates.filter((g) => g.kind === 'field');
    rings.slice(0, 5).forEach((g) => { g.state = 'hit'; });
    fields.slice(0, 3).forEach((g) => { g.state = 'hit'; });
    S.ringsHit = 5; S.fieldsHit = 3; S.crates = 5; S.fuel = 72;
    S.score = 3410;
    const next = rings[5];
    S.dist = next.z - 520;
    S.plane = { x: next.x - 46, alt: next.alt + 14 };
    S.bank = -0.24; S.spray = 0.7;
    S.label = { text: 'RING 6 DEAD AHEAD', sub: 'now 1,220 kg · turn 20°/s · drop 4 next' };
    S.labelT = 0.32;
  }
}
resetFlight(!!shot);
if (shot === 'debrief') {
  // Staged debrief: a near-perfect empty landing, ledger fully priced.
  S.ringsHit = 11; S.fieldsHit = 7; S.crates = 0; S.landed = true;
  S.score = 6840; S.fuel = 18;
}
if (shot === 'map') { S.valley = 5; S.upgrades = { engine: 1, wing: 1 }; }

const keys = {};
addEventListener('keydown', (e) => {
  keys[e.key] = true;
  if (e.key === ' ') { e.preventDefault(); dropCrate(); }
  if (e.key === 'c' || e.key === 'C') S.view = S.view === 'cockpit' ? 'play' : 'cockpit';
  if (e.key === 'm' || e.key === 'M') S.view = S.view === 'map' ? 'play' : 'map';
  if (e.key === 'Enter') { S.started = true; if (S.view === 'debrief') { S.valley = (S.valley + 1) % 24; resetFlight(false); S.view = 'play'; } }
});
addEventListener('keyup', (e) => { keys[e.key] = false; });
canvas.addEventListener('pointerdown', () => { S.started = true; });

function nextGate(kind) {
  return course.gates.find((g) => g.kind === kind && g.state === 'open' && g.z > S.dist - 60);
}

function dropCrate() {
  if (S.crates <= 0 || S.view === 'map' || S.view === 'debrief') return;
  S.crates -= 1;
  S.spray = 1.1;
  const h = handling(S.crates + 1);
  const landZ = S.dist + h.cruiseKmh * 0.55;
  const landX = S.plane.x + WINDS[S.wind].ms * 4.2;
  const field = course.gates.find((g) => g.kind === 'field' && g.state === 'open'
    && Math.abs(landZ - g.z) < 120 && Math.abs(landX - g.x) < 95);
  if (field) {
    field.state = 'hit'; S.fieldsHit += 1; S.score += 420;
    S.label = { text: `FIELD ${field.n} SEEDED ✓ +420`, sub: `${h.weight - 80} kg now — turn ${handling(S.crates).turnDegS}°/s` };
  } else {
    S.label = { text: `CRATE AWAY — ${h.weight - 80} kg`, sub: `+${handling(S.crates).cruiseKmh - h.cruiseKmh} km/h · twitchier` };
  }
  S.labelT = 0;
}

function step(dt) {
  S.t += dt;
  if (S.label) { S.labelT += dt; if (S.labelT > 1.9) S.label = null; }
  if (shot || S.view === 'map' || S.view === 'debrief') return;
  const h = handling(S.crates);
  const steer = (keys.ArrowRight ? 1 : 0) - (keys.ArrowLeft ? 1 : 0);
  const climb = (keys.ArrowUp ? 1 : 0) - (keys.ArrowDown ? 1 : 0);
  S.plane.x = clamp(S.plane.x + steer * 150 * h.lateralGain * dt, -280, 280);
  S.plane.alt = clamp(S.plane.alt + climb * 74 * h.verticalGain * dt, 26, 265);
  const targetBank = steer * (h.bankDeg * Math.PI / 180) + Math.sin(S.t * 1.7) * 0.02;
  S.bank += (targetBank - S.bank) * Math.min(1, dt * (3 + (8 - S.crates) * 0.55));
  S.dist += h.cruiseKmh * 0.62 * dt;
  S.fuel -= dt * 1.15;
  if (S.spray > 0) S.spray -= dt;
  for (const g of course.gates) {
    if (g.state !== 'open' || S.dist < g.z) continue;
    if (g.kind === 'ring') {
      const d = Math.hypot(S.plane.x - g.x, (S.plane.alt - g.alt) * 1.15);
      if (d < g.r) {
        g.state = 'hit'; S.ringsHit += 1;
        const bonus = Math.round(300 + (1 - d / g.r) * 220);
        S.score += bonus;
        S.label = { text: d < g.r * 0.3 ? `DEAD CENTRE +${bonus}` : `RING ${g.n} ✓ +${bonus}`, sub: `${S.ringsHit}/12 rings · ${h.weight} kg` };
      } else {
        g.state = 'missed';
        S.label = { text: `RING ${g.n} MISSED`, sub: 'the next one is already coming' };
      }
      S.labelT = 0;
    } else if (S.dist > g.z + 130) {
      g.state = 'missed';
    }
  }
  if (S.dist >= course.stripZ) {
    S.landed = S.crates === 0;
    S.score += S.landed ? 800 : 250;
    S.earnings += S.score;
    S.view = 'debrief';
  }
  if (S.fuel <= 0) { S.view = 'debrief'; }
}

function hudState() {
  const nf = nextGate('field');
  return {
    valleyName: VALLEYS[S.valley], flightNo: S.valley + 1,
    ringsHit: S.ringsHit, fieldsHit: S.fieldsHit, crates: S.crates,
    landed: S.landed, windName: WINDS[S.wind].name, windMs: WINDS[S.wind].ms,
    nextField: nf ? { n: nf.n, z: nf.z - S.dist } : null,
    alt: S.plane.alt, fuel: S.fuel, score: S.score,
  };
}

function drawScene(topInset) {
  drawWorld(ctx, S.plane, S.dist, S.t);
  // Far to near so rings overlap correctly.
  const visible = course.gates
    .map((g) => ({ ...g, z: g.z - S.dist, ref: g }))
    .filter((g) => g.z > 10 && g.z < 2600)
    .sort((a, b) => b.z - a.z);
  const nr = nextGate('ring'), nf = nextGate('field');
  for (const g of visible) {
    if (g.kind === 'field') drawField(ctx, g, S.plane, g.ref === nf, S.t);
  }
  for (const g of visible) {
    if (g.kind === 'ring') drawRing(ctx, g, S.plane, g.ref === nr, S.t);
  }
  // Landing strip at course end.
  const stripZ = course.stripZ - S.dist;
  if (stripZ > 30 && stripZ < 2400) {
    const a = project(-70, 0, stripZ + 200, S.plane), b = project(70, 0, stripZ + 200, S.plane);
    const c = project(70, 0, Math.max(28, stripZ - 200), S.plane), d = project(-70, 0, Math.max(28, stripZ - 200), S.plane);
    ctx.fillStyle = '#37474f';
    ctx.beginPath(); ctx.moveTo(a.sx, a.sy); ctx.lineTo(b.sx, b.sy); ctx.lineTo(c.sx, c.sy); ctx.lineTo(d.sx, d.sy);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#fff6e0'; ctx.lineWidth = 3; ctx.setLineDash([16, 14]);
    const m0 = project(0, 0, stripZ + 200, S.plane), m1 = project(0, 0, Math.max(28, stripZ - 200), S.plane);
    ctx.beginPath(); ctx.moveTo(m0.sx, m0.sy); ctx.lineTo(m1.sx, m1.sy); ctx.stroke();
    ctx.setLineDash([]);
  }
  // Hero plane, lower third, banking into the next ring.
  const planeY = 598 - (S.plane.alt - 128) * 0.55;
  drawPlane(ctx, 640 + S.bank * 60, planeY, 178, S.bank, S.crates, S.t, {
    spraying: S.spray > 0, shadowY: 706,
  });
  // Speed streaks: denser and longer as the plane gets lighter/faster —
  // motion-design secondary layer, easing with the weight curve.
  const spd = handling(S.crates).cruiseKmh;
  ctx.strokeStyle = 'rgba(255,246,224,0.5)';
  ctx.lineWidth = 2.5;
  for (let i = 0; i < 14; i++) {
    const lane = (i * 173) % 1280;
    const yy = ((i * 211 + S.dist * (2.2 + spd / 60)) % 620) + 60;
    const len = 26 + (spd - 110) * 0.55;
    ctx.beginPath(); ctx.moveTo(lane, yy); ctx.lineTo(lane - S.bank * 30, yy + len); ctx.stroke();
  }
  // Guide chevron toward the next ring when it sits off-centre.
  if (nr) {
    const p = project(nr.x, nr.alt, nr.z - S.dist, S.plane);
    if (Math.abs(p.sx - 640) > 130) {
      const dir = p.sx > 640 ? 1 : -1;
      ctx.fillStyle = ACCENT;
      ctx.save();
      ctx.translate(640 + dir * 210, 430 + Math.sin(S.t * 5) * 6);
      ctx.beginPath();
      ctx.moveTo(dir * 26, 0); ctx.lineTo(-dir * 14, -20); ctx.lineTo(-dir * 14, 20);
      ctx.closePath(); ctx.fill();
      ctx.restore();
    }
  }
  const hs = hudState();
  missionChecklist(ctx, 18, topInset ? 164 : 18, hs);
  decisionPanel(ctx, W - 370, topInset ? 164 : 18, hs);
  if (S.label) bigLabel(ctx, S.label.text, S.label.sub, S.labelT);
  instrumentStrip(ctx, H - 88, hs);
}

function drawHeroInsets() {
  // Composite hero: three inset panels across the top — cockpit, valley map,
  // seed drop — over the main chase scene, instrument strip below.
  const titles = ['COCKPIT — 1,460 → 820 kg', '24 VALLEYS · HANGAR', 'SEED RAIN — 118 → 176 km/h'];
  for (let i = 0; i < 3; i++) {
    const x = 18 + i * 424, y = 12, w = 408, h = 116;
    ctx.save();
    roundRect(ctx, x, y, w, h, 12); ctx.clip();
    if (i === 0) drawInsetCockpit(x, y, w, h);
    else if (i === 1) drawInsetMap(x, y, w, h);
    else drawInsetDrop(x, y, w, h);
    ctx.restore();
    ctx.strokeStyle = 'rgba(255,210,120,0.85)'; ctx.lineWidth = 2.5;
    roundRect(ctx, x, y, w, h, 12); ctx.stroke();
    ctx.fillStyle = PANEL;
    ctx.fillRect(x, y + h - 27, w, 27);
    ctx.fillStyle = '#ffd23f'; ctx.font = '900 14px Verdana'; ctx.textAlign = 'center';
    ctx.fillText(titles[i], x + w / 2, y + h - 8);
  }
  // Tagline ribbon under the insets.
  ctx.fillStyle = 'rgba(6,42,50,0.92)';
  roundRect(ctx, 290, 152, 700, 0, 0); // placeholder keeps layout honest
  ctx.font = '900 25px Verdana'; ctx.textAlign = 'center';
  ctx.lineWidth = 7; ctx.strokeStyle = 'rgba(6,42,50,0.9)';
  const tag = 'SEEDLINE — DROP THE WEIGHT. THREAD THE RINGS. LAND EMPTY.';
  ctx.strokeText(tag, 640, 150);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(tag, 640, 150);
}

function drawInsetCockpit(x, y, w, h) {
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, '#2b93a4'); g.addColorStop(0.7, '#f2b04e'); g.addColorStop(1, '#2e9e6b');
  ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = '#ff7a1a';
  ctx.beginPath(); ctx.arc(x + w / 2, y + 46, 26, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff3d6';
  ctx.beginPath(); ctx.arc(x + w / 2, y + 46, 17, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#12333d';
  ctx.beginPath(); ctx.moveTo(x, y + h); ctx.lineTo(x + 70, y + 58); ctx.lineTo(x + w - 70, y + 58); ctx.lineTo(x + w, y + h);
  ctx.closePath(); ctx.fill();
  gauge(x + 86, y + 74, 30, 'kg', '1,220', 0.62);
  gauge(x + w / 2, y + 76, 34, 'km/h', '140', 0.7);
  gauge(x + w - 86, y + 74, 30, '°/s', '21', 0.55);
}

function gauge(cx, cy, r, unit, val, frac) {
  ctx.fillStyle = '#0a2e38';
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(cx, cy, r - 3, Math.PI * 0.75, Math.PI * (0.75 + 1.5 * frac)); ctx.stroke();
  ctx.fillStyle = CREAM; ctx.font = '900 15px Verdana'; ctx.textAlign = 'center';
  ctx.fillText(val, cx, cy + 2);
  ctx.font = '700 10px Verdana'; ctx.fillStyle = 'rgba(255,246,224,0.7)';
  ctx.fillText(unit, cx, cy + 15);
}

function drawInsetMap(x, y, w, h) {
  ctx.fillStyle = '#0d4a56'; ctx.fillRect(x, y, w, h);
  for (let i = 0; i < 24; i++) {
    const col = i % 8, row = Math.floor(i / 8);
    const cx = x + 42 + col * 47, cy = y + 30 + row * 34;
    ctx.fillStyle = i < 5 ? GOOD : i === 5 ? '#ffd23f' : 'rgba(255,246,224,0.28)';
    ctx.beginPath(); ctx.arc(cx, cy, i === 5 ? 13 : 10, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#08303a'; ctx.font = '900 11px Verdana'; ctx.textAlign = 'center';
    ctx.fillText(String(i + 1), cx, cy + 4);
    if (col < 7) {
      ctx.strokeStyle = 'rgba(255,210,120,0.5)'; ctx.lineWidth = 2; ctx.setLineDash([4, 4]);
      ctx.beginPath(); ctx.moveTo(cx + 12, cy); ctx.lineTo(cx + 35, cy); ctx.stroke(); ctx.setLineDash([]);
    }
  }
}

function drawInsetDrop(x, y, w, h) {
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, '#f2b04e'); g.addColorStop(0.55, '#37b06f'); g.addColorStop(1, '#2e9e6b');
  ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = 'rgba(255,210,63,0.9)';
  ctx.beginPath();
  ctx.moveTo(x + 120, y + h); ctx.lineTo(x + 190, y + 74); ctx.lineTo(x + 300, y + 74); ctx.lineTo(x + 360, y + h);
  ctx.closePath(); ctx.fill();
  drawPlane(ctx, x + w / 2, y + 44, 74, -0.18, 5, S.t, { spraying: true });
}

function drawCockpit() {
  drawWorld(ctx, S.plane, S.dist, S.t);
  const nr = nextGate('ring');
  if (nr) drawRing(ctx, { ...nr, z: nr.z - S.dist }, S.plane, true, S.t);
  const nf = nextGate('field');
  if (nf) drawField(ctx, { ...nf, z: nf.z - S.dist }, S.plane, true, S.t);
  // Windshield frame + dashboard.
  ctx.fillStyle = '#12333d';
  ctx.beginPath();
  ctx.moveTo(0, H); ctx.lineTo(0, 470); ctx.lineTo(150, 560); ctx.lineTo(1130, 560); ctx.lineTo(W, 470); ctx.lineTo(W, H);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#f7b733'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(0, 470); ctx.lineTo(150, 560); ctx.lineTo(1130, 560); ctx.lineTo(W, 470); ctx.stroke();
  ctx.fillStyle = '#0a2e38';
  ctx.fillRect(0, 0, W, 54);
  ctx.fillStyle = '#ffd23f'; ctx.font = '900 24px Verdana'; ctx.textAlign = 'center';
  ctx.fillText('SEEDLINE COCKPIT — WATCH THE WEIGHT GAUGE FALL, FEEL HER LOOSEN', 640, 37);
  const hnd = handling(S.crates);
  gauge(240, 655, 74, 'kg WEIGHT', String(hnd.weight), S.crates / 8);
  gauge(450, 665, 64, 'km/h', String(hnd.cruiseKmh), hnd.cruiseKmh / 190);
  gauge(640, 650, 80, 'ALT m', String(Math.round(S.plane.alt)), S.plane.alt / 280);
  gauge(830, 665, 64, 'TURN °/s', String(hnd.turnDegS), hnd.turnDegS / 34);
  gauge(1040, 655, 74, 'STALL km/h', String(hnd.stallKmh), hnd.stallKmh / 110);
  // Yoke, tilted with bank.
  ctx.save(); ctx.translate(640, 745); ctx.rotate(S.bank * 0.8);
  ctx.strokeStyle = '#37474f'; ctx.lineWidth = 16;
  ctx.beginPath(); ctx.arc(0, 0, 58, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
  ctx.restore();
  ctx.fillStyle = CREAM; ctx.font = '900 17px Verdana'; ctx.textAlign = 'left';
  ctx.fillText(`RINGS ${S.ringsHit}/12 · FIELDS ${S.fieldsHit}/8 · CRATES ${S.crates}/8`, 36, 96);
  ctx.textAlign = 'right';
  ctx.fillText(`SCORE ${S.score.toLocaleString('en-US')}`, W - 36, 96);
  if (S.label) bigLabel(ctx, S.label.text, S.label.sub, S.labelT);
}

function drawMap() {
  ctx.fillStyle = '#0b3540'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#ffd23f'; ctx.font = '900 38px Verdana'; ctx.textAlign = 'left';
  ctx.fillText('24 VALLEYS — ONE PLANE, GETTING LIGHTER', 44, 62);
  ctx.fillStyle = CREAM; ctx.font = '700 18px Verdana';
  ctx.fillText('24 valleys × 12 rings × 8 winds = 2,304 flights · earnings buy hangar upgrades between flights', 44, 94);
  // Valley map grid.
  for (let i = 0; i < 24; i++) {
    const col = i % 6, row = Math.floor(i / 6);
    const x = 44 + col * 128, y = 122 + row * 104;
    const done = i < S.valley, current = i === S.valley;
    ctx.fillStyle = current ? '#f7b733' : done ? '#1d7a5e' : '#14505c';
    roundRect(ctx, x, y, 116, 92, 12); ctx.fill();
    ctx.strokeStyle = current ? '#ffffff' : 'rgba(255,210,120,0.4)'; ctx.lineWidth = current ? 3 : 1.5;
    roundRect(ctx, x, y, 116, 92, 12); ctx.stroke();
    ctx.fillStyle = current ? '#5a3200' : CREAM;
    ctx.font = '900 22px Verdana'; ctx.textAlign = 'left';
    ctx.fillText(String(i + 1), x + 12, y + 32);
    ctx.font = '700 12.5px Verdana';
    wrapText(VALLEYS[i], x + 12, y + 54, 96, 15);
    ctx.font = '900 13px Verdana';
    ctx.fillText(done ? '★ A' : current ? 'FLYING' : '· · ·', x + 12, y + 84);
  }
  // Hangar panel.
  panel(ctx, 836, 122, 400, 416, '🔧 HANGAR — SPEND EARNINGS');
  ctx.fillStyle = '#ffd23f'; ctx.font = '900 20px Verdana'; ctx.textAlign = 'right';
  ctx.fillText(`$${(S.earnings + 3410).toLocaleString('en-US')}`, 1214, 148);
  UPGRADES.forEach((u, i) => {
    const y = 186 + i * 56;
    ctx.textAlign = 'left'; ctx.fillStyle = CREAM; ctx.font = '900 16px Verdana';
    ctx.fillText(u.name, 854, y);
    ctx.font = '700 13px Verdana'; ctx.fillStyle = 'rgba(255,246,224,0.75)';
    ctx.fillText(u.effect, 854, y + 19);
    ctx.textAlign = 'right'; ctx.fillStyle = ACCENT; ctx.font = '900 15px Verdana';
    ctx.fillText(`$${u.cost}`, 1214, y);
    ctx.fillStyle = 'rgba(255,246,224,0.6)'; ctx.font = '700 12px Verdana';
    ctx.fillText(`Lv ${S.upgrades[u.id] || 0}/${u.max}`, 1214, y + 19);
  });
  // Badges + medals shelf.
  panel(ctx, 44, 556, 1192, 196, '🏅 36 BADGES · 48 MEDALS — EARNED BY HOW LIGHT YOU LAND');
  BADGES.forEach((b, i) => {
    const col = i % 6, row = Math.floor(i / 6);
    const x = 64 + col * 196, y = 612 + row * 62;
    const earned = i < 5;
    ctx.fillStyle = earned ? '#ffd23f' : 'rgba(255,246,224,0.16)';
    ctx.beginPath(); ctx.arc(x + 20, y + 16, 19, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = earned ? '#5a3200' : 'rgba(255,246,224,0.5)';
    ctx.font = '900 17px Verdana'; ctx.textAlign = 'center';
    ctx.fillText(earned ? '★' : '?', x + 20, y + 22);
    ctx.textAlign = 'left'; ctx.font = '700 14.5px Verdana';
    ctx.fillStyle = earned ? CREAM : 'rgba(255,246,224,0.55)';
    ctx.fillText(b, x + 48, y + 21);
  });
}

function drawDebrief() {
  drawWorld(ctx, S.plane, S.dist, S.t);
  ctx.fillStyle = 'rgba(6,36,44,0.55)'; ctx.fillRect(0, 0, W, H);
  const rank = rankFor(S.score, S.ringsHit, S.fieldsHit);
  panel(ctx, 240, 92, 800, 560, '');
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23f'; ctx.font = '900 42px Verdana';
  ctx.fillText(`${VALLEYS[S.valley].toUpperCase()} — DEBRIEF`, 640, 158);
  ctx.fillStyle = GOOD; ctx.font = '900 120px Verdana';
  ctx.fillText(rank, 640, 292);
  ctx.fillStyle = CREAM; ctx.font = '900 22px Verdana';
  ctx.fillText(S.landed ? 'LANDED EMPTY — FEATHERWEIGHT' : 'LANDED WITH SEED STILL ABOARD', 640, 334);
  const rows = [
    [`Rings threaded`, `${S.ringsHit}/12`, `+${(S.ringsHit * 410).toLocaleString('en-US')}`],
    [`Fields seeded`, `${S.fieldsHit}/8`, `+${(S.fieldsHit * 420).toLocaleString('en-US')}`],
    [`Crates dropped`, `${8 - S.crates}/8`, S.crates === 0 ? 'EMPTY ✓' : `${S.crates} left`],
    [`Empty-landing bonus`, S.landed ? 'YES' : 'NO', S.landed ? '+800' : '+250'],
    [`TOTAL`, '', S.score.toLocaleString('en-US')],
  ];
  rows.forEach(([a, b, c], i) => {
    const y = 392 + i * 46;
    ctx.font = i === 4 ? '900 26px Verdana' : '700 20px Verdana';
    ctx.fillStyle = i === 4 ? '#ffd23f' : CREAM;
    ctx.textAlign = 'left'; ctx.fillText(a, 330, y);
    ctx.textAlign = 'center'; ctx.fillText(b, 640, y);
    ctx.textAlign = 'right'; ctx.fillText(c, 950, y);
    if (i === 3) {
      ctx.strokeStyle = 'rgba(255,210,120,0.5)'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(330, y + 16); ctx.lineTo(950, y + 16); ctx.stroke();
    }
  });
  ctx.textAlign = 'center'; ctx.fillStyle = ACCENT; ctx.font = '900 19px Verdana';
  ctx.fillText(`NEXT: ${VALLEYS[(S.valley + 1) % 24].toUpperCase()} · HANGAR OPEN · ENTER TO FLY`, 640, 622);
}

function wrapText(text, x, y, maxW, lh) {
  const words = text.split(' ');
  let line = '', yy = y;
  for (const w of words) {
    if (ctx.measureText(line + w).width > maxW && line) { ctx.fillText(line, x, yy); line = ''; yy += lh; }
    line += w + ' ';
  }
  ctx.fillText(line.trim(), x, yy);
}

function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  step(dt);
  if (S.view === 'hero') { drawScene(true); drawHeroInsets(); }
  else if (S.view === 'cockpit') drawCockpit();
  else if (S.view === 'map') drawMap();
  else if (S.view === 'debrief') drawDebrief();
  else {
    drawScene(false);
    if (!S.started && !shot) {
      ctx.fillStyle = 'rgba(6,42,50,0.72)';
      roundRect(ctx, 340, 300, 600, 150, 16); ctx.fill();
      ctx.textAlign = 'center'; ctx.fillStyle = '#ffd23f'; ctx.font = '900 34px Verdana';
      ctx.fillText('SEEDLINE', 640, 352);
      ctx.fillStyle = CREAM; ctx.font = '700 18px Verdana';
      ctx.fillText('Arrows steer · SPACE drops a crate (lighter = twitchier)', 640, 388);
      ctx.fillText('Thread 12 rings · seed 8 fields · land empty · ENTER', 640, 416);
    }
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
