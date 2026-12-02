// Entities: the glider, harpoons, reef foes, pearls, particles and floating
// score text. Plain objects with an update step each; no classes, so the
// wave director and the main loop can build and inspect them freely.
import { ARENA, ENEMIES, PLAYER, comboMultiplier, waveSpeedBonus } from './config.js';
import { range } from './rng.js';

export function makePlayer() {
  return {
    x: 640, y: 400,
    vx: 0, vy: 0,
    angle: -Math.PI / 2,
    radius: PLAYER.radius,
    lives: PLAYER.maxLives,
    fireCooldown: 0,
    invulnerable: 0,
    thrust: 0,
  };
}

export function makeBullet(x, y, angle) {
  return {
    x, y,
    vx: Math.cos(angle) * PLAYER.bulletSpeed,
    vy: Math.sin(angle) * PLAYER.bulletSpeed,
    radius: PLAYER.bulletRadius,
    life: 0.9,
  };
}

export function makeEnemy(kind, x, y, wave) {
  const spec = ENEMIES[kind];
  const speed = spec.speed + waveSpeedBonus(wave);
  return {
    kind,
    x, y,
    vx: 0, vy: 0,
    hp: spec.hp,
    radius: spec.radius,
    speed,
    score: spec.score,
    // Darters telegraph, then charge in bursts; jellies wobble.
    state: 'drift',
    stateTime: 0,
    wobble: Math.random() * Math.PI * 2,
    flash: 0,
  };
}

export function makePearl(rng) {
  return {
    x: range(rng, ARENA.x + 40, ARENA.x + ARENA.w - 40),
    y: range(rng, ARENA.y + 40, ARENA.y + ARENA.h - 40),
    radius: 10,
    life: 12,
    bob: rng() * Math.PI * 2,
  };
}

export function makeParticle(x, y, color, count, speed) {
  const parts = [];
  for (let i = 0; i < count; i += 1) {
    const a = Math.random() * Math.PI * 2;
    const v = speed * (0.3 + Math.random() * 0.7);
    parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.5 + Math.random() * 0.4, maxLife: 0.9, color, size: 2 + Math.random() * 3 });
  }
  return parts;
}

export function makeFloatText(x, y, text, color) {
  return { x, y, text, color, life: 1.1 };
}

// --- updates ---------------------------------------------------------------

export function updatePlayer(player, input, dt) {
  const mv = input.moveVector();
  player.vx = mv.x * PLAYER.speed;
  player.vy = mv.y * PLAYER.speed;
  player.x += player.vx * dt;
  player.y += player.vy * dt;
  player.x = Math.max(ARENA.x + player.radius, Math.min(ARENA.x + ARENA.w - player.radius, player.x));
  player.y = Math.max(ARENA.y + player.radius, Math.min(ARENA.y + ARENA.h - player.radius, player.y));
  player.angle = Math.atan2(input.mouse.y - player.y, input.mouse.x - player.x);
  player.thrust = mv.x !== 0 || mv.y !== 0 ? 1 : 0;
  if (player.fireCooldown > 0) player.fireCooldown -= dt;
  if (player.invulnerable > 0) player.invulnerable -= dt;
}

export function updateBullets(bullets, dt) {
  for (let i = bullets.length - 1; i >= 0; i -= 1) {
    const b = bullets[i];
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.life -= dt;
    if (b.life <= 0 || b.x < ARENA.x || b.x > ARENA.x + ARENA.w || b.y < ARENA.y || b.y > ARENA.y + ARENA.h) {
      bullets.splice(i, 1);
    }
  }
}

export function updateEnemy(enemy, player, dt) {
  enemy.stateTime += dt;
  if (enemy.flash > 0) enemy.flash -= dt;
  const dx = player.x - enemy.x;
  const dy = player.y - enemy.y;
  const dist = Math.hypot(dx, dy) || 1;
  const nx = dx / dist;
  const ny = dy / dist;

  if (enemy.kind === 'darter') {
    // Telegraph (slow drift) for 0.7 s, then a 0.5 s charge straight at the
    // glider's position when the charge began.
    if (enemy.state === 'drift' && enemy.stateTime > 0.7) {
      enemy.state = 'charge';
      enemy.stateTime = 0;
      enemy.vx = nx * enemy.speed * 2.1;
      enemy.vy = ny * enemy.speed * 2.1;
    } else if (enemy.state === 'charge' && enemy.stateTime > 0.5) {
      enemy.state = 'drift';
      enemy.stateTime = 0;
      enemy.vx = 0;
      enemy.vy = 0;
    }
    if (enemy.state === 'drift') {
      enemy.x += nx * enemy.speed * 0.35 * dt;
      enemy.y += ny * enemy.speed * 0.35 * dt;
    } else {
      enemy.x += enemy.vx * dt;
      enemy.y += enemy.vy * dt;
    }
  } else if (enemy.kind === 'jelly') {
    enemy.wobble += dt * 3;
    const wob = Math.sin(enemy.wobble) * 0.5;
    enemy.x += (nx * enemy.speed + -ny * wob * enemy.speed) * dt;
    enemy.y += (ny * enemy.speed + nx * wob * enemy.speed) * dt;
  } else {
    enemy.x += nx * enemy.speed * dt;
    enemy.y += ny * enemy.speed * dt;
  }

  enemy.x = Math.max(ARENA.x + enemy.radius, Math.min(ARENA.x + ARENA.w - enemy.radius, enemy.x));
  enemy.y = Math.max(ARENA.y + enemy.radius, Math.min(ARENA.y + ARENA.h - enemy.radius, enemy.y));
}

export function updatePearls(pearls, dt) {
  for (let i = pearls.length - 1; i >= 0; i -= 1) {
    const p = pearls[i];
    p.life -= dt;
    p.bob += dt * 2;
    if (p.life <= 0) pearls.splice(i, 1);
  }
}

export function updateParticles(particles, dt) {
  for (let i = particles.length - 1; i >= 0; i -= 1) {
    const p = particles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 0.96;
    p.vy *= 0.96;
    p.life -= dt;
    if (p.life <= 0) particles.splice(i, 1);
  }
}

export function updateFloatTexts(texts, dt) {
  for (let i = texts.length - 1; i >= 0; i -= 1) {
    const t = texts[i];
    t.y -= 34 * dt;
    t.life -= dt;
    if (t.life <= 0) texts.splice(i, 1);
  }
}

// Score for a kill: base value times the combo multiplier, doubled when the
// kill is made at brave range — the risk pays, and the reason is on screen.
export function killScore(enemy, player, combo) {
  const dist = Math.hypot(player.x - enemy.x, player.y - enemy.y);
  const brave = dist < PLAYER.braveRange;
  const value = enemy.score * comboMultiplier(combo);
  return { value: brave ? value * 2 : value, brave };
}
