import { useId } from "react";
import type { WeatherKind } from "../lib/weather";

/** Puffy cloud centered near (x, y). One group opacity so overlapping puffs don't darken. */
function Cloud({ x, y, s = 1, dark }: { x: number; y: number; s?: number; dark?: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} fill="var(--muted)" opacity={dark ? 0.62 : 0.38}>
      <circle cx="-14" cy="2" r="11" />
      <circle cx="0" cy="-6" r="15" />
      <circle cx="16" cy="1" r="11" />
      <rect x="-26" y="2" width="52" height="12" rx="6" />
    </g>
  );
}

function Sun() {
  return (
    <>
      <circle cx="168" cy="38" r="20" fill="var(--cat-pilates)" opacity="0.9" />
      <circle cx="168" cy="38" r="28" fill="var(--cat-pilates)" opacity="0.18" />
    </>
  );
}

function Moon({ id }: { id: string }) {
  return (
    <>
      <mask id={id}>
        <rect width="220" height="130" fill="white" />
        <circle cx="177" cy="31" r="15" fill="black" />
      </mask>
      <circle cx="168" cy="38" r="17" fill="var(--cat-pilates)" opacity="0.85" mask={`url(#${id})`} />
      {[
        [118, 18],
        [200, 70],
        [92, 40],
      ].map(([cx, cy]) => (
        <circle key={cx} cx={cx} cy={cy} r="1.6" fill="var(--muted)" />
      ))}
    </>
  );
}

/**
 * Original illustration: a suspension bridge over the bay. The sky follows the weather
 * (sun / moon, clouds, rain, storm, snow, thick fog); with no `weather` it shows a sunny morning.
 * Decorative only — the greeting text says the conditions.
 */
export function BridgeArt({ className, weather = "clear", night = false }: { className?: string; weather?: WeatherKind; night?: boolean }) {
  const moonId = "moon" + useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const light = night ? <Moon id={moonId} /> : <Sun />;
  return (
    <svg className={className} viewBox="0 0 220 130" aria-hidden="true" data-weather={weather}>
      {/* sky */}
      {(weather === "clear" || weather === "partly") && light}
      {weather === "partly" && <Cloud x={190} y={56} s={0.8} />}
      {weather === "cloudy" && (
        <>
          <Cloud x={104} y={26} s={0.7} />
          <Cloud x={170} y={36} />
        </>
      )}
      {(weather === "rain" || weather === "storm" || weather === "snow") && <Cloud x={188} y={30} s={1.1} dark={weather === "storm"} />}
      {weather === "rain" &&
        [172, 184, 196, 208].map((x, i) => (
          <line key={x} x1={x} y1={50 + (i % 2) * 6} x2={x - 5} y2={64 + (i % 2) * 6} stroke="var(--accent)" strokeWidth="2.5" strokeLinecap="round" />
        ))}
      {weather === "storm" && <path d="M190 44 l-9 15 h8 l-5 13 l14 -18 h-8 l5 -10 z" fill="var(--cat-pilates)" />}
      {weather === "snow" &&
        [
          [172, 54],
          [186, 62],
          [200, 52],
          [210, 64],
          [178, 72],
          [198, 74],
        ].map(([cx, cy]) => <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="2.6" fill="var(--accent-soft)" stroke="var(--accent)" strokeWidth="1.2" />)}

      {/* towers */}
      <rect x="52" y="22" width="10" height="92" rx="3" fill="var(--cat-race)" />
      <rect x="148" y="22" width="10" height="92" rx="3" fill="var(--cat-race)" />
      <rect x="49" y="40" width="16" height="5" rx="2" fill="var(--cat-race)" />
      <rect x="145" y="40" width="16" height="5" rx="2" fill="var(--cat-race)" />
      {/* cables */}
      <path d="M0 50 Q 30 78 57 26 Q 105 96 153 26 Q 180 78 220 50" fill="none" stroke="var(--cat-race)" strokeWidth="3" strokeLinecap="round" />
      {[72, 86, 100, 114, 128].map((x) => (
        <line key={x} x1={x} x2={x} y1={x < 105 ? 40 + (x - 57) * 0.75 : 40 + (153 - x) * 0.75} y2="86" stroke="var(--cat-race)" strokeWidth="1.5" opacity="0.6" />
      ))}
      {/* deck */}
      <rect x="0" y="84" width="220" height="7" rx="3" fill="var(--cat-race)" />
      {/* water */}
      <path d="M0 112 q 14 -6 28 0 t 28 0 t 28 0 t 28 0 t 28 0 t 28 0 t 28 0 t 28 0" fill="none" stroke="var(--accent)" strokeWidth="3" strokeLinecap="round" opacity="0.7" />
      {/* fog: always a low layer; foggy days roll it up over the towers */}
      {weather === "fog" && (
        <>
          <g fill="var(--muted)" opacity="0.4">
            <ellipse cx="70" cy="60" rx="72" ry="12" />
            <ellipse cx="172" cy="72" rx="64" ry="11" />
            <ellipse cx="124" cy="34" rx="60" ry="10" />
          </g>
        </>
      )}
      <ellipse cx="40" cy="100" rx="46" ry="12" fill="var(--surface)" opacity="0.85" />
      <ellipse cx="120" cy="104" rx="54" ry="11" fill="var(--surface)" opacity="0.75" />
      <ellipse cx="196" cy="98" rx="40" ry="10" fill="var(--surface)" opacity="0.8" />
    </svg>
  );
}
