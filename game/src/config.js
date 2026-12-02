// Core tuning, visual palette, and wave escalation constants for SOLSTICE LANCE.

export const VIEW = {
  width: 1280,
  height: 720,
  hudTop: 62,
  margin: 34,
};

export const PALETTE = {
  voidDeep: '#050814',
  voidMid: '#0b132b',
  voidHalo: '#132046',
  gridLine: 'rgba(84, 130, 214, 0.13)',
  gridAccent: 'rgba(255, 198, 92, 0.14)',

  playerHull: '#22f3ff',
  playerCore: '#ffffff',
  playerWing: '#0a89b8',
  playerTrail: 'rgba(34, 243, 255, 0.45)',

  lanceGold: '#ffd166',
  lanceWhite: '#fff8db',
  grazeRing: '#ffbe3b',

  threatCore: '#ffffff',
  threatCrimson: '#ff2e63',
  threatCoral: '#ff5d47',
  threatOrange: '#ff9233',
  threatViolet: '#d946ef',

  shardGold: '#ffd166',
  shardGlow: '#fff3b0',

  hudText: '#f4f8ff',
  hudMuted: '#8ba4cc',
  hudAccent: '#22f3ff',
  hudDanger: '#ff3b6b',
  hudPanel: 'rgba(6, 11, 28, 0.84)',
  hudBorder: 'rgba(34, 243, 255, 0.28)',
};

export const PLAYER_CFG = {
  speed: 410,
  hitboxRadius: 5,
  grazeRadius: 42,
  maxLives: 3,
  fireCooldown: 0.095,
  bulletSpeed: 940,
  bulletDamage: 12,
  invulnDuration: 2.0,
  lanceDuration: 0.24,
  lanceSpeed: 1080,
  lanceShatterRadius: 138,
  lanceCost: 100,
  lanceMaxCharge: 100,
  lancePassiveRate: 11,
  lanceGrazeGain: 14,
  lanceKillGain: 9,
};

export const SCORE_CFG = {
  grazePoints: 25,
  shardPoints: 60,
  shatterBonus: 40,
  maxMultiplier: 16,
  comboDecayTime: 4.2,
  hiScoreKey: 'solstice_lance_hiscore_v1',
};

export const WAVE_DEFS = [
  { name: 'FIRST LIGHT', drifters: 7, orbiters: 0, lancers: 0, weavers: 0, boss: false },
  { name: 'ORBITAL RING', drifters: 6, orbiters: 4, lancers: 0, weavers: 0, boss: false },
  { name: 'SPEARHEAD', drifters: 6, orbiters: 4, lancers: 4, weavers: 0, boss: false },
  { name: 'PRISM STORM', drifters: 5, orbiters: 4, lancers: 4, weavers: 3, boss: false },
  { name: 'HELIOS WARDEN', drifters: 0, orbiters: 0, lancers: 0, weavers: 0, boss: true },
];
