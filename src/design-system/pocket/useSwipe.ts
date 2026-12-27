import { useRef, type MouseEvent, type PointerEvent } from "react";

/** How far a finger goes sideways before it counts, in screen pixels. */
const SWIPE = 56;
/** Next to the edge of the screen a swipe belongs to the phone: back and forward. */
const EDGE = 24;

/**
 * A finger's swipe sideways, for pages that lie beside each other: `1` for the next one, `-1` for the one before. Put the
 * handlers on the box and `touch-action: pan-y` in its styles. Scrolling still scrolls, and a swipe that ends on a button
 * isn't a tap on it. There's always a button that does the same: a swipe is only the shortcut.
 */
export function useSwipe(onGo?: (dir: 1 | -1) => void) {
  const start = useRef<{ x: number; y: number } | null>(null);
  const swiped = useRef(false);
  return {
    onPointerDown: (e: PointerEvent) => {
      swiped.current = false;
      start.current = !onGo || e.pointerType === "mouse" || !e.isPrimary || e.clientX < EDGE || e.clientX > window.innerWidth - EDGE ? null : { x: e.clientX, y: e.clientY };
    },
    // Scrolling up or down makes the browser cancel this pointer, so only sideways moves get here.
    onPointerCancel: () => void (start.current = null),
    onPointerUp: (e: PointerEvent) => {
      const s = start.current;
      start.current = null;
      if (!s || !onGo) return;
      const dx = e.clientX - s.x;
      if (Math.abs(dx) < SWIPE || Math.abs(dx) < Math.abs(e.clientY - s.y) * 1.5) return;
      swiped.current = true;
      onGo(dx < 0 ? 1 : -1);
    },
    onClickCapture: (e: MouseEvent) => {
      if (!swiped.current) return;
      swiped.current = false;
      e.stopPropagation();
      e.preventDefault();
    },
  };
}
