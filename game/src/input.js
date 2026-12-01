// Keyboard + mouse for NOVA HARVEST, in the browser only.
// WASD or arrows steer, Space or a click dashes, P pauses, M mutes,
// R restarts instantly. Dash, pause, mute and restart are edge-triggered:
// a press queues once and the game loop consumes it, so holding a key
// never fires twice.

export function createInput() {
  return {
    keys: new Set(),
    dashQueued: false,
    pauseQueued: false,
    muteQueued: false,
    restartQueued: false,
    startQueued: false,
    mouseX: 640,
    mouseY: 360,
  };
}

const STEER = {
  ArrowLeft: [-1, 0],
  KeyA: [-1, 0],
  ArrowRight: [1, 0],
  KeyD: [1, 0],
  ArrowUp: [0, -1],
  KeyW: [0, -1],
  ArrowDown: [0, 1],
  KeyS: [0, 1],
};

export function attachInput(input, canvas) {
  window.addEventListener('keydown', (event) => {
    if (event.code in STEER || event.code === 'Space') event.preventDefault();
    if (event.repeat) return;
    input.keys.add(event.code);
    if (event.code === 'Space') {
      input.dashQueued = true;
      input.startQueued = true;
    }
    if (event.code === 'KeyP') input.pauseQueued = true;
    if (event.code === 'KeyM') input.muteQueued = true;
    if (event.code === 'KeyR') input.restartQueued = true;
    if (event.code === 'Enter') input.startQueued = true;
  });
  window.addEventListener('keyup', (event) => {
    input.keys.delete(event.code);
  });
  window.addEventListener('blur', () => {
    input.keys.clear();
  });
  canvas.addEventListener('mousemove', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = ((event.clientX - rect.left) / rect.width) * 1280;
    input.mouseY = ((event.clientY - rect.top) / rect.height) * 720;
  });
  canvas.addEventListener('mousedown', (event) => {
    event.preventDefault();
    input.dashQueued = true;
    input.startQueued = true;
  });
}

// Read the current steering direction and consume the queued dash.
// Returns a plain {x, y, dash} frame the world steps with.
export function pollInput(input) {
  let x = 0;
  let y = 0;
  for (const code of input.keys) {
    const dir = STEER[code];
    if (dir) {
      x += dir[0];
      y += dir[1];
    }
  }
  if (x !== 0 || y !== 0) {
    const len = Math.hypot(x, y);
    x /= len;
    y /= len;
  }
  const frame = { x, y, dash: input.dashQueued };
  input.dashQueued = false;
  return frame;
}

export function consumeFlag(input, name) {
  const value = input[name];
  input[name] = false;
  return value;
}
