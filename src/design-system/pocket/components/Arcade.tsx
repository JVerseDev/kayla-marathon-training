import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { cx } from "../../cx";
import { Pix } from "../icons";
import { timing } from "../timing";
import { CountUp } from "./Data";

/* The Arcade's own parts: the machine, and everything around a round. Loud, like everything in the game. */

/** How hard a machine is for you: one lamp per step. `fresh`: the last one is just coming on. A lamp never goes out. */
export function Lights({ on, of = 5, fresh }: { on: number; of?: number; fresh?: boolean }) {
  return (
    <span className="pk-lights" role="img" aria-label={`${on} of ${of} lights`}>
      {Array.from({ length: of }, (_, i) => (
        <i key={i} className={cx(i < on && "is-on", fresh && i === on - 1 && "is-fresh")} />
      ))}
    </span>
  );
}

export interface DayStar {
  /** What it takes, in a few words. */
  label: ReactNode;
  on: boolean;
  /** Just earned: it lands. */
  fresh?: boolean;
}
/** The day's stars, always said before you play. Not earned is an outline, never a cross. */
export function StarRow({ stars }: { stars: DayStar[] }) {
  return (
    <ul className="pk-stars">
      {stars.map((s, i) => (
        <li key={i} className={cx(s.on && "is-on", s.fresh && "is-fresh")}>
          <Pix name={s.on ? "goldstar" : "starline"} scale={2} />
          <span>{s.label}</span>
          <span className="pk-sr">{s.on ? ", done" : ", not yet"}</span>
        </li>
      ))}
    </ul>
  );
}

export interface CabinetProps {
  name: string;
  /** Its own color: the 500 step of a ramp. */
  color: string;
  /** "Today", or "Just for fun". */
  tag: ReactNode;
  /** Today's machine: its sign is lit. */
  live?: boolean;
  /** What runs on its screen. */
  children: ReactNode;
  lights: number;
  /** On the right of the lights: your best. */
  score?: ReactNode;
}
/** The machine in front. One at a time. */
export function Cabinet({ name, color, tag, live, children, lights, score }: CabinetProps) {
  return (
    <section className={cx("pk-cabinet", live && "is-live")} style={{ "--_c": color } as CSSProperties}>
      <header>
        <h2>{name}</h2>
        <span>{tag}</span>
      </header>
      <div className="pk-cabinet__screen">{children}</div>
      <footer>
        <span>
          Lights <Lights on={lights} />
        </span>
        {score && <span>{score}</span>}
      </footer>
    </section>
  );
}

/** One of the other machines, in a row that slides sideways. */
export function MachineButton({ name, day, color, art, lights, current, live, onPick }: { name: string; day: string; color: string; art: ReactNode; lights: number; current?: boolean; /** Today's. */ live?: boolean; onPick: () => void }) {
  return (
    <button type="button" className={cx("pk-machine", live && "is-live")} style={{ "--_c": color } as CSSProperties} aria-pressed={!!current} aria-label={`${name}, ${live ? "today" : day}. ${lights} of 5 lights`} onClick={onPick}>
      <span className="pk-machine__screen">{art}</span>
      <span>{live ? "Today" : day}</span>
    </button>
  );
}

/** The top of a round: treats, hearts, the doubler, and on the right sound and close. In shell color, like the header it covers. */
export function RoundBar({ treats, art, hearts, roll, children }: { treats: number; art: ReactNode; /** Hearts as pictures; leave out in games without them. */ hearts?: { left: number; of: number; art: ReactNode }; roll?: boolean; children?: ReactNode }) {
  return (
    <header className="pk-round">
      <span className="pk-round__chip" aria-label={`${treats} ${treats === 1 ? "treat" : "treats"}`} role="img">
        {art} <b>{treats}</b>
      </span>
      {hearts && (
        <span className="pk-round__chip" role="img" aria-label={`${hearts.left} ${hearts.left === 1 ? "heart" : "hearts"} left`}>
          {Array.from({ length: hearts.of }, (_, i) => (
            <i key={i} className={i >= hearts.left ? "is-lost" : undefined}>
              {hearts.art}
            </i>
          ))}
        </span>
      )}
      {roll && <b className="pk-round__chip pk-round__roll">×2</b>}
      <span className="pk-round__side">{children}</span>
    </header>
  );
}

const WORDS = ["Ready", "Set", "Go!"];
/** Ready, set, go over the field. The field waits; a tap on it skips the rest (`onDone` from outside). */
export function CountIn({ onWord, onDone }: { /** A new word is up: for the sound. */ onWord?: (n: number) => void; onDone: () => void }) {
  const [n, setN] = useState(0);
  const tell = useRef({ onWord, onDone });
  tell.current = { onWord, onDone };
  useEffect(() => {
    if (n >= WORDS.length) return tell.current.onDone();
    tell.current.onWord?.(n);
    const t = window.setTimeout(() => setN(n + 1), timing("--pk-t-count"));
    return () => window.clearTimeout(t);
  }, [n]);
  return (
    <div className="pk-ready" role="status">
      <b key={n}>{WORDS[Math.min(n, WORDS.length - 1)]}</b>
    </div>
  );
}

/** The app was left in the middle of a round: everything waits for a tap. */
export function PauseCard({ onGo }: { onGo: () => void }) {
  return (
    <button type="button" className="pk-pause" onClick={onGo} autoFocus>
      <b>Paused</b>
      <span>Tap to go on</span>
    </button>
  );
}

export interface RoundEndProps {
  /** The winner, above the card. */
  art: ReactNode;
  treats: number;
  treatArt: ReactNode;
  /** What the treats turn into. Leave out when nothing is paid. */
  coins?: number;
  coinArt?: ReactNode;
  stars?: DayStar[];
  /** Lights now, when this round turned one on. */
  light?: number;
  /** One line about the round. */
  children?: ReactNode;
  /** Something landed, for its sound: the how-manyth star, or the light. */
  onLand?: (what: "star" | "light", n: number) => void;
  /** Again, and done. They work from the first moment. */
  actions: ReactNode;
}
/** After a round: treats become coins, the new stars land one by one, a new light comes on. Under two seconds, and a tap shows it all at once. */
export function RoundEnd({ art, treats, treatArt, coins, coinArt, stars = [], light, children, onLand, actions }: RoundEndProps) {
  const fresh = stars.filter((s) => s.fresh).length;
  const steps = fresh + (light ? 1 : 0);
  const [still] = useState(() => matchMedia("(prefers-reduced-motion: reduce)").matches);
  /** -1 while the coins count, then how many things have landed. */
  const [at, setAt] = useState(still ? steps : -1);
  const [skipped, setSkipped] = useState(still);
  const tell = useRef(onLand);
  tell.current = onLand;
  useEffect(() => {
    if (skipped) return;
    if (at > 0) tell.current?.(at > fresh ? "light" : "star", at);
    if (at >= steps) return;
    const t = window.setTimeout(() => setAt(at + 1), timing(at < 0 && coins ? "--pk-t-slow" : "--pk-t-land"));
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [at, skipped]);
  const skip = () => {
    if (at >= steps) return;
    setSkipped(true);
    setAt(steps);
  };
  let nth = 0;
  return (
    <div className="pk-end" onPointerDown={skip}>
      <div className="pk-end__who">{art}</div>
      <div className="pk-end__card">
        <h2 aria-live="polite">
          <span className="pk-sr">
            {treats} {treats === 1 ? "treat" : "treats"}
            {coins !== undefined && `, ${coins} ${coins === 1 ? "coin" : "coins"}`}
          </span>
          <span aria-hidden="true">
            {treatArt} {treats}
          </span>
          {coins !== undefined && (
            <span aria-hidden="true" className="pk-end__coins">
              <Pix name="next" /> {coinArt} {skipped ? coins : <CountUp value={coins} from={0} format={(n) => String(Math.round(n))} />}
            </span>
          )}
        </h2>
        {stars.length > 0 && (
          <StarRow
            stars={stars.map((s) => {
              if (!s.fresh) return s;
              const on = ++nth <= at;
              return { ...s, on, fresh: on && !skipped };
            })}
          />
        )}
        {light && (
          <p className={cx("pk-end__light", at < steps && "is-waiting")}>
            <Lights on={at >= steps ? light : light - 1} fresh={at >= steps && !skipped} />
            <b>A new light!</b>
          </p>
        )}
        {children && <div className="pk-end__say">{children}</div>}
        <div className="pk-end__actions">{actions}</div>
      </div>
    </div>
  );
}
