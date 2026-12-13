// Two companies of five and six. Each class has a silhouette, a range
// band and one ability designed to combine with a neighbour.
export const CLASSES = {
  captain: {
    title: "Banner Captain", icon: "⚑", hp: 26, move: 4, speed: 7,
    range: [1, 1], damage: 8, hit: 85,
    ability: "Rallying Banner — allies beside Mara gain +10% hit. Her fall loses the battle.",
  },
  shield: {
    title: "Shieldbearer", icon: "⛨", hp: 34, move: 3, speed: 4,
    range: [1, 1], damage: 6, hit: 80,
    ability: "Shieldguard — allies beside Bram take 3 less damage from every hit.",
  },
  archer: {
    title: "Longbow Scout", icon: "➶", hp: 18, move: 4, speed: 8,
    range: [2, 3], damage: 7, hit: 80,
    ability: "High-ground shot — from a hill: +15% hit, +1 damage, +1 range.",
  },
  storm: {
    title: "Stormcaller", icon: "ϟ", hp: 17, move: 4, speed: 6,
    range: [1, 2], damage: 6, hit: 85,
    ability: "Chain Spark — lightning arcs from the target to an adjacent raider for 3.",
  },
  mender: {
    title: "Tide Mender", icon: "✚", hp: 19, move: 4, speed: 5,
    range: [1, 1], damage: 4, hit: 75, heal: 9, healRange: 2,
    ability: "Mend — restore 9 HP to an ally within 2 tiles instead of attacking.",
  },
  brute: {
    title: "Raider Brute", icon: "♞", hp: 32, move: 3, speed: 3,
    range: [1, 1], damage: 10, hit: 70,
    ability: "Crushing maul — slow, inaccurate, and devastating beside the shield line.",
  },
  skirmisher: {
    title: "Raider Skirmisher", icon: "†", hp: 18, move: 5, speed: 9,
    range: [1, 1], damage: 6, hit: 85,
    ability: "Slip past — fast enough to reach the archer and mender behind the line.",
  },
  hexer: {
    title: "Raider Hexer", icon: "☾", hp: 16, move: 4, speed: 6,
    range: [1, 2], damage: 7, hit: 80,
    ability: "Hex bolt — strikes over the causeway from forest cover.",
  },
  crossbow: {
    title: "Raider Crossbow", icon: "⌖", hp: 18, move: 3, speed: 5,
    range: [2, 3], damage: 8, hit: 75,
    ability: "Heavy bolt — long range, but cannot fire at an adjacent foe.",
  },
  warden: {
    title: "Raider Warden", icon: "♜", hp: 28, move: 4, speed: 7,
    range: [1, 1], damage: 8, hit: 85,
    ability: "Warden's order — raiders beside Vex gain +10% hit, like Mara's banner.",
  },
};

function makeUnit(id, name, cls, side, x, y) {
  const spec = CLASSES[cls];
  return {
    id, name, cls, side, x, y,
    hp: spec.hp, maxHp: spec.hp, move: spec.move, speed: spec.speed,
    alive: true, acted: false, moved: false,
  };
}

export function startingRoster() {
  return [
    makeUnit("mara", "Mara", "captain", "ally", 3, 4),
    makeUnit("bram", "Bram", "shield", "ally", 4, 3),
    makeUnit("ilsa", "Ilsa", "archer", "ally", 2, 2),
    makeUnit("tovin", "Tovin", "storm", "ally", 3, 6),
    makeUnit("sella", "Sella", "mender", "ally", 2, 5),
    makeUnit("vex", "Vex", "warden", "enemy", 9, 4),
    makeUnit("gor", "Gor", "brute", "enemy", 9, 3),
    makeUnit("nix", "Nix", "skirmisher", "enemy", 10, 1),
    makeUnit("runa", "Runa", "hexer", "enemy", 10, 5),
    makeUnit("pavel", "Pavel", "crossbow", "enemy", 11, 2),
    makeUnit("sable", "Sable", "skirmisher", "enemy", 10, 7),
  ];
}

// Initiative: fastest first, ties broken by roster order. The strip at
// the top of the screen is this list, so the next threat is never hidden.
export function initiativeOrder(units) {
  return units
    .filter((u) => u.alive)
    .slice()
    .sort((a, b) => b.speed - a.speed || a.id.localeCompare(b.id))
    .map((u) => u.id);
}

export function unitById(units, id) {
  return units.find((u) => u.id === id) || null;
}

export function unitAt(units, x, y) {
  return units.find((u) => u.alive && u.x === x && u.y === y) || null;
}
