// Entity factories for player, enemy archetypes, Helios Warden boss, projectiles, shards, and VFX.

import { PLAYER_CFG, VIEW } from './config.js';

export function createPlayer() {
  return {
    x: VIEW.width * 0.25,
    y: VIEW.height * 0.54,
    vx: 0,
    vy: 0,
    angle: 0,
    hitboxRadius: PLAYER_CFG.hitboxRadius,
    grazeRadius: PLAYER_CFG.grazeRadius,
    lives: PLAYER_CFG.maxLives,
    fireTimer: 0,
    invulnTimer: 0,
    lanceCharge: 65,
    lanceTimer: 0,
    lanceAngle: 0,
    grazeFlash: 0,
    autoFire: true,
    trail: [],
  };
}

export function createEnemy(kind, x, y, waveScale = 1, rng) {
  const baseAngle = rng ? rng.range(0, Math.PI * 2) : 0;
  if (kind === 'drifter') {
    return {
      kind,
      label: 'DRIFTER BOLT',
      x,
      y,
      vx: 0,
      vy: 0,
      radius: 19,
      hp: Math.round(28 * waveScale),
      maxHp: Math.round(28 * waveScale),
      score: 180,
      angle: baseAngle,
      fireTimer: rng ? rng.range(0.5, 1.3) : 0.9,
      phase: baseAngle,
      hitFlash: 0,
    };
  }
  if (kind === 'orbiter') {
    return {
      kind,
      label: 'ORBITER CROSS',
      x,
      y,
      vx: 0,
      vy: 0,
      radius: 23,
      hp: Math.round(52 * waveScale),
      maxHp: Math.round(52 * waveScale),
      score: 320,
      angle: baseAngle,
      fireTimer: rng ? rng.range(0.7, 1.5) : 1.0,
      phase: baseAngle,
      spinDir: rng && rng.next() > 0.5 ? 1 : -1,
      hitFlash: 0,
    };
  }
  if (kind === 'lancer') {
    return {
      kind,
      label: 'LANCER SPEAR',
      x,
      y,
      vx: 0,
      vy: 0,
      radius: 18,
      hp: Math.round(38 * waveScale),
      maxHp: Math.round(38 * waveScale),
      score: 360,
      angle: Math.PI,
      state: 'stalk',
      stateTimer: rng ? rng.range(0.7, 1.4) : 1.0,
      lockAngle: Math.PI,
      dashVx: 0,
      dashVy: 0,
      hitFlash: 0,
    };
  }
  return {
    kind: 'weaver',
    label: 'WEAVER SPIRAL',
    x,
    y,
    vx: 0,
    vy: 0,
    radius: 27,
    hp: Math.round(88 * waveScale),
    maxHp: Math.round(88 * waveScale),
    score: 540,
    angle: baseAngle,
    fireTimer: 0.45,
    spiralAngle: baseAngle,
    hitFlash: 0,
  };
}

export function createHeliosBoss(waveNumber) {
  const tier = Math.max(1, Math.floor(waveNumber / 5));
  const maxHp = 780 + (tier - 1) * 420;
  const pylons = [];
  for (let i = 0; i < 3; i++) {
    pylons.push({
      id: i,
      orbitOffset: (i * Math.PI * 2) / 3,
      orbitRadius: 96,
      x: VIEW.width * 0.74,
      y: VIEW.height * 0.52,
      radius: 20,
      hp: 150 + (tier - 1) * 70,
      maxHp: 150 + (tier - 1) * 70,
      alive: true,
      hitFlash: 0,
    });
  }
  return {
    name: tier > 1 ? `HELIOS WARDEN MK-${tier}` : 'HELIOS WARDEN',
    x: VIEW.width + 120,
    y: VIEW.height * 0.52,
    targetX: VIEW.width * 0.74,
    targetY: VIEW.height * 0.52,
    radius: 54,
    hp: maxHp,
    maxHp,
    score: 4500 * tier,
    angle: 0,
    pylonOrbit: 0,
    pylons,
    phase: 1,
    petalTimer: 0.7,
    beamState: 'cooldown',
    beamTimer: 2.2,
    beamAngle: Math.PI,
    beamSweepDir: 1,
    hitFlash: 0,
  };
}

export function createBullet({
  x,
  y,
  vx,
  vy,
  radius = 5,
  owner = 'enemy',
  damage = 12,
  color = '#ff2e63',
  source = 'ENEMY FIRE',
  life = 5.5,
}) {
  return {
    x,
    y,
    vx,
    vy,
    radius,
    owner,
    damage,
    color,
    source,
    life,
    grazed: false,
  };
}

export function createShard(x, y, vx, vy, value = 60) {
  return {
    x,
    y,
    vx,
    vy,
    value,
    radius: 7,
    life: 9.0,
    spin: (vx + vy) * 0.01,
  };
}

export function spawnParticles(world, x, y, color, count, speedMin = 60, speedMax = 280, size = 3.2) {
  for (let i = 0; i < count; i++) {
    const angle = world.rng.range(0, Math.PI * 2);
    const speed = world.rng.range(speedMin, speedMax);
    world.particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      size: world.rng.range(size * 0.6, size * 1.45),
      color,
      life: world.rng.range(0.22, 0.58),
      maxLife: 0.58,
    });
  }
}

export function spawnRing(world, x, y, color, startRadius, endRadius, duration = 0.34, lineWidth = 3) {
  world.rings.push({
    x,
    y,
    color,
    startRadius,
    endRadius,
    duration,
    elapsed: 0,
    lineWidth,
  });
}

export function spawnFloatingText(world, x, y, text, color = '#ffd166', scale = 1) {
  world.popups.push({
    x,
    y,
    vy: -48,
    text,
    color,
    scale,
    life: 0.85,
    maxLife: 0.85,
  });
}
