import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { createPortal } from "react-dom";
import { Button, Icon, IconButton, PET_CROP, PixelItem, PixelSprite, cx, type PetLook } from "../../../design-system";
import { speciesInfo } from "../../../data/petCatalog";
import type { GameId, GameInfo } from "../../../data/petGames";
import { DOW_LONG, parseISO } from "../../../lib/dates";
import { RULES, layoutOf } from "../../../lib/games";
import { FIELD, HEARTS, STEP, idle, rolling, type Base, type Game, type Input, type Pop } from "../../../lib/games/core";
import { GAME_SOUNDS } from "../../../data/petSounds";
import { play, prepare } from "../../../state/sound";
import { SoundButton } from "../SoundButton";
import { COINS_MAX, TREATS_PER_COIN, coinsFor, gameAfter } from "../../../lib/petPlays";
import { balloonScreen } from "./balloon";
import { DANCES, copycatScreen } from "./copycat";
import { dashScreen } from "./dash";
import { dropScreen } from "./drop";
import { fetchScreen } from "./fetch";
import { castOf, type Painting, type Screen, type View } from "./paint";
import { stackScreen } from "./stack";
import { trailScreen } from "./trail";

const SCREENS: { [K in GameId]: Screen<ReturnType<(typeof RULES)[K]["start"]>> } = {
  dash: dashScreen,
  stack: stackScreen,
  balloon: balloonScreen,
  copycat: copycatScreen,
  fetch: fetchScreen,
  drop: dropScreen,
  trail: trailScreen,
};
/** Games where pressing is all there is: the up arrow works like a tap. */
const PRESS: GameId[] = ["dash", "stack", "balloon"];
/** Games that end by losing hearts. The others end by themselves. */
const LIVES: GameId[] = ["dash", "balloon", "copycat", "drop"];
/** …and where a good streak doubles the treats. */
const ROLLS: GameId[] = ["dash", "balloon", "drop"];
const ARROWS: Record<string, [ax: number, ay: number, pick: number]> = { ArrowUp: [0, -1, 0], ArrowRight: [1, 0, 1], ArrowDown: [0, 1, 2], ArrowLeft: [-1, 0, 3] };
/** Seconds the last moment stays on screen before the score. */
const LINGER = 1.3;

export interface GameProps {
  game: GameInfo;
  /** Today, yyyy-mm-dd: decides the layout. */
  day: string;
  look: PetLook;
  name: string;
  /** Times this game was played today, and the best score so far. */
  plays: number;
  best: number;
  /** Tickets left. Leave out where no ticket is needed. */
  tickets?: number;
  /** Games left today that pay coins. */
  paid: number;
  onFinish: (treats: number, coins: number) => void;
  onClose: () => void;
}
interface Hud {
  treats: number;
  hearts: number;
  roll: boolean;
  hint: string;
  turn: boolean;
}

/** Everything around a mini-game: start, score, hearts, finger and keyboard, and the clock. The game itself is lib/games + its painter. */
export function GameShell(props: GameProps) {
  // Midnight or a finished game must not swap things under the player's finger.
  const [{ game, day, look, best }] = useState(props);
  const rules = RULES[game.id] as unknown as Game<Base>;
  const [phase, setPhase] = useState<"ready" | "run" | "done">("ready");
  const [result, setResult] = useState({ treats: 0, coins: 0, record: false, paid: true });
  const [hud, setHud] = useState<Hud>({ treats: 0, hearts: HEARTS, roll: false, hint: "", turn: false });
  const [pops, setPops] = useState<Array<Pop & { left: number; top: number }>>([]);
  const root = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const input = useRef<Input>(idle());
  const keys = useRef(new Set<string>());
  const view = useRef({ scale: 1, ox: 0, oy: 0 });
  const state = useRef<Base>(null!);
  const paint = useRef<Painting<Base>>(null);
  const redraw = useRef(() => {});
  const saved = useRef(true);
  const record = useRef(best);
  const finish = useRef(props);
  finish.current = props;
  if (!state.current) state.current = rules.start(layoutOf(game.id, day, props.plays));

  /** Pays once per round, however it ends. */
  const settle = () => {
    if (saved.current) return false;
    saved.current = true;
    const { treats } = state.current;
    const paid = finish.current.paid > 0;
    const coins = paid ? coinsFor(treats) : 0;
    const better = treats > record.current && record.current > 0;
    setResult({ treats, coins, paid, record: better });
    record.current = Math.max(record.current, treats);
    finish.current.onFinish(treats, coins);
    return better;
  };
  /** Plays what the rules said happened since the last frame. */
  const speak = () => {
    for (const [id, step] of state.current.cues.splice(0)) play(id, { who: look, step, game: true });
  };

  useEffect(() => {
    document.body.style.overflow = "hidden";
    root.current?.focus({ preventScroll: true });
    return () => {
      document.body.style.overflow = "";
    };
  }, []);

  // The picture always fits: at least the whole field, sharp on every screen.
  useEffect(() => {
    const c = canvas.current!;
    const box = field.current!;
    const g = c.getContext("2d")!;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    paint.current ??= (SCREENS[game.id] as unknown as Screen<Base>)(castOf(look));
    redraw.current = () => {
      const { ox, oy } = view.current;
      g.imageSmoothingEnabled = false;
      const v: View = { g, w: c.width, h: c.height, ox, oy, still };
      paint.current!(v, state.current);
    };
    const fit = () => {
      const { clientWidth: w, clientHeight: h } = box;
      if (!w || !h) return;
      const dots = window.devicePixelRatio || 1;
      const scale = Math.max(1 / dots, Math.floor(Math.min(w / FIELD.w, h / FIELD.h) * dots) / dots);
      c.width = Math.ceil(w / scale);
      c.height = Math.ceil(h / scale);
      c.style.width = `${c.width * scale}px`;
      c.style.height = `${c.height * scale}px`;
      view.current = { scale, ox: Math.floor((c.width - FIELD.w) / 2), oy: Math.max(0, c.height - FIELD.h) };
      redraw.current();
    };
    const watch = new ResizeObserver(fit);
    watch.observe(box);
    fit();
    return () => watch.disconnect();
  }, [game.id, look]);

  useEffect(() => prepare([...GAME_SOUNDS[game.id], "end", "best"], look), [game.id, look]);

  useEffect(() => {
    if (phase !== "run") return;
    let raf = 0;
    let last = 0;
    let owed = 0;
    let shown = "";
    let words = state.current.pops;
    let endedAt = 0;
    let better = false;
    const show = () => {
      const s = state.current;
      const turn = game.id === "copycat" && (s as unknown as { phase: string }).phase === "echo";
      const next: Hud = { treats: s.treats, hearts: s.hearts, roll: rolling(s) && s.hearts > 0, hint: s.hint, turn };
      const key = JSON.stringify(next);
      if (key !== shown) (shown = key), setHud(next);
      if (s.pops !== words) {
        words = s.pops;
        const { scale, ox, oy } = view.current;
        setPops(words.map((p) => ({ ...p, left: (p.x + ox) * scale, top: (p.y + oy) * scale })));
      }
    };
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      // A phone that dozed off or a hidden tab just pauses.
      const dt = Math.min(0.05, last ? (now - last) / 1000 : 0);
      last = now;
      const s = state.current;
      if (s.over) {
        // Rules stop, the last movement plays out.
        better ||= settle();
        show();
        s.t += dt;
        endedAt ||= s.t;
        redraw.current();
        if (s.t - endedAt > LINGER) {
          cancelAnimationFrame(raf);
          play(better ? "best" : "end", { who: look, game: true });
          setPhase("done");
        }
        return;
      }
      const i = input.current;
      for (owed += dt; owed >= STEP && !s.over; owed -= STEP) {
        rules.step(s, i);
        // A press counts once.
        i.tap = i.release = false;
        i.pick = undefined;
      }
      if (s.over) better = settle();
      speak();
      show();
      redraw.current();
    };
    show();
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  const go = () => {
    input.current = idle();
    keys.current.clear();
    if (phase === "done") state.current = rules.start(layoutOf(game.id, day, finish.current.plays));
    saved.current = false;
    setPops([]);
    setPhase("run");
    root.current?.focus({ preventScroll: true });
  };
  // Leaving halfway still pays for what was caught.
  const close = () => {
    settle();
    props.onClose();
  };

  /* ---------- finger ---------- */

  const move = (e: PointerEvent) => {
    const r = canvas.current!.getBoundingClientRect();
    const { scale, ox, oy } = view.current;
    input.current.x = (e.clientX - r.left) / scale - ox;
    input.current.y = (e.clientY - r.top) / scale - oy;
  };
  const down = (e: PointerEvent<HTMLDivElement>) => {
    if (phase !== "run" || !e.isPrimary || (e.target as Element).closest("button")) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    move(e);
    const { x, y } = input.current;
    Object.assign(input.current, { tap: true, held: true, key: false, downX: x, downY: y });
  };
  const up = (e: PointerEvent) => {
    if (phase !== "run" || !input.current.held || input.current.key) return;
    move(e);
    Object.assign(input.current, { held: false, release: true });
  };

  /* ---------- keyboard ---------- */

  const press = (key: string) => key === " " || (key === "ArrowUp" && PRESS.includes(game.id));
  const arrows = () => {
    const down = [...keys.current].map((k) => ARROWS[k]).filter(Boolean);
    input.current.ax = Math.sign(down.reduce((n, k) => n + k[0], 0));
    input.current.ay = Math.sign(down.reduce((n, k) => n + k[1], 0));
  };
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === "Escape") return close();
    if (e.key === "Tab") return trap(e, root.current!);
    if (phase !== "run" || (e.key === " " && (e.target as Element).closest("button"))) return;
    if (!press(e.key) && !ARROWS[e.key]) return;
    e.preventDefault();
    if (e.repeat) return;
    if (press(e.key)) return void Object.assign(input.current, { tap: true, held: true, key: true });
    if (game.id === "copycat") input.current.pick = ARROWS[e.key][2];
    keys.current.add(e.key);
    arrows();
  };
  const onKeyUp = (e: KeyboardEvent) => {
    keys.current.delete(e.key);
    arrows();
    if (press(e.key) && input.current.key) Object.assign(input.current, { held: false, release: true, key: phase === "run" });
  };

  const { tickets } = props;
  const again = tickets === undefined || tickets > 0;
  const treat = speciesInfo(look.species).favorite;
  const count = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

  return createPortal(
    <div className="pet-game" role="dialog" aria-modal="true" aria-label={game.name} tabIndex={-1} ref={root} onKeyDown={onKeyDown} onKeyUp={onKeyUp}>
      <div className="pet-game__top">
        <span className="pet-tag">
          <PixelItem id={treat} scale={1} label="Treats" /> <b className="pet-num">{phase === "ready" ? 0 : hud.treats}</b>
        </span>
        {LIVES.includes(game.id) && phase === "run" && (
          <span className="pet-tag pet-game__hearts" role="img" aria-label={`${count(hud.hearts, "heart")} left`}>
            {Array.from({ length: HEARTS }, (_, i) => (
              <PixelItem key={i} id="heart" scale={1} className={cx(i >= hud.hearts && "is-lost")} />
            ))}
          </span>
        )}
        {hud.roll && phase === "run" && ROLLS.includes(game.id) && <b className="pet-tag pet-num pet-game__roll">×2</b>}
        <SoundButton who={look} onDone={() => root.current?.focus({ preventScroll: true })} />
        <IconButton label="Close" onClick={close}>
          <Icon.Close />
        </IconButton>
      </div>
      <div className="pet-game__play" onPointerDown={down} onPointerMove={(e) => input.current.held && !input.current.key && move(e)} onPointerUp={up} onPointerCancel={up}>
        <div className="pet-game__field" ref={field}>
          <canvas ref={canvas} aria-hidden="true" />
          {phase === "run" &&
            pops.map((p) => (
              <span key={`${p.at} ${p.y} ${p.text}`} className={cx("pet-game__pop", !p.good && "is-bad")} style={{ left: p.left, top: p.top }} aria-hidden="true">
                {p.text}
              </span>
            ))}
        </div>
        {phase === "run" && (
          <div className="pet-game__bar">
            <p>{hud.hint}</p>
            {game.id === "copycat" && (
              <div className="pet-game__moves">
                {DANCES.map((d, i) => (
                  <button
                    key={d.icon}
                    type="button"
                    data-move={d.icon}
                    aria-disabled={!hud.turn}
                    // On touch-down, so quick fingers aren't held back; `detail` 0 is the keyboard.
                    onPointerDown={() => (input.current.pick = i)}
                    onClick={(e) => e.detail === 0 && (input.current.pick = i)}
                  >
                    <PixelItem id={d.icon} scale={2} />
                    {d.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
      {phase !== "run" && (
        <div className="pet-game__panel" aria-live="polite">
          {phase === "ready" ? (
            <>
              <p className="pet-game__day">{tickets === undefined ? "Playground" : `${DOW_LONG[parseISO(day).getDay()]}'s game`}</p>
              <h2>{game.name}</h2>
              <p>
                <b>{game.how}</b> {game.more}
              </p>
              <p className="pet-game__small">
                {best > 0 && `Your best: ${count(best, "treat")}. `}
                {props.paid > 0 ? `${TREATS_PER_COIN} treats make a coin.` : "You've won today's coins, so this one is just for fun."}
              </p>
              <Button variant="primary" size="lg" block onClick={go}>
                Go!
              </Button>
            </>
          ) : (
            <>
              <PixelSprite look={{ ...look, mud: false }} anim="happy" scale={2} crop={PET_CROP} />
              <h2>
                <span className="pet-num">{result.treats}</span> {result.treats === 1 ? "treat" : "treats"}
                {result.coins > 0 && (
                  <>
                    {" = "}
                    <span className="pet-num">{result.coins}</span> {result.coins === 1 ? "coin" : "coins"}
                  </>
                )}
              </h2>
              <p>
                {result.record ? "That's your best yet! " : result.coins === COINS_MAX ? "That's the most coins one game can win! " : `${props.name} had a great time. `}
                {!result.paid && "You've already won today's coins. "}
                {tickets !== undefined && `Tomorrow: ${gameAfter(day).name}.`}
              </p>
              {again && (
                <Button variant="primary" size="lg" block onClick={go}>
                  Play again{tickets !== undefined && ` (${tickets} left)`}
                </Button>
              )}
              <Button variant={again ? "ghost" : "primary"} size="lg" block onClick={props.onClose}>
                Done
              </Button>
            </>
          )}
        </div>
      )}
    </div>,
    document.body,
  );
}

/** Tab stays inside the game. */
function trap(e: KeyboardEvent, box: HTMLElement) {
  const list = [...box.querySelectorAll<HTMLElement>("button:not([disabled])")];
  const [first, last] = [list[0], list[list.length - 1]];
  const at = document.activeElement;
  if (e.shiftKey ? at === first || at === box : at === last) {
    e.preventDefault();
    (e.shiftKey ? last : first)?.focus();
  }
}
