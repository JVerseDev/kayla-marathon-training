import { useEffect, useState } from "react";
import { Button, Dialog } from "../design-system";
import { UPDATES, type Update } from "../data/updates";
import { fmtDate, parseISO } from "../lib/dates";
import { markUpdatesSeen, useSeenUpdates } from "../state/seenUpdates";
import { useApp } from "./AppContext";
import developer from "../assets/developer.jpg";

/** One developer note: capybara dev avatar, date, title and a few plain bullets. Used in the pop-up and the Kayla tab log. */
export function UpdateNote({ update, as: Heading = "h3" }: { update: Update; as?: "h2" | "h3" }) {
  return (
    <article className="devnote">
      <div className="devnote__head">
        <img className="devnote__avatar" src={developer} alt="" width={48} height={48} />
        <span>
          <span className="t-eyebrow">From Babe, the Developer</span>
          <small>{fmtDate(parseISO(update.date), true)}</small>
        </span>
      </div>
      <Heading className="devnote__title">Bloop! {update.title}</Heading>
      <ul className="devnote__list">
        {update.points.map((p) => (
          <li key={p}>{p}</li>
        ))}
      </ul>
    </article>
  );
}

/**
 * Shows developer notes Kayla hasn't read yet, once. Closing it any way (Got it, ×, Escape, tapping outside)
 * (or going through the welcome guide, `hold`, which covers the pet) records them as seen on this device (state/seenUpdates.ts), so it doesn't come back here; the full log stays in the Kayla tab.
 */
export function UpdatesDialog({ route, hold }: { route: string; hold: boolean }) {
  const updatesSeen = useSeenUpdates();
  const { sheetOpen } = useApp();
  const unseen = UPDATES.filter((u) => !updatesSeen.includes(u.id));
  // Wait a beat after the app appears, and stay out of the way of the day sheet, the Garden celebration and the pet's scenes.
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const t = window.setTimeout(() => setReady(true), 700);
    return () => window.clearTimeout(t);
  }, []);
  const open = ready && !hold && unseen.length > 0 && !sheetOpen && route !== "garden" && route !== "pet";
  const dismiss = () => markUpdatesSeen(unseen.map((u) => u.id));

  return (
    <Dialog
      open={open}
      onClose={dismiss}
      label="Updates from Babe, the Developer"
      footer={
        <Button variant="primary" onClick={dismiss}>
          Got it
        </Button>
      }
    >
      {unseen.map((u) => (
        <UpdateNote key={u.id} update={u} as="h2" />
      ))}
      <p className="t-muted devnote__foot">You can find these again anytime in the Kayla tab.</p>
    </Dialog>
  );
}
