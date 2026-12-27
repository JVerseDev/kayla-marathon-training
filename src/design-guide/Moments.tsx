import { useEffect, useRef, useState, type ReactNode } from "react";
import { EGG_CROP, PET_CROP, PixelItem, PixelSprite } from "../design-system";
import { Button, CheckStamp, DataTable, Pix, RewardBurst, SpeechBubble, StageTrack, StatusPill, Wallet } from "../design-system/pocket";
import type { SoundId } from "../data/petSounds";
import { play } from "../state/sound";
import { PAL, Section, WHO } from "./kit";
import { MotionDirection, MotionMap } from "./MotionMap";

/* Motion and sound: the tokens, and the loud moments, each one playable. */

function Moment({ name, when, sound, length, children, onPlay }: { name: string; when: string; sound: SoundId; length: string; children: ReactNode; onPlay: () => void }) {
  return (
    <div className="dg-demo" data-pk-volume="loud">
      <h4>
        {name}
        <small>{length}</small>
      </h4>
      <div className="dg-stage">{children}</div>
      <p>{when}</p>
      <Button
        variant="primary"
        size="sm"
        onClick={() => {
          play(sound, { who: WHO });
          onPlay();
        }}
      >
        Play
      </Button>
    </div>
  );
}

/** Counts up one at a time, `gap` ms apart, each time `take` changes. */
function useCount(take: number, to: number, gap: number) {
  const [n, setN] = useState(to);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    setN(0);
    let i = 0;
    const t = window.setInterval(() => {
      setN(++i);
      if (i >= to) window.clearInterval(t);
    }, gap);
    return () => window.clearInterval(t);
  }, [take, to, gap]);
  return n;
}

const DAYS = ["easy", "easy", "pilates", "quality", "rest", "long", "rest"] as const;
const STAGES = (["egg", "baby", "junior", "adult", "champion"] as const).map((stage) => ({
  id: stage,
  label: stage[0].toUpperCase() + stage.slice(1),
  art: <PixelSprite look={{ ...PAL, stage }} anim="idle" still scale={1} crop={stage === "egg" ? EGG_CROP : PET_CROP} />,
}));

export function Moments() {
  const [coin, setCoin] = useState(0);
  const [chest, setChest] = useState(0);
  const [ribbon, setRibbon] = useState(0);
  const [visit, setVisit] = useState(0);
  const [week, setWeek] = useState(0);
  const [grow, setGrow] = useState(0);
  const stamped = useCount(week, 7, 110);
  const [stage, setStage] = useState(2);
  useEffect(() => {
    if (!grow) return;
    setStage(1);
    const t = window.setTimeout(() => setStage(2), 500);
    return () => window.clearTimeout(t);
  }, [grow]);

  return (
    <Section id="moments" title="Motion and sound" lede="The animation direction for the whole app and the game. The interface only moves when you touch it; pixel art is alive; wins are short, bouncy and have one soft sound.">
      <MotionDirection />

      <h3 className="dg-h3">Timing</h3>
      <DataTable
        header={["Token", "Use", "Time"]}
        rows={[
          ["--pk-t-press", "A lip squashing under your thumb", "80 ms"],
          ["--pk-t-move", "Sheets, switches, anything that slides", "220 ms"],
          ["--pk-t-pop", "Something arriving with a bounce (--pk-ease-pop)", "420 ms"],
          ["--pk-t-pip", "From one pip to the next while they fill", "26 ms"],
          ["--pk-t-beat", "From one stamp to the next when a week is finished", "110 ms"],
          ["--pk-t-slow", "Bars filling up", "700 ms"],
          ["--pk-t-count", "One word of ready, set, go", "480 ms"],
          ["--pk-t-land", "From one star to the next at the end of a round", "260 ms"],
          ["--pk-t-walk", "The pet's walk to this week, on the season chart", "1.1 s"],
          ["--pk-t-reveal", "A shape filling with color: meeting someone new", "1.3 s"],
          ["--pk-t-type", "From one letter to the next while a name is typed", "90 ms"],
          ["--pk-t-step", "One art pixel of walking, for whoever walks in or out of the room", "36 ms"],
          ["--pk-speed", "The speed dial at the top: every time divides by it", "1"],
        ]}
      />
      <p className="dg-note">
        Every time is a token, and every token divides by the speed dial. Pixel art plays in whole frames (<code>steps()</code>), never smoothly. Sound follows the pet's existing rules: it answers a touch or marks a big moment, never carries information alone, and can be switched off.
      </p>

      <h3 className="dg-h3">Six moments you can play</h3>

      <div className="dg-grid">
        <Moment name="Coin pop" length="0.4 s" sound="treat" when="A few coins from a game or a gift. The number in the wallet hops; nothing covers the screen." onPlay={() => setCoin(coin + 1)}>
          <div>
            <Wallet coins={128 + coin * 5} ribbons={3} bump={coin ? "coins" : undefined} />
            <RewardBurst take={coin} count={0} text="+5" />
          </div>
        </Moment>
        <Moment name="Chest opens" length="0.9 s" sound="gift" when="A team chest or daily gift: coins fly out of the thing you tapped, and the amount floats up." onPlay={() => setChest(chest + 1)}>
          <div>
            <PixelItem id={chest ? "chestopen" : "chest"} scale={4} />
            <RewardBurst take={chest} count={9} text="+18 coins" />
          </div>
        </Moment>
        <Moment name="Ribbon awarded" length="0.4 s" sound="best" when="A finished week, a long run, a race. The ribbon drops in and lands with a squash. Rarer than coins, so it gets the brighter sound." onPlay={() => setRibbon(ribbon + 1)}>
          <div key={ribbon}>
            <Pix name="ribbon" scale={5} className={ribbon ? "pk-drop" : undefined} />
            {ribbon > 0 && <RewardBurst take={ribbon} count={0} text="+1 ribbon" />}
          </div>
        </Moment>
        <Moment name="A friend arrives" length="1.4 s" sound="bell" when="You open Home and someone is there. They walk in from the side in whole steps, then say one line." onPlay={() => setVisit(visit + 1)}>
          <div key={visit} className="dg-floor">
            <span className={visit ? "pk-walk-in" : undefined}>
              <PixelSprite look={{ species: "pig", stage: "junior", wear: { neck: "bowtie" } }} anim={visit ? "walk" : "idle"} scale={2} crop={PET_CROP} />
            </span>
            {visit > 0 && (
              <span className="pk-pop" style={{ animationDelay: "calc(1400ms / var(--pk-speed))" }}>
                <SpeechBubble>Oink! Nice ball.</SpeechBubble>
              </span>
            )}
          </div>
        </Moment>
        <Moment name="Week complete" length="0.8 s" sound="solved" when="Every session of the week is done: the stamps land one after another, then the week's status flips." onPlay={() => setWeek(week + 1)}>
          <div>
            <div className="dg-row" style={{ gap: 4, flexWrap: "nowrap", transform: "scale(0.86)" }}>
              {DAYS.map((c, i) => (
                <CheckStamp key={i} state={i < stamped ? "done" : "todo"} color={`var(--pk-cat-${c})`} label={`Day ${i + 1}`} />
              ))}
            </div>
            <span key={stamped >= 7 ? "c" : "p"} className={week && stamped >= 7 ? "pk-pop" : undefined}>
              <StatusPill status={stamped >= 7 ? "complete" : "progress"} />
            </span>
          </div>
        </Moment>
        <Moment name="Growing up" length="0.5 s here" sound="home" when="On the Growing up card after the full-screen scene: the track moves on one step and the new stage pops." onPlay={() => setGrow(grow + 1)}>
          <div style={{ width: "100%" }}>
            <StageTrack current={stage} stages={STAGES} />
          </div>
        </Moment>
      </div>

      <MotionMap />
    </Section>
  );
}
