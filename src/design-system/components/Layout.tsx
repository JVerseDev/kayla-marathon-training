import { useEffect, useRef, type ReactNode } from "react";
import { Icon } from "../icons";
import { IconButton } from "./Button";

export function Accordion({ title, subtitle, defaultOpen, children, id }: { title: ReactNode; subtitle?: ReactNode; defaultOpen?: boolean; children: ReactNode; id?: string }) {
  return (
    <details className="ds-acc" open={defaultOpen} id={id}>
      <summary>
        <span className="ds-acc__title">
          <b>{title}</b>
          {subtitle && <span>{subtitle}</span>}
        </span>
        <span className="ds-acc__chev">
          <Icon.Chevron />
        </span>
      </summary>
      <div className="ds-acc__body">{children}</div>
    </details>
  );
}

export interface SheetProps {
  open: boolean;
  onClose: () => void;
  eyebrow: ReactNode;
  /** Extra header buttons (e.g. prev/next) placed before Close. */
  actions?: ReactNode;
  children: ReactNode;
  label: string;
}

/** Side sheet on desktop, bottom sheet under 760px. Escape and scrim close it. */
export function Sheet({ open, onClose, eyebrow, actions, children, label }: SheetProps) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const last = document.activeElement as HTMLElement | null;
    closeRef.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
      if (last && document.contains(last)) last.focus({ preventScroll: true });
    };
  }, [open, onClose]);
  useEffect(() => {
    bodyRef.current?.scrollTo(0, 0);
  }, [eyebrow]);
  if (!open) return null;
  return (
    <>
      <div className="ds-scrim" onClick={onClose} />
      <aside className="ds-sheet" role="dialog" aria-modal="true" aria-label={label}>
        <div className="ds-sheet__grab" />
        <div className="ds-sheet__top">
          <span className="t-eyebrow">{eyebrow}</span>
          {actions}
          <IconButton label="Close" onClick={onClose} ref={closeRef}>
            <Icon.Close />
          </IconButton>
        </div>
        <div className="ds-sheet__body" ref={bodyRef}>
          {children}
        </div>
      </aside>
    </>
  );
}

export interface TabItem {
  id: string;
  label: string;
  icon: ReactNode;
  /** The star of the bar: a round button lifted above the others on phones. */
  raised?: boolean;
  /** Small dot: something is waiting there. */
  badge?: boolean;
}

/** Top pill nav on desktop; floating bottom bar on phones. Uses hash links. */
export function TabBar({ items, current }: { items: TabItem[]; current: string }) {
  return (
    <nav className="ds-tabs" aria-label="Sections">
      {items.map((t) => (
        <a key={t.id} href={`#${t.id}`} aria-current={t.id === current ? "page" : undefined} className={t.raised ? "ds-tabs__raised" : undefined}>
          {t.raised ? <span className="ds-tabs__bump">{t.icon}</span> : t.icon}
          <span className="ds-tabs__label">{t.label}</span>
          {t.badge && (
            <i className="ds-tabs__dot">
              <span className="sr-only">Something new</span>
            </i>
          )}
        </a>
      ))}
    </nav>
  );
}

export interface DialogProps {
  open: boolean;
  onClose: () => void;
  /** Accessible name for the dialog. */
  label: string;
  children: ReactNode;
  /** Footer actions, right-aligned (stacked full-width on phones). */
  footer?: ReactNode;
  /** A stray tap outside doesn't close it: for content people should finish or skip on purpose. */
  sticky?: boolean;
}

/** Where you are in a few steps. */
export function StepDots({ step, count }: { step: number; count: number }) {
  return (
    <span className="ds-dots" role="img" aria-label={`Step ${step + 1} of ${count}`}>
      {Array.from({ length: count }, (_, i) => (
        <i key={i} className={i === step ? "is-on" : undefined} />
      ))}
    </span>
  );
}

/** Centered pop-up for short, one-off messages. Escape, scrim and Close dismiss it. */
export function Dialog({ open, onClose, label, children, footer, sticky }: DialogProps) {
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const last = document.activeElement as HTMLElement | null;
    closeRef.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
      if (last && document.contains(last)) last.focus({ preventScroll: true });
    };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <>
      <div className="ds-scrim" onClick={sticky ? undefined : onClose} />
      <div className="ds-dialog" role="dialog" aria-modal="true" aria-label={label}>
        <IconButton className="ds-dialog__close" label="Close" plain onClick={onClose} ref={closeRef}>
          <Icon.Close />
        </IconButton>
        <div className="ds-dialog__body">{children}</div>
        {footer && <div className="ds-dialog__foot">{footer}</div>}
      </div>
    </>
  );
}
