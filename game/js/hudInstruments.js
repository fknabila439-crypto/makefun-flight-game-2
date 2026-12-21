// hudInstruments.js — dense structured HUD, winner layout:
// mission checklist top-left, decision panel top-right, instrument strip
// along the bottom. Big numbers, dark teal panels, cream text, one accent.

import { roundRect } from './planePainter.js';
import { handling, dropPreview, seedDrift, MAX_CRATES } from './flightModel.js';

export const PANEL = 'rgba(6,42,50,0.88)';
export const CREAM = '#fff6e0';
export const ACCENT = '#ff8c1a';
export const GOOD = '#39d98a';

export function panel(ctx, x, y, w, h, title) {
  ctx.fillStyle = PANEL;
  roundRect(ctx, x, y, w, h, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(255,210,120,0.5)'; ctx.lineWidth = 1.5;
  roundRect(ctx, x, y, w, h, 12); ctx.stroke();
  if (title) {
    ctx.fillStyle = ACCENT;
    ctx.font = '900 15px Verdana'; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    ctx.fillText(title, x + 14, y + 24);
  }
}

export function missionChecklist(ctx, x, y, s) {
  panel(ctx, x, y, 318, 196, `✈ ${s.valleyName.toUpperCase()} — FLIGHT ${s.flightNo}/24`);
  ctx.font = '700 16px Verdana';
  const rows = [
    [`Thread rings`, `${s.ringsHit}/12`, s.ringsHit >= 12],
    [`Seed the fields`, `${s.fieldsHit}/8`, s.fieldsHit >= 8],
    [`Drop all 8 crates`, `${8 - s.crates}/8`, s.crates === 0],
    [`Land empty on strip`, s.landed ? 'DONE' : '—', s.landed],
  ];
  rows.forEach(([label, val, done], i) => {
    const ry = y + 56 + i * 34;
    ctx.fillStyle = done ? GOOD : CREAM;
    ctx.textAlign = 'left';
    ctx.fillText(done ? '☑' : '☐', x + 14, ry);
    ctx.fillText(label, x + 44, ry);
    ctx.textAlign = 'right';
    ctx.font = '900 17px Verdana';
    ctx.fillText(val, x + 302, ry);
    ctx.font = '700 16px Verdana';
  });
  ctx.fillStyle = 'rgba(255,246,224,0.75)';
  ctx.font = '700 13px Verdana'; ctx.textAlign = 'left';
  ctx.fillText(`Wind ${s.windName} ${s.windMs > 0 ? '→' : s.windMs < 0 ? '←' : '·'} ${Math.abs(s.windMs)} m/s · 24 valleys × 12 rings × 8 winds`, x + 14, y + 182);
}

export function decisionPanel(ctx, x, y, s) {
  // The whole handling arc, FULL -> EMPTY, in numbers big enough to read at
  // thumbnail size: this panel is the twist, priced before you press SPACE.
  panel(ctx, x, y, 352, 238, '⚖ DROP DECISION — FULL → EMPTY');
  const prev = dropPreview(s.crates);
  const full = handling(MAX_CRATES), empty = handling(0);
  ctx.textAlign = 'left';
  ctx.font = '900 31px Verdana'; ctx.fillStyle = '#ffd23f';
  ctx.fillText(`${full.weight.toLocaleString('en-US')} → ${empty.weight} kg`, x + 14, y + 62);
  ctx.font = '900 21px Verdana'; ctx.fillStyle = CREAM;
  ctx.fillText(`${full.cruiseKmh} → ${empty.cruiseKmh} km/h · turn ${full.turnDegS}° → ${empty.turnDegS}°/s`, x + 14, y + 94);
  ctx.strokeStyle = 'rgba(255,210,120,0.45)'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(x + 14, y + 110); ctx.lineTo(x + 338, y + 110); ctx.stroke();
  if (!prev) {
    ctx.fillStyle = GOOD; ctx.font = '900 21px Verdana';
    ctx.fillText('EMPTY — FEATHERWEIGHT', x + 14, y + 144);
    ctx.fillStyle = CREAM; ctx.font = '700 16px Verdana';
    ctx.fillText('Climb 6.4 m/s · stall 61 km/h', x + 14, y + 174);
    ctx.fillText('Float her onto the strip.', x + 14, y + 202);
    return;
  }
  const drift = seedDrift(s.windMs, handling(s.crates).cruiseKmh);
  ctx.fillStyle = CREAM; ctx.font = '700 16px Verdana';
  ctx.fillText(s.nextField ? `Seed field ${s.nextField.n} in ${Math.max(0, Math.round(s.nextField.z))} m` : 'No field ahead — drop for agility', x + 14, y + 136);
  ctx.font = '900 19px Verdana'; ctx.fillStyle = '#ffd23f';
  ctx.fillText(`SPACE NOW: ${prev.weightFrom.toLocaleString('en-US')} → ${prev.weightTo.toLocaleString('en-US')} kg`, x + 14, y + 166);
  ctx.font = '700 16px Verdana'; ctx.fillStyle = CREAM;
  ctx.fillText(`+${prev.speedGain} km/h · turn +${prev.turnGainPct}% · climb +${prev.climbGain} m/s`, x + 14, y + 192);
  ctx.fillText(`Seed drifts ${drift.sideM > 0 ? '→' : drift.sideM < 0 ? '←' : '·'} ${Math.abs(drift.sideM)} m, lands ${drift.forwardM} m ahead`, x + 14, y + 216);
}

export function instrumentStrip(ctx, y, s) {
  const h = handling(s.crates);
  ctx.fillStyle = PANEL;
  ctx.fillRect(0, y, 1280, 800 - y);
  ctx.fillStyle = ACCENT;
  ctx.fillRect(0, y, 1280, 3);
  const cells = [
    ['SPEED', `${h.cruiseKmh}`, 'km/h'],
    ['ALTITUDE', `${Math.round(s.alt)}`, 'm'],
    ['WEIGHT', `${h.weight}`, 'kg'],
    ['TURN', `${h.turnDegS}°`, '/s'],
    ['CLIMB', `${h.climbMs}`, 'm/s'],
    ['STALL', `${h.stallKmh}`, 'km/h'],
    ['FUEL', `${Math.max(0, Math.round(s.fuel))}%`, ''],
    ['SCORE', `${s.score.toLocaleString('en-US')}`, ''],
  ];
  cells.forEach(([label, val, unit], i) => {
    const cx = 26 + i * 128;
    ctx.fillStyle = 'rgba(255,246,224,0.65)';
    ctx.font = '900 12px Verdana'; ctx.textAlign = 'left';
    ctx.fillText(label, cx, y + 24);
    ctx.fillStyle = label === 'WEIGHT' ? '#ffd23f' : CREAM;
    ctx.font = '900 30px Verdana';
    ctx.fillText(val, cx, y + 58);
    const vw = ctx.measureText(val).width;
    ctx.font = '700 13px Verdana'; ctx.fillStyle = 'rgba(255,246,224,0.7)';
    ctx.fillText(unit, cx + vw + 5, y + 58);
    if (i > 0) {
      ctx.strokeStyle = 'rgba(255,210,120,0.25)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(cx - 14, y + 12); ctx.lineTo(cx - 14, y + 66); ctx.stroke();
    }
  });
  // Weight gauge: the twist as one bar, truck -> feather.
  const gx = 1052, gw = 202;
  ctx.fillStyle = 'rgba(255,246,224,0.65)';
  ctx.font = '900 12px Verdana';
  ctx.fillText('CRATES ABOARD', gx, y + 24);
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = i < s.crates ? '#c98a3d' : 'rgba(255,246,224,0.18)';
    roundRect(ctx, gx + i * 26, y + 34, 21, 24, 4); ctx.fill();
    if (i < s.crates) {
      ctx.strokeStyle = '#5a3a17'; ctx.lineWidth = 1.5;
      ctx.strokeRect(gx + i * 26 + 2, y + 36, 17, 20);
    }
  }
  ctx.fillStyle = s.crates === 0 ? GOOD : CREAM;
  ctx.font = '900 13px Verdana';
  ctx.fillText(s.crates === 0 ? 'EMPTY — LAND HER' : `${s.crates} × 80 kg ON THE WING`, gx, y + 74);
}

export function bigLabel(ctx, text, sub, t, color = '#ffd23f') {
  const pop = 1 + Math.max(0, 0.25 - t * 0.5);
  ctx.save();
  ctx.translate(640, 292);
  ctx.scale(pop, pop);
  ctx.textAlign = 'center';
  ctx.font = '900 46px Verdana';
  ctx.lineWidth = 10; ctx.strokeStyle = 'rgba(6,42,50,0.9)';
  ctx.strokeText(text, 0, 0);
  ctx.fillStyle = color;
  ctx.fillText(text, 0, 0);
  if (sub) {
    ctx.font = '900 22px Verdana';
    ctx.lineWidth = 7;
    ctx.strokeText(sub, 0, 38);
    ctx.fillStyle = CREAM;
    ctx.fillText(sub, 0, 38);
  }
  ctx.restore();
}
