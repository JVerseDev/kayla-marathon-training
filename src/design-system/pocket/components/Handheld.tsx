import type { ReactNode } from "react";

/** The whole handheld, for before the app is there: starting up, signing in, something wrong. What you read and fill in is on its screen. On a phone it's as big as the phone. */
export function Handheld({ children }: { children: ReactNode }) {
  return (
    <div className="pk-handheld pk-scope">
      <div className="pk-handheld__case">
        <div className="pk-handheld__screen pk-screen">{children}</div>
        <div className="pk-handheld__keys" aria-hidden="true">
          <i className="pk-handheld__pad" />
          <span>
            <i />
            <i />
          </span>
          <span className="pk-handheld__dots">
            <i />
            <i />
            <i />
          </span>
        </div>
      </div>
    </div>
  );
}
