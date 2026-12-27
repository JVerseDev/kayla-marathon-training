import type { ReactNode } from "react";
import { cx } from "../cx";

/**
 * Hand-drawn doodle flowers: black ink outlines over a slightly offset pastel fill,
 * like a sketchbook page. 48×48 grid, stem rooted at the bottom.
 */
export type Species = "buttercup" | "rose" | "tulip" | "sprig" | "daisy" | "star";
export type BloomState = "empty" | "today" | "seed" | "sprout" | "bloom" | "rainbow" | "rest" | "clover";

export interface FlowerProps {
  species: Species;
  state: BloomState;
  /** Rendered size in px (square). */
  size?: number;
  /** Play the grow/pop animation (e.g. a newly bloomed flower). */
  fresh?: boolean;
  title?: string;
}

const PINK = "var(--petal-pink)";
const YEL = "var(--petal-yellow)";
const LEAF = "var(--leaf)";
const OFF = "translate(1.6 1.4)"; // fill sits slightly off the ink line

/** Fill layer (offset, no stroke) + ink layer (stroke only). */
function Doodle({ fill, children }: { fill: string; children: ReactNode }) {
  return (
    <>
      <g transform={OFF} fill={fill} stroke="none" className="nb-flower__fill">
        {children}
      </g>
      <g fill="none" stroke="var(--ink)" className="nb-flower__ink">
        {children}
      </g>
    </>
  );
}

function Stem({ leaf = true, h = 24 }: { leaf?: boolean; h?: number }) {
  return (
    <g fill="none" stroke="var(--ink)">
      <path d={`M24 46 C 23 ${46 - h / 2}, 25 ${46 - h * 0.7}, 24 ${46 - h}`} />
      {leaf && (
        <>
          <path d="M24 38 C 29 34, 33 35, 35 33 C 32 38, 28 39, 24 38 z" fill={LEAF} fillOpacity="0.55" />
          <path d="M24 41 C 19 38, 16 39, 14 37 C 16 42, 21 42, 24 41 z" />
        </>
      )}
    </g>
  );
}

const petal = (cx: number, cy: number, rx: number, ry: number, n: number, offset = 0) =>
  Array.from({ length: n }, (_, i) => (
    <ellipse key={i} cx={cx} cy={cy - ry} rx={rx} ry={ry} transform={`rotate(${(360 / n) * i + offset} ${cx} ${cy})`} />
  ));

function Head({ species }: { species: Species }) {
  switch (species) {
    case "buttercup":
      return (
        <>
          <Stem />
          <Doodle fill={YEL}>{petal(24, 19, 4.2, 5.6, 5)}</Doodle>
          <circle cx="24" cy="19" r="2.2" fill="var(--ink)" />
        </>
      );
    case "rose":
      return (
        <>
          {/* stem with a thorn and one leaf */}
          <g fill="none" stroke="var(--ink)">
            <path d="M24 46 C 23 40, 25 34, 24 27" />
            <path d="M24.2 36 L 21 34.4" />
            <path d="M24 40 C 28 36, 33 36, 35 34 C 33 39, 28 41, 24 40 z" fill={LEAF} fillOpacity="0.55" />
            <path d="M28.6 38.2 L 32 36" />
          </g>
          {/* cupped bloom */}
          <Doodle fill={PINK}>
            <path d="M13 15 C 12 9, 17 6, 21 7.5 C 23 5, 27 5, 29 7.5 C 33 7, 36 11, 35 16 C 35 23, 30 28, 24 28 C 18 28, 13 23, 13 15 z" />
          </Doodle>
          <g fill="none" stroke="var(--ink)">
            {/* spiral heart */}
            <path d="M24 11 C 21 11, 20 14, 22 15.6 C 24.6 17.2, 27.4 14.6, 25.6 12.4 C 24.6 11.4, 23 12, 23.2 13.4" />
            {/* wrapped petals */}
            <path d="M18 9.5 C 17.5 13.5, 19 16.5, 22.5 17.6" />
            <path d="M30 9.5 C 30.5 13.5, 29 16.5, 25.5 17.6" />
            <path d="M14.5 16 C 17 20.5, 21 21.5, 24 20.5 C 27 21.5, 31 20.5, 33.5 16" />
            <path d="M17.5 23.5 C 21 25.5, 27 25.5, 30.5 23.5" />
            {/* sepals */}
            <path d="M24 27.5 L 20 30.5 M24 27.5 L 28 30.5" />
          </g>
        </>
      );
    case "tulip":
      return (
        <>
          <Stem />
          <Doodle fill={PINK}>
            <path d="M17 12 L 20 16 L 24 10 L 28 16 L 31 12 C 32 20, 30 26, 24 26 C 18 26, 16 20, 17 12 z" />
          </Doodle>
          <path d="M24 14 L 24 25" fill="none" stroke="var(--ink)" />
        </>
      );
    case "sprig":
      return (
        <>
          <g fill="none" stroke="var(--ink)">
            <path d="M24 46 C 24 36, 23 28, 24 20" />
            <path d="M24 32 C 20 28, 16 24, 14 18" />
            <path d="M24 28 C 28 24, 31 20, 33 14" />
            <path d="M24 22 C 23 18, 22 14, 22 11" />
            <path d="M19 26 L 16 26" />
            <path d="M29 22 L 33 21" />
          </g>
          {[
            [14, 17, PINK],
            [33, 13, YEL],
            [22, 10, PINK],
            [16, 26, YEL],
            [34, 21, PINK],
          ].map(([x, y, c], i) => (
            <g key={i}>
              <circle cx={(x as number) + 1} cy={(y as number) + 1} r="2.6" fill={c as string} />
              <circle cx={x as number} cy={y as number} r="2.6" fill="none" stroke="var(--ink)" />
            </g>
          ))}
        </>
      );
    case "daisy":
      return (
        <>
          <g fill="none" stroke="var(--ink)">
            <path d="M24 46 C 22 38, 18 32, 16 26" />
            <path d="M24 46 C 26 40, 30 34, 32 30" />
            <path d="M21 38 C 24 36, 27 37, 28 35" />
          </g>
          <Doodle fill={YEL}>{petal(16, 20, 2.8, 4, 5, 10)}</Doodle>
          <Doodle fill={YEL}>{petal(32, 25, 2.4, 3.4, 5, -12)}</Doodle>
          <circle cx="16" cy="20" r="1.4" fill="var(--ink)" />
          <circle cx="32" cy="25" r="1.2" fill="var(--ink)" />
        </>
      );
    case "star":
      return (
        <>
          <Stem h={20} />
          <Doodle fill={PINK}>{petal(24, 18, 5, 8, 6)}</Doodle>
          <Doodle fill={YEL}>
            <circle cx="24" cy="18" r="4" />
          </Doodle>
          {[
            [8, 8],
            [41, 6],
            [6, 26],
            [42, 28],
          ].map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r="1.6" fill={YEL} />
          ))}
        </>
      );
  }
}

function Body({ species, state }: { species: Species; state: BloomState }) {
  switch (state) {
    case "empty":
      return <circle cx="24" cy="40" r="1.3" fill="var(--pencil)" />;
    case "rest":
      return <path d="M20 42 C 22 37, 27 36, 29 37 C 28 41, 24 43, 20 42 z M20 42 L 26 38" fill="none" stroke="var(--pencil)" />;
    case "today":
      return (
        <g className="nb-flower__bob">
          <circle cx="24" cy="26" r="15" fill="none" stroke="var(--nb-today-line)" strokeDasharray="3 3.5" />
          <path d="M18 42 Q 24 39 30 42" fill="none" stroke="var(--soil)" />
          <ellipse cx="24" cy="40" rx="2.4" ry="1.6" fill="var(--soil)" />
        </g>
      );
    case "seed":
      return (
        <g opacity="0.75">
          <path d="M14 43 Q 24 39 34 43" fill="none" stroke="var(--soil)" />
          <ellipse cx="24" cy="40.5" rx="2.6" ry="1.8" fill="var(--soil)" stroke="var(--ink)" strokeWidth="1" />
        </g>
      );
    case "sprout":
      return (
        <g fill="none" stroke="var(--ink)">
          <path d="M14 45 Q 24 42 34 45" stroke="var(--soil)" />
          <path d="M24 44 C 24 38, 23 34, 24 30" />
          <path d="M24 33 C 19 33, 15 29, 15 25 C 20 25, 23 28, 24 33 z" fill={LEAF} fillOpacity="0.7" />
          <path d="M24 31 C 28 30, 32 27, 33 22 C 28 22, 25 26, 24 31 z" fill={LEAF} fillOpacity="0.7" />
        </g>
      );
    case "clover":
      return (
        <g fill="none" stroke="var(--ink)">
          <path d="M24 44 C 24 40, 23 37, 24 34" />
          {[
            [24, 28],
            [19.5, 33],
            [28.5, 33],
          ].map(([x, y], i) => (
            <g key={i}>
              <circle cx={x + 1} cy={y + 1} r="3.6" fill={LEAF} stroke="none" opacity="0.7" />
              <circle cx={x} cy={y} r="3.6" />
            </g>
          ))}
        </g>
      );
    case "bloom":
    case "rainbow":
      return <Head species={species} />;
  }
}

export function Flower({ species, state, size = 44, fresh, title }: FlowerProps) {
  return (
    <svg
      className={cx("nb-flower", `nb-flower--${state}`, fresh && "nb-flower--fresh")}
      viewBox="0 0 48 48"
      width={size}
      height={size}
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      <Body species={species} state={state} />
      {state === "rainbow" &&
        [
          [7, 10, 0],
          [41, 8, 0.5],
          [9, 32, 1],
          [40, 30, 1.5],
        ].map(([x, y, d], i) => (
          <path
            key={i}
            className="nb-flower__twinkle"
            style={{ animationDelay: `${d}s` }}
            d={`M${x} ${y - 3} L${x} ${y + 3} M${x - 3} ${y} L${x + 3} ${y}`}
            stroke="var(--petal-yellow)"
            strokeWidth="1.8"
          />
        ))}
    </svg>
  );
}
