import { useEffect, useRef, useState, type ReactNode } from "react";
import { cx } from "../../cx";
import { Pix } from "../icons";
import { IconButton } from "./Controls";
import type { Volume } from "./Foundations";
import { useSheetDrag } from "../useSheetDrag";

export interface TabItem {
  id: string;
  label: string;
  icon: ReactNode;
  /** The star of the row: a bigger button lifted above the others. One at most. */
  raised?: boolean;
  /** Small dot: something is waiting there. */
  badge?: boolean;
  /** Where it goes, when that isn't `#id`: a tab that holds a few pages opens the one used last. */
  href?: string;
}

export interface TabBarProps {
  items: TabItem[];
  current: string;
  /** `row` (default) is the handheld's button row. `bar` is the compact one that sits inside the shell bar on a wide screen. */
  variant?: "row" | "bar";
  /** Pins the row to the bottom of the screen, above the home bar. It steps aside while the keyboard is open. */
  dock?: boolean;
  hrefOf?: (id: string) => string;
  /** Takes over from the links: for examples and pages without addresses. */
  onPick?: (id: string) => void;
  /** The tab you're already on was tapped again: scroll back to the top. */
  onAgain?: (id: string) => void;
  className?: string;
}

/** The handheld's button row: main navigation. Five tabs at most on a phone, one of them raised. */
export function TabBar({ items, current, variant = "row", dock, hrefOf = (id) => `#${id}`, onPick, onAgain, className }: TabBarProps) {
  // Nothing hops until a tab has been tapped: the bar stands still when the app opens.
  const [live, setLive] = useState(false);
  return (
    <nav className={cx("pk-tabs", variant === "bar" && "pk-tabs--bar", dock && "pk-tabs--dock", live && "is-live", className)} aria-label="Sections">
      {items.map((t) => (
        <a
          key={t.id}
          href={t.href ?? hrefOf(t.id)}
          aria-current={t.id === current ? "page" : undefined}
          className={t.raised ? "pk-tabs__raised" : undefined}
          onClick={(e) => {
            setLive(true);
            if (onPick) {
              e.preventDefault();
              onPick(t.id);
            } else if (t.id === current) onAgain?.(t.id);
          }}
        >
          {t.raised ? <span className="pk-tabs__bump">{t.icon}</span> : t.icon}
          <span>{t.label}</span>
          {t.badge && (
            <i className="pk-tabs__dot">
              <span className="pk-sr">Something new</span>
            </i>
          )}
        </a>
      ))}
    </nav>
  );
}

/** Where you are in a few pages. */
export function StepDots({ step, count }: { step: number; count: number }) {
  return (
    <span className="pk-dots" role="img" aria-label={`Step ${step + 1} of ${count}`}>
      {Array.from({ length: count }, (_, i) => (
        <i key={i} className={i === step ? "is-on" : undefined} />
      ))}
    </span>
  );
}

/** Escape closes, the page behind can't scroll, and focus comes back to where it was. */
function useOverlay(open: boolean, onClose: () => void, first: React.RefObject<HTMLElement | null>) {
  // A new function on every draw must not move the focus out of the field somebody is typing in.
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    if (!open) return;
    const last = document.activeElement as HTMLElement | null;
    first.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close.current();
    document.addEventListener("keydown", onKey);
    const was = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = was;
      if (last && document.contains(last)) last.focus({ preventScroll: true });
    };
  }, [open, first]);
}

/** A phone's keyboard lies over the page: this lifts the sheet above it, and keeps the field you're typing in on screen. */
function useKeyboard(sheet: React.RefObject<HTMLElement | null>, open: boolean) {
  useEffect(() => {
    const view = window.visualViewport;
    if (!open || !view) return;
    const on = () => {
      const el = sheet.current;
      // Pinched in, the smaller view isn't a keyboard.
      const kb = view.scale > 1.01 ? 0 : Math.max(0, Math.round(window.innerHeight - view.height - view.offsetTop));
      el?.style.setProperty("--_kb", `${kb > 80 ? kb : 0}px`);
      if (kb > 80 && el?.contains(document.activeElement)) document.activeElement!.scrollIntoView({ block: "nearest" });
    };
    on();
    view.addEventListener("resize", on);
    view.addEventListener("scroll", on);
    return () => {
      view.removeEventListener("resize", on);
      view.removeEventListener("scroll", on);
    };
  }, [open, sheet]);
}

export interface SheetProps {
  open: boolean;
  onClose: () => void;
  /** Small label above the title. */
  eyebrow?: string;
  title: string;
  /** Extra buttons next to Close. */
  actions?: ReactNode;
  volume?: Volume;
  /** On a wide window: room for a table. A phone always gets the whole width. */
  wide?: boolean;
  /** When this changes, the sheet scrolls back to its top: the next day, another item. */
  resetKey?: string | number;
  children: ReactNode;
}

/**
 * A page that slides over the screen: from the bottom on a phone, from the side on a wide window.
 * On a phone, swiping its top down closes it, so nobody has to reach for the Close button.
 */
export function Sheet({ open, onClose, eyebrow, title, actions, volume, wide, resetKey, children }: SheetProps) {
  const close = useRef<HTMLButtonElement>(null);
  const sheet = useRef<HTMLElement>(null);
  const body = useRef<HTMLDivElement>(null);
  useOverlay(open, onClose, close);
  const drag = useSheetDrag(sheet, onClose);
  useKeyboard(sheet, open);
  useEffect(() => {
    body.current?.scrollTo(0, 0);
  }, [resetKey]);
  if (!open) return null;
  return (
    <>
      <div className="pk-scrim" onClick={onClose} />
      <aside className={cx("pk-sheet pk-screen", wide && "pk-sheet--wide")} role="dialog" aria-modal="true" aria-label={title} data-pk-volume={volume} ref={sheet}>
        <div className="pk-sheet__top" {...drag}>
          <i className="pk-sheet__grab" aria-hidden="true" />
          <div className="pk-sheet__head">
            <div>
              {eyebrow && <span className="pk-label">{eyebrow}</span>}
              <h2 className="pk-sheet__title">{title}</h2>
            </div>
            {actions}
            <IconButton label="Close" onClick={onClose} ref={close}>
              <Pix name="close" />
            </IconButton>
          </div>
        </div>
        <div className="pk-sheet__body" ref={body}>
          {children}
        </div>
      </aside>
    </>
  );
}

export interface DialogProps {
  open: boolean;
  onClose: () => void;
  label: string;
  children: ReactNode;
  footer?: ReactNode;
  /** A stray tap outside doesn't close it: for things to finish or skip on purpose. */
  /** Always the same height, so the buttons stay put while the content changes. The content scrolls by itself. */
  tall?: boolean;
  sticky?: boolean;
  volume?: Volume;
}

/** A short pop-up in the middle of the screen. */
export function Dialog({ open, onClose, label, children, footer, sticky, tall, volume = "loud" }: DialogProps) {
  const close = useRef<HTMLButtonElement>(null);
  useOverlay(open, onClose, close);
  if (!open) return null;
  return (
    <>
      <div className="pk-scrim" style={{ zIndex: "var(--pk-z-dialog)" }} onClick={sticky ? undefined : onClose} />
      <div className={cx("pk-dialog pk-screen", tall && "pk-dialog--tall")} role="dialog" aria-modal="true" aria-label={label} data-pk-volume={volume}>
        <IconButton className="pk-dialog__close" variant="plain" label="Close" onClick={onClose} ref={close}>
          <Pix name="close" />
        </IconButton>
        {children}
        {footer && <div className="pk-dialog__foot">{footer}</div>}
      </div>
    </>
  );
}

/** One line of good news that goes away by itself. The caller decides when. `dock` pins it above the tab bar. */
export function Toast({ icon, children, dock }: { icon?: ReactNode; children: ReactNode; dock?: boolean }) {
  return (
    <div className={cx("pk-toast", dock && "pk-toast--dock")} role="status">
      {icon}
      {children}
    </div>
  );
}
