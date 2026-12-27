import { useState } from "react";
import { PixelStrip, decorStrip } from "../design-system";
import { BirthdayCard, Button, Callout, Dialog, Panel, Pix, Select, Sheet, TextArea } from "../design-system/pocket";
import { WISH_MAX, birthdayItem, wishItem, type Birthday } from "../lib/birthday";
import { DOW_LONG, MON_LONG, parseISO } from "../lib/dates";
import { PLAN } from "../lib/plan";
import { myId, petDo, usePet, type PetView } from "../state/pet";
import { markCard, sawCard, sawParty, usePetSeen } from "../state/seenPet";
import { play } from "../state/sound";

/* Birthdays outside the Pet tab: the quiet line that asks for a card, writing it, and reading the one you got. */

/** "today", "tomorrow", "on Thursday". */
export const whenText = (b: Birthday) => (b.in === 0 ? "today" : b.in === 1 ? "tomorrow" : `on ${DOW_LONG[parseISO(b.date).getDay()]}`);

/** What this phone may know about birthdays: the other person's is coming, or a card arrived for you. Never the other way around. */
export function useBirthdayNews() {
  const { world, state } = usePet();
  const seen = usePetSeen();
  const me = myId();
  if (!world || !state || !me || world.pet.departedAt) return { theirs: undefined, card: undefined, mine: undefined };
  const { today, soon } = state.birthdays;
  const mine = today.find((b) => b.who === me);
  return {
    theirs: [...today, ...soon].find((b) => b.who !== me),
    mine,
    /** For you, and not read yet. Until the party has been watched, the party brings it. */
    card: mine?.card && sawParty(seen, mine.key) && !sawCard(seen, mine.key, mine.card.id) ? mine : undefined,
  };
}

const Envelope = () => <PixelStrip strip={decorStrip("card")} scale={2} />;

/** One quiet line, on Today and on top of the feed. */
export function BirthdayLine() {
  const { theirs, card } = useBirthdayNews();
  const { state } = usePet();
  const [open, setOpen] = useState<"write" | "read" | null>(null);
  // Kept while it's open, so reading it doesn't take it away.
  const [reading, setReading] = useState<Birthday | null>(null);
  const written = theirs?.card?.by === myId() ? theirs?.card : undefined;
  if (!theirs && !card && !reading) return null;
  return (
    <>
      {card && (
        <Panel variant="inset" size="sm" className="bday-line">
          <Envelope />
          <p>
            <b>A birthday card came for you.</b>
          </p>
          <Button size="sm" variant="primary" onClick={() => (setReading(card), markCard(card.key, card.card!.id), play("peel", { who: { species: "capybara", stage: "adult" } }))}>
            Open it
          </Button>
        </Panel>
      )}
      {theirs && (
        <Panel variant="inset" size="sm" className="bday-line">
          <Envelope />
          <p>
            <b>
              {theirs.name}'s birthday is {whenText(theirs)}.
            </b>{" "}
            {written && (theirs.in ? "Your card is sealed." : "Your card is there.")}
          </p>
          <Button size="sm" onClick={() => setOpen("write")}>
            {written ? "Change it" : "Write a card"}
          </Button>
        </Panel>
      )}
      {theirs && <WriteCard key={theirs.key + open} open={open === "write"} b={theirs} text={written?.text ?? ""} onClose={() => setOpen(null)} />}
      {reading && <ReadCard b={state?.birthdays.today.find((x) => x.key === reading.key) ?? reading} onClose={() => setReading(null)} />}
    </>
  );
}

/** The card you got. */
export function ReadCard({ b, onClose }: { b: Birthday; onClose: () => void }) {
  const { world } = usePet();
  if (!b.card) return null;
  return (
    <Dialog open onClose={onClose} label="Your birthday card" footer={<Button variant="primary" block onClick={onClose}>Aww</Button>}>
      <BirthdayCard state="open" to={b.name} from={world?.home.members.find((m) => m.id === b.card!.by)?.name} text={b.card.text} />
    </Dialog>
  );
}

function WriteCard({ open, b, text: was, onClose }: { open: boolean; b: Birthday; text: string; onClose: () => void }) {
  const [text, setText] = useState(was);
  const [sealed, setSealed] = useState(false);
  const left = WISH_MAX - text.length;
  const seal = () => {
    if (text.trim() !== was) petDo("wish", wishItem(b, text));
    setSealed(!!text.trim());
    if (!text.trim()) onClose();
  };
  return (
    <Sheet
      open={open}
      onClose={onClose}
      eyebrow={`${b.name}'s birthday`}
      title={sealed ? (b.in ? "Sealed" : "On its way") : "Write a card"}
    >
      {sealed ? (
        <BirthdayCard state="sealed" to={b.name} note={b.in ? `Opens ${whenText(b)}. Until then ${b.name} sees nothing.` : "It stands in the pet's room until midnight."} />
      ) : (
        <TextArea label={`For ${b.name}`} rows={4} maxLength={WISH_MAX} value={text} onChange={(e) => setText(e.target.value)} enterKeyHint="done" hint={`${left} ${left === 1 ? "letter" : "letters"} left. ${b.in ? "You can change it until the day." : "It arrives right away."}`} />
      )}
      <div className="bday-write">
        {sealed ? (
          <Button variant="primary" block onClick={onClose}>
            Done
          </Button>
        ) : (
          <Button variant="primary" block disabled={!text.trim() && !was} onClick={seal}>
            {!text.trim() && was ? "Take it back" : b.in ? "Seal it" : "Send it"}
          </Button>
        )}
      </div>
    </Sheet>
  );
}

/* ---------- typing in the dates ---------- */

export function birthdaySummary({ world, state }: PetView): string {
  if (!world || !state || world.pet.departedAt) return "For a party every year";
  const n = Object.keys(state.birthdays.dates).length;
  return n ? (n === world.home.members.length ? "Saved" : "One is still missing") : "Add them for a party every year";
}

/** Both birthdays, a month and a day each. Either of you can fill them in. */
export function BirthdayDates() {
  const { world, state } = usePet();
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [saved, setSaved] = useState(false);
  if (!world || !state || world.pet.departedAt)
    return (
      <p>
        Your pet throws the party, so it starts with one. {PLAN.picksPet ? "Choose your egg on the Pet tab, then come back here." : "Join the pet on the Pet tab, then come back here."}
      </p>
    );
  const { members } = world.home;
  const me = myId();
  const kept = state.birthdays.dates;
  const at = (id: string) => draft[id] ?? kept[id] ?? "-";
  /** Whole: both are picked, or both are empty. */
  const whole = (md: string) => md === "-" || /^\d\d-\d\d$/.test(md);
  const changed = members.filter((m) => at(m.id) !== (kept[m.id] ?? "-"));
  const pick = (id: string, part: 0 | 1, v: string) => {
    const now = at(id).split("-");
    now[part] = v;
    // The 31st of a shorter month becomes its last day.
    if (now[0] && now[1] && +now[1] > lastDay(now[0])) now[1] = String(lastDay(now[0]));
    setSaved(false);
    setDraft({ ...draft, [id]: now.join("-") });
  };
  const save = () => {
    changed.forEach((m) => petDo("birthday", birthdayItem(m.id, at(m.id) === "-" ? "" : at(m.id))));
    setDraft({});
    setSaved(true);
  };
  return (
    <form className="bday-dates" onSubmit={(e) => (e.preventDefault(), save())}>
      <p>On the day there's a cake, a party with all the pet's friends, and a photo for the wall. Three days before, only the other one of you hears about it, to write a card.</p>
      {[...members].sort((a, b) => Number(b.id === me) - Number(a.id === me)).map((m) => {
        const [mm, dd] = at(m.id).split("-");
        return (
          <fieldset key={m.id}>
            <legend>{m.id === me ? "Yours" : `${m.name}'s`}</legend>
            <Select label="Month" value={mm} onChange={(e) => pick(m.id, 0, e.target.value)}>
              <option value="">–</option>
              {MON_LONG.map((name, i) => (
                <option key={name} value={String(i + 1).padStart(2, "0")}>
                  {name}
                </option>
              ))}
            </Select>
            <Select label="Day" value={dd} onChange={(e) => pick(m.id, 1, e.target.value)}>
              <option value="">–</option>
              {Array.from({ length: mm ? lastDay(mm) : 31 }, (_, i) => String(i + 1).padStart(2, "0")).map((d) => (
                <option key={d} value={d}>
                  {+d}
                </option>
              ))}
            </Select>
          </fieldset>
        );
      })}
      <Button type="submit" variant="primary" block disabled={!changed.length || changed.some((m) => !whole(at(m.id)))}>
        {saved && !changed.length ? "Saved" : "Save"}
      </Button>
      <Callout icon={<Pix name="lock" />}>{members.length > 1 ? "Only the two of you can see these." : "Only you, and whoever joins your pet, can see these."} No year, so nobody's age is anywhere.</Callout>
    </form>
  );
}
/** February has 29 here: somebody was born on it. */
const lastDay = (month: string) => new Date(2028, +month, 0).getDate();
