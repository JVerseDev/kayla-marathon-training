import "../arcade.css";
import { useState } from "react";
import { PET_CROP, PixelItem, PixelSprite } from "../design-system";
import { Button, Cabinet, CountIn, IconButton, Lights, MachineButton, PauseCard, Pix, RoundBar, RoundEnd, StarRow, type DayStar } from "../design-system/pocket";
import { GAMES } from "../data/petGames";
import { DOW } from "../lib/dates";
import { Demo, PAL } from "./kit";
import { Attract } from "./../components/pet/games/Attract";

const coin = <PixelItem id="coin" scale={1} />;
const snack = <PixelItem id="melon" scale={1} />;
const STARS = ["25 treats", "10 hurdles in a row", "A strong round"];
const row = (on: number, fresh = 0): DayStar[] => STARS.map((label, i) => ({ label, on: i < on, fresh: i >= on - fresh && i < on }));
const box = { position: "relative", height: 240, overflow: "hidden", borderRadius: "var(--pk-r-m)", background: "var(--pk-sky-300)" } as const;

/** The Arcade (plan 7): the machine, its lights and stars, and what's around a round. */
export function ArcadeParts() {
  const [at, setAt] = useState(0);
  const [on, setOn] = useState(2);
  const [count, setCount] = useState(0);
  const [paused, setPaused] = useState(true);
  const [end, setEnd] = useState<{ n: number; kind: "good" | "first" | "fun" }>({ n: 0, kind: "good" });
  const game = GAMES[at];
  return (
    <>
      <h3 className="dg-h3">The Arcade</h3>
      <div className="dg-grid" data-pk-volume="loud">
        <Demo name="Cabinet and MachineButton" rule="One machine stands in front, playing itself with your own pet; the rest wait in a row that slides sideways, today's first. Today's sign is lit. The others say “Just for fun” before you start, never after.">
          <Cabinet name={game.name} color={`var(--pk-${game.color}-500)`} tag={at ? "Just for fun" : "Today"} live={!at} lights={on} score={<>Best <b>48</b></>}>
            <div style={{ height: 120 }}>
              <Attract key={game.id} game={game.id} day="2027-01-04" setup={SETUP} look={PAL} friend="rosie" />
            </div>
          </Cabinet>
          <div className="arcade__row" style={{ marginInline: 0, paddingInline: 5 }}>
            {GAMES.map((g, i) => (
              <MachineButton key={g.id} name={g.name} day={DOW[g.day]} color={`var(--pk-${g.color}-500)`} art={<PixelItem id={g.icon} scale={2} />} lights={1} live={!i} current={i === at} onPick={() => setAt(i)} />
            ))}
          </div>
        </Demo>
        <Demo name="Lights and StarRow" rule="Lights are how hard a machine is for you alone. They come on by themselves and never go out, and nobody sees the other person's. Stars are said before you play; one you don't have is an outline, never a cross.">
          <div className="dg-row">
            <Lights on={on} fresh />
            <Button size="sm" variant="secondary" onClick={() => setOn((on % 5) + 1)}>
              One more
            </Button>
          </div>
          <StarRow stars={row(0)} />
          <StarRow stars={row(2)} />
        </Demo>
        <Demo name="RoundBar" rule="The top of a round, in your shell color like the header it covers. Hearts only where you can lose them, ×2 only while it counts. Sound and close stay on the right.">
          <RoundBar treats={12} art={snack} hearts={{ left: 2, of: 3, art: <PixelItem id="heart" scale={1} /> }} roll>
            <IconButton label="Close">
              <Pix name="close" />
            </IconButton>
          </RoundBar>
          <RoundBar treats={0} art={snack}>
            <IconButton label="Close">
              <Pix name="close" />
            </IconButton>
          </RoundBar>
        </Demo>
        <Demo name="CountIn and PauseCard" rule="Ready, set, go before a round and after every pause; a tap skips it. A round pauses by itself when a call comes in or the app is left, and waits for a tap.">
          <div className="dg-grid dg-grid--2">
            <div style={box}>
              {count > 0 && <CountIn key={count} onDone={() => setCount(0)} />}
              {!count && (
                <div style={{ display: "grid", placeItems: "center", height: "100%" }}>
                  <Button size="sm" onClick={() => setCount(Date.now())}>
                    Count in
                  </Button>
                </div>
              )}
            </div>
            <div style={box}>
              {paused ? (
                <PauseCard onGo={() => setPaused(false)} />
              ) : (
                <div style={{ display: "grid", placeItems: "center", height: "100%" }}>
                  <Button size="sm" onClick={() => setPaused(true)}>
                    Pause
                  </Button>
                </div>
              )}
            </div>
          </div>
        </Demo>
        <Demo name="RoundEnd" rule="Treats become coins, then the new stars land one by one, then a new light comes on: under two seconds, and a tap shows it all. The buttons work from the first moment. A short round is never called a bad one.">
          <div className="dg-row">
            {(["good", "first", "fun"] as const).map((kind) => (
              <Button key={kind} size="sm" variant="secondary" onClick={() => setEnd({ n: end.n + 1, kind })}>
                {{ good: "A strong round", first: "A short one", fun: "Just for fun" }[kind]}
              </Button>
            ))}
          </div>
          <div style={{ ...box, height: 480 }}>
            <RoundEnd
              key={end.n}
              art={<PixelSprite look={PAL} anim="happy" scale={2} crop={PET_CROP} />}
              treats={end.kind === "good" ? 52 : 9}
              treatArt={snack}
              coins={end.kind === "fun" ? undefined : end.kind === "good" ? 10 : 1}
              coinArt={coin}
              stars={end.kind === "fun" ? undefined : end.kind === "good" ? row(3, 3) : row(0)}
              light={end.kind === "good" ? 3 : undefined}
              actions={
                <Button size="lg" block onClick={() => setEnd({ ...end, n: end.n + 1 })}>
                  Play again
                </Button>
              }
            >
              <p>{end.kind === "fun" ? "This one was just for fun." : "Biscuit had a great time."}</p>
            </RoundEnd>
          </div>
        </Demo>
      </div>
    </>
  );
}
/** One object, so the show doesn't start over with every tap. */
const SETUP = { light: 1, twist: "plain" } as const;
