import { PixelItem } from "../design-system";
import { Fold } from "../design-system/pocket";
import type { PlanDay } from "../data/types";
import { fuel } from "../lib/fuel";

/** What to eat for this day: one line that opens. */
export function FuelCard({ day }: { day: PlanDay }) {
  const f = fuel(day);
  return (
    <Fold label="Fuel" title={f.title} icon={<PixelItem id="banana" scale={2} />}>
      <p className="fuel__macros">{f.macros}</p>
      <ul className="fuel__list">
        {f.items.map((x, i) => (
          <li key={i}>{x}</li>
        ))}
      </ul>
    </Fold>
  );
}
