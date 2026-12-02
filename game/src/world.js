// Core game state machine, fixed-timestep simulation loop, and instant restart.

import { PLAYER_CFG, SCORE_CFG, VIEW } from './config.js';
import { createPlayer } from './entities.js';
import { createRng } from './random.js';
import { firePlayerWeapons, triggerPhaseLance, updateCombat } from './combat.js';
import { startWave, updateEnemies, updateWaveDirector } from './waves.js';

export function createWorld(audio, seed = 1) {
  const world = {
    mode: 'TITLE',
    seed,
    rng: createRng(seed),
    audio,
    time: 0,
    score: 0,
    hiScore: loadHiScore(),
    isNewRecord: false,
    wave: 1,
    waveName: 'FIRST LIGHT',
    waveBannerTimer: 0,
    waveClearDelay: 1.1,
    multiplier: 1,
    maxMultiplier: 1,
    comboCount: 0,
    comboTimer: 0,
    grazeCount: 0,
    shatters: 0,
    kills: 0,
    lastDeathCause: '',
    deathBannerTimer: 0,
    deathImpact: null,
    hitStop: 0,
    shake: 0,
    player: createPlayer(),
    enemies: [],
    boss: null,
    bullets: [],
    shards: [],
    particles: [],
    rings: [],
    popups: [],
    spawnQueue: [],
    spawnTimer: 0,
    stars: [],
    saveHiScore() {
      saveHiScore(world.hiScore);
    },
    restart(newSeed) {
      resetRun(world, newSeed ?? world.seed);
    },
  };

  initStars(world);
  return world;
}

function initStars(world) {
  const starRng = createRng(777);
  world.stars = [];
  for (let i = 0; i < 110; i++) {
    const layer = i < 45 ? 0 : i < 85 ? 1 : 2;
    world.stars.push({
      x: starRng.range(0, VIEW.width),
      y: starRng.range(0, VIEW.height),
      speed: layer === 0 ? 18 : layer === 1 ? 42 : 84,
      size: layer === 0 ? 1.2 : layer === 1 ? 1.9 : 2.6,
      alpha: layer === 0 ? 0.3 : layer === 1 ? 0.55 : 0.85,
      tint: i % 7 === 0 ? '#ffd166' : i % 5 === 0 ? '#7de8ff' : '#dbeafe',
    });
  }
}

export function resetRun(world, seed = 1) {
  world.seed = seed;
  world.rng = createRng(seed);
  world.mode = 'PLAYING';
  world.score = 0;
  world.isNewRecord = false;
  world.multiplier = 1;
  world.maxMultiplier = 1;
  world.comboCount = 0;
  world.comboTimer = 0;
  world.grazeCount = 0;
  world.shatters = 0;
  world.kills = 0;
  world.lastDeathCause = '';
  world.deathBannerTimer = 0;
  world.deathImpact = null;
  world.hitStop = 0;
  world.shake = 0;
  world.waveClearDelay = 1.1;
  world.player = createPlayer();
  world.enemies = [];
  world.boss = null;
  world.bullets = [];
  world.shards = [];
  world.particles = [];
  world.rings = [];
  world.popups = [];
  world.spawnQueue = [];
  startWave(world, 1);
}

export function stepWorld(world, input, dt) {
  world.time += dt;
  updateStars(world, dt);

  if (input) {
    if (input.wasPressed('KeyM')) {
      world.audio.toggleMute();
    }
    if (world.mode === 'TITLE') {
      if (input.wantsStart()) {
        world.audio.unlock();
        resetRun(world, (Date.now() & 0xffff) || 1);
      }
      updateVfx(world, dt);
      return;
    }
    if (world.mode === 'GAME_OVER') {
      if (input.wantsRestart()) {
        world.audio.unlock();
        resetRun(world, (Date.now() & 0xffff) || 1);
      }
      updateVfx(world, dt);
      return;
    }
    if (input.wasPressed('KeyR')) {
      resetRun(world, (Date.now() & 0xffff) || 1);
      return;
    }
  }

  world.shake = Math.max(0, world.shake - dt * 28);
  if (world.deathBannerTimer > 0) world.deathBannerTimer = Math.max(0, world.deathBannerTimer - dt);
  if (world.deathImpact) {
    world.deathImpact.timer -= dt;
    if (world.deathImpact.timer <= 0) world.deathImpact = null;
  }

  if (world.hitStop > 0) {
    world.hitStop = Math.max(0, world.hitStop - dt);
    updateVfx(world, dt * 0.25);
    return;
  }

  updatePlayer(world, input, dt);
  updateWaveDirector(world, dt);
  updateEnemies(world, dt);
  updateCombat(world, dt);
  updateComboDecay(world, dt);
  updateVfx(world, dt);
}

function updatePlayer(world, input, dt) {
  const p = world.player;
  p.invulnTimer = Math.max(0, p.invulnTimer - dt);
  p.grazeFlash = Math.max(0, p.grazeFlash - dt * 4.5);
  p.lanceCharge = Math.min(PLAYER_CFG.lanceMaxCharge, p.lanceCharge + PLAYER_CFG.lancePassiveRate * dt);

  const aimAngle = resolveAimAngle(world, input);
  p.angle = aimAngle;

  if (input && input.wantsLance()) {
    triggerPhaseLance(world, aimAngle);
  }

  if (p.lanceTimer > 0) {
    p.lanceTimer = Math.max(0, p.lanceTimer - dt);
    p.vx = Math.cos(p.lanceAngle) * PLAYER_CFG.lanceSpeed;
    p.vy = Math.sin(p.lanceAngle) * PLAYER_CFG.lanceSpeed;
  } else if (input) {
    const move = input.getMoveVector();
    p.vx = move.dx * PLAYER_CFG.speed;
    p.vy = move.dy * PLAYER_CFG.speed;
  } else {
    p.vx *= 0.85;
    p.vy *= 0.85;
  }

  p.x = Math.max(VIEW.margin, Math.min(VIEW.width - VIEW.margin, p.x + p.vx * dt));
  p.y = Math.max(VIEW.hudTop + 24, Math.min(VIEW.height - VIEW.margin, p.y + p.vy * dt));

  p.trail.unshift({ x: p.x, y: p.y, lance: p.lanceTimer > 0 });
  if (p.trail.length > 14) p.trail.pop();

  p.fireTimer = Math.max(0, p.fireTimer - dt);
  const shouldFire = input ? p.autoFire || input.wantsFire() : false;
  if (shouldFire && p.fireTimer <= 0 && p.lanceTimer <= 0) {
    p.fireTimer = PLAYER_CFG.fireCooldown;
    firePlayerWeapons(world, aimAngle);
  }
}

function resolveAimAngle(world, input) {
  const p = world.player;
  if (input && input.pointer.active) {
    return Math.atan2(input.pointer.y - p.y, input.pointer.x - p.x);
  }
  let nearest = null;
  let bestDist = Infinity;
  for (const e of world.enemies) {
    const d = Math.hypot(e.x - p.x, e.y - p.y);
    if (d < bestDist) {
      bestDist = d;
      nearest = e;
    }
  }
  if (!nearest && world.boss) {
    nearest = world.boss;
  }
  if (nearest) {
    return Math.atan2(nearest.y - p.y, nearest.x - p.x);
  }
  return p.angle;
}

function updateComboDecay(world, dt) {
  if (world.comboTimer > 0) {
    world.comboTimer -= dt;
    if (world.comboTimer <= 0) {
      world.comboCount = 0;
      world.multiplier = 1;
    }
  }
}

function updateStars(world, dt) {
  for (const s of world.stars) {
    s.x -= s.speed * dt;
    if (s.x < -4) {
      s.x = VIEW.width + 4;
    }
  }
}

function updateVfx(world, dt) {
  for (let i = world.particles.length - 1; i >= 0; i--) {
    const pt = world.particles[i];
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vx *= Math.pow(0.18, dt);
    pt.vy *= Math.pow(0.18, dt);
    pt.life -= dt;
    if (pt.life <= 0) world.particles.splice(i, 1);
  }

  for (let i = world.rings.length - 1; i >= 0; i--) {
    const r = world.rings[i];
    r.elapsed += dt;
    if (r.elapsed >= r.duration) world.rings.splice(i, 1);
  }

  for (let i = world.popups.length - 1; i >= 0; i--) {
    const pop = world.popups[i];
    pop.y += pop.vy * dt;
    pop.life -= dt;
    if (pop.life <= 0) world.popups.splice(i, 1);
  }
}

function loadHiScore() {
  try {
    const raw = window.localStorage.getItem(SCORE_CFG.hiScoreKey);
    const val = Number(raw);
    return Number.isFinite(val) && val > 0 ? val : 24500;
  } catch {
    return 24500;
  }
}

function saveHiScore(value) {
  try {
    window.localStorage.setItem(SCORE_CFG.hiScoreKey, String(Math.floor(value)));
  } catch {
    // Offline or sandboxed storage disabled
  }
}
