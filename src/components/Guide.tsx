import { useEffect, useRef, useState, type ReactNode } from "react";
import { Button, Dialog, PixelItem, StepDots } from "../design-system";

export interface GuidePage {
  title: string;
  art?: ReactNode;
  text: ReactNode;
  /** `icon`: the id of a small picture, or something drawn. */
  points?: Array<{ icon: ReactNode; title: string; text: string }>;
  /** Anything else, under the points. */
  extra?: ReactNode;
  foot?: string;
}

/** A few short pages in a pop-up, with Back and Next (the welcome guide, the new egg). */
export function Guide({ label, pages, done, onDone, onClose }: { label: string; pages: GuidePage[]; done: string; onDone: () => void; onClose: () => void }) {
  const [n, setN] = useState(0);
  const title = useRef<HTMLHeadingElement>(null);
  const page = pages[n];
  const last = n === pages.length - 1;
  // Screen readers hear each new page, and a scrolled page starts at the top.
  useEffect(() => {
    if (n) title.current?.focus();
  }, [n]);
  return (
    <Dialog
      open
      sticky
      onClose={onClose}
      label={label}
      footer={
        <>
          {n ? (
            <Button variant="ghost" onClick={() => setN(n - 1)}>
              Back
            </Button>
          ) : (
            <Button variant="ghost" onClick={onClose}>
              Skip
            </Button>
          )}
          <Button variant="primary" onClick={last ? onDone : () => setN(n + 1)}>
            {last ? done : "Next"}
          </Button>
        </>
      }
    >
      <div className="welcome">
        <h2 className="welcome__title" ref={title} tabIndex={-1}>
          {page.title}
        </h2>
        {page.art && <div className="welcome__art">{page.art}</div>}
        <p className="t-secondary">{page.text}</p>
        {page.points && (
          <ul className="welcome__points">
            {page.points.map((p) => (
              <li key={p.title}>
                {typeof p.icon === "string" ? <PixelItem id={p.icon} scale={2} /> : p.icon}
                <span>
                  <b>{p.title}</b>
                  {p.text}
                </span>
              </li>
            ))}
          </ul>
        )}
        {page.extra}
        {page.foot && <p className="t-secondary">{page.foot}</p>}
        <StepDots step={n} count={pages.length} />
      </div>
    </Dialog>
  );
}
