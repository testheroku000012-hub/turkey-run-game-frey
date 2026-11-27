// Keyboard and mouse (and touch) input, gathered into one small state object
// the world reads each step. Space / ArrowUp / click jumps, ArrowDown / S
// slides, P pauses, M mutes, R restarts, Enter starts.

export class Input {
  constructor(canvas) {
    this.jumpPressed = false;
    this.jumpHeld = false;
    this.slidePressed = false;
    this.slideHeld = false;
    this.anyPressed = false;
    this.pausePressed = false;
    this.mutePressed = false;
    this.restartPressed = false;
    this.startPressed = false;
    this.pointerX = 0;
    this.pointerY = 0;
    this.pointerPressed = false;
    this.canvas = canvas;

    window.addEventListener('keydown', (event) => {
      if (event.repeat) return;
      if (event.code === 'Space' || event.code === 'ArrowUp' || event.code === 'KeyW') {
        this.jumpPressed = true;
        this.jumpHeld = true;
        this.anyPressed = true;
        event.preventDefault();
      } else if (event.code === 'ArrowDown' || event.code === 'KeyS') {
        this.slidePressed = true;
        this.slideHeld = true;
        this.anyPressed = true;
        event.preventDefault();
      } else if (event.code === 'KeyP' || event.code === 'Escape') {
        this.pausePressed = true;
      } else if (event.code === 'KeyM') {
        this.mutePressed = true;
      } else if (event.code === 'KeyR') {
        this.restartPressed = true;
      } else if (event.code === 'Enter') {
        this.startPressed = true;
        this.anyPressed = true;
      }
    });
    window.addEventListener('keyup', (event) => {
      if (event.code === 'Space' || event.code === 'ArrowUp' || event.code === 'KeyW') this.jumpHeld = false;
      if (event.code === 'ArrowDown' || event.code === 'KeyS') this.slideHeld = false;
    });
    canvas.addEventListener('pointerdown', (event) => {
      const rect = canvas.getBoundingClientRect();
      this.pointerX = event.clientX - rect.left;
      this.pointerY = event.clientY - rect.top;
      this.pointerPressed = true;
      this.anyPressed = true;
      // A click low on the screen slides, anywhere else jumps.
      if (this.pointerY > rect.height * 0.72) {
        this.slidePressed = true;
        this.slideHeld = true;
      } else {
        this.jumpPressed = true;
        this.jumpHeld = true;
      }
      event.preventDefault();
    });
    canvas.addEventListener('pointerup', () => {
      this.jumpHeld = false;
      this.slideHeld = false;
      this.pointerPressed = false;
    });
    canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  }

  /** Edge-triggered presses are consumed at the end of each frame. */
  endFrame() {
    this.jumpPressed = false;
    this.slidePressed = false;
    this.anyPressed = false;
    this.pausePressed = false;
    this.mutePressed = false;
    this.restartPressed = false;
    this.startPressed = false;
    this.pointerPressed = false;
  }
}
