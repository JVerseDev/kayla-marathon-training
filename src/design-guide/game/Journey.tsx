import { useState } from "react";
import { PixelItem, PixelStrip, customStrip } from "../../design-system";
import { drawCard } from "../../design-system/pixel/road";
import { diffDays, parseISO } from "../../lib/dates";
import { STOPS } from "../../data/petRoad";
import { DataTable, Panel, Pix, Postcard, RoadMap, StatusPill, type RoadPlace } from "../../design-system/pocket";
import { Section } from "../kit";
import { Walker, roadStops } from "../FriendParts";
import { CHAPTERS, PLANS, PLANS_BUILT } from "./data";

/* The road, the season, and the order things get built in. */

export function Road() {
  const [miles, setMiles] = useState(330);
  const [from, setFrom] = useState<RoadPlace | undefined>();
  const last = [...STOPS].reverse().find((s) => s.at <= miles);
  const next = STOPS.find((s) => s.at > miles);
  const placeOf = (m: number): RoadPlace => {
    const leg = STOPS.findIndex((s) => s.at > m);
    const start = STOPS[leg - 1]?.at ?? 0;
    return leg < 0 ? { leg: STOPS.length, part: 0 } : { leg, part: (m - start) / (STOPS[leg].at - start) };
  };
  const go = (m: number) => {
    setFrom(m > miles ? placeOf(miles) : undefined);
    setMiles(m);
  };
  const reached = STOPS.filter((s) => s.at <= miles).length;
  return (
    <Section id="g-road" title="The Long Way Home" lede="Every mile you both run moves the pet along a loop around California. Each stop brings a postcard, a friend, a souvenir and its region's food for the pantry. This is the real map, from the app.">
      <div className="gp-road-wrap" data-pk-volume="loud">
        <div className="gp-road">
          <RoadMap key={miles} stops={roadStops(reached)} at={placeOf(miles)} from={from} onOpen={(id) => go(STOPS.find((s) => s.id === id)!.at)}>
            {(walking, left) => <Walker walking={walking} left={left} />}
          </RoadMap>
        </div>
        <div className="dg-col">
          <label className="gp-slider">
            <span>
              <b>{miles}</b> road miles together
            </span>
            <input type="range" min={0} max={1200} step={10} value={miles} onChange={(e) => go(Number(e.target.value))} />
          </label>
          {last ? (
            <Postcard key={last.id} from="Love, Biscuit" title={last.name} front={<PixelStrip strip={customStrip(`card:${last.id}`, 0, () => [drawCard(last.id)])} scale={2} />}>
              {last.note}
            </Postcard>
          ) : (
            <Panel size="sm">
              <p className="gp-p">Just setting off. The first postcard comes from the Golden Gate Bridge.</p>
            </Panel>
          )}
          <p className="dg-note">
            {next ? `${next.at - miles} miles to ${next.name}.` : "Home again."} A typical pair gets about 1,140 road miles by race day. Finishing the San Francisco Marathon brings the pet home from wherever it is.
          </p>
        </div>
      </div>
    </Section>
  );
}

/** The season's week today: 1 before it starts, 33 after it ends. */
const thisWeek = () => Math.min(33, Math.max(1, Math.floor(diffDays(new Date(), parseISO("2026-12-07")) / 7) + 1));

export function Season() {
  const now = thisWeek();
  const [open, setOpen] = useState(() => CHAPTERS.findIndex((ch) => now <= ch.to));
  const c = CHAPTERS[open];
  return (
    <Section id="g-season" title="The season" lede="33 weeks in five chapters, so there is always something about to open. Tap a chapter.">
      <div className="gp-weeks" role="group" aria-label="The season's chapters">
        {CHAPTERS.map((ch, i) => (
          <button key={ch.name} type="button" aria-pressed={i === open} onClick={() => setOpen(i)} style={{ flexGrow: ch.to - ch.from + 1, background: `var(--pk-${ch.color}-300)` }} aria-label={`${ch.name}, weeks ${ch.from} to ${ch.to}`}>
            {Array.from({ length: ch.to - ch.from + 1 }, (_, n) => {
              const week = ch.from + n;
              return <i key={week} className={week === now ? "is-now" : undefined}>{week === 13 || week === 33 ? <Pix name="flag" /> : null}</i>;
            })}
          </button>
        ))}
      </div>
      <Panel volume="loud" title={c.name}>
        <span className="pk-label">
          Weeks {c.from}–{c.to} · {c.dates}
        </span>
        <ul className="gp-list">
          {c.opens.map((o) => (
            <li key={o}>{o}</li>
          ))}
        </ul>
      </Panel>
      <p className="dg-note">The marked week is now, week {now}. The two flags are race days: Napa on March 7, San Francisco on July 25. New things open at these times if their plans are built by then.</p>
    </Section>
  );
}

export function Build() {
  return (
    <Section id="g-build" title="What gets built, in order" lede="One plan each. The game is plans 4 to 13. All but the second half of the last one is built.">
      <ol className="gp-plans">
        {PLANS.map((p, i) => (
          <li key={p.name} className={p.game ? "is-game" : undefined}>
            <b>{i + 1}</b>
            <div>
              <strong>{p.name}</strong>
              <span>{p.what}</span>
            </div>
            {i < PLANS_BUILT ? (
              <StatusPill status="complete">Built</StatusPill>
            ) : i === PLANS_BUILT ? (
              <StatusPill status="progress">Next</StatusPill>
            ) : p.game ? (
              <PixelItem id="paw" scale={1} label="Part of the game" />
            ) : (
              <StatusPill status="upcoming">Later</StatusPill>
            )}
          </li>
        ))}
      </ol>
      <h3 className="dg-h3">What it costs in art</h3>
      <DataTable
        header={["What", "How many", "Each needs"]}
        rows={[
          ["Neighbors", "8", "Nothing new: they use the pets' bodies and movements"],
          ["Road friends", "10", "Drawn: five loops each"],
          ["Rare guests", "6", "Standing, walking, using a toy"],
          ["Toys and furniture", "14", "Drawn, with the pet's own moves for each"],
          ["Room pieces and themes already in the shop's list", "34 pieces, 6 themes", "Drawn"],
          ["Outfits already in the list", "45", "Drawn"],
        ]}
      />
      <p className="dg-note">
        The full text, with every rule and number, is in <code>GAME.md</code>.
      </p>
    </Section>
  );
}
