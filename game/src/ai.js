// SNACK CLASH — the CPU opponent.
// A simple readable brain: close the distance, strike when in range,
// block when the opponent winds up, and throw a special when the
// meter is full and the range is long. It thinks in short bursts so
// it feels like a sparring partner, not a frame-perfect machine.

import { MOVE_TABLE } from './fighters.js';

/** Per-fighter AI memory, created once per match. */
export function createAiBrain() {
  return {
    plan: 'approach', // approach | attack | block | retreat | jumpin
    planT: 0,
    attackCooldown: 0,
    reactSeed: Math.random(),
  };
}

/**
 * Pick this frame's input for `me` against `foe`.
 * Returns the same shape the human controls produce.
 */
export function computeAiInput(match, me, foe, brain) {
  const input = {
    left: false, right: false, down: false,
    jump: false, jab: false, kick: false, special: false, block: false,
  };
  if (match.phase !== 'fight') return input;
  if (me.state === 'hit' || me.state === 'down' || me.state === 'ko') return input;

  brain.planT--;
  if (brain.attackCooldown > 0) brain.attackCooldown--;
  const dist = Math.abs(foe.x - me.x);
  const toward = foe.x > me.x ? 'right' : 'left';
  const away = toward === 'right' ? 'left' : 'right';

  // Re-plan every so often, or when the plan ran out.
  if (brain.planT <= 0) {
    const roll = Math.random();
    if (foe.state === 'attack' && dist < 170 && roll < 0.55) {
      brain.plan = 'block';
      brain.planT = 18 + Math.floor(Math.random() * 14);
    } else if (me.meter >= MOVE_TABLE.special.cost && dist > 200 && roll < 0.5) {
      brain.plan = 'special';
      brain.planT = 6;
    } else if (dist > MOVE_TABLE.kick.reach + 30) {
      brain.plan = roll < 0.22 ? 'jumpin' : 'approach';
      brain.planT = 30 + Math.floor(Math.random() * 40);
    } else if (dist < 70 && roll < 0.3) {
      brain.plan = 'retreat';
      brain.planT = 20 + Math.floor(Math.random() * 20);
    } else {
      brain.plan = 'attack';
      brain.planT = 24 + Math.floor(Math.random() * 30);
    }
  }

  if (brain.plan === 'block') {
    input.down = true; // crouch-block
    return input;
  }
  if (brain.plan === 'retreat') {
    input[away] = true;
    return input;
  }
  if (brain.plan === 'approach') {
    input[toward] = true;
    return input;
  }
  if (brain.plan === 'jumpin') {
    input[toward] = true;
    if (me.onGround && brain.planT > 20) input.jump = true;
    if (!me.onGround && dist < 130 && brain.attackCooldown <= 0) {
      input.kick = true;
      brain.attackCooldown = 40;
    }
    return input;
  }
  if (brain.plan === 'special') {
    input.special = true;
    brain.plan = 'approach';
    brain.planT = 30;
    return input;
  }

  // Attack plan: pick a move that fits the range, then cool down.
  if (brain.plan === 'attack' && brain.attackCooldown <= 0 && me.state !== 'attack') {
    const roll = Math.random();
    if (dist < MOVE_TABLE.jab.reach) {
      input.jab = roll < 0.6;
      input.kick = roll >= 0.6 && roll < 0.85;
      if (roll >= 0.85) input.down = true;
      if (roll >= 0.85) input.kick = true; // crouching kick = sweep
    } else if (dist < MOVE_TABLE.kick.reach) {
      input.kick = roll < 0.7;
      input.jab = roll >= 0.7;
    }
    if (input.jab || input.kick) brain.attackCooldown = 30 + Math.floor(Math.random() * 35);
    // Drift into range while waiting for the next opening.
    if (dist > MOVE_TABLE.jab.reach) input[toward] = true;
  } else if (brain.plan === 'attack') {
    if (dist > MOVE_TABLE.jab.reach) input[toward] = true;
  }
  return input;
}
