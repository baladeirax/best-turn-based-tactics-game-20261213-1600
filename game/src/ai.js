// Raider AI: each enemy scores every tile it can reach by the best
// attack it could make from there, preferring kills, wounded targets,
// forest cover and staying beside Vex's banner. No teleporting: the
// plan is a real path through the same movement rules the player uses.
import { previewAttack, inRange } from "./combat.js";
import { manhattan, reachableTiles, terrainAt, pathTo } from "./terrain.js";
import { CLASSES } from "./units.js";

function attackValue(enemy, target, units) {
  const preview = previewAttack(enemy, target, units);
  let value = preview.damage * (preview.hit / 100) * 10;
  if (preview.lethal) value += 90;
  if (target.cls === "captain") value += 45; // killing Mara wins them the game
  if (target.cls === "mender" || target.cls === "archer") value += 22;
  value += (target.maxHp - target.hp) * 0.7; // finish the wounded
  return value;
}

export function planEnemyTurn(enemy, units) {
  const foes = units.filter((u) => u.alive && u.side !== enemy.side);
  if (!foes.length) return { path: [], targetId: null };
  const reachable = reachableTiles(enemy, units);
  const spots = [{ x: enemy.x, y: enemy.y, cost: 0, from: null }, ...reachable.values()];
  const home = { x: enemy.x, y: enemy.y };
  let best = null;

  for (const spot of spots) {
    const ghost = { ...enemy, x: spot.x, y: spot.y };
    const movedUnits = units.map((u) => (u.id === enemy.id ? ghost : u));
    let score = -spot.cost * 1.5;
    const ground = terrainAt(spot.x, spot.y);
    if (ground.cover) score += ground.cover * 0.55;
    if (ground.high && CLASSES[enemy.cls].range[1] > 1) score += 14;
    const nearest = Math.min(...foes.map((f) => manhattan(spot, f)));
    score -= nearest * 6;
    // Ranged raiders keep their distance band instead of crowding in.
    if (CLASSES[enemy.cls].range[0] >= 2 && nearest < 2) score -= 40;

    let target = null;
    for (const foe of foes) {
      if (!inRange(ghost, foe)) continue;
      const value = attackValue(ghost, foe, movedUnits);
      if (!target || value > target.value) target = { foe, value };
    }
    if (target) score += 120 + target.value;
    if (!best || score > best.score) {
      best = { score, spot, targetId: target ? target.foe.id : null };
    }
  }

  const path = best.spot.cost === 0
    ? []
    : pathTo(reachable, best.spot.x, best.spot.y).filter(
        (p) => !(p.x === home.x && p.y === home.y),
      );
  return { path, targetId: best.targetId };
}
