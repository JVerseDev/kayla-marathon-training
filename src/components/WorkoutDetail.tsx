import { CategoryTag, Chip, catColor } from "../design-system/pocket";
import type { CSSProperties, ReactNode } from "react";
import type { PlanDay } from "../data/types";
import { fmtMi } from "../lib/dates";
import { PHASE_NAMES, ZONES, parseCircuit } from "../lib/plan";

/** What to do on one day: the title and miles first, then `children` (the button), then the details. Shared by Today and the day sheet. */
export function WorkoutDetail({ day, heading: H = "h2", children }: { day: PlanDay; heading?: "h2" | "h3"; children?: ReactNode }) {
  // Only strength-style days hold a numbered circuit ("(Zone 1)" in a run would look like one).
  const circuit = day.cat === "pilates" || day.cat === "strength" ? parseCircuit(day.desc) : null;
  return (
    <div className="wk" style={{ "--_dot": catColor(day.cat).dot, "--_soft": catColor(day.cat).soft } as CSSProperties}>
      <div className="wk__top">
        <CategoryTag cat={day.cat} />
        <H>{day.type}</H>
        {day.miles > 0 && (
          <p className="pk-readout">
            {fmtMi(day.miles)} <small>{day.miles === 1 ? "mile" : "miles"}</small>
          </p>
        )}
      </div>
      {children}
      <div className="wk__chips">
        {day.zones.map((z) => (
          <Chip key={z} dot={`var(--pk-z${z})`}>
            Zone {z} · {ZONES[z - 1]?.pace}
          </Chip>
        ))}
        {day.terrain && <Chip>{day.terrain}</Chip>}
        {day.gear && <Chip>{day.gear}</Chip>}
        <Chip dot={`var(--pk-ph${day.phase})`}>
          Phase {day.phase} · {PHASE_NAMES[day.phase]}
        </Chip>
      </div>
      {circuit ? (
        <div className="wk__circuit">
          <p>{circuit.intro}</p>
          <ol>
            {circuit.items.map((it, i) => (
              <li key={i}>{it}</li>
            ))}
          </ol>
        </div>
      ) : (
        <p className="wk__desc">{day.desc}</p>
      )}
      {day.note && (
        <p className="wk__focus">
          <span className="pk-label">Focus</span>
          {day.note}
        </p>
      )}
    </div>
  );
}
