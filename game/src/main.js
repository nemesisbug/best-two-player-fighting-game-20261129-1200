// SNACK CLASH — boot, input, and the 60fps game loop.
// Keyboard: P1 on A/D/W/S + F/G/H, P2 on arrows + ,/./. Mouse: click
// the title screen to fight. The loop runs the engine on a fixed
// timestep and draws every animation frame. A `?shot=` URL parameter
// stages one frozen scene for screenshots: clash, special, ko, title.

import { STAGE } from './fighters.js';
import { createMatch, startRound, updateMatch, backToTitle } from './engine.js';
import { createAiBrain, computeAiInput } from './ai.js';
import { drawGame } from './render.js';
import { initAudio, playClick, toggleMute } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const match = createMatch();
const aiBrain = createAiBrain();
let p2Human = false;
let frozenShot = null;

// Keys held down, by KeyboardEvent.code.
const keys = new Set();
// Keys pressed since the last engine step (edge-triggered actions).
const pressed = new Set();

const P1_KEYS = {
  KeyA: 'left', KeyD: 'right', KeyW: 'jump', KeyS: 'down',
  KeyF: 'jab', KeyG: 'kick', KeyH: 'special',
};
const P2_KEYS = {
  ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'jump', ArrowDown: 'down',
  Comma: 'jab', Period: 'kick', Slash: 'special',
};

/** Build one fighter's input from the key sets. Edges are consumed here. */
function buildInput(map) {
  const held = (action) => {
    for (const [code, act] of Object.entries(map)) {
      if (act === action && keys.has(code)) return true;
    }
    return false;
  };
  const edge = (action) => {
    for (const [code, act] of Object.entries(map)) {
      if (act === action && pressed.has(code)) return true;
    }
    return false;
  };
  return {
    left: held('left'),
    right: held('right'),
    down: held('down'),
    jump: edge('jump'),
    jab: edge('jab'),
    kick: edge('kick'),
    special: edge('special'),
    block: held('down'),
  };
}

function onKeyDown(e) {
  initAudio();
  if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) {
    e.preventDefault();
  }
  if (e.repeat) return;
  keys.add(e.code);
  pressed.add(e.code);

  if (e.code === 'KeyM') {
    const muted = toggleMute();
    document.title = muted ? 'SNACK CLASH (muted)' : 'SNACK CLASH — Pepper Jack vs Sundae';
    return;
  }

  if (e.code === 'Enter') {
    if (match.phase === 'title') {
      playClick();
      startRound(match);
    } else if (match.phase === 'matchEnd') {
      playClick();
      match.round = 1;
      match.fighters[0].rounds = 0;
      match.fighters[1].rounds = 0;
      startRound(match);
    }
    return;
  }

  // Any P2 key makes Player 2 human; until then the CPU plays P2.
  if (e.code in P2_KEYS) p2Human = true;
}

function onKeyUp(e) {
  keys.delete(e.code);
}

function onPointerDown() {
  initAudio();
  if (match.phase === 'title') {
    playClick();
    startRound(match);
  } else if (match.phase === 'matchEnd') {
    playClick();
    match.round = 1;
    match.fighters[0].rounds = 0;
    match.fighters[1].rounds = 0;
    startRound(match);
  }
}

window.addEventListener('keydown', onKeyDown);
window.addEventListener('keyup', onKeyUp);
canvas.addEventListener('pointerdown', onPointerDown);

/**
 * Stage one frozen scene for a screenshot. The game code renders it,
 * exactly as it renders live play; updates are frozen so the frame
 * is deterministic.
 */
function stageShot(shot) {
  const [a, b] = match.fighters;
  frozenShot = shot;
  match.frozen = true;
  if (shot === 'title') {
    match.phase = 'title';
    return;
  }
  if (shot === 'clash') {
    match.phase = 'fight';
    match.phaseT = 0;
    match.round = 1;
    match.timer = 42 * 60;
    a.x = 400; a.y = STAGE.ground; a.facing = 1; a.hp = 71; a.meter = 62;
    b.x = 500; b.y = STAGE.ground; b.facing = -1; b.hp = 54; b.meter = 30;
    a.state = 'attack'; a.stateT = 0; a.move = 'kick'; a.moveT = 11; a.hasHit = true;
    b.state = 'hit'; b.stateT = 3; b.hitstunFrames = 16;
    match.effects.push({ type: 'spark', x: 478, y: 360, life: 14, maxLife: 14, heavy: true });
    match.effects.push({ type: 'text', x: 478, y: 330, life: 40, maxLife: 40, text: '-9' });
    match.banner = '';
    match.bannerSub = '';
    return;
  }
  if (shot === 'special') {
    match.phase = 'fight';
    match.phaseT = 0;
    match.round = 2;
    match.timer = 31 * 60;
    a.x = 300; a.y = STAGE.ground; a.facing = 1; a.hp = 83; a.meter = 12;
    b.x = 640; b.y = STAGE.ground; b.facing = -1; b.hp = 66; b.meter = 74;
    a.state = 'attack'; a.stateT = 0; a.move = 'special'; a.moveT = 20;
    b.state = 'block'; b.stateT = 10; b.blocking = true;
    a.rounds = 1;
    match.projectiles.push({
      x: 520, y: 360, vx: 7, owner: a,
      color: a.def.specialColor, glow: a.def.specialGlow,
    });
    match.effects.push({ type: 'trail', x: 500, y: 360, life: 10, maxLife: 10, color: a.def.specialColor });
    match.effects.push({ type: 'trail', x: 482, y: 360, life: 10, maxLife: 10, color: a.def.specialColor });
    match.banner = '';
    match.bannerSub = '';
    return;
  }
  if (shot === 'ko') {
    match.phase = 'roundEnd';
    match.phaseT = 60;
    match.round = 2;
    match.timer = 0;
    a.x = 430; a.y = STAGE.ground; a.facing = 1; a.hp = 62; a.meter = 40;
    b.x = 620; b.y = STAGE.ground; b.facing = -1; b.hp = 0; b.meter = 20;
    a.state = 'win'; a.stateT = 40;
    b.state = 'ko'; b.stateT = 60;
    a.rounds = 1;
    match.winner = a;
    match.banner = 'K.O.!';
    match.bannerSub = 'Pepper Jack takes round 2';
    return;
  }
}

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot) stageShot(shot);

/** Fixed-timestep loop: engine steps at 60fps, draw every frame. */
let last = performance.now();
let accumulator = 0;
function frame(now) {
  const dt = Math.min(100, now - last);
  last = now;
  accumulator += dt;
  while (accumulator >= 1000 / 60) {
    accumulator -= 1000 / 60;
    try {
      if (match.phase === 'fight' || match.phase === 'intro' || match.phase === 'roundEnd') {
        const input1 = buildInput(P1_KEYS);
        const input2 = p2Human
          ? buildInput(P2_KEYS)
          : computeAiInput(match, match.fighters[1], match.fighters[0], aiBrain);
        updateMatch(match, input1, input2);
      } else {
        updateMatch(match, null, null);
      }
    } catch (err) {
      // One bad step never kills the game loop; the error is visible in the console.
      console.error(err);
    }
    pressed.clear();
  }
  try {
    drawGame(ctx, match, match.time);
  } catch (err) {
    console.error(err);
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// A small debug handle for play-testing: live state, read-only shapes.
window.__fight = {
  match,
  state() {
    const [a, b] = match.fighters;
    return {
      phase: match.phase,
      round: match.round,
      timer: Math.ceil(match.timer / 60),
      p1: { hp: a.hp, x: Math.round(a.x), state: a.state, rounds: a.rounds, meter: Math.round(a.meter) },
      p2: { hp: b.hp, x: Math.round(b.x), state: b.state, rounds: b.rounds, meter: Math.round(b.meter) },
      winner: match.winner ? match.winner.def.name : null,
      shot: frozenShot,
    };
  },
  start() {
    if (match.phase === 'title') startRound(match);
  },
  backToTitle() {
    backToTitle(match);
  },
};
