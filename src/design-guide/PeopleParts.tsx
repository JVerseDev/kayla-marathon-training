import { useState } from "react";
import logo from "../assets/logo.png";
import { PET_CROP, PixelItem, PixelSprite, PixelStrip, decorStrip } from "../design-system";
import { BirthdayCard, Button, CommentBubble, FactCards, FeedEntry, Field, Handheld, KeyValue, Loader, LockerCard, Panel, Pix, Segmented, Select, Timeline, Tour } from "../design-system/pocket";
import { Demo, PAL, Section } from "./kit";

/* What's about the two people: the Feed, birthdays, each one's own tab, and the first time you open the app. Built in plan 10. Every name and date here is made up. */

const MONTHS = ["January", "February", "March", "April", "May", "June"];

export function PeopleParts() {
  const [fives, setFives] = useState(false);
  const [card, setCard] = useState<"sealed" | "open">("sealed");
  const [lit, setLit] = useState(true);
  const [tour, setTour] = useState(false);
  const [starting, setStarting] = useState("on");
  return (
    <Section id="people" title="People" lede="The Feed, birthdays, each one's own tab, and opening the app for the first time. Calm, except for the party.">
      <div className="dg-grid">
        <Demo name="FeedEntry" rule="One thing somebody finished. The stamp has the workout's color; the pet's own news shows its face. What's new since last time has a frame. High-five claps once.">
          <Panel>
            <ul className="dg-plain">
              <FeedEntry mark={<Pix name="check" />} color="var(--pk-cat-long)" title="Rosa finished a long run" detail="8 mi" fresh fives={fives ? "You" : undefined} clapped={fives ? 1 : 0}>
                <Button size="sm" variant={fives ? "soft" : "secondary"} icon={<Pix name="clap" />} onClick={() => setFives(!fives)}>
                  High-five
                </Button>
              </FeedEntry>
              <FeedEntry mark={<PixelSprite look={PAL} crop={PET_CROP} scale={1} still />} title="Mochi grew into a junior" detail="Yesterday" />
            </ul>
          </Panel>
        </Demo>
        <Demo name="CommentBubble" rule="What the two of you say to each other: yours on the right, in your shell's color. Time and Remove under it. 120 characters at most.">
          <ul className="dg-plain">
            <CommentBubble foot="Rosa · 2 h ago" fresh>
              That last hill!
            </CommentBubble>
            <CommentBubble mine foot="You · 1 h ago">
              You flew up it.
            </CommentBubble>
          </ul>
        </Demo>
        <Demo name="Cake" volume="loud" rule="The pet brings it to the party. A tap blows the candles out. Afterwards it stands in the room for the day.">
          <button type="button" className="dg-cake" onClick={() => setLit(!lit)} aria-label={lit ? "Blow out the candles" : "Light the candles"}>
            <PixelStrip strip={decorStrip(lit ? "cake" : "cake-out")} scale={4} />
          </button>
        </Demo>
        <Demo name="BirthdayCard" rule="Sealed, only the one who wrote it sees it, and it says when it opens. The other phone gets no hint, no dot and no reminder. Open, it's the words and a name.">
          <BirthdayCard state={card} to="Rosa" from="Theo" text="Another lap around the sun. I'm glad I get to run this one with you." note="Opens on Thursday" />
          <Segmented label="Card" value={card} onChange={setCard} options={[{ id: "sealed", label: "Sealed" }, { id: "open", label: "Open" }]} />
        </Demo>
        <Demo name="LockerCard" rule="One topic: a picture, a name, and one line that says something, not “tap for more”. Cards for what you look up, rows for settings. Each has its own address, so Back closes it.">
          <LockerCard icon="mountain" title="Course" sub="Three climbs before mile 10" href="#people" />
          <LockerCard icon="save" title="Backup" sub="Copy or restore everything" href="#people" variant="row" />
        </Demo>
        <Demo name="FactCards" rule="A reference table with more than three columns. On a phone every row is a card and every value has its label; with 640px of room it's a table. For two columns use KeyValue.">
          <FactCards
            label="Gut training"
            header={["Weeks", "Carbs per hour", "What to try"]}
            rows={[
              ["1–6", "30 g", "One gel in the long run"],
              ["7–14", "45 g", "A gel every 35 minutes"],
            ]}
          />
        </Demo>
        <Demo name="Timeline" rule="Things that follow each other: race morning, the course. The time on the left, a stamp, then what to do. Numbers in the stamp only when they mean something.">
          <Timeline
            items={[
              { time: "3:30", at: "−2 h", title: "Breakfast", children: "What you had before every long run." },
              { time: "5:15", at: "−15 min", title: "Last sip", children: "Then into the corral." },
              { time: "5:30", mark: <Pix name="flag" />, title: "Start", children: "Easy to the bridge." },
            ]}
          />
        </Demo>
        <Demo name="Select" rule="One from a list that's too long for chips, and the phone's own picker is the best one: a month, a day.">
          <Select label="Month" defaultValue="May">
            {MONTHS.map((m) => (
              <option key={m}>{m}</option>
            ))}
          </Select>
        </Demo>
        <Demo name="KeyValue, with a note" rule="The long form: facts one under another, a line of explanation under the ones that need it.">
          <KeyValue long items={[{ k: "Goal", v: "4:15", p: "9:44 a mile, all the way" }, { k: "Start", v: "5:30 am" }]} />
        </Demo>
        <Demo name="Tour" rule="A few pages, one idea each: a picture on the little screen, a title, two sentences. Back, Next, dots, and Skip from the first page. For the welcome guide, the egg guide, the tour and notes. Every way out counts as seen.">
          <Button onClick={() => setTour(true)}>Open a tour</Button>
          <Tour_ open={tour} onClose={() => setTour(false)} />
        </Demo>
      </div>

      <h3 className="dg-h3">Handheld: before the app is there</h3>
      <Segmented label="On its screen" value={starting} onChange={setStarting} options={[{ id: "on", label: "Starting" }, { id: "in", label: "Signing in" }]} />
      <div className="dg-handheld">
        <Handheld>
          {starting === "on" ? (
            <div className="dg-splash">
              <img src={logo} alt="" width={72} height={72} />
              <Loader size={8} />
              <span className="pk-second">Loading your plan…</span>
            </div>
          ) : (
            <div className="dg-signin">
              <Field label="Email" placeholder="you@example.com" />
              <Field label="Password" type="password" />
              <Button block>Sign in</Button>
            </div>
          )}
        </Handheld>
      </div>
      <p className="dg-note">Starting up, signing in, and a page that couldn't load. On a phone it fills the screen, and its keys make room for the keyboard. Never once the app is open.</p>
    </Section>
  );
}

function Tour_({ open, onClose }: { open: boolean; onClose: () => void }) {
  if (!open) return null;
  return (
    <Tour
      label="An example"
      done="Got it"
      onDone={onClose}
      onClose={onClose}
      pages={[
        { title: "One idea a page", art: <PixelSprite look={PAL} anim="happy" scale={3} />, text: "A picture, a title and two sentences.", foot: "And one quieter line, if it needs one." },
        { title: "Or a short list", text: "Three things at most:", points: [{ icon: <PixelItem id="star" scale={2} />, title: "A name", text: "What it does for you." }, { icon: <PixelItem id="coin" scale={2} />, title: "Another", text: "Just as short." }] },
      ]}
    />
  );
}
