// flightModel.js — the one physics twist of SEEDLINE, in one place.
//
// The plane starts HEAVY: eight seed crates hang under the wing. Every crate
// you drop makes the airframe lighter, and lighter is a different aeroplane:
//   weight 1,460 kg (full)  ->  820 kg (empty)
//   cruise 118 km/h         ->  176 km/h
//   turn rate 14 deg/s      ->  31 deg/s   (twitchier every drop)
//   climb 2.1 m/s           ->  6.4 m/s
//   stall floor 96 km/h     ->  61 km/h    (empty plane floats, heavy sinks)
// So the route is a handling curve, not a checklist: thread the early rings
// slow and stable, rain the seed, then thread the late rings fast and loose
// and float the empty plane onto the strip. Dropping early buys agility and
// spends seed; dropping late keeps you a truck. That trade is the game.

export const EMPTY_KG = 820;
export const CRATE_KG = 80;
export const MAX_CRATES = 8;

export function weightKg(crates) {
  return EMPTY_KG + crates * CRATE_KG;
}

/** 0 = empty and twitchy, 1 = full and truck-like. */
export function heaviness(crates) {
  return crates / MAX_CRATES;
}

export function handling(crates) {
  const h = heaviness(crates);
  return {
    weight: weightKg(crates),
    cruiseKmh: Math.round(176 - 58 * h),
    turnDegS: Math.round(31 - 17 * h),
    climbMs: +(6.4 - 4.3 * h).toFixed(1),
    stallKmh: Math.round(61 + 35 * h),
    // Screen-space responsiveness follows the same curve.
    lateralGain: 1.55 - 0.75 * h,
    verticalGain: 1.35 - 0.6 * h,
    bankDeg: Math.round(46 - 18 * h),
  };
}

/** What the NEXT drop buys you — printed in the decision panel before you press SPACE. */
export function dropPreview(crates) {
  if (crates <= 0) return null;
  const now = handling(crates);
  const next = handling(crates - 1);
  return {
    weightFrom: now.weight,
    weightTo: next.weight,
    speedGain: next.cruiseKmh - now.cruiseKmh,
    turnGainPct: Math.round(((next.turnDegS - now.turnDegS) / now.turnDegS) * 100),
    climbGain: +(next.climbMs - now.climbMs).toFixed(1),
  };
}

/** Seed drift: wind pushes the falling crate sideways, speed throws it forward. */
export function seedDrift(windMs, speedKmh) {
  return {
    sideM: Math.round(windMs * 4.2),
    forwardM: Math.round(speedKmh * 0.55),
  };
}

export const WINDS = [
  { name: 'CALM', ms: 0 }, { name: 'VALLEY BREEZE', ms: 2 },
  { name: 'CROSSWIND', ms: -4 }, { name: 'TAILWIND', ms: 3 },
  { name: 'GUST FRONT', ms: -6 }, { name: 'RIVER AIR', ms: 1 },
  { name: 'RIDGE LIFT', ms: -2 }, { name: 'STORM EDGE', ms: 7 },
];

export const VALLEYS = [
  'Amber Flats', 'Teal Bend', 'Copper Hollow', 'Saffron Reach',
  'Juniper Vale', 'Ember Terrace', 'Lagoon Fields', 'Ochre Steps',
  'Willow Cut', 'Basalt Bowl', 'Marigold Plain', 'Cinder Ford',
  'Verdigris Gap', 'Honeycomb Flats', 'Slate Meadow', 'Coral Basin',
  'Tamarind Row', 'Glacier Toe', 'Papaya Shelf', 'Ironwood Vale',
  'Mirage Flats', 'Cedar Hollow', 'Sunset Terrace', 'Last Light Valley',
];
