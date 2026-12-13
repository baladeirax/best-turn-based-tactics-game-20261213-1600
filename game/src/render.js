// Canvas rendering: terrain first, translucent overlays that never
// hide the board, then units as distinct class silhouettes with
// banners, HP bars and floating combat feedback.
import { COLS, ROWS, TILE, terrainGlyph } from "./terrain.js";
import { CLASSES } from "./units.js";

const ALLY = { main: "#2fa8a0", dark: "#17655e", trim: "#ffd98a", cloth: "#e8f6f2" };
const ENEMY = { main: "#c0453a", dark: "#7c2620", trim: "#ffb08a", cloth: "#3a2b33" };

function tileXY(x, y) {
  return [x * TILE, y * TILE];
}

function drawTerrain(ctx, time) {
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      const [px, py] = tileXY(x, y);
      const glyph = terrainGlyph(x, y);
      const checker = (x + y) % 2 === 0;
      if (glyph === "~") {
        const grad = ctx.createLinearGradient(px, py, px, py + TILE);
        grad.addColorStop(0, "#1d7d9e");
        grad.addColorStop(1, "#145a78");
        ctx.fillStyle = grad;
        ctx.fillRect(px, py, TILE, TILE);
        ctx.strokeStyle = "rgba(190,240,255,.55)";
        ctx.lineWidth = 2;
        for (let i = 0; i < 2; i++) {
          const wy = py + 18 + i * 26 + Math.sin(time / 700 + x + i * 2) * 2;
          ctx.beginPath();
          ctx.arc(px + 18, wy, 9, Math.PI * 0.15, Math.PI * 0.85);
          ctx.arc(px + 42, wy, 9, Math.PI * 0.15, Math.PI * 0.85);
          ctx.stroke();
        }
        continue;
      }
      ctx.fillStyle = glyph === "H" || glyph === "S"
        ? (checker ? "#c8ab68" : "#bfa05f")
        : glyph === "F"
          ? (checker ? "#3d7a4b" : "#377146")
          : (checker ? "#7fae62" : "#76a45b");
      ctx.fillRect(px, py, TILE, TILE);
      if (glyph === "F") drawPines(ctx, px, py, x, y);
      if (glyph === "H") drawHill(ctx, px, py);
      if (glyph === "S") drawShrine(ctx, px, py);
      if (glyph === "#") drawRuin(ctx, px, py);
      if (glyph === "." && x === 7) drawCauseway(ctx, px, py);
    }
  }
  ctx.strokeStyle = "rgba(20,40,30,.35)";
  ctx.lineWidth = 1;
  for (let x = 0; x <= COLS; x++) {
    ctx.beginPath(); ctx.moveTo(x * TILE, 0); ctx.lineTo(x * TILE, ROWS * TILE); ctx.stroke();
  }
  for (let y = 0; y <= ROWS; y++) {
    ctx.beginPath(); ctx.moveTo(0, y * TILE); ctx.lineTo(COLS * TILE, y * TILE); ctx.stroke();
  }
}

function drawPines(ctx, px, py, gx, gy) {
  const spots = [[18, 40], [34, 24], [48, 44]];
  for (const [ox, oy] of spots) {
    const sway = ((gx * 7 + gy * 13 + ox) % 5) - 2;
    ctx.fillStyle = "#5a3d22";
    ctx.fillRect(px + ox - 2, py + oy + 8, 5, 9);
    ctx.fillStyle = "#1e5233";
    ctx.beginPath();
    ctx.moveTo(px + ox + sway, py + oy - 20);
    ctx.lineTo(px + ox - 12, py + oy + 10);
    ctx.lineTo(px + ox + 12, py + oy + 10);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#2a6b42";
    ctx.beginPath();
    ctx.moveTo(px + ox + sway, py + oy - 12);
    ctx.lineTo(px + ox - 9, py + oy + 6);
    ctx.lineTo(px + ox + 9, py + oy + 6);
    ctx.closePath(); ctx.fill();
  }
}

function drawHill(ctx, px, py) {
  ctx.fillStyle = "rgba(122,84,32,.5)";
  ctx.beginPath();
  ctx.moveTo(px + 6, py + 54); ctx.lineTo(px + 32, py + 16); ctx.lineTo(px + 59, py + 54);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "#ffe9b8"; ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(px + 24, py + 30); ctx.lineTo(px + 32, py + 20); ctx.lineTo(px + 41, py + 30);
  ctx.stroke();
  ctx.fillStyle = "#5c4214";
  ctx.font = "bold 11px Georgia";
  ctx.fillText("▲ HIGH", px + 14, py + 62);
}

function drawShrine(ctx, px, py) {
  drawHill(ctx, px, py);
  ctx.fillStyle = "#e8e2d2";
  ctx.fillRect(px + 24, py + 18, 5, 26);
  ctx.fillRect(px + 38, py + 18, 5, 26);
  ctx.fillStyle = "#c9a45c";
  ctx.fillRect(px + 19, py + 12, 29, 7);
  ctx.beginPath(); ctx.arc(px + 33, py + 30, 6, 0, Math.PI * 2);
  ctx.fillStyle = "#7fd8cf"; ctx.fill();
}

function drawRuin(ctx, px, py) {
  ctx.fillStyle = "#6d6a72";
  ctx.fillRect(px + 8, py + 14, 49, 44);
  ctx.fillStyle = "#85828c";
  ctx.fillRect(px + 8, py + 14, 49, 10);
  ctx.fillRect(px + 14, py + 30, 16, 9);
  ctx.fillRect(px + 36, py + 42, 16, 9);
  ctx.strokeStyle = "#45424c"; ctx.lineWidth = 2;
  ctx.strokeRect(px + 8, py + 14, 49, 44);
  ctx.beginPath();
  ctx.moveTo(px + 20, py + 14); ctx.lineTo(px + 28, py + 34); ctx.lineTo(px + 22, py + 58);
  ctx.stroke();
}

function drawCauseway(ctx, px, py) {
  ctx.fillStyle = "rgba(232,220,190,.85)";
  ctx.fillRect(px + 4, py + 8, TILE - 8, TILE - 16);
  ctx.strokeStyle = "#a98f5f"; ctx.lineWidth = 2;
  ctx.strokeRect(px + 4, py + 8, TILE - 8, TILE - 16);
  ctx.beginPath(); ctx.moveTo(px + 4, py + 32); ctx.lineTo(px + TILE - 4, py + 32); ctx.stroke();
}

function drawOverlays(ctx, view) {
  // Move range: soft teal wash with a bright rim, board stays visible.
  for (const tile of view.moveTiles) {
    const [px, py] = tileXY(tile.x, tile.y);
    ctx.fillStyle = "rgba(64,200,230,.34)";
    ctx.fillRect(px + 2, py + 2, TILE - 4, TILE - 4);
    ctx.strokeStyle = "rgba(170,240,255,.9)";
    ctx.lineWidth = 2;
    ctx.strokeRect(px + 3, py + 3, TILE - 6, TILE - 6);
    ctx.fillStyle = "rgba(255,255,255,.95)";
    ctx.beginPath(); ctx.arc(px + TILE / 2, py + TILE / 2, 4, 0, Math.PI * 2); ctx.fill();
  }
  // Attack band: a whisper of red over every tile in range, then
  // bold corner brackets on the enemies who can actually be struck.
  for (const tile of view.rangeTiles || []) {
    const [px, py] = tileXY(tile.x, tile.y);
    ctx.fillStyle = "rgba(255,83,71,.13)";
    ctx.fillRect(px + 2, py + 2, TILE - 4, TILE - 4);
  }
  for (const tile of view.attackTiles) {
    const [px, py] = tileXY(tile.x, tile.y);
    ctx.strokeStyle = "#ff5347";
    ctx.lineWidth = 4;
    const c = 15;
    for (const [cx, cy, sx, sy] of [[px, py, 1, 1], [px + TILE, py, -1, 1],
      [px, py + TILE, 1, -1], [px + TILE, py + TILE, -1, -1]]) {
      ctx.beginPath();
      ctx.moveTo(cx + sx * c, cy); ctx.lineTo(cx, cy); ctx.lineTo(cx, cy + sy * c);
      ctx.stroke();
    }
  }
  // Heal targets: green crosses in the corners.
  for (const tile of view.healTiles) {
    const [px, py] = tileXY(tile.x, tile.y);
    ctx.strokeStyle = "#7be495"; ctx.lineWidth = 3;
    ctx.strokeRect(px + 5, py + 5, TILE - 10, TILE - 10);
  }
  // Aura / guard radius of the active unit.
  for (const tile of view.auraTiles) {
    const [px, py] = tileXY(tile.x, tile.y);
    ctx.fillStyle = "rgba(255,217,138,.30)";
    ctx.fillRect(px + 2, py + 2, TILE - 4, TILE - 4);
    ctx.strokeStyle = "rgba(255,217,138,.95)"; ctx.lineWidth = 2;
    ctx.setLineDash([6, 4]);
    ctx.strokeRect(px + 4, py + 4, TILE - 8, TILE - 8);
    ctx.setLineDash([]);
  }
  // Hovered path dots.
  ctx.fillStyle = "#fff3cf";
  for (const step of view.pathDots) {
    ctx.beginPath();
    ctx.arc(step.x * TILE + TILE / 2, step.y * TILE + TILE / 2, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#7a5518"; ctx.lineWidth = 2; ctx.stroke();
  }
  if (view.cursor) {
    const [px, py] = tileXY(view.cursor.x, view.cursor.y);
    ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 3;
    ctx.strokeRect(px + 2, py + 2, TILE - 4, TILE - 4);
  }
}

function drawUnit(ctx, unit, view, time) {
  const palette = unit.side === "ally" ? ALLY : ENEMY;
  const cx = unit.px + TILE / 2;
  const baseY = unit.py + TILE - 9;
  const bob = unit.id === view.activeId ? Math.sin(time / 240) * 2.5 : 0;
  const cy = baseY - 26 + bob;

  ctx.fillStyle = "rgba(0,0,0,.35)";
  ctx.beginPath(); ctx.ellipse(cx, baseY + 2, 19, 6, 0, 0, Math.PI * 2); ctx.fill();

  if (unit.id === view.activeId) {
    ctx.strokeStyle = "#ffd98a"; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.ellipse(cx, baseY + 2, 24, 8, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = "#ffd98a";
    ctx.beginPath();
    ctx.moveTo(cx - 8, unit.py + 2); ctx.lineTo(cx + 8, unit.py + 2); ctx.lineTo(cx, unit.py + 13);
    ctx.closePath(); ctx.fill();
  }
  if (unit.acted && unit.side === "ally") ctx.globalAlpha = 0.55;
  ctx.save();
  ctx.translate(cx, baseY);
  ctx.scale(1.16, 1.16);
  ctx.translate(-cx, -baseY);

  // Cloak body: a tapered silhouette every class shares, then the
  // class-defining shape on top so classes read at a glance.
  ctx.fillStyle = palette.dark;
  ctx.beginPath();
  ctx.moveTo(cx, cy - 16);
  ctx.lineTo(cx + 15, baseY);
  ctx.lineTo(cx - 15, baseY);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = palette.main;
  ctx.beginPath();
  ctx.moveTo(cx, cy - 14);
  ctx.lineTo(cx + 11, baseY - 2);
  ctx.lineTo(cx - 11, baseY - 2);
  ctx.closePath(); ctx.fill();
  // Head with hood.
  ctx.fillStyle = "#f0c8a0";
  ctx.beginPath(); ctx.arc(cx, cy - 18, 8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = palette.dark;
  ctx.beginPath(); ctx.arc(cx, cy - 20, 9, Math.PI, Math.PI * 2); ctx.fill();

  drawClassGear(ctx, unit, cx, cy, baseY, palette);
  ctx.restore();
  ctx.globalAlpha = 1;

  // Name + HP bar under the sprite.
  ctx.font = "bold 12px Georgia";
  ctx.textAlign = "center";
  ctx.fillStyle = "rgba(6,20,28,.78)";
  const label = unit.name + " " + CLASSES[unit.cls].icon;
  const w = ctx.measureText(label).width + 10;
  ctx.fillRect(cx - w / 2, unit.py + TILE - 15, w, 14);
  ctx.fillStyle = unit.side === "ally" ? "#c8fff4" : "#ffd9c9";
  ctx.fillText(label, cx, unit.py + TILE - 4);
  ctx.textAlign = "left";
  const frac = Math.max(0, unit.hp / unit.maxHp);
  ctx.fillStyle = "rgba(6,20,28,.85)";
  ctx.fillRect(unit.px + 7, unit.py + 3, TILE - 14, 7);
  ctx.fillStyle = frac > 0.45 ? "#7be495" : frac > 0.22 ? "#ffd98a" : "#ff6a55";
  ctx.fillRect(unit.px + 8, unit.py + 4, (TILE - 16) * frac, 5);
}

function drawClassGear(ctx, unit, cx, cy, baseY, palette) {
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = palette.trim;
  ctx.fillStyle = palette.trim;
  switch (unit.cls) {
    case "captain":
    case "warden": {
      // Tall banner pole with a waving pennant: the aura made visible.
      ctx.strokeStyle = "#4a3421"; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(cx + 13, baseY); ctx.lineTo(cx + 13, cy - 44); ctx.stroke();
      ctx.fillStyle = palette.main;
      ctx.beginPath();
      ctx.moveTo(cx + 13, cy - 44);
      ctx.quadraticCurveTo(cx + 30, cy - 40, cx + 31, cy - 30);
      ctx.quadraticCurveTo(cx + 22, cy - 33, cx + 13, cy - 29);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = palette.trim;
      ctx.font = "bold 13px Georgia"; ctx.fillText("⚑", cx + 16, cy - 31);
      ctx.strokeStyle = "#d8dee6"; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.moveTo(cx - 12, cy + 4); ctx.lineTo(cx - 20, cy - 16); ctx.stroke();
      break;
    }
    case "shield":
    case "brute": {
      // Tower shield / horned bulk: the widest silhouette on the board.
      ctx.fillStyle = unit.cls === "shield" ? "#8fb7d9" : "#5a3d2b";
      ctx.beginPath();
      ctx.moveTo(cx - 17, cy - 14); ctx.lineTo(cx + 17, cy - 14);
      ctx.lineTo(cx + 15, baseY - 6); ctx.lineTo(cx, baseY + 1); ctx.lineTo(cx - 15, baseY - 6);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = palette.trim; ctx.lineWidth = 3; ctx.stroke();
      ctx.fillStyle = palette.trim;
      ctx.beginPath(); ctx.arc(cx, cy + 2, 6, 0, Math.PI * 2); ctx.fill();
      if (unit.cls === "brute") {
        ctx.strokeStyle = "#e8dcc2"; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.arc(cx - 11, cy - 24, 7, Math.PI * 0.9, Math.PI * 1.7); ctx.stroke();
        ctx.beginPath(); ctx.arc(cx + 11, cy - 24, 7, Math.PI * 1.3, Math.PI * 2.1); ctx.stroke();
      }
      break;
    }
    case "archer": {
      ctx.strokeStyle = "#7a4d22"; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(cx + 13, cy - 6, 19, -Math.PI * 0.62, Math.PI * 0.62); ctx.stroke();
      ctx.strokeStyle = "#f2ead8"; ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(cx + 13 + 19 * Math.cos(-Math.PI * 0.62), cy - 6 + 19 * Math.sin(-Math.PI * 0.62));
      ctx.lineTo(cx + 13 + 19 * Math.cos(Math.PI * 0.62), cy - 6 + 19 * Math.sin(Math.PI * 0.62));
      ctx.stroke();
      ctx.strokeStyle = "#d8dee6"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(cx - 4, cy - 6); ctx.lineTo(cx + 30, cy - 6); ctx.stroke();
      ctx.fillStyle = "#d8dee6";
      ctx.beginPath();
      ctx.moveTo(cx + 36, cy - 6); ctx.lineTo(cx + 27, cy - 10); ctx.lineTo(cx + 27, cy - 2);
      ctx.closePath(); ctx.fill();
      break;
    }
    case "storm":
    case "hexer": {
      ctx.strokeStyle = "#4a3421"; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(cx + 14, baseY); ctx.lineTo(cx + 14, cy - 30); ctx.stroke();
      ctx.fillStyle = unit.cls === "storm" ? "#ffe95e" : "#c99aff";
      ctx.beginPath(); ctx.arc(cx + 14, cy - 36, 8, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = unit.cls === "storm" ? "#fff3a0" : "#e2c8ff"; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(cx + 14, cy - 36, 12, 0.4, 2.4); ctx.stroke();
      ctx.fillStyle = palette.trim;
      ctx.font = "bold 16px Georgia";
      ctx.fillText(unit.cls === "storm" ? "ϟ" : "☾", cx + 8, cy - 30);
      if (unit.cls === "hexer") {
        ctx.fillStyle = "#2e2438";
        ctx.beginPath();
        ctx.moveTo(cx, cy - 44); ctx.lineTo(cx + 13, cy - 24); ctx.lineTo(cx - 13, cy - 24);
        ctx.closePath(); ctx.fill();
      }
      break;
    }
    case "mender": {
      ctx.fillStyle = "#f6f2e4";
      ctx.fillRect(cx - 16, cy - 4, 15, 17);
      ctx.fillStyle = "#2fa86a";
      ctx.fillRect(cx - 11, cy - 1, 5, 11);
      ctx.fillRect(cx - 14, cy + 2, 11, 5);
      ctx.strokeStyle = "#7fd8cf"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(cx, cy - 2, 20, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
      break;
    }
    case "skirmisher": {
      ctx.strokeStyle = "#e8eef4"; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.moveTo(cx - 12, cy + 6); ctx.lineTo(cx - 24, cy - 8); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx + 12, cy + 6); ctx.lineTo(cx + 24, cy - 8); ctx.stroke();
      ctx.fillStyle = palette.trim;
      ctx.beginPath();
      ctx.moveTo(cx, cy - 30); ctx.lineTo(cx + 6, cy - 18); ctx.lineTo(cx - 6, cy - 18);
      ctx.closePath(); ctx.fill();
      break;
    }
    case "crossbow": {
      ctx.strokeStyle = "#7a4d22"; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(cx - 4, cy - 2); ctx.lineTo(cx + 22, cy - 2); ctx.stroke();
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(cx + 14, cy - 16); ctx.lineTo(cx + 14, cy + 12); ctx.stroke();
      ctx.strokeStyle = "#f2ead8"; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.moveTo(cx + 14, cy - 16); ctx.lineTo(cx + 2, cy - 2);
      ctx.lineTo(cx + 14, cy + 12); ctx.stroke();
      break;
    }
    default:
      break;
  }
}

function drawFloaters(ctx, floaters) {
  ctx.textAlign = "center";
  for (const floater of floaters) {
    const alpha = Math.max(0, 1 - floater.age / floater.life);
    ctx.globalAlpha = alpha;
    ctx.font = "bold " + floater.size + "px Georgia";
    ctx.lineWidth = 5;
    ctx.strokeStyle = "rgba(6,20,28,.9)";
    const y = floater.y - floater.age * 34;
    ctx.strokeText(floater.text, floater.x, y);
    ctx.fillStyle = floater.color;
    ctx.fillText(floater.text, floater.x, y);
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = "left";
}

function drawProjectiles(ctx, projectiles) {
  for (const shot of projectiles) {
    const t = Math.min(1, shot.age / shot.life);
    const x = shot.x1 + (shot.x2 - shot.x1) * t;
    const y = shot.y1 + (shot.y2 - shot.y1) * t - Math.sin(t * Math.PI) * 26;
    ctx.strokeStyle = shot.color;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(x - (shot.x2 - shot.x1) * 0.06, y - (shot.y2 - shot.y1) * 0.06 + 4);
    ctx.lineTo(x, y);
    ctx.stroke();
    ctx.fillStyle = shot.color;
    ctx.beginPath(); ctx.arc(x, y, 4, 0, Math.PI * 2); ctx.fill();
  }
}

export function renderBoard(ctx, view, time) {
  ctx.clearRect(0, 0, COLS * TILE, ROWS * TILE);
  drawTerrain(ctx, time);
  drawOverlays(ctx, view);
  const sorted = view.units.filter((u) => u.alive).slice().sort((a, b) => a.py - b.py);
  for (const unit of sorted) drawUnit(ctx, unit, view, time);
  drawProjectiles(ctx, view.projectiles);
  drawFloaters(ctx, view.floaters);
}
