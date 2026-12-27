import { useRef, type PointerEvent as ReactPointerEvent, type RefObject } from "react";

/** Far enough, or fast enough, and the sheet closes. Otherwise it springs back. */
const FAR = 96;
const FAST = 0.6; // pixels per millisecond

/**
 * Swipe a bottom sheet down to close it. Put the returned props on the sheet's top (handle and heading), never on the part that scrolls.
 * Touch and pen only, and only while the sheet sits at the bottom of the screen: on a wide window it's a side panel.
 */
export function useSheetDrag(sheet: RefObject<HTMLElement | null>, onClose: () => void) {
  const drag = useRef<{ y: number; t: number; dy: number } | null>(null);

  const onPointerDown = (e: ReactPointerEvent<HTMLElement>) => {
    const el = sheet.current;
    if (!el || e.pointerType === "mouse" || (e.target as HTMLElement).closest("button, a, input, select, textarea")) return;
    // A side panel has no room under it to go to.
    if (window.innerHeight - el.getBoundingClientRect().bottom > 1 || el.getBoundingClientRect().top < 1) return;
    drag.current = { y: e.clientY, t: e.timeStamp, dy: 0 };
    el.style.transition = "none";

    const move = (ev: PointerEvent) => {
      if (!drag.current) return;
      drag.current.dy = Math.max(0, ev.clientY - drag.current.y);
      el.style.transform = `translateY(${drag.current.dy}px)`;
    };
    const end = (ev: PointerEvent) => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", end);
      window.removeEventListener("pointercancel", end);
      const d = drag.current;
      drag.current = null;
      if (!d) return;
      const speed = d.dy / Math.max(1, ev.timeStamp - d.t);
      const close = ev.type === "pointerup" && (d.dy > FAR || (d.dy > 24 && speed > FAST));
      el.style.transition = "transform var(--pk-t-move) var(--pk-ease)";
      el.style.transform = close ? "translateY(100%)" : "";
      if (!close) return;
      // It leaves the way it came, then really closes. The timer is for when no transition runs (reduced motion).
      let done = false;
      const finish = () => {
        if (done) return;
        done = true;
        onClose();
      };
      el.addEventListener("transitionend", finish, { once: true });
      window.setTimeout(finish, 320);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", end);
    window.addEventListener("pointercancel", end);
  };

  return { onPointerDown, style: { touchAction: "none" as const } };
}
