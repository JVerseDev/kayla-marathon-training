import "../garden.css";
import { useEffect, useRef, useState } from "react";
import { CATEGORY, cx } from "../design-system";
import { BouquetWrapArt, Flower, Hand, NotebookPage, WRAP_GATHER, type BloomState, type Species } from "../design-system/notebook";
import { Callout, Label, Panel, ProgressTrack, Segmented } from "../design-system/pocket";
import { useApp } from "../components/AppContext";
import { profileStore, setProfile, useLog } from "../state/log";
import { BouquetCelebration } from "../components/BouquetCelebration";
import { fmtDate, fmtMi } from "../lib/dates";
import { DAYS, N_WEEKS, PLAN, WEEKS, clampIdx, currentWeek, dateOf, usedCategories } from "../lib/plan";
import { SPECIES, STATE_LABEL, bloomState, gardenStats, isGrown, newBouquets, weekBouquet } from "../lib/garden";
import type { Category } from "../data/types";

const LEGEND: Array<{ state: BloomState; label: string }> = [
  { state: "empty", label: "not yet" },
  { state: "seed", label: "seed (missed)" },
  { state: "sprout", label: "sprout (some miles)" },
  { state: "bloom", label: "full bloom" },
  { state: "rainbow", label: "rainbow (above & beyond)" },
  { state: "clover", label: "rest day" },
];
/** What stands in the plots so far, best first. */
const TALLY: Array<{ state: "bloom" | "rainbow" | "sprout" | "seed"; species: Species; one: string }> = [
  { state: "bloom", species: "buttercup", one: "bloom" },
  { state: "rainbow", species: "rose", one: "rainbow" },
  { state: "sprout", species: "buttercup", one: "sprout" },
  { state: "seed", species: "buttercup", one: "seed" },
];
const SPECIES_LEGEND: Category[] = ["easy", "long", "quality", "speed", "recovery", "pilates", "strength"];

function Bouquet({ kind }: { kind: "bouquet" | "gold" }) {
  return (
    <svg viewBox="0 0 48 48" className="bouquet" aria-hidden="true" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <g transform={`translate(${24 - WRAP_GATHER.x * 0.12} ${33 - WRAP_GATHER.y * 0.12}) scale(0.12)`}>
        <BouquetWrapArt kind={kind} layer="back" />
      </g>
      <g fill="none" stroke="var(--ink)">
        <path d="M24 34 L 17 21 M24 34 L 24 18 M24 34 L 31 21" />
      </g>
      {[
        [17, 20, "var(--petal-pink)"],
        [24, 17, "var(--petal-yellow)"],
        [31, 20, "var(--petal-pink)"],
      ].map(([x, y, c], i) => (
        <g key={i}>
          <circle cx={(x as number) + 1.2} cy={(y as number) + 1.2} r="5" fill={c as string} />
          <circle cx={x as number} cy={y as number} r="5" fill="none" stroke="var(--ink)" />
        </g>
      ))}
      <g transform={`translate(${24 - WRAP_GATHER.x * 0.12} ${33 - WRAP_GATHER.y * 0.12}) scale(0.12)`}>
        <BouquetWrapArt kind={kind} layer="front" />
      </g>
    </svg>
  );
}

type Page = "garden" | "notes";

export function GardenView() {
  const log = useLog();
  const { todayIdx, openDay, sheetOpen } = useApp();
  const [page, setPage] = useState<Page>("garden");
  const stats = gardenStats(log, todayIdx);
  const states = DAYS.map((d) => bloomState(log, d, todayIdx));

  // Celebrate flowers that grew since the last visit (computed once on mount).
  const [seenAtMount] = useState(() => profileStore.get().gardenSeen);
  const [newCount] = useState(() => DAYS.filter((d, i) => isGrown(states[i]) && seenAtMount[d.date] !== states[i]).length);
  const prev = useRef<Record<string, string>>(seenAtMount);
  const fresh = (date: string, s: string) => isGrown(s) && prev.current[date] !== s;
  useEffect(() => {
    const now: Record<string, string> = {};
    DAYS.forEach((d, i) => (now[d.date] = states[i]));
    prev.current = now;
    setProfile({ gardenSeen: now }); // no-op (no write) when nothing changed
  });

  // Week bouquets: celebrate each newly earned (or newly golden) one once.
  // Waits for the Garden tab to be in front and the day sheet to be closed.
  const [party, setParty] = useState<{ week: number; extra: number } | null>(null);
  useEffect(() => {
    if (party || sheetOpen || page !== "garden") return;
    const seen = profileStore.get().bouquetsSeen;
    const record = (weeks: number[]) => {
      const next = { ...(seen || {}) };
      weeks.forEach((n) => (next[n] = weekBouquet(log, n, todayIdx)));
      setProfile({ bouquetsSeen: next });
    };
    if (seen === null) {
      // First visit with this feature: remember existing bouquets without a flood of celebrations.
      record(WEEKS.map((w) => w.n).filter((n) => weekBouquet(log, n, todayIdx) !== "none"));
      return;
    }
    const pending = newBouquets(log, todayIdx, seen, N_WEEKS);
    if (!pending.length) return;
    record(pending);
    setParty({ week: pending[pending.length - 1], extra: pending.length - 1 });
  }, [log, todayIdx, sheetOpen, page, party]);

  // Start scrolled to the current week.
  const curRow = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (page === "garden" && todayIdx > 6) curRow.current?.scrollIntoView({ block: "center" });
  }, [todayIdx, page]);

  const cw = currentWeek(todayIdx);
  const todayDay = todayIdx >= 0 && todayIdx < DAYS.length ? DAYS[todayIdx] : todayIdx < 0 ? DAYS.find((d) => d.cat !== "rest")! : DAYS[clampIdx(todayIdx)];
  const todayState = states[todayDay.i];

  return (
    <section className="garden-page">
      <header className="garden-page__head">
        <h2>{PLAN.athlete}&rsquo;s Garden</h2>
        <Segmented
          label="Garden pages"
          value={page}
          onChange={setPage}
          options={[
            { id: "garden", label: "Garden" },
            { id: "notes", label: "Notes" },
          ]}
        />
      </header>
      {page === "garden" && newCount > 0 && (
        <div className="garden-page__news" role="status">
          <Callout
            icon={
              <span className="grown">
                <Flower species="star" state="rainbow" size={30} />
              </span>
            }
          >
            <b>
              {newCount} new flower{newCount === 1 ? "" : "s"} since last time
            </b>
          </Callout>
        </div>
      )}
      {page === "notes" && (
        <Panel className="garden-sofar">
          <Label>So far</Label>
          <ul className="garden-tally">
            {TALLY.map((t) => (
              <li key={t.state}>
                <span className="grown">
                  <Flower species={t.species} state={t.state} size={34} />
                </span>
                <b>{stats[t.state]}</b>
                <small>{stats[t.state] === 1 ? t.one : `${t.one}s`}</small>
              </li>
            ))}
          </ul>
          <ProgressTrack value={stats.pct} label="Garden grown" />
          <p>
            {Math.round(stats.pct * 100)}% grown, {stats.grown} of {stats.planned} plots
          </p>
        </Panel>
      )}
      <NotebookPage className="garden">
        {page === "garden" ? (
          <div aria-label="Garden">
            <div className="bed" role="grid" aria-label="Training garden, one square per day">
              <div className="bed__row bed__row--dow" role="row">
                <Hand className="bed__margin bed__dow">wk</Hand>
                {["M", "T", "W", "T", "F", "S", "S"].map((x, i) => (
                  <Hand key={i} className="bed__dow">
                    {x}
                  </Hand>
                ))}
              </div>
              {WEEKS.map((w) => {
                const days = DAYS.filter((d) => d.week === w.n);
                const bq = weekBouquet(log, w.n, todayIdx);
                return (
                  <div
                    key={w.n}
                    className={cx("bed__row", w.n === cw && todayIdx >= 0 && "is-cur")}
                    role="row"
                    data-week-row={w.n}
                    ref={w.n === cw ? curRow : undefined}
                  >
                    <span className="bed__margin" data-week-margin={w.n}>
                      <Hand className="bed__wk">{w.n}</Hand>
                      {bq !== "none" && party?.week !== w.n && (
                        <button
                          type="button"
                          className="bed__bouquet"
                          aria-label={`Week ${w.n} ${bq === "gold" ? "golden bouquet" : "bouquet"}: replay the celebration`}
                          title={`Week ${w.n}: every session grew${bq === "gold" ? " into full bloom" : ""}. Tap to replay`}
                          onClick={() => setParty({ week: w.n, extra: 0 })}
                        >
                          <Bouquet kind={bq} />
                        </button>
                      )}
                    </span>
                    {days.map((d) => {
                      const s = states[d.i];
                      const label = `${fmtDate(dateOf(d), true)} · ${d.type}${d.miles ? ` · ${fmtMi(d.miles)} mi` : ""} — ${STATE_LABEL[s]}`;
                      return (
                        <button
                          key={d.i + s}
                          type="button"
                          role="gridcell"
                          className={cx("plot", d.i === todayIdx && "is-today", d.cat === "race" && "is-race", party?.week === w.n && d.cat !== "rest" && "is-picked")}
                          data-day={d.i}
                          title={label}
                          aria-label={label}
                          onClick={() => openDay(d.i)}
                        >
                          <Flower species={SPECIES[d.cat]} state={s} fresh={fresh(d.date, s)} size={d.cat === "race" ? 56 : undefined} />
                        </button>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="garden__notes" aria-label="Notes and key">
            <button type="button" className="note-block note-today" onClick={() => openDay(todayDay.i)}>
              <Hand as="h3">{todayIdx < 0 ? "first seed" : todayIdx >= DAYS.length ? "the last bloom" : "today's plot"}</Hand>
              <span className="note-today__row">
                <Flower species={SPECIES[todayDay.cat]} state={todayState === "empty" ? "today" : todayState} size={52} />
                <span>
                  <b>{todayDay.type}</b>
                  <small>
                    {fmtDate(dateOf(todayDay), true)}
                    {todayDay.miles ? ` · ${fmtMi(todayDay.miles)} mi` : ""}
                  </small>
                </span>
              </span>
            </button>

            <div className="note-block">
              <Hand as="h3">how it grows</Hand>
              <ul className="legend-list">
                {LEGEND.map((l) => (
                  <li key={l.state}>
                    <Flower species="tulip" state={l.state} size={30} />
                    <Hand>{l.label}</Hand>
                  </li>
                ))}
              </ul>
              <Hand as="p" className="note-line">
                log more miles than planned, or tick “above &amp; beyond”, for a rainbow ✨ · finish every session in a week for a bouquet
              </Hand>
            </div>

            <div className="note-block">
              <Hand as="h3">who grows where</Hand>
              <ul className="legend-list">
                {usedCategories(SPECIES_LEGEND).map((c) => (
                  <li key={c}>
                    <Flower species={SPECIES[c]} state="bloom" size={30} />
                    <Hand>{CATEGORY[c].label.toLowerCase()}</Hand>
                  </li>
                ))}
                <li>
                  <Flower species="star" state="bloom" size={30} />
                  <Hand>race day!</Hand>
                </li>
              </ul>
            </div>
          </div>
        )}
      </NotebookPage>
      {party && <BouquetCelebration key={party.week} week={party.week} extra={party.extra} onDone={() => setParty(null)} />}
    </section>
  );
}
