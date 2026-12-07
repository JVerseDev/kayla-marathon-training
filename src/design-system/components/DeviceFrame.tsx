import type { ReactNode } from "react";
import { cx } from "./cx";

/** Screen size of the drawn phone, in CSS px (an iPhone Pro: 402 × 874). */
export const DEVICE_W = 402;
export const DEVICE_H = 874;
/** Bezel + rim on each side, so the whole frame is DEVICE_W + 2 × DEVICE_EDGE wide. */
export const DEVICE_EDGE = 14;

/**
 * A drawn iPhone Pro (titanium rim, black bezel, Dynamic Island, side buttons, status bar, home bar)
 * around `children`, which fill the screen below the status bar. Purely decorative chrome — the
 * screen content is whatever you pass (the public demo passes an iframe of the app).
 */
export function DeviceFrame({ children, time = "9:41", className }: { children: ReactNode; time?: string; className?: string }) {
  return (
    <div className={cx("ds-device", className)}>
      <span className="ds-device__btn ds-device__btn--action" aria-hidden />
      <span className="ds-device__btn ds-device__btn--vol-up" aria-hidden />
      <span className="ds-device__btn ds-device__btn--vol-down" aria-hidden />
      <span className="ds-device__btn ds-device__btn--power" aria-hidden />
      <span className="ds-device__btn ds-device__btn--camera" aria-hidden />
      <div className="ds-device__screen">
        <div className="ds-device__status" aria-hidden>
          <span className="ds-device__time">{time}</span>
          <span className="ds-device__island" />
          <span className="ds-device__icons">
            <svg viewBox="0 0 18 12" width="18" height="12">
              <rect x="0" y="8" width="3" height="4" rx="1" />
              <rect x="5" y="5.5" width="3" height="6.5" rx="1" />
              <rect x="10" y="3" width="3" height="9" rx="1" />
              <rect x="15" y="0" width="3" height="12" rx="1" />
            </svg>
            <svg viewBox="0 0 16 12" width="16" height="12">
              <path d="M8 2.2c2.4 0 4.6.9 6.3 2.5l1.2-1.2A10.6 10.6 0 0 0 8 .5 10.6 10.6 0 0 0 .5 3.5l1.2 1.2A9 9 0 0 1 8 2.2Zm0 3.4c1.5 0 2.9.6 4 1.5l1.2-1.2A7.4 7.4 0 0 0 8 3.9a7.4 7.4 0 0 0-5.2 2l1.2 1.2c1.1-.9 2.5-1.5 4-1.5Zm0 3.4c.7 0 1.3.2 1.7.6L8 11.5 6.3 9.6c.4-.4 1-.6 1.7-.6Z" />
            </svg>
            <svg viewBox="0 0 27 13" width="27" height="13">
              <rect x="0.5" y="0.5" width="23" height="12" rx="3.5" fill="none" stroke="currentColor" strokeOpacity="0.4" />
              <rect x="2" y="2" width="20" height="9" rx="2" />
              <path d="M25 4.5v4a2 2 0 0 0 0-4Z" fillOpacity="0.4" />
            </svg>
          </span>
        </div>
        <div className="ds-device__content">{children}</div>
        <span className="ds-device__home" aria-hidden />
      </div>
    </div>
  );
}
