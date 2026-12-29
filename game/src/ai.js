// The rival skip: reads the house, chooses draw or take-out, and
// throws with human error that shrinks as the match tightens.
import { HACK, HOUSE, STONE_R, dist } from './config.js';

export function scoreEnd(stones) {
  const inHouse = stones.filter(s => s.live && dist(s, HOUSE) <= HOUSE.rings[0] + STONE_R);
  if (!inHouse.length) return { team: -1, points: 0, counting: [] };
  inHouse.sort((a, b) => dist(a, HOUSE) - dist(b, HOUSE));
  const winner = inHouse[0].team;
  const bestOther = inHouse.find(s => s.team !== winner);
  const limit = bestOther ? dist(bestOther, HOUSE) : Infinity;
  const counting = inHouse.filter(s => s.team === winner && dist(s, HOUSE) < limit);
  return { team: winner, points: counting.length, counting };
}

// Decide the rival's shot. Returns {angle, power, turn, call}.
export function planAiShot(stones, aiTeam, stonesLeft, rng = Math.random) {
  const mine = stones.filter(s => s.live && s.team === aiTeam);
  const theirs = stones.filter(s => s.live && s.team !== aiTeam)
    .sort((a, b) => dist(a, HOUSE) - dist(b, HOUSE));
  const shot = scoreEnd(stones);
  const err = 0.010 + rng() * 0.012;               // aim wobble, radians
  const wobble = () => (rng() * 2 - 1) * err;
  const powerWobble = () => 1 + (rng() * 2 - 1) * 0.045;

  // Take-out: opponent sits shot stone and we are not counting.
  if (theirs.length && dist(theirs[0], HOUSE) < 95 && shot.team !== aiTeam && rng() < 0.8) {
    const t = theirs[0];
    const angle = Math.atan2(t.y - HACK.y, t.x - HACK.x) + wobble();
    return { angle, power: 478 * powerWobble(), turn: rng() < 0.5 ? 1 : -1, call: 'Take-out!' };
  }
  // Guard: late in the end, ahead in the house, hide the shot stone.
  if (mine.length && shot.team === aiTeam && stonesLeft <= 2 && rng() < 0.6) {
    const tx = HOUSE.x - 235, ty = HOUSE.y + (rng() * 50 - 25);
    return { angle: Math.atan2(ty - HACK.y, tx - HACK.x) + wobble(), power: 268 * powerWobble(), turn: 1, call: 'Guard up.' };
  }
  // Draw: aim at a spot in the house away from traffic, curling in.
  const side = rng() < 0.5 ? 1 : -1;
  const tx = HOUSE.x + (rng() * 46 - 30);
  const ty = HOUSE.y + side * (18 + rng() * 44);
  const turn = side > 0 ? -1 : 1;
  // Start wide of the target; curl brings the stone home.
  const aimY = ty - turn * 22;
  const angle = Math.atan2(aimY - HACK.y, tx - HACK.x) + wobble();
  const d = Math.hypot(tx - HACK.x, ty - HACK.y);
  const power = Math.sqrt(2 * 58 * d) * 1.015 * powerWobble();
  return { angle, power, turn, call: mine.length ? 'Draw to the house.' : 'Draw for shot.' };
}
