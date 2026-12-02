// Escalating wave director, enemy AI behaviors, and Helios Warden boss controller.

import { PALETTE, VIEW, WAVE_DEFS } from './config.js';
import { createBullet, createEnemy, createHeliosBoss, spawnRing } from './entities.js';

export function getWaveDefinition(waveNumber) {
  const index = (waveNumber - 1) % WAVE_DEFS.length;
  const loop = Math.floor((waveNumber - 1) / WAVE_DEFS.length);
  const base = WAVE_DEFS[index];
  if (base.boss) {
    return { name: loop > 0 ? `HELIOS WARDEN MK-${loop + 1}` : base.name, boss: true, queue: [] };
  }
  const queue = [];
  const add = (kind, count) => {
    for (let i = 0; i < count; i++) queue.push(kind);
  };
  add('drifter', base.drifters + loop * 2);
  add('orbiter', base.orbiters + loop * 2);
  add('lancer', base.lancers + loop * 2);
  add('weaver', base.weavers + loop);
  return { name: base.name, boss: false, queue };
}

export function startWave(world, waveNumber) {
  world.wave = waveNumber;
  const def = getWaveDefinition(waveNumber);
  world.waveName = def.name;
  world.waveBannerTimer = 2.4;
  world.spawnQueue = def.queue.slice();
  world.spawnTimer = 0.25;
  world.boss = null;

  if (def.boss) {
    world.boss = createHeliosBoss(waveNumber);
    world.audio.playBossWarning();
  }
}

export function updateWaveDirector(world, dt) {
  if (world.waveBannerTimer > 0) {
    world.waveBannerTimer = Math.max(0, world.waveBannerTimer - dt);
  }

  if (world.boss) {
    updateBoss(world, dt);
    return;
  }

  if (world.spawnQueue.length > 0) {
    world.spawnTimer -= dt;
    const maxActive = Math.min(11, 5 + Math.floor(world.wave * 0.9));
    if (world.spawnTimer <= 0 && world.enemies.length < maxActive) {
      const kind = world.spawnQueue.shift();
      const spawnPos = pickEdgeSpawn(world.rng);
      const scale = 1 + (world.wave - 1) * 0.12;
      world.enemies.push(createEnemy(kind, spawnPos.x, spawnPos.y, scale, world.rng));
      world.spawnTimer = Math.max(0.28, 0.72 - world.wave * 0.035);
    }
  } else if (world.enemies.length === 0) {
    world.waveClearDelay -= dt;
    if (world.waveClearDelay <= 0) {
      world.audio.playWaveClear();
      world.waveClearDelay = 1.25;
      startWave(world, world.wave + 1);
    }
  }
}

function pickEdgeSpawn(rng) {
  const edge = rng.int(0, 2);
  if (edge === 0) {
    return { x: VIEW.width + 36, y: rng.range(VIEW.hudTop + 55, VIEW.height - 55) };
  }
  if (edge === 1) {
    return { x: rng.range(VIEW.width * 0.48, VIEW.width - 60), y: VIEW.hudTop - 32 };
  }
  return { x: rng.range(VIEW.width * 0.48, VIEW.width - 60), y: VIEW.height + 32 };
}

export function updateEnemies(world, dt) {
  const p = world.player;
  for (const e of world.enemies) {
    e.hitFlash = Math.max(0, e.hitFlash - dt * 5.5);
    const dx = p.x - e.x;
    const dy = p.y - e.y;
    const dist = Math.hypot(dx, dy) || 1;
    const toPlayer = Math.atan2(dy, dx);

    if (e.kind === 'drifter') {
      e.phase += dt * 2.2;
      const desiredX = p.x + Math.cos(e.phase * 0.7) * 280;
      const desiredY = p.y + Math.sin(e.phase) * 190;
      e.vx += ((desiredX - e.x) * 1.4 - e.vx) * Math.min(1, dt * 2.4);
      e.vy += ((desiredY - e.y) * 1.4 - e.vy) * Math.min(1, dt * 2.4);
      e.x += e.vx * dt;
      e.y += e.vy * dt;
      e.angle = toPlayer;
      e.fireTimer -= dt;
      if (e.fireTimer <= 0) {
        e.fireTimer = Math.max(1.05, 1.75 - world.wave * 0.05);
        for (const offset of [-0.12, 0.12]) {
          const a = toPlayer + offset;
          world.bullets.push(
            createBullet({
              x: e.x + Math.cos(a) * 18,
              y: e.y + Math.sin(a) * 18,
              vx: Math.cos(a) * 265,
              vy: Math.sin(a) * 265,
              radius: 5.5,
              color: PALETTE.threatOrange,
              source: 'DRIFTER BOLT',
            })
          );
        }
      }
    } else if (e.kind === 'orbiter') {
      e.phase += dt * 1.4 * e.spinDir;
      e.angle += dt * 2.3 * e.spinDir;
      const anchorX = VIEW.width * 0.62 + Math.cos(e.phase) * 240;
      const anchorY = VIEW.height * 0.52 + Math.sin(e.phase * 1.3) * 200;
      e.x += (anchorX - e.x) * Math.min(1, dt * 2.1);
      e.y += (anchorY - e.y) * Math.min(1, dt * 2.1);
      e.fireTimer -= dt;
      if (e.fireTimer <= 0) {
        e.fireTimer = Math.max(1.25, 1.95 - world.wave * 0.04);
        const spokes = world.wave >= 4 ? 6 : 4;
        for (let i = 0; i < spokes; i++) {
          const a = e.angle + (i * Math.PI * 2) / spokes;
          world.bullets.push(
            createBullet({
              x: e.x + Math.cos(a) * 18,
              y: e.y + Math.sin(a) * 18,
              vx: Math.cos(a) * 220,
              vy: Math.sin(a) * 220,
              radius: 6,
              color: PALETTE.threatViolet,
              source: 'ORBITER CROSS',
            })
          );
        }
      }
    } else if (e.kind === 'lancer') {
      e.stateTimer -= dt;
      if (e.state === 'stalk') {
        const targetX = Math.max(VIEW.width * 0.45, Math.min(VIEW.width - 70, e.x + (p.x + 260 - e.x) * dt * 1.4));
        const targetY = e.y + (p.y - e.y) * dt * 1.8;
        e.x = targetX;
        e.y = targetY;
        e.angle = toPlayer;
        if (e.stateTimer <= 0) {
          e.state = 'telegraph';
          e.stateTimer = 0.65;
          e.lockAngle = toPlayer;
          e.angle = toPlayer;
        }
      } else if (e.state === 'telegraph') {
        e.angle = e.lockAngle;
        if (e.stateTimer <= 0) {
          e.state = 'dash';
          e.stateTimer = 0.48;
          e.dashVx = Math.cos(e.lockAngle) * 760;
          e.dashVy = Math.sin(e.lockAngle) * 760;
          spawnRing(world, e.x, e.y, PALETTE.threatCrimson, 12, 46, 0.24, 2.5);
        }
      } else {
        e.x += e.dashVx * dt;
        e.y += e.dashVy * dt;
        if (e.stateTimer <= 0) {
          e.state = 'stalk';
          e.stateTimer = 1.35;
        }
      }
    } else if (e.kind === 'weaver') {
      e.angle += dt * 1.1;
      const targetX = VIEW.width * 0.72 + Math.cos(world.time * 0.65 + e.spiralAngle) * 170;
      const targetY = VIEW.height * 0.52 + Math.sin(world.time * 0.85 + e.spiralAngle) * 185;
      e.x += (targetX - e.x) * Math.min(1, dt * 1.6);
      e.y += (targetY - e.y) * Math.min(1, dt * 1.6);
      e.fireTimer -= dt;
      if (e.fireTimer <= 0) {
        e.fireTimer = 0.34;
        e.spiralAngle += 0.38;
        for (let k = 0; k < 3; k++) {
          const a = e.spiralAngle + (k * Math.PI * 2) / 3;
          world.bullets.push(
            createBullet({
              x: e.x + Math.cos(a) * 22,
              y: e.y + Math.sin(a) * 22,
              vx: Math.cos(a) * 205,
              vy: Math.sin(a) * 205,
              radius: 5.5,
              color: PALETTE.threatCrimson,
              source: 'WEAVER SPIRAL',
            })
          );
        }
      }
    }

    e.x = Math.max(VIEW.margin, Math.min(VIEW.width - VIEW.margin, e.x));
    e.y = Math.max(VIEW.hudTop + 26, Math.min(VIEW.height - VIEW.margin, e.y));
    if (dist < 4) e.x += 4;
  }
}

function updateBoss(world, dt) {
  const b = world.boss;
  if (!b) return;
  b.hitFlash = Math.max(0, b.hitFlash - dt * 5);
  b.phase = b.hp < b.maxHp * 0.5 ? 2 : 1;
  b.angle += dt * (b.phase === 2 ? 1.55 : 0.85);
  b.pylonOrbit += dt * (b.phase === 2 ? 1.45 : 0.95);

  b.targetX = VIEW.width * 0.74 + Math.cos(world.time * 0.6) * 58;
  b.targetY = VIEW.height * 0.53 + Math.sin(world.time * 0.95) * 135;
  b.x += (b.targetX - b.x) * Math.min(1, dt * 2.2);
  b.y += (b.targetY - b.y) * Math.min(1, dt * 2.2);

  for (const pylon of b.pylons) {
    if (!pylon.alive) continue;
    pylon.hitFlash = Math.max(0, pylon.hitFlash - dt * 5);
    const a = b.pylonOrbit + pylon.orbitOffset;
    pylon.x = b.x + Math.cos(a) * pylon.orbitRadius;
    pylon.y = b.y + Math.sin(a) * pylon.orbitRadius;
  }

  // Radial bullet petals
  b.petalTimer -= dt;
  if (b.petalTimer <= 0) {
    b.petalTimer = b.phase === 2 ? 0.44 : 0.66;
    const petals = b.phase === 2 ? 12 : 9;
    const speed = b.phase === 2 ? 255 : 215;
    for (let i = 0; i < petals; i++) {
      const a = b.angle + (i * Math.PI * 2) / petals;
      world.bullets.push(
        createBullet({
          x: b.x + Math.cos(a) * (b.radius + 6),
          y: b.y + Math.sin(a) * (b.radius + 6),
          vx: Math.cos(a) * speed,
          vy: Math.sin(a) * speed,
          radius: 6,
          color: i % 2 === 0 ? PALETTE.threatCrimson : PALETTE.threatOrange,
          source: 'WARDEN SOLAR PETAL',
        })
      );
    }
  }

  // Telegraphed sweeping Solar Beam
  b.beamTimer -= dt;
  if (b.beamState === 'cooldown') {
    if (b.beamTimer <= 0) {
      b.beamState = 'telegraph';
      b.beamTimer = 0.95;
      const toPlayer = Math.atan2(world.player.y - b.y, world.player.x - b.x);
      b.beamSweepDir = world.rng.next() > 0.5 ? 1 : -1;
      b.beamAngle = toPlayer - b.beamSweepDir * 0.42;
    }
  } else if (b.beamState === 'telegraph') {
    if (b.beamTimer <= 0) {
      b.beamState = 'firing';
      b.beamTimer = b.phase === 2 ? 1.55 : 1.25;
      world.shake = Math.max(world.shake, 7);
    }
  } else if (b.beamState === 'firing') {
    b.beamAngle += b.beamSweepDir * dt * (b.phase === 2 ? 0.72 : 0.55);
    if (b.beamTimer <= 0) {
      b.beamState = 'cooldown';
      b.beamTimer = b.phase === 2 ? 2.1 : 2.9;
    }
  }
}
