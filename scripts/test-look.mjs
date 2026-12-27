// Checks how the app is put together, by reading the files: one design system, colors only where they belong, and
// nobody's body stats in a public repo.
// Run: npm test   (or `node scripts/test-look.mjs`)
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const walk = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? walk(join(dir, f.name)) : [join(dir, f.name)]));
const files = walk(join(ROOT, "src")).filter((f) => /\.(tsx?|css)$/.test(f)).map((f) => ({ name: relative(ROOT, f), text: readFileSync(f, "utf8") }));
let fails = 0;
const ok = (name, bad) => {
  if (bad.length) fails++;
  console.log(bad.length ? "FAIL" : "ok  ", name, bad.length ? "\n       " + bad.slice(0, 8).join("\n       ") : "");
};
/** Every line that matches, without comments that only talk about it. */
const lines = (re, skip = () => false) =>
  files.filter((f) => !skip(f.name)).flatMap((f) => f.text.split("\n").flatMap((l, i) => (!/^\s*(\/\/|\/?\*)/.test(l) && re.test(l) ? [`${f.name}:${i + 1}  ${l.trim().slice(0, 110)}`] : [])));

/* ---------- one design system ---------- */
ok("no class of the first design system is left", lines(/["'`\s.](ds-[a-z]|t-(secondary|muted|eyebrow|display|num)\b|h-card\b)/));
ok("nor a token of it", lines(/var\(--(sp|fs|r|dur|shadow|surface|accent|cat|phase|zone|font-(display|body)|fg|bg|line|muted|good|warn|bad)(-[a-z0-9]+)*\)/));
ok("nor its files", ["src/design-system/components", "src/design-system/components.css", "src/design-system/base.css", "src/design-system/tokens.css", "src/design-system/icons.tsx", "src/pet.css"].filter((f) => existsSync(join(ROOT, f))));

const defined = new Set(files.flatMap((f) => [...f.text.matchAll(/["'\s;{(](--[a-z_][\w-]*)["'\]]*\s*:/g)].map((m) => m[1])));
files.forEach((f) => [...f.text.matchAll(/setProperty\("(--[\w-]+)"/g)].forEach((m) => defined.add(m[1])));
ok(
  "every token that's used exists",
  [...new Set(files.flatMap((f) => [...f.text.matchAll(/var\((--[a-z_][\w-]*)\s*\)/g)].filter((m) => !m[1].endsWith("-") && !defined.has(m[1])).map((m) => `${f.name}  ${m[1]}`)))],
);
const OWN_COLORS = ["src/design-system/pocket/tokens.css", "src/design-system/notebook/tokens.css", "src/design-system/pixel/pixel.css"];
// See-through shading (`rgb(46 28 20 / 0.1)`) is fine where it is.
ok("colors are written down in three files only", lines(/#[0-9a-f]{6}\b|#[0-9a-f]{3}\b(?=[\s;,)"'])/i, (n) => OWN_COLORS.includes(n)));

/* ---------- the real site ---------- */
const real = files.filter((f) => !f.name.startsWith("src/design-guide/"));
ok("the app never uses the guide or its sketches", real.filter((f) => /from "[^"]*design-guide/.test(f.text)).map((f) => f.name));

/* ---------- Jan's plan is public, Jan isn't ---------- */
const STATS = /\bbpm\b|\b(resting|max(imum)?)\s+(hr|heart)|\b\d{2,3}(\.\d)?\s?(lbs?|kg|cm)\b|\b\d['′’]\s?\d{1,2}(["″”]|\b)|\b(height|weighs?|body ?weight)\b\s*:?\s*\d/i;
ok("(the check itself works)", ["under 140 bpm", "Height: 180", "165 lb", "5'9", "Max HR 190"].filter((t) => !STATS.test(t)).concat(["60 g carbs", "8 x 400 m", "7:30 /mi", "16 oz water"].filter((t) => STATS.test(t))));
ok(
  "no height, weight or heart rate in Jan's plan or on Jan's tab",
  ["src/data/napa.ts", "src/views/JanView.tsx"].flatMap((n) => files.find((f) => f.name === n).text.split("\n").flatMap((l, i) => (STATS.test(l) ? [`${n}:${i + 1}`] : []))),
);

console.log(fails ? `\n${fails} FAILED` : "\nAll good.");
process.exit(fails ? 1 : 0);
