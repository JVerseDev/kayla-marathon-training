import { type ReactNode } from "react";
import { createStore } from "../state/store";
import type { PetLook } from "../design-system";
import type { Volume } from "../design-system/pocket";

/* Small pieces every part of the guide shares. */

/** The pet used in every example. */
export const PAL: PetLook = { species: "capybara", stage: "junior" };
export const WHO = { species: PAL.species, stage: PAL.stage };

export function Section({ id, title, lede, children }: { id: string; title: string; lede?: ReactNode; children: ReactNode }) {
  return (
    <section className="dg-section" id={id}>
      <header>
        <h2>{title}</h2>
        {lede && <p>{lede}</p>}
      </header>
      {children}
    </section>
  );
}

/** One example: its name, the thing itself, and the rule for using it. */
export function Demo({ name, rule, volume, children }: { name: string; rule?: ReactNode; volume?: Volume; children: ReactNode }) {
  return (
    <div className="dg-demo">
      <h4>{name}</h4>
      <div className="dg-demo__stage" data-pk-volume={volume}>
        {children}
      </div>
      {rule && <p>{rule}</p>}
    </div>
  );
}

/* "Copied" note: one for the whole guide. */
const copied = createStore("");
let timer = 0;
export const useCopied = () => copied.use();
export function copy(text: string) {
  navigator.clipboard?.writeText(text).catch(() => {});
  copied.set(text);
  window.clearTimeout(timer);
  timer = window.setTimeout(() => copied.set(""), 1400);
}
