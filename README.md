# Tidebanner Tactics

[![make.fun bounty](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/baladeirax/best-turn-based-tactics-game-20261213-1600/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/baladeirax/best-turn-based-tactics-game-20261213-1600/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)

A complete, original turn-based tactics game for the desktop browser,
built for the [make.fun best turn-based tactics game bounty](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600).

Raiders are crossing the flooded causeway to take the tide shrine.
Command a banner company of five — Captain Mara, shieldbearer Bram,
longbow scout Ilsa, stormcaller Tovin and tide mender Sella — against
six raiders on a 12×9 grid cut by tidewater, salt-pine forest and
shrine hills.

## How it plays

- **Initiative order**: fastest unit first, shown in the strip at the
  top, so the next threat is never hidden.
- **Move, then act**: blue tiles are movement (forest and hills cost
  2), red brackets are who you can strike, gold dashes are aura and
  shieldguard radius. Hover any raider for a damage preview that names
  every modifier before you commit.
- **Terrain matters**: forest gives −25% to be hit, high ground gives
  +15% hit and +1 ranged damage (and +1 archer range), tidewater and
  ruins funnel both companies through three causeway chokes.
- **Abilities combine**: Mara's banner aura (+10% hit beside her),
  Bram's shieldguard (−3 damage beside him), Tovin's Chain Spark
  arcing to a second raider, Sella mending behind the shield line,
  and +15% for flanking an enemy from opposite sides.
- **Enemy AI**: raiders pathfind through the same movement rules,
  hunt kills and wounded units, keep to forest cover, and try to
  bring Captain Mara down.
- **A map that ends**: rout all six raiders before Round 12 to win;
  lose if Mara falls or the rounds run out. Misses always say why.

Mouse: select, move, hover for preview, click to strike.
Keyboard: arrows move the cursor, Enter confirms, Space waits,
Esc cancels.

## Run it

Serve the `game/` folder with any static HTTP server and open
`index.html` — no network, no build step, no dependencies.

```
python3 -m http.server --directory game 8080
```

Deterministic screenshot states: `?shot=cover`, `?shot=ranges`,
`?shot=enemy`, `?shot=victory`. Battles are seeded (`?seed=…`), so a
seed always replays the same rolls.

## Layout

- `game/src/terrain.js` — the causeway map and movement costs
- `game/src/units.js` — classes, rosters, initiative order
- `game/src/combat.js` — hit/damage maths with named modifiers
- `game/src/ai.js` — raider planning over real reachable tiles
- `game/src/render.js` — canvas terrain, overlays, unit silhouettes
- `game/src/ui.js` — turn strip, unit card, preview, combat log
- `game/src/main.js` — activation flow and input
- `main.ts` — hands the game, screenshots and dossier to the grader

MIT licensed. See `LICENSE`.
