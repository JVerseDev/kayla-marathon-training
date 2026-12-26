import type { SVGProps } from "react";

/** Stroke icons on a 24px grid, 2px rounded strokes. Size with CSS (width/height). */
type P = SVGProps<SVGSVGElement>;
const base = (p: P) => ({
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
  ...p,
});

export const Icon = {
  Sun: (p: P) => (<svg {...base(p)}><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></svg>),
  Moon: (p: P) => (<svg {...base(p)}><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z" /></svg>),
  Week: (p: P) => (<svg {...base(p)}><path d="M5 6h14M5 12h14M5 18h9" /></svg>),
  Calendar: (p: P) => (<svg {...base(p)}><rect x="3.5" y="5" width="17" height="15" rx="3" /><path d="M3.5 10h17M8 3v4M16 3v4" /></svg>),
  Map: (p: P) => (<svg {...base(p)}><path d="M4 19V9M10 19V5M16 19v-7M22 19H2" /></svg>),
  User: (p: P) => (<svg {...base(p)}><circle cx="12" cy="8" r="4" /><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" /></svg>),
  Check: (p: P) => (<svg {...base({ strokeWidth: 3, ...p })}><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>),
  Prev: (p: P) => (<svg {...base({ strokeWidth: 2.4, ...p })}><path d="M15 5l-7 7 7 7" /></svg>),
  Next: (p: P) => (<svg {...base({ strokeWidth: 2.4, ...p })}><path d="M9 5l7 7-7 7" /></svg>),
  Close: (p: P) => (<svg {...base({ strokeWidth: 2.4, ...p })}><path d="M6 6l12 12M18 6L6 18" /></svg>),
  Chevron: (p: P) => (<svg {...base({ strokeWidth: 2.4, ...p })}><path d="M6 9l6 6 6-6" /></svg>),
  Smile: (p: P) => (<svg {...base(p)}><circle cx="12" cy="12" r="9" /><path d="M8.5 14.5a4.5 4.5 0 0 0 7 0M9 9.5h.01M15 9.5h.01" /></svg>),
  Bolt: (p: P) => (<svg {...base(p)} fill="currentColor"><path d="M13 2L4.5 13.5H11L10 22l8.5-11.5H12z" /></svg>),
  Flag: (p: P) => (<svg {...base(p)}><path d="M5 21V4M5 4h11l-2 4 2 4H5" /></svg>),
  Fuel: (p: P) => (<svg {...base(p)}><path d="M12 3c3 4 6 7 6 11a6 6 0 0 1-12 0c0-4 3-7 6-11z" /></svg>),
  Info: (p: P) => (<svg {...base(p)}><circle cx="12" cy="12" r="9" /><path d="M12 11v5M12 8h.01" /></svg>),
  Mountain: (p: P) => (<svg {...base(p)}><path d="M3 19l6-10 4 6 2-3 6 7z" /></svg>),
  Flower: (p: P) => (<svg {...base(p)}><circle cx="12" cy="9" r="2" /><path d="M12 7c-1-3 2-4 2-1M14 9c3-1 4 2 1 2M12 11c1 3-2 4-2 1M10 9c-3 1-4-2-1-2M12 11v10M12 17c-2-2-5-1-5-1s1 3 5 2M12 19c2-2 5-1 5-1s-1 3-5 2" /></svg>),
  Bell: (p: P) => (<svg {...base(p)}><path d="M6 10a6 6 0 0 1 12 0c0 5 2 6 2 7H4c0-1 2-2 2-7zM10 20.5a2.2 2.2 0 0 0 4 0" /></svg>),
  Paw: (p: P) => (<svg {...base(p)} fill="currentColor" strokeWidth={0}><ellipse cx="12" cy="16" rx="5" ry="4.2" /><ellipse cx="5.2" cy="11.2" rx="2" ry="2.6" /><ellipse cx="9.4" cy="7" rx="2.1" ry="2.8" /><ellipse cx="14.6" cy="7" rx="2.1" ry="2.8" /><ellipse cx="18.8" cy="11.2" rx="2" ry="2.6" /></svg>),
  Sound: (p: P) => (<svg {...base(p)}><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" /><path d="M15.5 9.2a4 4 0 0 1 0 5.6M18.3 6.6a7.8 7.8 0 0 1 0 10.8" /></svg>),
  SoundOff: (p: P) => (<svg {...base(p)}><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" /><path d="M16 9.7l4.6 4.6M20.6 9.7L16 14.3" /></svg>),
  Book: (p: P) => (<svg {...base(p)}><path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 21V5" /></svg>),
};
