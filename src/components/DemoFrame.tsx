import { useEffect, useState } from "react";
import { DEVICE_EDGE, DEVICE_H, DEVICE_W, DeviceFrame } from "../design-system";
import { loadDemo } from "../state/log";
import { useTheme } from "../state/useTheme";

const FRAME_W = DEVICE_W + DEVICE_EDGE * 2;
const FRAME_H = DEVICE_H + DEVICE_EDGE * 2;
const GUTTER = 32;

/** Scale that fits the whole phone in the window (never larger than life size). */
const fit = () => Math.min(1, (innerHeight - GUTTER * 2) / FRAME_H, (innerWidth - GUTTER * 2) / FRAME_W);

/**
 * Public demo on a desktop/tablet window: the app runs in an iframe inside a drawn iPhone, so visitors
 * see the phone layout. The iframe loads this same page; inside a frame, main.tsx renders the app itself.
 */
export function DemoFrame() {
  const [scale, setScale] = useState(fit);
  useEffect(() => {
    const on = () => setScale(fit());
    addEventListener("resize", on);
    return () => removeEventListener("resize", on);
  }, []);

  // Match the page around the phone to the app's light/dark choice (the iframe saves it to the same localStorage).
  useTheme();
  useEffect(() => {
    const on = (e: StorageEvent) => e.key === "sfm27.demo.v1" && loadDemo();
    addEventListener("storage", on);
    return () => removeEventListener("storage", on);
  }, []);

  const time = new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }).replace(/\s?[AP]M$/i, "");

  return (
    <main className="demo-stage">
      <div className="demo-stage__fit" style={{ width: FRAME_W * scale, height: FRAME_H * scale }}>
        <div className="demo-stage__phone" style={{ transform: `scale(${scale})` }}>
          <DeviceFrame time={time}>
            <iframe src={"./" + location.hash} title="Road to SF demo" />
          </DeviceFrame>
        </div>
      </div>
    </main>
  );
}
