// High-contrast arcade HUD, Title screen, Boss bar, and Game Over overlay.

import { PALETTE, PLAYER_CFG, SCORE_CFG, VIEW } from './config.js';

export function renderHud(ctx, world) {
  drawTopBar(ctx, world);

  if (world.mode === 'TITLE') {
    drawTitleOverlay(ctx, world);
    return;
  }

  drawCornerStatus(ctx, world);
  if (world.boss) drawBossBar(ctx, world.boss);
  if (world.mode === 'PLAYING') {
    drawWaveBanner(ctx, world);
    drawDeathCallout(ctx, world);
  }
  if (world.mode === 'GAME_OVER') {
    drawGameOverOverlay(ctx, world);
  }
}

function drawTopBar(ctx, world) {
  ctx.save();
  ctx.fillStyle = PALETTE.hudPanel;
  ctx.fillRect(0, 0, VIEW.width, VIEW.hudTop);
  ctx.strokeStyle = PALETTE.hudBorder;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, VIEW.hudTop);
  ctx.lineTo(VIEW.width, VIEW.hudTop);
  ctx.stroke();

  // Left: SCORE
  ctx.textAlign = 'left';
  ctx.font = '700 12px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = PALETTE.hudMuted;
  ctx.fillText('SCORE', 28, 21);
  ctx.font = '900 28px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = PALETTE.hudText;
  ctx.fillText(String(world.score).padStart(7, '0'), 28, 49);

  // Center: WAVE & MULTIPLIER
  ctx.textAlign = 'center';
  ctx.font = '700 12px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = PALETTE.hudAccent;
  const waveTitle = world.mode === 'TITLE'
    ? 'ARCADE MODE · READY'
    : `WAVE ${String(world.wave).padStart(2, '0')} · ${world.waveName}`;
  ctx.fillText(waveTitle, VIEW.width * 0.5, 21);

  const multText = `RISK x${world.multiplier}`;
  ctx.font = '900 22px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = world.multiplier >= 8 ? PALETTE.lanceGold : PALETTE.hudText;
  ctx.fillText(multText, VIEW.width * 0.5, 47);

  // Combo decay bar beneath multiplier
  const barW = 140;
  const barX = VIEW.width * 0.5 - barW * 0.5;
  const ratio = Math.max(0, Math.min(1, world.comboTimer / SCORE_CFG.comboDecayTime));
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fillRect(barX, 53, barW, 4);
  ctx.fillStyle = world.multiplier >= 8 ? PALETTE.lanceGold : PALETTE.hudAccent;
  ctx.fillRect(barX, 53, barW * ratio, 4);

  // Right: HI-SCORE
  ctx.textAlign = 'right';
  ctx.font = '700 12px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = PALETTE.lanceGold;
  ctx.fillText('HI-SCORE', VIEW.width - 28, 21);
  ctx.font = '900 28px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = PALETTE.hudText;
  ctx.fillText(String(world.hiScore).padStart(7, '0'), VIEW.width - 28, 49);

  ctx.restore();
}

function drawCornerStatus(ctx, world) {
  const p = world.player;
  ctx.save();

  // Bottom-Left Corner: LIVES counter with bold ship icons
  const panelX = 24;
  const panelY = VIEW.height - 64;
  ctx.fillStyle = PALETTE.hudPanel;
  ctx.strokeStyle = PALETTE.hudBorder;
  ctx.lineWidth = 1.5;
  roundRect(ctx, panelX, panelY, 198, 44, 8);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.font = '800 13px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = PALETTE.hudMuted;
  ctx.fillText('LIVES', panelX + 14, panelY + 27);

  for (let i = 0; i < PLAYER_CFG.maxLives; i++) {
    const alive = i < p.lives;
    const cx = panelX + 86 + i * 36;
    const cy = panelY + 22;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.fillStyle = alive ? PALETTE.playerHull : 'rgba(139, 164, 204, 0.22)';
    ctx.strokeStyle = alive ? '#ffffff' : 'rgba(139, 164, 204, 0.35)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(13, 0);
    ctx.lineTo(-9, -9);
    ctx.lineTo(-5, 0);
    ctx.lineTo(-9, 9);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Bottom-Right Corner: PHASE LANCE gauge
  const gaugeW = 246;
  const gaugeX = VIEW.width - gaugeW - 24;
  const gaugeY = VIEW.height - 64;
  const chargeRatio = Math.max(0, Math.min(1, p.lanceCharge / PLAYER_CFG.lanceMaxCharge));
  const ready = chargeRatio >= 0.999;

  ctx.fillStyle = PALETTE.hudPanel;
  ctx.strokeStyle = ready ? PALETTE.lanceGold : PALETTE.hudBorder;
  ctx.lineWidth = ready ? 2 : 1.5;
  roundRect(ctx, gaugeX, gaugeY, gaugeW, 44, 8);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.font = '800 12px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = ready ? PALETTE.lanceGold : PALETTE.hudMuted;
  ctx.fillText(ready ? 'PHASE LANCE READY  [SPACE]' : 'PHASE LANCE CHARGE', gaugeX + 14, gaugeY + 18);

  const innerW = gaugeW - 28;
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  roundRect(ctx, gaugeX + 14, gaugeY + 26, innerW, 9, 4);
  ctx.fill();

  ctx.fillStyle = ready ? PALETTE.lanceGold : PALETTE.hudAccent;
  if (chargeRatio > 0.01) {
    roundRect(ctx, gaugeX + 14, gaugeY + 26, innerW * chargeRatio, 9, 4);
    ctx.fill();
  }

  ctx.restore();
}

function drawBossBar(ctx, boss) {
  ctx.save();
  const barW = 540;
  const barX = VIEW.width * 0.5 - barW * 0.5;
  const barY = VIEW.hudTop + 14;
  const ratio = Math.max(0, Math.min(1, boss.hp / boss.maxHp));

  ctx.fillStyle = 'rgba(8, 12, 30, 0.88)';
  ctx.strokeStyle = boss.phase === 2 ? PALETTE.threatCrimson : PALETTE.lanceGold;
  ctx.lineWidth = 2;
  roundRect(ctx, barX - 12, barY - 6, barW + 24, 42, 8);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.font = '900 13px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = PALETTE.lanceGold;
  ctx.fillText(boss.name, barX, barY + 10);

  ctx.textAlign = 'right';
  ctx.fillStyle = boss.phase === 2 ? PALETTE.threatCrimson : PALETTE.hudMuted;
  ctx.fillText(boss.phase === 2 ? 'PHASE II · OVERDRIVE' : 'PHASE I · SHIELDED', barX + barW, barY + 10);

  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  roundRect(ctx, barX, barY + 18, barW, 11, 5);
  ctx.fill();

  const grad = ctx.createLinearGradient(barX, 0, barX + barW, 0);
  grad.addColorStop(0, PALETTE.threatCrimson);
  grad.addColorStop(1, PALETTE.lanceGold);
  ctx.fillStyle = grad;
  roundRect(ctx, barX, barY + 18, barW * ratio, 11, 5);
  ctx.fill();
  ctx.restore();
}

function drawWaveBanner(ctx, world) {
  if (world.waveBannerTimer <= 0 || world.boss) return;
  const alpha = Math.min(1, world.waveBannerTimer);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.textAlign = 'center';
  ctx.font = '900 32px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = PALETTE.lanceGold;
  ctx.fillText(`WAVE ${world.wave} — ${world.waveName}`, VIEW.width * 0.5, VIEW.hudTop + 62);
  ctx.restore();
}

function drawDeathCallout(ctx, world) {
  if (world.deathBannerTimer <= 0 || !world.lastDeathCause) return;
  ctx.save();
  ctx.globalAlpha = Math.min(1, world.deathBannerTimer);
  ctx.textAlign = 'center';
  ctx.font = '800 17px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = PALETTE.threatCrimson;
  ctx.fillText(`HULL BREACH: ${world.lastDeathCause}`, VIEW.width * 0.5, VIEW.height - 92);
  ctx.restore();
}

function drawTitleOverlay(ctx, world) {
  ctx.save();
  ctx.fillStyle = 'rgba(4, 7, 20, 0.52)';
  ctx.fillRect(0, VIEW.hudTop, VIEW.width, VIEW.height - VIEW.hudTop);

  const cx = VIEW.width * 0.5;
  const cy = VIEW.height * 0.43;

  // Emblem halo + signature ship crest
  ctx.strokeStyle = 'rgba(255, 209, 102, 0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy - 30, 128, 0, Math.PI * 2);
  ctx.stroke();

  ctx.save();
  ctx.translate(cx, cy - 126);
  ctx.strokeStyle = PALETTE.grazeRing;
  ctx.lineWidth = 1.6;
  ctx.setLineDash([5, 5]);
  ctx.beginPath();
  ctx.arc(0, 0, 26, world.time, world.time + Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = PALETTE.playerHull;
  ctx.beginPath();
  ctx.moveTo(18, 0);
  ctx.lineTo(-11, -11);
  ctx.lineTo(-5, 0);
  ctx.lineTo(-11, 11);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(1, 0, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.textAlign = 'center';
  ctx.font = '800 15px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = PALETTE.hudAccent;
  ctx.fillText('ORIGINAL CELESTIAL GRAZE ARCADE', cx, cy - 86);

  ctx.shadowColor = 'rgba(34, 243, 255, 0.5)';
  ctx.shadowBlur = 24;
  ctx.font = '900 78px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('SOLSTICE LANCE', cx, cy - 12);
  ctx.shadowBlur = 0;

  ctx.font = '700 20px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = PALETTE.lanceGold;
  ctx.fillText('SKIM BULLETS TO CHARGE  ·  LANCE-DASH TO SHATTER THEM INTO GOLD', cx, cy + 32);

  // 3-step visual rule cards
  const cards = [
    { step: '01 · GRAZE', desc: 'Skim red fire to boost Risk x16' },
    { step: '02 · LANCE', desc: 'Press SPACE to dash & shatter bullets' },
    { step: '03 · HARVEST', desc: 'Magnetize Prism Shards for huge scores' },
  ];
  const cardW = 290;
  const gap = 22;
  const startX = cx - (cardW * 3 + gap * 2) * 0.5;
  const cardY = cy + 68;
  cards.forEach((c, idx) => {
    const x = startX + idx * (cardW + gap);
    ctx.fillStyle = 'rgba(8, 15, 36, 0.88)';
    ctx.strokeStyle = idx === 1 ? PALETTE.lanceGold : PALETTE.hudBorder;
    ctx.lineWidth = 1.6;
    roundRect(ctx, x, cardY, cardW, 76, 10);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.font = '900 16px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = idx === 1 ? PALETTE.lanceGold : PALETTE.hudAccent;
    ctx.fillText(c.step, x + cardW * 0.5, cardY + 30);
    ctx.font = '600 14px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = PALETTE.hudText;
    ctx.fillText(c.desc, x + cardW * 0.5, cardY + 55);
  });

  // Launch CTA pill
  const pulse = 0.82 + 0.18 * Math.sin(world.time * 5.2);
  const btnW = 370;
  const btnH = 54;
  ctx.globalAlpha = pulse;
  ctx.fillStyle = PALETTE.playerHull;
  roundRect(ctx, cx - btnW * 0.5, cardY + 108, btnW, btnH, 27);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.font = '900 20px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#040814';
  ctx.fillText('PRESS ENTER OR CLICK TO LAUNCH', cx, cardY + 142);

  // Controls footer
  ctx.font = '600 14px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = PALETTE.hudMuted;
  ctx.fillText('WASD / ARROWS: MOVE   ·   MOUSE: AIM   ·   SPACE / R-CLICK: PHASE LANCE   ·   R: INSTANT RESTART   ·   M: AUDIO', cx, VIEW.height - 28);
  ctx.restore();
}

function drawGameOverOverlay(ctx, world) {
  ctx.save();
  ctx.fillStyle = 'rgba(4, 6, 18, 0.72)';
  ctx.fillRect(0, VIEW.hudTop, VIEW.width, VIEW.height - VIEW.hudTop);

  const cardW = 640;
  const cardH = 420;
  const cx = VIEW.width * 0.5;
  const x = cx - cardW * 0.5;
  const y = VIEW.height * 0.52 - cardH * 0.5;

  ctx.fillStyle = 'rgba(8, 13, 32, 0.94)';
  ctx.strokeStyle = PALETTE.threatCrimson;
  ctx.lineWidth = 2.5;
  roundRect(ctx, x, y, cardW, cardH, 14);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.font = '900 54px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = PALETTE.threatCrimson;
  ctx.fillText('GAME OVER', cx, y + 72);

  const cause = world.lastDeathCause || 'ENEMY FIRE';
  ctx.font = '800 16px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = PALETTE.lanceGold;
  ctx.fillText(`DESTROYED BY ${cause} · WAVE ${world.wave}`, cx, y + 106);

  // Final Score box
  ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
  roundRect(ctx, x + 44, y + 128, cardW - 88, 96, 10);
  ctx.fill();

  ctx.font = '700 13px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = PALETTE.hudMuted;
  ctx.fillText(world.isNewRecord ? 'FINAL SCORE · NEW HI-SCORE!' : 'FINAL SCORE', cx, y + 154);

  ctx.font = '900 46px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(String(world.score).padStart(7, '0'), cx, y + 206);

  // Run telemetry row
  const stats = [
    { label: 'WAVE', value: String(world.wave) },
    { label: 'MAX RISK', value: `x${world.maxMultiplier}` },
    { label: 'GRAZES', value: String(world.grazeCount) },
    { label: 'SHATTERS', value: String(world.shatters) },
  ];
  const colW = (cardW - 88) / stats.length;
  stats.forEach((st, idx) => {
    const sx = x + 44 + colW * idx + colW * 0.5;
    ctx.font = '700 12px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = PALETTE.hudMuted;
    ctx.fillText(st.label, sx, y + 260);
    ctx.font = '900 26px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = idx === 1 ? PALETTE.lanceGold : PALETTE.hudAccent;
    ctx.fillText(st.value, sx, y + 292);
  });

  // Instant restart CTA
  ctx.fillStyle = PALETTE.playerHull;
  roundRect(ctx, cx - 210, y + 332, 420, 50, 25);
  ctx.fill();
  ctx.font = '900 18px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#040814';
  ctx.fillText('PRESS R / ENTER — INSTANT RESTART', cx, y + 363);

  ctx.restore();
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
