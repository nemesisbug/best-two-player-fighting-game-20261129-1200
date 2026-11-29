// SNACK CLASH — canvas rendering: the picnic-table stage, the two
// fighters drawn as original vector characters, hit sparks, and the
// HUD (health bars, timer, meter, round pips, banners). Everything
// on screen is drawn by this file, so the screenshots are the game.

import { STAGE, MOVE_TABLE } from './fighters.js';

/** Draw the whole game for one frame. `time` is the match clock. */
export function drawGame(ctx, match, time) {
  ctx.save();
  if (match.shake > 0.5) {
    const s = match.shake;
    ctx.translate((Math.random() - 0.5) * s, (Math.random() - 0.5) * s);
  }
  drawStage(ctx, time);
  if (match.phase === 'title') {
    drawTitle(ctx, match, time);
  } else {
    drawProjectiles(ctx, match);
    const [a, b] = match.fighters;
    drawFighter(ctx, a, time);
    drawFighter(ctx, b, time);
    drawEffects(ctx, match);
    drawHud(ctx, match);
    drawBanner(ctx, match);
    if (match.phase === 'matchEnd') drawMatchEnd(ctx, match);
  }
  ctx.restore();
}

/* ------------------------------------------------------------------ stage */

function drawStage(ctx, time) {
  // Sunset sky.
  const sky = ctx.createLinearGradient(0, 0, 0, STAGE.ground);
  sky.addColorStop(0, '#2b1a4a');
  sky.addColorStop(0.55, '#b34a6e');
  sky.addColorStop(0.85, '#ff7e3d');
  sky.addColorStop(1, '#ffd166');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, STAGE.width, STAGE.ground + 2);

  // Low sun with a soft halo.
  ctx.save();
  ctx.globalAlpha = 0.9;
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath();
  ctx.arc(700, 150, 52, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 0.25;
  ctx.beginPath();
  ctx.arc(700, 150, 84, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Drifting clouds.
  ctx.fillStyle = 'rgba(255, 236, 220, 0.75)';
  for (let i = 0; i < 3; i++) {
    const cx = ((time * 0.12 + i * 340) % 1100) - 70;
    const cy = 70 + i * 46;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 62, 16, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 40, cy + 6, 44, 12, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Distant hills.
  ctx.fillStyle = '#5c2f5e';
  ctx.beginPath();
  ctx.moveTo(0, STAGE.ground);
  ctx.quadraticCurveTo(220, 380, 460, STAGE.ground);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#472347';
  ctx.beginPath();
  ctx.moveTo(480, STAGE.ground);
  ctx.quadraticCurveTo(700, 400, 960, STAGE.ground);
  ctx.closePath();
  ctx.fill();

  // Picnic table: wooden planks below the ground line.
  ctx.fillStyle = '#7a4a2b';
  ctx.fillRect(0, STAGE.ground, STAGE.width, STAGE.height - STAGE.ground);
  ctx.fillStyle = '#8d5a35';
  for (let y = STAGE.ground + 14; y < STAGE.height; y += 22) {
    ctx.fillRect(0, y, STAGE.width, 3);
  }
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  for (let x = 60; x < STAGE.width; x += 130) {
    ctx.fillRect(x, STAGE.ground, 3, STAGE.height - STAGE.ground);
  }

  // Red-and-white checkered table runner.
  const cell = 24;
  for (let x = 0; x < STAGE.width; x += cell) {
    for (let y = STAGE.ground; y < STAGE.ground + 24; y += cell) {
      const red = (Math.floor(x / cell) + Math.floor(y / cell)) % 2 === 0;
      ctx.fillStyle = red ? '#c0392b' : '#f7ead7';
      ctx.fillRect(x, y, cell, Math.min(cell, STAGE.ground + 24 - y));
    }
  }

  // Background props, kept quiet so the fighters pop.
  drawKetchupBottle(ctx, 92, STAGE.ground);
  drawSaltShaker(ctx, 872, STAGE.ground);
  drawPlate(ctx, 480, STAGE.ground);
}

function drawKetchupBottle(ctx, x, groundY) {
  ctx.fillStyle = '#b02a20';
  ctx.fillRect(x - 12, groundY - 64, 24, 64);
  ctx.fillStyle = '#e23b2e';
  ctx.fillRect(x - 12, groundY - 64, 24, 10);
  ctx.fillStyle = '#f5ead9';
  ctx.fillRect(x - 12, groundY - 40, 24, 18);
  ctx.fillStyle = '#8f1d12';
  ctx.fillRect(x - 5, groundY - 78, 10, 14);
}

function drawSaltShaker(ctx, x, groundY) {
  ctx.fillStyle = '#dfe9ef';
  ctx.beginPath();
  ctx.moveTo(x - 11, groundY);
  ctx.lineTo(x - 8, groundY - 52);
  ctx.lineTo(x + 8, groundY - 52);
  ctx.lineTo(x + 11, groundY);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#9fb2bd';
  ctx.fillRect(x - 8, groundY - 62, 16, 10);
  ctx.fillStyle = '#5c7a8a';
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath();
    ctx.arc(x + i * 5, groundY - 58, 1.4, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawPlate(ctx, x, groundY) {
  ctx.fillStyle = '#efe6d4';
  ctx.beginPath();
  ctx.ellipse(x, groundY - 4, 46, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c9a86a';
  ctx.beginPath();
  ctx.ellipse(x - 14, groundY - 8, 9, 5, 0.3, 0, Math.PI * 2);
  ctx.ellipse(x + 12, groundY - 7, 7, 4, -0.2, 0, Math.PI * 2);
  ctx.fill();
}

/* --------------------------------------------------------------- fighters */

function drawFighter(ctx, f, time) {
  ctx.save();
  ctx.translate(f.x, f.y);
  if (f.state === 'ko' || f.state === 'down') {
    drawDownFighter(ctx, f);
    ctx.restore();
    return;
  }
  const bob = f.state === 'idle' ? Math.sin(time * 0.08 + f.x) * 2 : 0;
  const lean = f.state === 'hit' ? -0.22 * f.facing
    : f.state === 'block' ? -0.06 * f.facing
    : 0;
  ctx.rotate(lean);
  ctx.translate(0, bob);
  if (f.state === 'win') {
    ctx.translate(0, -4);
  }
  if (f.def.id === 'chili') drawChili(ctx, f, time);
  else drawFrosty(ctx, f, time);
  ctx.restore();
}

/** Pepper Jack: a tall red chili with a green stem, angry eyes, little shoes. */
function drawChili(ctx, f, time) {
  const h = f.def.height;
  const squash = f.crouching ? 0.72 : 1;
  ctx.scale(1, squash);

  // Legs and shoes.
  const step = f.state === 'walk' ? Math.sin(f.walkPhase) * 7 : 0;
  ctx.strokeStyle = f.def.dark;
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-8, -34);
  ctx.lineTo(-12 + step, -4);
  ctx.moveTo(8, -34);
  ctx.lineTo(12 - step, -4);
  ctx.stroke();
  ctx.fillStyle = '#3a2a1a';
  ctx.beginPath();
  ctx.ellipse(-12 + step, -3, 10, 5, 0, 0, Math.PI * 2);
  ctx.ellipse(12 - step, -3, 10, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  // The pepper body: a curved pod.
  const grad = ctx.createLinearGradient(-26, -h, 26, 0);
  grad.addColorStop(0, f.def.light);
  grad.addColorStop(0.5, f.def.color);
  grad.addColorStop(1, f.def.dark);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(-14, -h + 12);
  ctx.bezierCurveTo(-34, -h * 0.72, -30, -h * 0.3, -16, -30);
  ctx.quadraticCurveTo(0, -16, 16, -30);
  ctx.bezierCurveTo(30, -h * 0.3, 34, -h * 0.72, 14, -h + 12);
  ctx.quadraticCurveTo(0, -h - 6, -14, -h + 12);
  ctx.fill();

  // Green stem and leaf.
  ctx.strokeStyle = f.def.accent;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(0, -h + 8);
  ctx.quadraticCurveTo(4, -h - 12, 14, -h - 16);
  ctx.stroke();
  ctx.fillStyle = f.def.accent;
  ctx.beginPath();
  ctx.ellipse(-8, -h - 4, 12, 5, -0.5, 0, Math.PI * 2);
  ctx.fill();

  // Face: angry eyes and a grin.
  const faceY = -h * 0.74;
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.ellipse(-9, faceY, 6, 8, 0, 0, Math.PI * 2);
  ctx.ellipse(9, faceY, 6, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1c0f0a';
  ctx.beginPath();
  ctx.arc(-8 + f.facing * 2, faceY + 1, 3, 0, Math.PI * 2);
  ctx.arc(10 + f.facing * 2, faceY + 1, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#1c0f0a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-15, faceY - 11);
  ctx.lineTo(-3, faceY - 7);
  ctx.moveTo(15, faceY - 11);
  ctx.lineTo(3, faceY - 7);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, faceY + 12, 9, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();

  drawLimbs(ctx, f, -h * 0.55, -30);
}

/** Sundae: a round blue scoop on a cone, with a cherry on top. */
function drawFrosty(ctx, f, time) {
  const h = f.def.height;
  const squash = f.crouching ? 0.72 : 1;
  ctx.scale(1, squash);

  // Stubby legs and shoes.
  const step = f.state === 'walk' ? Math.sin(f.walkPhase) * 6 : 0;
  ctx.strokeStyle = '#7a5a34';
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-10, -26);
  ctx.lineTo(-13 + step, -4);
  ctx.moveTo(10, -26);
  ctx.lineTo(13 - step, -4);
  ctx.stroke();
  ctx.fillStyle = '#3a2a1a';
  ctx.beginPath();
  ctx.ellipse(-13 + step, -3, 10, 5, 0, 0, Math.PI * 2);
  ctx.ellipse(13 - step, -3, 10, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  // The cone.
  ctx.fillStyle = '#d9a05b';
  ctx.beginPath();
  ctx.moveTo(-30, -h + 62);
  ctx.lineTo(30, -h + 62);
  ctx.lineTo(0, -6);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(122, 74, 32, 0.7)';
  ctx.lineWidth = 2;
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(i * 12 - 18, -h + 62);
    ctx.lineTo(i * 6, -8);
    ctx.stroke();
  }

  // The scoop.
  const grad = ctx.createRadialGradient(-12, -h + 22, 6, 0, -h + 34, 40);
  grad.addColorStop(0, f.def.light);
  grad.addColorStop(0.6, f.def.color);
  grad.addColorStop(1, f.def.dark);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, -h + 34, 38, 0, Math.PI * 2);
  ctx.fill();

  // Sprinkles.
  ctx.fillStyle = '#ffd166';
  ctx.fillRect(-20, -h + 22, 7, 3);
  ctx.fillStyle = '#e23b6e';
  ctx.fillRect(8, -h + 12, 7, 3);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(-4, -h + 38, 7, 3);
  ctx.fillStyle = '#2fae4e';
  ctx.fillRect(16, -h + 30, 7, 3);

  // Cherry on top.
  ctx.fillStyle = '#d6202e';
  ctx.beginPath();
  ctx.arc(0, -h - 2, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#2fae4e';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(0, -h - 8);
  ctx.quadraticCurveTo(6, -h - 16, 12, -h - 14);
  ctx.stroke();

  // Face on the scoop: cool half-lidded eyes and a smirk.
  const faceY = -h + 30;
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.ellipse(-12, faceY, 6, 5, 0, 0, Math.PI * 2);
  ctx.ellipse(12, faceY, 6, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#12283a';
  ctx.beginPath();
  ctx.arc(-11 + f.facing * 2, faceY + 1, 2.8, 0, Math.PI * 2);
  ctx.arc(13 + f.facing * 2, faceY + 1, 2.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#12283a';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(-16, faceY - 8);
  ctx.lineTo(-7, faceY - 8);
  ctx.moveTo(7, faceY - 8);
  ctx.lineTo(16, faceY - 8);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-4, faceY + 14);
  ctx.quadraticCurveTo(6, faceY + 18, 12, faceY + 12);
  ctx.stroke();

  drawLimbs(ctx, f, -h * 0.55, -24);
}

/**
 * Arms for either fighter, posed by state. Front arm reaches toward
 * the facing direction during attacks; blocking crosses both arms.
 */
function drawLimbs(ctx, f, shoulderY, hipY) {
  const dir = f.facing;
  const armColor = f.def.id === 'chili' ? f.def.dark : f.def.color;
  ctx.strokeStyle = armColor;
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';

  let frontReach = 14;
  let frontLift = 0;
  let backReach = -12;
  if (f.state === 'attack' && f.move) {
    const m = MOVE_TABLE[f.move];
    const p = f.moveT / (m.startup + m.active + m.recovery);
    const wind = f.moveT < m.startup ? f.moveT / m.startup : 1;
    const active = f.moveT >= m.startup && f.moveT < m.startup + m.active;
    const ext = active ? 1 : wind * 0.4;
    if (f.move === 'jab') {
      frontReach = 14 + ext * 52;
      frontLift = -6;
    } else if (f.move === 'kick' || f.move === 'airkick') {
      // The kick is a leg: draw it in the leg pass below.
      frontReach = 14;
    } else if (f.move === 'sweep') {
      frontReach = 14;
    } else if (f.move === 'special') {
      frontReach = 14 + ext * 34;
      frontLift = -14;
    }
    void p;
  }

  // Back arm.
  ctx.beginPath();
  ctx.moveTo(-dir * 8, shoulderY);
  ctx.lineTo(-dir * 8 + backReach, shoulderY + 16);
  ctx.stroke();

  // Front arm.
  ctx.beginPath();
  ctx.moveTo(dir * 8, shoulderY);
  if (f.blocking) {
    ctx.lineTo(dir * 22, shoulderY + 4);
    ctx.lineTo(dir * 10, shoulderY + 22);
  } else if (f.state === 'win') {
    ctx.lineTo(dir * 16, shoulderY - 34);
  } else {
    ctx.lineTo(dir * 8 + dir * frontReach, shoulderY + 10 + frontLift);
  }
  ctx.stroke();

  // Fists.
  ctx.fillStyle = armColor;
  ctx.beginPath();
  ctx.arc(dir * 8 + dir * frontReach, shoulderY + 10 + frontLift, 5, 0, Math.PI * 2);
  ctx.fill();

  // Kicking leg, extended during kick / sweep / air kick.
  if (f.state === 'attack' && (f.move === 'kick' || f.move === 'sweep' || f.move === 'airkick')) {
    const m = MOVE_TABLE[f.move];
    const active = f.moveT >= m.startup && f.moveT < m.startup + m.active;
    const ext = active ? 1 : 0.35;
    const legLen = 16 + ext * (m.reach * 0.72);
    const legY = f.move === 'sweep' ? -12 : f.move === 'airkick' ? 6 : -22;
    ctx.strokeStyle = f.def.dark;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(dir * 6, hipY);
    ctx.lineTo(dir * (6 + legLen), hipY + legY);
    ctx.stroke();
    ctx.fillStyle = '#3a2a1a';
    ctx.beginPath();
    ctx.ellipse(dir * (6 + legLen), hipY + legY, 9, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Block shield shimmer.
  if (f.blocking) {
    ctx.strokeStyle = 'rgba(160, 220, 255, 0.85)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(dir * 30, shoulderY + 12, 30, -1.1, 1.1);
    ctx.stroke();
  }

  // Hit stars.
  if (f.state === 'hit') {
    ctx.fillStyle = '#ffd166';
    for (let i = 0; i < 3; i++) {
      const a = (f.stateT * 0.25) + (i * 2.1);
      const sx = Math.cos(a) * 26;
      const sy = -f.def.height - 6 + Math.sin(a) * 8;
      drawStar(ctx, sx, sy, 6);
    }
  }
}

function drawStar(ctx, x, y, r) {
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const rr = i % 2 === 0 ? r : r * 0.45;
    const px = x + Math.cos(a) * rr;
    const py = y + Math.sin(a) * rr;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}

/** A knocked-out fighter, lying flat with X eyes. */
function drawDownFighter(ctx, f) {
  ctx.rotate(f.facing * 0.06);
  ctx.fillStyle = f.def.color;
  ctx.beginPath();
  ctx.ellipse(0, -14, f.def.width * 0.95, 16, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = f.def.dark;
  ctx.beginPath();
  ctx.ellipse(f.facing * f.def.width * 0.85, -16, 13, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  // X eyes on the head end.
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 2.5;
  const ex = f.facing * f.def.width * 0.85;
  const ey = -18;
  ctx.beginPath();
  ctx.moveTo(ex - 4, ey - 4);
  ctx.lineTo(ex + 4, ey + 4);
  ctx.moveTo(ex + 4, ey - 4);
  ctx.lineTo(ex - 4, ey + 4);
  ctx.stroke();
}

/* -------------------------------------------------------------- projectiles */

function drawProjectiles(ctx, match) {
  for (const p of match.projectiles) {
    ctx.save();
    ctx.shadowColor = p.glow;
    ctx.shadowBlur = 18;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(p.x - 3, p.y - 3, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

/* ----------------------------------------------------------------- effects */

function drawEffects(ctx, match) {
  for (const e of match.effects) {
    const t = e.life / e.maxLife;
    if (e.type === 'spark') {
      ctx.save();
      ctx.globalAlpha = Math.min(1, t * 1.6);
      ctx.strokeStyle = e.heavy ? '#ffdf3d' : '#ffe9a8';
      ctx.lineWidth = e.heavy ? 5 : 3;
      const r = (e.heavy ? 30 : 20) * (1.4 - t * 0.4);
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4 + 0.4;
        ctx.beginPath();
        ctx.moveTo(e.x + Math.cos(a) * r * 0.3, e.y + Math.sin(a) * r * 0.3);
        ctx.lineTo(e.x + Math.cos(a) * r, e.y + Math.sin(a) * r);
        ctx.stroke();
      }
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(e.x, e.y, 7 * t + 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (e.type === 'block') {
      ctx.save();
      ctx.globalAlpha = t;
      ctx.strokeStyle = '#a8dcff';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(e.x, e.y, 22 + (1 - t) * 10, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    } else if (e.type === 'dust') {
      ctx.save();
      ctx.globalAlpha = t * 0.5;
      ctx.fillStyle = '#d8cbb6';
      ctx.beginPath();
      ctx.arc(e.x, e.y - 4, 12 * (1.6 - t), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (e.type === 'trail') {
      ctx.save();
      ctx.globalAlpha = t * 0.7;
      ctx.fillStyle = e.color;
      ctx.beginPath();
      ctx.arc(e.x, e.y, 6 * t + 1, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (e.type === 'text') {
      ctx.save();
      ctx.globalAlpha = Math.min(1, t * 2);
      ctx.font = 'bold 20px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#1c0f0a';
      ctx.strokeText(e.text, e.x, e.y - (1 - t) * 26);
      ctx.fillStyle = '#ffd166';
      ctx.fillText(e.text, e.x, e.y - (1 - t) * 26);
      ctx.restore();
    }
  }
}

/* --------------------------------------------------------------------- HUD */

function healthBar(ctx, x, y, w, h, frac, flip) {
  ctx.save();
  ctx.fillStyle = 'rgba(12, 8, 20, 0.85)';
  ctx.beginPath();
  roundRect(ctx, x, y, w, h, 6);
  ctx.fill();
  ctx.strokeStyle = '#f5ead9';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  const inner = 3;
  const iw = w - inner * 2;
  const ih = h - inner * 2;
  const fw = Math.max(0, iw * frac);
  const grad = ctx.createLinearGradient(x, y, x + w, y);
  grad.addColorStop(0, '#7ee787');
  grad.addColorStop(0.55, '#ffd166');
  grad.addColorStop(1, '#e23b2e');
  ctx.fillStyle = grad;
  ctx.beginPath();
  if (flip) {
    roundRect(ctx, x + inner + (iw - fw), y + inner, fw, ih, 4);
  } else {
    roundRect(ctx, x + inner, y + inner, fw, ih, 4);
  }
  ctx.fill();
  ctx.restore();
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawHud(ctx, match) {
  const [a, b] = match.fighters;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';

  // Names.
  ctx.font = 'bold 17px "Trebuchet MS", sans-serif';
  ctx.fillStyle = a.def.light;
  ctx.fillText(a.def.short, 30, 26);
  ctx.textAlign = 'right';
  ctx.fillStyle = b.def.light;
  ctx.fillText(b.def.short, 930, 26);
  ctx.textAlign = 'left';

  // Health bars.
  healthBar(ctx, 30, 34, 400, 24, a.hp / 100, false);
  healthBar(ctx, 530, 34, 400, 24, b.hp / 100, true);

  // Round pips.
  for (let i = 0; i < 2; i++) {
    ctx.fillStyle = i < a.rounds ? '#ffd166' : 'rgba(245, 234, 217, 0.25)';
    ctx.beginPath();
    ctx.arc(40 + i * 22, 72, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = i < b.rounds ? '#ffd166' : 'rgba(245, 234, 217, 0.25)';
    ctx.beginPath();
    ctx.arc(920 - i * 22, 72, 7, 0, Math.PI * 2);
    ctx.fill();
  }

  // Timer.
  ctx.fillStyle = 'rgba(12, 8, 20, 0.9)';
  ctx.beginPath();
  ctx.arc(480, 46, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 26px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(Math.ceil(match.timer / 60)), 480, 55);
  ctx.textAlign = 'left';

  // Meter bars.
  drawMeter(ctx, 30, 508, a, false);
  drawMeter(ctx, 730, 508, b, true);
}

function drawMeter(ctx, x, y, f, flip) {
  ctx.font = 'bold 12px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#f5ead9';
  ctx.fillText(f.def.id === 'chili' ? 'SPICE' : 'CHILL', x, y - 6);
  ctx.fillStyle = 'rgba(12, 8, 20, 0.85)';
  ctx.beginPath();
  roundRect(ctx, x, y, 200, 12, 6);
  ctx.fill();
  const ready = f.meter >= 50;
  ctx.fillStyle = ready ? f.def.specialGlow : f.def.specialColor;
  ctx.beginPath();
  roundRect(ctx, x + 2, y + 2, Math.max(0, 196 * (f.meter / 100)), 8, 4);
  ctx.fill();
  if (ready) {
    // The right-hand meter's label goes to its left, so it never runs off the canvas.
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 12px "Trebuchet MS", sans-serif';
    if (flip) {
      ctx.textAlign = 'right';
      ctx.fillText(`${f.def.specialName.toUpperCase()} READY`, x - 8, y + 11);
      ctx.textAlign = 'left';
    } else {
      ctx.fillText(`${f.def.specialName.toUpperCase()} READY`, x + 208, y + 11);
    }
  }
}

/* ----------------------------------------------------------------- banners */

function drawBanner(ctx, match) {
  if (!match.banner) return;
  const show = match.phase === 'intro' || match.phase === 'fight' || match.phase === 'roundEnd';
  if (!show) return;
  const scale = match.phase === 'intro'
    ? Math.min(1, match.phaseT / 12)
    : 1;
  ctx.save();
  ctx.translate(480, 240);
  ctx.scale(scale, scale);
  ctx.textAlign = 'center';
  ctx.font = '900 84px "Trebuchet MS", sans-serif';
  ctx.lineWidth = 12;
  ctx.strokeStyle = '#1c0f0a';
  ctx.strokeText(match.banner, 0, 0);
  ctx.fillStyle = match.banner === 'K.O.!' ? '#ff3b2e' : '#ffd166';
  ctx.fillText(match.banner, 0, 0);
  if (match.bannerSub) {
    ctx.font = 'bold 20px "Trebuchet MS", sans-serif';
    ctx.lineWidth = 6;
    ctx.strokeText(match.bannerSub, 0, 40);
    ctx.fillStyle = '#fff';
    ctx.fillText(match.bannerSub, 0, 40);
  }
  ctx.restore();
  ctx.textAlign = 'left';
}

function drawMatchEnd(ctx, match) {
  ctx.save();
  ctx.fillStyle = 'rgba(12, 8, 20, 0.55)';
  ctx.fillRect(0, 0, STAGE.width, STAGE.height);
  ctx.textAlign = 'center';
  ctx.font = '900 72px "Trebuchet MS", sans-serif';
  ctx.lineWidth = 12;
  ctx.strokeStyle = '#1c0f0a';
  ctx.strokeText(match.banner, 480, 230);
  ctx.fillStyle = '#ffd166';
  ctx.fillText(match.banner, 480, 230);
  ctx.font = 'bold 22px "Trebuchet MS", sans-serif';
  ctx.lineWidth = 6;
  ctx.strokeText(match.bannerSub, 480, 272);
  ctx.fillStyle = '#fff';
  ctx.fillText(match.bannerSub, 480, 272);
  ctx.restore();
  ctx.textAlign = 'left';
}

/* ------------------------------------------------------------------- title */

function drawTitle(ctx, match, time) {
  const [a, b] = match.fighters;
  // The two fighters pose on the stage, out at the edges so the centred
  // title text never crosses them.
  const poseA = { ...a, x: 168, y: STAGE.ground, state: 'idle', facing: 1 };
  const poseB = { ...b, x: 792, y: STAGE.ground, state: 'idle', facing: -1 };
  drawFighter(ctx, poseA, time);
  drawFighter(ctx, poseB, time);

  ctx.save();
  ctx.textAlign = 'center';
  // Logo.
  ctx.font = '900 92px "Trebuchet MS", sans-serif';
  ctx.lineWidth = 14;
  ctx.strokeStyle = '#1c0f0a';
  ctx.strokeText('SNACK CLASH', 480, 150);
  const logoGrad = ctx.createLinearGradient(180, 80, 780, 150);
  logoGrad.addColorStop(0, '#ff6a3d');
  logoGrad.addColorStop(0.5, '#ffd166');
  logoGrad.addColorStop(1, '#3aa7e0');
  ctx.fillStyle = logoGrad;
  ctx.fillText('SNACK CLASH', 480, 150);

  ctx.font = 'bold 24px "Trebuchet MS", sans-serif';
  ctx.lineWidth = 6;
  ctx.strokeText('Pepper Jack  vs  Sundae', 480, 192);
  ctx.fillStyle = '#fff';
  ctx.fillText('Pepper Jack  vs  Sundae', 480, 192);

  // Start prompt, blinking.
  if (Math.floor(time / 30) % 2 === 0) {
    ctx.font = 'bold 26px "Trebuchet MS", sans-serif';
    ctx.lineWidth = 6;
    ctx.strokeText('PRESS ENTER OR CLICK TO FIGHT', 480, 330);
    ctx.fillStyle = '#ffd166';
    ctx.fillText('PRESS ENTER OR CLICK TO FIGHT', 480, 330);
  }

  ctx.font = '16px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#f5ead9';
  ctx.fillText('Best of 3 rounds  •  60 seconds a round  •  First to 2 rounds wins', 480, 366);
  ctx.fillText('P1: A D move, W jump, S crouch-block, F jab, G kick, H Spice Burst', 480, 392);
  ctx.fillText('P2: arrows move, K jab, L kick, / Snowball — or let the CPU play P2', 480, 416);
  ctx.restore();
  ctx.textAlign = 'left';
}
