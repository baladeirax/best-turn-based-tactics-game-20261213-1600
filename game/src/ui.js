// Side panels and the turn-order strip: everything the player needs
// to plan an activation without hunting through menus.
import { CLASSES } from "./units.js";
import { effectiveRange, previewAttack, previewHeal } from "./combat.js";
import { terrainAt } from "./terrain.js";

const $ = (id) => document.getElementById(id);

export function renderTurnStrip(state) {
  const strip = $("turn-strip");
  strip.innerHTML = "";
  for (const id of state.order) {
    const unit = state.units.find((u) => u.id === id);
    const chip = document.createElement("div");
    chip.className = "turn-chip " + unit.side +
      (id === state.activeId ? " active" : "") +
      (!unit.alive ? " dead" : unit.acted ? " done" : "");
    chip.innerHTML = "<b>" + CLASSES[unit.cls].icon + "</b>" + unit.name;
    chip.title = unit.name + " — " + CLASSES[unit.cls].title;
    strip.appendChild(chip);
  }
  $("round-label").textContent = "ROUND " + state.round + " / 12";
  const active = state.units.find((u) => u.id === state.activeId);
  $("phase-label").textContent = state.over
    ? state.overText
    : active
      ? (active.side === "ally" ? "Your move: " : "Enemy turn: ") + active.name
      : "—";
}

export function renderUnitCard(state, focus) {
  const card = $("unit-card");
  if (!focus) {
    card.innerHTML = "<h2>No unit selected</h2>";
    return;
  }
  const spec = CLASSES[focus.cls];
  const [min, max] = effectiveRange(focus);
  const ground = terrainAt(focus.x, focus.y).name;
  card.innerHTML =
    '<div class="name">' + spec.icon + " " + focus.name +
    ' <span class="cls">' + spec.title + (focus.side === "enemy" ? " · raider" : "") + "</span></div>" +
    '<div class="stats">HP ' + focus.hp + "/" + focus.maxHp +
    " &middot; Move " + focus.move + " &middot; Range " + min + "–" + max +
    " &middot; Damage " + spec.damage + " &middot; Hit " + spec.hit + "%</div>" +
    '<div class="stats">Standing on: ' + ground + "</div>" +
    '<div class="ability">' + spec.ability + "</div>" +
    '<div class="hpbar' + (focus.side === "enemy" ? " enemy" : "") + '"><i style="width:' +
    Math.round((focus.hp / focus.maxHp) * 100) + '%"></i></div>';
}

export function renderPreview(state, attacker, target) {
  const card = $("preview-card");
  if (state.over) {
    card.innerHTML = "<h2>Battle over</h2><div class='big'>" + state.overText + "</div>";
    return;
  }
  if (attacker && target && attacker.side !== target.side) {
    const p = previewAttack(attacker, target, state.units);
    const lines = p.reasons.map((r) =>
      '<span class="' + (r.good === true ? "good" : r.good === false ? "bad" : "") + '">' +
      r.label + "</span>").join("<br>");
    card.innerHTML =
      "<h2>" + (attacker.side === "ally"
        ? "Damage preview — click to strike"
        : "Enemy attack — why it missed") + "</h2>" +
      '<div class="big">' + attacker.name + " → " + target.name + ": " +
      p.hit + "% to hit · " + p.damage + " damage" +
      (p.lethal ? " · LETHAL" : "") + "</div>" +
      '<div class="reasons">' + lines + "<br>" + target.name + " HP " +
      target.hp + " → " + Math.max(0, target.hp - p.damage) + " if it lands</div>";
    return;
  }
  if (attacker && target && attacker.cls === "mender" && target.side === "ally" &&
      target.id !== attacker.id) {
    const heal = previewHeal(attacker, target);
    card.innerHTML =
      "<h2>Mend preview — click to heal</h2>" +
      '<div class="big">Sella → ' + target.name + ": +" + heal.amount + " HP</div>" +
      '<div class="reasons">' + target.name + " HP " + target.hp + " → " +
      (target.hp + heal.amount) + " / " + target.maxHp + "</div>";
    return;
  }
  const active = state.units.find((u) => u.id === state.activeId);
  if (active && active.side === "ally") {
    card.innerHTML =
      "<h2>" + active.name + " to act</h2>" +
      '<div class="reasons">Blue tiles: move (forest &amp; hills cost 2).<br>' +
      "Red brackets: attack range. Hover a raider for the damage preview.<br>" +
      "Gold dashes: " + (active.cls === "captain" ? "banner aura" :
        active.cls === "shield" ? "shieldguard" : "ability") +
      " radius. Then strike, mend, or Wait.</div>";
  } else if (active) {
    card.innerHTML =
      "<h2>Enemy turn</h2>" +
      '<div class="reasons">' + active.name + " the " + CLASSES[active.cls].title +
      " is moving. Raiders hunt kills, the wounded, and Captain Mara.</div>";
  }
}

export function pushLog(state, html, cls) {
  state.log.unshift({ html, cls: cls || "" });
  state.log = state.log.slice(0, 7);
  renderLog(state);
}

export function renderLog(state) {
  $("log").innerHTML = state.log
    .map((entry) => '<li class="' + entry.cls + '">' + entry.html + "</li>")
    .join("");
}

export function showBanner(text, ally) {
  const banner = $("banner");
  banner.textContent = text;
  banner.className = ally ? "ally" : "";
  banner.hidden = false;
}

export function hideBanner() {
  $("banner").hidden = true;
}

export function showEndCard(title, body, stats) {
  const card = $("endcard");
  card.innerHTML = "<h2>" + title + "</h2><p>" + body + "</p>" +
    '<div class="stats">' + stats + "</div>" +
    "<p>Press Restart to play the causeway again.</p>";
  card.hidden = false;
}

export function hideEndCard() {
  $("endcard").hidden = true;
}
