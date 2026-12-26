import { useEffect, useState, type FormEvent } from "react";
import { Button, CATEGORY, Callout, Icon, PixelItem, SaveStatus, Sheet, Spinner, TextField } from "../design-system";
import { addDays, fmtDate, fmtShort, iso, parseISO } from "../lib/dates";
import { DEMO } from "../lib/mode";
import { COMMENT_MAX, type Comment, type Feed, type FeedEntry } from "../lib/feed";
import { addComment, highFive, removeComment } from "../state/feed";
import { loadPet, myId, type PetView } from "../state/pet";
import { markFeedSeen } from "../state/seenFeed";
import { isIdle, retryAll, useSaveStatus } from "../state/sync";
import { SyncIndicator } from "./SyncIndicator";

interface Props {
  open: boolean;
  onClose: () => void;
  pet: PetView;
  feed: Feed | null;
  /** What's new on this phone (state/feed.ts). */
  news: string[];
}

/** The bell's sheet: what you two finished and how the pet is doing, with high-fives and comments. */
export function FeedSheet({ open, onClose, ...rest }: Props) {
  return (
    <Sheet open={open} onClose={onClose} eyebrow="Activity" label="Activity" actions={<SyncIndicator />}>
      <FeedBody onClose={onClose} {...rest} />
    </Sheet>
  );
}

function FeedBody({ onClose, pet, feed, news }: Omit<Props, "open">) {
  // Stays marked as new while the sheet is open; the dot on the bell is gone already.
  const [fresh, setFresh] = useState(() => new Set(news));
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
      <p className="feed-empty">
        <Spinner label="Loading" />
      </p>
    );
  if (status === "error")
    return (
      <>
        <Callout tone="error" icon={<Icon.Info />}>
          {error ?? "Couldn't load this. Try again."}
        </Callout>
        <Button onClick={() => void loadPet()}>Try again</Button>
      </>
    );
  if (!feed)
    return (
      <div className="feed-empty">
        <b>Nothing here yet</b>
        <p className="t-secondary">{DEMO ? "Finished workouts and pet news show up here once you have a pet." : "This is where you two can cheer each other on. It starts once there's a pet you share."}</p>
        <Button variant="soft" onClick={() => (onClose(), (location.hash = "#pet"))}>
          Go to the Pet tab
        </Button>
      </div>
    );

  const name = (id: string) => (id === myId() ? "You" : (pet.world?.home.members.find((m) => m.id === id)?.name ?? "Someone"));
  const days = [...new Set(feed.entries.map((e) => e.day))];
  return (
    <>
      {feed.care && (
        <a className="feed-care" href="#pet" onClick={onClose}>
          <PixelItem id="tummy" scale={2} />
          <span>{feed.care.text}</span>
          <Icon.Next />
        </a>
      )}
      {!days.length && (
        <div className="feed-empty">
          <b>All quiet</b>
          <p className="t-secondary">Finished workouts and pet news show up here.</p>
        </div>
      )}
      {days.map((day) => (
        <section key={day} className="feed-day">
          <h3 className="t-eyebrow">{dayLabel(day, pet.today)}</h3>
          <ul>
            {feed.entries
              .filter((e) => e.day === day)
              .map((e) => (
                <Entry key={e.id} entry={e} today={pet.today} fresh={fresh} name={name} writing={writing === e.id} onWrite={(on) => setWriting(on ? e.id : null)} />
              ))}
          </ul>
        </section>
      ))}
    </>
  );
}

const dayLabel = (day: string, today: string) => (day === today ? "Today" : day === iso(addDays(parseISO(today), -1)) ? "Yesterday" : fmtDate(parseISO(day)));

function Badge({ entry: e }: { entry: FeedEntry }) {
  const pixel = { egg: "heart", grown: "glow", left: "bag" }[e.kind as "egg" | "grown" | "left"];
  if (pixel)
    return (
      <span className="feed-badge">
        <PixelItem id={pixel} scale={1} />
      </span>
    );
  const cat = e.cat && CATEGORY[e.cat];
  return (
    <span className="feed-badge" style={cat && { background: cat.soft, color: cat.ink }}>
      {e.kind === "race" ? <Icon.Flag /> : e.kind === "week" ? <Icon.Calendar /> : e.kind === "steps" ? <PixelItem id="shoe" scale={1} /> : <Icon.Check />}
    </span>
  );
}

function Entry({ entry: e, today, fresh, name, writing, onWrite }: { entry: FeedEntry; today: string; fresh: Set<string>; name: (id: string) => string; writing: boolean; onWrite: (on: boolean) => void }) {
  const me = myId()!;
  const given = e.fives.includes(me);
  return (
    <li className="feed-item" data-new={fresh.has(e.id) || undefined}>
      <Badge entry={e} />
      <div>
        <b>
          {e.text}
          {fresh.has(e.id) && <span className="sr-only"> (new)</span>}
        </b>
        {e.detail && <small className="t-secondary">{e.detail}</small>}
        {e.fives.length > 0 && (
          <small className="feed-fives">
            <PixelItem id="hand" scale={1} /> High-five from {e.fives.map((id) => (id === me ? "you" : name(id))).join(" and ")}
          </small>
        )}
        {e.comments.length > 0 && (
          <ul className="feed-comments">
            {e.comments.map((c) => (
              <Said key={c.id} comment={c} who={name(c.by)} mine={c.by === me} today={today} fresh={fresh.has(c.id)} />
            ))}
          </ul>
        )}
        {writing ? (
          <CommentForm entry={e} onDone={() => onWrite(false)} />
        ) : (
          <div className="feed-actions">
            {e.who !== me && !given && (
              <Button size="sm" variant="soft" onClick={() => highFive(e)}>
                High-five
              </Button>
            )}
            <Button size="sm" variant="ghost" onClick={() => onWrite(true)}>
              Comment
            </Button>
          </div>
        )}
      </div>
    </li>
  );
}

function Said({ comment: c, who, mine, today, fresh }: { comment: Comment; who: string; mine: boolean; today: string; fresh: boolean }) {
  const { state } = useSaveStatus(`petev:${c.id}`);
  const when = c.day === today ? new Date(c.at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }) : fmtShort(parseISO(c.day));
  return (
    <li data-new={fresh || undefined}>
      <span>
        <b>{who}</b> <small className="t-muted">{when}</small>
      </span>
      <p>{c.text}</p>
      {mine && (
        <Button size="sm" variant="ghost" aria-label={`Remove your comment: ${c.text}`} onClick={() => removeComment(c.id)}>
          Remove
        </Button>
      )}
      {(state === "error" || state === "offline") && <SaveStatus state={state} onRetry={retryAll} />}
    </li>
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
      <TextField label="Your comment" value={text} maxLength={COMMENT_MAX} autoFocus autoComplete="off" enterKeyHint="send" onChange={(e) => setText(e.target.value)} />
      <div className="feed-actions">
        <Button size="sm" variant="primary" type="submit" disabled={!text.trim()}>
          Send
        </Button>
        <Button size="sm" variant="ghost" onClick={onDone}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
