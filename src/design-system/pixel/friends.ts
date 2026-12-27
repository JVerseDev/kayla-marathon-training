import { partyHat } from "./compose";
import { Painter, type Mask } from "./painter";
import { SPRITE_H, SPRITE_PAD, SPRITE_TOP, SPRITE_W } from "./species";

/**
 * The ten friends from the road and the twelve rare guests of the yard, drawn in code on the pet's own grid (feet on the same line, middle at 20), a little
 * smaller than a grown pet so yours stays the biggest thing in the room. Neighbors aren't here: they borrow a pet's body.
 * One drawing per friend, posed by the loops below. Ids are the ones in data/petFriends.ts.
 */
export type FriendAnim = "stand" | "walk" | "play" | "rest" | "wave";
export const FRIEND_ANIMS: FriendAnim[] = ["stand", "walk", "play", "rest", "wave"];

interface Pose {
  /** The whole friend, down (+) or up (−). */
  y: number;
  /** The head only. */
  nod: number;
  /** Which foot is up. */
  step: 0 | 1 | 2;
  eyes: "open" | "blink" | "happy" | "sleep";
  /** Wings, arms or flippers: 0 down, 1 out, 2 up. */
  arm: 0 | 1 | 2;
  /** Sitting lower. */
  low: number;
  /** Counts up through the loop: for wings and tails that never stop. */
  t: number;
}
type P = Painter;

/* ---------- shared pieces ---------- */

const C = 20;
const both = (draw: (s: -1 | 1) => void) => ([-1, 1] as const).forEach(draw);

/** Block eyes like the pet's: 2×3, by the row of their top. `gap`: from the middle to the inner edge. */
function eyes(p: P, q: Pose, y: number, gap: number, o: { ink?: string; lid?: string; cx?: number } = {}) {
  const ink = o.ink ?? "ink";
  both((s) => {
    const x = (o.cx ?? C) + (s < 0 ? -gap - 2 : gap);
    if (q.eyes === "open") {
      p.box(x, y, 2, 3, ink);
      if (o.lid) p.hline(x, y - 1, 2, o.lid);
    } else if (q.eyes === "blink") p.hline(x, y + 2, 2, ink);
    else if (q.eyes === "happy") {
      p.hline(x, y, 2, ink);
      p.dots([[x - 1, y + 1], [x + 2, y + 1]], ink);
    } else {
      p.dots([[x - 1, y + 1], [x + 2, y + 1]], ink);
      p.hline(x, y + 2, 2, ink);
    }
  });
}
const blush = (p: P, y: number, gap: number, w = 3, key = "blush") => both((s) => p.box(s < 0 ? C - gap - w : C + gap, y, w, 2, key));
/** Two feet on the floor; the lifted one is a little higher. */
const feet = (p: P, q: Pose, dx: number, key: string, rx = 3, ry = 1.8) =>
  both((s) => {
    const up = q.step === (s < 0 ? 1 : 2) ? 2 : 0;
    p.part(p.ell(C + s * dx, 40 - up, rx, ry), key, { shade: false });
  });
const legs = (p: P, q: Pose, dx: number, top: number, w: number, key: string, toe = key + "-2") =>
  both((s) => {
    const up = q.step === (s < 0 ? 1 : 2) ? 2 : 0;
    const x = C + s * dx - w / 2;
    p.part(p.rect(x, top, w, 41 - top - up), key, { shade: false });
    p.hline(x, 40 - up, w, toe);
  });
/** Smile under a nose or beak, top row at `y`. Wide open when it's happy. */
const smile = (p: P, q: Pose, y: number, ink = "ink") => {
  if (q.eyes === "happy") p.stamp(C - 4, y, ["k..kk..k", ".kkrrkk.", "..krrk..", "...kk..."], { k: ink, r: "tongue" });
  else if (q.eyes === "sleep") p.hline(C - 1, y + 1, 2, ink);
  else p.stamp(C - 4, y, ["k..kk..k", ".kk..kk."], { k: ink });
};
/** Whatever is drawn inside moves with the head. */
const head = (p: P, q: Pose, draw: () => void) => {
  p.oy += q.nod + q.low;
  draw();
  p.oy -= q.nod + q.low;
};

/* ---------- everyone ---------- */

const ART: Record<string, (p: P, q: Pose) => void> = {
  parrot(p, q) {
    // Long tail behind it, down to the floor.
    p.part(p.poly([[C - 3.4, 30], [C + 3.4, 30], [C + 2.6, 42], [C - 2.6, 42]]), "red");
    p.vline(C, 34, 7, "red-2");
    feet(p, q, 4.6, "coal-1", 2.6, 1.5);
    const by = 30.5 + q.low * 0.5;
    const body = p.part(p.ell(C, by, 8.4, 9.4 - q.low * 0.5), "green", { depth: 2 });
    p.patch(p.ell(C, by + 2, 5, 6), "yellow", body);
    p.dots([[C - 3, 31], [C + 1, 30], [C - 1, 33], [C + 2, 34], [C - 4, 35]], "yellow-2");
    both((s) => {
      if (q.arm === 2) wing(p, p.ell(C + s * 11.4, 25, 7, 3.3, 2, s * -38), s);
      else if (q.arm === 1) wing(p, p.ell(C + s * 11.6, 29, 6.6, 3.2, 2, s * 12), s);
      else wing(p, p.ell(C + s * 7.8, 31, 3, 7.4, 2, s * -8), s);
    });
    head(p, q, () => {
      // A crest that's never quite combed.
      p.part(p.or(p.ell(C - 2.6, 7.4, 1.5, 3.6, 2, -26), p.ell(C + 0.4, 6, 1.6, 4), p.ell(C + 3.6, 7.6, 1.5, 3.2, 2, 28)), "red", { shade: false });
      const h = p.part(p.ell(C, 17, 10.4, 9), "green", { depth: 2 });
      p.patch(p.ell(C, 9.6, 6.4, 3), "red", h);
      p.patch(p.or(p.ell(C - 5.6, 18, 3.8, 4), p.ell(C + 5.6, 18, 3.8, 4)), "white", h);
      eyes(p, q, 16, 4);
      blush(p, 21, 6, 2);
      p.part(p.or(p.ell(C, 18.4, 3, 3.2), p.poly([[C - 2.6, 19], [C + 2.6, 19], [C, 25]])), "coal-1", { shade: "coal" });
      p.dots([[C - 1, 16], [C, 16]], "white");
      if (q.eyes === "happy") p.box(C - 1, 24, 2, 2, "tongue");
    });
  },

  slug(p, q) {
    // It leaves a little shine on the floor, and stretches as it goes.
    const long = q.step === 1 ? 1.6 : q.step === 2 ? -0.8 : 0;
    p.hline(2, 41, 7, "white-2");
    p.part(p.or(p.ell(23 - long, 37, 14 + long, 3.8, 2.4), p.ell(25, 35, 8.6, 4.4)), "yellow", { depth: 2 });
    p.dots([[24, 33], [28, 35], [31, 37], [26, 37], [34, 38], [21, 36], [29, 32]], "bark");
    head(p, q, () => {
      both((s) => p.part(p.limb(14 + s * 3.4, 20, 14 + s * (5.6 + (q.arm ? 1.4 : 0)), 11.4 - (q.arm === 2 ? 1 : 0), 1.1), "yellow", { shade: false }));
      p.part(p.or(p.ell(14, 26, 7.4, 8.4), p.ell(16, 34, 7.6, 6)), "yellow", { depth: 2 });
      p.patch(p.ell(14, 32, 4.4, 5), "cream");
      // Its eyes are up there.
      both((s) => {
        const x = 14 + s * (5.8 + (q.arm ? 1.4 : 0));
        const y = 9 - (q.arm === 2 ? 1 : 0);
        p.part(p.ell(x, y, 3.3, 3.3), "white", { shade: false });
        const l = Math.round(x - 1);
        if (q.eyes === "open") p.box(l, y - 1, 2, 3, "ink");
        else if (q.eyes === "happy") p.dots([[l - 1, y + 1], [l, y], [l + 1, y], [l + 2, y + 1]], "ink");
        else p.dots([[l - 1, y], [l, y + 1], [l + 1, y + 1], [l + 2, y]], "ink");
      });
      [8, 17].forEach((x) => p.box(x, 27, 3, 2, "blush"));
      if (q.eyes === "happy") p.stamp(11, 25, ["k....k", ".krrk.", "..kk.."], { k: "ink", r: "tongue" });
      else p.dots([[12, 25], [13, 26], [14, 26], [15, 25]], "ink");
    });
  },

  elk(p, q) {
    legs(p, q, 4.6, 32, 4, "capy", "bark");
    const b = p.fur(p.ell(C, 30.6 + q.low * 0.4, 8.6, 7.4), "capy");
    p.patch(p.ell(C, 28, 5, 5.4), "bark", b);
    if (q.arm)
      both((s) => {
        if (q.arm === 1 && s < 0) return;
        p.fur(p.limb(C + s * 6.6, 29, C + s * 11.6, 23, 2), "capy", { out: s });
        p.patch(p.ell(C + s * 11.6, 22.6, 1.6, 1.6), "bark");
      });
    head(p, q, () => {
      // New antlers, still soft: two branches each.
      both((s) => p.part(p.or(p.limb(C + s * 4, 10, C + s * 7.6, 2, 1.2), p.limb(C + s * 7.6, 2, C + s * 7, -5, 1.1), p.limb(C + s * 6.6, 4.6, C + s * 12.4, 1, 1), p.limb(C + s * 12.4, 1, C + s * 13.4, -3.4, 0.9)), "horn", { shade: false }));
      both((s) => {
        p.fur(p.ell(C + s * 11.4, 12.4, 4.4, 2.5, 2, s * -20), "capy", { out: s });
        p.patch(p.ell(C + s * 11.6, 12.6, 2.4, 1.1, 2, s * -20), "shell");
      });
      const h = p.fur(p.ell(C, 16.6, 9.2, 9, 2.3), "capy");
      p.patch(p.ell(C, 9.6, 4.4, 2.6), "bark", h);
      p.patch(p.ell(C, 22, 5.6, 4, 2.4), "cream", h);
      eyes(p, q, 14, 4, { lid: "capy-1" });
      blush(p, 19, 6, 2);
      p.box(C - 2, 18, 4, 2, "ink");
      p.dot(C - 1, 18, "coal-1");
      smile(p, q, 21);
    });
  },

  seal(p, q) {
    // A loaf with a tail that says how it feels.
    const up = q.arm === 2 ? -3 : q.arm === 1 ? -1 : 0;
    p.part(p.or(p.ell(32.4, 37 + up, 4, 2, 2, -34), p.ell(33.6, 39.4 + up * 0.6, 4, 1.8, 2, 10)), "snow");
    p.fur(p.ell(C + 1, 34 + q.low * 0.3, 12.4, 7 - q.low * 0.3, 2.4), "snow");
    p.dots([[28, 31], [30, 34], [26, 35], [29, 37], [12, 37]], "metal-2");
    both((s) => {
      if (q.arm === 2 || (q.arm === 1 && s > 0)) p.fur(p.ell(C + s * 12, 29.6, 5, 2.3, 2, s * -34), "snow", { out: s });
      else p.fur(p.ell(C + s * 10.4, 39 - (q.step === (s < 0 ? 1 : 2) ? 1.4 : 0), 4.6, 2, 2, s * 14), "snow");
    });
    head(p, q, () => {
      const h = p.fur(p.ell(C, 20.6, 10.6, 9.6, 2.2), "snow");
      p.dots([[14, 13], [16, 12], [24, 12], [26, 14], [21, 13]], "metal-2");
      p.patch(p.or(p.ell(C - 2.6, 25, 3.4, 2.7), p.ell(C + 2.6, 25, 3.4, 2.7)), "white", h);
      eyes(p, q, 18, 4, { lid: "white" });
      if (q.eyes === "open") p.dots([[C - 6, 18], [C + 4, 18]], "white");
      blush(p, 23, 7, 2);
      p.box(C - 2, 22, 4, 2, "ink");
      smile(p, q, 24);
      p.dots([[9, 24], [8, 26], [31, 24], [32, 26]], "ink");
    });
  },

  raccoon(p, q) {
    // The tail gives it away every time.
    const sway = q.t % 8 < 4 ? 0 : 1;
    const tail = p.fur(p.ell(31.4 + sway, 30.6, 4, 9, 2.2, 24), "snow", { light: false });
    [23, 28, 33].forEach((y) => p.patch(p.rect(24, y, 16, 3), "coal", tail));
    feet(p, q, 4.6, "coal", 3.2, 2);
    const b = p.fur(p.ell(C, 32.6 + q.low * 0.4, 8, 8 - q.low * 0.4), "metal", { light: "snow", shade: "metal-2" });
    p.patch(p.ell(C, 34, 4.8, 5.6), "white", b);
    both((s) => {
      const to: [number, number] = q.arm === 2 ? [C + s * 12, 23] : q.arm === 1 && s > 0 ? [C + 11.6, 23] : q.arm === 1 ? [C - 10, 32] : [C + s * 4.4, 33.4];
      p.part(p.limb(C + s * 6.8, 29.4, ...to, 1.8), "coal", { shade: false });
    });
    head(p, q, () => {
      both((s) => {
        p.part(p.ell(C + s * 7.8, 10.4, 3.4, 3.8, 2, s * 16), "coal", { shade: false });
        p.patch(p.ell(C + s * 7.6, 11, 1.7, 2.1, 2, s * 16), "white");
      });
      const h = p.fur(p.ell(C, 18.6, 11.4, 9, 2.3), "metal", { light: "snow", shade: "metal-2" });
      p.patch(p.or(p.ell(C - 7.4, 23, 5, 3.4), p.ell(C + 7.4, 23, 5, 3.4)), "white", h);
      p.patch(p.or(p.ell(C - 5.4, 18.6, 4.8, 3.3, 2, -14), p.ell(C + 5.4, 18.6, 4.8, 3.3, 2, 14)), "coal", h);
      p.patch(p.or(p.ell(C, 23.6, 4.2, 3.4), p.rect(C - 1, 11, 2, 9)), "white", h);
      eyes(p, q, 17, 4, { ink: "white" });
      if (q.eyes === "open") p.dots([[C - 5, 18], [C - 5, 19], [C + 4, 18], [C + 4, 19]], "ink");
      p.box(C - 1, 21, 2, 2, "ink");
      smile(p, q, 22);
    });
  },

  bear(p, q) {
    feet(p, q, 4.8, "ear", 3.6, 2.2);
    const b = p.fur(p.ell(C, 32.4 + q.low * 0.4, 9.2, 8.2 - q.low * 0.4), "ear");
    p.patch(p.ell(C, 34, 5.6, 5.4), "face", b);
    both((s) => {
      const to: [number, number] = q.arm === 2 ? [C + s * 13, 22.6] : q.arm === 1 && s > 0 ? [C + 12.8, 22.6] : [C + s * 9, 34];
      p.fur(p.limb(C + s * 7.4, 29, ...to, 2.2), "ear", { out: s });
    });
    head(p, q, () => {
      both((s) => {
        p.fur(p.ell(C + s * 8.4, 10.4, 3.7, 3.6), "ear", { out: s });
        p.patch(p.ell(C + s * 8.2, 10.8, 1.9, 1.9), "face");
      });
      const h = p.fur(p.ell(C, 18, 11, 9.6, 2.3), "ear");
      p.patch(p.ell(C, 23, 5.4, 3.9), "face", h);
      eyes(p, q, 16, 4, { lid: "ear-1" });
      blush(p, 21, 7);
      p.box(C - 2, 20, 4, 2, "ink");
      p.dot(C - 1, 20, "bark");
      smile(p, q, 22);
    });
  },

  hummingbird(p, q) {
    // Never on the ground, never still.
    const beat = q.t % 2;
    const down = q.eyes === "sleep";
    p.oy += down ? q.low : -7 + (q.t % 8 < 4 ? 0 : 1);
    if (!down) {
      both((s) => {
        const m = beat ? p.ell(C + s * 11, 20, 8, 3, 2, s * -32) : p.ell(C + s * 11.4, 27, 8, 2.8, 2, s * 22);
        p.part(m, "glass", { shade: "glass-2" });
      });
    }
    p.part(p.poly([[C - 2.6, 33], [C + 2.6, 33], [C + 4, 40.6], [C, 38.6], [C - 4, 40.6]]), "teal");
    const b = p.part(p.ell(C, 29.6, 6.4, 7), "green", { depth: 2 });
    p.patch(p.ell(C, 31, 4, 5), "white", b);
    if (down) both((s) => p.part(p.ell(C + s * 6, 30, 2.2, 5.4, 2, s * -8), "teal"));
    p.oy += q.nod;
    const h = p.part(p.ell(C, 19, 8.4, 7.6), "teal", { depth: 2 });
    p.patch(p.ell(C, 14, 5.4, 2.6), "green", h);
    // A throat like a ruby.
    p.patch(p.ell(C, 25, 5.4, 2.6), "pink", h);
    p.dots([[C - 3, 25], [C, 24], [C + 2, 25]], "pink-2");
    eyes(p, q, 17, 3);
    if (q.eyes === "open") p.dots([[C - 5, 17], [C + 3, 17]], "white");
    p.box(C - 1, 20, 2, 9, "ink");
    p.vline(C - 1, 20, 7, "coal-1");
    p.oy -= q.nod;
  },

  quail(p, q) {
    feet(p, q, 4.2, "orange", 2.6, 1.5);
    const b = p.part(p.ell(C, 32 + q.low * 0.5, 10.4, 8.6 - q.low * 0.5, 2.2), "coal-1", { shade: "coal", depth: 2 });
    p.patch(p.ell(C, 36, 7.4, 5.6), "cream", b);
    p.dots([[15, 34], [18, 36], [21, 34], [24, 36], [16, 38], [20, 38], [23, 38]], "bark");
    both((s) => p.part(q.arm ? p.ell(C + s * 11.4, 28 - (q.arm - 1) * 2, 5, 2.6, 2, s * (q.arm === 2 ? -34 : -6)) : p.ell(C + s * 9, 32, 2.6, 5.6, 2, s * -10), "bark", { shade: "bark-2" }));
    head(p, q, () => {
      // The hat feather, please admire it.
      const lean = q.t % 6 < 3 ? 0 : 1;
      p.part(p.limb(C, 12, C + 2 + lean, 5.4, 0.9), "ink", { outline: false, shade: false });
      p.part(p.ell(C + 5 + lean, 3.6, 3, 2.4, 2, -20), "ink", { shade: false, outline: "coal" });
      const h = p.part(p.ell(C, 18, 9, 7.8, 2.2), "bark", { depth: 2 });
      p.patch(p.ell(C, 22.4, 6.2, 4), "ink", h);
      p.patch(p.or(p.ell(C - 5, 18.6, 3.4, 3.6), p.ell(C + 5, 18.6, 3.4, 3.6)), "cream", h);
      p.patch(p.or(p.rect(C - 8, 14, 5, 1), p.rect(C + 3, 14, 5, 1)), "white", h);
      eyes(p, q, 17, 4);
      blush(p, 21, 5, 2);
      p.part(p.poly([[C - 2.4, 20], [C + 2.4, 20], [C, 24.4]]), "orange", { shade: false });
      if (q.eyes === "happy") p.hline(C - 1, 25, 2, "tongue");
    });
  },

  pelican(p, q) {
    feet(p, q, 5, "orange", 3.4, 1.6);
    p.fur(p.ell(C, 32 + q.low * 0.4, 10, 8.2 - q.low * 0.4), "bun");
    both((s) => {
      const m = q.arm === 2 ? p.ell(C + s * 13.4, 25, 6.6, 3.2, 2, s * -36) : q.arm === 1 ? p.ell(C + s * 13, 29, 6.4, 3, 2, s * 8) : p.ell(C + s * 8.8, 32, 3, 6.6, 2, s * -8);
      p.part(m, "metal", { shade: "metal-2" });
      if (!q.arm) p.box(C + (s < 0 ? -10 : 8), 36, 2, 2, "coal");
    });
    head(p, q, () => {
      p.part(p.or(p.ell(C - 1.4, 3.4, 1.3, 2.8, 2, -28), p.ell(C + 1.8, 3.4, 1.3, 2.8, 2, 28)), "straw", { shade: false });
      p.fur(p.ell(C, 12.4, 8.8, 7.8), "bun");
      // Room for eleven snacks.
      const full = q.eyes === "happy" ? 1.6 : 0;
      p.part(p.ell(C, 22 + full * 0.4, 8 + full, 6.6 + full, 2.2), "yellow", { shade: "yellow-2", depth: 2 });
      p.part(p.poly([[C - 9, 15], [C + 9, 15], [C + 7.6, 19.4], [C + 2, 21], [C - 2, 21], [C - 7.6, 19.4]]), "orange", { depth: 1 });
      p.hline(C - 5, 16, 10, "terra-1");
      p.dots([[C - 1, 18], [C, 18]], "orange-2");
      eyes(p, q, 9, 4);
      p.dots([[C - 8, 13], [C - 7, 13], [C + 6, 13], [C + 7, 13]], "blush");
    });
  },

  monarch(p, q) {
    // Slow wings; folded when it rests.
    const f = q.eyes === "sleep" ? 2 : q.t % 6 < 2 ? 0 : q.t % 6 < 3 || q.t % 6 > 4 ? 1 : 2;
    const w = [1, 0.82, 0.6][f];
    p.oy += q.eyes === "sleep" ? 1 + q.low - 3 : -5 + (f === 2 ? 1 : 0);
    p.outline = "line";
    both((s) => {
      const top = p.part(p.or(p.ell(C + s * 9.4 * w, 20, 8.6 * w, 8, 2.2, s * -24), p.ell(C + s * 13 * w, 14, 4.6 * w, 4)), "orange", { depth: 2 });
      const low = p.part(p.ell(C + s * 8 * w, 31.4, 6.6 * w, 6, 2.2, s * 18), "orange", { depth: 2 });
      // Veins and a rim of dots, like stained glass.
      [[C + s * 3, 22, C + s * 14 * w, 13], [C + s * 3, 24, C + s * 16 * w, 21]].forEach(([a, b, c, d]) => p.patch(p.limb(a, b, c, d, 0.5), "line", top));
      p.patch(p.limb(C + s * 3, 29, C + s * 11 * w, 35, 0.5), "line", low);
      [[15.6, 14], [17, 18], [16, 23]].forEach(([x, y]) => p.patch(p.rect(C + s * x * w - 0.5, y, 1, 1), "white"));
      [[11.6, 34], [8, 36]].forEach(([x, y]) => p.patch(p.rect(C + s * x * w - 0.5, y, 1, 1), "white"));
    });
    p.outline = "ink";
    p.part(p.ell(C, 28, 2.9, 7.4), "coal", { shade: "coal-2" });
    p.dots([[C - 1, 27], [C, 27], [C - 1, 30], [C, 30]], "white");
    p.oy += q.nod;
    both((s) => {
      p.patch(p.limb(C + s * 2, 13, C + s * 5, 7, 0.6), "ink");
      p.box(C + (s < 0 ? -6 : 5), 6, 2, 2, "ink");
    });
    p.part(p.ell(C, 17.6, 6.8, 6.2), "coal", { shade: "coal-2" });
    p.patch(p.ell(C, 18.8, 5.2, 4), "pad");
    eyes(p, q, 17, 2);
    blush(p, 20, 4, 1);
    if (q.eyes === "happy") p.dots([[C - 1, 21], [C, 21]], "tongue");
    else p.dots([[C - 1, 21], [C, 21]], "ink");
    p.oy -= q.nod;
    p.outline = "ink";
  },

  /* ---------- rare guests ---------- */

  karl(p, q) {
    // The fog itself: it never touches the ground, and never quite keeps its shape.
    const w = [0, 0.5, 1, 0.5][(q.t >> 1) % 4];
    const y = [0, -1, -1, 0][(q.t >> 2) % 4];
    p.outline = "metal-2";
    p.oy += y - 3 + q.low * 0.6;
    // Wisps it leaves behind.
    p.patch(p.or(p.ell(7 - w, 37, 5, 1.2), p.ell(30 + w, 39, 6, 1.2), p.ell(17, 41, 5, 1)), "sky-g");
    const arms = q.arm === 2 ? -5 : q.arm === 1 ? -2 : 0;
    const body = p.part(
      p.or(p.ell(C, 28, 13 + w * 0.6, 7.4, 2.4), p.ell(C - 8, 23, 7, 6.6), p.ell(C + 8.4, 23.6, 7, 6), p.ell(C - 1, 18 - w * 0.4, 9.4, 8), p.ell(C - 14 - w, 28 + arms, 4.6, 3.6), p.ell(C + 14 + w, 28 + arms, 4.6, 3.6)),
      "snow",
      { shade: "sky-g", depth: 2 },
    );
    p.patch(p.or(p.ell(C - 5, 13.6, 4, 1.6), p.ell(C - 11, 20, 2.4, 1.4)), "white", body);
    // The top of one tower, which it always takes along.
    p.outline = "ink";
    p.oy += q.nod;
    [C + 2, C + 6].forEach((x) => p.vline(x, 4, 8, "red"));
    [5, 8].forEach((v) => p.hline(C + 2, v, 5, "red"));
    p.hline(C + 1, 11, 7, "red-2");
    eyes(p, q, 20, 4);
    blush(p, 24, 7, 3);
    smile(p, q, 24);
    p.oy -= q.nod;
  },

  duck(p, q) {
    feet(p, q, 4, "orange", 3.2, 1.6);
    const tail = q.eyes === "happy" ? (q.t % 2) * 2 : 0;
    p.fur(p.poly([[C + 7, 32], [C + 14, 26 - tail], [C + 11, 35]]), "gold", { out: 1 });
    const b = p.fur(p.ell(C, 32 + q.low * 0.3, 11, 7.6 - q.low * 0.3, 2.3), "yellow", { light: "gold-1" });
    p.patch(p.ell(C, 34, 6, 4), "gold-1", b);
    both((s) => {
      if (q.arm === 2) p.fur(p.ell(C + s * 12, 25, 6, 2.8, 2, s * -40), "yellow", { light: "gold-1", out: s });
      else if (q.arm === 1) p.fur(p.ell(C + s * 12, 30, 5.4, 2.8, 2, s * -6), "yellow", { light: "gold-1", out: s });
      else p.fur(p.ell(C + s * 9, 32, 3, 5, 2, s * -10), "yellow", { light: "gold-1" });
    });
    head(p, q, () => {
      p.fur(p.ell(C, 18, 9.6, 9), "yellow", { light: "gold-1" });
      // A rain hat, tied under the chin.
      p.part(p.or(p.ell(C, 7.6, 7.6, 5), p.rect(C - 7.6, 7, 15.2, 3)), "blue", { shade: "blue-2" });
      p.part(p.ell(C, 10.6, 12, 2), "blue", { shade: "blue-2" });
      p.dots([[C - 4, 5], [C - 5, 6]], "white");
      eyes(p, q, 15, 4);
      blush(p, 19, 7, 2);
      p.part(p.ell(C, 21.4, 4.6, 1.9), "orange", { shade: "orange-2" });
      if (q.eyes === "happy") p.part(p.ell(C, 24, 3, 1.6), "orange", { shade: "tongue" });
      p.dots([[C - 1, 20], [C + 1, 20]], "orange-2");
    });
  },

  owl(p, q) {
    feet(p, q, 4, "straw-2", 2.8, 1.5);
    const b = p.fur(p.ell(C, 30.6 + q.low * 0.4, 10.4, 9.8 - q.low * 0.4, 2.3), "capy");
    p.patch(p.ell(C, 32, 6.4, 7.4), "cream", b);
    p.dots([[C - 3, 28], [C + 2, 28], [C - 1, 31], [C - 5, 31], [C + 4, 31], [C - 3, 34], [C + 2, 34]], "capy");
    both((s) => {
      if (q.arm === 2) p.fur(p.ell(C + s * 13, 24, 7, 3.4, 2, s * -42), "capy-2", { light: "capy", shade: "bark", out: s });
      else if (q.arm === 1) p.fur(p.ell(C + s * 13, 29, 6, 3.2, 2, s * -8), "capy-2", { light: "capy", shade: "bark", out: s });
      else p.fur(p.ell(C + s * 9.6, 31, 3.4, 7.6, 2, s * -6), "capy-2", { light: "capy", shade: "bark" });
    });
    head(p, q, () => {
      both((s) => p.fur(p.poly([[C + s * 5, 11], [C + s * 12, 3], [C + s * 11.4, 14]]), "capy", { out: s }));
      const h = p.fur(p.ell(C, 17, 12, 9.4, 2.3), "capy");
      both((s) => p.patch(p.ell(C + s * 5, 18, 5.4, 5.8), "cream", h));
      // Big round eyes; at night they shine.
      if (q.eyes === "open" || q.eyes === "blink")
        both((s) => {
          p.part(p.ell(C + s * 5, 17.6, 3.8, 3.8), "yellow", { shade: false });
          if (q.eyes === "open") (p.box(C + s * 5 - 1, 16, 2, 4, "ink"), p.dot(C + s * 5 - 1, 16, "white"));
          else p.hline(C + s * 5 - 3, 18, 6, "ink");
        });
      else eyes(p, q, 17, 4);
      blush(p, 22, 7, 2);
      p.part(p.poly([[C - 2, 20], [C + 2, 20], [C, 24.4]]), "orange", { shade: "orange-2" });
      // A little moon on a string.
      p.part(p.ell(C, 27, 2, 2), "moon", { shade: "yellow" });
    });
  },

  tortoise(p, q) {
    // Slow on purpose.
    both((s) => {
      const up = q.step === (s < 0 ? 1 : 2) ? 1 : 0;
      p.part(p.or(p.rect(C + s * 10 - 3, 34, 6, 7 - up), p.ell(C + s * 10, 40 - up, 3.6, 1.6)), "green", { shade: "green-2" });
    });
    p.part(p.poly([[C + 13, 36], [C + 19, 38 - (q.eyes === "happy" ? q.t % 2 : 0)], [C + 13, 39]]), "green", { shade: false });
    const low = q.low * 0.4;
    const shell = p.part(p.or(p.ell(C + 1, 28 + low, 14, 12, 2.2), p.rect(C - 13, 30 + low, 28, 6)), "log", { shade: "log-2", depth: 2 });
    p.patch(p.minus(shell, p.ell(C + 1, 28 + low, 12, 10, 2.2)), "log-2", shell);
    [[-6, 25], [7, 25], [1, 19], [-10, 31], [1, 31], [11, 31]].forEach(([x, y]) => p.patch(p.ell(C + x, y + low, 3.6, 3), "log-1", shell));
    p.part(p.rect(C - 14, 34 + low, 30, 3), "straw", { shade: "straw-2" });
    // A small flower that has been growing there for years.
    p.vline(C + 6, 11 + low, 6, "green-2");
    p.part(p.ell(C + 6.5, 10 + low, 2.6, 2.4), "pink", { shade: false });
    p.dot(C + 6, 10 + low, "yellow");
    if (q.arm) p.part(p.limb(C - 12, 34, C - 17, q.arm === 2 ? 25 : 30, 2), "green", { shade: "green-2" });
    p.oy += q.low * 0.7;
    head(p, q, () => {
      const h = p.part(p.or(p.ell(C - 6, 29, 8.4, 7.4, 2.3), p.rect(C - 9, 32, 7, 6)), "green", { shade: "green-2", depth: 2 });
      p.patch(p.ell(C - 6, 32.4, 5.4, 3), "grass", h);
      eyes(p, q, 27, 2, { cx: C - 6 });
      p.box(C - 14, 31, 2, 2, "blush");
      p.box(C, 31, 2, 2, "blush");
      if (q.eyes === "happy") p.stamp(C - 9, 32, ["k....k", ".krrk.", "..kk.."], { k: "ink", r: "tongue" });
      else p.dots([[C - 8, 32], [C - 7, 33], [C - 6, 33], [C - 5, 32]], "ink");
    });
    p.oy -= q.low * 0.7;
  },

  otter(p, q) {
    p.fur(p.limb(C + 7, 37, C + 16, 34 - (q.eyes === "happy" ? (q.t % 2) * 3 : 0), 2.2), "bark", { light: "capy-2", shade: "bark-2", out: 1 });
    feet(p, q, 4.6, "bark-2", 3.2, 1.7);
    const b = p.fur(p.ell(C, 31 + q.low * 0.4, 9, 9.6 - q.low * 0.4, 2.3), "bark", { light: "capy-2", shade: "bark-2" });
    p.patch(p.ell(C, 32, 5.6, 7), "capy-1", b);
    // Its favorite shell, held up when it's glad.
    const up = q.arm === 2 ? -6 : q.arm === 1 ? -2 : 0;
    both((s) => p.fur(p.limb(C + s * 8, 28, C + s * 3.6, 31 + up, 1.8), "bark", { light: "capy-2", shade: "bark-2" }));
    head(p, q, () => {
      both((s) => p.fur(p.ell(C + s * 9.4, 12, 2.6, 2.4), "bark", { light: "capy-2", shade: "bark-2" }));
      const h = p.fur(p.ell(C, 17.4, 11, 8.8, 2.3), "bark", { light: "capy-2", shade: "bark-2" });
      p.patch(p.or(p.ell(C, 21.6, 8, 4.4), p.ell(C, 24, 6, 2.6), p.ell(C - 5, 17, 3.4, 3.6), p.ell(C + 5, 17, 3.4, 3.6)), "capy-1", h);
      eyes(p, q, 15, 4);
      blush(p, 21, 6, 2);
      p.part(p.ell(C, 19.4, 2.4, 1.5), "coal", { shade: false, outline: false });
      smile(p, q, 21);
      p.dots([[C - 10, 21], [C - 11, 23], [C + 9, 21], [C + 10, 23]], "capy-1");
    });
    p.part(p.or(p.ell(C, 31 + up, 4, 3.2), p.rect(C - 2, 32 + up, 4, 2.4)), "shell");
    [-2, 0, 2].forEach((x) => p.vline(C + x - (x > 0 ? 1 : 0), 29 + up, 3, "shell-2"));
  },

  mayor(p, q) {
    // A sea lion of standing. The sash is real, the chain is chocolate.
    both((s) => {
      if (q.arm === 2 || (q.arm === 1 && s > 0)) p.fur(p.ell(C + s * 13, 29 - (q.arm === 2 ? 3 : 0), 6.4, 2.6, 2, s * -34), "capy-2", { light: "capy", shade: "bark", out: s });
      else p.fur(p.ell(C + s * 11.4, 38 - (q.step === (s < 0 ? 1 : 2) ? 1.6 : 0), 5.6, 2.3, 2, s * 16), "capy-2", { light: "capy", shade: "bark" });
    });
    p.fur(p.or(p.ell(C + 1, 32 + q.low * 0.4, 11, 9.4 - q.low * 0.4, 2.4), p.ell(C, 24 + q.low * 0.4, 8, 8)), "capy-2", { light: "capy", shade: "bark" });
    const sash = p.poly([[C - 9, 25], [C - 5, 23], [C + 10, 37], [C + 6, 40]]);
    p.part(sash, "red", { shade: "red-2" });
    p.dots([[C - 3, 28], [C - 1, 30], [C + 1, 32], [C + 3, 34]], "yellow");
    p.part(p.ell(C + 5, 35, 2.6, 2.6), "yellow");
    head(p, q, () => {
      p.fur(p.ell(C, 17.4, 10, 8.6, 2.3), "capy-2", { light: "capy", shade: "bark" });
      // The top hat.
      p.part(p.rect(C - 5, 0, 10, 9), "coal", { shade: "coal-2" });
      p.box(C - 5, 6, 10, 2, "red");
      p.part(p.rect(C - 9, 9, 18, 2.4), "coal", { shade: false });
      p.vline(C - 4, 1, 4, "coal-1");
      p.part(p.or(p.ell(C - 3, 21.6, 4, 3), p.ell(C + 3, 21.6, 4, 3)), "capy-1", { shade: "capy", outline: false });
      eyes(p, q, 14, 4);
      blush(p, 19, 7, 2);
      p.box(C - 2, 18, 4, 2, "ink");
      smile(p, q, 21);
      // A mustache with opinions.
      both((s) => p.dots([[C + s * 9 - (s > 0 ? 1 : 0), 21], [C + s * 10 - (s > 0 ? 1 : 0), 22], [C + s * 11 - (s > 0 ? 1 : 0), 22], [C + s * 9 - (s > 0 ? 1 : 0), 24], [C + s * 10 - (s > 0 ? 1 : 0), 25]], "white"));
    });
  },

  horang(p, q) {
    // A king, and very sure of it. The robe is one size up.
    p.fur(p.limb(C + 8, 37, C + 16, 32 - (q.eyes === "happy" ? (q.t % 2) * 3 : 0), 2), "ginger", { out: 1 });
    p.dots([[C + 12, 34], [C + 12, 35], [C + 15, 32], [C + 15, 33]], "ink");
    feet(p, q, 4.6, "coal", 3.4, 1.8);
    const low = q.low * 0.4;
    const robe = p.part(p.or(p.ell(C, 30 + low, 9, 7.4), p.poly([[C - 8.6, 30 + low], [C + 8.6, 30 + low], [C + 11, 39], [C - 11, 39]])), "wine", { depth: 2 });
    p.patch(p.rect(C - 11, 37, 22, 1), "yellow", robe);
    // The dragon is still being embroidered.
    p.part(p.ell(C, 32 + low, 3.6, 3.6), "yellow", { shade: "yellow-2", outline: false });
    p.dots([[C - 1, 31 + low], [C, 31 + low], [C - 2, 32 + low], [C + 1, 32 + low], [C - 1, 33 + low], [C, 34 + low]], "wine");
    both((s) => {
      const [x, y] = q.arm === 2 ? [13, 22] : q.arm === 1 ? [14, 28] : [10.4, 34];
      p.part(p.limb(C + s * 7, 28, C + s * x, y, 2.5), "wine");
      p.dots([[C + s * (x - 1.4) - (s < 0 ? 0 : 1), y - 1], [C + s * (x - 1.4) - (s < 0 ? 0 : 1), y]], "yellow");
      p.fur(p.ell(C + s * (x + 0.4), y + (q.arm === 2 ? -2 : q.arm ? 0 : 2), 2, 1.9), "ginger");
    });
    head(p, q, () => {
      both((s) => {
        p.fur(p.ell(C + s * 9, 10, 3.2, 3.2), "ginger", { out: s });
        p.patch(p.ell(C + s * 9, 10.4, 1.4, 1.4), "cream");
      });
      const h = p.fur(p.ell(C, 17, 11.6, 9.2, 2.4), "ginger");
      p.patch(p.or(p.ell(C - 3, 21.6, 4.6, 3.6), p.ell(C + 3, 21.6, 4.6, 3.6)), "white", h);
      // Three stripes on each cheek.
      both((s) => ([[14, 3], [17, 3], [20, 2]] as const).forEach(([y, n]) => p.hline(s < 0 ? C - 11 : C + 11 - n, y, n, "ink")));
      // The crown: a round cap, and two wings standing up behind it.
      both((s) => p.part(p.ell(C + s * 3.6, 0, 2.8, 5.6, 2.4), "coal", { shade: "coal-2" }));
      p.part(p.or(p.ell(C, 5, 7, 5, 2.6), p.rect(C - 7, 5, 14, 4)), "coal", { shade: "coal-2" });
      p.hline(C - 7, 8, 14, "yellow");
      p.box(C - 1, 5, 2, 2, "yellow");
      p.dots([[C - 5, 2], [C - 5, 3], [C - 4, 1]], "coal-1");
      eyes(p, q, 14, 4);
      // One brow is never impressed.
      if (q.eyes !== "happy") (p.hline(C - 7, 12, 3, "ink"), p.dots([[C + 4, 12], [C + 5, 11], [C + 6, 11]], "ink"));
      blush(p, 19, 6, 2);
      p.box(C - 1, 18, 2, 2, "nose");
      smile(p, q, 20);
    });
  },

  kkachi(p, q) {
    // Long blue tail feathers, a white jacket, a blue skirt, and the spoon she never puts down.
    p.part(p.poly([[C + 6, 32], [C + 9, 30], [C + 18, 37 - (q.eyes === "happy" ? (q.t % 2) * 2 : 0)], [C + 15, 40]]), "blue-2", { shade: "coal" });
    feet(p, q, 3.6, "coal", 2.8, 1.5);
    const low = q.low * 0.4;
    p.part(p.poly([[C - 5, 28 + low], [C + 5, 28 + low], [C + 10.6, 39], [C - 10.6, 39]]), "blue", { depth: 2 });
    [-6, -2, 2, 6].forEach((x) => p.vline(C + x, 34 + low, 5 - low, "blue-2"));
    p.part(p.ell(C, 27 + low, 7.4, 4.4, 2.4), "white");
    p.dots([[C - 2, 25 + low], [C - 1, 26 + low], [C, 27 + low], [C + 1, 26 + low], [C + 2, 25 + low]], "blue-2");
    p.vline(C + 1, 28 + low, 7, "red");
    p.vline(C + 2, 28 + low, 5, "red-2");
    both((s) => {
      const [x, y] = q.arm === 2 ? [12, 20] : q.arm === 1 ? [13, 27] : [9.6, 32];
      if (s > 0) {
        // Taller than her hat would be.
        const top = y - 11;
        p.part(p.or(p.limb(C + x + 1.4, y + 2, C + x + 1.4, top + 3, 0.7), p.ell(C + x + 1.4, top, 2.6, 3.2)), "log-1", { shade: "log" });
      }
      p.part(p.limb(C + s * 6, 26 + low, C + s * x, y, 2.3), "white");
      p.part(p.ell(C + s * (x + 0.6), y + (q.arm === 2 ? -1.4 : 1), 1.8, 1.8), "coal", { shade: false });
    });
    head(p, q, () => {
      // Her hair is up, held by a green pin.
      p.part(p.ell(C, 6.6, 4, 3.4), "coal", { shade: "coal-2" });
      const h = p.part(p.ell(C, 16, 10, 8.8, 2.2), "coal", { shade: "coal-2", depth: 2 });
      p.part(p.rect(C - 7, 6, 14, 2), "green", { shade: false });
      p.part(p.ell(C + 7.4, 7, 1.7, 1.7), "green", { shade: "green-2" });
      p.patch(p.or(p.ell(C - 4.6, 17.4, 4.4, 4.6), p.ell(C + 4.6, 17.4, 4.4, 4.6), p.ell(C, 21, 6, 4)), "white", h);
      p.dots([[C - 7, 10], [C - 8, 11], [C - 6, 9]], "blue");
      eyes(p, q, 15, 4);
      blush(p, 20, 6, 2);
      p.part(p.or(p.poly([[C - 2.6, 18], [C + 2.6, 18], [C, 23]]), p.ell(C, 18.4, 2.4, 1.2)), "coal-1", { shade: "coal" });
      if (q.eyes === "happy") p.box(C - 1, 22, 2, 2, "tongue");
    });
  },

  hana(p, q) {
    foxTail(p, q, "rust", "white");
    feet(p, q, 4, "coal", 2.8, 1.6);
    const low = q.low * 0.4;
    p.part(p.poly([[C - 5.4, 31 + low], [C + 5.4, 31 + low], [C + 8.6, 38.6], [C - 8.6, 38.6]]), "plum", { depth: 2 });
    p.part(p.ell(C, 28.4 + low, 6.8, 5, 2.4), "lilac");
    p.box(C - 3, 25 + low, 6, 2, "white");
    p.dots([[C - 1, 27 + low], [C, 27 + low], [C - 1, 29 + low], [C - 1, 31 + low]], "white");
    both((s) => {
      const [x, y] = q.arm === 2 ? [12, 20] : q.arm === 1 ? [12.6, 27] : [8.8, 33];
      p.part(p.limb(C + s * 5.6, 27 + low, C + s * x, y, 2), "lilac");
      // Not hers: a watch on a chain.
      if (s < 0) (p.vline(C - x - 1, y + 1, 3, "yellow-2"), p.part(p.ell(C - x - 0.6, y + 5.4, 1.9, 1.9), "yellow", { shade: "yellow-2" }));
      p.fur(p.ell(C + s * (x + 0.4), y + (q.arm === 2 ? -1.6 : 1), 1.8, 1.8), "rust");
    });
    head(p, q, () => {
      fox(p, q, "rust", () => {
        // A short dark bob with a fringe.
        p.part(p.minus(p.or(p.ell(C, 14, 11.6, 8.6, 2.4), p.rect(C - 11.6, 14, 23.2, 9)), p.or(p.rect(C - 8, 13, 16, 12), p.ell(C, 18, 8, 6))), "soot-2", { shade: "ink" });
        p.dots([[C - 7, 8], [C - 6, 7], [C - 5, 7], [C - 8, 9]], "soot-1");
      });
    });
  },

  baek(p, q) {
    foxTail(p, q, "metal", "white");
    legs(p, q, 3.4, 34, 4.4, "suit-2", "coal");
    const low = Math.round(q.low * 0.4);
    // A three-piece suit: jacket with square shoulders, waistcoat, shirt and tie.
    p.part(p.or(p.ell(C, 30 + low, 8, 7, 3), p.ell(C, 28.4 + low, 8.8, 3.6, 3)), "suit", { depth: 2 });
    both((s) => {
      const at = (d: number, w = 1) => (s > 0 ? C + d : C - d - w);
      // From the middle out: shirt, waistcoat, lapel with its notch, and the dark edge under the lapel.
      const rows: Array<[y: number, shirt: number, vest: number, lapel: number]> = [
        [27, 3, 0, 2], [28, 2, 0, 3], [29, 2, 0, 4], [30, 1, 1, 3], [31, 1, 1, 3], [32, 0, 2, 2], [33, 0, 2, 1], [34, 0, 1, 1],
      ];
      for (const [y, shirt, vest, lapel] of rows) {
        p.hline(at(0, shirt), y + low, shirt, "white");
        p.hline(at(shirt, vest), y + low, vest, "suit-2");
        p.hline(at(shirt + vest, lapel), y + low, lapel, "suit-1");
        p.dot(at(shirt + vest + lapel), y + low, "suit-2");
      }
      p.dot(at(5), 29 + low, "suit-2");
    });
    // The jacket's button, and a folded handkerchief.
    p.vline(C, 35 + low, 2, "suit-2");
    p.dot(C - 1, 35 + low, "gold");
    p.box(C + 5, 31 + low, 1, 1, "white");
    both((s) => {
      const [x, y] = q.arm === 2 ? [12, 20] : q.arm === 1 ? [12.6, 27] : [9.4, 33];
      p.part(p.limb(C + s * 7, 27.6 + low, C + s * x, y, 2.2), "suit");
      // A bit of white cuff, then the paw.
      p.patch(p.ell(C + s * (x + 0.2), y + (q.arm === 2 ? -0.6 : 0.4), 2, 1.4), "white");
      p.fur(p.ell(C + s * (x + 0.4), y + (q.arm === 2 ? -2 : 1.8), 1.8, 1.6), "metal", { light: "white" });
    });
    // The round white collar of the day.
    p.part(p.or(p.ell(C - 2.6, 26 + low, 2.8, 1.5, 2, 14), p.ell(C + 2.6, 26 + low, 2.8, 1.5, 2, -14)), "white", { shade: false });
    p.box(C - 1, 27 + low, 2, 5, "coal");
    p.dot(C - 1, 28 + low, "coal-1");
    p.dot(C - 1, 30 + low, "coal-1");
    head(p, q, () => {
      fox(p, q, "metal", () => {
        // Parted neatly on one side.
        p.part(p.or(p.ell(C + 2.4, 9, 8, 3.4, 2, 10), p.ell(C - 6.4, 9.6, 3.6, 2.8, 2, -24)), "coal", { shade: "coal-2" });
        p.dots([[C, 7], [C + 1, 7], [C + 2, 8], [C + 5, 8]], "coal-1");
      });
    });
  },

  nacho(p, q) {
    // Cook by day. The cape is a tablecloth, and the boots are his pride.
    const fly = q.arm === 2 ? 5 : q.arm === 1 || q.step ? 2 : 0;
    p.part(p.poly([[C - 7, 24], [C + 7, 24], [C + 15 + fly, 37 - fly], [C - 15 - fly, 37 - fly]]), "red", { depth: 2 });
    both((s) => {
      const up = q.step === (s < 0 ? 1 : 2) ? 2 : 0;
      p.part(p.rect(C + s * 5 - 3, 33, 6, 5), "teal", { shade: false });
      p.part(p.or(p.rect(C + s * 5 - 3, 37.4 - up, 6, 3), p.ell(C + s * 5.6, 40 - up, 3.8, 1.8)), "red", { shade: "red-2" });
      p.dots([[C + s * 5 - 1, 38 - up], [C + s * 5, 39 - up]], "white");
    });
    const low = q.low * 0.4;
    const b = p.fur(p.ell(C, 27.4 + low, 11.4, 6.2, 2.4), "ginger");
    p.patch(p.ell(C, 27 + low, 7.8, 5), "white", b);
    p.patch(p.rect(C - 12, 30 + low, 24, 5), "red", b);
    p.patch(p.rect(C - 12, 30 + low, 24, 1), "yellow", b);
    both((s) => {
      const [x, y] = q.arm === 2 ? [13, 21] : q.arm === 1 ? [13.6, 27] : [9.6, 31];
      p.fur(p.ell(C + s * (x - 1), y, 3.2, 2.6), "ginger", { out: s });
      p.patch(p.ell(C + s * (x + 0.6), y - (q.arm === 2 ? 1 : 0), 1.2, 1.4), "shell");
    });
    head(p, q, () => {
      // The curls have plans of their own.
      p.part(p.or(p.ell(C - 7.4, 7.6, 3.6, 3.4), p.ell(C - 2.8, 4.8, 3.6, 3.4), p.ell(C + 3, 4.4, 3.6, 3.4), p.ell(C + 7.8, 7.4, 3.6, 3.4)), "soot", { shade: "soot-2" });
      const h = p.fur(p.ell(C, 17, 12, 9.2, 2.5), "ginger");
      // A white blaze and a big soft snout: all guinea pig.
      p.patch(p.or(p.poly([[C - 1.4, 8], [C + 1.4, 8], [C + 4, 17], [C - 4, 17]]), p.ell(C, 21.4, 8, 5)), "white", h);
      p.patch(p.or(p.ell(C - 5, 8.4, 3.4, 2.4), p.ell(C, 7.6, 3, 2.6), p.ell(C + 5, 8.4, 3.4, 2.4)), "soot", h);
      p.dots([[C - 4, 4], [C - 3, 3], [C + 2, 3], [C + 3, 2], [C + 7, 6], [C - 8, 6], [C - 1, 8], [C + 5, 8]], "soot-1");
      // Ears like petals, folded down.
      both((s) => {
        p.fur(p.ell(C + s * 11.6, 13.4, 3, 4.2, 2, s * -24), "soot-1", { light: false, shade: "soot" });
        p.patch(p.ell(C + s * 11.8, 14.2, 1.2, 2.4, 2, s * -24), "shell");
      });
      eyes(p, q, 14, 5);
      blush(p, 19, 8, 2);
      p.part(p.ell(C, 18, 1.8, 1.2), "nose", { shade: false, outline: false });
      // The mustache of a champion, and two teeth.
      p.stamp(C - 6, 20, ["m...mmmm...m", "mmmmmmmmmmmm", ".mmm....mmm."], { m: "soot-2" });
      p.box(C - 1, 22, 2, 2, "white-2");
      if (q.eyes === "happy") (p.box(C - 2, 22, 4, 3, "tongue"), p.box(C - 1, 22, 2, 1, "white"));
    });
    // Tied under the chin.
    p.part(p.ell(C, 26 + q.low, 1.6, 1.2), "yellow", { shade: false });
  },

  pooh(p, q) {
    // A bear of very little hurry: honey yellow all over, bare arms, and a shirt that stops above the tummy.
    feet(p, q, 5.4, "honey", 4.2, 2.2);
    const low = q.low * 0.4;
    const b = p.fur(p.or(p.ell(C, 32.4 + low, 11.4, 8 - low, 2.2), p.ell(C, 28 + low, 8.6, 5, 2.2)), "honey");
    p.part(p.and(b, p.rect(C - 14, 20, 28, 10.6 + low)), "shirt", { outline: false });
    p.hline(C - 10, 31 + low, 20, "honey-2");
    const free = q.arm === 2 ? [-13, 20] : q.arm === 1 ? [-15, 27] : [-12.6, 33.6];
    const half = [free[0] * 0.4 - 4.8, free[1] * 0.4 + 16.2];
    p.fur(p.limb(C - 8, 27 + low, C + free[0], free[1], 2.3), "honey");
    p.part(p.limb(C - 7, 26.6 + low, C + half[0], half[1] + low / 2, 2.7), "shirt");
    head(p, q, () => {
      both((s) => {
        p.fur(p.ell(C + s * 7, 7, 3.1, 3.1, 2), "honey", { out: s });
        p.patch(p.ell(C + s * 7, 7.4, 1.2, 1.2), "honey-2");
      });
      // Narrow on top, full in the cheeks.
      p.fur(p.or(p.ell(C, 14, 8.8, 8, 2.2), p.ell(C, 18.8, 10.4, 6.4, 2.2)), "honey");
      if (q.eyes === "open") both((s) => p.box(s < 0 ? C - 5 : C + 3, 14, 2, 2, "ink"));
      else eyes(p, q, 13, 3);
      both((s) => p.dots([[s < 0 ? C - 5 : C + 4, 10], [s < 0 ? C - 4 : C + 3, 10], [s < 0 ? C - 6 : C + 5, 11]], "ink"));
      p.part(p.ell(C, 17.4, 2.2, 1.4), "ink", { shade: false, outline: false });
      p.dot(C - 1, 17, "coal-1");
      smile(p, q, 20);
      both((s) => p.dot(s < 0 ? C - 7 : C + 6, 20, "honey-2"));
    });
    // He came to see if it was full.
    const up = q.arm === 2 ? -3 : 0;
    p.fur(p.limb(C + 8, 27 + low, C + 13, 32 + up, 2.3), "honey");
    p.part(p.limb(C + 7, 26.6 + low, C + 10, 28.8 + up / 2, 2.7), "shirt");
    p.part(p.ell(C + 8, 34.4 + up, 5, 4.4, 2.6), "pot", { shade: "pot-2" });
    p.hline(C + 5, 32 + up, 5, "pot-1");
    p.patch(p.and(p.ell(C + 8, 34.4 + up, 5, 4.4, 2.6), p.rect(C, 36 + up, 16, 6)), "terra-2");
    p.part(p.rect(C + 3.6, 28.6 + up, 8.8, 2.2), "terra", { shade: false });
    p.hline(C + 5, 28 + up, 6, "yellow");
    p.dots([[C + 5, 31 + up], [C + 5, 32 + up], [C + 5, 33 + up], [C + 9, 31 + up]], "yellow");
    p.fur(p.ell(C + 12.6, 34 + up, 2, 1.9), "honey");
    
  },
};
/** The two foxes: a tail with a light tip, and a pointed face. `hair` goes on before the face is drawn. */
function foxTail(p: P, q: Pose, coat: string, tip: string) {
  const up = q.eyes === "happy" ? (q.t % 2) * 2 : 0;
  const m = p.fur(p.or(p.ell(C + 11, 34 - up, 6.6, 3.8, 2, -36), p.ell(C + 15, 29 - up, 3.4, 4.4, 2, 12)), coat, { out: 1, light: coat === "metal" ? "white" : undefined });
  p.patch(p.ell(C + 16, 26 - up, 4, 3.4), tip, m);
}
function fox(p: P, q: Pose, coat: string, hair: () => void) {
  const light = coat === "metal" ? "white" : coat + "-1";
  both((s) => {
    p.fur(p.poly([[C + s * 3.4, 10], [C + s * 9.6, -0.6], [C + s * 11.6, 13]]), coat, { light, out: s });
    p.patch(p.poly([[C + s * 6.8, 9], [C + s * 9.2, 3.4], [C + s * 10, 10]]), coat === "metal" ? "coal-1" : "soot-1");
  });
  const h = p.fur(p.or(p.ell(C, 16.4, 11, 7.8, 2.2), p.ell(C, 21, 6.4, 4)), coat, { light });
  both((s) => p.patch(p.ell(C + s * 6.4, 21.4, 5.4, 4.4), "white", h));
  p.patch(p.ell(C, 22.6, 4.4, 3), "white", h);
  hair();
  eyes(p, q, 15, 4);
  blush(p, 20, 6, 2);
  p.box(C - 1, 19, 2, 2, "ink");
  smile(p, q, 21);
}
function wing(p: P, m: Mask, s: -1 | 1) {
  p.part(m, "teal", { shade: "blue" });
  p.dots([[C + s * 9 - (s < 0 ? 0 : 1), 31], [C + s * 9 - (s < 0 ? 0 : 1), 34]], "yellow");
}

/* ---------- the loops ---------- */

type Beat = Partial<Omit<Pose, "t">>;
const hold = (n: number, b: Beat = {}) => Array.from({ length: n }, () => b);
const HAPPY: Beat = { eyes: "happy" };
export const FRIEND_LOOPS: Record<FriendAnim, { ms: number; beats: Beat[] }> = {
  // Breathes, blinks, looks around: uneven, so it doesn't read as a loop.
  stand: { ms: 170, beats: [...hold(5), ...hold(3, { nod: 1 }), { nod: 1, eyes: "blink" }, ...hold(6), ...hold(4, { nod: 1 }), ...hold(2), { eyes: "blink" }, {}, { eyes: "blink" }, ...hold(4), ...hold(3, { nod: 1 })] },
  walk: { ms: 130, beats: [{ step: 1, y: -1 }, { nod: 1 }, { step: 2, y: -1 }, { nod: 1 }] },
  // Whatever it came for is the best thing it has ever seen.
  play: { ms: 150, beats: [...hold(4), { low: 2 }, { ...HAPPY, y: -4, arm: 2 }, { ...HAPPY, y: -6, arm: 2 }, { ...HAPPY, y: -3, arm: 1 }, { ...HAPPY, low: 2 }, ...hold(2, HAPPY), { ...HAPPY, low: 2 }, { ...HAPPY, y: -4, arm: 2 }, { ...HAPPY, y: -2, arm: 1 }, { ...HAPPY, low: 1 }, ...hold(3, HAPPY), ...hold(6), { eyes: "blink" }, ...hold(5, { nod: 1 })] },
  rest: { ms: 460, beats: [...hold(3, { eyes: "sleep", low: 3 }), ...hold(3, { eyes: "sleep", low: 4 })] },
  wave: { ms: 140, beats: [{}, { ...HAPPY, arm: 1 }, ...[0, 1, 2].flatMap((): Beat[] => [{ ...HAPPY, arm: 2, nod: -1 }, { ...HAPPY, arm: 2 }, { ...HAPPY, arm: 1 }, { ...HAPPY, arm: 1, nod: 1 }]), { ...HAPPY }, {}] },
};

export const isFriendDrawn = (id: string) => id in ART;
/** Who has their face somewhere else than in the middle. */
const HAT_AT: Record<string, number> = { slug: 14 };
const hats = new Map<string, number>();
/** Where a hat sits: the first row that's a head, not an antler or a feather. */
function hatRow(id: string): number {
  let y = hats.get(id);
  if (y === undefined) {
    const p = new Painter(SPRITE_W, SPRITE_H);
    p.ox = SPRITE_PAD;
    p.oy = SPRITE_TOP;
    ART[id]?.(p, { y: 0, nod: 0, step: 0, eyes: "open", arm: 0, low: 0, t: 0 });
    const x = SPRITE_PAD + (HAT_AT[id] ?? C);
    const full = (row: number) => [-3, -2, -1, 0, 1, 2].every((d) => p.px[row * SPRITE_W + x + d]);
    y = Math.max(0, Array.from({ length: SPRITE_H }, (_, r) => r).findIndex(full)) - SPRITE_TOP;
    hats.set(id, y);
  }
  return y;
}
/** `hat`: it came to a party. */
export function drawFriend(id: string, pose: Partial<Pose> = {}, hat = false): Painter {
  const p = new Painter(SPRITE_W, SPRITE_H);
  const q: Pose = { y: 0, nod: 0, step: 0, eyes: "open", arm: 0, low: 0, t: 0, ...pose };
  p.ox = SPRITE_PAD;
  p.oy = SPRITE_TOP + q.y;
  ART[id]?.(p, q);
  if (hat) {
    p.oy += q.nod + q.low;
    partyHat(p, HAT_AT[id] ?? C, hatRow(id));
  }
  // The slug is drawn from its other side; on the page everyone looks to the right.
  if (id === "slug") for (let y = 0; y < p.h; y++) p.px.splice(y * p.w, p.w, ...p.px.slice(y * p.w, (y + 1) * p.w).reverse());
  return p;
}
export function friendFrames(id: string, anim: FriendAnim, hat = false): { ms: number; frames: Painter[] } {
  const { ms, beats } = FRIEND_LOOPS[anim];
  return { ms, frames: beats.map((b, t) => drawFriend(id, { ...b, t }, hat)) };
}
export const FRIEND_ART = ART;
