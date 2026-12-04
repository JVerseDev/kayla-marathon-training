/**
 * Paper cone + ribbon bow for a bouquet, in the garden doodle style
 * (ink outline over an offset pastel fill). Returns an SVG <g> so it can be
 * embedded at any scale. Drawn on a 160×150 canvas; stems gather at (80, 40).
 *
 * layer="back"  — the inside flap, drawn behind the flowers
 * layer="front" — the cone and bow, drawn in front of the flowers
 */
export const WRAP_W = 160;
export const WRAP_H = 150;
export const WRAP_GATHER = { x: 80, y: 40 };

const NS = { vectorEffect: "non-scaling-stroke" as const };

export function BouquetWrapArt({ kind, layer }: { kind: "bouquet" | "gold"; layer: "back" | "front" }) {
  const paper = kind === "gold" ? "var(--petal-yellow)" : "var(--paper-spine)";
  if (layer === "back") {
    const d = "M22 24 C 40 2, 120 2, 138 24 C 110 34, 50 34, 22 24 z";
    return (
      <g className="ds-wrap ds-wrap--back">
        <path d={d} transform="translate(2.4 2)" fill={paper} opacity="0.55" />
        <path d={d} fill="none" stroke="var(--ink)" {...NS} />
      </g>
    );
  }
  const cone = "M12 20 C 40 38, 120 38, 148 20 L 86 140 C 83 145, 77 145, 74 140 z";
  const loops = "M80 102 C 60 84, 44 98, 56 111 C 63 118, 74 110, 80 102 z M80 102 C 100 84, 116 98, 104 111 C 97 118, 86 110, 80 102 z";
  const tails = "M77 105 L 64 131 L 70 129 L 71 135 M83 105 L 97 129 L 91 128 L 91 134";
  return (
    <g className="ds-wrap ds-wrap--front">
      <path d={cone} transform="translate(2.4 2)" fill={paper} />
      <path d={cone} fill="none" stroke="var(--ink)" {...NS} />
      {/* folds */}
      <path d="M44 32 L 76 132 M116 32 L 84 132" fill="none" stroke="var(--ink)" opacity="0.45" {...NS} />
      {/* ribbon bow */}
      <g className="ds-wrap__bow">
        <path d={loops} transform="translate(1.8 1.6)" fill="var(--petal-pink)" className="ds-wrap__bow-fill" />
        <path d={loops} fill="none" stroke="var(--ink)" pathLength={1} className="ds-wrap__bow-ink" {...NS} />
        <path d={tails} fill="none" stroke="var(--ink)" pathLength={1} className="ds-wrap__bow-ink" {...NS} />
        <circle cx="80" cy="103" r="4.5" fill="var(--petal-pink)" stroke="var(--ink)" {...NS} />
      </g>
    </g>
  );
}
