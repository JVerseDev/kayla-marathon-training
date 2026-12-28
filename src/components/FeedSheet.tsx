import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import { PixelItem } from "../design-system";
import { Button, Callout, CommentBubble, FeedEntry as Entry, Field, Loader, Panel, Pix, SaveLight, Segmented, Sheet, catColor } from "../design-system/pocket";
import { addDays, fmtDate, fmtShort, iso, parseISO } from "../lib/dates";
import { DEMO } from "../lib/mode";
import { COMMENT_MAX, type Comment, type Feed, type FeedEntry } from "../lib/feed";
import { historyOf } from "../lib/history";
import { addComment, highFive, removeComment } from "../state/feed";
import { loadPet, myId, type PetView } from "../state/pet";
import { markFeedSeen } from "../state/seenFeed";
import { isIdle, retryAll, useSaveStatus } from "../state/sync";
import { BirthdayLine } from "./Birthdays";
import { SyncIndicator } from "./SyncIndicator";
import { PetFace } from "./pet/PetTab";

interface Props {
  open: boolean;
  onClose: () => void;
  pet: PetView;
  feed: Feed | null;
  /** What's new on this phone (state/feed.ts). */
  news: string[];
}

/** Days shown at first, and with every "Show earlier days". */
const DAYS = 14;

/** The bell's sheet: what you two finished and how the pet is doing, with high-fives and comments. The other tab is what you did with the pet. */
export function FeedSheet({ open, onClose, ...rest }: Props) {
  return (
    <Sheet open={open} onClose={onClose} title="Activity" actions={<SyncIndicator />}>
      <FeedBody onClose={onClose} {...rest} />
    </Sheet>
  );
}

function FeedBody({ onClose, pet, feed, news }: Omit<Props, "open">) {
  // Stays marked as new while the sheet is open; the dot on the bell is gone already.
  const [fresh, setFresh] = useState(() => new Set(news));
  const [tab, setTab] = useState<"feed" | "lately">("feed");
  const [writing, setWriting] = useState<string | null>(null);
  useEffect(() => {
    if (isIdle()) void loadPet();
  }, []);
  useEffect(() => {
    if (!news.length) return;
    setFresh((f) => new Set([...f, ...news]));
    markFeedSeen(news);
  }, [news]);

  const { status, error } = pet.data;
  if (status === "loading")
    return (
      <div className="feed-empty">
        <Loader label="Loading" />
      </div>
    );
  if (status === "error")
    return (
      <>
        <Callout tone="error" icon={<Pix name="info" />}>
          {error ?? "Couldn't load this. Try again."}
        </Callout>
        <Button onClick={() => void loadPet()}>Try again</Button>
      </>
    );
  if (!feed)
    return (
      <div className="feed-empty">
        <PixelItem id="hand" scale={3} />
        <b>Nothing here yet</b>
        <p>{DEMO ? "Finished workouts and pet news show up here once you have a pet." : "This is where you two can cheer each other on. It starts once there's a pet you share."}</p>
        <Button variant="primary" onClick={() => (onClose(), (location.hash = "#pet"))}>
          Go to the Pet tab
        </Button>
      </div>
    );

  const name = (id: string) => (id === myId() ? "You" : (pet.world?.home.members.find((m) => m.id === id)?.name ?? "Someone"));
  const days = [...new Set(feed.entries.map((e) => e.day))];
  // Something new on an old day (a comment) is never hidden behind the button.
  const newest = feed.entries.reduce((n, e) => (fresh.has(e.id) || e.comments.some((c) => fresh.has(c.id)) ? Math.max(n, days.indexOf(e.day) + 1) : n), 0);
  const tabs = (
    <div className="feed-tabs">
      <Segmented label="What to look at" value={tab} onChange={setTab} options={[{ id: "feed", label: "Activity" }, { id: "lately", label: "Lately" }]} />
    </div>
  );
  if (tab === "lately")
    return (
      <>
        {tabs}
        <Lately pet={pet} />
      </>
    );
  return (
    <>
      {tabs}
      <BirthdayLine />
      {feed.care && (
        <a className="feed-care" href="#pet" onClick={onClose}>
          <PixelItem id="tummy" scale={2} />
          <span>{feed.care.text}</span>
          <Pix name="next" />
        </a>
      )}
      {!days.length && (
        <div className="feed-empty">
          <PixelItem id="hand" scale={3} />
          <b>All quiet</b>
          <p>Finished workouts and pet news show up here.</p>
        </div>
      )}
      <Days days={days} least={newest}>
        {(day) => (
        <section key={day} className="feed-day">
          <h3 className="pk-label">{dayLabel(day, pet.today)}</h3>
          <Panel size="sm" as="div">
            <ul className="pk-entries">
              {feed.entries
                .filter((e) => e.day === day)
                .map((e) => (
                  <One key={e.id} entry={e} pet={pet} fresh={fresh} name={name} writing={writing === e.id} onWrite={(on) => setWriting(on ? e.id : null)} />
                ))}
            </ul>
          </Panel>
        </section>
        )}
      </Days>
    </>
  );
}

/** The newest days first, and a button for the ones before. */
function Days({ days, least = 0, children }: { days: string[]; least?: number; children: (day: string) => ReactNode }) {
  const [n, setN] = useState(DAYS);
  const shown = Math.max(n, least);
  return (
    <>
      {days.slice(0, shown).map(children)}
      {days.length > shown && (
        <Button block onClick={() => setN(shown + DAYS)}>
          Show earlier days
        </Button>
      )}
    </>
  );
}

/** Everything you two did with the pet, back to the first egg. */
function Lately({ pet: { world, data, today } }: { pet: PetView }) {
  const all = useMemo(() => (world ? historyOf(world, data.pets, myId()!) : []), [world, data.pets]);
  const byDay = useMemo(() => {
    const m = new Map<string, typeof all>();
    all.forEach((x) => m.set(x.day, [...(m.get(x.day) ?? []), x]));
    return m;
  }, [all]);
  if (!all.length)
    return (
      <div className="feed-empty">
        <PixelItem id="heart" scale={3} />
        <b>Nothing yet</b>
        <p>Meals, cuddles, games and new things for the pet show up here.</p>
      </div>
    );
  return (
    <Days days={[...byDay.keys()]}>
      {(day) => (
        <section key={day} className="feed-day">
          <h3 className="pk-label">{dayLabel(day, today)}</h3>
          <Panel size="sm" as="div">
            <ul className="feed-lately">
              {byDay.get(day)!.map((x) => (
                <li key={x.id}>
                  <PixelItem id={x.icon} scale={1} />
                  <span>{x.text}</span>
                  <small>{new Date(x.at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}</small>
                </li>
              ))}
            </ul>
          </Panel>
        </section>
      )}
    </Days>
  );
}

const dayLabel = (day: string, today: string) => (day === today ? "Today" : day === iso(addDays(parseISO(today), -1)) ? "Yesterday" : fmtDate(parseISO(day)));

/** A stamp in the workout's color; the pet's own face for its news. */
function markOf(e: FeedEntry, pet: PetView) {
  if (e.kind === "birthday") return { mark: <Pix name="cake" />, color: "var(--pk-new)" };
  if (e.kind === "race") return { mark: <Pix name="flag" />, color: catColor("race").dot };
  if (e.kind === "week") return { mark: <Pix name="calendar" />, color: "var(--pk-shell)" };
  if (e.kind === "steps") return { mark: <PixelItem id="shoe" scale={1} />, color: "var(--pk-shell-soft)" };
  if (e.kind === "workout") return { mark: <Pix name="check" />, color: e.cat ? catColor(e.cat).dot : "var(--pk-shell)" };
  return { mark: <PetFace view={pet} size={42} /> };
}

function One({ entry: e, pet, fresh, name, writing, onWrite }: { entry: FeedEntry; pet: PetView; fresh: Set<string>; name: (id: string) => string; writing: boolean; onWrite: (on: boolean) => void }) {
  const me = myId()!;
  const [clapped, setClapped] = useState(0);
  const given = e.fives.includes(me);
  return (
    <Entry
      {...markOf(e, pet)}
      title={e.text}
      detail={e.detail}
      fresh={fresh.has(e.id)}
      clapped={clapped}
      fives={
        e.fives.length > 0 && (
          <>
            <PixelItem id="hand" scale={1} /> High-five from {e.fives.map((id) => (id === me ? "you" : name(id))).join(" and ")}
          </>
        )
      }
    >
      {e.comments.length > 0 && (
        <ul className="pk-comments">
          {e.comments.map((c) => (
            <Said key={c.id} comment={c} who={name(c.by)} mine={c.by === me} today={pet.today} fresh={fresh.has(c.id)} />
          ))}
        </ul>
      )}
      {writing ? (
        <CommentForm entry={e} onDone={() => onWrite(false)} />
      ) : (
        <div className="feed-actions">
          {e.who !== me && !given && (
            <Button size="sm" icon={<Pix name="clap" />} onClick={() => (highFive(e), setClapped(clapped + 1))}>
              High-five
            </Button>
          )}
          <Button size="sm" variant="quiet" onClick={() => onWrite(true)}>
            Comment
          </Button>
        </div>
      )}
    </Entry>
  );
}

function Said({ comment: c, who, mine, today, fresh }: { comment: Comment; who: string; mine: boolean; today: string; fresh: boolean }) {
  const { state } = useSaveStatus(`petev:${c.id}`);
  const when = c.day === today ? new Date(c.at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }) : fmtShort(parseISO(c.day));
  return (
    <CommentBubble
      mine={mine}
      fresh={fresh}
      foot={
        <>
          {who} · {when}
          {mine && (
            <button type="button" className="feed-remove" aria-label={`Remove your comment: ${c.text}`} onClick={() => removeComment(c.id)}>
              Remove
            </button>
          )}
          {(state === "error" || state === "offline") && <SaveLight state={state} onRetry={retryAll} />}
        </>
      }
    >
      {c.text}
    </CommentBubble>
  );
}

function CommentForm({ entry, onDone }: { entry: FeedEntry; onDone: () => void }) {
  const [text, setText] = useState("");
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    addComment(entry, text);
    onDone();
  };
  return (
    <form className="feed-form" onSubmit={submit}>
      <Field label="Your comment" value={text} maxLength={COMMENT_MAX} autoFocus autoComplete="off" enterKeyHint="send" onChange={(e) => setText(e.target.value)} />
      <div className="feed-actions">
        <Button size="sm" variant="primary" type="submit" icon={<Pix name="send" />} disabled={!text.trim()}>
          Send
        </Button>
        <Button size="sm" variant="quiet" onClick={onDone}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
