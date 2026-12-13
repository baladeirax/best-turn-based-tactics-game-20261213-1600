// Combat maths with every modifier named, so the damage preview can
// tell the player exactly why a shot is likely to land or miss.
import { CLASSES } from "./units.js";
import { manhattan, terrainAt } from "./terrain.js";

export function effectiveRange(unit) {
  const spec = CLASSES[unit.cls];
  let [min, max] = spec.range;
  if (unit.cls === "archer" && terrainAt(unit.x, unit.y).high) max += 1;
  return [min, max];
}

export function inRange(attacker, target) {
  const [min, max] = effectiveRange(attacker);
  const d = manhattan(attacker, target);
  return d >= min && d <= max;
}

function adjacent(a, b) {
  return manhattan(a, b) === 1;
}

function hasBannerAura(unit, units) {
  return units.some(
    (u) => u.alive && u.side === unit.side && u.id !== unit.id &&
      (u.cls === "captain" || u.cls === "warden") && adjacent(u, unit),
  );
}

function isFlanked(attacker, target, units) {
  const opposite = {
    x: target.x + (target.x - attacker.x),
    y: target.y + (target.y - attacker.y),
  };
  if (Math.abs(target.x - attacker.x) + Math.abs(target.y - attacker.y) !== 1) return false;
  return units.some(
    (u) => u.alive && u.side === attacker.side && u.id !== attacker.id &&
      u.x === opposite.x && u.y === opposite.y,
  );
}

function guardReduction(target, units) {
  const guarded = units.some(
    (u) => u.alive && u.side === target.side && u.cls === "shield" &&
      u.id !== target.id && adjacent(u, target),
  );
  return guarded ? 3 : 0;
}

// Returns { hit, damage, reasons: [{label, good}] } for the preview card.
export function previewAttack(attacker, target, units) {
  const spec = CLASSES[attacker.cls];
  const reasons = [];
  let hit = spec.hit;
  reasons.push({ label: CLASSES[attacker.cls].title + " base " + spec.hit + "%", good: null });

  const cover = terrainAt(target.x, target.y).cover;
  if (cover > 0) {
    hit -= cover;
    reasons.push({
      label: target.name + " in " + terrainAt(target.x, target.y).name.toLowerCase() +
        ": −" + cover + "%",
      good: false,
    });
  }
  if (terrainAt(attacker.x, attacker.y).high && effectiveRange(attacker)[1] > 1) {
    hit += 15;
    reasons.push({ label: attacker.name + " on high ground: +15%", good: true });
  }
  if (hasBannerAura(attacker, units)) {
    hit += 10;
    reasons.push({ label: "Banner aura beside the captain: +10%", good: true });
  }
  if (isFlanked(attacker, target, units)) {
    hit += 15;
    reasons.push({ label: "Flanked from opposite sides: +15%", good: true });
  }
  if (target.cls === "shield") {
    hit -= 10;
    reasons.push({ label: "Tower shield raised: −10%", good: false });
  }

  let damage = spec.damage;
  if (unitClsIsRanged(attacker) && terrainAt(attacker.x, attacker.y).high) {
    damage += 1;
    reasons.push({ label: "High-ground damage: +1", good: true });
  }
  const guard = guardReduction(target, units);
  if (guard > 0) {
    damage = Math.max(1, damage - guard);
    reasons.push({ label: "Shieldguard beside " + target.name + ": −3 damage", good: false });
  }
  if (attacker.cls === "storm") {
    reasons.push({ label: "Chain Spark arcs to an adjacent raider: 3 damage", good: true });
  }
  hit = Math.max(5, Math.min(98, hit));
  return { hit, damage, reasons, lethal: damage >= target.hp };
}

function unitClsIsRanged(unit) {
  return CLASSES[unit.cls].range[1] > 1;
}

// Resolves one attack. Returns an event the UI turns into floating
// text and a log line; a miss always names its biggest cause.
export function resolveAttack(attacker, target, units, roll) {
  const preview = previewAttack(attacker, target, units);
  const hit = roll <= preview.hit;
  const event = {
    attackerId: attacker.id, targetId: target.id, hit,
    damage: hit ? preview.damage : 0, roll, chance: preview.hit,
    killed: false, chain: null, missReason: null,
  };
  if (hit) {
    target.hp -= preview.damage;
    if (target.hp <= 0) {
      target.hp = 0;
      target.alive = false;
      event.killed = true;
    }
    if (attacker.cls === "storm") {
      const chained = units.find(
        (u) => u.alive && u.side !== attacker.side && u.id !== target.id &&
          adjacent(u, target),
      );
      if (chained) {
        chained.hp = Math.max(0, chained.hp - 3);
        if (chained.hp === 0) chained.alive = false;
        event.chain = { targetId: chained.id, damage: 3, killed: !chained.alive };
      }
    }
  } else {
    const bad = preview.reasons.filter((r) => r.good === false);
    event.missReason = bad.length
      ? bad[bad.length - 1].label.split(":")[0].toLowerCase()
      : "the shot went wide";
  }
  return event;
}

export function previewHeal(mender, ally) {
  const amount = Math.min(CLASSES.mender.heal, ally.maxHp - ally.hp);
  return { amount, full: amount <= 0 };
}
