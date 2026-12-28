import { useEffect, useRef, useState } from "react";
import { OUTFITS, PAIR_ANIMS, PEOPLE, PERSON_ANIMS, PixelSprite, PixelStrip, pairStrip, personHatchStrip, personStrip, type Outfit, type PersonAnim } from "../design-system";
import { FIREWORK_MS, Fireworks, SHELLS, gapFor } from "../design-system/pixel/fireworks";
import { color } from "../design-system/pixel/render";
import { Button, Chip, Segmented } from "../design-system/pocket";
import { Demo, PAL } from "./kit";

const WEAR: Record<Outfit, string> = { photo: "Every day", race: "Race kit", winter: "Winter" };
const DOES: Record<PersonAnim, string> = { stand: "Standing", walk: "Walking", run: "Running", wave: "Waving", cheer: "Cheering", clap: "Clapping", stretch: "Stretching", kneel: "Down to the pet", blow: "Candles", sign: "Holding a sign", sparkler: "Sparkler", joy: "Jumping for joy", back: "From the back", leave: "Walking away" };
/** The pictures have room for raised arms around them: closer together, they stand like in the game. */
const ROW = { display: "flex", alignItems: "flex-end", justifyContent: "center" };
const CLOSE = { margin: "-28px -16px 0" };
const SKY = { w: 150, h: 80 };

/** The sky from the New Year scene, with a button for each shell. */
function SkyDemo() {
  const ref = useRef<HTMLCanvasElement>(null);
  const show = useRef<Fireworks>(undefined);
  useEffect(() => {
    const g = ref.current!.getContext("2d")!;
    const f = (show.current = new Fireworks(SKY.w, SKY.h));
    const t = window.setInterval(() => {
      f.step();
      g.fillStyle = color("sky-n");
      g.fillRect(0, 0, SKY.w, SKY.h);
      f.paint((x, y, size, key) => {
        g.fillStyle = color(key);
        g.fillRect(x, y, size, size);
      });
    }, FIREWORK_MS);
    return () => window.clearInterval(t);
  }, []);
  const year = () => show.current!.write("2027", SKY.w / 2, SKY.h / 2, gapFor("2027", SKY.w, SKY.h * 1.6), 50);
  return (
    <>
      <canvas ref={ref} width={SKY.w} height={SKY.h} role="img" aria-label="Fireworks over a dark sky" style={{ width: SKY.w * 2, maxWidth: "100%", imageRendering: "pixelated" }} />
      <div className="dg-row">
        {SHELLS.map((k) => (
          <Chip key={k} onClick={() => show.current!.launch(SKY.w * (0.2 + Math.random() * 0.6), SKY.h * 0.4, k)}>
            {k[0].toUpperCase() + k.slice(1)}
          </Chip>
        ))}
        <Chip onClick={year}>The year</Chip>
      </div>
    </>
  );
}

/** Kayla and Jan themselves (plan 13): every outfit, direction and movement, and when to use them. */
export function CoupleParts() {
  const [outfit, setOutfit] = useState<Outfit>("photo");
  const [anim, setAnim] = useState<PersonAnim>("wave");
  const [hat, setHat] = useState(false);
  const [n, setN] = useState(0);
  const [open, setOpen] = useState(false);
  const look = { outfit, hat, bib: outfit === "race" };
  const wear = <Segmented label="What they wear" value={outfit} onChange={setOutfit} options={OUTFITS.map((id) => ({ id, label: WEAR[id] }))} />;
  return (
    <>
      <h3 className="dg-h3">Kayla and Jan</h3>
      <div className="dg-grid" data-pk-volume="loud">
        <Demo
          name="People"
          rule="Drawn like the pets: same outline, same light, same block eyes, a good head taller than a grown pet. Jan has thick straight eyebrows and swept-up hair. Kayla always wears a white lace bow, seen from every side. They come at special moments only and never on an ordinary day (lib/people.ts), never in the public demo, and they never cover a button, a gift or the plate. Nobody ever covers their faces."
        >
          <div style={ROW}>
            {PEOPLE.map((who) => (
              <PixelStrip key={who} strip={personStrip({ who, ...look }, anim)} scale={2} style={CLOSE} label={who === "jan" ? "Jan" : "Kayla"} />
            ))}
            <PixelSprite look={{ ...PAL, stage: "adult" }} anim="idle" scale={2} />
          </div>
          {wear}
          <div className="dg-row">
            {PERSON_ANIMS.map((a) => (
              <Chip key={a} selected={anim === a} onClick={() => setAnim(a)}>
                {DOES[a]}
              </Chip>
            ))}
            <Chip selected={hat} onClick={() => setHat(!hat)}>
              Party hat
            </Chip>
          </div>
        </Demo>
        <Demo name="Side by side" rule="Always Jan on the left, like in the photo. Hand in hand, leaning on each other, and a hug, each one picture so hands really meet. A small heart now and then, not all the time. Tapped, the one you tapped waves and says a short line; the pet waits until they're done.">
          <div style={{ ...ROW, flexWrap: "wrap" }}>
            {PAIR_ANIMS.map((a) => (
              <PixelStrip key={a} strip={pairStrip({ jan: look, kayla: look }, a)} scale={2} style={CLOSE} />
            ))}
          </div>
        </Demo>
        <Demo name="At the hatching" rule="They stand behind the egg and face you the whole time: hands together, a jump at every knock from inside, bending down when the lid lifts, arms up when it looks out, then down to the little one with open arms. Every picture belongs to one of the egg's (hatchBeat in pixel/people.ts), so a change to the egg's timing changes both.">
          <div style={ROW}>
            {PEOPLE.map((who) => (
              <PixelStrip key={who} take={n} strip={personHatchStrip({ who }, open ? "open" : "wait")} scale={2} style={CLOSE} />
            ))}
          </div>
          <Button size="sm" onClick={() => (setOpen(true), setN(n + 1))}>
            Play the hatching
          </Button>
        </Demo>
        <Demo name="Fireworks" rule="For the new year only. Whole pixels at the pace of the pet's art, small lights on a dark sky, and never a flash over the whole screen. Reduce Motion shows one still picture with the year in it. The welcome plays once on each phone from midnight at home, or on the first visit to the Pet tab until January 3. It gives nothing, so missing it costs nothing.">
          <SkyDemo />
        </Demo>
      </div>
    </>
  );
}
