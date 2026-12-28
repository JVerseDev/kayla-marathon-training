import { useEffect, useState, type CSSProperties } from "react";
import { PAIR_ANIMS, PAIR_W, PEOPLE, PERSON_FEET, PERSON_H, PERSON_MID, PixelStrip, cx, pairStrip, personHatchStrip, personStrip, type HomeLayout, type Outfit, type PairAnim, type PersonAnim, type PersonId } from "../../design-system";
import { SpeechBubble, type RoomSize } from "../../design-system/pocket";
import { linesOf } from "../../data/peopleLines";
import { DEMO, PLAYGROUND } from "../../lib/mode";
import { theirSpotUnder, type Together as Moment } from "../../lib/people";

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
const OFF: Record<PersonId, number> = { jan: -14, kayla: 13 };
/** Together (`hands`, `lean`, `hug`), or both doing the same thing. */
export type Act = PairAnim | PersonAnim;
const isPair = (a: Act): a is PairAnim => (PAIR_ANIMS as string[]).includes(a);

/** The two of them on the ground: `x` is the middle between them, `y` the line they stand on. Tapping one of them says who. */
export function Couple({ room, x, y, act, outfit, hat, says, low, onTap }: { room: RoomSize; x: number; y: number; act: Act; outfit?: Outfit; hat?: boolean; says?: { who: PersonId; text: string; n: number }; /** No room above their heads: the bubble hangs below their faces. */ low?: boolean; onTap?: (who: PersonId) => void }) {
  const s = room.scale;
  const top = (y - PERSON_FEET) * s;
  const look = { outfit, hat };
  const say = says && Math.max(82, Math.min(room.w * s - 82, (x + OFF[says.who]) * s));
  return (
    <>
      <div className="home-people" style={{ left: x * s, top, height: PERSON_H * s }}>
        {PEOPLE.map((who) => (
          <span key={who} className="home-pet__shadow" style={{ left: (OFF[who] - 11) * s, translate: "none", width: 22 * s, height: 3 * s, bottom: (PERSON_H - PERSON_FEET - 2) * s }} />
        ))}
        {!says && isPair(act) ? (
          <PixelStrip strip={pairStrip({ jan: look, kayla: look }, act)} scale={s} style={{ position: "absolute", left: (-PAIR_W / 2) * s, top: 0 }} />
        ) : (
          PEOPLE.map((who) => <PixelStrip key={who} take={says?.n} strip={personStrip({ who, ...look }, says ? (says.who === who ? "wave" : "stand") : (act as PersonAnim))} scale={s} style={{ position: "absolute", left: (OFF[who] - PERSON_MID) * s, top: 0 }} />)
        )}
        {onTap &&
          PEOPLE.map((who) => (
            <button key={who} type="button" className="home-guest__tap" aria-label={`Say hello to ${NAME[who]}`} onClick={() => onTap(who)} style={{ left: (who === "jan" ? OFF.jan - 13 : 0) * s, top: (PERSON_FEET - 52) * s, width: 27 * s, height: 52 * s }} />
          ))}
      </div>
      {says && (
        <div className={cx("home-say", "home-guest__say")} key={says.n} role="status" data-stay style={{ left: say, bottom: (room.h - y + (low ? -6 : says.who === "jan" ? 54 : 50)) * s }}>
          <SpeechBubble>{says.text}</SpeechBubble>
        </div>
      )}
    </>
  );
}

/** How long they do one thing, and how long a hello takes. */
const TURN = 6400;
const HELLO_THERE = 3000;
const BY_DAY: Act[] = ["hands", "lean", "hands", "hug"];
/** Sparklers need the dark. */
const BY_NIGHT: Act[] = ["sparkler", "hands", "sparkler", "lean", "sparkler", "hug"];

/** Kayla and Jan at one of their moments: behind the pet, a sweet couple, and a line each time you tap one of them. */
export function Together({ room, l, moment, pet, dark, paused, onSpeak }: { room: RoomSize; l: HomeLayout; moment: Moment; /** The pet's name. */ pet: string; dark: boolean; paused?: boolean; /** Somebody speaks, or is done. */ onSpeak: (who?: PersonId) => void }) {
  const [turn, setTurn] = useState(0);
  const [says, setSays] = useState<{ who: PersonId; text: string; n: number } | undefined>();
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
    if (calm()) return;
    const t = window.setTimeout(() => setTurn(turn + 1), TURN);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paused, says?.n, turn]);
  const acts = dark ? BY_NIGHT : BY_DAY;
  const { x, y } = theirSpotUnder(l);
  const hello = (who: PersonId) => {
    const lines = linesOf(who, moment, pet);
    setSays({ who, text: lines[told[who] % lines.length], n: (says?.n ?? turn * 100) + 1 });
    setTold({ ...told, [who]: told[who] + 1 });
    onSpeak(who);
  };
  return <Couple room={room} x={x} y={y} act={acts[turn % acts.length]} outfit={moment.outfit} says={says} low={l.floor < 62} onTap={hello} />;
}
