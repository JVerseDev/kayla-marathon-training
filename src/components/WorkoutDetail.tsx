import { CategoryTag, Chip, Icon, ZONE_COLOR } from "../design-system";
import type { PlanDay } from "../data/types";
import { fmtMi } from "../lib/dates";
import { PHASE_NAMES, ZONES, parseCircuit } from "../lib/plan";
import { PHASE_COLOR } from "../design-system";

/** Title, miles, chips, description and coach note for one day. Shared by Today and the sheet. */
export function WorkoutDetail({ day, size = "hero" }: { day: PlanDay; size?: "hero" | "sheet" }) {
  // Only strength-style days hold a numbered circuit ("(Zone 1)" in a run would look like one).
  const circuit = day.cat === "pilates" || day.cat === "strength" ? parseCircuit(day.desc) : null;
  return (
    <div className={`workout workout--${size}`}>
      <div className="workout__tags">
        <CategoryTag cat={day.cat} />
        <Chip dot={PHASE_COLOR[day.phase]}>
          Phase {day.phase} · {PHASE_NAMES[day.phase]}
        </Chip>
      </div>
      <h1 className="workout__title">{day.type}</h1>
      {day.miles > 0 && (
        <div className="workout__miles">
          <span className="n">{fmtMi(day.miles)}</span>
          <span className="u">miles</span>
        </div>
      )}
      <div className="chips">
        {day.zones.map((z) => (
          <Chip key={z} dot={ZONE_COLOR[z]}>
            Zone {z} · {ZONES[z - 1]?.pace}
          </Chip>
        ))}
        {day.terrain && (
          <Chip>
            <Icon.Mountain style={{ width: 14, height: 14 }} />
            {day.terrain}
          </Chip>
        )}
        {day.gear && <Chip>{day.gear}</Chip>}
      </div>
      {circuit ? (
        <div className="workout__circuit">
          <p className="workout__desc">{circuit.intro}</p>
          <ol>
            {circuit.items.map((it, i) => (
              <li key={i}>{it}</li>
            ))}
          </ol>
        </div>
      ) : (
        <p className="workout__desc">{day.desc}</p>
      )}
      {day.note && (
        <div className="coach">
          <span className="t-eyebrow">Focus</span>
          <span>{day.note}</span>
        </div>
      )}
    </div>
  );
}
