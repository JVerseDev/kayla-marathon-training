import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Button, Icon, IconButton, PET_CROP, PixelItem, PixelSprite, type PetLook } from "../../design-system";
import { color, itemCanvas, petSheet } from "../../design-system/pixel/render";
import { SPRITE_H, SPRITE_PAD } from "../../design-system/pixel/species";
import { speciesInfo } from "../../data/petCatalog";
import { seeded } from "../../lib/pet";

/* All sizes are in art pixels, all times in seconds. */
const H = 130;
const GROUND = 24; // height of the ground strip
const RUN = 30; // length of a run
const PET_X = 6;
const JUMP = 178;
const GRAVITY = 480;
const SPEED = [74, 118]; // at the start and at the end
const COINS_MAX = 10;
const TREATS_PER_COIN = 6;
const DROP = 3; // treats a bumped hurdle knocks loose
const coinsFor = (treats: number) => Math.min(COINS_MAX, Math.floor(treats / TREATS_PER_COIN));

interface Thing {
  x: number;
  y: number;
  kind: "hurdle" | "treat";
  hit?: boolean;
  /** Set on treats that were knocked loose: they fly off and can't be caught. */
  fly?: { vx: number; vy: number };
}

/** Treat Dash: tap to jump, 30 seconds, no way to lose. Bumping a hurdle slows the pet and drops a few treats. */
export function TreatDash({ look, name, tickets, onFinish, onClose }: { look: PetLook; name: string; tickets: number; onFinish: (coins: number) => void; onClose: () => void }) {
  const [phase, setPhase] = useState<"ready" | "run" | "done">("ready");
  const [treats, setTreats] = useState(0);
  const [left, setLeft] = useState(RUN);
  const canvas = useRef<HTMLCanvasElement>(null);
  const root = useRef<HTMLDivElement>(null);
  /** Seconds a tap stays "wanted", so one just before landing still counts. */
  const jump = useRef(0);
  const got = useRef(0);
  const finish = useRef(onFinish);
  finish.current = onFinish;

  useEffect(() => {
    document.body.style.overflow = "hidden";
    root.current?.focus({ preventScroll: true });
    return () => {
      document.body.style.overflow = "";
    };
  }, []);

  useEffect(() => {
    const c = canvas.current!;
    const g = c.getContext("2d")!;
    const scale = Math.max(2, Math.floor(c.parentElement!.clientHeight / H));
    const W = Math.ceil(c.parentElement!.clientWidth / scale);
    c.width = W;
    c.height = H;
    c.style.width = `${W * scale}px`;
    c.style.height = `${H * scale}px`;
    g.imageSmoothingEnabled = false;

    const clean = { ...look, mud: false };
    const running = petSheet(clean, "run");
    const jumping = petSheet(clean, "jump");
    const treatArt = itemCanvas(speciesInfo(look.species).favorite);
    const hurdleArt = itemCanvas("hurdle");
    const floor = H - GROUND;
    const hills = Array.from({ length: 9 }, (_, i) => ({ x: i * 46, r: 20 + seeded("hill" + i) * 26 }));

    let t = 0;
    let dist = 0;
    let y = 0; // height above the ground
    let vy = 0;
    let trip = 0;
    let nextAt = W + 30; // where the next thing appears, in distance travelled
    let things: Thing[] = [];
    let raf = 0;
    let last = 0;

    const spawn = () => {
      const r = Math.random();
      const x = nextAt;
      if (r < 0.52) {
        things.push({ x, y: 0, kind: "hurdle" });
        // Treats in an arc over the hurdle: a clean jump catches them all.
        [-20, 0, 20].forEach((dx) => things.push({ x: x + dx, y: dx ? 22 : 32, kind: "treat" }));
      } else if (r < 0.82) [0, 18, 36].forEach((dx) => things.push({ x: x + dx, y: 4, kind: "treat" }));
      else things.push({ x, y: 40, kind: "treat" });
      nextAt += 78 + Math.random() * 46;
    };

    const draw = () => {
      g.fillStyle = color("sky");
      g.fillRect(0, 0, W, H);
      g.fillStyle = color("green");
      hills.forEach((h) => {
        const x = Math.round((((h.x - dist * 0.25) % 414) + 414) % 414) - 60;
        for (let i = 0; i < h.r; i++) {
          const half = Math.round(Math.sqrt(h.r * h.r - i * i) * 1.3);
          g.fillRect(x - half, floor - i - 1, half * 2, 1);
        }
      });
      g.fillStyle = color("cream");
      g.fillRect(0, floor, W, GROUND);
      g.fillStyle = color("orange");
      g.fillRect(0, floor, W, 2);
      for (let x = -(Math.round(dist) % 24); x < W; x += 24) g.fillRect(x, floor + 9, 10, 2);
      things.forEach((o) => {
        const x = Math.round(o.x - dist);
        if (o.hit && o.kind === "treat") return;
        g.drawImage(o.kind === "hurdle" ? hurdleArt : treatArt, x, floor - 15 - Math.round(o.y));
      });
      const s = y > 0 ? jumping : running;
      // The jump has two pictures: going up, coming down.
      const f = s === jumping ? (vy > 0 ? 0 : 1) : Math.floor((t * 1000) / s.ms) % s.n;
      if (trip <= 0 || Math.floor(t * 14) % 2) g.drawImage(s.canvas, f * s.w, 0, s.w, s.h, PET_X - SPRITE_PAD, floor - SPRITE_H + 3 - Math.round(y), s.w, s.h);
    };

    if (phase !== "run") {
      draw();
      return;
    }
    const step = (now: number) => {
      const dt = Math.min(0.04, last ? (now - last) / 1000 : 0);
      last = now;
      t += dt;
      const speed = (SPEED[0] + (SPEED[1] - SPEED[0]) * Math.min(1, t / RUN)) * (trip > 0 ? 0.45 : 1);
      dist += speed * dt;
      trip = Math.max(0, trip - dt);
      if (jump.current > 0 && y <= 0) {
        vy = JUMP;
        jump.current = 0;
      } else jump.current -= dt;
      vy -= GRAVITY * dt;
      y = Math.max(0, y + vy * dt);
      if (y === 0 && vy < 0) vy = 0;
      while (nextAt < dist + W + 60) spawn();
      const a = dist + PET_X + 10;
      const b = dist + PET_X + 30;
      const loose: Thing[] = [];
      things.forEach((o) => {
        if (o.fly) {
          o.x += (speed + o.fly.vx) * dt;
          o.fly.vy -= GRAVITY * dt;
          o.y += o.fly.vy * dt;
          return;
        }
        if (o.hit || o.x + 13 < a || o.x + 3 > b) return;
        if (o.kind === "hurdle") {
          if (y < 10) {
            o.hit = true;
            trip = 0.7;
            const lost = Math.min(DROP, got.current);
            for (let i = 0; i < lost; i++) loose.push({ x: b - 16, y: 14, kind: "treat", fly: { vx: 20 + i * 45, vy: 120 + i * 25 } });
            setTreats((got.current -= lost));
          }
        } else if (o.y + 4 > y && o.y < y + 36) {
          o.hit = true;
          setTreats(++got.current);
        }
      });
      things = things.concat(loose).filter((o) => o.x > dist - 30 && o.y > -GROUND - 16);
      setLeft(Math.max(0, Math.ceil(RUN - t)));
      draw();
      if (t < RUN) raf = requestAnimationFrame(step);
      else {
        finish.current(coinsFor(got.current));
        setPhase("done");
      }
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  const start = () => {
    got.current = 0;
    jump.current = 0;
    setTreats(0);
    setLeft(RUN);
    setPhase("run");
  };
  // Leaving mid-run still uses the ticket and pays for what was caught.
  const close = () => {
    if (phase === "run") finish.current(coinsFor(got.current));
    onClose();
  };
  const coins = coinsFor(treats);

  return createPortal(
    <div
      className="pet-dash"
      role="dialog"
      aria-modal="true"
      aria-label="Treat Dash"
      tabIndex={-1}
      ref={root}
      onKeyDown={(e) => {
        if (e.key === "Escape") close();
        if (phase === "run" && (e.key === " " || e.key === "ArrowUp")) {
          e.preventDefault();
          jump.current = 0.14;
        }
      }}
    >
      <div className="pet-dash__top">
        <span className="pet-tag">
          <PixelItem id={speciesInfo(look.species).favorite} scale={1} label="Treats" /> <b className="pet-num">{treats}</b>
        </span>
        <span className="pet-tag">
          <b className="pet-num">{left}</b> <span>sec</span>
        </span>
        <IconButton label="Close" onClick={close}>
          <Icon.Close />
        </IconButton>
      </div>
      <div className="pet-dash__field" onPointerDown={() => phase === "run" && (jump.current = 0.14)}>
        <canvas ref={canvas} aria-hidden="true" />
      </div>
      <div className="pet-dash__panel" aria-live="polite">
        {phase === "run" ? (
          <p className="pet-dash__hint">Tap to jump!</p>
        ) : phase === "ready" ? (
          <>
            <h2>Treat Dash</h2>
            <p>Tap to jump over hurdles and catch treats. A bump drops {DROP}, so time it well. {name} has 30 seconds!</p>
            <Button variant="primary" size="lg" block onClick={start}>
              Go!
            </Button>
          </>
        ) : (
          <>
            <PixelSprite look={{ ...look, mud: false }} anim="happy" scale={2} crop={PET_CROP} />
            <h2>
              {treats} {treats === 1 ? "treat" : "treats"}
              {coins > 0 && ` = ${coins} ${coins === 1 ? "coin" : "coins"}`}
            </h2>
            <p>{coins === COINS_MAX ? "A perfect haul! That's the most coins one run can win." : `${name} had a great time.`}</p>
            {tickets > 0 && (
              <Button variant="primary" size="lg" block onClick={start}>
                Play again ({tickets} left)
              </Button>
            )}
            <Button variant={tickets > 0 ? "ghost" : "primary"} size="lg" block onClick={onClose}>
              Done
            </Button>
          </>
        )}
      </div>
    </div>,
    document.body,
  );
}
