import { Tour } from "../design-system/pocket";
import { UPDATES, type Update } from "../data/updates";
import { fmtDate, parseISO } from "../lib/dates";
import { PLAN } from "../lib/plan";
import { spendPopup, usePopupSpent, useSettled } from "../state/firstOpen";
import { markUpdatesSeen, useSeenUpdates } from "../state/seenUpdates";
import { useApp } from "./AppContext";
import developer from "../assets/developer.jpg";

const From = ({ update }: { update: Update }) => (
  <span className="devnote__from">
    <img src={developer} alt="" width={44} height={44} />
    <span>
      <span className="pk-label">From Babe, the Developer</span>
      <small>{fmtDate(parseISO(update.date), true)}</small>
    </span>
  </span>
);
const Points = ({ update }: { update: Update }) => (
  <ul className="devnote__list">
    {update.points.map((p) => (
      <li key={p}>{p}</li>
    ))}
  </ul>
);

/** One developer note, as it stays listed in the Locker: who it's from, the date, a title and a few plain lines. */
export function UpdateNote({ update }: { update: Update }) {
  return (
    <article className="devnote">
      <From update={update} />
      <h3>Bloop! {update.title}</h3>
      <Points update={update} />
    </article>
  );
}

/**
 * Developer notes Kayla hasn't read yet, once on each device, one to a page and oldest first. Closing it any way marks them
 * as seen (`state/seenUpdates.ts`). `hold`: the birthday party, the welcome guide or the tour goes first.
 */
export function UpdatesDialog({ route, hold }: { route: string; hold: boolean }) {
  const updatesSeen = useSeenUpdates();
  const { sheetOpen } = useApp();
  const settled = useSettled();
  const spent = usePopupSpent();
  const unseen = UPDATES.filter((u) => !updatesSeen.includes(u.id)).reverse();
  // Out of the way of the Garden's celebration and the pet's scenes.
  if (!settled || hold || spent || !unseen.length || sheetOpen || route === "garden" || route === "pet") return null;
  const dismiss = () => {
    markUpdatesSeen(unseen.map((u) => u.id));
    spendPopup();
  };
  return (
    <Tour
      label="Notes from Babe, the Developer"
      done="Got it"
      onDone={dismiss}
      onClose={dismiss}
      pages={unseen.map((u) => ({ eyebrow: <From update={u} />, title: `Bloop! ${u.title}`, extra: <Points update={u} />, foot: `It stays in the ${PLAN.athlete} tab, under Notes from Babe.` }))}
    />
  );
}
