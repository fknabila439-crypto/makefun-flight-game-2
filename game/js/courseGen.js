// courseGen.js — seeded courses: 24 valleys x 12 rings x 8 winds = 2,304 flights.
// Rings alternate with seed fields so the weight curve is spent, not saved:
// heavy rings first (slow, wide), fields in the middle, twitchy rings last.

function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13; s ^= s >>> 17; s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}

export const RINGS_PER_FLIGHT = 12;
export const FIELDS_PER_FLIGHT = 8;

export function makeCourse(valleyIdx, windIdx) {
  const rand = rng(1000 + valleyIdx * 131 + windIdx * 17);
  const gates = [];
  let z = 420;
  let x = 0;
  for (let i = 0; i < RINGS_PER_FLIGHT; i++) {
    x = clamp(x + (rand() - 0.5) * 260, -190, 190);
    const alt = 60 + rand() * 150;
    gates.push({ kind: 'ring', n: i + 1, x, alt, z, r: 52 - Math.min(14, i), state: 'open' });
    z += 330 + rand() * 120;
    if (i % 3 !== 2 && gates.filter((g) => g.kind === 'field').length < FIELDS_PER_FLIGHT) {
      gates.push({
        kind: 'field', n: gates.filter((g) => g.kind === 'field').length + 1,
        x: clamp(x + (rand() - 0.5) * 220, -230, 230), alt: 0,
        z: z - 150, w: 150, state: 'open',
      });
    }
  }
  gates.sort((a, b) => a.z - b.z);
  return { gates, length: z + 500, stripZ: z + 260 };
}

function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

/** Hangar meta-loop: spend flight earnings between valleys. */
export const UPGRADES = [
  { id: 'engine', name: 'ENGINE Mk.II', effect: '+12 km/h cruise, every weight', cost: 900, max: 3 },
  { id: 'wing', name: 'LONG WING', effect: 'stall floor -8 km/h, float the landing', cost: 750, max: 3 },
  { id: 'hopper', name: 'BIG HOPPER', effect: '+2 crates (heavier start, more seed)', cost: 1100, max: 2 },
  { id: 'tank', name: 'LONG TANK', effect: '+25% fuel per flight', cost: 600, max: 3 },
  { id: 'paint', name: 'SUNBURST PAINT', effect: 'rings read from 20% further', cost: 450, max: 1 },
  { id: 'radio', name: 'FIELD RADIO', effect: 'wind drift printed exact, no guess', cost: 800, max: 1 },
];

export const BADGES = [
  'First Drop', 'Ring Threader', 'Dead Centre', 'Empty Landing',
  'Heavy Hand', 'Featherweight', 'Wind Reader', 'Valley Hopper',
  'Twelve Clean', 'Seed Rain', 'Low Pass', 'Golden Hour',
];

export function rankFor(score, ringsHit, fieldsHit) {
  if (ringsHit >= 11 && fieldsHit >= 7) return 'S';
  if (score >= 5200) return 'A';
  if (score >= 3800) return 'B';
  if (score >= 2400) return 'C';
  return 'D';
}
