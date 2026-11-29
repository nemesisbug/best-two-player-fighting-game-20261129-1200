// SNACK CLASH — fighter definitions and the move table.
// Two original food fighters: Pepper Jack, a hot chili pepper, and
// Sundae, a blue ice-cream scoop on a cone. Every move has its own
// reach, damage and recovery, so the match-up rewards reading the
// opponent: jabs are fast and short, kicks reach far but recover
// slowly, sweeps knock down, and specials cost meter.

/** The stage: a picnic table at sunset, 960 by 540. */
export const STAGE = {
  width: 960,
  height: 540,
  ground: 470,
  leftBound: 36,
  rightBound: 924,
};

/**
 * One move, in 60fps frames. startup: frames before the hitbox turns
 * on. active: frames the hitbox stays on. recovery: frames before the
 * fighter can act again. reach: hitbox length in pixels from the
 * fighter's front. height: 'mid' or 'low' (low whiffs a jumping foe).
 * hitstun/blockstun: frames the defender is locked after a hit/block.
 */
export const MOVE_TABLE = {
  jab: {
    startup: 5, active: 4, recovery: 8,
    damage: 5, reach: 66, height: 'mid',
    hitstun: 12, blockstun: 8, pushback: 4,
    knockdown: false, meter: 6,
  },
  kick: {
    startup: 10, active: 5, recovery: 16,
    damage: 9, reach: 96, height: 'mid',
    hitstun: 16, blockstun: 10, pushback: 7,
    knockdown: false, meter: 8,
  },
  sweep: {
    startup: 9, active: 4, recovery: 18,
    damage: 7, reach: 88, height: 'low',
    hitstun: 18, blockstun: 10, pushback: 6,
    knockdown: true, meter: 8,
  },
  airkick: {
    startup: 4, active: 8, recovery: 6,
    damage: 8, reach: 82, height: 'mid',
    hitstun: 14, blockstun: 10, pushback: 6,
    knockdown: false, meter: 8,
  },
  special: {
    startup: 12, active: 2, recovery: 20,
    damage: 0, reach: 0, height: 'mid',
    hitstun: 0, blockstun: 0, pushback: 0,
    knockdown: false, meter: 0, cost: 50,
  },
};

/** The special projectile each fighter throws. */
export const PROJECTILE = {
  speed: 7,
  damage: 10,
  chip: 2,
  hitstun: 16,
  blockstun: 10,
  pushback: 8,
};

/** Fighter looks, sizes and speeds. Height is the standing sprite height. */
export const FIGHTER_DEFS = {
  chili: {
    id: 'chili',
    name: 'Pepper Jack',
    short: 'PEPPER JACK',
    tagline: 'The chili with a temper',
    color: '#e23b2e',
    dark: '#8f1d12',
    light: '#ff7a5c',
    accent: '#2fae4e',
    height: 168,
    width: 62,
    walkSpeed: 3.4,
    jumpV: -12.5,
    specialName: 'Spice Burst',
    specialColor: '#ff9f1c',
    specialGlow: '#ffd166',
  },
  frosty: {
    id: 'frosty',
    name: 'Sundae',
    short: 'SUNDAE',
    tagline: 'Cool head, cold hands',
    color: '#3aa7e0',
    dark: '#155a86',
    light: '#9fd8f5',
    accent: '#e23b6e',
    height: 140,
    width: 74,
    walkSpeed: 3.1,
    jumpV: -12.0,
    specialName: 'Snowball',
    specialColor: '#bfe9ff',
    specialGlow: '#ffffff',
  },
};

/** A fighter's live state. x is the centre, y is the feet on the ground.
 * `def` is a fighter id ('chili' or 'frosty') or a definition object. */
export function createFighter(def, x, facing) {
  const d = typeof def === 'string' ? FIGHTER_DEFS[def] : def;
  if (!d) throw new Error(`unknown fighter: ${String(def)}`);
  return {
    def: d,
    x,
    y: STAGE.ground,
    vx: 0,
    vy: 0,
    facing, // 1 faces right, -1 faces left
    hp: 100,
    meter: 0,
    rounds: 0,
    state: 'idle', // idle | walk | jump | crouch | attack | block | hit | down | ko | win
    stateT: 0,
    move: null, // key into MOVE_TABLE while attacking
    moveT: 0,
    hasHit: false,
    blocking: false,
    crouching: false,
    onGround: true,
    projectile: null,
    walkPhase: 0,
  };
}

/** The fighter's body box, for hit tests. Crouching and lying shrink it. */
export function bodyBox(f) {
  const h = f.state === 'down' || f.state === 'ko'
    ? 42
    : f.crouching ? f.def.height * 0.62 : f.def.height;
  const w = f.state === 'down' || f.state === 'ko' ? f.def.width * 1.7 : f.def.width;
  return { x: f.x - w / 2, y: f.y - h, w, h };
}

/** The attack box of a fighter's current move, or null outside active frames. */
export function attackBox(f) {
  if (f.state !== 'attack' || !f.move) return null;
  const m = MOVE_TABLE[f.move];
  if (f.moveT < m.startup || f.moveT >= m.startup + m.active) return null;
  const front = f.x + (f.facing * f.def.width) / 2;
  const x = f.facing === 1 ? front : front - m.reach;
  const y = f.move === 'sweep' ? f.y - 46 : f.y - f.def.height * 0.62;
  const h = f.move === 'sweep' ? 40 : 52;
  return { x, y, w: m.reach, h };
}

/** True when a fighter may start a new action this frame. */
export function canAct(f) {
  return f.state === 'idle' || f.state === 'walk' || f.state === 'crouch';
}

/** Reset a fighter for a new round, keeping the rounds won. */
export function resetFighterForRound(f, x, facing) {
  f.x = x;
  f.y = STAGE.ground;
  f.vx = 0;
  f.vy = 0;
  f.facing = facing;
  f.hp = 100;
  f.meter = Math.min(f.meter, 50);
  f.state = 'idle';
  f.stateT = 0;
  f.move = null;
  f.moveT = 0;
  f.hasHit = false;
  f.blocking = false;
  f.crouching = false;
  f.onGround = true;
  f.projectile = null;
}
