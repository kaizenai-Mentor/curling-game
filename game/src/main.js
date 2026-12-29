// Hammer & House — match flow, input, sweeping and turn order.
// You skip the red stones against the rival gold skip over 4 ends,
// 6 stones each per end. The hammer (last stone) passes to the team
// that did not score; a blank end keeps the hammer where it is.
import { W, H, HACK, HOUSE, STONES_PER_END, ENDS, clamp } from './config.js';
import { makeStone, stepStones, predictPath, speedOf } from './physics.js';
import { planAiShot, scoreEnd } from './ai.js';
import { drawSheet, drawStone, drawBrush, drawScoreboard, drawStonesLeft, drawPower, overlay } from './render.js';
import { ensureAudio, startRumble, stopRumble, clack, swish, chime, toggleMute } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const shotMode = params.get('shot');

const state = {
  phase: 'menu',           // menu | aim | charge | sliding | aiWait | endSummary | matchEnd
  end: 1,
  hammer: 0,               // team with last stone this end
  turnTeam: 1,
  stones: [],
  stonesLeft: [STONES_PER_END, STONES_PER_END],
  scores: [Array(ENDS).fill(null), Array(ENDS).fill(null)],
  totals: [0, 0],
  aimAngle: 0,
  turn: 1,
  power01: 0,
  chargeDir: 1,
  active: null,
  message: 'Click to start the match.',
  callout: '',
  calloutT: 0,
  waitT: 0,
  lastEnd: null,
  mouse: { x: HOUSE.x, y: HOUSE.y, down: false, moved: 0 },
  brush: { trail: [], angle: 0 },
  sweeping: false,
  keys: {},
  time: 0,
};

function resetMatch() {
  state.end = 1;
  state.hammer = Math.random() < 0.5 ? 0 : 1;
  state.scores = [Array(ENDS).fill(null), Array(ENDS).fill(null)];
  state.totals = [0, 0];
  startEnd();
}

function startEnd() {
  state.stones = [];
  state.stonesLeft = [STONES_PER_END, STONES_PER_END];
  state.turnTeam = 1 - state.hammer;   // hammer throws last
  state.active = null;
  state.brush.trail = [];
  nextTurn();
}

function nextTurn() {
  if (state.stonesLeft[0] === 0 && state.stonesLeft[1] === 0) return finishEnd();
  if (state.stonesLeft[state.turnTeam] === 0) state.turnTeam = 1 - state.turnTeam;
  const mine = state.turnTeam === 0;
  state.phase = mine ? 'aim' : 'aiWait';
  state.waitT = mine ? 0 : 1.15;
  state.power01 = 0;
  state.message = mine
    ? `End ${state.end} — your stone. Aim with the mouse, Q/E sets curl, hold and release to throw.`
    : `End ${state.end} — rival skip is reading the house…`;
}

function throwStone(team, angle, power, turn) {
  const s = makeStone(team, HACK.x, HACK.y);
  s.vx = Math.cos(angle) * power;
  s.vy = Math.sin(angle) * power;
  s.turn = turn;
  s.thrown = true;
  state.stones.push(s);
  state.stonesLeft[team]--;
  state.active = s;
  state.phase = 'sliding';
  state.brush.trail = [];
  startRumble();
  state.message = team === 0
    ? 'Sweep! Scrub ahead of the stone to carry it home.'
    : 'Rival stone away…';
}

function finishEnd() {
  const result = scoreEnd(state.stones);
  state.lastEnd = result;
  for (let ti = 0; ti < 2; ti++) {
    const pts = result.team === ti ? result.points : 0;
    state.scores[ti][state.end - 1] = pts;
    state.totals[ti] += pts;
  }
  if (result.team >= 0) state.hammer = 1 - result.team;  // scorer loses hammer
  state.phase = 'endSummary';
  stopRumble();
  chime(result.team === 0);
  state.message = result.team < 0
    ? 'Blank end — hammer stays put.'
    : `${result.team === 0 ? 'You score' : 'Rival scores'} ${result.points}.`;
}

function afterSummary() {
  if (state.end >= ENDS) {
    state.phase = 'matchEnd';
    const [a, b] = state.totals;
    state.message = a === b ? 'Match tied. Honours even on the sheet.'
      : a > b ? 'You win the match. The house is yours.' : 'Rival takes the match. Run it back?';
    chime(a >= b);
  } else {
    state.end++;
    startEnd();
  }
}

// ---------- input ----------
function toGame(e) {
  const r = canvas.getBoundingClientRect();
  const cx = (e.touches ? e.touches[0].clientX : e.clientX);
  const cy = (e.touches ? e.touches[0].clientY : e.clientY);
  return { x: (cx - r.left) * W / r.width, y: (cy - r.top) * H / r.height };
}
canvas.addEventListener('mousemove', e => {
  const p = toGame(e);
  state.mouse.moved += Math.hypot(p.x - state.mouse.x, p.y - state.mouse.y);
  state.brush.angle = Math.atan2(p.y - state.mouse.y, p.x - state.mouse.x);
  state.mouse.x = p.x; state.mouse.y = p.y;
});
canvas.addEventListener('mousedown', e => { ensureAudio(); press(toGame(e)); });
canvas.addEventListener('touchstart', e => { ensureAudio(); const p = toGame(e); state.mouse.x = p.x; state.mouse.y = p.y; press(p); e.preventDefault(); }, { passive: false });
window.addEventListener('mouseup', release);
canvas.addEventListener('touchend', e => { release(); e.preventDefault(); }, { passive: false });
canvas.addEventListener('touchmove', e => {
  const p = toGame(e);
  state.mouse.moved += Math.hypot(p.x - state.mouse.x, p.y - state.mouse.y);
  state.mouse.x = p.x; state.mouse.y = p.y;
  e.preventDefault();
}, { passive: false });

function press(p) {
  state.mouse.down = true;
  if (state.phase === 'menu') { resetMatch(); return; }
  if (state.phase === 'endSummary') { afterSummary(); return; }
  if (state.phase === 'matchEnd') { state.phase = 'menu'; return; }
  if (state.phase === 'aim') { state.phase = 'charge'; state.power01 = 0; state.chargeDir = 1; }
}
function release() {
  if (!state.mouse.down) return;
  state.mouse.down = false;
  if (state.phase === 'charge') {
    const power = 185 + state.power01 * 385;   // draw ≈ 0.46, take-out ≈ 0.95
    throwStone(0, state.aimAngle, power, state.turn);
  }
}
window.addEventListener('keydown', e => {
  state.keys[e.key.toLowerCase()] = true;
  ensureAudio();
  if (e.key === 'q' || e.key === 'Q') state.turn = -1;
  if (e.key === 'e' || e.key === 'E') state.turn = 1;
  if (e.key === 'm' || e.key === 'M') state.message = toggleMute() ? 'Sound off.' : 'Sound on.';
  if (e.key === 'r' || e.key === 'R') { state.phase = 'menu'; stopRumble(); }
  if (e.key === ' ' && state.phase === 'menu') resetMatch();
  else if (e.key === ' ' && state.phase === 'aim') { state.phase = 'charge'; state.power01 = 0; state.chargeDir = 1; state.mouse.down = true; }
  if ([' ', 'ArrowUp', 'ArrowDown'].includes(e.key)) e.preventDefault();
});
window.addEventListener('keyup', e => {
  state.keys[e.key.toLowerCase()] = false;
  if (e.key === ' ' && state.phase === 'charge') release();
});

// ---------- update ----------
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.033, (now - last) / 1000);
  last = now;
  state.time += dt;
  update(dt);
  draw();
  requestAnimationFrame(frame);
}

function update(dt) {
  if (shotMode) return;   // frozen showcase scenes for screenshots
  if (state.calloutT > 0) state.calloutT -= dt;

  if (state.phase === 'aim' || state.phase === 'charge') {
    const m = state.mouse;
    state.aimAngle = clamp(Math.atan2(m.y - HACK.y, m.x - HACK.x), -0.30, 0.30);
    if (state.keys['arrowup']) state.aimAngle = clamp(state.aimAngle - dt * 0.25, -0.30, 0.30);
    if (state.keys['arrowdown']) state.aimAngle = clamp(state.aimAngle + dt * 0.25, -0.30, 0.30);
  }
  if (state.phase === 'charge') {
    state.power01 += state.chargeDir * dt * 0.85;
    if (state.power01 >= 1) { state.power01 = 1; state.chargeDir = -1; }
    if (state.power01 <= 0) { state.power01 = 0; state.chargeDir = 1; }
  }
  if (state.phase === 'aiWait') {
    state.waitT -= dt;
    if (state.waitT <= 0) {
      const plan = planAiShot(state.stones, 1, state.stonesLeft[1]);
      state.callout = plan.call; state.calloutT = 2.2;
      throwStone(1, plan.angle, plan.power, plan.turn);
    }
  }
  if (state.phase === 'sliding') {
    // Sweeping: scrubbing the mouse near the stone, or holding SPACE.
    const a = state.active;
    const near = a && Math.hypot(state.mouse.x - a.x, state.mouse.y - a.y) < 190;
    const scrub = state.mouse.moved > 26;
    state.sweeping = !!(a && a.team === 0 && speedOf(a) > 25 && ((near && scrub) || state.keys[' ']));
    if (state.sweeping) {
      const bx = a.x + 34, by = a.y + Math.sin(state.time * 22) * 16;
      state.brush.trail.push({ x: bx, y: by, angle: Math.sin(state.time * 22) * 0.5 });
      if (state.brush.trail.length > 26) state.brush.trail.shift();
      if (Math.random() < 0.25) swish();
    } else if (state.brush.trail.length) {
      state.brush.trail.shift();
    }
    state.mouse.moved = 0;
    const { moving, hits } = stepStones(state.stones, dt, state.sweeping, a);
    for (const h of hits) clack(h.power);
    if (!moving) {
      stopRumble();
      state.sweeping = false;
      // Hog-line rule: a stone that never reaches the hog line is removed.
      if (a && a.live && a.x < 742 && state.stones.every(s => speedOf(s) === 0)) {
        const touched = state.stones.some(s => s !== a && s.live);
        if (!touched || a.x < 700) { a.live = false; state.callout = 'Hogged! Stone removed.'; state.calloutT = 2; }
      }
      state.active = null;
      state.turnTeam = 1 - state.turnTeam;
      nextTurn();
    }
  }
}

// ---------- draw ----------
function draw() {
  drawSheet(ctx, state.time);
  // Aim guide: predicted curling path at draw weight
  if (state.phase === 'aim' || state.phase === 'charge') {
    const power = state.phase === 'charge' ? 185 + state.power01 * 385 : 322;
    const pts = predictPath(state.aimAngle, power, state.turn);
    ctx.fillStyle = 'rgba(18,58,94,.75)';
    pts.forEach((p, i) => {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.end ? 7 : 3.4, 0, 7);
      ctx.fillStyle = p.end ? 'rgba(215,38,61,.9)' : `rgba(18,58,94,${0.35 + i / pts.length * 0.5})`;
      ctx.fill();
    });
    drawStone(ctx, { team: 0, x: HACK.x, y: HACK.y, spin: state.turn * 0.6 }, { active: true });
  }
  const counting = new Set((scoreEnd(state.stones).counting || []));
  for (const s of state.stones) {
    if (s.live) drawStone(ctx, s, { counting: counting.has(s) && state.phase !== 'sliding', active: s === state.active });
  }
  drawBrush(ctx, state.brush);
  drawScoreboard(ctx, state);
  drawStonesLeft(ctx, state);
  if (state.phase === 'aim' || state.phase === 'charge') drawPower(ctx, state.power01, state.turn);

  if (state.callout && state.calloutT > 0) {
    ctx.textAlign = 'center';
    ctx.font = '900 40px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(8,30,52,.85)';
    const w = ctx.measureText(state.callout).width + 56;
    ctx.beginPath(); ctx.roundRect(W / 2 - w / 2, 556, w, 62, 16); ctx.fill();
    ctx.fillStyle = '#ffd23f';
    ctx.fillText(state.callout, W / 2, 599);
  }

  if (state.phase === 'menu') {
    overlay(ctx, 'HAMMER & HOUSE', [
      'Four ends. Six stones each. Last stone wins the house.',
      'Aim with the mouse. Q / E sets the curl.',
      'Hold to set the weight, release to throw — then sweep!',
      'Scrub the brush ahead of your stone to carry it home.',
      '',
      'CLICK TO PLAY',
    ]);
  } else if (state.phase === 'endSummary') {
    const r = state.lastEnd;
    overlay(ctx, `END ${state.end} DONE`, [
      r.team < 0 ? 'Blank end. Nobody scores.' :
        `${r.team === 0 ? 'You score' : 'Rival scores'} ${r.points} point${r.points === 1 ? '' : 's'}.`,
      `Score:  RED ${state.totals[0]}  —  ${state.totals[1]} GOLD`,
      state.end >= ENDS ? 'Click for the final result.' : `Hammer to ${state.hammer === 0 ? 'RED (you)' : 'GOLD (rival)'} next end. Click to continue.`,
    ], r.team === 0 ? '#37b24d' : '#ffd23f');
  } else if (state.phase === 'matchEnd') {
    const [a, b] = state.totals;
    overlay(ctx, a === b ? 'MATCH TIED' : a > b ? 'YOU WIN!' : 'RIVAL WINS', [
      `Final score:  RED ${a}  —  ${b} GOLD`,
      a > b ? 'Draws, take-outs and one brave sweep. The house is yours.' :
        'The sheet remembers every stone. Run it back.',
      '',
      'CLICK TO PLAY AGAIN',
    ], a >= b ? '#37b24d' : '#d7263d');
  }
}

// ---------- screenshot showcase scenes (?shot=cover|play|sweep|end) ----------
function setupShot(name) {
  state.end = 3;
  state.hammer = 0;
  state.scores = [[2, 0, null, null], [0, 1, null, null]];
  state.totals = [2, 1];
  state.stonesLeft = [3, 3];
  const put = (team, x, y, spin) => {
    const s = makeStone(team, x, y); s.spin = spin; s.thrown = true;
    state.stones.push(s); return s;
  };
  if (name === 'cover') {
    state.phase = 'aim'; state.aimAngle = -0.03; state.turn = 1;
    for (let i = 0; i < 18; i++) state.brush.trail.push({ x: 560 + i * 8, y: 420 + Math.sin(i * 0.8) * 14, angle: Math.sin(i * 0.8) * 0.5 });
    put(0, HOUSE.x - 18, HOUSE.y - 26, 0.7);
    put(1, HOUSE.x + 44, HOUSE.y + 30, 2.1);
    put(0, HOUSE.x - 96, HOUSE.y + 52, 1.4);
    put(1, HOUSE.x - 168, HOUSE.y - 74, 0.3);
    put(0, HOUSE.x + 8, HOUSE.y + 88, 2.8);
    state.message = 'End 3 — hammer with RED. Two counting, one to come.';
  } else if (name === 'play') {
    state.phase = 'aim';
    state.aimAngle = -0.045; state.turn = 1; state.power01 = 0.46;
    put(1, HOUSE.x - 30, HOUSE.y + 18, 1.9);
    put(0, HOUSE.x - 150, HOUSE.y - 58, 0.5);
    put(1, HOUSE.x + 62, HOUSE.y - 44, 2.6);
    state.message = 'End 3 — your stone. Aim with the mouse, Q/E sets curl, hold and release to throw.';
  } else if (name === 'sweep') {
    state.phase = 'sliding';
    const active = put(0, 640, 372, 1.2);
    active.vx = 240; state.active = active;
    put(1, HOUSE.x - 24, HOUSE.y + 34, 2.2);
    put(0, HOUSE.x - 88, HOUSE.y - 66, 0.9);
    put(1, HOUSE.x + 58, HOUSE.y - 20, 1.6);
    for (let i = 0; i < 24; i++) {
      state.brush.trail.push({ x: 500 + i * 7.5, y: 386 + Math.sin(i * 0.85) * 17, angle: Math.sin(i * 0.85) * 0.5 });
    }
    state.callout = 'SWEEP! SWEEP!'; state.calloutT = 99;
    state.message = 'Sweep! Scrub ahead of the stone to carry it home.';
  } else if (name === 'end') {
    state.phase = 'endSummary';
    state.end = 3;
    state.scores = [[2, 0, 3, null], [0, 1, 0, null]];
    state.totals = [5, 1];
    state.stonesLeft = [0, 0];
    put(0, HOUSE.x - 12, HOUSE.y - 16, 0.7);
    put(0, HOUSE.x + 38, HOUSE.y + 40, 1.8);
    put(0, HOUSE.x - 70, HOUSE.y + 58, 2.5);
    put(1, HOUSE.x + 96, HOUSE.y - 62, 0.4);
    state.lastEnd = scoreEnd(state.stones);
    state.message = 'You score 3.';
  }
}
if (shotMode) setupShot(shotMode);
requestAnimationFrame(frame);
