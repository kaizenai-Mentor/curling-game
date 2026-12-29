// Hammer & House — shared constants for the sheet, stones and match.
export const W = 1280;
export const H = 720;
export const SHEET = { x: 56, y: 148, w: 1168, h: 500 };
export const HACK = { x: 158, y: 398 };
export const HOUSE = { x: 1032, y: 398, rings: [122, 82, 44, 15] };
export const HOG_X = 742;
export const BACK_X = 1176;
export const STONE_R = 17;
export const STONES_PER_END = 6;
export const ENDS = 4;
export const FRICTION = 58;          // px/s^2 of ice drag
export const MIN_SPEED = 7;
export const TEAMS = [
  { name: 'YOU', short: 'RED', color: '#d7263d', dark: '#8f1426', light: '#ff8fa0' },
  { name: 'RIVAL', short: 'GOLD', color: '#f2b705', dark: '#9a7300', light: '#ffe08a' },
];
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
