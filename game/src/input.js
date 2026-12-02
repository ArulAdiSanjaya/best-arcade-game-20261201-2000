// Keyboard + mouse input. Movement keys are tracked as a held set; the
// mouse aim is converted from page pixels into canvas pixels, because the
// canvas is CSS-scaled to fit the window and raw client coordinates would
// point somewhere else entirely.
import { VIEW } from './config.js';

export function createInput(canvas) {
  const keys = new Set();
  // `down` tracks the button held right now; `clicked` latches a press until
  // the frame loop consumes it, so a quick press-and-release between two
  // frames is never lost.
  const mouse = { x: VIEW.w / 2, y: VIEW.h / 2 - 120, down: false, clicked: false };

  function toCanvas(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * VIEW.w,
      y: ((clientY - rect.top) / rect.height) * VIEW.h,
    };
  }

  function onKeyDown(event) {
    const key = event.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) {
      event.preventDefault();
    }
    keys.add(key);
  }

  function onKeyUp(event) {
    keys.delete(event.key.toLowerCase());
  }

  function onMouseMove(event) {
    const p = toCanvas(event.clientX, event.clientY);
    mouse.x = p.x;
    mouse.y = p.y;
  }

  function onMouseDown(event) {
    const p = toCanvas(event.clientX, event.clientY);
    mouse.x = p.x;
    mouse.y = p.y;
    mouse.down = true;
    mouse.clicked = true;
  }

  function onMouseUp() {
    mouse.down = false;
  }

  function onBlur() {
    keys.clear();
    mouse.down = false;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('mousedown', onMouseDown);
  window.addEventListener('mouseup', onMouseUp);
  window.addEventListener('blur', onBlur);

  return {
    keys,
    mouse,
    // A key pressed at any point since the last time it was consumed.
    pressed: new Set(),
    consume(key) {
      const hit = this.pressed.has(key);
      if (hit) this.pressed.delete(key);
      return hit;
    },
    // Movement vector from WASD or arrow keys, normalised.
    moveVector() {
      let x = 0;
      let y = 0;
      if (keys.has('a') || keys.has('arrowleft')) x -= 1;
      if (keys.has('d') || keys.has('arrowright')) x += 1;
      if (keys.has('w') || keys.has('arrowup')) y -= 1;
      if (keys.has('s') || keys.has('arrowdown')) y += 1;
      if (x !== 0 && y !== 0) {
        const inv = 1 / Math.hypot(x, y);
        x *= inv;
        y *= inv;
      }
      return { x, y };
    },
    firing() {
      return mouse.down || keys.has(' ');
    },
    // A mouse press since the last consume, whether or not the button is
    // still held. Title and game-over screens start on this, not on `down`.
    consumeClick() {
      const hit = mouse.clicked;
      mouse.clicked = false;
      return hit;
    },
    // Called by the main loop each frame: moves freshly pressed keys into
    // the consumable set. Keydown events land here via a listener below.
    poll() {
      for (const key of this._fresh) this.pressed.add(key);
      this._fresh.clear();
    },
    _fresh: new Set(),
  };
}

// Fresh-press tracking lives outside createInput's return so the keydown
// handler can feed it before poll() runs.
export function attachFreshPress(input) {
  window.addEventListener('keydown', (event) => {
    if (!event.repeat) input._fresh.add(event.key.toLowerCase());
  });
}
