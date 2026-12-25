import type { Painter } from "./painter";
import type { Anchors } from "./species";

export type Slot = "head" | "face" | "neck" | "body" | "back" | "feet";
export type Wear = Partial<Record<Slot, string>>;

type Draw = (p: Painter, a: Anchors, wag: 0 | 1) => void;

/** Accessory art. Head and face pieces move with the head; back pieces sit behind the pet. */
export const ACCESSORY_ART: Record<string, { slot: Slot; draw: Draw }> = {
  /* ---- head ---- */
  beanie: {
    slot: "head",
    draw(p, a) {
      const w = a.headW * 0.42;
      p.part(p.and(p.ell(a.cx, a.headTop + 3, w, 6.4), p.rect(0, -10, 40, a.headTop + 2 + 10)), "red");
      p.part(p.rect(a.cx - w - 0.5, a.headTop + 1, w * 2 + 1, 2.9), "white");
      p.part(p.ell(a.cx, a.headTop - 4, 1.9, 1.9), "white");
    },
  },
  visor: {
    slot: "head",
    draw(p, a) {
      const w = a.headW * 0.46;
      const brim = p.ell(a.cx, a.headTop + 3.6, w * 0.95, 1.7, 2.6);
      p.part(p.or(p.rect(a.cx - w, a.headTop, w * 2, 3), brim), "teal", { shade: false });
      p.patch(brim, "teal-2");
      p.patch(p.rect(a.cx - 1, a.headTop + 0.6, 2, 1), "white");
    },
  },
  party: {
    slot: "head",
    draw(p, a) {
      const t = a.headTop + 1.5;
      const m = p.part(p.poly([[a.cx - 4.6, t], [a.cx + 4.6, t], [a.cx, t - 8.5]]), "lilac");
      p.patch(p.rect(0, t - 3, 40, 1), "yellow", m);
      p.patch(p.rect(0, t - 6, 40, 1), "pink", m);
      p.part(p.ell(a.cx, t - 8.2, 1.5, 1.5), "yellow");
    },
  },
  straw: {
    slot: "head",
    draw(p, a) {
      const w = a.headW * 0.6;
      p.part(p.ell(a.cx, a.headTop + 2, w, 1.9), "straw");
      const c = p.part(p.and(p.ell(a.cx, a.headTop + 1, a.headW * 0.34, 5), p.rect(0, -10, 40, a.headTop + 1.5 + 10)), "straw");
      p.patch(p.rect(0, a.headTop - 0.5, 40, 2), "red", c);
    },
  },
  flowers: {
    slot: "head",
    draw(p, a) {
      const w = a.headW * 0.4;
      const keys = ["pink", "yellow", "lilac", "pink", "yellow"];
      [-1, -0.5, 0, 0.5, 1].forEach((k, i) => {
        const x = a.cx + k * w;
        const y = a.headTop + 1 + Math.abs(k) * 1.6;
        p.part(p.ell(x, y, 2, 2), keys[i]);
        p.dot(x - 0.5, y - 0.5, "white");
      });
      p.dots([[a.cx - w * 0.75, a.headTop + 3], [a.cx + w * 0.75 - 1, a.headTop + 3]], "green");
    },
  },
  beret: {
    slot: "head",
    draw(p, a) {
      p.part(p.ell(a.cx - 1.5, a.headTop + 0.4, a.headW * 0.42, 3, 2.2, -8), "red");
      p.dots([[a.cx - 2, a.headTop - 4], [a.cx - 1, a.headTop - 4]], "ink");
    },
  },
  headphones: {
    slot: "head",
    draw(p, a) {
      const w = a.headW / 2 + 0.4;
      const band = p.minus(p.ell(a.cx, a.eye - 1, w + 0.6, a.eye - a.headTop + 1.6), p.ell(a.cx, a.eye - 1, w - 0.9, a.eye - a.headTop + 0.2));
      p.part(p.and(band, p.rect(0, -10, 40, a.eye - 1 + 10)), "teal", { shade: false });
      p.part(p.ell(a.cx - w, a.eye, 2, 3), "teal");
      p.part(p.ell(a.cx + w, a.eye, 2, 3), "teal");
    },
  },
  yuzu: {
    slot: "head",
    draw(p, a) {
      p.part(p.ell(a.cx, a.headTop - 1.6, 3.4, 3), "yellow");
      p.dot(a.cx - 2, a.headTop - 3, "white");
      p.dots([[a.cx, a.headTop - 5], [a.cx + 1, a.headTop - 6], [a.cx + 2, a.headTop - 6]], "green");
    },
  },
  cap100: {
    slot: "head",
    draw(p, a) {
      const w = a.headW * 0.42;
      const c = p.part(p.and(p.ell(a.cx, a.headTop + 3, w, 6), p.rect(0, -10, 40, a.headTop + 3 + 10)), "blue");
      p.part(p.ell(a.cx + w * 0.75, a.headTop + 3, w * 0.62, 1.3), "blue-2", { shade: false });
      p.patch(p.ell(a.cx, a.headTop + 0.4, 2.2, 1.9), "white", c);
      p.dots([[a.cx - 1, a.headTop], [a.cx, a.headTop]], "red");
    },
  },
  streakbow: {
    slot: "head",
    draw(p, a) {
      const x = a.cx + a.headW * 0.3;
      const y = a.headTop + 1.4;
      p.part(p.ell(x - 2.6, y, 2.4, 2, 2, 22), "pink");
      p.part(p.ell(x + 2.6, y, 2.4, 2, 2, -22), "pink");
      p.part(p.ell(x, y, 1.2, 1.2), "yellow", { shade: false });
    },
  },
  laurel: {
    slot: "head",
    draw(p, a) {
      const w = a.headW * 0.46;
      ([-1, 1] as const).forEach((s) => {
        for (let i = 0; i < 4; i++) {
          const t = i / 3;
          p.part(p.ell(a.cx + s * (w - t * w * 0.68), a.headTop + 4 - t * 4.4, 1.9, 1.1, 2, s * (68 - t * 50)), "yellow");
        }
      });
      p.part(p.ell(a.cx, a.headTop - 0.6, 1.2, 1.2), "red", { shade: false });
    },
  },
  /* ---- face ---- */
  glasses: {
    slot: "face",
    draw(p, a) {
      ([-1, 1] as const).forEach((s) => {
        const x = a.cx + s * (a.gap + 0.4);
        const r = a.gap > 4.2 ? 3.4 : 2.8;
        p.patch(p.minus(p.ell(x, a.eye, r, r), p.ell(x, a.eye, r - 1, r - 1)), "red-2");
      });
      p.hline(a.cx - 1, a.eye - 1, 2, "red-2");
    },
  },
  sunnies: {
    slot: "face",
    draw(p, a) {
      p.hline(a.cx - a.gap - 3, a.eye - 2, (a.gap + 3) * 2, "ink");
      ([-1, 1] as const).forEach((s) => {
        const x = a.cx + s * (a.gap + 0.2);
        p.patch(p.ell(x, a.eye, 3.3, 2.4, 3), "ink");
        p.dots([[x - 1.5, a.eye - 1], [x - 0.5, a.eye - 1]], "teal");
      });
    },
  },
  starshades: {
    slot: "face",
    draw(p, a) {
      p.hline(a.cx - 2, a.eye - 1, 4, "pink-2");
      ([-1, 1] as const).forEach((s) => {
        const x = Math.round(a.cx + s * (a.gap + 0.3)) - 3;
        p.stamp(x, a.eye - 3, ["...p...", "...p...", "ppppppp", ".ppwpp.", ".ppppp.", ".pp.pp."], { p: "pink-2", w: "white" });
      });
    },
  },
  /* ---- neck ---- */
  scarf: {
    slot: "neck",
    draw(p, a) {
      p.part(p.rect(a.cx + a.neckW * 0.12, a.neck + 1, 3.6, 7), "red");
      p.part(p.ell(a.cx, a.neck + 1.4, a.neckW / 2 + 0.8, 2.3, 3), "red");
      for (let i = -2; i <= 2; i++) p.dot(a.cx + i * 3, a.neck + 1, "white");
    },
  },
  bowtie: {
    slot: "neck",
    draw(p, a) {
      const y = a.neck + 2.6;
      p.part(p.poly([[a.cx - 5, y - 2.6], [a.cx, y], [a.cx - 5, y + 2.6]]), "blue");
      p.part(p.poly([[a.cx + 5, y - 2.6], [a.cx, y], [a.cx + 5, y + 2.6]]), "blue");
      p.part(p.ell(a.cx, y, 1.2, 1.2), "yellow", { shade: false });
    },
  },
  lei: {
    slot: "neck",
    draw(p, a) {
      const keys = ["pink", "yellow", "orange", "yellow", "pink"];
      keys.forEach((k, i) => {
        const t = (i - 2) / 2;
        const x = a.cx + t * a.neckW * 0.5;
        const y = a.neck + 4.6 - t * t * 2.6;
        p.part(p.ell(x, y, 2.1, 1.9), k, { shade: false });
        p.dot(x - 0.5, y - 0.5, "white");
      });
    },
  },
  bandana: {
    slot: "neck",
    draw(p, a) {
      const w = a.neckW / 2 + 0.6;
      p.part(p.or(p.rect(a.cx - w, a.neck, w * 2, 2.4), p.poly([[a.cx - w, a.neck + 2], [a.cx + w, a.neck + 2], [a.cx, a.neck + 7.6]])), "teal");
      p.dots([[a.cx - 3, a.neck + 3], [a.cx, a.neck + 4], [a.cx + 2, a.neck + 2], [a.cx - 1, a.neck + 1]], "white");
    },
  },
  "medal-sf": { slot: "neck", draw: (p, a) => medal(p, a, "orange", "yellow") },
  "medal-napa": { slot: "neck", draw: (p, a) => medal(p, a, "lilac", "yellow") },
  /* ---- back ---- */
  cape: {
    slot: "back",
    draw(p, a, wag) {
      const w = a.bodyW / 2;
      p.part(p.poly([[a.cx - w * 0.7, a.neck - 1], [a.cx + w * 0.7, a.neck - 1], [a.cx + w + 7 + wag, 40], [a.cx - w - 7 - wag, 40]]), "red", { depth: 2 });
    },
  },
  backpack: {
    slot: "back",
    draw(p, a) {
      const w = a.bodyW / 2 + 3;
      p.part(p.ell(a.cx, a.back + 1.5, w, 6, 3.4), "blue", { depth: 2 });
      p.part(p.ell(a.cx - w + 0.6, a.back + 3.5, 1.8, 2.8, 3), "yellow");
    },
  },
  balloon: {
    slot: "back",
    draw(p, a, wag) {
      const x = 5.5 + wag;
      const top = Math.max(7, a.headTop - 1);
      for (let y = top + 5; y < a.back + 2; y++) p.dot(x + (y - top) * ((a.cx - a.bodyW / 2 - x) / (a.back + 2 - top)), y, "ink");
      p.part(p.ell(x, top, 4.2, 5), "red");
      p.dots([[x - 2, top - 3], [x - 2, top - 2], [x - 1, top - 3]], "white");
    },
  },
  wings: {
    slot: "back",
    draw(p, a, wag) {
      const w = a.bodyW / 2;
      ([-1, 1] as const).forEach((s) => {
        const x = a.cx + s * (w + 2.5 - wag);
        p.part(p.ell(x, a.back - 2.5, 5 - wag, 4.6, 2, s * -28), "lilac");
        p.part(p.ell(x - s * 1, a.back + 4, 3.4 - wag * 0.6, 3, 2, s * 30), "pink");
        p.patch(p.ell(x + s, a.back - 3, 1.6, 1.4), "yellow");
      });
    },
  },
};

function medal(p: Painter, a: Anchors, ribbon: string, disc: string) {
  const y = a.neck + 6;
  for (let i = 0; i < 5; i++) p.dots([[a.cx - 5 + i, a.neck + 1 + i], [a.cx + 4 - i, a.neck + 1 + i], [a.cx - 4 + i, a.neck + 1 + i], [a.cx + 3 - i, a.neck + 1 + i]], ribbon);
  p.part(p.ell(a.cx, y + 1.2, 2.9, 2.9), disc);
  p.dots([[a.cx - 1, y], [a.cx, y], [a.cx - 1, y + 1], [a.cx, y + 1]], "white");
}

export const slotOf = (id: string): Slot | undefined => ACCESSORY_ART[id]?.slot;
