// The wave director: decides what spawns, where, and when the wave ends.
// Enemies arrive at the arena edge farthest from the glider, in small
// groups, so the player always sees the next threat coming.
import { ARENA, waveComposition } from './config.js';
import { makeEnemy } from './entities.js';
import { range } from './rng.js';

export function createDirector() {
  return {
    queue: [],        // kinds still to spawn this wave
    spawnTimer: 0,
    betweenWaves: 0,  // countdown to the next wave once the field is clear
  };
}

export function startWave(director, wave, rng) {
  const comp = waveComposition(wave);
  const kinds = [];
  for (let i = 0; i < comp.urchin; i += 1) kinds.push('urchin');
  for (let i = 0; i < comp.darter; i += 1) kinds.push('darter');
  for (let i = 0; i < comp.jelly; i += 1) kinds.push('jelly');
  // Shuffle so the wave never arrives in one predictable clump.
  for (let i = kinds.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [kinds[i], kinds[j]] = [kinds[j], kinds[i]];
  }
  director.queue = kinds;
  director.spawnTimer = 0.4;
  director.betweenWaves = 0;
}

// Pick an edge point at least 260 px from the glider.
export function edgeSpawn(rng, player) {
  for (let tries = 0; tries < 12; tries += 1) {
    const side = Math.floor(rng() * 4);
    let x;
    let y;
    if (side === 0) { x = range(rng, ARENA.x + 20, ARENA.x + ARENA.w - 20); y = ARENA.y + 24; }
    else if (side === 1) { x = range(rng, ARENA.x + 20, ARENA.x + ARENA.w - 20); y = ARENA.y + ARENA.h - 24; }
    else if (side === 2) { x = ARENA.x + 24; y = range(rng, ARENA.y + 20, ARENA.y + ARENA.h - 20); }
    else { x = ARENA.x + ARENA.w - 24; y = range(rng, ARENA.y + 20, ARENA.y + ARENA.h - 20); }
    if (Math.hypot(x - player.x, y - player.y) > 260) return { x, y };
  }
  return { x: ARENA.x + 30, y: ARENA.y + 30 };
}

export function updateDirector(director, wave, enemies, player, rng, dt) {
  if (director.queue.length > 0) {
    director.spawnTimer -= dt;
    if (director.spawnTimer <= 0) {
      const kind = director.queue.shift();
      const at = edgeSpawn(rng, player);
      enemies.push(makeEnemy(kind, at.x, at.y, wave));
      // Spawn in pairs once the waves get big, a little faster each wave.
      const gap = Math.max(0.35, 1.1 - wave * 0.06);
      director.spawnTimer = gap;
    }
    return false;
  }
  // Wave is clear when nothing is left to spawn and nothing is alive.
  if (enemies.length === 0) {
    if (director.betweenWaves <= 0) director.betweenWaves = 2.2;
    director.betweenWaves -= dt;
    return director.betweenWaves <= 0;
  }
  return false;
}
