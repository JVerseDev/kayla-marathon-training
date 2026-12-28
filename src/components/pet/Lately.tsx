import { useMemo, useState, type ReactNode } from "react";
import { PixelItem } from "../../design-system";
import { Button, IconButton, Panel, Pix } from "../../design-system/pocket";
import { addDays, fmtDate, iso, parseISO } from "../../lib/dates";
import { historyOf, type Moment } from "../../lib/history";
import type { PetRow, World } from "../../lib/pet";
import { myId } from "../../state/pet";
import { useLeave } from "./GuestBook";

/* What you two did with the pet: the newest few on its page, and all of it on a page of its own. */

/** Lines on the pet's page. */
const FEW = 7;
/** Days on the full page at first, and with every "Show earlier days". */
const DAYS = 14;

function ago(ms: number) {
  const m = Math.round(ms / 60000);
  if (m < 2) return "just now";
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} hr ago`;
  const d = Math.round(h / 24);
  return d === 1 ? "yesterday" : `${d} days ago`;
}

function Lines({ rows, when }: { rows: Moment[]; when: (at: Date) => ReactNode }) {
  return (
    <ul className="petpage__lately">
      {rows.map((x) => (
        <li key={x.id}>
          <PixelItem id={x.icon} scale={1} />
          <span>{x.text}</span>
          <small>{when(new Date(x.at))}</small>
        </li>
      ))}
    </ul>
  );
}

/** On the pet's page: the last few things, and the way to the rest. */
export function Lately({ world, past, now, onAll }: { world: World; past: PetRow[]; now: number; onAll: () => void }) {
  const me = myId()!;
  const rows = useMemo(() => historyOf(world, [], me).slice(0, FEW), [world, me]);
  const before = useMemo(() => !rows.length && historyOf(world, past, me).length > 0, [rows, world, past, me]);
  if (!rows.length && !before) return null;
  return (
    <Panel title="Lately">
      {rows.length ? <Lines rows={rows} when={(at) => ago(now - at.getTime())} /> : <p className="petpage__note">Nothing yet with this one. Your pets from before are in the full history.</p>}
      <Button block onClick={onAll}>
        See the full history
      </Button>
    </Panel>
  );
}

/** A page of the Pet tab: everything, by day, back to the first egg. `onLeave`: the Pet tab was tapped, straight to the room. */
export function History({ world, past, today, onBack, onLeave }: { world: World; past: PetRow[]; today: string; onBack: () => void; onLeave: () => void }) {
  const me = myId()!;
  const [shown, setShown] = useState(DAYS);
  useLeave(onLeave);
  const days = useMemo(() => {
    const m = new Map<string, Moment[]>();
    historyOf(world, past, me).forEach((x) => {
      const list = m.get(x.day);
      if (list) list.push(x);
      else m.set(x.day, [x]);
    });
    return [...m];
  }, [world, past, me]);
  const yesterday = iso(addDays(parseISO(today), -1));
  return (
    <div className="home__main leaf">
      <div className="shop__top">
        <IconButton label="Back to the pet's page" onClick={onBack}>
          <Pix name="prev" />
        </IconButton>
        <h1>Lately</h1>
      </div>
      <div className="leaf__page history">
        {days.slice(0, shown).map(([day, rows]) => (
          <section key={day}>
            <h2 className="pk-label">{day === today ? "Today" : day === yesterday ? "Yesterday" : fmtDate(parseISO(day))}</h2>
            <Panel size="sm" as="div">
              <Lines rows={rows} when={(at) => at.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })} />
            </Panel>
          </section>
        ))}
        {days.length > shown && (
          <Button block onClick={() => setShown(shown + DAYS)}>
            Show earlier days
          </Button>
        )}
      </div>
    </div>
  );
}
