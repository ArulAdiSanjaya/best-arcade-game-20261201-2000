// NEON REEF — main loop and game state. Owns the state machine (title,
// playing, paused, over), collisions, scoring and wave flow; the pieces in
// the other files do the drawing, the sound and the spawning.
import { ARENA, PEARL, PLAYER, VIEW, waveClearBonus } from './config.js';
import { createInput, attachFreshPress } from './input.js';
import { createAudio } from './audio.js';
import { render } from './render.js';
import {
  makePlayer, makeBullet, makeEnemy, makePearl, makeParticle, makeFloatText,
  updatePlayer, updateBullets, updateEnemy, updatePearls, updateParticles,
  updateFloatTexts, killScore,
} from './entities.js';
import { createDirector, startWave, updateDirector } from './waves.js';
import { makeRng, randomSeed } from './rng.js';
import { applyShotPreset, hasShotPreset } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

export function createGame(seed) {
  const rng = makeRng(seed);
  return {
    state: 'title',
    rng,
    player: makePlayer(),
    bullets: [],
    enemies: [],
    pearls: [],
    particles: [],
    floatTexts: [],
    director: createDirector(),
    score: 0,
    combo: 0,
    kills: 0,
    pearlsCollected: 0,
    wave: 1,
    waveBanner: 0,
    hintTimer: 0,
    pearlTimer: PEARL.spawnEverySeconds,
    shake: 0,
    time: 0,
    bestScore: 0,
    bestWave: 0,
  };
}

const input = createInput(canvas);
attachFreshPress(input);
const audio = createAudio();
let game = createGame(randomSeed());

function startGame() {
  const bestScore = game.bestScore;
  const bestWave = game.bestWave;
  game = createGame(randomSeed());
  game.bestScore = bestScore;
  game.bestWave = bestWave;
  game.state = 'playing';
  game.hintTimer = 6;
  game.waveBanner = 1.6;
  startWave(game.director, 1, game.rng);
  audio.unlock();
  audio.startPad();
}

function endGame() {
  game.state = 'over';
  game.bestScore = Math.max(game.bestScore, game.score);
  game.bestWave = Math.max(game.bestWave, game.wave);
  audio.gameOver();
  audio.stopPad();
}

function fireHarpoon() {
  const p = game.player;
  if (p.fireCooldown > 0) return;
  p.fireCooldown = PLAYER.fireInterval;
  const tipX = p.x + Math.cos(p.angle) * 24;
  const tipY = p.y + Math.sin(p.angle) * 24;
  game.bullets.push(makeBullet(tipX, tipY, p.angle));
  audio.shoot();
}

function damagePlayer(enemy) {
  const p = game.player;
  if (p.invulnerable > 0 || game.state !== 'playing') return;
  p.lives -= 1;
  p.invulnerable = PLAYER.invulnerableSeconds;
  game.combo = 0;
  game.shake = 0.35;
  game.particles.push(...makeParticle(p.x, p.y, '#ff4d6d', 22, 260));
  game.floatTexts.push(makeFloatText(p.x, p.y - 30, 'OUCH!', '#ff4d6d'));
  audio.hurt();
  if (p.lives <= 0) endGame();
}

function killEnemy(index, bullet) {
  const enemy = game.enemies[index];
  enemy.hp -= 1;
  enemy.flash = 0.12;
  if (enemy.hp > 0) return;
  game.enemies.splice(index, 1);
  game.kills += 1;
  game.combo += 1;
  const { value, brave } = killScore(enemy, game.player, game.combo);
  game.score += value;
  game.particles.push(...makeParticle(enemy.x, enemy.y, '#b04dff', 16, 220));
  game.floatTexts.push(makeFloatText(
    enemy.x, enemy.y - 18,
    brave ? `+${value}  BRAVE x2!` : `+${value}`,
    brave ? '#ffe66d' : '#c8f7ff',
  ));
  audio.enemyPop();
  if (enemy.kind === 'jelly') {
    // A popped jelly splits into two minis that scatter away.
    for (const dir of [-1, 1]) {
      const mini = makeEnemy('mini', enemy.x + dir * 14, enemy.y, game.wave);
      mini.vx = dir * 120;
      game.enemies.push(mini);
    }
  }
  if (bullet) {
    const bi = game.bullets.indexOf(bullet);
    if (bi >= 0) game.bullets.splice(bi, 1);
  }
}

function update(dt) {
  game.time += dt;
  if (game.state === 'title') return;
  if (game.state === 'over') {
    updateParticles(game.particles, dt);
    updateFloatTexts(game.floatTexts, dt);
    return;
  }
  if (game.state !== 'playing') return;

  if (game.waveBanner > 0) game.waveBanner -= dt;
  if (game.hintTimer > 0) game.hintTimer -= dt;
  if (game.shake > 0) game.shake -= dt;

  updatePlayer(game.player, input, dt);
  if (input.firing()) fireHarpoon();
  updateBullets(game.bullets, dt);

  const waveDone = updateDirector(game.director, game.wave, game.enemies, game.player, game.rng, dt);
  if (waveDone) {
    const bonus = waveClearBonus(game.wave);
    game.score += bonus;
    game.floatTexts.push(makeFloatText(VIEW.w / 2, 260, `WAVE ${game.wave} CLEAR  +${bonus}`, '#ffe66d'));
    audio.waveClear();
    game.wave += 1;
    game.waveBanner = 1.6;
    startWave(game.director, game.wave, game.rng);
  }

  for (const e of game.enemies) updateEnemy(e, game.player, dt);

  // Pearls drift in on a timer.
  game.pearlTimer -= dt;
  if (game.pearlTimer <= 0) {
    game.pearlTimer = PEARL.spawnEverySeconds;
    if (game.pearls.length < PEARL.maxOnField) game.pearls.push(makePearl(game.rng));
  }
  updatePearls(game.pearls, dt);

  // Harpoons vs foes.
  for (let bi = game.bullets.length - 1; bi >= 0; bi -= 1) {
    const b = game.bullets[bi];
    for (let ei = game.enemies.length - 1; ei >= 0; ei -= 1) {
      const e = game.enemies[ei];
      if (Math.hypot(b.x - e.x, b.y - e.y) < b.radius + e.radius) {
        killEnemy(ei, b);
        break;
      }
    }
  }

  // Foes vs the glider — the reason for every death is on screen: a foe
  // touched you. Darters telegraph their charge; urchins and jellies drift.
  for (const e of game.enemies) {
    if (Math.hypot(e.x - game.player.x, e.y - game.player.y) < e.radius + game.player.radius - 2) {
      damagePlayer(e);
      // Shove the foe back so one touch is one hit, not a pile-on.
      const dx = e.x - game.player.x;
      const dy = e.y - game.player.y;
      const d = Math.hypot(dx, dy) || 1;
      e.x = game.player.x + (dx / d) * (e.radius + game.player.radius + 6);
      e.y = game.player.y + (dy / d) * (e.radius + game.player.radius + 6);
      if (game.state !== 'playing') break;
    }
  }

  // Pearls vs the glider.
  for (let i = game.pearls.length - 1; i >= 0; i -= 1) {
    const p = game.pearls[i];
    if (Math.hypot(p.x - game.player.x, p.y - game.player.y) < p.radius + game.player.radius) {
      game.pearls.splice(i, 1);
      game.pearlsCollected += 1;
      const value = PEARL.score * Math.max(1, Math.floor(game.combo / 5) + 1);
      game.score += value;
      game.floatTexts.push(makeFloatText(p.x, p.y - 16, `+${value} PEARL`, '#eafcff'));
      game.particles.push(...makeParticle(p.x, p.y, '#9be8ff', 10, 160));
      audio.pearl();
    }
  }

  updateParticles(game.particles, dt);
  updateFloatTexts(game.floatTexts, dt);
}

function frame(now) {
  const dt = Math.min(0.05, (now - frame.last) / 1000 || 0.016);
  frame.last = now;
  input.poll();

  if (input.consume('m')) {
    const muted = audio.toggleMute();
    game.floatTexts.push(makeFloatText(VIEW.w / 2, 120, muted ? 'MUTED' : 'SOUND ON', '#7fe7ff'));
  }
  if (input.consume('p') && (game.state === 'playing' || game.state === 'paused')) {
    game.state = game.state === 'playing' ? 'paused' : 'playing';
  }
  if (input.consume('r') && game.state !== 'title') startGame();
  if (input.consume('enter') && game.state === 'title') startGame();
  if (game.state === 'title' && input.consumeClick()) startGame();
  if (game.state === 'over' && input.consumeClick()) startGame();

  update(dt);

  ctx.save();
  if (game.shake > 0) {
    const s = game.shake * 22;
    ctx.translate((Math.random() - 0.5) * s, (Math.random() - 0.5) * s);
  }
  render(ctx, game, game.time);
  ctx.restore();

  requestAnimationFrame(frame);
}
frame.last = performance.now();

function debugState() {
  return {
    state: game.state,
    score: game.score,
    lives: game.player.lives,
    wave: game.wave,
    combo: game.combo,
    player: { x: Math.round(game.player.x), y: Math.round(game.player.y) },
    enemies: game.enemies.map((e) => ({ kind: e.kind, x: Math.round(e.x), y: Math.round(e.y), hp: e.hp })),
    bullets: game.bullets.length,
    pearls: game.pearls.length,
  };
}

if (hasShotPreset()) {
  applyShotPreset(game);
  render(ctx, game, game.time);
  window.__neonReef = { game, state: () => game.state, score: () => game.score, debug: debugState };
} else {
  window.__neonReef = { game, state: () => game.state, score: () => game.score, debug: debugState };
  requestAnimationFrame(frame);
}
