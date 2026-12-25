/**
 * A tiny pixel-art painter. Shapes are rasterised onto a grid of palette keys (`"gold"` → `--px-gold`),
 * and every part gets the same one-pixel outline and lower-edge shading, so all sprites share one style.
 * Pure: no DOM. Colors are looked up later (see render.ts).
 */
export type Mask = Uint8Array;

export interface PartOpts {
  /** Key for the lower/right shading. Default: `${key}-2`; `false` for flat. */
  shade?: string | false;
  /** Outline key, or `false` for none. */
  outline?: string | false;
  /** How many pixels of shade along the bottom edge. */
  depth?: number;
}

export class Painter {
  readonly px: Array<string | null>;
  /** Offset added to everything drawn (used to move the head, hop, squash…). */
  ox = 0;
  oy = 0;
  outline = "ink";

  constructor(
    readonly w: number,
    readonly h: number,
  ) {
    this.px = new Array(w * h).fill(null);
  }

  /* ---------- masks ---------- */

  private build(test: (x: number, y: number) => boolean): Mask {
    const m = new Uint8Array(this.w * this.h);
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) if (test(x + 0.5 - this.ox, y + 0.5 - this.oy)) m[y * this.w + x] = 1;
    return m;
  }
  /** Ellipse. `n` > 2 squares it off; `deg` rotates it clockwise. */
  ell(cx: number, cy: number, rx: number, ry: number, n = 2, deg = 0): Mask {
    const c = Math.cos((deg * Math.PI) / 180);
    const s = Math.sin((deg * Math.PI) / 180);
    return this.build((x, y) => {
      const dx = x - cx;
      const dy = y - cy;
      const u = Math.abs((dx * c + dy * s) / rx);
      const v = Math.abs((-dx * s + dy * c) / ry);
      return Math.pow(u, n) + Math.pow(v, n) <= 1;
    });
  }
  rect(x0: number, y0: number, w: number, h: number): Mask {
    return this.build((x, y) => x > x0 && x < x0 + w && y > y0 && y < y0 + h);
  }
  poly(pts: Array<[number, number]>): Mask {
    return this.build((x, y) => {
      let inside = false;
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        const [xi, yi] = pts[i];
        const [xj, yj] = pts[j];
        if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
      }
      return inside;
    });
  }
  or(...ms: Mask[]): Mask {
    const out = new Uint8Array(this.w * this.h);
    ms.forEach((m) => m.forEach((v, i) => v && (out[i] = 1)));
    return out;
  }
  and(a: Mask, b: Mask): Mask {
    return a.map((v, i) => (v && b[i] ? 1 : 0));
  }
  minus(a: Mask, b: Mask): Mask {
    return a.map((v, i) => (v && !b[i] ? 1 : 0));
  }
  private at(m: Mask, x: number, y: number) {
    return x >= 0 && y >= 0 && x < this.w && y < this.h ? m[y * this.w + x] : 0;
  }

  /* ---------- painting ---------- */

  /** A solid part: outline around it, fill, shade along the lower edge. Returns its mask for clipping patches. */
  part(m: Mask, key: string, o: PartOpts = {}): Mask {
    const outline = o.outline === undefined ? this.outline : o.outline;
    const shade = o.shade === undefined ? key + "-2" : o.shade;
    const depth = o.depth ?? 1;
    for (let y = 0; y < this.h; y++)
      for (let x = 0; x < this.w; x++) {
        const i = y * this.w + x;
        if (m[i]) {
          const low = shade && (!this.at(m, x, y + depth) || !this.at(m, x + 1, y + depth - 1) || !this.at(m, x + 1, y));
          this.px[i] = low ? shade : key;
        } else if (outline && (this.at(m, x - 1, y) || this.at(m, x + 1, y) || this.at(m, x, y - 1) || this.at(m, x, y + 1))) {
          this.px[i] = outline;
        }
      }
    return m;
  }
  /**
   * The animals' coat: a light rim along the top (`key-1`), the coat itself, and shade (`key-2`) down the sides and underneath.
   * `out` lights one side as well (−1 left, 1 right), for ears and tails that stick out.
   */
  fur(m: Mask, key: string, o: { light?: string | false; shade?: string | false; out?: -1 | 1; from?: number; lit?: number } = {}): Mask {
    const light = o.light === undefined ? key + "-1" : o.light;
    const shade = o.shade === undefined ? key + "-2" : o.shade;
    let y0 = this.h;
    let y1 = 0;
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) if (m[y * this.w + x]) (y0 = Math.min(y0, y)), (y1 = y);
    this.part(m, key, { shade: false });
    for (let y = y0; y <= y1; y++)
      for (let x = 0; x < this.w; x++) {
        const i = y * this.w + x;
        if (!m[i]) continue;
        const t = (y - y0) / Math.max(1, y1 - y0);
        const left = !this.at(m, x - 1, y);
        const right = !this.at(m, x + 1, y);
        if (light && ((!this.at(m, x, y - 1) && t <= (o.lit ?? 0.4)) || (o.out && (o.out < 0 ? left : right) && t < 0.7))) this.px[i] = light;
        else if (shade && (!this.at(m, x, y + 1) || ((left || right) && t >= (o.from ?? 0.25)))) this.px[i] = shade;
      }
    return m;
  }
  /** Flat color without an outline, optionally clipped to another mask. */
  patch(m: Mask, key: string, clip?: Mask) {
    m.forEach((v, i) => {
      if (v && (!clip || clip[i])) this.px[i] = key;
    });
  }
  erase(m: Mask) {
    m.forEach((v, i) => v && (this.px[i] = null));
  }
  dot(x: number, y: number, key: string) {
    const X = Math.round(x + this.ox);
    const Y = Math.round(y + this.oy);
    if (X >= 0 && Y >= 0 && X < this.w && Y < this.h) this.px[Y * this.w + X] = key;
  }
  dots(pts: Array<[number, number]>, key: string) {
    pts.forEach(([x, y]) => this.dot(x, y, key));
  }
  hline(x: number, y: number, len: number, key: string) {
    for (let i = 0; i < len; i++) this.dot(x + i, y, key);
  }
  vline(x: number, y: number, len: number, key: string) {
    for (let i = 0; i < len; i++) this.dot(x, y + i, key);
  }
  box(x: number, y: number, w: number, h: number, key: string) {
    for (let i = 0; i < h; i++) this.hline(x, y + i, w, key);
  }
  /** Text-grid stamp. `.` is transparent; other letters come from `map`. `flip` mirrors it. */
  stamp(x: number, y: number, rows: string[], map: Record<string, string>, flip = false) {
    rows.forEach((r, j) => {
      const chars = flip ? [...r].reverse() : [...r];
      chars.forEach((c, i) => c !== "." && map[c] && this.dot(x + i, y + j, map[c]));
    });
  }
}
