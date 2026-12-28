import { useEffect, useRef, type ReactNode } from "react";
import { KeyValue, LockerCard, Panel, Readout, Sheet, type PixName } from "../design-system/pocket";
import { SHOW_UPDATES, UPDATES } from "../data/updates";
import { diffDays, fmtShort, parseISO } from "../lib/dates";
import { DEMO } from "../lib/mode";
import { PLAN, RACE_DATE } from "../lib/plan";
import { useApp } from "./AppContext";
import { BirthdayDates, birthdaySummary } from "./Birthdays";
import { UpdateNote } from "./UpdatesDialog";
import { Account, Backup } from "./You";
import { usePet } from "../state/pet";

export interface Topic {
  /** Its own address: `#kayla/fuel`. */
  id: string;
  icon: PixName;
  title: string;
  /** One line on the card. */
  sub: string;
  /** Rows of a table: more room on a wide window. */
  wide?: boolean;
  body: () => ReactNode;
}

/** The athlete's tab: the race on top, the playbook as cards, then what's yours. Every card opens as a sheet with its own address. */
export function Locker({ race, last, playbook }: { race: string; last: { v: string; p: string }; playbook: Topic[] }) {
  const { today, topic } = useApp();
  const pet = usePet();
  const left = diffDays(RACE_DATE, today);
  const you: Topic[] = [
    ...(DEMO ? [] : [{ id: "account", icon: "key", title: "Account", sub: "Sign-in & sync", body: () => <Account /> } satisfies Topic]),
    { id: "birthdays", icon: "cake", title: "Birthdays", sub: birthdaySummary(pet), body: () => <BirthdayDates /> },
    ...(SHOW_UPDATES && !DEMO && PLAN.devNotes
      ? [
          {
            id: "updates",
            icon: "note",
            title: "Notes from Babe",
            sub: `${UPDATES.length} note${UPDATES.length === 1 ? "" : "s"} · latest ${fmtShort(parseISO(UPDATES[0].date))}`,
            body: () => (
              <div className="devlog">
                {UPDATES.map((u) => (
                  <UpdateNote key={u.id} update={u} />
                ))}
              </div>
            ),
          } satisfies Topic,
        ]
      : []),
    { id: "backup", icon: "save", title: "Backup & restore", sub: "Keep a copy of your progress", body: () => <Backup /> },
  ];
  const open = [...playbook, ...you].find((t) => t.id === topic);
  const close = useCloseTopic();
  const href = (t: Topic) => `#${PLAN.tab}/${t.id}`;

  return (
    <div className="locker">
      <Panel variant="tint" className="locker__race">
        <span className="pk-label">Your race</span>
        <h2>{race}</h2>
        <Readout value={left > 0 ? left : left ? "Done" : "Today"} unit={left > 1 ? "days to go" : left === 1 ? "day to go" : undefined} />
        <KeyValue
          items={[
            { k: "Goal", v: PLAN.finishTarget, p: PLAN.raceText },
            { k: "Last result", v: last.v, p: last.p },
          ]}
        />
      </Panel>
      <section>
        <h2 className="locker__title">{PLAN.athlete}'s playbook</h2>
        <div className="locker__cards">
          {playbook.map((t) => (
            <LockerCard key={t.id} icon={t.icon} title={t.title} sub={t.sub} href={href(t)} />
          ))}
        </div>
      </section>
      <section>
        <h2 className="locker__title">You</h2>
        <div className="locker__rows">
          {you.map((t) => (
            <LockerCard key={t.id} variant="row" icon={t.icon} title={t.title} sub={t.sub} href={href(t)} />
          ))}
        </div>
      </section>
      <Sheet open={!!open} onClose={close} eyebrow={open && you.includes(open) ? "You" : `${PLAN.athlete}'s playbook`} title={open?.title ?? ""} wide={open?.wide} resetKey={open?.id}>
        <div className="topic">{open?.body()}</div>
      </Sheet>
    </div>
  );
}

/** Closing goes back to the page before, so the phone's Back button never opens it again. Opened by its address, there's nothing to go back to. */
function useCloseTopic() {
  const { topic } = useApp();
  const from = useRef(topic);
  const pushed = useRef(false);
  useEffect(() => {
    pushed.current = !!topic && !from.current;
    from.current = topic;
  }, [topic]);
  return () => {
    if (pushed.current) return history.back();
    history.replaceState(null, "", `#${PLAN.tab}`);
    window.dispatchEvent(new HashChangeEvent("hashchange"));
  };
}

/** A small heading inside a topic. */
export const Sub = ({ children }: { children: ReactNode }) => <h3 className="topic__sub">{children}</h3>;
/** A pace zone's name behind its color. */
export const ZoneName = ({ n, name }: { n: number; name: string }) => (
  <span className="zone">
    <i style={{ background: `var(--pk-z${n})` }} />Z{n} {name}
  </span>
);
