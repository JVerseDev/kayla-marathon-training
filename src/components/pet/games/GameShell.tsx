import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { createPortal } from "react-dom";
import { PET_CROP, PixelItem, PixelSprite, cx, type PetLook } from "../../../design-system";
import { Button, CountIn, IconButton, PauseCard, Pix, RoundBar, RoundEnd } from "../../../design-system/pocket";
import { METALS, speciesInfo } from "../../../data/petCatalog";
import type { GameId, GameInfo } from "../../../data/petGames";
import { GAME_SOUNDS } from "../../../data/petSounds";
import { STAR_TREATS, addStars, starsFor, type Duet, type Stars } from "../../../lib/arcade";
import { RULES, layoutOf } from "../../../lib/games";
import { FIELD, HEARTS, STEP, idle, rolling, type Base, type Game, type Input, type Pop, type Setup, type Twist } from "../../../lib/games/core";
import { coinsFor } from "../../../lib/petPlays";
import { play, prepare } from "../../../state/sound";
import { SoundButton } from "../SoundButton";
import { DANCES } from "./copycat";
import { castOf, type Painting, type View } from "./paint";
import { screenOf } from "./screens";

/** Games where pressing is all there is: the up arrow works like a tap. */
const PRESS: GameId[] = ["dash", "stack", "balloon"];
/** Games that end by losing hearts. The others end by themselves. */
const LIVES: GameId[] = ["dash", "balloon", "copycat", "drop"];
/** …and where a good streak doubles the treats. */
const ROLLS: GameId[] = ["dash", "balloon", "drop"];
const ARROWS: Record<string, [ax: number, ay: number, pick: number]> = { ArrowUp: [0, -1, 0], ArrowRight: [1, 0, 1], ArrowDown: [0, 1, 2], ArrowLeft: [-1, 0, 3] };
/** Seconds the last moment stays on screen before the score. */
const LINGER = 1.3;
/** A gap this long between two pictures, in ms, means the phone was busy with something else. */
const DOZED = 1500;

/** What one person has on one machine, always up to date: the round compares it with how it was. */
export interface Progress {
  lights: number;
  stars: Stars;
  /** Their best at these lights. */
  best: number;
  /** The game's trophy, both of you together: 0 to 3. */
  metal: number;
}
export interface RoundResult {
  game: GameId;
  treats: number;
  coins: number;
  feat: boolean;
  light: number;
  fun: boolean;
}
export interface GameProps {
  game: GameInfo;
  /** Today, yyyy-mm-dd: decides the layout. */
  day: string;
  look: PetLook;
  name: string;
  /** Who joins in on two of the machines (ids in petFriends.ts). */
  friend: string;
  twist: Twist;
  /** Not today's machine: no coins, stars or lights. */
  fun: boolean;
  /** Times this game was played today: the Trail Map has new maps each time. */
  plays: number;
  progress: Progress;
  /** The Sunday bar, on Sundays. */
  duet?: Duet;
  /** Tickets left. Leave out where no ticket is needed. */
  tickets?: number;
  /** Games left today that pay coins. */
  paid: number;
  onFinish: (round: RoundResult) => void;
  onClose: () => void;
}
interface Hud {
  treats: number;
  hearts: number;
  roll: boolean;
  hint: string;
  turn: boolean;
}

/** A round, from ready, set, go to its last star. The game itself is lib/games + its painter; the Arcade page starts it. */
export function GameShell(props: GameProps) {
  // Midnight or a finished game must not swap things under the player's finger.
  const [{ game, day, look, friend, twist, fun }] = useState(props);
  const rules = RULES[game.id] as unknown as Game<Base>;
  const [phase, setPhase] = useState<"count" | "run" | "pause" | "done">("count");
  const [result, setResult] = useState({ treats: 0, coins: 0, feat: false, record: false, paid: true });
  /** How things stood when this round began, and its setup. */
  const [before, setBefore] = useState(props.progress);
  const setup: Setup = { light: before.lights, twist };
  const [hud, setHud] = useState<Hud>({ treats: 0, hearts: HEARTS, roll: false, hint: game.how, turn: false });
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
  const saved = useRef(false);
  const finish = useRef(props);
  finish.current = props;
  if (!state.current) state.current = rules.start(layoutOf(game.id, day, props.plays), setup);

  /** Pays once per round, however it ends. */
  const settle = () => {
    if (saved.current) return false;
    saved.current = true;
    const { treats, feat, light } = state.current;
    const paid = !fun && finish.current.paid > 0;
    const coins = paid ? coinsFor(treats, game.id, light) : 0;
    const record = treats > before.best && before.best > 0;
    setResult({ treats, coins, feat, paid, record });
    finish.current.onFinish({ game: game.id, treats, coins, feat, light, fun });
    return record;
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
    paint.current ??= screenOf(game.id)(castOf(look, friend));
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

  useEffect(() => prepare([...GAME_SOUNDS[game.id], "count", "end", "best", "star", "light"], look), [game.id, look]);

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
      if (last && now - last > DOZED) return setPhase("pause");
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

  // A call, another app, the lock button: everything waits for a tap.
  useEffect(() => {
    if (phase !== "run" && phase !== "count") return;
    const leave = () => document.hidden && setPhase("pause");
    leave();
    document.addEventListener("visibilitychange", leave);
    return () => document.removeEventListener("visibilitychange", leave);
  }, [phase]);

  const refocus = () => root.current?.focus({ preventScroll: true });
  const go = () => {
    input.current = idle();
    keys.current.clear();
    setPhase("run");
    refocus();
  };
  const goOn = () => {
    setPhase("count");
    refocus();
  };
  const again = () => {
    const now = finish.current;
    setBefore(now.progress);
    state.current = rules.start(layoutOf(game.id, day, now.plays), { light: now.progress.lights, twist });
    saved.current = false;
    setPops([]);
    setHud({ treats: 0, hearts: state.current.hearts, roll: false, hint: game.how, turn: false });
    redraw.current();
    goOn();
  };
  // Leaving halfway still pays for what was caught. During ready, set, go it costs nothing.
  const close = () => {
    if (state.current.t > 0) settle();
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
    if (!e.isPrimary || (e.target as Element).closest("button")) return;
    if (phase === "count") return go();
    if (phase !== "run") return;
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
    if (phase === "count" && e.key === " " && !e.repeat && !(e.target as Element).closest("button")) return e.preventDefault(), go();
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

  const { tickets, progress, duet } = props;
  const more = tickets === undefined || tickets > 0;
  const treat = <PixelItem id={speciesInfo(look.species).favorite} scale={1} />;
  const earned = starsFor(game.id, result.treats, before.lights, result.feat);
  const stars = addStars(before.stars, earned);
  const newLight = !fun && progress.lights > before.lights ? progress.lights : undefined;
  const metal = !fun && progress.metal > before.metal ? METALS[progress.metal - 1] : undefined;

  return createPortal(
    <div className="arcade-round pk-screen" data-pk-volume="loud" role="dialog" aria-modal="true" aria-label={game.name} tabIndex={-1} ref={root} onKeyDown={onKeyDown} onKeyUp={onKeyUp}>
      <RoundBar treats={hud.treats} art={treat} hearts={LIVES.includes(game.id) ? { left: hud.hearts, of: HEARTS, art: <PixelItem id="heart" scale={1} /> } : undefined} roll={hud.roll && ROLLS.includes(game.id)}>
        <SoundButton who={look} onDone={refocus} />
        <IconButton label="Close" onClick={close}>
          <Pix name="close" />
        </IconButton>
      </RoundBar>
      <div className="arcade-round__play" onPointerDown={down} onPointerMove={(e) => input.current.held && !input.current.key && move(e)} onPointerUp={up} onPointerCancel={up}>
        <div className="arcade-round__field" ref={field}>
          <canvas ref={canvas} aria-hidden="true" />
          {(phase === "run" || phase === "pause") &&
            pops.map((p) => (
              <span key={`${p.at} ${p.y} ${p.text}`} className={cx("arcade-round__pop", !p.good && "is-bad")} style={{ left: p.left, top: p.top }} aria-hidden="true">
                {p.text}
              </span>
            ))}
          {phase === "count" && <CountIn onWord={(n) => play("count", { who: look, step: n, game: true })} onDone={go} />}
          {phase === "pause" && <PauseCard onGo={goOn} />}
        </div>
        <div className="arcade-round__bar">
          <p>{hud.hint}</p>
          {game.id === "copycat" && (
            <div className="arcade-round__moves">
              {DANCES.map((d, i) => (
                <button
                  key={d.icon}
                  type="button"
                  data-move={d.icon}
                  aria-disabled={!hud.turn || phase !== "run"}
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
      </div>
      {phase === "done" && (
        <RoundEnd
          art={<PixelSprite look={{ ...look, mud: false }} anim="happy" scale={2} crop={PET_CROP} />}
          treats={result.treats}
          treatArt={treat}
          coins={result.paid ? result.coins : undefined}
          coinArt={<PixelItem id="coin" scale={1} />}
          stars={fun ? undefined : [`${STAR_TREATS} treats`, game.feat, "A strong round"].map((label, i) => ({ label, on: stars[i], fresh: earned[i] && !before.stars[i] }))}
          light={newLight}
          onLand={(what, n) => play(what, { who: look, step: n, game: true })}
          actions={
            <>
              {more && (
                <Button variant="primary" size="lg" block onClick={again}>
                  Play again{tickets !== undefined && ` (${tickets} left)`}
                </Button>
              )}
              <Button variant={more ? "secondary" : "primary"} size="lg" block onClick={props.onClose}>
                Done
              </Button>
            </>
          }
        >
          {metal && (
            <p>
              <b>A {metal} trophy!</b> It's in Decor, on the shelf.
            </p>
          )}
          <p>
            {result.record ? "That's your best yet! " : fun ? `${props.name} had a great time. ` : ""}
            {fun ? "This one was just for fun." : !result.paid ? "Today's coins are won already. Stars and lights still count." : !result.record && !metal && `${props.name} had a great time.`}
          </p>
          {duet && !fun && <p>{duet.full ? "The Sunday bar is full. A gift waits in the wallet!" : `The Sunday bar: ${duet.total} of ${duet.goal} treats.`}</p>}
        </RoundEnd>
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
