// Tidebanner Tactics — activation flow, mouse and keyboard input,
// enemy turns, and the deterministic screenshot states (?shot=...).
import { COLS, ROWS, TILE, manhattan, reachableTiles, terrainAt } from "./terrain.js";
import { CLASSES, initiativeOrder, startingRoster, unitAt, unitById } from "./units.js";
import { effectiveRange, inRange, previewHeal, resolveAttack } from "./combat.js";
import { planEnemyTurn } from "./ai.js";
import { makeRng, rollPercent } from "./rng.js";
import { renderBoard } from "./render.js";
import {
  hideBanner, hideEndCard, pushLog, renderLog, renderPreview,
  renderTurnStrip, renderUnitCard, showBanner, showEndCard,
} from "./ui.js";

const canvas = document.getElementById("board");
const ctx = canvas.getContext("2d");
const params = new URLSearchParams(location.search);
const SHOT = params.get("shot") || "";
const SEED = Number(params.get("seed") || 20261213);

let state;

function freshState() {
  const units = startingRoster();
  for (const unit of units) {
    unit.px = unit.x * TILE;
    unit.py = unit.y * TILE;
  }
  return {
    units, round: 1, order: [], turnIndex: 0, activeId: null,
    hover: null, cursor: { x: 3, y: 4 }, log: [], floaters: [],
    projectiles: [], over: false, overText: "", busy: false,
    undo: null, rng: makeRng(SEED), kills: 0, shotsFired: 0, shotsHit: 0,
  };
}

function activeUnit() {
  return unitById(state.units, state.activeId);
}

function addFloater(unit, text, color, size) {
  state.floaters.push({
    x: unit.x * TILE + TILE / 2, y: unit.y * TILE + 6,
    text, color, size: size || 24, age: 0, life: SHOT ? 999 : 1.5,
  });
}

function checkEnd() {
  const mara = unitById(state.units, "mara");
  const raidersLeft = state.units.filter((u) => u.alive && u.side === "enemy").length;
  if (raidersLeft === 0) return finish(true, "The last raider breaks and runs for the tide. The causeway, the shrine and the banner are yours.");
  if (!mara.alive) return finish(false, "Captain Mara has fallen and the banner is down. The company scatters into the pines.");
  if (state.round > 12) return finish(false, "Round 12 ends with raiders still on the causeway. The tide takes the crossing.");
  return false;
}

function finish(won, body) {
  state.over = true;
  state.overText = won ? "Victory" : "Defeat";
  const survivors = state.units.filter((u) => u.alive && u.side === "ally").length;
  showEndCard(
    won ? "⚑ VICTORY" : "✕ DEFEAT",
    body,
    "Rounds: " + Math.min(state.round, 12) + " · Raiders routed: " + state.kills +
      "/6 · Company standing: " + survivors + "/5 · Shots hit: " +
      state.shotsHit + "/" + state.shotsFired,
  );
  pushLog(state, won ? "⚑ Victory — the causeway holds." : "✕ Defeat — the banner falls.", "sys");
  refreshPanels();
  return true;
}

function startRound() {
  for (const unit of state.units) {
    unit.acted = false;
    unit.moved = false;
  }
  state.order = initiativeOrder(state.units);
  state.turnIndex = 0;
  pushLog(state, "— Round " + state.round + ": fastest first, watch the strip —", "sys");
  beginActivation();
}

function beginActivation() {
  if (state.over) return;
  while (state.turnIndex < state.order.length) {
    const unit = unitById(state.units, state.order[state.turnIndex]);
    if (unit && unit.alive && !unit.acted) break;
    state.turnIndex++;
  }
  if (state.turnIndex >= state.order.length) {
    state.round++;
    if (checkEnd()) return;
    startRound();
    return;
  }
  const unit = unitById(state.units, state.order[state.turnIndex]);
  state.activeId = unit.id;
  state.undo = null;
  state.cursor = { x: unit.x, y: unit.y };
  if (unit.side === "enemy" && !SHOT) {
    showBanner("ENEMY TURN — " + unit.name.toUpperCase(), false);
    state.busy = true;
    setTimeout(() => runEnemy(unit), 750);
  } else if (unit.side === "ally") {
    showBanner(unit.name.toUpperCase() + " TO ACT", true);
    if (!SHOT) setTimeout(hideBanner, 1100);
    else hideBanner();
  }
  refreshPanels();
}

function endActivation() {
  const unit = activeUnit();
  if (unit) unit.acted = true;
  state.turnIndex++;
  state.busy = false;
  hideBanner();
  if (!checkEnd()) beginActivation();
  refreshPanels();
}

function strike(attacker, target) {
  const roll = rollPercent(state.rng);
  const event = resolveAttack(attacker, target, state.units, roll);
  state.shotsFired++;
  const ranged = CLASSES[attacker.cls].range[1] > 1;
  if (ranged) {
    state.projectiles.push({
      x1: attacker.x * TILE + TILE / 2, y1: attacker.y * TILE + 26,
      x2: target.x * TILE + TILE / 2, y2: target.y * TILE + 30,
      color: attacker.cls === "storm" ? "#ffe95e" : attacker.cls === "hexer" ? "#c99aff" : "#fff3cf",
      age: 0, life: 0.38,
    });
  }
  if (event.hit) {
    state.shotsHit++;
    addFloater(target, "−" + event.damage, "#ffe95e", 27);
    pushLog(state,
      attacker.name + " hits " + target.name + " for <b>" + event.damage + "</b> (" +
      event.roll + " ≤ " + event.chance + "%)" +
      (event.killed ? " — <b>" + target.name + " is routed!</b>" : ""), "hit");
    if (event.killed && target.side === "enemy") state.kills++;
    if (event.chain) {
      const chained = unitById(state.units, event.chain.targetId);
      addFloater(chained, "ϟ −3", "#ffe95e", 22);
      pushLog(state, "Chain Spark arcs to " + chained.name + " for 3" +
        (event.chain.killed ? " — routed!" : ""), "hit");
      if (event.chain.killed && chained.side === "enemy") state.kills++;
    }
  } else {
    addFloater(target, "MISS!", "#ffb08a", 26);
    pushLog(state,
      attacker.name + " <b>misses</b> " + target.name + " (" + event.roll + " > " +
      event.chance + "%) — " + event.missReason + ".", "miss");
  }
  return event;
}

function runEnemy(enemy) {
  if (state.over || !enemy.alive) { endActivation(); return; }
  const plan = planEnemyTurn(enemy, state.units);
  const finishTurn = () => {
    const target = plan.targetId ? unitById(state.units, plan.targetId) : null;
    if (target && target.alive && inRange(enemy, target)) {
      strike(enemy, target);
      refreshPanels();
      setTimeout(endActivation, 950);
    } else {
      pushLog(state, enemy.name + " advances across the causeway.", "sys");
      refreshPanels();
      setTimeout(endActivation, 550);
    }
  };
  if (plan.path.length) {
    const dest = plan.path[plan.path.length - 1];
    enemy.x = dest.x;
    enemy.y = dest.y;
    enemy.moved = true;
    setTimeout(finishTurn, 620);
  } else {
    finishTurn();
  }
  refreshPanels();
}

function moveTilesFor(unit) {
  if (!unit || unit.moved || unit.side !== "ally" || state.busy || state.over) return [];
  return [...reachableTiles(unit, state.units).values()];
}

function rangeTilesFor(unit) {
  if (!unit || state.over) return [];
  const [min, max] = effectiveRange(unit);
  const tiles = [];
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      const d = Math.abs(x - unit.x) + Math.abs(y - unit.y);
      if (d >= min && d <= max && terrainAt(x, y).passable) tiles.push({ x, y });
    }
  }
  return tiles;
}

function auraTilesFor(unit) {
  if (!unit || (unit.cls !== "captain" && unit.cls !== "shield")) return [];
  return [[1, 0], [-1, 0], [0, 1], [0, -1]]
    .map(([dx, dy]) => ({ x: unit.x + dx, y: unit.y + dy }))
    .filter((t) => t.x >= 0 && t.y >= 0 && t.x < COLS && t.y < ROWS);
}

function currentView() {
  const unit = activeUnit();
  const showFor = unit && (unit.side === "ally" || SHOT) ? unit : null;
  const moveTiles = showFor ? moveTilesFor(showFor) : [];
  const enemiesInRange = showFor
    ? state.units.filter((u) => u.alive && u.side !== showFor.side && inRange(showFor, u))
    : [];
  const healTiles = showFor && showFor.cls === "mender"
    ? state.units.filter((u) => u.alive && u.side === "ally" && u.id !== showFor.id &&
        manhattan(showFor, u) <= CLASSES.mender.healRange).map((u) => ({ x: u.x, y: u.y }))
    : [];
  let pathDots = [];
  if (showFor && state.hover && !showFor.moved) {
    const reach = reachableTiles(showFor, state.units);
    let node = reach.get(state.hover.x + "," + state.hover.y);
    while (node && node.from) {
      pathDots.unshift({ x: node.x, y: node.y });
      node = node.from;
    }
  }
  return {
    units: state.units, activeId: state.activeId, moveTiles,
    rangeTiles: showFor ? rangeTilesFor(showFor) : [],
    attackTiles: enemiesInRange.map((u) => ({ x: u.x, y: u.y })),
    healTiles, auraTiles: showFor ? auraTilesFor(showFor) : [],
    pathDots, cursor: state.cursor,
    floaters: state.floaters, projectiles: state.projectiles,
  };
}

function focusUnit() {
  if (state.hover) {
    const hovered = unitAt(state.units, state.hover.x, state.hover.y);
    if (hovered) return hovered;
  }
  return activeUnit();
}

function refreshPanels() {
  renderTurnStrip(state);
  renderUnitCard(state, focusUnit());
  const unit = activeUnit();
  const hovered = state.hover ? unitAt(state.units, state.hover.x, state.hover.y) : null;
  renderPreview(state, unit, hovered && unit && hovered.id !== unit.id ? hovered : null);
  const allyTurn = unit && unit.side === "ally" && !state.busy && !state.over;
  document.getElementById("btn-wait").disabled = !allyTurn;
  document.getElementById("btn-undo").disabled = !(allyTurn && state.undo);
  const ability = document.getElementById("btn-ability");
  ability.disabled = !allyTurn;
  ability.textContent = unit ? CLASSES[unit.cls].icon + " " +
    (unit.cls === "mender" ? "Mend ally" : unit.cls === "storm" ? "Chain Spark" :
     unit.cls === "archer" ? "High shot" : unit.cls === "captain" ? "Banner aura" : "Shieldguard")
    : "Ability";
}

function allyClick(x, y) {
  const unit = activeUnit();
  if (!unit || unit.side !== "ally" || state.busy || state.over) return;
  const clicked = unitAt(state.units, x, y);
  if (clicked && clicked.side === "enemy" && inRange(unit, clicked)) {
    strike(unit, clicked);
    refreshPanels();
    setTimeout(endActivation, SHOT ? 0 : 700);
    state.busy = true;
    return;
  }
  if (clicked && clicked.side === "ally" && unit.cls === "mender" &&
      clicked.id !== unit.id && manhattan(unit, clicked) <= CLASSES.mender.healRange) {
    const heal = previewHeal(unit, clicked);
    if (heal.amount > 0) {
      clicked.hp += heal.amount;
      addFloater(clicked, "+" + heal.amount + " HP", "#7be495", 24);
      pushLog(state, "Sella mends " + clicked.name + " for <b>" + heal.amount + " HP</b>.", "heal");
      refreshPanels();
      state.busy = true;
      setTimeout(endActivation, 700);
      return;
    }
  }
  if (!unit.moved && !clicked) {
    const reach = reachableTiles(unit, state.units);
    if (reach.has(x + "," + y)) {
      state.undo = { x: unit.x, y: unit.y };
      unit.x = x;
      unit.y = y;
      unit.moved = true;
      pushLog(state, unit.name + " moves to " + terrainAt(x, y).name.toLowerCase() +
        " — now strike, mend, or Wait.", "sys");
      refreshPanels();
    }
  }
}

function tileFromEvent(event) {
  const rect = canvas.getBoundingClientRect();
  const x = Math.floor(((event.clientX - rect.left) / rect.width) * COLS);
  const y = Math.floor(((event.clientY - rect.top) / rect.height) * ROWS);
  return { x, y };
}

canvas.addEventListener("mousemove", (event) => {
  state.hover = tileFromEvent(event);
  state.cursor = state.hover;
  refreshPanels();
});
canvas.addEventListener("click", (event) => {
  const tile = tileFromEvent(event);
  state.cursor = tile;
  allyClick(tile.x, tile.y);
});
document.getElementById("btn-wait").addEventListener("click", () => {
  const unit = activeUnit();
  if (unit && unit.side === "ally" && !state.busy) {
    pushLog(state, unit.name + " holds position and waits.", "sys");
    endActivation();
  }
});
document.getElementById("btn-undo").addEventListener("click", () => {
  const unit = activeUnit();
  if (unit && state.undo && !state.busy) {
    unit.x = state.undo.x;
    unit.y = state.undo.y;
    unit.moved = false;
    state.undo = null;
    refreshPanels();
  }
});
document.getElementById("btn-ability").addEventListener("click", () => {
  const unit = activeUnit();
  if (unit) pushLog(state, CLASSES[unit.cls].ability, "sys");
});
document.getElementById("btn-restart").addEventListener("click", () => {
  location.search = "?seed=" + (SEED + 1);
});
window.addEventListener("keydown", (event) => {
  const unit = activeUnit();
  if (event.key.startsWith("Arrow")) {
    event.preventDefault();
    const dx = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    const dy = event.key === "ArrowDown" ? 1 : event.key === "ArrowUp" ? -1 : 0;
    state.cursor = {
      x: Math.max(0, Math.min(COLS - 1, state.cursor.x + dx)),
      y: Math.max(0, Math.min(ROWS - 1, state.cursor.y + dy)),
    };
    state.hover = state.cursor;
    refreshPanels();
  } else if (event.key === "Enter") {
    allyClick(state.cursor.x, state.cursor.y);
  } else if (event.key === " " && unit && unit.side === "ally" && !state.busy) {
    event.preventDefault();
    pushLog(state, unit.name + " holds position and waits.", "sys");
    endActivation();
  } else if (event.key === "Escape") {
    state.hover = null;
    refreshPanels();
  }
});

// --- Deterministic screenshot states: real game states, posed. ---
function pose(id, x, y, hp) {
  const unit = unitById(state.units, id);
  unit.x = x; unit.y = y; unit.px = x * TILE; unit.py = y * TILE;
  if (hp !== undefined) unit.hp = hp;
  return unit;
}

function setupShot(name) {
  state.round = 3;
  pose("mara", 5, 4, 21); pose("bram", 6, 5, 27); pose("ilsa", 6, 3, 18);
  pose("tovin", 4, 6, 14); pose("sella", 4, 5, 19);
  pose("vex", 9, 4, 24); pose("gor", 8, 4, 25); pose("nix", 8, 1, 12);
  pose("runa", 9, 3, 16); pose("pavel", 10, 2, 18); pose("sable", 8, 7, 18);
  state.order = initiativeOrder(state.units);
  state.kills = 0; state.shotsFired = 9; state.shotsHit = 6;
  state.log = [
    { html: "Ilsa on <b>high ground</b> lines up Runa in the pines…", cls: "sys" },
    { html: "Tovin hits Gor for <b>6</b> — Chain Spark arcs to Vex for 3", cls: "hit" },
    { html: "Pavel <b>misses</b> Bram (88 &gt; 65%) — tower shield raised.", cls: "miss" },
    { html: "Sella mends Tovin for <b>9 HP</b>.", cls: "heal" },
  ];
  if (name === "cover") {
    state.activeId = "ilsa";
    state.hover = { x: 9, y: 3 };
    state.cursor = { x: 9, y: 3 };
  } else if (name === "ranges") {
    pose("mara", 6, 4, 21); pose("gor", 7, 4, 19); pose("bram", 6, 5, 27);
    pose("ilsa", 5, 3, 18); pose("sella", 5, 5, 19); pose("tovin", 4, 6, 14);
    state.activeId = "mara";
    state.hover = { x: 7, y: 4 };
    state.cursor = { x: 7, y: 4 };
    state.log = [
      { html: "Mara holds the <b>tide shrine</b> — banner aura up, Bram guarding Sella", cls: "sys" },
      { html: "Gold dashes: Bram and Sella inside Mara's <b>banner aura</b>, +10% hit", cls: "hit" },
      { html: "Nix slips toward the archers — Sella is next in the order", cls: "sys" },
      { html: "— Round 3: fastest first, watch the strip —", cls: "sys" },
    ];
  } else if (name === "enemy") {
    pose("gor", 7, 4, 25); pose("bram", 6, 4, 27); pose("mara", 5, 4, 21);
    pose("ilsa", 5, 3, 15); pose("sella", 4, 5, 19); pose("tovin", 4, 6, 11);
    state.activeId = "gor";
    state.hover = { x: 6, y: 4 };
    state.cursor = { x: 6, y: 4 };
    showBanner("ENEMY TURN — GOR", false);
    addFloater(unitById(state.units, "bram"), "MISS!", "#ffb08a", 30);
    state.log = [
      { html: "Gor <b>misses</b> Bram (82 &gt; 50%) — shrine cover + tower shield.", cls: "miss" },
      { html: "Raiders hunt kills, the wounded, and Captain Mara", cls: "sys" },
      { html: "Bram's shieldguard covers Mara beside him: −3 damage", cls: "sys" },
    ];
  } else if (name === "victory") {
    state.round = 7;
    for (const enemy of state.units.filter((u) => u.side === "enemy")) {
      enemy.alive = false; enemy.hp = 0;
    }
    pose("mara", 7, 4, 14); pose("bram", 8, 4, 19); pose("ilsa", 6, 3, 12);
    pose("tovin", 6, 5, 9); pose("sella", 5, 5, 16);
    state.activeId = "mara";
    state.kills = 6; state.shotsFired = 31; state.shotsHit = 22;
    state.log = [
      { html: "Mara strikes Vex for <b>8</b> — <b>Vex is routed!</b>", cls: "hit" },
      { html: "Chain Spark arcs to Sable for 3 — routed!", cls: "hit" },
      { html: "Sella mends Tovin for <b>9 HP</b> behind Bram's shield", cls: "heal" },
    ];
    finish(true, "The last raider breaks and runs for the tide. The causeway, the shrine and the banner are yours.");
    return;
  }
  for (const unit of state.units) {
    if (unit.id !== state.activeId &&
        state.order.indexOf(unit.id) < state.order.indexOf(state.activeId)) {
      unit.acted = true;
    }
  }
  renderLog(state);
  refreshPanels();
}

function frame(time) {
  const dt = 1 / 60;
  for (const unit of state.units) {
    const targetX = unit.x * TILE;
    const targetY = unit.y * TILE;
    unit.px += (targetX - unit.px) * Math.min(1, dt * 9);
    unit.py += (targetY - unit.py) * Math.min(1, dt * 9);
    if (Math.abs(targetX - unit.px) < 0.6) unit.px = targetX;
    if (Math.abs(targetY - unit.py) < 0.6) unit.py = targetY;
  }
  for (const floater of state.floaters) floater.age += dt;
  state.floaters = state.floaters.filter((f) => f.age < f.life);
  for (const shot of state.projectiles) shot.age += dt;
  state.projectiles = state.projectiles.filter((s) => s.age < s.life);
  renderBoard(ctx, currentView(), SHOT ? 1200 : time);
  requestAnimationFrame(frame);
}

state = freshState();
hideEndCard();
if (SHOT) {
  setupShot(SHOT);
} else {
  pushLog(state, "Raiders are crossing the causeway. Hold the shrine hills, keep Mara alive, rout all six.", "sys");
  startRound();
}
refreshPanels();
requestAnimationFrame(frame);
