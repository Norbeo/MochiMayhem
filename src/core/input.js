// Entrées : joystick virtuel flottant (toucher/souris) + clavier (WASD, ZQSD, flèches).
// Sensibilité 1 à 5 : course du pouce (px) avant que le joystick suive le doigt. Plus c'est court, plus c'est vif.
const RADIUS = [64, 50, 38, 28, 20];
export const SENS_MAX = RADIUS.length;

export class Input {
  constructor(zone, joyEl, knobEl) {
    this.zone = zone;
    this.joy = joyEl;
    this.knob = knobEl;
    this.vx = 0;
    this.vy = 0;
    this.keys = new Set();
    this.id = null;
    this.ox = 0;
    this.oy = 0;
    this.enabled = false;
    this.setSensitivity(3);
    zone.addEventListener('pointerdown', (e) => this.down(e));
    zone.addEventListener('pointermove', (e) => this.move(e));
    zone.addEventListener('pointerup', (e) => this.up(e));
    zone.addEventListener('pointercancel', (e) => this.up(e));
    window.addEventListener('keydown', (e) => this.key(e, true));
    window.addEventListener('keyup', (e) => this.key(e, false));
    window.addEventListener('blur', () => {
      this.keys.clear();
      this.release();
    });
  }

  setSensitivity(level) {
    this.maxR = RADIUS[Math.min(SENS_MAX, Math.max(1, level || 3)) - 1];
    const size = this.maxR * 2 + 34;
    this.joy.style.width = this.joy.style.height = `${size}px`;
    this.joy.style.margin = `${-size / 2}px 0 0 ${-size / 2}px`;
  }

  setEnabled(v) {
    this.enabled = v;
    if (!v) {
      this.release();
      this.keys.clear();
    }
  }

  down(e) {
    if (!this.enabled || this.id !== null) return;
    this.id = e.pointerId;
    this.ox = e.clientX;
    this.oy = e.clientY;
    this.zone.setPointerCapture?.(e.pointerId);
    this.joy.style.display = 'block';
    this.joy.style.left = `${this.ox}px`;
    this.joy.style.top = `${this.oy}px`;
    this.knob.style.transform = 'translate(-50%, -50%)';
    e.preventDefault();
  }

  move(e) {
    if (e.pointerId !== this.id) return;
    let dx = e.clientX - this.ox;
    let dy = e.clientY - this.oy;
    const d = Math.hypot(dx, dy);
    if (d > this.maxR) {
      // le joystick « suit » le doigt quand on dépasse la zone
      const k = (d - this.maxR) / d;
      this.ox += dx * k;
      this.oy += dy * k;
      this.joy.style.left = `${this.ox}px`;
      this.joy.style.top = `${this.oy}px`;
      dx = e.clientX - this.ox;
      dy = e.clientY - this.oy;
    }
    const dd = Math.hypot(dx, dy) || 1;
    // vitesse toujours maximale dès la sortie de la zone morte : le héros ne ralentit jamais
    if (dd < this.maxR * 0.15) {
      this.vx = this.vy = 0;
    } else {
      this.vx = dx / dd;
      this.vy = dy / dd;
    }
    this.knob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
  }

  up(e) {
    if (e.pointerId !== this.id) return;
    this.release();
  }

  release() {
    this.id = null;
    this.vx = this.vy = 0;
    this.joy.style.display = 'none';
  }

  key(e, down) {
    const k = e.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'w', 'a', 's', 'd', 'z', 'q'].includes(k)) {
      if (down) this.keys.add(k);
      else this.keys.delete(k);
      if (this.enabled) e.preventDefault();
    }
  }

  vector() {
    if (!this.enabled) return [0, 0];
    let x = 0;
    let y = 0;
    const K = this.keys;
    if (K.has('arrowleft') || K.has('a') || K.has('q')) x -= 1;
    if (K.has('arrowright') || K.has('d')) x += 1;
    if (K.has('arrowup') || K.has('w') || K.has('z')) y -= 1;
    if (K.has('arrowdown') || K.has('s')) y += 1;
    if (x || y) {
      const m = Math.hypot(x, y);
      return [x / m, y / m];
    }
    return [this.vx, this.vy];
  }
}
