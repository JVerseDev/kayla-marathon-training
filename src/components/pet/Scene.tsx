import { useEffect, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { cx } from "../../design-system";

/** A full-screen scene: locks scrolling, holds focus, Escape closes it once `canClose`. */
export function Scene({ label, canClose, onClose, className, children }: { label: string; canClose: boolean; onClose: () => void; className?: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const last = document.activeElement as HTMLElement | null;
    ref.current?.focus({ preventScroll: true });
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
      if (last && document.contains(last)) last.focus({ preventScroll: true });
    };
  }, []);
  useEffect(() => {
    const on = (e: KeyboardEvent) => e.key === "Escape" && canClose && onClose();
    document.addEventListener("keydown", on);
    return () => document.removeEventListener("keydown", on);
  }, [canClose, onClose]);
  return createPortal(
    <div className={cx("pk-screen", className)} role="dialog" aria-modal="true" aria-label={label} tabIndex={-1} ref={ref} data-pk-volume="loud">
      {children}
    </div>,
    document.body,
  );
}
