// input.js — keyboard, mouse and pointer state, with edge-triggered presses.

export const input = {
  left: false,
  right: false,
  mouseX: null,
  pointerDown: false,
  pressed: new Set(),

  /** Wire listeners to the window and the canvas; call once. */
  attach(canvas) {
    const key = (code) => {
      if (code === 'ArrowLeft' || code === 'KeyA') return 'left';
      if (code === 'ArrowRight' || code === 'KeyD') return 'right';
      return null;
    };
    window.addEventListener('keydown', (ev) => {
      if (['ArrowLeft', 'ArrowRight', 'Space'].includes(ev.code)) ev.preventDefault();
      const dir = key(ev.code);
      if (dir === 'left') this.left = true;
      if (dir === 'right') this.right = true;
      if (!ev.repeat) this.pressed.add(ev.code);
    });
    window.addEventListener('keyup', (ev) => {
      const dir = key(ev.code);
      if (dir === 'left') this.left = false;
      if (dir === 'right') this.right = false;
    });
    const toGameX = (clientX) => {
      const r = canvas.getBoundingClientRect();
      return ((clientX - r.left) / r.width) * canvas.width;
    };
    canvas.addEventListener('pointermove', (ev) => {
      this.mouseX = toGameX(ev.clientX);
    });
    canvas.addEventListener('pointerdown', (ev) => {
      this.mouseX = toGameX(ev.clientX);
      this.pointerDown = true;
      this.pressed.add('Pointer');
    });
    window.addEventListener('pointerup', () => {
      this.pointerDown = false;
    });
    window.addEventListener('blur', () => {
      this.left = false;
      this.right = false;
      this.mouseX = null;
    });
  },

  /** True once for a key pressed since the last check; consumes it. */
  wasPressed(code) {
    if (!this.pressed.has(code)) return false;
    this.pressed.delete(code);
    return true;
  },

  /** Any of the start/restart keys pressed since the last check. */
  startPressed() {
    return (
      this.wasPressed('Space') ||
      this.wasPressed('Enter') ||
      this.wasPressed('KeyR') ||
      this.wasPressed('Pointer')
    );
  },

  clearPressed() {
    this.pressed.clear();
  },
};
