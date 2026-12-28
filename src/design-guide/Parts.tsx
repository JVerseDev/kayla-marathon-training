import { StickerParts } from "./StickerParts";
import { useState } from "react";
import { Flower } from "../design-system/notebook";
import { EGG_CROP, HOME_MIN, PET_CROP, PixelItem, PixelSprite, PixelStrip, artCrop, layoutOf, tileStrip, type PetLook } from "../design-system";
import {
  BayScene, Button, Callout, CategoryTag, CheckStamp, Chip, DataTable, DayRow, Dialog, DoneStamp, Field, Fold, GoalStrip, IconButton, ItemTile, KeyValue, Legend, Loader, Meter, MonthGrid, Pager, Panel, Pix, Postcard, PriceTag, ProgressTrack, QuestCard,
  RatingPips, Receipt, SaveLight, SeasonChart, Segmented, Sheet, SpeechBubble, SpotMarker, ShopButton, StageTrack, Stat, StatusPill, StepDots, Stepper, Switch, TextArea, TicketStub, Toast, VisitorCard, Wallet, WeekStrip,
  PadButton, RoomArt, RoomStage, type CatId, type RoomPieces, type RoomPlace, type RoomView, type SaveState, type StampState,
} from "../design-system/pocket";
import type { WeatherKind } from "../lib/weather";
import { Demo, PAL, Section } from "./kit";
import { ArcadeParts } from "./ArcadeParts";
import { FriendParts } from "./FriendParts";
import { YardParts } from "./YardParts";
import { CoupleParts } from "./CoupleParts";
import { ShopParts } from "./ShopParts";

const WEATHERS: Array<{ id: WeatherKind; label: string }> = [
  { id: "clear", label: "Clear" },
  { id: "partly", label: "Partly cloudy" },
  { id: "cloudy", label: "Cloudy" },
  { id: "fog", label: "Fog" },
  { id: "rain", label: "Rain" },
  { id: "storm", label: "Storm" },
  { id: "snow", label: "Snow" },
];

/** A made-up month with every state a day can have. */
const MONTH = Array.from({ length: 30 }, (_, i) => {
  if (i > 24) return null;
  const cat = (["rest", "easy", "pilates", "quality", "rest", "long", "recovery"] as const)[(i + 2) % 7] as CatId;
  const race = i === 24;
  return {
    id: i,
    cat: race ? ("race" as const) : cat,
    miles: race ? "26.2" : cat === "rest" || cat === "pilates" ? undefined : String(3 + (i % 4)),
    word: cat === "rest" ? "Rest" : "Pilates",
    state: (i === 5 ? "miss" : i < 12 ? "done" : "todo") as StampState,
    isToday: i === 12,
    label: `Day ${i + 1}`,
  };
});
const SEASON = [14, 15, 16, 12, 17, 19, 20, 15, 22, 24, 26, 20, 12, 26];

const ROOM: RoomPieces = { wallpaper: "wp-home", floor: "fl-home", rug: "rg-home", wall: "wa-bib", shelf1: "sh-plant", shelf2: "sh-lava", shelf3: "sh-cup", lights: "li-string", corner: "co-plant" };
const SWAP: Array<{ place: RoomPlace; a: string; b: string; label: string }> = [
  { place: "big2", a: "", b: "co-tent", label: "Put a tent down" },
  { place: "rug", a: "rg-home", b: "rg-heart", label: "Swap the rug" },
];

/** The pet's room with both views, by day and at night, and a piece dropping in. The pet's picture is 52 wide; its feet stand on line 60. */
function RoomDemo() {
  const [view, setView] = useState<RoomView>("whole");
  const [night, setNight] = useState(false);
  const [pieces, setPieces] = useState(ROOM);
  const [fresh, setFresh] = useState<{ place: RoomPlace; n: number }>();
  const swap = ({ place, a, b }: (typeof SWAP)[number]) => {
    setPieces((p) => ({ ...p, [place]: (p[place] ?? "") === b ? a : b }));
    setFresh((f) => ({ place, n: (f?.n ?? 0) + 1 }));
  };
  return (
    <>
      <h3 className="dg-h3">RoomStage and RoomArt: the pet's room</h3>
      <div className="dg-grid" data-pk-volume="loud">
        <Demo
          name="RoomStage"
          rule="The handheld's screen on Home. Two views of the same room: all of it, or close to the pet. In the close-up you drag to look around, and a moment after you let go the view goes back to the pet. Art pixels are always a whole number of screen pixels. While something is being arranged, always the whole room."
        >
          <div style={{ display: "flex", height: 380 }}>
            <RoomStage view={view} min={HOME_MIN} label="The pet's room" focus={({ w, h }) => ({ x: layoutOf(w, h).pet.x, y: layoutOf(w, h).pet.y + 20 })}>
              {(room) => {
                const l = layoutOf(room.w, room.h);
                return (
                  <RoomArt room={room} pieces={pieces} look={{ night, weather: "clear" }} light={night ? "night" : "day"} fresh={fresh}>
                    <span style={{ position: "absolute", left: (l.pet.x - 26) * room.scale, top: (l.pet.y - 60) * room.scale }}>
                      <PixelSprite look={PAL} anim={night ? "sleep" : "idle"} scale={room.scale} />
                    </span>
                  </RoomArt>
                );
              }}
            </RoomStage>
          </div>
          <div className="dg-row">
            <Segmented label="View" value={view} onChange={setView} options={[{ id: "whole", label: "Whole room" }, { id: "close", label: "Close-up" }]} />
            <Switch checked={night} onChange={setNight}>
              Night
            </Switch>
          </div>
          <div className="dg-row">
            {SWAP.map((x) => (
              <Button key={x.place} size="sm" onClick={() => swap(x)}>
                {x.label}
              </Button>
            ))}
          </div>
        </Demo>
        <Demo name="RoomArt" rule="One still picture for wall, floor, window and shelf; every piece is its own little picture on top, so one can drop in or be swapped. Night is one tint over all of it, with lamps, lights and the window shining through. A piece that is put down drops with a squash and a puff of dust; a rug unrolls.">
          <p className="dg-note">
            The window's weather moves, and a piece may have one small loop of its own (a clock's hand, a fish, lights that twinkle), always slower and paler than the pet. The pet, a gift on the floor and anything you can tap are placed by the page, in art pixels times the room's
            scale. Pieces come from <code>pixel/decor</code>; one without a drawing is left out and never offered.
          </p>
        </Demo>
      </div>
    </>
  );
}

/* Every component, with its states and the rule for using it. */

export function Controls() {
  const [on, setOn] = useState(true);
  const [seg, setSeg] = useState("week");
  const [chips, setChips] = useState(["easy"]);
  const [n, setN] = useState(2);
  const [miles, setMiles] = useState(5);
  const [drop, setDrop] = useState(0);
  const [mood, setMood] = useState<number | null>(7);
  const [effort, setEffort] = useState<number | null>(4);
  const [stamp, setStamp] = useState<StampState>("todo");
  const [busy, setBusy] = useState(false);
  return (
    <Section id="controls" title="Controls" lede="Things you press. Each has a lip and squashes: try them.">
      <div className="dg-grid">
        <Demo name="Button" rule="One primary per panel. Secondary for other actions, soft for a lighter main action, quiet for the second action beside a real button, coin when it spends coins, danger when it can't be undone.">
          <div className="dg-row">
            <Button variant="primary">Log it</Button>
            <Button>Edit steps</Button>
            <Button variant="soft">High-five</Button>
            <Button variant="quiet">Not now</Button>
          </div>
          <div className="dg-row">
            <Button variant="coin" icon={<PixelItem id="coin" scale={1} />}>
              Buy · 40
            </Button>
            <Button variant="danger">Yes, reset</Button>
            <Button disabled>Full</Button>
          </div>
          <div className="dg-row dg-row--end">
            <Button size="sm" variant="primary">
              Small
            </Button>
            <Button variant="primary">Medium</Button>
            <Button size="lg" variant="primary">
              Large
            </Button>
          </div>
          <Button
            block
            variant="primary"
            loading={busy}
            onClick={() => {
              setBusy(true);
              window.setTimeout(() => setBusy(false), 1600);
            }}
          >
            {busy ? "Saving" : "Tap to see it wait"}
          </Button>
        </Demo>
        <Demo name="Button, loud" volume="loud" rule="The same buttons in a loud part of the screen: a deeper lip and the game's font.">
          <div className="dg-row">
            <Button variant="primary">Feed</Button>
            <Button>Closet</Button>
            <Button variant="coin" icon={<PixelItem id="coin" scale={1} />}>
              Buy · 40
            </Button>
          </div>
        </Demo>
        <Demo name="IconButton" rule="Always give it a label. A dot means something new is behind it. Plain is for Close inside a dialog.">
          <div className="dg-row">
            <IconButton label="Previous week">
              <Pix name="prev" />
            </IconButton>
            <IconButton label="Next week">
              <Pix name="next" />
            </IconButton>
            <IconButton label="Activity" badge>
              <Pix name="bell" />
            </IconButton>
            <IconButton label="Shop" variant="shell">
              <Pix name="shop" />
            </IconButton>
            <IconButton label="Close" variant="plain">
              <Pix name="close" />
            </IconButton>
          </div>
        </Demo>
        <Demo name="Switch" rule="On or off, right away: sound, reminders. Never for something that still needs a Save.">
          <Switch checked={on} onChange={setOn}>
            Pet sounds
          </Switch>
        </Demo>
        <Demo name="Segmented" rule="Pick one of two to five views. More than five needs a different pattern.">
          <Segmented label="View" value={seg} onChange={setSeg} options={[{ id: "week", label: "Week" }, { id: "month", label: "Month" }, { id: "plan", label: "Plan" }]} />
        </Demo>
        <Demo name="Chip" rule="A plain chip is a label. A chip you can press is a filter, and has a lip.">
          <div className="dg-row">
            <Chip>Zone 2</Chip>
            <Chip dot="var(--pk-cat-long)">Flat road</Chip>
            {["easy", "long", "rest"].map((c) => (
              <Chip key={c} selected={chips.includes(c)} onClick={() => setChips(chips.includes(c) ? chips.filter((x) => x !== c) : [...chips, c])}>
                {c}
              </Chip>
            ))}
          </div>
        </Demo>
        <Demo name="Field and TextArea" rule="A well you type into. The label is always visible; an error replaces the hint and says how to fix it.">
          <Field label="Miles" inputMode="decimal" placeholder="3.0" hint="Leave empty to count the planned miles." />
          <Field label="Invite code" defaultValue="AB12" error="Codes have 6 letters. Check the other phone." />
          <TextArea label="Notes" placeholder="How did it feel?" />
        </Demo>
        <Demo name="Stepper" rule="A small number you nudge: how many snacks to buy. The second one can be typed into as well: for when people may want an exact number, like miles.">
          <Stepper label="How many" value={n} onChange={setN} min={1} max={9} />
          <Stepper label="Miles" unit="mi" value={miles} onChange={setMiles} step={0.5} max={99} editable onClear={() => setMiles(5)} />
        </Demo>
        <Demo name="RatingPips" rule="Mood and energy fill up to your pick, one pip after another. Effort lights only the pick. Tap your pick again to clear it. Two rows of five on a phone, so each one is a full target; one row where there is room.">
          <span className="pk-label">Mood</span>
          <RatingPips label="Mood" value={mood} onChange={setMood} tone="var(--pk-mood)" />
          <span className="pk-label">Effort</span>
          <RatingPips label="Effort" value={effort} onChange={setEffort} mode="single" tone="var(--pk-z3)" />
        </Demo>
        <Demo name="CheckStamp" rule="Stamps a workout done, in its workout color. A missed day shows a red dot; a past rest day is never missed.">
          <div className="dg-row">
            <CheckStamp state={stamp} color="var(--pk-cat-long)" onToggle={() => setStamp(stamp === "done" ? "todo" : "done")} label="Mark complete" />
            <CheckStamp state="done" color="var(--pk-cat-easy)" label="Done" />
            <CheckStamp state="done" color="var(--pk-cat-quality)" label="Done" />
            <CheckStamp state="todo" label="To do" />
            <CheckStamp state="miss" label="Missed" />
          </div>
        </Demo>
        <Demo name="DoneStamp" rule="The big one, on the page of a finished workout, with a small Undo beside it. It drops only when you just finished; coming back later, it's simply there.">
          <div className="dg-row">
            <DoneStamp key={drop} fresh={drop > 0} color="var(--pk-cat-long)" />
            <Button size="sm" variant="quiet" onClick={() => setDrop(drop + 1)}>
              Stamp it again
            </Button>
          </div>
        </Demo>
      </div>
    </Section>
  );
}

export function Overlays() {
  const [sheet, setSheet] = useState(false);
  const [dialog, setDialog] = useState(false);
  const [step, setStep] = useState(0);
  return (
    <Section id="overlays" title="Sheets and pop-ups" lede="Things that come over the screen. Escape and the dark area close them, the page behind stands still, and focus returns to where you were.">
      <div className="dg-grid">
        <Demo name="Sheet" rule="A whole page of detail: a day, the shop, the feed. From the bottom on a phone, where swiping its top down closes it; from the side on a wide window.">
          <Button onClick={() => setSheet(true)}>Open a sheet</Button>
        </Demo>
        <Demo name="Dialog and StepDots" rule="A short message, or a few pages (welcome guide, new egg). Loud by default: it's the game speaking.">
          <Button onClick={() => setDialog(true)}>Open a dialog</Button>
        </Demo>
        <Demo name="Toast" volume="loud" rule="One line of good news that leaves by itself. Never for errors: those stay next to what failed.">
          <Toast icon={<PixelItem id="coin" scale={1} />}>+12 coins</Toast>
        </Demo>
      </div>
      <Sheet open={sheet} onClose={() => setSheet(false)} eyebrow="Sat, Dec 26" title="Long Base Run">
        <div className="dg-row">
          <CategoryTag cat="long" />
          <Chip>Zone 2</Chip>
        </div>
        <p style={{ margin: 0 }}>5.0 mi aerobic long run. Smooth and steady.</p>
        <Field label="Miles" inputMode="decimal" placeholder="5.0" />
        <Button variant="primary" block onClick={() => setSheet(false)}>
          Log it
        </Button>
      </Sheet>
      <Dialog
        open={dialog}
        onClose={() => setDialog(false)}
        label="A new egg"
        footer={
          <>
            <Button variant="quiet" onClick={() => setDialog(false)}>
              Skip
            </Button>
            <Button variant="primary" onClick={() => (step < 2 ? setStep(step + 1) : (setDialog(false), setStep(0)))}>
              {step < 2 ? "Next" : "Got it"}
            </Button>
          </>
        }
      >
        <div className="dg-col" style={{ alignItems: "center", textAlign: "center" }}>
          <PixelSprite look={{ ...PAL, stage: "egg" }} anim="wiggle" scale={4} crop={EGG_CROP} />
          <h2 className="pk-panel__title">{["It's an egg!", "Warm it up", "Then it hatches"][step]}</h2>
          <p style={{ margin: 0 }}>{["Nobody knows who's inside yet.", "Workouts, steps and rest days all add warmth.", "Tap it when it starts to shake."][step]}</p>
          <StepDots step={step} count={3} />
        </div>
      </Dialog>
    </Section>
  );
}

const SAVES: SaveState[] = ["idle", "saving", "saved", "offline", "error"];

export function Data() {
  const [done, setDone] = useState(false);
  const [month, setMonth] = useState(1);
  const [week, setWeek] = useState(6);
  const [day, setDay] = useState(26);
  const [steps, setSteps] = useState(6240);
  const [weather, setWeather] = useState<WeatherKind>("partly");
  const [night, setNight] = useState(false);
  return (
    <Section id="data" title="Showing things" lede="How numbers, lists and states appear. Calm by default.">
      <div className="dg-grid">
        <Demo name="BayScene" rule="The top of Today: the bridge under the real weather, by day or night. Words sit on the open sky and clouds stay below them. Your pet stands on the headland; tapping it goes to its tab.">
          <BayScene weather={weather} night={night} actor={(scale) => <PixelSprite look={PAL} scale={scale} />}>
            <h1>Good evening, Kayla</h1>
            <p>
              <b>211</b> days to race day
            </p>
            <p>
              <b>54°</b> {WEATHERS.find((w) => w.id === weather)!.label} · San Francisco
            </p>
          </BayScene>
          <div className="dg-row">
            {WEATHERS.map((w) => (
              <Chip key={w.id} selected={w.id === weather} onClick={() => setWeather(w.id)}>
                {w.label}
              </Chip>
            ))}
            <Switch checked={night} onChange={setNight}>
              Night
            </Switch>
          </div>
        </Demo>
        <Demo name="WeekStrip" rule="One week in a row, on top of a page about one day. The day shown is filled, today is underlined. The mark is a dot in the workout's color, or the flower the day grew, on its own paper.">
          <WeekStrip
            label="Week 3"
            current={day}
            onPick={(id) => setDay(Number(id))}
            days={(["easy", "pilates", "quality", "easy", "rest", "long", "recovery"] as const).map((cat, i) => ({
              id: 21 + i,
              weekday: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"][i],
              date: 21 + i,
              isToday: i === 5,
              label: `December ${21 + i}`,
              mark: i < 4 ? <span style={{ background: "var(--paper)", borderRadius: "var(--pk-r-s)" }}><Flower species="daisy" state="bloom" size={22} /></span> : <i style={{ background: `var(--pk-cat-${cat})` }} />,
            }))}
          />
        </Demo>
        <Demo name="GoalStrip" rule="One daily goal in one slim line, for a number people look up often: your steps, on Today. One to a page, above the page's main thing but quieter than it. Tapping it opens the rest. Met, the bar turns green and it says so: no pop-up and no party.">
          <GoalStrip icon={<PixelItem id="shoe" scale={2} />} value={steps} goal={10000} unit="steps" onOpen={() => setSteps(steps >= 10000 ? 0 : steps ? 10412 : 6240)} />
          <GoalStrip icon={<PixelItem id="shoe" scale={2} />} value={0} goal={10000} unit="steps" loading onOpen={() => {}} />
          <p className="dg-note">Tap the first one to go from halfway to met to none yet. The second is still loading.</p>
        </Demo>
        <Demo name="Fold" rule="One line that opens. For things people look up now and then: fuel, extra fields. Never for the main thing on a page. Plain sits inside a panel; row is one of a list, with short facts on the right.">
          <Fold label="Fuel" title="Long run fueling" icon={<PixelItem id="banana" scale={2} />}>
            <p>Oatmeal and a banana two hours before. Water and a gel after 45 minutes.</p>
          </Fold>
          <Fold variant="plain" title="Heart rate and notes">
            <TextArea label="Notes" placeholder="How did it feel?" />
          </Fold>
          <Panel>
            {[3, 4].map((n) => (
              <Fold key={n} variant="row" label={n === 3 ? "This week · Dec 21 – 27" : "Dec 28 – Jan 3"} title={`Week ${n}`} meta={<>{n === 3 ? "5 / 14 mi" : "16 mi"}<small>Long {n + 2} mi</small></>}>
                <p>The days of the week go here.</p>
              </Fold>
            ))}
          </Panel>
        </Demo>
        <Demo name="Pager and MonthGrid" rule="Pager goes through weeks or months one by one: arrows, or a swipe sideways. Away from now, a button brings you back. In the month, each day wears its workout's color: pale is planned, full is done. A missed day has a red dot, today a ring, race day a flag.">
          <Pager unit="month" title={["June 2027", "July 2027"][month]} note="29 miles planned" at={month} count={2} onGo={setMonth} home={{ at: 1, label: "This month" }}>
            <MonthGrid label={["June 2027", "July 2027"][month]} lead={month ? 3 : 1} days={MONTH} onOpen={() => {}} />
          </Pager>
        </Demo>
        <Demo name="SeasonChart" rule="Every week of a plan at once: pale is planned, full is run, in the color of its phase, named underneath. The whole chart is one slider, so nobody has to hit a thin bar. The line below reads the week; tapping it goes there. Your pet stands at this week.">
          <SeasonChart
            label="Miles by week"
            weeks={SEASON.map((miles, i) => ({ n: i + 1, miles, logged: i < 5 ? miles : i === 5 ? 9 : 0, color: `var(--pk-ph${i < 4 ? 1 : i < 8 ? 2 : i < 11 ? 3 : 4})`, star: i === 7, label: `Week ${i + 1}: ${miles} miles` }))}
            spans={[{ label: "Base", weeks: 4, color: "var(--pk-ph1)" }, { label: "Hills", weeks: 4, color: "var(--pk-ph2)" }, { label: "Build", weeks: 3, color: "var(--pk-ph3)" }, { label: "Taper", weeks: 3, color: "var(--pk-ph4)" }]}
            now={6}
            marker={<PixelSprite look={PAL} anim="idle" still scale={1} crop={artCrop(8, 8, 24, 24)} />}
            value={week}
            onChange={setWeek}
            onOpen={() => {}}
            readout={<><b>Week {week} · {SEASON[week - 1]} mi</b>Slide on the chart to read another</>}
          />
        </Demo>
        <Demo name="DayRow" rule="One workout in any list. The row opens the day; the stamp completes it. Today is framed; an unsaved row is dashed red.">
          <DayRow weekday="Thu" date="Dec 24" title="Easy + Strides" sub="3.0 mi easy + 4×20s strides" cat="easy" state="done" miles="3.0 mi" onOpen={() => {}} onToggle={() => {}} />
          <DayRow weekday="Fri" date="Dec 25" title="Rest / Holiday" sub="Family time" cat="rest" state={done ? "done" : "todo"} isToday onOpen={() => {}} onToggle={() => setDone(!done)} />
          <DayRow weekday="Sat" date="Dec 26" title="Long Base Run" sub="5.0 mi aerobic" cat="long" state="todo" miles="5.0 mi" onOpen={() => {}} onToggle={() => {}} />
          <DayRow weekday="Tue" date="Dec 22" title="Easy Run" cat="easy" state="miss" unsaved onOpen={() => {}} />
        </Demo>
        <Demo name="Stat and KeyValue" rule="Stat for a row of headline figures. KeyValue for facts about a plan or a race.">
          <div className="dg-row">
            <Stat label="This week" value="14.2" unit="mi" />
            <Stat label="Streak" value="6" unit="days" />
          </div>
          <KeyValue items={[{ k: "Race day", v: "Jul 25, 2027" }, { k: "Goal", v: "Finish strong" }]} />
        </Demo>
        <Demo name="ProgressTrack" rule="Miles and weeks: smooth and calm. Use a workout or phase color when the bar belongs to one.">
          <ProgressTrack value={0.62} label="Week mileage" />
          <ProgressTrack value={0.3} color="var(--pk-ph3)" label="Phase" />
        </Demo>
        <Demo name="Meter" volume="loud" rule="The pet's own bars, in ten segments. Only for the pet and games. Turns red when low. Small: three side by side under the room, picture and bar only; the numbers are on the pet's page.">
          <Meter icon={<PixelItem id="tummy" scale={1} />} label="Tummy" value={72} color="var(--pk-peach-500)" />
          <Meter icon={<PixelItem id="heart" scale={1} />} label="Heart" value={48} color="var(--pk-berry-500)" />
          <Meter icon={<PixelItem id="glow" scale={1} />} label="Glow" value={14} low />
          <div className="dg-row" style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))" }}>
            <Meter size="sm" icon={<PixelItem id="tummy" scale={1} />} label="Tummy" value={72} color="var(--pk-peach-500)" />
            <Meter size="sm" icon={<PixelItem id="heart" scale={1} />} label="Heart" value={48} color="var(--pk-berry-500)" />
            <Meter size="sm" icon={<PixelItem id="glow" scale={1} />} label="Glow" value={14} low />
          </div>
        </Demo>
        <Demo name="CategoryTag and StatusPill" rule="The workout type in its color, and how a week went.">
          <div className="dg-row">
            <CategoryTag cat="quality" />
            <CategoryTag cat="recovery" />
            <CategoryTag cat="race">Race day</CategoryTag>
          </div>
          <div className="dg-row">
            <StatusPill status="complete" />
            <StatusPill status="progress" />
            <StatusPill status="missed" />
            <StatusPill status="upcoming" />
          </div>
        </Demo>
        <Demo name="Callout" rule="A short notice inside a page. Error says what happened and how to fix it. Win is good news in the game's voice.">
          <Callout icon={<Pix name="info" />}>Your plan starts Monday. Until then, rest up.</Callout>
          <Callout tone="error" icon={<Pix name="info" />}>
            Couldn't reach the server. Check your connection and try again.
          </Callout>
          <Callout tone="win" icon={<PixelItem id="chest" scale={1} />}>
            You both met your goal. A chest is waiting!
          </Callout>
        </Demo>
        <Demo name="Loader and SaveLight" rule="Three hopping pixels while something loads. The save light sits under anything that saves itself.">
          <div className="dg-row">
            <Loader label="Loading" />
            <span style={{ color: "var(--pk-shell-text)" }}>
              <Loader size={10} />
            </span>
          </div>
          {SAVES.map((s) => (
            <SaveLight key={s} state={s} onRetry={() => {}} />
          ))}
        </Demo>
        <Demo name="DataTable and Legend" rule="Reference tables scroll sideways on a phone. The current row carries the shell color.">
          <DataTable header={["Week", "Focus", "Miles"]} numeric={[2]} currentRow={1} rows={[["2", "Base", "12"], ["3", "Holiday balance", "14"], ["4", "Build", "16"]]} />
          <Legend items={[{ label: "Easy", color: "var(--pk-cat-easy)" }, { label: "Long", color: "var(--pk-cat-long)" }, { label: "Rest", color: "var(--pk-cat-rest)" }]} />
        </Demo>
      </div>
    </Section>
  );
}

const STAGE_LOOKS: Array<{ id: string; label: string; look: PetLook }> = [
  { id: "egg", label: "Egg", look: { ...PAL, stage: "egg" } },
  { id: "baby", label: "Baby", look: { ...PAL, stage: "baby" } },
  { id: "junior", label: "Junior", look: { ...PAL, stage: "junior" } },
  { id: "adult", label: "Adult", look: { ...PAL, stage: "adult" } },
  { id: "champion", label: "Champion", look: { ...PAL, stage: "champion" } },
];
const face = (look: PetLook, scale = 2) => <PixelSprite look={look} anim="idle" still scale={scale} crop={look.stage === "egg" ? EGG_CROP : PET_CROP} />;

export function Game() {
  const [picked, setPicked] = useState("small");
  const [tile, setTile] = useState("banana");
  return (
    <Section id="game" title="Game pieces" lede="The pet, the shop, friends and rewards. Always in a loud part of the screen.">
      <div className="dg-grid" data-pk-volume="loud">
        <Demo name="ShopButton" rule="The way into the shop, at the top right of the room and the yard: its name, and what there is to spend. The dot means a reward or a gift is waiting. Only there; in the shop it's the Wallet.">
          <div className="dg-row">
            <ShopButton coins={5} />
            <ShopButton coins={340} waiting />
            <ShopButton coins={12345} />
          </div>
        </Demo>
        <Demo name="Wallet and PriceTag" rule="Coins for everyday things; ribbons come only from training. A price you can't afford yet is still shown, dashed, never hidden.">
          <Wallet coins={1280} ribbons={4} />
          <div className="dg-row">
            <PriceTag price={40} />
            <PriceTag price={6} currency="ribbon" />
            <PriceTag price={480} state="short" />
            <PriceTag state="owned" />
            <PriceTag state="free" />
          </div>
        </Demo>
        <Demo name="TicketStub and Receipt" rule="Tickets left to play today. The receipt shows what each of you added: same type for both, no bars, never ranked.">
          <div className="dg-row">
            <TicketStub count={3} />
            <TicketStub count={0} />
          </div>
          <Receipt
            lines={[
              { what: "You · easy run", points: "+10" },
              { what: "Kayla · rest day", points: "+4" },
              { what: "Both met the goal", points: "+6" },
            ]}
            total={{ what: "Today", points: "+20" }}
          />
        </Demo>
        <Demo name="SpeechBubble" rule="What the pet or a friend says: one or two short lines, warm, never guilt-tripping.">
          <div className="dg-row dg-row--end">
            {face(PAL, 3)}
            <SpeechBubble>Rest days count too!</SpeechBubble>
          </div>
        </Demo>
        <Demo name="QuestCard" rule="A team quest: what to do, how far along, what it pays. Tapping it takes you where it's done. Never asks for more than the plan, never says who did how much, and what you earned never expires.">
          <QuestCard icon={<PixelItem id="shoe" scale={2} />} title="Finish 6 workouts between you" step={4} of={6} reward={<PriceTag price={15} />} onOpen={() => {}} />
          <QuestCard icon={<PixelItem id="heart" scale={2} />} title="Give 6 cuddles" step={6} of={6} reward={<PriceTag price={15} />} action={<Button size="sm" variant="coin">+15</Button>} />
          <QuestCard icon={<PixelItem id="soap" scale={2} />} title="Give it 2 baths" step={2} of={2} reward={<PriceTag price={15} />} action={<Pix name="check" label="Collected" />} />
        </Demo>
        <Demo name="StageTrack" rule="The pet's stages. Ones not reached yet stay silhouettes, so their looks are a surprise.">
          <StageTrack current={2} stages={STAGE_LOOKS.map((s) => ({ id: s.id, label: s.label, art: face(s.look, 1) }))} />
        </Demo>
      </div>

      <StickerParts />

      <h3 className="dg-h3">ItemTile: one thing in the shop, closet or pantry</h3>
      <div className="dg-grid dg-grid--tiles" data-pk-volume="loud">
        <ItemTile name="Banana" art={<PixelItem id="banana" scale={3} />} price={8} selected={tile === "banana"} onPick={() => setTile("banana")} />
        <ItemTile name="Cupcake" art={<PixelItem id="cupcake" scale={3} />} price={30} isNew selected={tile === "cupcake"} onPick={() => setTile("cupcake")} />
        <ItemTile name="Kibble" art={<PixelItem id="kibble" scale={3} />} price={0} selected={tile === "kibble"} onPick={() => setTile("kibble")} />
        <ItemTile name="Smoothie" art={<PixelItem id="smoothie" scale={3} />} price={480} state="short" selected={tile === "smoothie"} onPick={() => setTile("smoothie")} />
        <ItemTile name="Picnic set" art={<PixelItem id="pancakes" scale={3} />} price={6} currency="ribbon" selected={tile === "picnic"} onPick={() => setTile("picnic")} />
        <ItemTile name="Ball" art={<PixelItem id="ball" scale={3} />} state="owned" selected={tile === "ball"} onPick={() => setTile("ball")} />
        <ItemTile name="Race visor" art={face({ ...PAL, wear: { head: "visor" } })} state="on" selected={tile === "visor"} onPick={() => setTile("visor")} />
        <ItemTile name="Hidden" art={<PixelItem id="melon" scale={3} />} state="locked" hint="Monterey" />
        <ItemTile name="Play tent" art={<PixelStrip strip={tileStrip("co-tent")} scale={1} />} price={320} trying={tile === "tent"} onPick={() => setTile(tile === "tent" ? "" : "tent")} />
        <ItemTile name="Kibble" art={<PixelItem id="kibble" scale={3} />} state="owned" note="Free today" selected={tile === "free"} onPick={() => setTile("free")} />
        <ItemTile name="Street corn" art={<PixelItem id="elote" scale={3} />} state="wait" note="Friday evening" />
      </div>
      <p className="dg-note">
        States, left to right: for sale, new, free, can't afford yet, costs ribbons, yours, on right now, locked (a silhouette, with where on the road it unlocks), being tried (tap it: it stands in the room and nothing is paid yet), one with a note of its own
        instead of a price, and one that's yours but of no use right now (gray, with the reason). The tile you picked is outlined.
      </p>

      <ShopParts />

      <FriendParts />

      <YardParts />

      <CoupleParts />

      <ArcadeParts />

      <h3 className="dg-h3">The room</h3>
      <div className="dg-grid" data-pk-volume="loud">
        <Demo name="VisitorCard" rule="A friend in one row, for lists. A silhouette until you've met; likes appear one by one as you learn them. The Guest Book itself uses BookPage.">
          <VisitorCard name="Rosie" face={face({ species: "pig", stage: "junior", wear: { neck: "bowtie" } })} note="Lives next door" likes={[<PixelItem id="corn" scale={1} />, <PixelItem id="ball" scale={1} />, null]} visits={4} color="var(--pk-berry-100)" />
          <VisitorCard name="?" face={face({ species: "redpanda", stage: "adult" })} note="Comes only on rest days" likes={[null, null, null]} unknown />
        </Demo>
        <Demo name="SpotMarker" rule="A place in the room where something can go. Shown only while arranging. Every place blinks until one is picked; then the picked one pulses and the others stay faintly marked. In a room it takes the size of its place (fit), never under 44px.">
          <div className="dg-row dg-row--end">
            {(["small", "large", "wall"] as const).map((s) => (
              <SpotMarker key={s} size={s} label={`${s} spot`} picked={picked === s} blink={!picked} onPick={() => setPicked(picked === s ? "" : s)} />
            ))}
            <SpotMarker size="small" label="Ball, on a small spot">
              <PixelItem id="ball" scale={2} />
            </SpotMarker>
          </div>
        </Demo>
        <Demo name="PadButton" rule="A care button under the room: a picture and one word. A count where there's something to count; a dot when the pet needs that one. Five at most in a row, 44px or more each.">
          <div className="dg-row" style={{ display: "flex", gap: 6 }}>
            <PadButton icon={<PixelItem id="kibble" scale={2} />} label="Feed" nudge />
            <PadButton icon={<PixelItem id="ball" scale={2} />} label="Play" count={2} />
            <PadButton icon={<PixelItem id="soap" scale={2} />} label="Wash" />
            <PadButton icon={<PixelItem id="hanger" scale={2} />} label="Dress" selected />
            <PadButton icon={<PixelItem id="gift" scale={2} />} label="Later" disabled />
          </div>
        </Demo>
        <Demo name="Postcard" rule="The short card: one side with a small picture on top. For the pet's mail while it stays with a friend. A stop on the road sends the one with two sides (above).">
          <Postcard from="From Biscuit" view={face(PAL, 2)}>
            I got so hungry that I went to stay with Maple. Leave me some food and a hug!
          </Postcard>
        </Demo>
      </div>
      <RoomDemo />
      <Panel variant="inset">
        <p className="dg-note">
          <b>RewardBurst</b> (things flying out of a spot, with a number floating up) is shown in Moments below, where you can play it.
        </p>
      </Panel>
    </Section>
  );
}
