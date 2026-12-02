# SOLSTICE LANCE

[![make.fun competition](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![make.fun rank](https://make.fun/badge/best-arcade-game-20261201-2000/camdi2002/best-arcade-game-20261201-2000/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![make.fun reward](https://make.fun/badge/best-arcade-game-20261201-2000/camdi2002/best-arcade-game-20261201-2000/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)

An original, offline-playable HTML5 Canvas arcade action shooter built for the [make.fun Best Arcade Game bounty](https://make.fun/bounty/best-arcade-game-20261201-2000).

## Core Mechanic: Graze & Phase Lance

- **Move & Aim**: `WASD` / `Arrow Keys` to pilot your solar interceptor, `Mouse` to aim (with automatic target lock if playing keyboard-only), `Left Click` or `Z` to fire twin plasma bolts (auto-fire enabled by default).
- **Graze for Risk Multiplier**: Skimming near enemy projectiles charges your golden **GRAZE RING**, escalating your score multiplier from `x1` up to `x16` and filling your **PHASE LANCE** capacitor.
- **Phase Lance Shatter (`Space` / `Right Click`)**: Dash through danger in an invulnerable spear-arc to shatter nearby enemy bullets into magnetized **Prism Shards**, triggering crisp hit-stop, directional shake, and massive combo cascades.
- **Escalating Waves & Boss Encounters**: Progress through Drifters, Orbiters, telegraphed Lancers, Prism Weavers, and the multi-phase **Helios Warden** boss on every 5th wave.
- **Instant Restart & Clear Death Feedback**: Every lethal hit displays the exact cause of destruction, and pressing `R` or `Enter` resets the run on the very next frame.

## Run Locally

```bash
node serve.ts
# Open http://localhost:8080 in a desktop browser
```

## Build Dossier

```bash
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Architecture

- `game/index.html` & `game/styles.css` — Self-contained offline viewport and cabinet frame.
- `game/src/config.js` — Palette tokens, physics tuning, wave formulas, and scoring constants.
- `game/src/random.js` — Deterministic seeded PRNG for reproducible patterns and captures.
- `game/src/input.js` — Same-frame keyboard and pointer state manager.
- `game/src/audio.js` — Procedural Web Audio synthesizer for arcade SFX and dynamic pulse.
- `game/src/entities.js` — Player, enemy archetypes, Helios Warden boss, bullets, shards, and particles.
- `game/src/waves.js` — Escalating wave director and telegraphed boss phase controller.
- `game/src/combat.js` — Hitbox/graze detection, Phase Lance bullet-shatter, hit-stop, and death-cause attribution.
- `game/src/world.js` — Fixed-timestep simulation state machine and instant restart.
- `game/src/render.js` — Layered parallax void, vector glow sprites, telegraph lasers, and particle effects.
- `game/src/hud.js` — High-contrast arcade HUD, title attract screen, boss bar, and game-over summary.
- `game/src/shots.js` — Deterministic screenshot scene runner using live game simulation.
- `game/src/main.js` — Main entry point and animation loop.
