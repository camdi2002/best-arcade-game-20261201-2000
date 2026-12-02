// Combat physics: graze scoring, Phase Lance bullet-shatter, hit-stop, and death attribution.

import { PALETTE, PLAYER_CFG, SCORE_CFG, VIEW } from './config.js';
import { createBullet, createShard, spawnFloatingText, spawnParticles, spawnRing } from './entities.js';

export function triggerPhaseLance(world, aimAngle) {
  const p = world.player;
  if (p.lanceCharge < PLAYER_CFG.lanceCost || p.lanceTimer > 0) return false;
  p.lanceCharge = 0;
  p.lanceTimer = PLAYER_CFG.lanceDuration;
  p.lanceAngle = aimAngle;
  p.invulnTimer = Math.max(p.invulnTimer, PLAYER_CFG.lanceDuration + 0.14);
  world.audio.playLance();
  world.shake = Math.max(world.shake, 8);
  spawnRing(world, p.x, p.y, PALETTE.lanceGold, 16, PLAYER_CFG.lanceShatterRadius, 0.3, 4);
  shatterBulletsAroundPlayer(world);
  return true;
}

export function shatterBulletsAroundPlayer(world) {
  const p = world.player;
  let shattered = 0;
  for (let i = world.bullets.length - 1; i >= 0; i--) {
    const b = world.bullets[i];
    if (b.owner !== 'enemy') continue;
    const dist = Math.hypot(b.x - p.x, b.y - p.y);
    if (dist <= PLAYER_CFG.lanceShatterRadius) {
      world.bullets.splice(i, 1);
      shattered++;
      const angle = Math.atan2(b.y - p.y, b.x - p.x);
      world.shards.push(
        createShard(
          b.x,
          b.y,
          Math.cos(angle) * 140,
          Math.sin(angle) * 140,
          SCORE_CFG.shardPoints
        )
      );
      spawnParticles(world, b.x, b.y, PALETTE.lanceGold, 4, 40, 180, 2.8);
    }
  }
  if (shattered > 0) {
    world.shatters += shattered;
    const bonus = shattered * SCORE_CFG.shatterBonus * world.multiplier;
    addScore(world, bonus);
    bumpCombo(world, Math.min(4, Math.ceil(shattered / 3)));
    world.hitStop = Math.max(world.hitStop, 0.036);
    world.audio.playShatter(shattered);
    spawnFloatingText(world, p.x, p.y - 34, `SHATTER x${shattered} +${bonus}`, PALETTE.lanceGold, 1.15);
  }
}

export function firePlayerWeapons(world, aimAngle) {
  const p = world.player;
  const perpX = -Math.sin(aimAngle) * 9;
  const perpY = Math.cos(aimAngle) * 9;
  const vx = Math.cos(aimAngle) * PLAYER_CFG.bulletSpeed;
  const vy = Math.sin(aimAngle) * PLAYER_CFG.bulletSpeed;
  for (const side of [-1, 1]) {
    world.bullets.push(
      createBullet({
        x: p.x + Math.cos(aimAngle) * 18 + perpX * side,
        y: p.y + Math.sin(aimAngle) * 18 + perpY * side,
        vx,
        vy,
        radius: 4.2,
        owner: 'player',
        damage: PLAYER_CFG.bulletDamage,
        color: PALETTE.playerHull,
        source: 'PLAYER',
        life: 1.6,
      })
    );
  }
  world.audio.playShot();
}

export function updateCombat(world, dt) {
  const p = world.player;

  if (p.lanceTimer > 0) {
    shatterBulletsAroundPlayer(world);
    damageEnemiesWithLance(world);
  }

  // Update bullets and test collisions / grazing
  for (let i = world.bullets.length - 1; i >= 0; i--) {
    const b = world.bullets[i];
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.life -= dt;
    if (
      b.life <= 0 ||
      b.x < -40 ||
      b.x > VIEW.width + 40 ||
      b.y < VIEW.hudTop - 40 ||
      b.y > VIEW.height + 40
    ) {
      world.bullets.splice(i, 1);
      continue;
    }

    if (b.owner === 'player') {
      if (hitEnemiesWithBullet(world, b)) {
        world.bullets.splice(i, 1);
      }
      continue;
    }

    const dist = Math.hypot(b.x - p.x, b.y - p.y);
    if (!b.grazed && dist <= p.grazeRadius + b.radius && dist > p.hitboxRadius + b.radius) {
      b.grazed = true;
      registerGraze(world, b.x, b.y);
    }

    if (p.invulnTimer <= 0 && dist <= p.hitboxRadius + b.radius - 1) {
      world.bullets.splice(i, 1);
      damagePlayer(world, b.source, b.x, b.y);
      return;
    }
  }

  // Enemy hull collisions
  if (p.invulnTimer <= 0) {
    for (const e of world.enemies) {
      const dist = Math.hypot(e.x - p.x, e.y - p.y);
      if (dist <= e.radius + p.hitboxRadius) {
        damagePlayer(world, e.label, e.x, e.y);
        return;
      }
    }
    if (world.boss) {
      const b = world.boss;
      if (Math.hypot(b.x - p.x, b.y - p.y) <= b.radius + p.hitboxRadius) {
        damagePlayer(world, 'HELIOS WARDEN CORE', b.x, b.y);
        return;
      }
      if (b.beamState === 'firing' && isPointOnSolarBeam(p.x, p.y, b.x, b.y, b.beamAngle, 16)) {
        damagePlayer(world, 'WARDEN SOLAR BEAM', p.x, p.y);
        return;
      }
    }
  }

  // Magnetized Prism Shards
  for (let i = world.shards.length - 1; i >= 0; i--) {
    const s = world.shards[i];
    s.life -= dt;
    s.spin += dt * 7;
    const dx = p.x - s.x;
    const dy = p.y - s.y;
    const dist = Math.hypot(dx, dy) || 1;
    if (dist < 240) {
      const pull = (1 - dist / 240) * 1450 + 260;
      s.vx += (dx / dist) * pull * dt;
      s.vy += (dy / dist) * pull * dt;
    }
    s.vx *= Math.pow(0.25, dt);
    s.vy *= Math.pow(0.25, dt);
    s.x += s.vx * dt;
    s.y += s.vy * dt;

    if (dist <= 24) {
      world.shards.splice(i, 1);
      const pts = s.value * world.multiplier;
      addScore(world, pts);
      world.audio.playShard();
      p.lanceCharge = Math.min(PLAYER_CFG.lanceMaxCharge, p.lanceCharge + 3.5);
    } else if (s.life <= 0) {
      world.shards.splice(i, 1);
    }
  }
}

function hitEnemiesWithBullet(world, b) {
  for (let j = world.enemies.length - 1; j >= 0; j--) {
    const e = world.enemies[j];
    if (Math.hypot(b.x - e.x, b.y - e.y) <= e.radius + b.radius) {
      e.hp -= b.damage;
      e.hitFlash = 1;
      spawnParticles(world, b.x, b.y, PALETTE.playerHull, 3, 40, 140, 2.2);
      if (e.hp <= 0) {
        destroyEnemy(world, j);
      }
      return true;
    }
  }

  if (world.boss) {
    const boss = world.boss;
    for (const pylon of boss.pylons) {
      if (!pylon.alive) continue;
      if (Math.hypot(b.x - pylon.x, b.y - pylon.y) <= pylon.radius + b.radius) {
        pylon.hp -= b.damage;
        pylon.hitFlash = 1;
        spawnParticles(world, b.x, b.y, PALETTE.lanceGold, 3, 50, 160, 2.4);
        if (pylon.hp <= 0) {
          pylon.alive = false;
          const pts = 900 * world.multiplier;
          addScore(world, pts);
          bumpCombo(world, 2);
          world.hitStop = 0.045;
          world.shake = Math.max(world.shake, 11);
          world.audio.playEnemyKill(false);
          spawnRing(world, pylon.x, pylon.y, PALETTE.lanceGold, 10, 88, 0.4, 4);
          spawnParticles(world, pylon.x, pylon.y, PALETTE.lanceGold, 22, 80, 320, 4);
          spawnFloatingText(world, pylon.x, pylon.y - 16, `PYLON BROKEN +${pts}`, PALETTE.lanceGold, 1.15);
        }
        return true;
      }
    }

    if (Math.hypot(b.x - boss.x, b.y - boss.y) <= boss.radius + b.radius) {
      const activePylons = boss.pylons.filter((py) => py.alive).length;
      const armorFactor = activePylons > 0 ? 0.55 : 1.0;
      boss.hp -= b.damage * armorFactor;
      boss.hitFlash = 1;
      spawnParticles(world, b.x, b.y, PALETTE.threatOrange, 3, 40, 140, 2.4);
      if (boss.hp <= 0) {
        destroyBoss(world);
      }
      return true;
    }
  }
  return false;
}

function damageEnemiesWithLance(world) {
  const p = world.player;
  for (let j = world.enemies.length - 1; j >= 0; j--) {
    const e = world.enemies[j];
    if (Math.hypot(e.x - p.x, e.y - p.y) <= e.radius + 36) {
      e.hp -= 55;
      e.hitFlash = 1;
      if (e.hp <= 0) {
        destroyEnemy(world, j);
      }
    }
  }
}

function destroyEnemy(world, index) {
  const e = world.enemies.splice(index, 1)[0];
  const pts = e.score * world.multiplier;
  addScore(world, pts);
  bumpCombo(world, 1);
  world.kills += 1;
  world.player.lanceCharge = Math.min(PLAYER_CFG.lanceMaxCharge, world.player.lanceCharge + PLAYER_CFG.lanceKillGain);
  world.shake = Math.max(world.shake, 5.5);
  world.audio.playEnemyKill(false);
  spawnRing(world, e.x, e.y, PALETTE.threatCoral, 8, 56, 0.28, 3);
  spawnParticles(world, e.x, e.y, PALETTE.threatOrange, 16, 70, 280, 3.6);
  for (let k = 0; k < 3; k++) {
    const a = world.rng.range(0, Math.PI * 2);
    world.shards.push(createShard(e.x, e.y, Math.cos(a) * 110, Math.sin(a) * 110, SCORE_CFG.shardPoints));
  }
  spawnFloatingText(world, e.x, e.y - 12, `+${pts}`, '#ffffff', 0.95);
}

function destroyBoss(world) {
  const boss = world.boss;
  if (!boss) return;
  world.boss = null;
  const pts = boss.score * world.multiplier;
  addScore(world, pts);
  bumpCombo(world, 4);
  world.hitStop = 0.09;
  world.shake = 18;
  world.audio.playEnemyKill(true);
  world.bullets = world.bullets.filter((b) => b.owner === 'player');
  spawnRing(world, boss.x, boss.y, PALETTE.lanceGold, 20, 220, 0.65, 6);
  spawnParticles(world, boss.x, boss.y, PALETTE.lanceGold, 56, 100, 480, 5);
  spawnParticles(world, boss.x, boss.y, PALETTE.threatCrimson, 36, 80, 380, 4.2);
  for (let k = 0; k < 18; k++) {
    const a = (k * Math.PI * 2) / 18;
    world.shards.push(createShard(boss.x, boss.y, Math.cos(a) * 210, Math.sin(a) * 210, SCORE_CFG.shardPoints * 2));
  }
  spawnFloatingText(world, boss.x, boss.y - 24, `WARDEN SHATTERED +${pts}`, PALETTE.lanceGold, 1.45);
  world.waveClearDelay = 1.6;
}

export function registerGraze(world, bx, by) {
  const p = world.player;
  p.grazeFlash = 1;
  p.lanceCharge = Math.min(PLAYER_CFG.lanceMaxCharge, p.lanceCharge + PLAYER_CFG.lanceGrazeGain);
  world.grazeCount += 1;
  bumpCombo(world, 1);
  const pts = SCORE_CFG.grazePoints * world.multiplier;
  addScore(world, pts);
  world.audio.playGraze(world.multiplier);
  spawnParticles(world, (p.x + bx) * 0.5, (p.y + by) * 0.5, PALETTE.grazeRing, 4, 50, 160, 2.2);
}

export function damagePlayer(world, cause, impactX, impactY) {
  const p = world.player;
  p.lives -= 1;
  p.invulnTimer = PLAYER_CFG.invulnDuration;
  world.multiplier = Math.max(1, Math.floor(world.multiplier * 0.5));
  world.comboTimer = 0;
  world.lastDeathCause = cause;
  world.deathBannerTimer = 2.2;
  world.deathImpact = { x: impactX, y: impactY, timer: 1.2 };
  world.hitStop = 0.085;
  world.shake = 16;
  world.audio.playPlayerHit();
  spawnRing(world, p.x, p.y, PALETTE.threatCrimson, 10, 150, 0.45, 5);
  spawnParticles(world, p.x, p.y, PALETTE.threatCrimson, 32, 80, 360, 4.2);
  spawnParticles(world, p.x, p.y, PALETTE.playerHull, 20, 60, 280, 3.2);

  // Clear nearby enemy bullets on respawn for fair recovery
  world.bullets = world.bullets.filter(
    (b) => b.owner === 'player' || Math.hypot(b.x - p.x, b.y - p.y) > 220
  );

  if (p.lives <= 0) {
    world.mode = 'GAME_OVER';
    world.saveHiScore();
  }
}

export function addScore(world, points) {
  world.score += Math.round(points);
  if (world.score > world.hiScore) {
    world.hiScore = world.score;
    world.isNewRecord = true;
  }
}

export function bumpCombo(world, step = 1) {
  world.comboCount += step;
  world.comboTimer = SCORE_CFG.comboDecayTime;
  const nextMult = Math.min(SCORE_CFG.maxMultiplier, 1 + Math.floor(world.comboCount / 4));
  if (nextMult > world.multiplier) {
    world.multiplier = nextMult;
  }
  if (world.multiplier > world.maxMultiplier) {
    world.maxMultiplier = world.multiplier;
  }
}

function isPointOnSolarBeam(px, py, ox, oy, angle, halfWidth) {
  const dx = px - ox;
  const dy = py - oy;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const along = dx * cos + dy * sin;
  if (along < 40 || along > 1400) return false;
  const perp = Math.abs(-dx * sin + dy * cos);
  return perp <= halfWidth;
}
