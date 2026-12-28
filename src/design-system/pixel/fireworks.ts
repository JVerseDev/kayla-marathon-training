/**
 * Fireworks in the pet's own pixels, for a canvas as big as the sky. Pure: `step()` is one picture, `paint()` says which
 * squares to fill. Whole pixels, a dozen pictures a second, small lights on a dark sky: nothing ever lights up the whole
 * screen. When they're shown is decided in components/pet/NewYear.tsx.
 */
export const FIREWORK_MS = 80;

export type Shell = "round" | "ring" | "willow" | "heart";
export const SHELLS: Shell[] = ["round", "ring", "willow", "heart"];
/** Bright while it's young, darker as it goes out. */
const COLORS: Array<[string, string]> = [["yellow", "yellow-2"], ["pink", "pink-2"], ["teal", "teal-2"], ["lilac", "lilac-2"], ["orange", "orange-2"], ["green", "green-2"], ["red", "red-2"]];
const DRAG = 0.9;
const FALL = 0.06;
/** Never more lights than this at once, however fast somebody taps. */
export const MOST = 900;
const ROCKETS = 8;

interface Light {
  x: number;
  y: number;
  vx: number;
  vy: number;
  t: number;
  life: number;
  key: string;
  dim: string;
  size: number;
  /** Flies here first and stays until `stay`: part of a number. */
  to?: { x: number; y: number; from: { x: number; y: number }; stay: number };
}
interface Rocket {
  x: number;
  y: number;
  /** Where it bursts. */
  top: number;
  t: number;
  n: number;
  then: () => void;
}

/** 0 to 9, five dots wide and seven high. */
const DIGITS = ["01110100011001110101110011000101110", "00100011000010000100001000010001110", "01110100010000100010001000100011111", "11111000100010000010000011000101110", "00010001100101010010111110001000010", "11111100001111000001000011000101110", "00110010001000011110100011000101110", "11111000010001000100010000100001000", "01110100011000101110100011000101110", "01110100011000101111000010001001100"];
/** The dots of a digit, from its middle. */
export const dotsOf = (d: string): Array<[number, number]> => [...DIGITS[Number(d)]].flatMap((on, i): Array<[number, number]> => (on === "1" ? [[(i % 5) - 2, Math.floor(i / 5) - 3]] : []));
/** How far apart the dots of `text` are, so all of it fits into this much sky. */
export const gapFor = (text: string, w: number, h: number) => Math.max(2, Math.min(7, Math.floor((w - 10) / (text.length * 6.2 - 1)), Math.floor((h * 0.5) / 7)));
const HEART: Array<[number, number]> = Array.from({ length: 30 }, (_, i) => {
  const a = (i / 30) * Math.PI * 2;
  return [Math.sin(a) ** 3, -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 16];
});

export class Fireworks {
  lights: Light[] = [];
  rockets: Rocket[] = [];
  private n = 0;
  /** `rnd`: a number from 0 to 1, so a test can repeat it. */
  constructor(
    /** The sky, in art pixels. It may change while the show is on: a phone was turned. */
    public w: number,
    public h: number,
    private rnd: () => number = Math.random,
  ) {}
  private color = () => COLORS[this.n++ % COLORS.length];
  private add(l: Omit<Light, "t">) {
    if (this.lights.length < MOST) this.lights.push({ ...l, t: 0 });
  }

  /** Climbs to this place, then does `then`. */
  rocket(x: number, y: number, then: () => void) {
    if (this.rockets.length >= ROCKETS) return false;
    this.rockets.push({ x: Math.round(x), y: this.h, top: Math.round(y), t: 0, n: 7 + Math.round(((this.h - y) / this.h) * 4), then });
    return true;
  }
  /** One shell, from the ground. */
  launch(x: number, y: number, kind: Shell = SHELLS[Math.floor(this.rnd() * SHELLS.length)]) {
    return this.rocket(x, y, () => this.burst(x, y, kind));
  }

  burst(x: number, y: number, kind: Shell) {
    // As wide as the sky allows: a small one on a small screen.
    const big = Math.max(0.7, Math.min(1.7, Math.min(this.w, this.h) / 95));
    const [key, dim] = kind === "heart" ? ["red", "red-2"] : kind === "willow" ? ["yellow", "orange-2"] : this.color();
    const [key2, dim2] = this.color();
    const fly = (vx: number, vy: number, life: number, k = key, d = dim) => this.add({ x, y, vx: vx * big, vy: vy * big, life, key: k, dim: d, size: 2 });
    if (kind === "heart") return HEART.forEach(([hx, hy]) => fly(hx * 1.7, hy * 1.6, 15 + this.rnd() * 5));
    const rings: Array<[number, number, string, string]> = kind === "ring" ? [[26, 2.2, key, dim], [8, 0.5, key2, dim2]] : kind === "willow" ? [[22, 2, key, dim], [12, 1.1, key, dim]] : [[26, 2.4, key, dim], [18, 1.5, key2, dim2], [8, 0.7, key, dim]];
    for (const [n, speed, k, d] of rings)
      for (let i = 0; i < n; i++) {
        const a = ((i + this.rnd() * 0.4) / n) * Math.PI * 2;
        const v = speed * (kind === "ring" ? 1 : 0.85 + this.rnd() * 0.3);
        fly(Math.cos(a) * v, Math.sin(a) * v, (kind === "willow" ? 24 : 13) + this.rnd() * 6, k, d);
      }
  }

  /** A number written in lights around (x, y). It stays for `stay` pictures, then falls out of the sky. */
  write(text: string, x: number, y: number, gap: number, stay: number, one?: number) {
    // Thick enough to read as lines, with a bit of night between the lights.
    const size = Math.max(1, Math.min(4, gap - 1 - Math.floor(gap / 4)));
    [...text].forEach((d, i) => {
      if (one !== undefined && one !== i) return;
      const cx = x + (i - (text.length - 1) / 2) * gap * 6.2;
      const [key, dim] = COLORS[i % COLORS.length];
      for (const [dx, dy] of dotsOf(d)) this.add({ x: cx, y, vx: (this.rnd() - 0.5) * 0.5, vy: this.rnd() * 0.3, life: stay + 14 + this.rnd() * 8, key, dim, size, to: { x: Math.round(cx + dx * gap), y: Math.round(y + dy * gap), from: { x: cx, y }, stay } });
    });
  }

  step() {
    for (const r of this.rockets) {
      r.t++;
      const p = Math.min(1, r.t / r.n);
      r.y = this.h + (r.top - this.h) * (1 - (1 - p) ** 2);
      this.add({ x: r.x, y: r.y + 1, vx: 0, vy: 0.1, life: 4 + this.rnd() * 3, key: "yellow", dim: "orange-2", size: 1 });
    }
    const there = this.rockets.filter((r) => r.t >= r.n);
    this.rockets = this.rockets.filter((r) => r.t < r.n);
    for (const l of this.lights) {
      l.t++;
      if (l.to && l.t <= l.to.stay) {
        const p = 1 - (1 - Math.min(1, l.t / 5)) ** 2;
        l.x = l.to.from.x + (l.to.x - l.to.from.x) * p;
        l.y = l.to.from.y + (l.to.y - l.to.from.y) * p;
        continue;
      }
      l.x += l.vx;
      l.y += l.vy;
      l.vx *= DRAG;
      l.vy = l.vy * DRAG + FALL;
    }
    this.lights = this.lights.filter((l) => l.t < l.life && l.y < this.h);
    there.forEach((r) => r.then());
  }

  /** Every light as a square: left, top, size and color key. */
  paint(fill: (x: number, y: number, size: number, key: string) => void) {
    for (const r of this.rockets) fill(r.x, Math.round(r.y), 1, "white");
    this.lights.forEach((l, i) => {
      const set = l.to && l.t <= l.to.stay;
      const left = 1 - l.t / l.life;
      // Going out, a light blinks before it's gone.
      if (!set && left < 0.35 && (l.t + i) % 2) return;
      // A number twinkles, a few of its lights at a time.
      const key = set ? ((l.t * 7 + i * 13) % 29 < 2 ? "white" : l.key) : l.t < 2 ? "white" : left > 0.5 ? l.key : l.dim;
      // Big and bright at first, a single pixel at the end.
      fill(Math.round(l.x), Math.round(l.y), set || left > 0.4 ? l.size : 1, key);
    });
  }
}
