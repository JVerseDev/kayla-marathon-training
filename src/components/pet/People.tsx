import { useEffect, useState, type CSSProperties } from "react";
import { PAIR_ANIMS, PAIR_W, PEOPLE, PERSON_FEET, PERSON_H, PERSON_MID, PERSON_W, PixelStrip, cx, pairStrip, personHatchStrip, personStrip, type HomeLayout, type Outfit, type PairAnim, type PersonAnim, type PersonId, type PersonLook } from "../../design-system";
import { SpeechBubble, type RoomSize } from "../../design-system/pocket";
import { linesOf } from "../../data/peopleLines";
import { DEMO, PLAYGROUND } from "../../lib/mode";
import { WELCOME_AT, isLow, lapsOf, otherOf, theirSpot, theirSpotUnder, type Together as Moment } from "../../lib/people";

/* Kayla and Jan themselves (pixel/people.ts). When they show up is decided in lib/people.ts. */

/** Never in the public demo: whoever tries that raises a pet of their own. */
export const PEOPLE_ON = !DEMO || PLAYGROUND;
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------- at the hatching ---------- */

/** They stand this far behind the egg, and this far from its middle. */
const BEHIND = 15;
const PLACE: Record<PersonId, number> = { jan: -14, kayla: 13 };
/** How much of the screen the two of them take, waving arms included. */
const ABREAST = 66;
export const hatchScale = () => Math.max(3, Math.min(window.innerHeight < 720 ? 4 : window.innerHeight < 900 ? 5 : 6, Math.floor(window.innerWidth / ABREAST)));
const FROM = 60;
/** Down with the little one this long, then they lean on each other. */
const HELLO = 5200;

/**
 * Side by side behind the egg. They come in, wait with their hands together, jump at every knock, cheer when it looks out,
 * and go down to it with open arms when it's free (`hatchBeat`, picture for picture with the egg). Then they're a family.
 */
export function HatchPair({ step, scale }: { step: "wait" | "open" | "out"; scale: number }) {
  const [here, setHere] = useState(calm);
  const [close, setClose] = useState(false);
  useEffect(() => {
    if (here) return;
    // A walk ends by itself; this is for a page that was in the background meanwhile.
    const t = window.setTimeout(() => setHere(true), FROM * 36 + 400);
    return () => window.clearTimeout(t);
  }, [here]);
  useEffect(() => {
    if (step !== "out") return;
    const t = window.setTimeout(() => setClose(true), calm() ? 0 : HELLO);
    return () => window.clearTimeout(t);
  }, [step]);
  const walking = !here && step === "wait";
  if (close)
    return (
      <span className="hatch-pair" aria-hidden="true">
        <PixelStrip className="hatch-pair__one" strip={pairStrip({ jan: {}, kayla: {} }, "lean")} scale={scale} style={{ left: (-PAIR_W / 2) * scale, bottom: BEHIND * scale }} />
      </span>
    );
  return (
    <span className="hatch-pair" aria-hidden="true">
      {PEOPLE.map((who) => {
        const left = who === "jan";
        return (
          <span
            key={who}
            className="hatch-pair__one"
            data-in={walking || undefined}
            style={{ left: (PLACE[who] - PERSON_MID) * scale, bottom: BEHIND * scale, "--_from": `${(left ? -FROM : FROM) * scale}px`, "--_n": FROM } as CSSProperties}
            onAnimationEnd={(e) => e.target === e.currentTarget && setHere(true)}
          >
            {/* Mirrored about the same middle. */}
            <PixelStrip strip={walking ? personStrip({ who }, "walk") : personHatchStrip({ who }, step)} scale={scale} style={walking && !left ? { transform: "scaleX(-1)" } : undefined} />
          </span>
        );
      })}
    </span>
  );
}

/* ---------- side by side ---------- */

export const NAME: Record<PersonId, string> = { jan: "Jan", kayla: "Kayla" };
/** From the middle between them to each of them, when each is a picture of their own. */
export const OFF: Record<PersonId, number> = { jan: -14, kayla: 13 };
/** Each doing something of their own. */
export type Each = Record<PersonId, PersonAnim>;
/** Together (`hands`, `lean`, `hug`), both doing the same thing, or each their own. */
export type Act = PairAnim | PersonAnim | Each;
const isPair = (a: Act): a is PairAnim => (PAIR_ANIMS as unknown[]).includes(a);
/** What they wear on top of the outfit: a bib, a medal, or another outfit than the other one. */
export type Wears = Partial<Record<PersonId, { outfit?: Outfit; bib?: boolean; medal?: boolean }>>;
export interface Says {
  who: PersonId;
  text: string;
  n: number;
}

interface CoupleProps {
  room: RoomSize;
  x: number;
  y: number;
  act: Act;
  outfit?: Outfit;
  hat?: boolean;
  wears?: Wears;
  /** Whoever runs, runs this far to the side and back again. */
  lap?: number;
  /** Farther apart than side by side, facing each other: something is between them. */
  apart?: number;
  says?: Says;
  /** No room above their heads: the bubble hangs below their faces. */
  low?: boolean;
  onTap?: (who: PersonId) => void;
}
/** The two of them on the ground: `x` is the middle between them, `y` the line they stand on. Tapping one of them says who. */
export function Couple({ room, x, y, act, outfit, hat, wears, lap = 0, apart, says, low, onTap }: CoupleProps) {
  const s = room.scale;
  const top = (y - PERSON_FEET) * s;
  const looks = { jan: { outfit, hat, ...wears?.jan }, kayla: { outfit, hat, ...wears?.kayla } };
  const at = (who: PersonId) => (apart ? (who === "jan" ? -apart : apart) : OFF[who]);
  const say = says && Math.max(82, Math.min(room.w * s - 82, (x + at(says.who)) * s));
  return (
    <>
      <div className="home-people" style={{ left: x * s, top, height: PERSON_H * s }}>
        {!says && isPair(act) ? (
          <>
            {PEOPLE.map((who) => (
              <span key={who} className="home-pet__shadow" style={{ left: (at(who) - 11) * s, translate: "none", width: 22 * s, height: 3 * s, bottom: (PERSON_H - PERSON_FEET - 2) * s }} />
            ))}
            <PixelStrip strip={pairStrip(looks, act)} scale={s} style={{ position: "absolute", left: (-PAIR_W / 2) * s, top: 0 }} />
          </>
        ) : (
          PEOPLE.map((who) => {
            const anim: PersonAnim = says ? (says.who === who ? "wave" : "stand") : isPair(act) ? "stand" : typeof act === "string" ? act : act[who];
            const far = anim === "run" ? lap : 0;
            return (
              <Person key={who} s={s} x={at(who)} look={{ who, ...looks[who] }} anim={anim} lap={far} left={!!apart && who === "kayla"} take={says?.n} />
            );
          })
        )}
        {onTap &&
          PEOPLE.map((who) => (
            <button key={who} type="button" className="home-guest__tap" aria-label={`Say hello to ${NAME[who]}`} onClick={() => onTap(who)} style={{ left: (at(who) - 13) * s, top: (PERSON_FEET - 52) * s, width: 27 * s, height: 52 * s }} />
          ))}
      </div>
      {says && (
        <div className={cx("home-say", "home-guest__say")} key={says.n} role="status" data-stay style={{ left: say, bottom: (room.h - y + (low ? -6 : (says.who === "jan" ? 54 : 50) + (hat ? 9 : 0))) * s }}>
          <SpeechBubble>{says.text}</SpeechBubble>
        </div>
      )}
    </>
  );
}

/** One of them, by the middle of their feet, inside `.home-people`. Seen from the side they look to the right, or `left`. */
export function Person({ s, x, look, anim, lap = 0, left, take, from, down = 0 }: { s: number; x: number; look: PersonLook; anim: PersonAnim; /** Runs this far to the side and back, over and over. */ lap?: number; left?: boolean; take?: number; /** Comes in from this far away, in art pixels, and calls when it's here. */ from?: { d: number; down?: number; done: () => void }; /** Stands this much nearer to you than the others. */ down?: number }) {
  const far = Math.abs(lap);
  const motion: CSSProperties = lap
    ? ({ "--_out": `${lap * s}px`, "--_s": lap < 0 ? -1 : 1, "--_n": far, animation: `people-lap calc(var(--_n) * 3 * var(--pk-t-step)) steps(${far}) infinite` } as CSSProperties)
    : from
      ? ({ "--_from": `${from.d * s}px`, "--_down": `${(from.down ?? 0) * s}px`, "--_n": Math.abs(from.d) / (anim === "run" ? 2 : 1), animation: `people-in calc(var(--_n) * var(--pk-t-step)) steps(var(--_n)) both` } as CSSProperties)
      : {};
  return (
    <span className="home-people__one" style={{ left: (x - PERSON_MID) * s, top: down * s, width: PERSON_W * s, height: PERSON_H * s, ...motion }} onAnimationEnd={(e) => e.target === e.currentTarget && from?.done()}>
      <span className="home-pet__shadow" style={{ left: (PERSON_MID - 11) * s, translate: "none", width: 22 * s, height: 3 * s, bottom: (PERSON_H - PERSON_FEET - 2) * s }} />
      <PixelStrip take={take} strip={personStrip(look, anim)} scale={s} style={{ position: "absolute", left: 0, top: 0, ...(left && !lap ? { transform: "scaleX(-1)" } : undefined) }} />
    </span>
  );
}

/** Where whoever has the birthday stands for the candles: beside the cake, in art pixels from the pet's own spot. */
const AT_CAKE = 41;
const PUFFED = 1500;
/**
 * At a birthday party, in hats. Whose day it is makes a wish at the cake and blows out the candles while the other one waits
 * by the wall and claps, then goes over for a hug. `lit`: the candles still burn. Somebody else's party: both by the wall.
 */
export function PartyPair({ room, l, star, step }: { room: RoomSize; l: HomeLayout; star?: PersonId; step: "wait" | "wish" | "blow" | "party" }) {
  const [walk, setWalk] = useState(false);
  const [there, setThere] = useState(calm);
  const [turn, setTurn] = useState(0);
  const out = step === "party";
  useEffect(() => {
    if (!out || !star || calm()) return;
    const t = window.setTimeout(() => setWalk(true), PUFFED);
    // The walk ends by itself; this is for a page that was in the background meanwhile.
    const end = window.setTimeout(() => setThere(true), PUFFED + 4000);
    return () => (window.clearTimeout(t), window.clearTimeout(end));
  }, [out, star]);
  const together = !star || (out && there);
  useEffect(() => {
    if (!out || !together || calm()) return;
    const t = window.setTimeout(() => setTurn(turn + 1), 5200);
    return () => window.clearTimeout(t);
  }, [out, together, turn]);
  const spot = theirSpot(l);
  if (together) return <Couple room={room} {...spot} act={out ? (["hug", "cheer", "hands", "lean"] as const)[turn % 4] : "hands"} hat />;
  const other = otherOf(star);
  const s = room.scale;
  const at = (y: number) => ({ left: l.pet.x * s, top: (y - PERSON_FEET) * s, height: PERSON_H * s });
  const look = { who: star, hat: true };
  return (
    <>
      <div className="home-people" style={at(spot.y)}>
        <Person s={s} x={OFF[other]} look={{ who: other, hat: true }} anim={out ? (walk ? "cheer" : "clap") : "stand"} />
        {walk && <Person s={s} x={OFF[star]} look={look} anim="walk" left from={{ d: AT_CAKE - OFF[star], done: () => setThere(true) }} />}
      </div>
      {!walk && (
        <div className="home-people" style={at(l.pet.y + 2)}>
          <Person s={s} x={AT_CAKE} look={look} anim={out ? "joy" : step === "blow" ? "blow" : step === "wish" ? "wish" : "stand"} left={step === "wish" || step === "blow"} />
        </div>
      )}
    </>
  );
}

/** How long they do one thing, and how long a hello takes. */
const TURN = 6400;
const HELLO_THERE = 3000;
/** Down with the pet this long when it comes home. */
export const WELCOMED = 4600;
const BY_DAY: Act[] = ["hands", "lean", "hands", "hug"];
/** Sparklers need the dark. */
const BY_NIGHT: Act[] = ["sparkler", "hands", "sparkler", "lean", "sparkler", "hug"];
/** Race week: they loosen up, jog a little, and hold hands. */
const GET_READY: Act[] = ["stretch", "run", "hands", "stretch", "run", "lean"];
const each = (runner: PersonId, runs: PersonAnim, cheers: PersonAnim): Each => (runner === "jan" ? { jan: runs, kayla: cheers } : { jan: cheers, kayla: runs });
function actsOf(t: Moment, dark: boolean): Act[] {
  if (t.why === "newyear") return dark ? BY_NIGHT : BY_DAY;
  if (t.why === "raceweek") return GET_READY;
  if (t.why === "raceday") return t.done ? [each(t.runner!, "joy", "clap"), "hug", each(t.runner!, "wave", "cheer"), "hands", "lean"] : [each(t.runner!, "run", "sign"), each(t.runner!, "stretch", "sign"), "hug", each(t.runner!, "run", "cheer")];
  if (t.why === "birthday") return ["hug", "hands", "cheer", "lean"];
  return ["hug", "lean", "hands", "lean"];
}
/** On race day only the runner is dressed for it. */
export const wearsOf = (t: Pick<Moment, "why" | "runner" | "done">): Wears | undefined => (t.why === "raceday" ? { [t.runner!]: { bib: true, medal: t.done }, [otherOf(t.runner!)]: { outfit: "photo" } } : undefined);
/** Kayla and Jan at one of their moments: behind the pet, a sweet couple, and a line each time you tap one of them. */
export function Together({ room, l, moment, pet, dark, welcome, paused, onSpeak }: { room: RoomSize; l: HomeLayout; moment: Moment; /** The pet's name. */ pet: string; dark: boolean; /** The pet is just coming home: they wait for it, then go down to it. */ welcome?: "wait" | "hug"; paused?: boolean; /** Somebody speaks, or is done. */ onSpeak: (who?: PersonId) => void }) {
  const [turn, setTurn] = useState(0);
  const [says, setSays] = useState<Says | undefined>();
  const [told, setTold] = useState<Record<PersonId, number>>({ jan: 0, kayla: 0 });
  useEffect(() => {
    if (paused) return;
    if (says) {
      const t = window.setTimeout(() => {
        setSays(undefined);
        onSpeak();
      }, HELLO_THERE);
      return () => window.clearTimeout(t);
    }
    if (calm() || welcome) return;
    const t = window.setTimeout(() => setTurn(turn + 1), TURN);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paused, says?.n, turn, welcome]);
  if (welcome) return <Couple room={room} x={l.pet.x} y={l.pet.y - (welcome === "wait" ? 6 : 0)} apart={WELCOME_AT} act={welcome === "wait" ? "cheer" : "kneel"} outfit={moment.outfit} />;
  const { x, y } = theirSpotUnder(l);
  const low = isLow(l);
  // There the buttons would cover a sign held up high.
  const acts = actsOf(moment, dark).map((a) => (low && typeof a === "object" ? (Object.fromEntries(PEOPLE.map((p) => [p, a[p] === "sign" ? "clap" : a[p]])) as Each) : a));
  const hello = (who: PersonId) => {
    const lines = linesOf(who, moment, pet);
    setSays({ who, text: lines[told[who] % lines.length], n: (says?.n ?? turn * 100) + 1 });
    setTold({ ...told, [who]: told[who] + 1 });
    onSpeak(who);
  };
  return <Couple room={room} x={x} y={y} act={acts[turn % acts.length]} outfit={moment.outfit} hat={!!moment.star} wears={wearsOf(moment)} lap={lapsOf(moment, l.w, x).find(Boolean) ?? 0} says={says} low={low} onTap={hello} />;
}
