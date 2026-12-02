// Deterministic screenshot scene director driven by the real game simulation.

import { createBullet, createEnemy, createShard, spawnFloatingText, spawnParticles, spawnRing } from './entities.js';
import { PALETTE, VIEW } from './config.js';
import { damagePlayer, registerGraze, triggerPhaseLance } from './combat.js';
import { startWave } from './waves.js';
import { resetRun, stepWorld } from './world.js';

export function prepareShotScene(world, shotName, seed = 1) {
  const dt = 1 / 60;

  if (shotName === 'title') {
    resetRun(world, seed);
    startWave(world, 4);
    for (let i = 0; i < 110; i++) stepWorld(world, null, dt);
    world.mode = 'TITLE';
    world.score = 0;
    world.hiScore = 84620;
    return;
  }

  if (shotName === 'cover') {
    resetRun(world, seed);
    startWave(world, 4);
    world.waveBannerTimer = 0;
    world.score = 48720;
    world.hiScore = 84620;
    world.multiplier = 12;
    world.maxMultiplier = 12;
    world.comboCount = 46;
    world.comboTimer = 3.5;
    world.grazeCount = 38;
    world.shatters = 24;
    world.player.x = 380;
    world.player.y = 405;
    world.player.lives = 3;
    world.player.lanceCharge = 100;
    world.enemies = [
      createEnemy('weaver', 890, 240, 1.4, world.rng),
      createEnemy('weaver', 960, 505, 1.4, world.rng),
      createEnemy('orbiter', 705, 290, 1.4, world.rng),
      createEnemy('lancer', 765, 470, 1.4, world.rng),
      createEnemy('drifter', 610, 195, 1.4, world.rng),
      createEnemy('drifter', 645, 575, 1.4, world.rng),
    ];
    // Put lancer into telegraphed laser lock for dramatic readability
    world.enemies[3].state = 'telegraph';
    world.enemies[3].stateTimer = 0.35;
    world.enemies[3].lockAngle = Math.atan2(world.player.y - 470, world.player.x - 765);
    world.enemies[3].angle = world.enemies[3].lockAngle;

    for (let i = 0; i < 95; i++) {
      world.player.invulnTimer = 0.5;
      stepWorld(world, null, dt);
      world.player.x = 390 + Math.sin(i * 0.06) * 28;
      world.player.y = 400 + Math.cos(i * 0.05) * 22;
      if (i % 7 === 0) {
        const a = Math.atan2(world.enemies[2].y - world.player.y, world.enemies[2].x - world.player.x);
        world.player.angle = a;
        world.bullets.push(
          createBullet({
            x: world.player.x + Math.cos(a) * 22,
            y: world.player.y + Math.sin(a) * 22,
            vx: Math.cos(a) * 900,
            vy: Math.sin(a) * 900,
            owner: 'player',
            color: PALETTE.playerHull,
          })
        );
      }
    }
    world.player.invulnTimer = 0;
    world.player.lanceCharge = 100;
    world.popups = [];
    triggerPhaseLance(world, -0.18);
    world.popups = [];
    // Keep lancer in crisp telegraphed laser aim for dramatic visual clarity
    const lancer = world.enemies.find((e) => e.kind === 'lancer');
    if (lancer) {
      lancer.state = 'telegraph';
      lancer.stateTimer = 0.4;
      lancer.lockAngle = Math.atan2(world.player.y - lancer.y, world.player.x - lancer.x);
      lancer.angle = lancer.lockAngle;
    }
    registerGraze(world, world.player.x + 28, world.player.y - 16);
    for (let k = 0; k < 10; k++) {
      const a = (k * Math.PI * 2) / 10;
      world.shards.push(
        createShard(world.player.x + Math.cos(a) * 115, world.player.y + Math.sin(a) * 95, 0, 0, 60)
      );
    }
    spawnRing(world, 705, 290, PALETTE.threatCoral, 14, 72, 0.35, 3.5);
    spawnParticles(world, 705, 290, PALETTE.lanceGold, 22, 60, 240, 3.8);
    spawnFloatingText(world, world.player.x + 12, world.player.y - 54, 'SHATTER x9 +4320', PALETTE.lanceGold, 1.25);
    return;
  }

  if (shotName === 'boss') {
    resetRun(world, seed);
    startWave(world, 5);
    world.waveBannerTimer = 0;
    world.score = 92450;
    world.hiScore = 92450;
    world.isNewRecord = true;
    world.multiplier = 14;
    world.maxMultiplier = 14;
    world.comboCount = 54;
    world.comboTimer = 3.6;
    world.grazeCount = 61;
    world.shatters = 39;
    world.player.x = 310;
    world.player.y = 470;
    world.player.lives = 2;
    world.player.lanceCharge = 100;

    if (world.boss) {
      world.boss.x = VIEW.width * 0.75;
      world.boss.y = VIEW.height * 0.49;
      world.boss.hp = Math.round(world.boss.maxHp * 0.42);
      world.boss.phase = 2;
      world.boss.pylons[0].alive = false;
      world.boss.beamState = 'firing';
      world.boss.beamTimer = 0.85;
      world.boss.beamAngle = Math.PI - 0.28;
    }

    for (let i = 0; i < 115; i++) {
      world.player.invulnTimer = 0.5;
      stepWorld(world, null, dt);
      world.player.x = 310;
      world.player.y = 485;
      if (world.boss) {
        world.boss.beamState = 'firing';
        world.boss.beamAngle = Math.PI - 0.34;
        const a = Math.atan2(world.boss.y - world.player.y, world.boss.x - world.player.x);
        world.player.angle = a;
        if (i % 6 === 0) {
          world.bullets.push(
            createBullet({
              x: world.player.x + Math.cos(a) * 24,
              y: world.player.y + Math.sin(a) * 24,
              vx: Math.cos(a) * 920,
              vy: Math.sin(a) * 920,
              owner: 'player',
              color: PALETTE.playerHull,
            })
          );
        }
      }
    }
    world.player.invulnTimer = 0;
    world.player.grazeFlash = 0.95;
    spawnRing(world, world.boss.x - 52, world.boss.y + 18, PALETTE.lanceGold, 10, 68, 0.35, 3.5);
    spawnFloatingText(world, world.player.x + 12, world.player.y - 52, 'GRAZE x14 +350', PALETTE.lanceGold, 1.15);
    return;
  }

  if (shotName === 'gameover') {
    resetRun(world, seed);
    startWave(world, 5);
    world.waveBannerTimer = 0;
    world.score = 114840;
    world.hiScore = 114840;
    world.isNewRecord = true;
    world.multiplier = 14;
    world.maxMultiplier = 16;
    world.grazeCount = 74;
    world.shatters = 48;
    world.player.x = 340;
    world.player.y = 420;
    world.player.lives = 1;
    if (world.boss) {
      world.boss.x = VIEW.width * 0.76;
      world.boss.y = VIEW.height * 0.5;
      world.boss.hp = Math.round(world.boss.maxHp * 0.28);
      world.boss.phase = 2;
      world.boss.beamState = 'firing';
      world.boss.beamAngle = Math.atan2(world.player.y - world.boss.y, world.player.x - world.boss.x);
    }
    for (let i = 0; i < 40; i++) {
      world.player.invulnTimer = 0.5;
      stepWorld(world, null, dt);
    }
    world.player.invulnTimer = 0;
    damagePlayer(world, 'WARDEN SOLAR BEAM', world.player.x, world.player.y);
  }
}
