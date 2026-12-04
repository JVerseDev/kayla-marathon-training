// Turns the three plan CSVs in /data into a typed module at src/data/plan.generated.ts.
// Run with `npm run data` whenever a CSV changes.
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (f) => parseCsv(readFileSync(join(root, "data", f), "utf8"));

/** Minimal RFC-4180 parser: quoted fields, "" escapes, newlines inside quotes. */
function parseCsv(text) {
  const rows = [];
  let row = [], field = "", q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (c === '"') q = false;
      else field += c;
    } else if (c === '"') q = true;
    else if (c === ",") { row.push(field); field = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(field); rows.push(row); row = []; field = "";
    } else field += c;
  }
  if (field || row.length) { row.push(field); rows.push(row); }
  // Every sheet has an empty first column: drop it and trailing blanks.
  return rows.map((r) => r.slice(1).map((s) => s.trim()));
}

const isBlank = (r) => !r || r.every((c) => !c);

/** Find a section by the start of its title cell; return {header, rows} until the next blank row. */
function section(rows, titleStart) {
  const i = rows.findIndex((r) => r[0] && r[0].toUpperCase().startsWith(titleStart.toUpperCase()));
  if (i < 0) throw new Error("Section not found: " + titleStart);
  const header = rows[i + 1];
  const out = [];
  for (let j = i + 2; j < rows.length && !isBlank(rows[j]); j++) out.push(rows[j].slice(0, header.length));
  return { header, rows: out };
}

/* ---------- Schedule ---------- */
const sched = read("schedule.csv");
const phaseNum = (s) => +(/Phase (\d)/.exec(s) || [])[1];
const num = (s) => parseFloat(String(s).replace(/[^\d.]/g, "")) || 0;

const weekly = section(sched, "WEEKLY MILEAGE ROLLUP").rows.filter((r) => /^Week \d+/.test(r[0]));
const weeks = weekly.map((r) => ({
  n: +r[0].replace("Week ", ""),
  range: r[1],
  phase: phaseNum(r[2]),
  phaseLabel: r[2].replace(/^Phase \d:\s*/, ""),
  focus: r[3],
  longRun: num(r[4]),
  miles: num(r[5]),
  terrain: r[9],
  milestone: r[10],
}));

function category(type) {
  const t = type.toLowerCase();
  if (t.includes("san francisco marathon")) return "race";
  if (t.startsWith("rest")) return "rest";
  if (t.includes("pilates")) return "pilates";
  if (t.includes("long") || t.includes("20-mile") || t.includes("half marathon")) return "long";
  if (/recovery|shakeout/.test(t)) return "recovery";
  if (/hill|tempo|mp|sharpening|progression|race pace|quality/.test(t)) return "quality";
  return "easy";
}
function zones(cat, type, desc) {
  const found = [...new Set([...desc.matchAll(/Zone (\d)/g)].map((m) => +m[1]))];
  if (found.length) return found.sort();
  const t = (type + " " + desc).toLowerCase();
  switch (cat) {
    case "easy": return [2];
    case "recovery": return [1];
    case "long": return /mp|marathon pace|fast finish|progress/.test(t) ? [2, 3] : [2];
    case "race": return [3];
    case "quality": {
      const z = [];
      if (/mp|marathon pace|race pace/.test(t)) z.push(3);
      if (/tempo|threshold|progression|sharpening/.test(t)) z.push(4);
      if (/hill|interval|surge/.test(t)) z.push(5);
      return z.length ? z : [4];
    }
    default: return [];
  }
}

const dayRows = section(sched, "DAY-BY-DAY TRAINING EXECUTION LOG").rows.filter((r) => /^Week \d+/.test(r[0]));
const days = dayRows.map((r, i) => {
  const [m, d, y] = r[1].split("/").map(Number);
  const cat = category(r[4]);
  return {
    i,
    week: +r[0].replace("Week ", ""),
    date: `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`,
    dow: r[2],
    phase: phaseNum(r[3]),
    type: r[4],
    cat,
    desc: r[5],
    miles: num(r[6]),
    note: r[9],
    terrain: r[10],
    zones: zones(cat, r[4], r[5]),
  };
});

/* ---------- Overview & nutrition sections (kept as row tables) ---------- */
const ov = read("overview.csv");
const nu = read("nutrition.csv");
const kpis = (rows, title) => {
  const i = rows.findIndex((r) => r[0] && r[0].startsWith(title));
  const [labels, values, subs] = [rows[i + 3], rows[i + 4], rows[i + 5]];
  return labels.filter(Boolean).map((l, k) => ({ label: l, value: values[k], sub: subs[k] }));
};

const content = {
  overviewKpis: kpis(ov, "KAYLA ZAMORA"),
  nutritionKpis: kpis(nu, "KAYLA ZAMORA"),
  profile: section(ov, "1. ATHLETE PROFILE"),
  course: section(ov, "2. SAN FRANCISCO MARATHON COURSE"),
  phases: section(ov, "3. TWO-STAGE MACROCYCLE"),
  microcycle: section(ov, "4. WEEKLY MICROCYCLE"),
  zones: section(ov, "CALIBRATED TRAINING PACE ZONES"),
  macros: section(nu, "1. PHASE-BY-PHASE"),
  meals: section(nu, "2. DAILY MEAL TIMING"),
  gut: section(nu, "3. LONG RUN GUT-TRAINING"),
  raceDay: section(nu, "4. 5:15 AM"),
};

const totalMiles = Math.round(days.reduce((s, d) => s + d.miles, 0) * 10) / 10;

const out = `// AUTO-GENERATED by scripts/build-plan.mjs from /data/*.csv. Do not edit by hand.
import type { PlanDay, PlanWeek, Table, Kpi } from "./types";

export const TOTAL_PLANNED = ${totalMiles};
export const WEEKS: PlanWeek[] = ${JSON.stringify(weeks, null, 1)};
export const DAYS: PlanDay[] = ${JSON.stringify(days, null, 1)};
export const CONTENT: {
  overviewKpis: Kpi[]; nutritionKpis: Kpi[];
  profile: Table; course: Table; phases: Table; microcycle: Table; zones: Table;
  macros: Table; meals: Table; gut: Table; raceDay: Table;
} = ${JSON.stringify(content, null, 1)};
`;
writeFileSync(join(root, "src/data/plan.generated.ts"), out);
console.log(`Wrote ${weeks.length} weeks, ${days.length} days, ${totalMiles} planned miles.`);
const cats = {}; days.forEach((d) => (cats[d.cat] = (cats[d.cat] || 0) + 1));
console.log("Categories:", cats);
