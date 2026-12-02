// All canvas drawing: the reef, the glider, the foes, the pearls, the HUD
// and the title / pause / game-over screens. The HUD is drawn on the canvas
// itself so every screenshot carries the score, lives and wave number.
import { ARENA, VIEW, comboMultiplier } from './config.js';
import { makeRng, range } from './rng.js';

// Seeded reef decoration: coral fans, anemones and pebbles that never move,
// so the arena reads the same in every screenshot.
const reefRng = makeRng(20261201);
const corals = [];
for (let i = 0; i < 26; i += 1) {
  corals.push({
    x: range(reefRng, ARENA.x + 30, ARENA.x + ARENA.w - 30),
    y: range(reefRng, ARENA.y + 30, ARENA.y + ARENA.h - 30),
    size: range(reefRng, 10, 30),
    hue: reefRng(),
    kind: Math.floor(reefRng() * 3),
  });
}
const bubbles = [];
for (let i = 0; i < 40; i += 1) {
  bubbles.push({
    x: range(reefRng, ARENA.x, ARENA.x + ARENA.w),
    y: range(reefRng, ARENA.y, ARENA.y + ARENA.h),
    r: range(reefRng, 1.5, 4.5),
    speed: range(reefRng, 12, 34),
    phase: reefRng() * Math.PI * 2,
  });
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

function drawBackground(ctx, time) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.h);
  g.addColorStop(0, '#04182e');
  g.addColorStop(0.55, '#03263f');
  g.addColorStop(1, '#01101f');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);

  // Faint god-rays from the surface.
  ctx.save();
  ctx.globalAlpha = 0.05;
  ctx.fillStyle = '#7fe7ff';
  for (let i = 0; i < 5; i += 1) {
    const x = 140 + i * 240 + Math.sin(time * 0.1 + i) * 18;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 90, 0);
    ctx.lineTo(x + 190, VIEW.h);
    ctx.lineTo(x + 40, VIEW.h);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Sandy floor at the bottom of the arena.
  ctx.fillStyle = '#0a2f47';
  ctx.fillRect(ARENA.x, ARENA.y + ARENA.h - 26, ARENA.w, 26);

  for (const c of corals) {
    ctx.save();
    ctx.translate(c.x, c.y);
    const palette = ['#ff5da2', '#b04dff', '#ff9f1c'][c.kind];
    ctx.globalAlpha = 0.5;
    ctx.strokeStyle = palette;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    for (let b = -2; b <= 2; b += 1) {
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(b * 7, -c.size * 0.5, b * 9, -c.size * (0.8 + Math.abs(b) * 0.1));
      ctx.stroke();
    }
    ctx.fillStyle = palette;
    ctx.beginPath();
    ctx.arc(0, 0, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Drifting bubbles.
  ctx.save();
  ctx.strokeStyle = 'rgba(160, 230, 255, 0.35)';
  ctx.lineWidth = 1;
  for (const b of bubbles) {
    const y = ARENA.y + ((b.y - ARENA.y - time * b.speed) % ARENA.h + ARENA.h) % ARENA.h;
    ctx.beginPath();
    ctx.arc(b.x + Math.sin(time + b.phase) * 4, y, b.r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();

  // Arena frame.
  ctx.strokeStyle = '#1d7ea6';
  ctx.lineWidth = 3;
  ctx.strokeRect(ARENA.x, ARENA.y, ARENA.w, ARENA.h);
}

function drawGlider(ctx, player, time) {
  ctx.save();
  ctx.translate(player.x, player.y);
  if (player.invulnerable > 0 && Math.floor(time * 12) % 2 === 0) ctx.globalAlpha = 0.35;

  // Lantern glow around the glider.
  const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, 90);
  glow.addColorStop(0, 'rgba(255, 230, 109, 0.35)');
  glow.addColorStop(1, 'rgba(255, 230, 109, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, 90, 0, Math.PI * 2);
  ctx.fill();

  ctx.rotate(player.angle);
  // Tail fin flick.
  const flick = Math.sin(time * 18) * (player.thrust ? 4 : 1.5);
  ctx.fillStyle = '#2ec4b6';
  ctx.beginPath();
  ctx.moveTo(-12, 0);
  ctx.lineTo(-24, -8 - flick);
  ctx.lineTo(-24, 8 + flick);
  ctx.closePath();
  ctx.fill();
  // Body.
  ctx.fillStyle = '#ffe66d';
  ctx.beginPath();
  ctx.ellipse(0, 0, 16, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ff9f1c';
  ctx.beginPath();
  ctx.ellipse(2, 0, 9, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  // Eye and lantern.
  ctx.fillStyle = '#062a3a';
  ctx.beginPath();
  ctx.arc(8, -3.5, 2.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff6c9';
  ctx.beginPath();
  ctx.arc(13, 0, 3.2, 0, Math.PI * 2);
  ctx.fill();
  // Harpoon tip.
  ctx.fillStyle = '#c8f7ff';
  ctx.beginPath();
  ctx.moveTo(16, 0);
  ctx.lineTo(24, -3);
  ctx.lineTo(24, 3);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawEnemy(ctx, e, time) {
  ctx.save();
  ctx.translate(e.x, e.y);
  if (e.flash > 0) ctx.globalAlpha = 0.7;
  if (e.kind === 'urchin') {
    ctx.fillStyle = '#3a0a5e';
    ctx.strokeStyle = '#b04dff';
    ctx.lineWidth = 2;
    for (let i = 0; i < 10; i += 1) {
      const a = (i / 10) * Math.PI * 2 + time * 0.4;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 12, Math.sin(a) * 12);
      ctx.lineTo(Math.cos(a) * 24, Math.sin(a) * 24);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(0, 0, e.radius - 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ff4d6d';
    ctx.beginPath();
    ctx.arc(0, 0, 5, 0, Math.PI * 2);
    ctx.fill();
  } else if (e.kind === 'darter') {
    const charging = e.state === 'charge';
    ctx.rotate(Math.atan2(e.vy, e.vx) || 0);
    ctx.fillStyle = charging ? '#ff5d5d' : '#ff9f1c';
    ctx.beginPath();
    ctx.ellipse(0, 0, 18, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffe66d';
    ctx.beginPath();
    ctx.moveTo(14, 0);
    ctx.lineTo(22, -4);
    ctx.lineTo(22, 4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#1a1a1a';
    ctx.beginPath();
    ctx.arc(8, -3, 2.2, 0, Math.PI * 2);
    ctx.fill();
    if (charging) {
      ctx.strokeStyle = 'rgba(255, 93, 93, 0.7)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-18, 0);
      ctx.lineTo(-34, 0);
      ctx.stroke();
    }
  } else {
    // Jelly and mini: translucent dome, trailing tentacles.
    const pulse = 1 + Math.sin(time * 5 + e.wobble) * 0.08;
    ctx.scale(pulse, 1 / pulse);
    ctx.fillStyle = e.kind === 'jelly' ? 'rgba(255, 93, 162, 0.85)' : 'rgba(255, 143, 199, 0.9)';
    ctx.beginPath();
    ctx.arc(0, 0, e.radius, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 214, 236, 0.8)';
    ctx.lineWidth = 1.5;
    for (let i = -2; i <= 2; i += 1) {
      ctx.beginPath();
      ctx.moveTo(i * (e.radius / 3), e.radius * 0.7);
      ctx.quadraticCurveTo(i * (e.radius / 3) + Math.sin(time * 6 + i) * 4, e.radius + 10, i * (e.radius / 3), e.radius + 16);
      ctx.stroke();
    }
    ctx.fillStyle = '#fff0f7';
    ctx.beginPath();
    ctx.arc(-e.radius * 0.3, -e.radius * 0.3, 2.5, 0, Math.PI * 2);
    ctx.arc(e.radius * 0.3, -e.radius * 0.3, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawPearl(ctx, p, time) {
  ctx.save();
  ctx.translate(p.x, p.y + Math.sin(p.bob) * 3);
  const fade = p.life < 3 ? 0.4 + 0.6 * Math.abs(Math.sin(time * 6)) : 1;
  ctx.globalAlpha = fade;
  const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 26);
  glow.addColorStop(0, 'rgba(200, 247, 255, 0.6)');
  glow.addColorStop(1, 'rgba(200, 247, 255, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#eafcff';
  ctx.beginPath();
  ctx.arc(0, 0, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#9be8ff';
  ctx.beginPath();
  ctx.arc(-3, -3, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawHud(ctx, game) {
  const { score, wave, combo, pearlsCollected } = game;
  const lives = game.player.lives;
  ctx.save();
  ctx.textBaseline = 'middle';

  // Lives: hearts, top left.
  ctx.fillStyle = '#7fe7ff';
  ctx.font = 'bold 15px monospace';
  ctx.textAlign = 'left';
  ctx.fillText('LIVES', 28, 30);
  for (let i = 0; i < 3; i += 1) {
    const x = 92 + i * 30;
    const y = 30;
    ctx.fillStyle = i < lives ? '#ff4d6d' : 'rgba(255, 77, 109, 0.25)';
    ctx.beginPath();
    ctx.moveTo(x, y + 5);
    ctx.bezierCurveTo(x - 8, y - 4, x - 4, y - 11, x, y - 5);
    ctx.bezierCurveTo(x + 4, y - 11, x + 8, y - 4, x, y + 5);
    ctx.fill();
  }

  // Score, top centre.
  ctx.textAlign = 'center';
  ctx.fillStyle = '#7fe7ff';
  ctx.font = 'bold 14px monospace';
  ctx.fillText('SCORE', VIEW.w / 2, 18);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 34px monospace';
  ctx.fillText(String(score).padStart(6, '0'), VIEW.w / 2, 44);
  if (combo >= 5) {
    ctx.fillStyle = '#ffe66d';
    ctx.font = 'bold 15px monospace';
    ctx.fillText(`COMBO x${comboMultiplier(combo)}  (${combo} chain)`, VIEW.w / 2, 68);
  }

  // Wave + pearls, top right.
  ctx.textAlign = 'right';
  ctx.fillStyle = '#7fe7ff';
  ctx.font = 'bold 15px monospace';
  ctx.fillText(`WAVE ${wave}`, VIEW.w - 28, 22);
  ctx.fillStyle = '#eafcff';
  ctx.font = 'bold 15px monospace';
  ctx.fillText(`PEARLS ${pearlsCollected}`, VIEW.w - 28, 44);
  ctx.restore();
}

function drawCenterPanel(ctx, lines, accent) {
  const w = 620;
  const h = 96 + lines.length * 34;
  const x = (VIEW.w - w) / 2;
  const y = (VIEW.h - h) / 2;
  ctx.save();
  ctx.fillStyle = 'rgba(2, 20, 36, 0.88)';
  roundRect(ctx, x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 14);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  lines.forEach((line, i) => {
    ctx.fillStyle = line.color;
    ctx.font = line.font;
    ctx.fillText(line.text, VIEW.w / 2, y + 52 + i * 34);
  });
  ctx.restore();
}

export function render(ctx, game, time) {
  drawBackground(ctx, time);
  const state = game.state;

  if (state === 'title') {
    drawTitle(ctx, game, time);
    return;
  }

  for (const p of game.pearls) drawPearl(ctx, p, time);
  for (const e of game.enemies) drawEnemy(ctx, e, time);
  ctx.save();
  ctx.fillStyle = '#c8f7ff';
  for (const b of game.bullets) {
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  drawGlider(ctx, game.player, time);

  ctx.save();
  for (const p of game.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const t of game.floatTexts) {
    ctx.globalAlpha = Math.max(0, Math.min(1, t.life));
    ctx.fillStyle = t.color;
    ctx.font = 'bold 18px monospace';
    ctx.fillText(t.text, t.x, t.y);
  }
  ctx.restore();

  drawHud(ctx, game);

  if (state === 'playing' && game.waveBanner > 0) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, game.waveBanner);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffe66d';
    ctx.font = 'bold 44px monospace';
    ctx.fillText(`WAVE ${game.wave}`, VIEW.w / 2, 200);
    ctx.restore();
  }

  if (state === 'paused') {
    drawCenterPanel(ctx, [
      { text: 'PAUSED', color: '#ffffff', font: 'bold 40px monospace' },
      { text: 'P — resume    R — restart    M — mute', color: '#7fe7ff', font: '16px monospace' },
    ], '#7fe7ff');
  }

  if (state === 'over') {
    drawCenterPanel(ctx, [
      { text: 'THE REEF CLAIMS YOU', color: '#ff4d6d', font: 'bold 36px monospace' },
      { text: `FINAL SCORE  ${game.score}`, color: '#ffffff', font: 'bold 26px monospace' },
      { text: `You reached WAVE ${game.wave}  ·  ${game.kills} foes popped  ·  ${game.pearlsCollected} pearls`, color: '#7fe7ff', font: '17px monospace' },
      { text: 'Press R or click to dive again', color: '#ffe66d', font: '16px monospace' },
    ], '#ff4d6d');
  }

  if (state === 'playing' && game.hintTimer > 0) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, game.hintTimer);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#9be8ff';
    ctx.font = '15px monospace';
    ctx.fillText('WASD / arrows — swim    Mouse — aim    Click / Space — fire harpoon', VIEW.w / 2, VIEW.h - 12);
    ctx.restore();
  }
}

function drawTitle(ctx, game, time) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const bob = Math.sin(time * 1.4) * 8;
  ctx.fillStyle = '#ffe66d';
  ctx.font = 'bold 84px monospace';
  ctx.fillText('NEON REEF', VIEW.w / 2, 210 + bob);
  ctx.fillStyle = '#ff5da2';
  ctx.font = 'bold 30px monospace';
  ctx.fillText('— TIDE HUNTER —', VIEW.w / 2, 268 + bob);

  ctx.fillStyle = '#c8f7ff';
  ctx.font = '18px monospace';
  ctx.fillText('Pop the spike urchins, darting minefish and splitting jellies.', VIEW.w / 2, 330);
  ctx.fillText('Grab pearls. Chain kills for combo. A kill up close pays DOUBLE.', VIEW.w / 2, 358);
  ctx.fillText('Three hearts stand between you and the deep. Clear every wave to dive deeper.', VIEW.w / 2, 386);

  ctx.fillStyle = '#7fe7ff';
  ctx.font = 'bold 17px monospace';
  ctx.fillText('WASD / ARROWS — swim      MOUSE — aim      CLICK / SPACE — fire', VIEW.w / 2, 448);
  ctx.fillText('P — pause      M — mute      R — restart', VIEW.w / 2, 476);

  const pulse = 0.78 + 0.22 * Math.sin(time * 3);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px monospace';
  ctx.fillText('CLICK OR PRESS ENTER TO DIVE IN', VIEW.w / 2, 540);
  ctx.globalAlpha = 1;

  if (game.bestScore > 0) {
    ctx.fillStyle = '#ffe66d';
    ctx.font = '16px monospace';
    ctx.fillText(`BEST DIVE: ${game.bestScore}  ·  BEST WAVE: ${game.bestWave}`, VIEW.w / 2, 596);
  }
  ctx.restore();
}
