// Deterministic screenshot scenes. `?shot=<name>&seed=<n>` builds a fixed
// scene from the seed, steps the simulation a fixed number of ticks, and
// leaves the game frozen for the screenshot — a real render of the game's
// own code, reproducible from the URL alone.
import { ARENA } from './config.js';
import { makeRng } from './rng.js';
import { makeEnemy, makePearl, makeBullet, updateEnemy } from './entities.js';

export function hasShotPreset() {
  return new URLSearchParams(window.location.search).has('shot');
}

function seedFromUrl() {
  const seed = Number.parseInt(new URLSearchParams(window.location.search).get('seed') || '7', 10);
  return Number.isFinite(seed) ? seed : 7;
}

// Step the world a fixed number of ticks so enemies drift into natural
// positions instead of sitting on their spawn ring.
function settle(game, ticks) {
  const dt = 1 / 60;
  for (let i = 0; i < ticks; i += 1) {
    for (const e of game.enemies) updateEnemy(e, game.player, dt);
    game.time += dt;
  }
}

function placeEnemies(game, kinds, rng) {
  const placed = [];
  for (const kind of kinds) {
    const e = makeEnemy(kind, 0, 0, game.wave);
    e.x = ARENA.x + 80 + rng() * (ARENA.w - 160);
    e.y = ARENA.y + 90 + rng() * (ARENA.h - 180);
    if (Math.hypot(e.x - game.player.x, e.y - game.player.y) < 150) e.x = ARENA.x + 90;
    placed.push(e);
  }
  game.enemies = placed;
}

export function applyShotPreset(game) {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot') || 'action';
  const rng = makeRng(seedFromUrl());
  game.rng = rng;
  game.time = 12.4;

  if (shot === 'start') {
    game.state = 'title';
    game.bestScore = 7320;
    game.bestWave = 6;
    return;
  }

  if (shot === 'end') {
    game.state = 'over';
    game.score = 7320;
    game.wave = 6;
    game.kills = 87;
    game.pearlsCollected = 11;
    game.player.lives = 0;
    game.bestScore = 7320;
    game.bestWave = 6;
    placeEnemies(game, ['urchin', 'darter', 'jelly'], rng);
    settle(game, 40);
    return;
  }

  // Action scenes: mid-wave play with a busy field.
  game.state = 'playing';
  game.hintTimer = 0;
  if (shot === 'wave') {
    game.wave = 5;
    game.score = 4860;
    game.combo = 17;
    game.kills = 64;
    game.pearlsCollected = 9;
    game.player.lives = 2;
    game.player.x = 640;
    game.player.y = 380;
    game.player.angle = -0.6;
    placeEnemies(game, ['urchin', 'urchin', 'urchin', 'darter', 'darter', 'jelly', 'jelly', 'mini', 'mini'], rng);
    game.pearls = [makePearl(rng), makePearl(rng)];
    game.bullets = [
      makeBullet(700, 360, -0.6),
      makeBullet(760, 340, -0.6),
      makeBullet(600, 420, 2.6),
    ];
    game.waveBanner = 0;
    settle(game, 90);
    return;
  }

  // Default: 'action' — wave 2, the cover shot.
  game.wave = 2;
  game.score = 1250;
  game.combo = 8;
  game.kills = 19;
  game.pearlsCollected = 3;
  game.player.lives = 3;
  game.player.x = 600;
  game.player.y = 400;
  game.player.angle = -0.9;
  placeEnemies(game, ['urchin', 'urchin', 'darter', 'jelly', 'mini'], rng);
  game.pearls = [makePearl(rng)];
  game.bullets = [makeBullet(660, 370, -0.9), makeBullet(720, 350, -0.9)];
  game.waveBanner = 0;
  settle(game, 75);
}
