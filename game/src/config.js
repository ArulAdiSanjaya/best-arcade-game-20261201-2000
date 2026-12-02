// NEON REEF — tuning constants. One place for every number the game
// balances on, so a wave or an enemy can be retuned without touching logic.
export const VIEW = { w: 1280, h: 720 };

export const ARENA = {
  // Playable reef, inset from the canvas edge so the HUD never overlaps it.
  x: 24, y: 84, w: 1232, h: 612,
};

export const PLAYER = {
  radius: 14,
  speed: 330,          // px per second
  fireInterval: 0.15,  // seconds between harpoons
  bulletSpeed: 680,
  bulletRadius: 5,
  maxLives: 3,
  invulnerableSeconds: 2.0,
  braveRange: 140,     // a kill closer than this pays double
};

export const ENEMIES = {
  urchin:  { hp: 1, speed: 58,  radius: 17, score: 100, color: '#b04dff', core: '#ff4d6d' },
  darter:  { hp: 1, speed: 132, radius: 13, score: 150, color: '#ff9f1c', core: '#ffe66d' },
  jelly:   { hp: 2, speed: 44,  radius: 20, score: 200, color: '#ff5da2', core: '#ffd6ec' },
  mini:    { hp: 1, speed: 96,  radius: 9,  score: 50,  color: '#ff8fc7', core: '#fff0f7' },
};

export const PEARL = {
  score: 50,
  spawnEverySeconds: 6,
  maxOnField: 3,
  lifetimeSeconds: 12,
  radius: 10,
};

// Wave n fields 4 + 2n foes. The mix tilts from urchins toward darters and
// jellies as the waves climb, and everything gets a little faster.
export function waveComposition(wave) {
  const total = 4 + wave * 2;
  const darters = wave >= 2 ? Math.min(2 + wave, Math.floor(total * 0.35)) : 0;
  const jellies = wave >= 3 ? Math.min(1 + Math.floor(wave / 2), Math.floor(total * 0.25)) : 0;
  const urchins = total - darters - jellies;
  return { total, urchin: urchins, darter: darters, jelly: jellies };
}

export function waveSpeedBonus(wave) {
  return Math.min(46, (wave - 1) * 5);
}

export function waveClearBonus(wave) {
  return 250 * wave;
}

// Combo: every 5 unbroken kills raise the multiplier by one, up to x5.
// Taking a hit resets the combo to zero.
export function comboMultiplier(combo) {
  return Math.min(5, 1 + Math.floor(combo / 5));
}
