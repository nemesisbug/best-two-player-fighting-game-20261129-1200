// SNACK CLASH — the fight engine: movement, hit detection, rounds.
// One fixed 60fps step: read both fighters' inputs, move them, resolve
// attacks against body boxes, then run the round clock and the
// hitstop / shake / effect timers. A round ends on a knockout or on
// the timer; the first fighter to 2 rounds takes the match.

import {
  STAGE, MOVE_TABLE, PROJECTILE,
  createFighter, bodyBox, attackBox, canAct, resetFighterForRound,
} from './fighters.js';
import {
  playJab, playHeavy, playBlock, playJump, playSweep, playSpecial, playKnockout, playRoundStart,
} from './audio.js';

export const ROUND_TIME = 60; // seconds
export const ROUNDS_TO_WIN = 2;
const GRAVITY = 0.7;
const HITSTOP_LIGHT = 4;
const HITSTOP_HEAVY = 7;

/** A fresh match: title phase, both fighters on the stage. */
export function createMatch() {
  return {
    phase: 'title', // title | intro | fight | roundEnd | matchEnd
    phaseT: 0,
    round: 1,
    timer: ROUND_TIME * 60,
    fighters: [
      createFighter('chili', 300, 1),
      createFighter('frosty', 660, -1),
    ],
    projectiles: [],
    effects: [],
    hitstop: 0,
    shake: 0,
    banner: '',
    bannerSub: '',
    winner: null,
    frozen: false,
    time: 0,
  };
}

/** Start a round: place the fighters, show the ROUND banner. */
export function startRound(match) {
  const [a, b] = match.fighters;
  resetFighterForRound(a, 300, 1);
  resetFighterForRound(b, 660, -1);
  match.timer = ROUND_TIME * 60;
  match.projectiles = [];
  match.phase = 'intro';
  match.phaseT = 0;
  match.banner = `ROUND ${match.round}`;
  match.bannerSub = 'First to 2 rounds takes the match';
  match.winner = null;
}

/** Back to the title screen after a match. */
export function backToTitle(match) {
  const fresh = createMatch();
  match.phase = 'title';
  match.phaseT = 0;
  match.round = 1;
  match.fighters = fresh.fighters;
  match.projectiles = [];
  match.effects = [];
  match.winner = null;
  match.banner = '';
  match.bannerSub = '';
}

/** Begin a move. Returns false when the fighter cannot start it. */
function startMove(f, key) {
  if (!canAct(f)) return false;
  if (key === 'special') {
    if (f.meter < MOVE_TABLE.special.cost) return false;
    f.meter -= MOVE_TABLE.special.cost;
    playSpecial();
  }
  f.state = 'attack';
  f.stateT = 0;
  f.move = key;
  f.moveT = 0;
  f.hasHit = false;
  f.crouching = false;
  return true;
}

/** Spawn a hit spark and a floating damage number at a point. */
function addHitSpark(match, x, y, damage, heavy) {
  match.effects.push({ type: 'spark', x, y, life: 14, maxLife: 14, heavy });
  match.effects.push({ type: 'text', x, y: y - 18, life: 40, maxLife: 40, text: `-${damage}` });
  match.shake = heavy ? 7 : 4;
}

/** Spawn a small dust puff at a fighter's feet. */
function addDust(match, x, y) {
  match.effects.push({ type: 'dust', x, y, life: 18, maxLife: 18 });
}

/** One fighter's step: movement, jumping, blocking, attacks, gravity. */
function stepFighter(match, f, foe, input) {
  f.stateT++;
  if (f.state === 'attack') f.moveT++;

  // Facing always tracks the opponent while free to act.
  if (canAct(f) || f.state === 'jump') {
    f.facing = foe.x >= f.x ? 1 : -1;
  }

  // Hitstun and knockdown tick down on their own.
  if (f.state === 'hit') {
    if (f.stateT >= f.hitstunFrames) {
      f.state = 'idle';
      f.stateT = 0;
    }
    f.x += f.vx;
    f.vx *= 0.85;
    return;
  }
  if (f.state === 'down') {
    if (f.stateT >= 55) {
      f.state = 'idle';
      f.stateT = 0;
    }
    return;
  }
  if (f.state === 'ko' || f.state === 'win') return;

  // Blocking is crouch-blocking: hold down and the fighter ducks behind
  // crossed arms. It stops mids and lows; jumping beats it.
  f.blocking = false;

  // Attack in progress: run its frames, then release.
  if (f.state === 'attack') {
    const m = MOVE_TABLE[f.move];
    if (f.moveT === m.startup + m.active && f.move === 'special') {
      f.projectile = {
        x: f.x + f.facing * (f.def.width / 2 + 14),
        y: f.y - f.def.height * 0.55,
        vx: f.facing * PROJECTILE.speed,
        owner: f,
        color: f.def.specialColor,
        glow: f.def.specialGlow,
      };
      match.projectiles.push(f.projectile);
    }
    if (f.moveT >= m.startup + m.active + m.recovery) {
      f.state = 'idle';
      f.stateT = 0;
      f.move = null;
      f.moveT = 0;
    }
    return;
  }

  // Crouching. A crouching fighter blocks.
  f.crouching = !!input.down && f.onGround;
  if (f.crouching && f.state !== 'crouch') {
    f.state = 'crouch';
    f.stateT = 0;
  } else if (!f.crouching && f.state === 'crouch') {
    f.state = 'idle';
    f.stateT = 0;
  }
  f.blocking = f.crouching;

  // New actions, in priority order: jump, attacks, walk.
  if (input.jump && f.onGround && canAct(f)) {
    f.vy = f.def.jumpV;
    f.onGround = false;
    f.state = 'jump';
    f.stateT = 0;
    playJump();
    addDust(match, f.x, f.y);
  }
  if (input.jab) startMove(f, 'jab');
  else if (input.kick && f.onGround && f.crouching) startMove(f, 'sweep');
  else if (input.kick && !f.onGround) startMove(f, 'airkick');
  else if (input.kick) startMove(f, 'kick');
  else if (input.special) startMove(f, 'special');

  // Walking.
  if (canAct(f) && f.onGround) {
    const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    if (dir !== 0) {
      f.x += dir * f.def.walkSpeed;
      f.state = 'walk';
      f.walkPhase += 0.25;
    } else if (f.state === 'walk') {
      f.state = 'idle';
      f.stateT = 0;
    }
  }

  // Air drift while jumping.
  if (!f.onGround) {
    const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    f.x += dir * f.def.walkSpeed * 0.7;
  }

  // Gravity and landing.
  if (!f.onGround) {
    f.vy += GRAVITY;
    f.y += f.vy;
    if (f.y >= STAGE.ground) {
      f.y = STAGE.ground;
      f.vy = 0;
      f.onGround = true;
      if (f.state === 'jump') {
        f.state = 'idle';
        f.stateT = 0;
      }
      addDust(match, f.x, f.y);
    }
  }

  // Keep the fighter on the stage and out of the opponent's body.
  f.x = Math.max(STAGE.leftBound, Math.min(STAGE.rightBound, f.x));
  const push = 34;
  if (Math.abs(f.x - foe.x) < push && Math.abs(f.y - foe.y) < 120) {
    f.x += f.x < foe.x ? -1 : 1;
  }
}

/** Test one attack box against the defender and apply the hit. */
function resolveAttack(match, atk, def) {
  const box = attackBox(atk);
  if (!box || atk.hasHit) return;
  const body = bodyBox(def);
  const overlap = box.x < body.x + body.w && box.x + box.w > body.x
    && box.y < body.y + body.h && box.y + box.h > body.y;
  if (!overlap) return;
  const m = MOVE_TABLE[atk.move];
  // A low sweep whiffs a jumping defender.
  if (m.height === 'low' && !def.onGround) return;
  atk.hasHit = true;

  const hitX = def.facing === 1 ? body.x + body.w : body.x;
  const hitY = box.y + box.h / 2;
  const blocking = def.blocking && def.facing === (atk.x > def.x ? -1 : 1) && def.onGround;

  if (blocking) {
    def.hp = Math.max(1, def.hp - 1);
    def.meter = Math.min(100, def.meter + 2);
    def.x += (atk.x > def.x ? 1 : -1) * 3;
    match.hitstop = Math.max(match.hitstop, 3);
    match.effects.push({ type: 'block', x: hitX, y: hitY, life: 10, maxLife: 10 });
    playBlock();
    return;
  }

  def.hp = Math.max(0, def.hp - m.damage);
  def.meter = Math.min(100, def.meter + 3);
  atk.meter = Math.min(100, atk.meter + m.meter);
  def.state = m.knockdown ? 'down' : 'hit';
  def.stateT = 0;
  def.hitstunFrames = m.hitstun;
  def.vx = (atk.x > def.x ? -1 : 1) * -m.pushback * 0.6;
  def.x += (atk.x > def.x ? 1 : -1) * m.pushback * 0.4;
  def.move = null;
  match.hitstop = Math.max(match.hitstop, m.damage >= 9 ? HITSTOP_HEAVY : HITSTOP_LIGHT);
  addHitSpark(match, hitX, hitY, m.damage, m.damage >= 9);
  if (m.damage >= 9) playHeavy();
  else if (atk.move === 'sweep') playSweep();
  else playJab();

  if (def.hp <= 0) endRound(match, atk, def);
}

/** Move projectiles and test them against the fighter that did not throw them. */
function stepProjectiles(match) {
  for (const p of match.projectiles) {
    p.x += p.vx;
    if (Math.random() < 0.5) {
      match.effects.push({ type: 'trail', x: p.x, y: p.y, life: 10, maxLife: 10, color: p.color });
    }
  }
  match.projectiles = match.projectiles.filter((p) => {
    if (p.x < 0 || p.x > STAGE.width) return false;
    const target = match.fighters.find((f) => f !== p.owner);
    const body = bodyBox(target);
    const hit = p.x > body.x - 10 && p.x < body.x + body.w + 10
      && p.y > body.y - 10 && p.y < body.y + body.h + 10;
    if (!hit) return true;
    const blocking = target.blocking && target.facing === (p.owner.x > target.x ? -1 : 1) && target.onGround;
    if (blocking) {
      target.hp = Math.max(1, target.hp - PROJECTILE.chip);
      playBlock();
      match.effects.push({ type: 'block', x: p.x, y: p.y, life: 10, maxLife: 10 });
    } else {
      target.hp = Math.max(0, target.hp - PROJECTILE.damage);
      target.state = 'hit';
      target.stateT = 0;
      target.hitstunFrames = PROJECTILE.hitstun;
      target.move = null;
      match.hitstop = Math.max(match.hitstop, HITSTOP_HEAVY);
      addHitSpark(match, p.x, p.y, PROJECTILE.damage, true);
      playHeavy();
      if (target.hp <= 0) endRound(match, p.owner, target);
    }
    return false;
  });
}

/** A round ends: the loser goes down, the winner strikes a pose. */
function endRound(match, winner, loser) {
  if (match.phase !== 'fight') return;
  loser.state = 'ko';
  loser.stateT = 0;
  loser.hp = 0;
  winner.state = 'win';
  winner.stateT = 0;
  winner.rounds += 1;
  match.winner = winner;
  match.phase = 'roundEnd';
  match.phaseT = 0;
  match.banner = 'K.O.!';
  match.bannerSub = `${winner.def.name} takes round ${match.round}`;
  match.projectiles = [];
  playKnockout();
}

/** A timeout ends the round for the fighter with more health. */
function endRoundTimeout(match) {
  const [a, b] = match.fighters;
  if (a.hp === b.hp) {
    match.banner = 'DRAW';
    match.bannerSub = 'Nobody takes this round — fight it again';
    match.phase = 'roundEnd';
    match.phaseT = 0;
    match.winner = null;
    return;
  }
  const winner = a.hp > b.hp ? a : b;
  const loser = winner === a ? b : a;
  loser.state = 'ko';
  loser.stateT = 0;
  winner.state = 'win';
  winner.stateT = 0;
  winner.rounds += 1;
  match.winner = winner;
  match.phase = 'roundEnd';
  match.phaseT = 0;
  match.banner = 'TIME UP';
  match.bannerSub = `${winner.def.name} takes round ${match.round} on health`;
  match.projectiles = [];
  playKnockout();
}

/** Tick the effect list down and drop the spent ones. */
function stepEffects(match) {
  for (const e of match.effects) e.life--;
  match.effects = match.effects.filter((e) => e.life > 0);
  if (match.shake > 0) match.shake *= 0.86;
}

/** One 60fps step of the whole match. Inputs are the two fighters' controls. */
export function updateMatch(match, input1, input2) {
  if (match.frozen) return;
  match.time++;
  match.phaseT++;

  if (match.phase === 'intro') {
    if (match.phaseT === 1) playRoundStart();
    if (match.phaseT > 80) {
      match.phase = 'fight';
      match.phaseT = 0;
      match.banner = 'FIGHT!';
      match.bannerSub = '';
    }
    stepEffects(match);
    return;
  }

  if (match.phase === 'fight') {
    if (match.hitstop > 0) {
      match.hitstop--;
      stepEffects(match);
      return;
    }
    match.timer--;
    if (match.timer <= 0) {
      match.timer = 0;
      endRoundTimeout(match);
      stepEffects(match);
      return;
    }
    const [a, b] = match.fighters;
    stepFighter(match, a, b, input1);
    stepFighter(match, b, a, input2);
    resolveAttack(match, a, b);
    resolveAttack(match, b, a);
    stepProjectiles(match);
    stepEffects(match);
    return;
  }

  if (match.phase === 'roundEnd') {
    stepEffects(match);
    if (match.phaseT > 150) {
      const [a, b] = match.fighters;
      if (a.rounds >= ROUNDS_TO_WIN || b.rounds >= ROUNDS_TO_WIN) {
        match.phase = 'matchEnd';
        match.phaseT = 0;
        const champ = a.rounds >= ROUNDS_TO_WIN ? a : b;
        match.winner = champ;
        match.banner = `${champ.def.short} WINS!`;
        match.bannerSub = 'Press Enter for a rematch';
      } else {
        match.round++;
        startRound(match);
      }
    }
    return;
  }

  // Title and match-end phases idle: the render loop draws them.
  stepEffects(match);
}
