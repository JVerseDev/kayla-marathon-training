/** Original illustration: a suspension bridge in morning fog with a little sun. Decorative only. */
export function BridgeArt({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 220 130" aria-hidden="true">
      <circle cx="168" cy="38" r="20" fill="var(--cat-pilates)" opacity="0.9" />
      <circle cx="168" cy="38" r="28" fill="var(--cat-pilates)" opacity="0.18" />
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
      {/* fog */}
      <ellipse cx="40" cy="100" rx="46" ry="12" fill="var(--surface)" opacity="0.85" />
      <ellipse cx="120" cy="104" rx="54" ry="11" fill="var(--surface)" opacity="0.75" />
      <ellipse cx="196" cy="98" rx="40" ry="10" fill="var(--surface)" opacity="0.8" />
    </svg>
  );
}
