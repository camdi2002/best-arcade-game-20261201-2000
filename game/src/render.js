// High-contrast layered Canvas 2D renderer for SOLSTICE LANCE.

import { PALETTE, VIEW } from './config.js';
import { renderHud } from './hud.js';

export function renderGame(ctx, world) {
  ctx.save();

  if (world.shake > 0.2) {
    const sx = (Math.sin(world.time * 97) * world.shake) | 0;
    const sy = (Math.cos(world.time * 113) * world.shake) | 0;
    ctx.translate(sx, sy);
  }

  drawBackdrop(ctx, world);
  drawRings(ctx, world);
  drawShards(ctx, world);
  drawEnemies(ctx, world);
  if (world.boss) drawBoss(ctx, world.boss, world.time);
  drawBullets(ctx, world);
  if (world.mode !== 'TITLE') drawPlayer(ctx, world);
  drawParticles(ctx, world);
  drawDeathImpact(ctx, world);
  drawPopups(ctx, world);

  ctx.restore();

  renderHud(ctx, world);
}

function drawBackdrop(ctx, world) {
  const bg = ctx.createRadialGradient(
    VIEW.width * 0.62,
    VIEW.height * 0.5,
    60,
    VIEW.width * 0.52,
    VIEW.height * 0.5,
    VIEW.width * 0.78
  );
  bg.addColorStop(0, PALETTE.voidHalo);
  bg.addColorStop(0.5, PALETTE.voidMid);
  bg.addColorStop(1, PALETTE.voidDeep);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  // Subtle geometric celestial astrolabe rings
  ctx.save();
  ctx.translate(VIEW.width * 0.64, VIEW.height * 0.52);
  ctx.strokeStyle = PALETTE.gridLine;
  ctx.lineWidth = 1.2;
  for (const r of [140, 260, 390, 530]) {
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.rotate(world.time * 0.06);
  ctx.strokeStyle = PALETTE.gridAccent;
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 140, Math.sin(a) * 140);
    ctx.lineTo(Math.cos(a) * 530, Math.sin(a) * 530);
    ctx.stroke();
  }
  ctx.restore();

  // Parallax starfield
  for (const s of world.stars) {
    ctx.globalAlpha = s.alpha;
    ctx.fillStyle = s.tint;
    ctx.fillRect(s.x, s.y, s.size, s.size);
  }
  ctx.globalAlpha = 1;
}

function drawPlayer(ctx, world) {
  const p = world.player;
  const isLance = p.lanceTimer > 0;
  const flicker = p.invulnTimer > 0 && !isLance && Math.floor(world.time * 22) % 2 === 0;

  // Motion trail
  for (let i = 0; i < p.trail.length; i++) {
    const t = p.trail[i];
    const ratio = 1 - i / p.trail.length;
    ctx.beginPath();
    ctx.arc(t.x, t.y, (t.lance ? 14 : 7) * ratio, 0, Math.PI * 2);
    ctx.fillStyle = t.lance
      ? `rgba(255, 209, 102, ${0.42 * ratio})`
      : `rgba(34, 243, 255, ${0.26 * ratio})`;
    ctx.fill();
  }

  // Visible Graze Ring (high-clarity risk-reward feedback)
  ctx.save();
  ctx.translate(p.x, p.y);
  const grazeAlpha = 0.24 + p.grazeFlash * 0.65;
  ctx.strokeStyle = p.grazeFlash > 0.15 ? PALETTE.grazeRing : 'rgba(34, 243, 255, 0.34)';
  ctx.lineWidth = p.grazeFlash > 0.15 ? 2.6 : 1.4;
  ctx.setLineDash([7, 6]);
  ctx.beginPath();
  ctx.arc(0, 0, p.grazeRadius, world.time * 1.4, world.time * 1.4 + Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  if (p.grazeFlash > 0.05) {
    ctx.fillStyle = `rgba(255, 190, 59, ${0.14 * grazeAlpha})`;
    ctx.beginPath();
    ctx.arc(0, 0, p.grazeRadius, 0, Math.PI * 2);
    ctx.fill();
  }

  // Nearest-threat directional arc on the graze ring (keeps eye on nearest danger)
  let nearestThreatAngle = null;
  let nearestThreatDist = 260;
  for (const b of world.bullets) {
    if (b.owner !== 'enemy') continue;
    const d = Math.hypot(b.x - p.x, b.y - p.y);
    if (d < nearestThreatDist) {
      nearestThreatDist = d;
      nearestThreatAngle = Math.atan2(b.y - p.y, b.x - p.x);
    }
  }
  if (nearestThreatAngle !== null) {
    ctx.strokeStyle = PALETTE.threatCrimson;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(0, 0, p.grazeRadius + 5, nearestThreatAngle - 0.32, nearestThreatAngle + 0.32);
    ctx.stroke();
  }

  // Phase Lance spear-cone aura
  if (isLance) {
    ctx.save();
    ctx.rotate(p.lanceAngle);
    ctx.fillStyle = 'rgba(255, 209, 102, 0.36)';
    ctx.beginPath();
    ctx.moveTo(74, 0);
    ctx.lineTo(-32, -34);
    ctx.lineTo(-14, 0);
    ctx.lineTo(-32, 34);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = PALETTE.lanceWhite;
    ctx.lineWidth = 2.8;
    ctx.stroke();
    ctx.restore();
  }

  // Ship hull
  if (!flicker) {
    ctx.rotate(p.angle);
    ctx.shadowColor = isLance ? PALETTE.lanceGold : PALETTE.playerHull;
    ctx.shadowBlur = isLance ? 24 : 15;

    // Thruster plasma plume
    const plume = 12 + Math.sin(world.time * 42) * 4 + (isLance ? 16 : 0);
    ctx.fillStyle = isLance ? PALETTE.lanceGold : 'rgba(34, 243, 255, 0.72)';
    ctx.beginPath();
    ctx.moveTo(-10, -5);
    ctx.lineTo(-10 - plume, 0);
    ctx.lineTo(-10, 5);
    ctx.closePath();
    ctx.fill();

    // Outer wings
    ctx.fillStyle = isLance ? PALETTE.lanceGold : PALETTE.playerWing;
    ctx.beginPath();
    ctx.moveTo(22, 0);
    ctx.lineTo(-15, -17);
    ctx.lineTo(-8, 0);
    ctx.lineTo(-15, 17);
    ctx.closePath();
    ctx.fill();

    // Inner fuselage
    ctx.fillStyle = isLance ? PALETTE.lanceWhite : PALETTE.playerHull;
    ctx.beginPath();
    ctx.moveTo(26, 0);
    ctx.lineTo(-8, -9);
    ctx.lineTo(-3, 0);
    ctx.lineTo(-8, 9);
    ctx.closePath();
    ctx.fill();

    // Crisp hitbox core indicator
    ctx.shadowBlur = 0;
    ctx.fillStyle = PALETTE.playerCore;
    ctx.beginPath();
    ctx.arc(0, 0, p.hitboxRadius, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawEnemies(ctx, world) {
  for (const e of world.enemies) {
    ctx.save();

    // Lancer dotted laser telegraph
    if (e.kind === 'lancer' && e.state === 'telegraph') {
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 46, 99, 0.78)';
      ctx.lineWidth = 2.2;
      ctx.setLineDash([10, 8]);
      ctx.beginPath();
      ctx.moveTo(e.x, e.y);
      ctx.lineTo(e.x + Math.cos(e.lockAngle) * 860, e.y + Math.sin(e.lockAngle) * 860);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    ctx.translate(e.x, e.y);
    ctx.rotate(e.angle);
    const flash = e.hitFlash > 0.1;

    if (e.kind === 'drifter') {
      ctx.shadowColor = PALETTE.threatOrange;
      ctx.shadowBlur = 12;
      ctx.fillStyle = flash ? '#ffffff' : '#ff8c2e';
      ctx.beginPath();
      ctx.moveTo(20, 0);
      ctx.lineTo(0, -14);
      ctx.lineTo(-18, 0);
      ctx.lineTo(0, 14);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = PALETTE.threatCrimson;
      ctx.beginPath();
      ctx.arc(2, 0, 5.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (e.kind === 'orbiter') {
      ctx.shadowColor = PALETTE.threatViolet;
      ctx.shadowBlur = 14;
      ctx.strokeStyle = flash ? '#ffffff' : PALETTE.threatViolet;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(0, 0, 20, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = flash ? '#ffffff' : PALETTE.threatCrimson;
      ctx.beginPath();
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2;
        ctx.lineTo(Math.cos(a) * 14, Math.sin(a) * 14);
        ctx.lineTo(Math.cos(a + 0.4) * 6, Math.sin(a + 0.4) * 6);
      }
      ctx.closePath();
      ctx.fill();
    } else if (e.kind === 'lancer') {
      ctx.shadowColor = PALETTE.threatCrimson;
      ctx.shadowBlur = 15;
      ctx.fillStyle = flash ? '#ffffff' : PALETTE.threatCrimson;
      ctx.beginPath();
      ctx.moveTo(26, 0);
      ctx.lineTo(-16, -13);
      ctx.lineTo(-9, 0);
      ctx.lineTo(-16, 13);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = PALETTE.lanceGold;
      ctx.beginPath();
      ctx.moveTo(18, 0);
      ctx.lineTo(-4, -5);
      ctx.lineTo(-4, 5);
      ctx.closePath();
      ctx.fill();
    } else {
      // Prism Weaver
      ctx.shadowColor = PALETTE.threatCrimson;
      ctx.shadowBlur = 16;
      ctx.fillStyle = flash ? '#ffffff' : '#b5179e';
      ctx.strokeStyle = PALETTE.lanceGold;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        const r = 25;
        if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 0, 7, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }
}

function drawBoss(ctx, boss, time) {
  ctx.save();

  // Solar Beam telegraph or active sweep
  if (boss.beamState === 'telegraph') {
    const pulse = 0.55 + 0.45 * Math.sin(time * 28);
    ctx.strokeStyle = `rgba(255, 209, 102, ${pulse})`;
    ctx.lineWidth = 4;
    ctx.setLineDash([14, 10]);
    ctx.beginPath();
    ctx.moveTo(boss.x, boss.y);
    ctx.lineTo(boss.x + Math.cos(boss.beamAngle) * 1400, boss.y + Math.sin(boss.beamAngle) * 1400);
    ctx.stroke();
    ctx.setLineDash([]);
  } else if (boss.beamState === 'firing') {
    const ex = boss.x + Math.cos(boss.beamAngle) * 1400;
    const ey = boss.y + Math.sin(boss.beamAngle) * 1400;
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(255, 46, 99, 0.42)';
    ctx.lineWidth = 42;
    ctx.beginPath();
    ctx.moveTo(boss.x, boss.y);
    ctx.lineTo(ex, ey);
    ctx.stroke();

    ctx.strokeStyle = PALETTE.threatOrange;
    ctx.lineWidth = 22;
    ctx.beginPath();
    ctx.moveTo(boss.x, boss.y);
    ctx.lineTo(ex, ey);
    ctx.stroke();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(boss.x, boss.y);
    ctx.lineTo(ex, ey);
    ctx.stroke();
  }

  // Energy tethers to alive shield pylons
  for (const py of boss.pylons) {
    if (!py.alive) continue;
    ctx.strokeStyle = 'rgba(255, 209, 102, 0.45)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(boss.x, boss.y);
    ctx.lineTo(py.x, py.y);
    ctx.stroke();
  }

  // Boss core sun-construct
  ctx.save();
  ctx.translate(boss.x, boss.y);
  ctx.rotate(boss.angle);
  ctx.shadowColor = boss.phase === 2 ? PALETTE.threatCrimson : PALETTE.threatOrange;
  ctx.shadowBlur = 28;

  // Outer sun-crest octagon
  ctx.fillStyle = boss.hitFlash > 0.1 ? '#ffffff' : boss.phase === 2 ? '#c81d4e' : '#7b1e3a';
  ctx.strokeStyle = PALETTE.lanceGold;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI) / 8;
    const r = i % 2 === 0 ? boss.radius + 10 : boss.radius - 8;
    if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Inner rotating solar core + geometric rune ring
  ctx.rotate(-boss.angle * 2.2);
  ctx.strokeStyle = 'rgba(255, 243, 176, 0.72)';
  ctx.lineWidth = 2;
  ctx.setLineDash([8, 6]);
  ctx.beginPath();
  ctx.arc(0, 0, 38, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.fillStyle = PALETTE.threatOrange;
  ctx.beginPath();
  ctx.arc(0, 0, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(0, 0, 12 + Math.sin(time * 10) * 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Orbiting shield pylons
  for (const py of boss.pylons) {
    if (!py.alive) continue;
    ctx.save();
    ctx.translate(py.x, py.y);
    ctx.rotate(time * 2.4);
    ctx.shadowColor = PALETTE.lanceGold;
    ctx.shadowBlur = 14;
    ctx.fillStyle = py.hitFlash > 0.1 ? '#ffffff' : '#ff9f1c';
    ctx.strokeStyle = '#fff3b0';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -20);
    ctx.lineTo(18, 0);
    ctx.lineTo(0, 20);
    ctx.lineTo(-18, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
}

function drawBullets(ctx, world) {
  for (const b of world.bullets) {
    ctx.save();
    if (b.owner === 'player') {
      const a = Math.atan2(b.vy, b.vx);
      ctx.translate(b.x, b.y);
      ctx.rotate(a);
      ctx.fillStyle = PALETTE.playerHull;
      ctx.fillRect(-10, -2.5, 20, 5);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-6, -1.2, 14, 2.4);
    } else {
      ctx.shadowColor = b.color;
      ctx.shadowBlur = 10;
      ctx.fillStyle = b.color;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.radius + 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = PALETTE.threatCore;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.radius * 0.58, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

function drawShards(ctx, world) {
  for (const s of world.shards) {
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.rotate(s.spin);
    ctx.shadowColor = PALETTE.shardGold;
    ctx.shadowBlur = 10;
    ctx.fillStyle = PALETTE.shardGold;
    ctx.beginPath();
    ctx.moveTo(0, -9);
    ctx.lineTo(6, 0);
    ctx.lineTo(0, 9);
    ctx.lineTo(-6, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.shardGlow;
    ctx.beginPath();
    ctx.arc(0, 0, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawParticles(ctx, world) {
  for (const pt of world.particles) {
    const alpha = Math.max(0, pt.life / pt.maxLife);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = pt.color;
    ctx.fillRect(pt.x - pt.size * 0.5, pt.y - pt.size * 0.5, pt.size, pt.size);
  }
  ctx.globalAlpha = 1;
}

function drawRings(ctx, world) {
  for (const r of world.rings) {
    const t = Math.min(1, r.elapsed / r.duration);
    const radius = r.startRadius + (r.endRadius - r.startRadius) * (1 - Math.pow(1 - t, 3));
    ctx.save();
    ctx.globalAlpha = 1 - t;
    ctx.strokeStyle = r.color;
    ctx.lineWidth = r.lineWidth * (1 - t * 0.5);
    ctx.beginPath();
    ctx.arc(r.x, r.y, radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

function drawDeathImpact(ctx, world) {
  const d = world.deathImpact;
  if (!d) return;
  ctx.save();
  ctx.globalAlpha = Math.min(1, d.timer);
  ctx.strokeStyle = PALETTE.threatCrimson;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(d.x, d.y, 26, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(d.x - 34, d.y);
  ctx.lineTo(d.x + 34, d.y);
  ctx.moveTo(d.x, d.y - 34);
  ctx.lineTo(d.x, d.y + 34);
  ctx.stroke();
  ctx.restore();
}

function drawPopups(ctx, world) {
  ctx.save();
  ctx.textAlign = 'center';
  for (const pop of world.popups) {
    const alpha = Math.min(1, pop.life / pop.maxLife * 1.4);
    ctx.globalAlpha = alpha;
    ctx.font = `800 ${Math.round(16 * pop.scale)}px "Segoe UI", system-ui, sans-serif`;
    ctx.fillStyle = '#050814';
    ctx.fillText(pop.text, pop.x + 1.5, pop.y + 1.5);
    ctx.fillStyle = pop.color;
    ctx.fillText(pop.text, pop.x, pop.y);
  }
  ctx.restore();
}
