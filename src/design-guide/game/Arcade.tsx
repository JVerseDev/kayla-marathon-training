import "../../arcade.css";
import { useMemo, useState } from "react";
import { PixelItem, PixelStrip, tileStrip } from "../../design-system";
import { Cabinet, DataTable, MachineButton, Panel, ProgressTrack, Segmented, StarRow } from "../../design-system/pocket";
import { Attract } from "../../components/pet/games/Attract";
import { METALS } from "../../data/petCatalog";
import { GAMES } from "../../data/petGames";
import { STAR_TREATS, TROPHY_STARS, trophyId } from "../../lib/arcade";
import { DOW } from "../../lib/dates";
import type { Twist } from "../../lib/games/core";
import { LIGHTS, treatsFor } from "../../lib/petPlays";
import { PAL, Section } from "../kit";

/* The seven mini-games as they are in the app: the machine runs the real rules, and every number comes from them. */

const WEEK = [...GAMES].sort((a, b) => ((a.day + 6) % 7) - ((b.day + 6) % 7));
const TWISTS: Array<{ id: Twist; label: string }> = [{ id: "plain", label: "Plain" }, { id: "wind", label: "Wind" }, { id: "gold", label: "Gold" }, { id: "night", label: "Night" }];
const LONGER: Record<string, string> = { stack: "After the 12th, the plate starts to move", fetch: "Four more throws, from where the pet stopped", trail: "A fourth map with two paths: one for your pet, one for a friend" };

export function Arcade() {
  const [id, setId] = useState(WEEK[0].id);
  const [light, setLight] = useState(1);
  const [twist, setTwist] = useState<Twist>("plain");
  const setup = useMemo(() => ({ light, twist }), [light, twist]);
  const game = GAMES.find((g) => g.id === id)!;
  return (
    <Section id="g-arcade" title="The Arcade" lede="Seven machines, one for each weekday, the same layout for both of you. Any can be played; today's pays. In the app: open Play on the Pet tab.">
      <div className="dg-grid dg-grid--2">
        <div data-pk-volume="loud" style={{ minWidth: 0 }}>
          <Cabinet name={game.name} color={`var(--pk-${game.color}-500)`} tag={DOW[game.day]} live lights={light}>
            <div style={{ height: 180 }}>
              <Attract key={game.id} game={game.id} day="2027-01-04" setup={setup} look={PAL} friend="rosie" />
            </div>
          </Cabinet>
          <div className="arcade__row" style={{ marginInline: 0, paddingInline: 5, marginTop: 10 }} role="group" aria-label="The seven games">
            {WEEK.map((g) => (
              <MachineButton key={g.id} name={g.name} day={DOW[g.day]} color={`var(--pk-${g.color}-500)`} art={<PixelItem id={g.icon} scale={2} />} lights={light} current={g.id === id} onPick={() => setId(g.id)} />
            ))}
          </div>
        </div>
        <Panel title={game.name} volume="loud">
          <p className="gp-p">
            <b>{game.how}</b> {light >= 3 ? game.third : game.more}
          </p>
          <Segmented label="Lights" value={String(light)} onChange={(v) => setLight(Number(v))} options={Array.from({ length: LIGHTS }, (_, i) => ({ id: String(i + 1), label: String(i + 1) }))} />
          <Segmented label="This week's twist" value={twist} onChange={setTwist} options={TWISTS} />
          <p className="gp-p">{twist === "plain" ? "The first week of every month is plain. After that wind, golden snacks and night take turns." : `${game.twist[twist]}.`}</p>
          <div className="gp-curve" role="img" aria-label={`Treats needed for each coin with ${light} of 5 lights`}>
            {Array.from({ length: 10 }, (_, i) => (
              <span key={i} className={i > 4 ? "is-hard" : undefined}>
                <PixelItem id="coin" scale={1} />
                <b>{treatsFor(i + 1, game.id, light)}</b>
                <small>{i + 1}</small>
              </span>
            ))}
          </div>
          <p className="dg-note">Treats needed for each coin. The first five stay easy at every light. Ten coins at most, two paid rounds a day.</p>
        </Panel>

        <Panel title="Five lights" volume="loud">
          <p className="gp-p">Each machine has five lights: how hard it is for you alone. Everyone starts with one.</p>
          <p className="gp-p">Three strong rounds (8 coins or more) on at least two days turn on the next one by themselves. Lights never go out, and nobody sees the other person's.</p>
        </Panel>

        <Panel title="Three stars a day" volume="loud">
          <StarRow stars={[`${STAR_TREATS} treats`, game.feat, "A strong round"].map((label, i) => ({ label, on: i < 2 }))} />
          <p className="dg-note">On today's machine only. Stars never pay coins: both of yours fill one trophy per game.</p>
          <div className="dg-row">
            {METALS.map((m, i) => (
              <span key={m} className="dg-row" style={{ flexWrap: "nowrap", gap: 6 }}>
                <PixelStrip strip={tileStrip(trophyId(game.id, i + 1))} scale={2} /> {TROPHY_STARS[i]} stars
              </span>
            ))}
          </div>
        </Panel>

        <Panel title="Sunday duet" volume="loud">
          <p className="gp-p">Every treat either of you wins on Sunday's machine fills one bar. It takes at least one round from each; a good one from both fills it.</p>
          <ProgressTrack value={0.7} label="Shared treats this Sunday" />
          <p className="dg-note">Full means a gift of 20 coins in the wallet. The bar says who has played, never who added more.</p>
        </Panel>
      </div>

      <h3 className="dg-h3">Every game, one new thing</h3>
      <DataTable header={["Game", "From the third light", "A longer round, at every light"]} rows={WEEK.map((g) => [g.name, g.third, LONGER[g.id] ?? "Long enough already"])} />
    </Section>
  );
}
