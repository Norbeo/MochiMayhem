// Grille de hachage spatiale pour les collisions et les recherches de cibles.
export const CELL = 56;

export class Grid {
  constructor() {
    this.cells = new Map();
    this.used = [];
  }

  static key(cx, cy) {
    return ((cx & 1023) << 10) | (cy & 1023);
  }

  clear() {
    for (let i = 0; i < this.used.length; i++) this.used[i].length = 0;
    this.used.length = 0;
  }

  insert(e) {
    const k = Grid.key(Math.floor(e.x / CELL), Math.floor(e.y / CELL));
    let arr = this.cells.get(k);
    if (!arr) {
      arr = [];
      this.cells.set(k, arr);
    }
    if (arr.length === 0) this.used.push(arr);
    arr.push(e);
  }

  /** Appelle fn(e) pour chaque entité dont la cellule touche le disque (x, y, r). */
  query(x, y, r, fn) {
    const x0 = Math.floor((x - r) / CELL);
    const x1 = Math.floor((x + r) / CELL);
    const y0 = Math.floor((y - r) / CELL);
    const y1 = Math.floor((y + r) / CELL);
    for (let cx = x0; cx <= x1; cx++) {
      for (let cy = y0; cy <= y1; cy++) {
        const arr = this.cells.get(Grid.key(cx, cy));
        if (!arr) continue;
        for (let i = 0; i < arr.length; i++) fn(arr[i]);
      }
    }
  }

  /** Ennemi vivant le plus proche dans le rayon donné, avec filtre optionnel. */
  nearest(x, y, maxR, filter) {
    let best = null;
    let bestD = maxR * maxR;
    this.query(x, y, maxR, (e) => {
      if (e.dead) return;
      const dx = e.x - x;
      const dy = e.y - y;
      const d = dx * dx + dy * dy;
      if (d < bestD && (!filter || filter(e))) {
        bestD = d;
        best = e;
      }
    });
    return best;
  }
}
