// Stone physics: ice friction, curl that grows as the stone slows,
// sweeping that cuts drag, and elastic stone-on-stone collisions.
import { SHEET, STONE_R, FRICTION, MIN_SPEED, BACK_X } from './config.js';

export function makeStone(team, x, y) {
  return { team, x, y, vx: 0, vy: 0, turn: 1, spin: 0, live: true, thrown: false, swept: 0 };
}

export function speedOf(s) { return Math.hypot(s.vx, s.vy); }

// Advance every live stone one step. `sweeping` is true while the brush
// works the ice in front of the player's moving stone.
export function stepStones(stones, dt, sweeping, active) {
  let moving = false;
  for (const s of stones) {
    if (!s.live) continue;
    const sp = speedOf(s);
    if (sp <= 0) continue;
    moving = true;
    const ux = s.vx / sp, uy = s.vy / sp;
    const swept = sweeping && s === active;
    if (swept) s.swept += dt;
    // Curl: sideways drift, strongest late in the slide. Sweeping
    // straightens the line as well as carrying the stone farther.
    const curl = s.turn * 9 * Math.max(0, 1 - sp / 620) * (swept ? 0.45 : 1);
    s.vx += -uy * curl * dt;
    s.vy += ux * curl * dt;
    const drag = FRICTION * (swept ? 0.52 : 1);
    const ns = Math.max(0, sp - drag * dt);
    if (ns < MIN_SPEED && sp < 40) { s.vx = 0; s.vy = 0; }
    else { const k = ns / sp; s.vx *= k; s.vy *= k; }
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.spin += s.turn * dt * (0.6 + sp / 300);
    // Out of play: past the back line or off the sheet sides.
    if (s.x > BACK_X + STONE_R || s.y < SHEET.y - 6 || s.y > SHEET.y + SHEET.h + 6 || s.x < SHEET.x - 30) {
      s.live = false; s.vx = 0; s.vy = 0;
    }
  }
  // Collisions: equal masses, near-elastic, with a whisper of loss.
  const hits = [];
  for (let i = 0; i < stones.length; i++) {
    for (let j = i + 1; j < stones.length; j++) {
      const a = stones[i], b = stones[j];
      if (!a.live || !b.live) continue;
      const dx = b.x - a.x, dy = b.y - a.y;
      const d = Math.hypot(dx, dy);
      const min = STONE_R * 2;
      if (d === 0 || d >= min) continue;
      const nx = dx / d, ny = dy / d;
      const push = (min - d) / 2;
      a.x -= nx * push; a.y -= ny * push;
      b.x += nx * push; b.y += ny * push;
      const rel = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
      if (rel <= 0) continue;
      const imp = rel * 0.96;
      a.vx -= imp * nx; a.vy -= imp * ny;
      b.vx += imp * nx; b.vy += imp * ny;
      hits.push({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, power: rel });
      moving = true;
    }
  }
  return { moving: stones.some(s => s.live && speedOf(s) > 0), hits };
}

// Predict where a draw-weight stone finishes, for the aim guide dots.
export function predictPath(angle, power, turn) {
  const ghost = makeStone(0, 158, 398);
  ghost.turn = turn;
  ghost.vx = Math.cos(angle) * power;
  ghost.vy = Math.sin(angle) * power;
  const pts = [];
  for (let t = 0; t < 900; t++) {
    stepStones([ghost], 1 / 60, false, null);
    if (t % 14 === 0) pts.push({ x: ghost.x, y: ghost.y });
    if (speedOf(ghost) === 0 || !ghost.live) break;
  }
  pts.push({ x: ghost.x, y: ghost.y, end: true });
  return pts;
}
