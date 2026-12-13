// The causeway map: tidewater and ruins funnel both companies through
// two chokes, forest gives cover, and the hills reward archers.
export const COLS = 12;
export const ROWS = 9;
export const TILE = 65;

// . plain   F forest   H hill   ~ tidewater   # ruin wall   S shrine
// Tidewater runs down column 7; stone causeways cross it on rows
// 1, 4 and 7, so both companies funnel into three readable chokes.
const MAP_ROWS = [
  "..F....~..F.",
  ".H..F.....#.",
  "....F..~....",
  ".F...HH~.F..",
  "..#..HS.....",
  ".F...HH~.F..",
  "....F..~....",
  ".H..F.....#.",
  "..F....~..F.",
];

export const TERRAIN = {
  ".": { name: "Causeway stone", cost: 1, cover: 0, high: false, passable: true },
  F: { name: "Salt pine forest", cost: 2, cover: 25, high: false, passable: true },
  H: { name: "High ground", cost: 2, cover: 0, high: true, passable: true },
  "~": { name: "Tidewater", cost: 99, cover: 0, high: false, passable: false },
  "#": { name: "Ruined wall", cost: 99, cover: 0, high: false, passable: false },
  S: { name: "Tide shrine", cost: 1, cover: 10, high: true, passable: true },
};

export function terrainAt(x, y) {
  if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return TERRAIN["#"];
  return TERRAIN[MAP_ROWS[y][x]];
}

export function terrainGlyph(x, y) {
  return MAP_ROWS[y][x];
}

export function inBoard(x, y) {
  return x >= 0 && y >= 0 && x < COLS && y < ROWS;
}

export function manhattan(a, b) {
  return Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
}

// Dijkstra over terrain costs; occupied tiles block, allies may be
// passed through but never stopped on (handled by the caller).
export function reachableTiles(unit, units) {
  const blocked = new Set();
  const occupied = new Set();
  for (const other of units) {
    if (!other.alive || other.id === unit.id) continue;
    occupied.add(other.x + "," + other.y);
    if (other.side !== unit.side) blocked.add(other.x + "," + other.y);
  }
  const best = new Map();
  const startKey = unit.x + "," + unit.y;
  best.set(startKey, { x: unit.x, y: unit.y, cost: 0, from: null });
  const queue = [best.get(startKey)];
  while (queue.length) {
    queue.sort((a, b) => a.cost - b.cost);
    const node = queue.shift();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = node.x + dx;
      const ny = node.y + dy;
      if (!inBoard(nx, ny)) continue;
      const ground = terrainAt(nx, ny);
      if (!ground.passable) continue;
      const key = nx + "," + ny;
      if (blocked.has(key)) continue;
      const cost = node.cost + ground.cost;
      if (cost > unit.move) continue;
      const seen = best.get(key);
      if (seen && seen.cost <= cost) continue;
      const entry = { x: nx, y: ny, cost, from: node };
      best.set(key, entry);
      queue.push(entry);
    }
  }
  for (const key of occupied) best.delete(key);
  best.delete(startKey);
  return best;
}

export function pathTo(reachable, x, y) {
  const path = [];
  let node = reachable.get(x + "," + y);
  while (node) {
    path.unshift({ x: node.x, y: node.y });
    node = node.from;
  }
  return path;
}
