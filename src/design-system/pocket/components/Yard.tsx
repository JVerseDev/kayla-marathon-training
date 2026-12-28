import type { CSSProperties, ReactNode } from "react";
import type { Species } from "../../notebook/Flower";
import { cx } from "../../cx";
import { PixelStrip } from "../../pixel/PixelSprite";
import { bedStrip, cloudStrip, flowerStrip, fogStrip, layerStrip, yardSkyStrip, yardStrip } from "../../pixel/render";
import { CLOUDS, bedTop, flowerStanding, yardFall, yardLayoutOf, yardLife } from "../../pixel/yard";
import type { SceneId } from "../../../data/petCatalog";
import { Pix } from "../icons";
import { Button } from "./Controls";
import { Fronts, Light, Pieces, placedIn, type RoomArtProps } from "./Room";

/* The yard beside the pet's room: the same stage, another picture. How you get there (`SceneSwitch`), and what stands there
   before it's yours (`GateSign`). */

export interface YardArtProps extends Omit<RoomArtProps, "passer"> {
  /** Every finished week, in the order it was planted. */
  flowers?: Array<{ key: string; kind: Species; gold: boolean }>;
  /** Flowers nobody has seen yet, by key: they grow in, one after another. */
  growing?: string[];
  /** The banner over the gate, in a race week. */
  race?: "napa" | "sf" | "race";
  /** The gate: shut before the yard is yours. */
  open?: boolean;
}
const CLOUD_AT = [{ y: 0.09, ms: 420, late: 0.3 }, { y: 0.2, ms: 560, late: 0.75 }];

/** The yard with everything in it: sky, clouds, fence, tree, pond and bed, then the pieces, whoever is there, and the weather over all of them. */
export function YardArt({ room, pieces, look, light = "day", fresh, over, taken, flowers = [], growing = [], race, open = true, children }: YardArtProps) {
  const { w, h, scale } = room;
  const l = yardLayoutOf(w, h);
  const at = (x: number, y: number): CSSProperties => ({ left: x * scale, top: y * scale });
  const placed = placedIn(l, pieces);
  const life = yardLife(l, look, !!race);
  const fall = yardFall(l, look);
  const sky = `${look.night} ${look.weather} ${w} ${h} ${!!race}`;
  const last = flowers.slice(0, l.bed.length);
  const grow = last.flatMap((f, i) => (growing.includes(f.key) ? [{ ...f, i }] : []));
  const above = (id: string) => id === "stars" || id === "fireflies";
  const layer = (x: (typeof life)[number]) => <PixelStrip key={x.id} className="pk-room__part" strip={layerStrip(x, sky)} scale={scale} style={at(x.x, x.y)} />;
  return (
    <>
      <PixelStrip className="pk-room__part" strip={yardSkyStrip(w, h, look)} scale={scale} still />
      {!(look.night && look.weather === "clear") &&
        CLOUDS.map((c, i) => (
          <span key={i} className="pk-room__part pk-yard__drift" style={{ top: Math.round(l.floor * CLOUD_AT[i].y) * scale, "--_from": `${-c.w * scale}px`, "--_to": `${w * scale}px`, "--_n": w + c.w, animationDuration: `${(w + c.w) * CLOUD_AT[i].ms}ms`, animationDelay: `${-(w + c.w) * CLOUD_AT[i].ms * CLOUD_AT[i].late}ms` } as CSSProperties} aria-hidden="true">
            <PixelStrip strip={cloudStrip(i, look)} scale={scale} />
          </span>
        ))}
      <PixelStrip className="pk-room__part" strip={yardStrip(w, h, look, race, open)} scale={scale} still />
      {last.length > 0 && <PixelStrip className="pk-room__part" strip={bedStrip(w, h, last.map((f) => (growing.includes(f.key) ? null : f)))} scale={scale} still style={at(0, bedTop(l))} />}
      {grow.map((f, n) => {
        const spot = flowerStanding(l, f.i);
        return (
          <span key={f.key} className="pk-room__part pk-yard__grow" style={{ ...at(spot.x, spot.y), animationDelay: `calc(var(--pk-t-move) + var(--pk-t-beat) * ${Math.min(n, 14)})` }}>
            <PixelStrip strip={flowerStrip(f.kind, f.gold)} scale={scale} />
          </span>
        );
      })}
      {life.filter((x) => !above(x.id)).map(layer)}
      <Pieces room={room} placed={placed} fresh={fresh} taken={taken} />
      <Light room={room} placed={placed} light={light} />
      {life.filter((x) => above(x.id)).map(layer)}
      {children}
      <Fronts room={room} placed={placed} light={light} over={over} />
      {fall && <PixelStrip className="pk-room__part pk-yard__weather" strip={layerStrip(fall, sky)} scale={scale} />}
      {look.weather === "fog" &&
        [0, 1].map((i) => (
          <span key={i} className="pk-room__part pk-yard__drift pk-yard__weather" data-fog style={{ top: (i ? l.pet.y + 4 : l.floor - 44) * scale, "--_from": i ? "0px" : `${-w * scale}px`, "--_to": i ? `${-w * scale}px` : "0px", "--_n": w, animationDuration: `${w * 260}ms` } as CSSProperties} aria-hidden="true">
            <PixelStrip strip={fogStrip(w, look, i)} scale={scale} />
            <PixelStrip strip={fogStrip(w, look, i)} scale={scale} />
          </span>
        ))}
      {look.weather === "storm" && <i className="pk-room__flash" aria-hidden="true" style={{ inset: 0 }} />}
    </>
  );
}

export interface SceneSwitchProps {
  /** Where it goes: to the yard it sits on the right edge, back to the room on the left one. */
  to: SceneId;
  /** Not yours yet: it still goes there, to have a look. */
  locked?: boolean;
  /** The pet's face, while the pet is over there. */
  face?: ReactNode;
  /** Whose face that is. */
  who?: string;
  /** Something new or something to pick up is over there. */
  badge?: boolean;
  /** Takes the focus: it was just used to get here. */
  focus?: boolean;
  onGo: () => void;
}
/** From the room to the yard and back, on the edge they share. Works in both views; a swipe does the same in the whole one. */
export function SceneSwitch({ to, locked, face, who, badge, focus, onGo }: SceneSwitchProps) {
  const place = to === "yard" ? "the yard" : "the room";
  return (
    <button type="button" className={cx("pk-scene", `pk-scene--${to}`)} autoFocus={focus} onClick={onGo} aria-label={`Go to ${place}${locked ? ". Not yours yet" : ""}${face ? `. ${who ?? "Your pet"} is there` : ""}${badge ? ". Something is waiting" : ""}`}>
      {to === "room" && <Pix name="prev" />}
      <span className="pk-scene__what">{face || <Pix name={locked ? "lock" : to === "yard" ? "tree" : "home"} />}</span>
      {to === "yard" && <Pix name="next" />}
      {badge && <i className="pk-scene__dot" />}
    </button>
  );
}

export interface GateSignProps {
  title: string;
  children: ReactNode;
  /** What it costs, as a `BuyButton`. */
  buy: ReactNode;
  /** What the other button says: back, or not now. */
  later?: string;
  onLater: () => void;
}
/** The sign at the gate of a yard that isn't yours yet: you see all of it, and what it costs. */
export function GateSign({ title, children, buy, later = "Back inside", onLater }: GateSignProps) {
  return (
    <section className="pk-gate" aria-label={title}>
      <div>
        <h2>{title}</h2>
        <p>{children}</p>
      </div>
      <div className="pk-gate__do">
        {buy}
        <Button onClick={onLater}>{later}</Button>
      </div>
    </section>
  );
}
