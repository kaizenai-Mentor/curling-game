// All drawing: pebbled ice, the house, granite stones with handles,
// the brush trail, scoreboard with end/hammer/score, and overlays.
import { W, H, SHEET, HACK, HOUSE, HOG_X, BACK_X, STONE_R, TEAMS, ENDS } from './config.js';

// Deterministic pebble speckle so the ice looks the same every frame.
const pebbles = [];
{
  let seed = 1234567;
  const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
  for (let i = 0; i < 900; i++) pebbles.push({ x: SHEET.x + rnd() * SHEET.w, y: SHEET.y + rnd() * SHEET.h, r: 0.8 + rnd() * 1.8, a: 0.05 + rnd() * 0.13 });
}

export function drawSheet(ctx, t) {
  const g = ctx.createLinearGradient(0, SHEET.y, 0, SHEET.y + SHEET.h);
  g.addColorStop(0, '#dceef8'); g.addColorStop(0.5, '#eef7fc'); g.addColorStop(1, '#d4e8f4');
  ctx.fillStyle = '#0b2239'; ctx.fillRect(0, 0, W, H);
  // Rink boards
  ctx.fillStyle = '#123a5e';
  roundRect(ctx, SHEET.x - 16, SHEET.y - 16, SHEET.w + 32, SHEET.h + 32, 22); ctx.fill();
  ctx.fillStyle = g;
  roundRect(ctx, SHEET.x, SHEET.y, SHEET.w, SHEET.h, 14); ctx.fill();
  ctx.save();
  roundRect(ctx, SHEET.x, SHEET.y, SHEET.w, SHEET.h, 14); ctx.clip();
  for (const p of pebbles) {
    ctx.fillStyle = `rgba(90,140,180,${p.a})`;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill();
  }
  // Centre line and tee line
  ctx.strokeStyle = 'rgba(70,120,170,.35)'; ctx.lineWidth = 2;
  line(ctx, SHEET.x, HOUSE.y, SHEET.x + SHEET.w, HOUSE.y);
  line(ctx, HOUSE.x, SHEET.y, HOUSE.x, SHEET.y + SHEET.h);
  // House rings: blue, white, red, button
  const ringColors = ['#2e6fb7', '#f4f9fc', '#d7263d', '#f4f9fc'];
  HOUSE.rings.forEach((r, i) => {
    ctx.fillStyle = ringColors[i];
    ctx.beginPath(); ctx.arc(HOUSE.x, HOUSE.y, r, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(20,50,80,.25)'; ctx.lineWidth = 1.5; ctx.stroke();
  });
  ctx.fillStyle = '#123a5e';
  ctx.beginPath(); ctx.arc(HOUSE.x, HOUSE.y, 4, 0, 7); ctx.fill();
  // Hog line and back line
  ctx.strokeStyle = '#d7263d'; ctx.lineWidth = 5;
  line(ctx, HOG_X, SHEET.y + 8, HOG_X, SHEET.y + SHEET.h - 8);
  ctx.strokeStyle = 'rgba(18,58,94,.7)'; ctx.lineWidth = 4;
  line(ctx, BACK_X, SHEET.y + 8, BACK_X, SHEET.y + SHEET.h - 8);
  ctx.fillStyle = 'rgba(18,58,94,.75)';
  ctx.font = '700 15px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('HOG LINE', HOG_X, SHEET.y + 28);
  ctx.save();
  ctx.translate(BACK_X + 22, HOUSE.y); ctx.rotate(Math.PI / 2);
  ctx.fillText('BACK LINE', 0, 0); ctx.restore();
  // Hack
  ctx.fillStyle = '#123a5e';
  roundRect(ctx, HACK.x - 34, HACK.y - 26, 14, 52, 5); ctx.fill();
  ctx.fillStyle = 'rgba(18,58,94,.75)';
  ctx.fillText('HACK', HACK.x - 27, HACK.y - 38);
  // Free-guard-zone hint arc
  ctx.strokeStyle = 'rgba(46,111,183,.30)'; ctx.lineWidth = 2; ctx.setLineDash([7, 8]);
  ctx.beginPath(); ctx.arc(HOUSE.x, HOUSE.y, HOUSE.rings[0] + 92, Math.PI * 0.62, Math.PI * 1.38); ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
}

export function drawStone(ctx, s, opts = {}) {
  const team = TEAMS[s.team];
  ctx.save();
  ctx.translate(s.x, s.y);
  // Shadow and granite body
  ctx.fillStyle = 'rgba(15,45,75,.28)';
  ctx.beginPath(); ctx.ellipse(3, 5, STONE_R, STONE_R * 0.92, 0, 0, 7); ctx.fill();
  const g = ctx.createRadialGradient(-6, -7, 3, 0, 0, STONE_R + 2);
  g.addColorStop(0, '#f2f5f7'); g.addColorStop(0.55, '#c3ccd4'); g.addColorStop(1, '#7e8b96');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(0, 0, STONE_R, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(40,60,80,.55)'; ctx.lineWidth = 1.5; ctx.stroke();
  // Running band
  ctx.strokeStyle = 'rgba(255,255,255,.65)'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(0, 0, STONE_R - 4, 0, 7); ctx.stroke();
  // Handle, rotating with the stone's spin
  ctx.rotate(s.spin || 0);
  ctx.fillStyle = team.color;
  roundRect(ctx, -11, -4.5, 22, 9, 4.5); ctx.fill();
  ctx.fillStyle = team.dark;
  ctx.beginPath(); ctx.arc(0, 0, 4.2, 0, 7); ctx.fill();
  ctx.fillStyle = team.light;
  roundRect(ctx, -11, -4.5, 22, 3.4, 2); ctx.fill();
  ctx.restore();
  if (opts.counting) {
    ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(s.x, s.y, STONE_R + 6, 0, 7); ctx.stroke();
  }
  if (opts.active) {
    ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 2;
    ctx.setLineDash([5, 5]);
    ctx.beginPath(); ctx.arc(s.x, s.y, STONE_R + 9, 0, 7); ctx.stroke();
    ctx.setLineDash([]);
  }
}

// The brush: a broom head at the pointer with a fading swept trail.
export function drawBrush(ctx, brush) {
  if (!brush.trail.length) return;
  for (let i = 0; i < brush.trail.length; i++) {
    const p = brush.trail[i];
    const a = (i / brush.trail.length) * 0.55;
    ctx.fillStyle = `rgba(255,255,255,${a})`;
    ctx.beginPath(); ctx.ellipse(p.x, p.y, 26, 13, p.angle || 0, 0, 7); ctx.fill();
    ctx.strokeStyle = `rgba(120,180,225,${a + 0.08})`; ctx.lineWidth = 2;
    for (let k = -2; k <= 2; k++) {
      ctx.beginPath();
      ctx.moveTo(p.x - 20, p.y + k * 5);
      ctx.lineTo(p.x + 20, p.y + k * 5 + Math.sin(i * 0.9 + k) * 3);
      ctx.stroke();
    }
  }
  const head = brush.trail[brush.trail.length - 1];
  ctx.save();
  ctx.translate(head.x, head.y);
  ctx.rotate(brush.angle || 0);
  ctx.fillStyle = '#8a5a2b';
  roundRect(ctx, -30, -7, 60, 14, 6); ctx.fill();
  ctx.fillStyle = '#e8c877';
  for (let x = -27; x <= 27; x += 6) ctx.fillRect(x, 5, 3.5, 13);
  ctx.strokeStyle = '#5d3d1a'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(0, -6); ctx.lineTo(26, -46); ctx.stroke();
  ctx.restore();
}

export function drawScoreboard(ctx, state) {
  // Top bar: title, end, hammer, per-end score table, totals.
  ctx.fillStyle = 'rgba(8,30,52,.92)';
  roundRect(ctx, 40, 18, W - 80, 104, 16); ctx.fill();
  ctx.strokeStyle = 'rgba(255,210,63,.5)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd23f';
  ctx.font = '900 34px system-ui, sans-serif';
  ctx.fillText('HAMMER & HOUSE', 64, 62);
  ctx.fillStyle = '#cfe6f5';
  ctx.font = '600 17px system-ui, sans-serif';
  ctx.fillText('Curling — draw, take out, sweep it home', 64, 90);
  // End + hammer badges
  badge(ctx, 452, 34, 150, 40, `END ${Math.min(state.end, ENDS)} / ${ENDS}`, '#123a5e', '#fff');
  const hammerTeam = TEAMS[state.hammer];
  badge(ctx, 452, 82, 150, 32, `HAMMER: ${hammerTeam.short}`, hammerTeam.color, '#fff');
  // Score table
  const tx = 640, ty = 32, cw = 52, rh = 30;
  ctx.font = '700 15px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillStyle = '#9fc6e2';
  for (let e = 0; e < ENDS; e++) ctx.fillText(String(e + 1), tx + 92 + e * cw, ty + 16);
  ctx.fillText('TOTAL', tx + 92 + ENDS * cw + 14, ty + 16);
  TEAMS.forEach((team, ti) => {
    const y = ty + 24 + ti * (rh + 6);
    ctx.fillStyle = team.color;
    roundRect(ctx, tx, y, 78, rh, 7); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = '800 16px system-ui, sans-serif';
    ctx.fillText(team.short, tx + 39, y + 21);
    ctx.font = '700 18px system-ui, sans-serif';
    for (let e = 0; e < ENDS; e++) {
      const v = state.scores[ti][e];
      ctx.fillStyle = e === state.end - 1 ? 'rgba(255,210,63,.22)' : 'rgba(255,255,255,.08)';
      roundRect(ctx, tx + 86 + e * cw, y, cw - 8, rh, 7); ctx.fill();
      ctx.fillStyle = v == null ? 'rgba(255,255,255,.35)' : '#fff';
      ctx.fillText(v == null ? '·' : String(v), tx + 92 + e * cw + 16, y + 21);
    }
    ctx.fillStyle = '#ffd23f'; ctx.font = '900 26px system-ui, sans-serif';
    ctx.fillText(String(state.totals[ti]), tx + 92 + ENDS * cw + 14, y + 24);
  });
  // Stones remaining for the team to throw
  ctx.textAlign = 'left';
  ctx.fillStyle = '#cfe6f5'; ctx.font = '700 15px system-ui, sans-serif';
  ctx.fillText(state.message, 64, H - 26);
  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(207,230,245,.8)'; ctx.font = '600 14px system-ui, sans-serif';
  ctx.fillText('Q/E curl · SPACE sweep · M sound · R restart', W - 56, H - 26);
}

export function drawStonesLeft(ctx, state) {
  for (let ti = 0; ti < 2; ti++) {
    const left = state.stonesLeft[ti];
    for (let i = 0; i < 6; i++) {
      const x = (ti ? 1024 : 92) + i * 26, y = 135;
      ctx.save();
      ctx.translate(x, y); ctx.scale(0.52, 0.52); ctx.translate(-x, -y);
      ctx.globalAlpha = i < left ? 1 : 0.18;
      drawStone(ctx, { team: ti, x, y, spin: i * 0.7 }, {});
      ctx.restore();
      ctx.globalAlpha = 1;
    }
  }
}

export function drawPower(ctx, power01, turn) {
  const x = 106, y = 452, w = 26, h = 150;
  ctx.fillStyle = 'rgba(8,30,52,.85)';
  roundRect(ctx, x - 14, y - 44, w + 28, h + 76, 12); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.font = '800 14px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('WEIGHT', x + w / 2, y - 22);
  ctx.fillStyle = 'rgba(255,255,255,.16)';
  roundRect(ctx, x, y, w, h, 8); ctx.fill();
  const fh = h * power01;
  const g = ctx.createLinearGradient(0, y + h, 0, y);
  g.addColorStop(0, '#37b24d'); g.addColorStop(0.62, '#ffd23f'); g.addColorStop(1, '#d7263d');
  ctx.fillStyle = g;
  roundRect(ctx, x, y + h - fh, w, fh, 8); ctx.fill();
  // Draw-weight marker
  const drawY = y + h - h * 0.35;
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.5;
  line(ctx, x - 6, drawY, x + w + 6, drawY);
  ctx.fillStyle = '#fff'; ctx.font = '700 12px system-ui, sans-serif';
  ctx.fillText('DRAW', x + w / 2, drawY - 7);
  ctx.font = '800 15px system-ui, sans-serif';
  ctx.fillText(turn > 0 ? 'CURL ↷' : '↶ CURL', x + w / 2, y + h + 24);
}

export function overlay(ctx, title, lines, accent = '#ffd23f') {
  ctx.fillStyle = 'rgba(6,24,42,.72)';
  ctx.fillRect(0, 0, W, H);
  const bw = 720, bh = 120 + lines.length * 42;
  const x = (W - bw) / 2, y = (H - bh) / 2;
  ctx.fillStyle = 'rgba(10,38,64,.96)';
  roundRect(ctx, x, y, bw, bh, 22); ctx.fill();
  ctx.strokeStyle = accent; ctx.lineWidth = 3; ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = accent; ctx.font = '900 46px system-ui, sans-serif';
  ctx.fillText(title, W / 2, y + 72);
  ctx.fillStyle = '#eaf5fc'; ctx.font = '600 23px system-ui, sans-serif';
  lines.forEach((ln, i) => ctx.fillText(ln, W / 2, y + 122 + i * 42));
}

function badge(ctx, x, y, w, h, text, bg, fg) {
  ctx.fillStyle = bg; roundRect(ctx, x, y, w, h, 9); ctx.fill();
  ctx.fillStyle = fg; ctx.font = '800 16px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(text, x + w / 2, y + h / 2 + 6);
}
export function roundRect(ctx, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function line(ctx, x1, y1, x2, y2) {
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
}
