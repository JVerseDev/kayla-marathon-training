import { useEffect, useRef, useState, type ReactNode } from "react";
import { PixelItem } from "../../pixel/PixelSprite";
import { Button } from "./Controls";
import { Dialog, StepDots } from "./Overlays";

export interface TourPage {
  /** A small line over the title: who says it, or what it's about. */
  eyebrow?: ReactNode;
  title: ReactNode;
  /** On the little screen at the top. It fills the width and is cut off at the edges. */
  art?: ReactNode;
  text?: ReactNode;
  /** `icon`: the id of a small picture, or something drawn. */
  points?: Array<{ icon: ReactNode; title: string; text: string }>;
  /** Anything else, under the points. */
  extra?: ReactNode;
  foot?: ReactNode;
}
export interface TourProps {
  label: string;
  pages: TourPage[];
  /** What the last button says. */
  done: string;
  onDone: () => void;
  /** Skip, the ×, and Escape. */
  onClose: () => void;
}

/** A few short pages, one thought each, with Back and Next. The buttons stay where they are from page to page. For the tour, the guides and the developer's notes. */
export function Tour({ label, pages, done, onDone, onClose }: TourProps) {
  const [at, setAt] = useState(0);
  const n = Math.min(at, pages.length - 1);
  const title = useRef<HTMLHeadingElement>(null);
  const body = useRef<HTMLDivElement>(null);
  // Screen readers hear each new page, and a scrolled page starts at the top.
  useEffect(() => {
    if (!at) return;
    body.current?.scrollTo(0, 0);
    title.current?.focus({ preventScroll: true });
  }, [at]);
  const page = pages[n];
  if (!page) return null;
  const many = pages.length > 1;
  const last = n === pages.length - 1;
  return (
    <Dialog
      open
      sticky
      tall={many}
      onClose={onClose}
      label={label}
      volume="calm"
      footer={
        <>
          {many && (
            <Button variant="quiet" onClick={n ? () => setAt(n - 1) : onClose}>
              {n ? "Back" : "Skip"}
            </Button>
          )}
          <Button variant="primary" onClick={last ? onDone : () => setAt(n + 1)}>
            {last ? done : "Next"}
          </Button>
        </>
      }
    >
      <div className="pk-tour" ref={body}>
        <div className="pk-tour__page" key={n}>
          {page.art && <div className="pk-tour__art">{page.art}</div>}
          <header>
            {page.eyebrow && <div className="pk-tour__eyebrow">{page.eyebrow}</div>}
            <h2 ref={title} tabIndex={-1}>
              {page.title}
            </h2>
          </header>
          {page.text && <p>{page.text}</p>}
          {page.points && (
            <ul className="pk-tour__points">
              {page.points.map((p) => (
                <li key={p.title}>
                  <i aria-hidden="true">{typeof p.icon === "string" ? <PixelItem id={p.icon} scale={2} /> : p.icon}</i>
                  <span>
                    <b>{p.title}</b>
                    {p.text}
                  </span>
                </li>
              ))}
            </ul>
          )}
          {page.extra}
          {page.foot && <p className="pk-second">{page.foot}</p>}
        </div>
      </div>
      {many && <StepDots step={n} count={pages.length} />}
    </Dialog>
  );
}
