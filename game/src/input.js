// Keyboard + mouse input for GOBBLE DASH. One clear job: turn raw events
// into a small state object the world reads each step — held keys, one-shot
// presses, and the pointer. The game never reads events directly.

export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    /** Keys currently held, by `event.code`. */
    this.keys = new Set();
    /** Keys pressed since the last step (one-shot actions read and clear these). */
    this.pressed = new Set();
    /** Pointer position in canvas pixels, or null when it never moved. */
    this.pointer = null;
    /** Whether the pointer button is currently held. */
    this.pointerDown = false;
    /** True on the frame a pointer press began. */
    this.clicked = false;
    /** True on the frame a pointer press ended. */
    this.released = false;

    window.addEventListener('keydown', (event) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
        event.preventDefault();
      }
      if (!event.repeat) this.pressed.add(event.code);
      this.keys.add(event.code);
    });
    window.addEventListener('keyup', (event) => {
      this.keys.delete(event.code);
    });
    window.addEventListener('blur', () => {
      this.keys.clear();
    });

    const toCanvas = (event) => {
      const rect = canvas.getBoundingClientRect();
      return {
        x: ((event.clientX - rect.left) / rect.width) * canvas.width,
        y: ((event.clientY - rect.top) / rect.height) * canvas.height,
      };
    };
    canvas.addEventListener('pointermove', (event) => {
      this.pointer = toCanvas(event);
    });
    canvas.addEventListener('pointerdown', (event) => {
      this.pointer = toCanvas(event);
      this.pointerDown = true;
      this.clicked = true;
    });
    window.addEventListener('pointerup', () => {
      this.pointerDown = false;
      this.released = true;
    });
  }

  /** Movement direction from WASD or the arrow keys: -1, 0 or 1 per axis. */
  moveDirection() {
    let x = 0;
    let y = 0;
    if (this.keys.has('ArrowLeft') || this.keys.has('KeyA')) x -= 1;
    if (this.keys.has('ArrowRight') || this.keys.has('KeyD')) x += 1;
    if (this.keys.has('ArrowUp') || this.keys.has('KeyW')) y -= 1;
    if (this.keys.has('ArrowDown') || this.keys.has('KeyS')) y += 1;
    return { x, y };
  }

  /** True while the player steers with the mouse (button held, no keys). */
  get steeringWithMouse() {
    return this.pointerDown && this.pointer !== null;
  }

  /** One-shot: was this key pressed since the last step? */
  wasPressed(code) {
    return this.pressed.has(code);
  }

  /** Clear the one-shot flags at the end of a step. */
  endStep() {
    this.pressed.clear();
    this.clicked = false;
    this.released = false;
  }
}
