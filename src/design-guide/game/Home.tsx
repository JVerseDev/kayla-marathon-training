import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { PET_CROP, PixelItem, PixelSprite, PixelStrip, guestStrip, type AnimId } from "../../design-system";
import { Button, Callout, Chip, Meter, Panel, Pix, RewardBurst, Segmented, ShellBar, SpeechBubble, SpotMarker, Switch, Wallet } from "../../design-system/pocket";
import { createStore } from "../../state/store";
import { play } from "../../state/sound";
import { Section, PAL, WHO } from "../kit";
import { SCENE_H, SCENE_W, sceneStrip, toySize, toyStrip, weatherStrip, type Sky } from "./sketches";
import { SPOTS, TOYS, toyById, visitsAt, type Guest, type Hour, type Moment, type Spot, type Visit } from "./data";

/** Who has dropped by in the room below: the Guest Book reads it. */
export const visitBook = createStore<Record<string, number>>({});

/** A friend, whatever it's drawn with. */
export function Friend({ guest, scale = 2, anim = "idle", still }: { guest: Guest; scale?: number; anim?: AnimId; still?: boolean }) {
  return guest.look ? <PixelSprite look={guest.look} anim={anim} still={still} scale={scale} crop={PET_CROP} /> : <PixelStrip strip={guestStrip(guest.id, anim === "walk" ? "walk" : "stand")} still={still} scale={scale} crop={PET_CROP} />;
}

const S = 2;
/** Puts something in the scene by its foot, in art pixels. Things lower down stand in front. */
function At({ x, y, w, h, z = y, children, className }: { x: number; y: number; w: number; h: number; z?: number; children: ReactNode; className?: string }) {
  return (
    <span className={className} style={{ position: "absolute", left: Math.round(x - w / 2) * S, top: (y - h) * S, zIndex: z }}>
      {children}
    </span>
  );
}

function ToyArt({ id, spot }: { id: string; spot: Spot }) {
  const { w, h } = toySize(id);
  const y = spot.size === "window" ? spot.y : spot.y + 2;
  if (toyById(id).use !== "in")
    return (
      <At x={spot.x} y={y} w={w} h={h} z={toyById(id).use === "on" ? spot.y - 1 : spot.y + 1}>
        <PixelStrip strip={toyStrip(id)} scale={S} />
      </At>
    );
  return (
    <>
      <At x={spot.x} y={y} w={w} h={h} z={spot.y - 2}>
        <PixelStrip strip={toyStrip(id, "back")} scale={S} />
      </At>
      <At x={spot.x} y={y} w={w} h={h} z={spot.y + 2}>
        <PixelStrip strip={toyStrip(id, "front")} scale={S} />
      </At>
    </>
  );
}

/** Where a visiting friend stands, by what it came for. */
function placeOf(v: Visit, m: Moment): { x: number; y: number; z?: number } {
  if (v.spot === "tree") return { x: 58, y: 152 };
  if (v.spot === "pond") return { x: 122, y: 138 };
  if (v.spot === "free") return v.second ? { x: 118, y: 250 } : { x: 46, y: 250 };
  const s = SPOTS[m.yard ? "yard" : "room"].find((x) => x.id === v.spot)!;
  const toy = toyById(m.out[s.id]!);
  if (s.size === "window") return { x: s.x + (v.second ? 8 : 0), y: 72, z: 60 };
  if (toy.use === "in") return { x: s.x + (s.size === "large" ? (v.second ? 14 : -12) : 0), y: s.y - (toy.id === "pool" ? 6 : 8), z: s.y };
  if (toy.use === "on") return { x: s.x, y: s.y - 5, z: s.y };
  if (s.size === "large") return { x: s.x + (v.second ? 20 : -14), y: s.y + 8, z: s.y + 8 };
  return { x: s.x + (s.x < 82 ? 16 : -16), y: s.y, z: s.y };
}
const animOf = (v: Visit, m: Moment): AnimId => {
  const use = m.out[v.spot] && toyById(m.out[v.spot]!).use;
  return use === "on" ? "sleep" : use === "in" ? "happy" : "idle";
};

/** What a friend says, over its head; under the window for one that sits there. */
function Hello({ text, at, tall }: { text: string; at: { x: number; y: number }; tall: number }) {
  const style: CSSProperties = { [at.x < 82 ? "left" : "right"]: 10, ...(at.y < 90 ? { top: 78 * S } : { bottom: (SCENE_H - at.y + tall) * S }) };
  return (
    <span className="gp-say" style={style}>
      <span className="pk-pop">
        <SpeechBubble tail={at.x < 82 ? "left" : "right"}>{text}</SpeechBubble>
      </span>
    </span>
  );
}

const HOURS: Hour[] = ["morning", "afternoon", "evening"];
const FOODS: Array<[string, string]> = [["corn", "Corn"], ["biscuit", "Biscuit"], ["bamboo", "Bamboo"], ["melon", "Melon"], ["carrot", "Carrot"], ["berries", "Berries"]];
const SEASON = [
  { id: "start", label: "Week 2", miles: 0 },
  { id: "middle", label: "Week 12", miles: 440 },
  { id: "end", label: "Week 30", miles: 1000 },
] as const;

export function Home() {
  const [m, setM] = useState<Moment>({
    day: 1, hour: "morning", sky: "clear", rest: false, both: false, raceWeek: false, miles: 440, yard: false, food: "corn",
    out: { big1: "tent", big2: "pool", s1: "box", s2: "cushion", win: "feeder", y1: "pool", ys1: "ball", ys2: "cushion" },
  });
  const [visits, setVisits] = useState<Visit[] | null>(null);
  const [spot, setSpot] = useState<string | null>(null);
  const [said, setSaid] = useState<string | null>(null);
  const [take, setTake] = useState(0);
  const [coins, setCoins] = useState(128);

  /** Changing the room sends everyone out: who comes is worked out when you're back. */
  const change = (next: Partial<Moment>) => {
    setM({ ...m, ...next });
    setVisits(null);
    setSaid(null);
  };
  const season = SEASON.find((s) => s.miles === m.miles)!;
  const spots = SPOTS[m.yard ? "yard" : "room"];
  const picked = spots.find((s) => s.id === spot);
  const look = { yard: m.yard, night: m.hour === "evening", sky: m.sky };
  const falling = weatherStrip(look);

  const comeBack = () => {
    // The first time shows this very moment; after that, time moves on.
    const i = HOURS.indexOf(m.hour);
    const next = visits ? { ...m, hour: HOURS[(i + 1) % 3], day: m.day + (i === 2 ? 1 : 0) } : m;
    const came = visitsAt(next);
    setM(next);
    setVisits(came);
    setSaid(came[0]?.guest.id ?? null);
    setSpot(null);
    setTake(take + 1);
    if (came.length) {
      setCoins(coins + came.length * 4);
      play("bell", { who: WHO });
      const book = { ...visitBook.get() };
      came.forEach((v) => (book[v.guest.id] = (book[v.guest.id] ?? 0) + 1));
      visitBook.set(book);
    }
  };
  // A hello clears by itself, so it doesn't cover the room. Tap a friend to hear it again.
  useEffect(() => {
    const t = said ? setTimeout(() => setSaid(null), 5000) : undefined;
    return () => clearTimeout(t);
  }, [said, take]);
  const speaker = visits?.find((v) => v.guest.id === said);

  return (
    <Section id="g-home" title="Home" lede="The Pet tab is the room, full screen, with its two views, Decorate, every room piece and friends who come for what you put out. With the yard next door and the rare guests, all of that is built. This is the sketch it began as, to play with: put things out, then come back later.">
      <div className="gp-home">
        <div className="gp-device" data-pk-volume="loud">
          <ShellBar title={m.yard ? "The yard" : "Home"}>
            <Wallet coins={coins} ribbons={3} />
          </ShellBar>
          <div className="gp-scene" style={{ width: SCENE_W * S, height: SCENE_H * S }}>
            <PixelStrip strip={sceneStrip(look)} scale={S} still />
            {falling && (
              <span className="gp-scene__sky" style={{ zIndex: m.yard ? 400 : 1 }}>
                <PixelStrip strip={falling} scale={S} />
              </span>
            )}
            {spots.map((s) => m.out[s.id] && <ToyArt key={s.id + m.out[s.id]} id={m.out[s.id]!} spot={s} />)}

            {/* The guest plate, and the pet's own bowl. */}
            <At x={48} y={184} w={28} h={10} z={150}>
              <PixelStrip strip={toyStrip("plate")} scale={S} />
              {m.food && <PixelItem id={m.food} scale={2} style={{ position: "absolute", left: 12, top: -20 }} />}
            </At>
            <At x={116} y={184} w={22} h={12} z={150}>
              <PixelStrip strip={toyStrip("bowl")} scale={S} />
            </At>
            <At x={82} y={202} w={PET_CROP.w} h={PET_CROP.h} z={198}>
              <PixelSprite look={PAL} anim={visits?.length ? "happy" : m.hour === "evening" ? "yawn" : "idle"} scale={S} crop={PET_CROP} label="Your pet" />
            </At>

            {visits?.map((v) => {
              const { x, y, z } = placeOf(v, m);
              const [w, h] = [PET_CROP.w, PET_CROP.h];
              return (
                <At key={`${take} ${v.guest.id}`} x={x} y={y + 2} w={w} h={h} z={z ?? y}>
                  <button type="button" className="gp-friend pk-walk-in" aria-label={`${v.guest.name} says hello`} onClick={() => setSaid(v.guest.id)}>
                    <Friend guest={v.guest} anim={animOf(v, m)} />
                  </button>
                </At>
              );
            })}
            {speaker && <Hello key={speaker.guest.id + take} text={speaker.guest.hello} at={placeOf(speaker, m)} tall={46} />}

            {!visits &&
              spots.map((s) => {
                const [w, h] = s.size === "large" ? [48, 32] : s.size === "window" ? [32, 22] : [24, 24];
                return (
                  <At key={s.id} x={s.x} y={s.size === "window" ? s.y + 8 : s.y} w={w} h={h} z={500}>
                    <SpotMarker size={s.size === "large" ? "large" : s.size === "window" ? "wall" : "small"} label={`${s.name}: ${m.out[s.id] ? toyById(m.out[s.id]!).name : "empty"}`} picked={spot === s.id} onPick={() => setSpot(spot === s.id ? null : s.id)}>
                      {m.out[s.id] && spot !== s.id ? <span /> : undefined}
                    </SpotMarker>
                  </At>
                );
              })}
          </div>
          <div className="gp-care">
            <Meter icon={<PixelItem id="tummy" scale={1} />} label="Tummy" value={72} color="var(--pk-peach-500)" />
            <Meter icon={<PixelItem id="heart" scale={1} />} label="Heart" value={86} color="var(--pk-berry-500)" />
            <div className="gp-care__row">
              <Button variant="primary" onClick={comeBack} icon={<Pix name="sun" />}>
                {visits ? "Come back later" : "Close the app, come back"}
              </Button>
              <RewardBurst take={visits?.length ? take : 0} count={visits?.length ?? 0} text={`+${(visits?.length ?? 0) * 4} coins`} />
            </div>
          </div>
        </div>

        <div className="gp-controls">
          <Panel size="sm" title={visits ? "Who came, and why" : "Put things out"}>
            {visits ? (
              <>
                {visits.length ? (
                  <ul className="gp-why">
                    {visits.map((v) => (
                      <li key={v.guest.id}>
                        <button type="button" onClick={() => setSaid(v.guest.id)}>
                          <b>{v.guest.name}</b> {v.guest.group === "rare" ? "came because" : ""} {v.why}
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="gp-p">{m.food ? "Nobody this time. Try other things, or come back later." : "Nobody: the guest plate is empty, and nobody came to play."}</p>
                )}
                <Button size="sm" onClick={() => change({})}>
                  Rearrange the room
                </Button>
              </>
            ) : (
              <>
                <p className="gp-p">{picked ? `${picked.name}: what goes here?` : "Tap a dashed spot in the room, then pick something."}</p>
                {picked && (
                  <div className="gp-tray">
                    {TOYS.filter((t) => t.size === picked.size).map((t) => (
                      <button key={t.id} type="button" className="gp-toy" aria-pressed={m.out[picked.id] === t.id} onClick={() => change({ out: { ...m.out, [picked.id]: m.out[picked.id] === t.id ? undefined : t.id } })}>
                        <span>
                          <PixelStrip strip={toyStrip(t.id)} scale={1} />
                        </span>
                        {t.name}
                      </button>
                    ))}
                  </div>
                )}
              </>
            )}
          </Panel>

          <Panel size="sm" title="On the guest plate">
            <div className="gp-tray gp-tray--food">
              <button type="button" className="gp-toy" aria-pressed={!m.food} onClick={() => change({ food: null })}>
                <span>
                  <Pix name="close" />
                </span>
                Empty
              </button>
              {FOODS.map(([id, name]) => (
                <button key={id} type="button" className="gp-toy" aria-pressed={m.food === id} onClick={() => change({ food: id })}>
                  <span>
                    <PixelItem id={id} scale={1} />
                  </span>
                  {name}
                </button>
              ))}
            </div>
          </Panel>

          <Panel size="sm" title="The day">
            <Segmented label="Time of day" value={m.hour} onChange={(hour) => change({ hour })} options={HOURS.map((h) => ({ id: h, label: h[0].toUpperCase() + h.slice(1) }))} />
            <Segmented label="Weather" value={m.sky} onChange={(sky: Sky) => change({ sky })} options={[{ id: "clear", label: "Clear" }, { id: "rain", label: "Rain" }, { id: "fog", label: "Fog" }]} />
            <Segmented label="How far into the season" value={season.id} onChange={(id) => change({ miles: SEASON.find((s) => s.id === id)!.miles })} options={SEASON.map((s) => ({ id: s.id, label: s.label }))} />
            <div className="dg-row">
              <Chip selected={m.rest} onClick={() => change({ rest: !m.rest })}>Rest day</Chip>
              <Chip selected={m.both} onClick={() => change({ both: !m.both })}>You both met your goal</Chip>
              <Chip selected={m.raceWeek} onClick={() => change({ raceWeek: !m.raceWeek })}>Race week</Chip>
            </div>
            <Switch checked={m.yard} onChange={(yard) => (change({ yard }), setSpot(null))}>
              Show the yard (a big purchase)
            </Switch>
          </Panel>
        </div>
      </div>

      <h3 className="dg-h3">How a visit is decided</h3>
      <div className="dg-grid dg-rules">
        {[
          ["Its own food brings a friend.", "Every friend has one, and comes for it for certain. Kibble brings nobody. Which food is whose stays a surprise until you've met. A plate costs a few coins, so coins always have somewhere to go."],
          ["Some come to play.", "Each likes two or three things. One of them out gives it a chance to drop by, two a better one, also with an empty plate. Small spots hold one friend, large spots two."],
          ["Three times a day.", "Morning, afternoon and evening each have a plate of their own, and are worked out from the date and the room, so both phones see the same guests. Nothing happens to you for staying away."],
          ["They leave something.", "A few coins every time, on the floor where they sat, and in the wallet. After five visits a keepsake: a signed photo from a neighbor, something of its own from a road friend."],
          ["Your pet comes first.", "It greets friends it knows, watches new ones from a distance, and leaves a toy alone while a friend is on it. While it's away, nobody visits."],
          ["Everything stays put.", "Room pieces you already own keep their places. New spots are added beside them."],
        ].map(([title, text]) => (
          <Panel key={title} className="dg-rule">
            <h3>{title}</h3>
            <p>{text}</p>
          </Panel>
        ))}
      </div>
      <Callout icon={<Pix name="info" />}>The room, the yard and the toys here are quick sketches made for this page. The 30 friends are the real ones. The real yard is under Game pieces.</Callout>
    </Section>
  );
}
