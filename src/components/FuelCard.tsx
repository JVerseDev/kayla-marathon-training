import { Card, Icon } from "../design-system";
import type { PlanDay } from "../data/types";
import { fuel } from "../lib/fuel";

export function FuelCard({ day, flat }: { day: PlanDay; flat?: boolean }) {
  const f = fuel(day);
  return (
    <Card variant={flat ? "tint" : "raised"} size="lg">
      <div className="card-title">
        <span className="icon-bubble" style={{ background: "var(--cat-pilates-soft)", color: "var(--cat-pilates-ink)" }}>
          <Icon.Fuel />
        </span>
        <div>
          <span className="t-eyebrow">Fuel</span>
          <h3>{f.title}</h3>
        </div>
      </div>
      <p className="fuel-macros">{f.macros}</p>
      <ul className="fuel-list">
        {f.items.map((x, i) => (
          <li key={i}>{x}</li>
        ))}
      </ul>
    </Card>
  );
}
