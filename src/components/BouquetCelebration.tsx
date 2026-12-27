import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { BouquetWrapArt, Flower, Hand, WRAP_GATHER, WRAP_H, WRAP_W } from "../design-system/notebook";
import { Button, IconButton, Pix } from "../design-system/pocket";
import { SPECIES, weekBouquetSummary } from "../lib/garden";
import { DAYS, N_WEEKS, PHASE_SHORT, WEEKS } from "../lib/plan";
import { fmtMi } from "../lib/dates";
import { mondayOf } from "../lib/petRoad";
import { useLog } from "../state/log";
import { myId, usePet } from "../state/pet";
import { useApp } from "./AppContext";

/*
 * Week-bouquet celebration. Choreography (ms):
 *   0     scrim fades in, the week's row is lifted above it
 *   250+  each session flower squashes (anticipation), hops, then arcs to the
 *         center, growing and rotating into its slot in the fan (outer days first,
 *         60ms overlap)
 *   1300  paper wrap slides up around the stems (springy overshoot)
 *   1750  ribbon bow draws itself in, bouquet squashes on landing
 *   1900  petal confetti bursts and falls, twinkles
 *   2250  popup pops in. Closing flies the bouquet into the week's margin square.
 * prefers-reduced-motion: no motion; bouquet and popup appear at once.
 */

const FS = 96; // flower size in the bouquet (px)
const SW = 280; // stage size
const SH = 300;
const G = { x: SW / 2, y: 176 }; // where the stems gather, in stage px
const ROOT_Y = 46 / 48; // stem base in a Flower's 48-grid

type Phase = "flight" | "popup" | "exit";

const T = (x: number, y: number, r: number, l: number, sx: number, sy: number) =>
  `translate(${x}px, ${y}px) rotate(${r}deg) translateY(${l}px) scale(${sx}, ${sy})`;

export function BouquetCelebration({ week, extra, onDone }: { week: number; extra: number; onDone: () => void }) {
  const log = useLog();
  const { todayIdx } = useApp();
  // Freeze what went into the bouquet when the celebration starts.
  const [sum] = useState(() => weekBouquetSummary(log, week, todayIdx));
  const kind = sum.kind === "gold" ? "gold" : "bouquet";
  const n = sum.sessions.length;
  // Where this week went at home. Only once the pet's side counts it as finished too, so it never promises a flower that isn't there.
  const { state: home } = usePet();
  const planted = `week:${mondayOf(DAYS.find((d) => d.week === week)!.date)}:${myId()}`;
  const atHome =
    home && home.flowers.bed.some((f) => f.key === planted)
      ? `At home, a flower for it ${home.yard.open ? "grows" : "is waiting"} in the yard, and the bouquet fits the vase.`
      : undefined;

  const [phase, setPhase] = useState<Phase>("flight");
  const stageRef = useRef<HTMLDivElement>(null);
  const scrimRef = useRef<HTMLDivElement>(null);
  const popRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const flowerRefs = useRef<Array<HTMLDivElement | null>>([]);
  const confettiRef = useRef<HTMLDivElement>(null);
  const anims = useRef<Animation[]>([]);
  const timers = useRef<number[]>([]);
  const reduced = useRef(typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches);

  // Fan layout: angle and lift for each flower, center flowers on top.
  const fan = sum.sessions.map((_, i) => {
    const t = n === 1 ? 0 : -1 + (2 * i) / (n - 1);
    const spread = n <= 2 ? 20 : n <= 4 ? 30 : 38;
    return { t, a: t * spread, lift: 24 * (1 - Math.abs(t)) + (i % 2 ? 12 : 0), z: 10 - Math.round(Math.abs(t) * 5) };
  });

  const play = (el: Element | null | undefined, kf: Keyframe[], opts: KeyframeAnimationOptions) => {
    if (!el) return;
    anims.current.push(el.animate(kf, { fill: "both", ...opts }));
  };
  const later = (ms: number, f: () => void) => timers.current.push(window.setTimeout(f, ms));

  // ---- The flight ----
  useLayoutEffect(() => {
    const lastFocus = document.activeElement as HTMLElement | null;
    const row = document.querySelector<HTMLElement>(`[data-week-row="${week}"]`);
    row?.scrollIntoView({ block: "center", behavior: "instant" as ScrollBehavior });
    document.body.style.overflow = "hidden";

    if (reduced.current) {
      setPhase("popup");
    } else {
      const stage = stageRef.current!.getBoundingClientRect();
      play(scrimRef.current, [{ opacity: 0 }, { opacity: 1 }], { duration: 300, easing: "ease-out" });
      // Stage the week: its row is lifted above the scrim while the flowers take off,
      // then settles back into the dimmed page so the bouquet has center stage.
      if (row) {
        row.classList.add("is-lifted");
        play(row, [{ opacity: 1 }, { opacity: 1, offset: 0.8 }, { opacity: 0 }], { duration: 1350, fill: "none" });
        later(1350, () => row.classList.remove("is-lifted"));
      }

      // Flowers: squash → hop → arc into the fan. Outer days leave first.
      const order = fan.map((f, i) => [Math.abs(f.t), i]).sort((a, b) => b[0] - a[0]).map(([, i]) => i);
      order.forEach((i, k) => {
        const el = flowerRefs.current[i];
        const src = document.querySelector(`[data-day="${sum.sessions[i].day.i}"] .nb-flower`)?.getBoundingClientRect();
        if (!el || !src) return;
        const { a, lift } = fan[i];
        const ks = src.width / FS;
        // bottom-center of the plot flower vs. bottom-center of its bouquet slot
        const dx = src.left + src.width / 2 - (stage.left + G.x);
        const dy = src.top + src.height * ROOT_Y - (stage.top + G.y);
        const mx = dx * 0.42 + (dx > 0 ? 24 : -24);
        const my = Math.min(dy, 0) * 0.42 - 110;
        const mk = (ks + 1) / 2;
        play(
          el,
          [
            { offset: 0, transform: T(dx, dy, 0, 0, ks, ks) },
            { offset: 0.12, transform: T(dx, dy, 0, 0, ks * 1.1, ks * 0.82), easing: "ease-out" },
            { offset: 0.24, transform: T(dx, dy - 12, 0, 0, ks * 0.92, ks * 1.12), easing: "ease-in-out" },
            { offset: 0.62, transform: T(mx, my, a * 0.6, -lift * 0.5, mk, mk), easing: "cubic-bezier(.3,.7,.4,1)" },
            { offset: 0.86, transform: T(0, 0, a * 1.1, -lift, 1.05, 0.95), easing: "ease-out" },
            { offset: 1, transform: T(0, 0, a, -lift, 1, 1) },
          ],
          { duration: 1150, delay: 250 + k * 60 },
        );
      });

      // Wrap slides up around the stems with a springy overshoot.
      const wrapIn: Keyframe[] = [
        { opacity: 0, transform: "translateY(70px) scale(0.9)" },
        { opacity: 1, transform: "translateY(-8px) scale(1.03)", offset: 0.7 },
        { opacity: 1, transform: "translateY(0) scale(1)" },
      ];
      const root = stageRef.current!;
      play(root.querySelector(".bq__wrap--back"), wrapIn, { duration: 500, delay: 1280, easing: "cubic-bezier(.2,.8,.3,1)" });
      play(root.querySelector(".bq__wrap--front"), wrapIn, { duration: 500, delay: 1330, easing: "cubic-bezier(.2,.8,.3,1)" });
      // Ribbon draws itself, then fills in.
      root.querySelectorAll(".nb-wrap__bow-ink").forEach((p) =>
        play(p, [{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: 420, delay: 1720, easing: "ease-in-out" }),
      );
      root.querySelectorAll(".nb-wrap__bow-fill, .nb-wrap__bow circle").forEach((p) =>
        play(p, [{ opacity: 0 }, { opacity: 1 }], { duration: 220, delay: 2040 }),
      );
      // Landing: squash & stretch on the whole bouquet.
      play(
        root.querySelector(".bq__bouquet"),
        [
          { transform: "scale(1, 1)" },
          { transform: "scale(1.07, 0.92)", offset: 0.3 },
          { transform: "scale(0.97, 1.04)", offset: 0.65 },
          { transform: "scale(1, 1)" },
        ],
        { duration: 480, delay: 1760, easing: "ease-out", fill: "none" },
      );
      if (kind === "gold") {
        play(
          root.querySelector(".bq__bouquet"),
          [
            { filter: "drop-shadow(0 0 0 transparent)" },
            { filter: "drop-shadow(0 0 22px color-mix(in srgb, var(--petal-yellow) 90%, transparent))", offset: 0.35 },
            { filter: "drop-shadow(0 0 8px color-mix(in srgb, var(--petal-yellow) 60%, transparent))" },
          ],
          { duration: 1200, delay: 1880 },
        );
      }
      // Petal confetti.
      confettiRef.current?.querySelectorAll(".bq__petal").forEach((p, i, all) => {
        const ang = (i / all.length) * Math.PI * 2 + Math.random() * 0.4;
        const dist = 90 + Math.random() * 80;
        const cx = Math.cos(ang) * dist;
        const cy = Math.sin(ang) * dist * 0.8 - 30;
        const r = Math.random() * 360;
        play(
          p,
          [
            { transform: "translate(0,0) rotate(0deg) scale(0.3)", opacity: 0 },
            { transform: `translate(${cx}px, ${cy}px) rotate(${r}deg) scale(1)`, opacity: 1, offset: 0.3, easing: "cubic-bezier(.3,0,.8,.5)" },
            { transform: `translate(${cx * 1.2}px, ${cy + 190}px) rotate(${r + 200}deg) scale(0.9)`, opacity: 0 },
          ],
          { duration: 1500 + Math.random() * 500, delay: 1880 + Math.random() * 120, easing: "cubic-bezier(.15,.7,.3,1)" },
        );
      });
      play(root.querySelector(".bq__twinkles"), [{ opacity: 0 }, { opacity: 1 }], { duration: 300, delay: 1900 });

      later(2250, () => setPhase("popup"));
    }

    return () => {
      anims.current.forEach((a) => a.cancel());
      anims.current = [];
      timers.current.forEach(clearTimeout);
      timers.current = [];
      document.body.style.overflow = "";
      row?.classList.remove("is-lifted");
      if (lastFocus && document.contains(lastFocus)) lastFocus.focus({ preventScroll: true });
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /** Jump past the flight straight to the popup. */
  const skip = useCallback(() => {
    anims.current.forEach((a) => a.finish());
    timers.current.forEach(clearTimeout);
    document.querySelector(`[data-week-row="${week}"]`)?.classList.remove("is-lifted");
    setPhase("popup");
  }, [week]);

  /** Close: the bouquet flies into the week's margin square, then we're done. */
  const close = useCallback(() => {
    if (phase === "exit") return;
    setPhase("exit");
    const stage = stageRef.current;
    const target = document.querySelector(`[data-week-margin="${week}"]`)?.getBoundingClientRect();
    if (reduced.current || !stage || !target) return onDone();
    const s = stage.getBoundingClientRect();
    const tx = target.left + target.width / 2 - (s.left + G.x);
    const ty = target.top + target.height * 0.62 - (s.top + G.y);
    const k = (target.height * 0.62) / 240;
    play(popRef.current, [{ opacity: 1, transform: "scale(1)" }, { opacity: 0, transform: "scale(0.9) translateY(12px)" }], { duration: 180, easing: "ease-in" });
    play(confettiRef.current, [{ opacity: 1 }, { opacity: 0 }], { duration: 150 });
    play(scrimRef.current, [{ opacity: 1 }, { opacity: 0 }], { duration: 520, delay: 120, easing: "ease-in" });
    play(
      stage.querySelector(".bq__bouquet"),
      [
        { transform: "translate(0,0) scale(1)" },
        { transform: `translate(0, 10px) scale(1.04, 0.95)`, offset: 0.12 },
        { transform: `translate(${tx * 0.5}px, ${ty * 0.5 - 70}px) scale(${(1 + k) / 2})`, offset: 0.55 },
        { transform: `translate(${tx}px, ${ty}px) scale(${k})` },
      ],
      { duration: 640, delay: 80, easing: "cubic-bezier(.45,0,.35,1)" },
    );
    later(720, onDone);
  }, [phase, week, onDone]);

  // Keyboard: Esc skips the flight, then closes the popup.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (phase === "flight") skip();
      else close();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [phase, skip, close]);

  useEffect(() => {
    if (phase === "popup") closeRef.current?.focus({ preventScroll: true });
  }, [phase]);

  const nextW = WEEKS[week]; // week is 1-based, so this is the following week
  const title = kind === "gold" ? "A golden bouquet!" : `Week ${week} bouquet!`;

  return createPortal(
    <div className="bq" role="dialog" aria-modal="true" aria-labelledby="bq-title">
      <div ref={scrimRef} className="bq__scrim" onClick={phase === "flight" ? skip : close} />
      <div className="bq__center">
        <div ref={stageRef} className="bq__stage" style={{ width: SW, height: SH }}>
          <div className="bq__bouquet" style={{ transformOrigin: `${G.x}px ${G.y}px` }}>
            <svg
              className="bq__wrap bq__wrap--back"
              viewBox={`0 0 ${WRAP_W} ${WRAP_H}`}
              width={WRAP_W}
              height={WRAP_H}
              style={{ left: G.x - WRAP_GATHER.x, top: G.y - WRAP_GATHER.y }}
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <BouquetWrapArt kind={kind} layer="back" />
            </svg>
            {sum.sessions.map(({ day, state }, i) => (
              <div
                key={day.i}
                ref={(el) => {
                  flowerRefs.current[i] = el;
                }}
                className="bq__flower"
                style={{
                  width: FS,
                  height: FS,
                  left: G.x - FS / 2,
                  top: G.y - FS * ROOT_Y,
                  zIndex: fan[i].z,
                  transformOrigin: `50% ${ROOT_Y * 100}%`,
                  transform: T(0, 0, fan[i].a, -fan[i].lift, 1, 1),
                }}
              >
                <Flower species={SPECIES[day.cat]} state={state} size={FS} />
              </div>
            ))}
            <svg
              className="bq__wrap bq__wrap--front"
              viewBox={`0 0 ${WRAP_W} ${WRAP_H}`}
              width={WRAP_W}
              height={WRAP_H}
              style={{ left: G.x - WRAP_GATHER.x, top: G.y - WRAP_GATHER.y }}
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <BouquetWrapArt kind={kind} layer="front" />
            </svg>
            <svg className="bq__twinkles" viewBox={`0 0 ${SW} ${SH}`} width={SW} height={SH} aria-hidden="true">
              {[
                [42, 60, 0],
                [238, 48, 0.6],
                [24, 150, 1.1],
                [258, 140, 0.3],
                [140, 12, 0.9],
              ].map(([x, y, d], i) => (
                <path
                  key={i}
                  className="nb-flower__twinkle"
                  style={{ animationDelay: `${d}s` }}
                  d={`M${x} ${y - 7} L${x} ${y + 7} M${x - 7} ${y} L${x + 7} ${y}`}
                  stroke="var(--petal-yellow)"
                  strokeWidth="3"
                  strokeLinecap="round"
                />
              ))}
            </svg>
          </div>
          {!reduced.current && (
            <div ref={confettiRef} className="bq__confetti" style={{ left: G.x, top: G.y - 70 }} aria-hidden="true">
              {Array.from({ length: 16 }, (_, i) => (
                <svg key={i} className="bq__petal" viewBox="0 0 16 16" width="16" height="16">
                  <ellipse cx="8.8" cy="8.8" rx="4" ry="6.5" fill={i % 3 === 0 ? "var(--petal-yellow)" : "var(--petal-pink)"} />
                  <ellipse cx="8" cy="8" rx="4" ry="6.5" fill="none" stroke="var(--ink)" strokeWidth="1.3" />
                </svg>
              ))}
            </div>
          )}
        </div>

        {phase !== "flight" && (
          <div ref={popRef} className="bq__pop">
            <span className="bq__tape" aria-hidden="true" />
            <IconButton ref={closeRef} label="Close" variant="plain" className="bq__x" onClick={close}>
              <Pix name="close" />
            </IconButton>
            <Hand as="h2" className="bq__title">
              <span id="bq-title">{title}</span>
            </Hand>
            <p className="bq__line">
              {kind === "gold" ? `Week ${week}: every flower in full bloom. ` : `You finished every session in week ${week}. `}
              <b>
                {n} session{n === 1 ? "" : "s"}
                {sum.miles > 0 ? ` · ${fmtMi(sum.miles)} mi` : ""}
              </b>
            </p>
            <Hand as="p" className="bq__next">
              {week < N_WEEKS ? `next up: wk ${week + 1} · ${PHASE_SHORT[nextW.phase]}` : "race week, done. what a garden!"}
              {extra > 0 ? ` · +${extra} more bouquet${extra === 1 ? "" : "s"} since your last visit` : ""}
            </Hand>
            {atHome && <p className="bq__home">{atHome}</p>}
            <Button variant="primary" block onClick={close}>
              Keep growing
            </Button>
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}
