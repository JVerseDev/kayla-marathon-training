import { useRef, useState } from "react";
import { Accordion, Button, Callout, DataTable, Icon, KeyValueGrid, SectionHeader, TextField, ZONE_COLOR } from "../design-system";
import { CONTENT, DAYS } from "../data/plan.generated";
import { ZONES, parseCircuit } from "../lib/plan";
import { exportAll, importAll, resetAll } from "../state/log";
import { setPassword, signOut, useSession } from "../state/session";
import { replayWelcome } from "../state/welcome";
import { DEMO } from "../lib/mode";
import { friendlyError } from "../lib/supabase";
import { UPDATES } from "../data/updates";
import { fmtShort, parseISO } from "../lib/dates";
import { UpdateNote } from "../components/UpdatesDialog";

const toSec = (p: string) => {
  const [m, s] = p.split(":").map(Number);
  return m * 60 + s;
};

/** Malibu Moves half splits as a small bar chart (taller = slower). */
function Splits() {
  const splits = CONTENT.profile.rows
    .filter((r) => r[0].startsWith("Benchmark Splits"))
    .flatMap((r) => [...r[2].matchAll(/Mi (\d+): (\d+:\d+)/g)].map((m) => ({ mi: +m[1], pace: m[2] })));
  const secs = splits.map((s) => toSec(s.pace));
  const lo = Math.min(...secs) - 20;
  const hi = Math.max(...secs);
  return (
    <div className="splits" role="img" aria-label={`Malibu Moves mile splits: ${splits.map((s) => `mile ${s.mi} ${s.pace}`).join(", ")}`}>
      {splits.map((s, i) => (
        <div key={s.mi} className="splits__col">
          <span className="splits__v">{s.pace}</span>
          <span className="splits__bar" style={{ height: `${((secs[i] - lo) / (hi - lo)) * 100}%`, background: secs[i] > 650 ? "var(--cat-quality)" : "var(--accent)" }} />
          <span className="splits__mi">{s.mi}</span>
        </div>
      ))}
    </div>
  );
}

export function Account() {
  const session = useSession();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  if (session.status !== "signedIn") return null;
  return (
    <>
      <p className="t-secondary">
        Signed in as <b>{session.email}</b>. Your log, check-ins, garden and theme are saved to this account and sync across devices.
      </p>
      {err && (
        <Callout tone="error" icon={<Icon.Info />}>
          {err}
        </Callout>
      )}
      <PasswordForm email={session.email} />
      <div className="chips">
        <Button variant="soft" onClick={replayWelcome}>
          Replay the welcome guide
        </Button>
        <Button
          variant="soft"
          loading={busy}
          onClick={() => {
            setBusy(true);
            setErr("");
            signOut().catch((e: unknown) => {
              setBusy(false);
              setErr("Couldn't sign out. " + friendlyError(e));
            });
          }}
        >
          {busy ? "Signing out…" : "Sign out"}
        </Button>
      </div>
    </>
  );
}

type Msg = { tone: "ok" | "error"; text: string } | null;

const MIN_PASSWORD = 8;

/** Set or change the password used on the sign-in screen (link-made accounts start without one). */
function PasswordForm({ email }: { email: string }) {
  const [pw, setPw] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<Msg>(null);
  const tooShort = pw.length > 0 && pw.length < MIN_PASSWORD;
  return (
    <form
      className="pwform"
      onSubmit={async (e) => {
        e.preventDefault();
        if (pw.length < MIN_PASSWORD) return;
        setBusy(true);
        setMsg(null);
        try {
          await setPassword(pw);
          setPw("");
          setMsg({ tone: "ok", text: "Password saved. Next time, sign in with your email and this password." });
        } catch (err) {
          setMsg({ tone: "error", text: friendlyError(err) });
        } finally {
          setBusy(false);
        }
      }}
    >
      {/* Lets password managers file the new password under the right email. */}
      <input type="email" name="username" autoComplete="username" value={email} readOnly hidden />
      <TextField
        label="Set a new password"
        type="password"
        autoComplete="new-password"
        minLength={MIN_PASSWORD}
        value={pw}
        onChange={(e) => setPw(e.target.value)}
        placeholder={`At least ${MIN_PASSWORD} characters`}
        disabled={busy}
      />
      {tooShort && <span className="t-muted" style={{ fontSize: "var(--fs-sm)" }}>{MIN_PASSWORD - pw.length} more characters to go.</span>}
      {msg?.tone === "error" ? (
        <Callout tone="error" icon={<Icon.Info />}>
          {msg.text}
        </Callout>
      ) : (
        msg && (
          <span aria-live="polite" style={{ fontWeight: 700, fontSize: "var(--fs-sm)" }}>
            {msg.text}
          </span>
        )
      )}
      <div className="chips">
        <Button type="submit" variant="primary" loading={busy} disabled={pw.length < MIN_PASSWORD}>
          {busy ? "Saving…" : "Save password"}
        </Button>
      </div>
    </form>
  );
}

export function Backup() {
  const [text, setText] = useState("");
  const [msg, setMsg] = useState<Msg>(null);
  const [armed, setArmed] = useState(false);
  const [busy, setBusy] = useState<"restore" | "reset" | null>(null);
  const file = useRef<HTMLInputElement>(null);
  const fail = (e: unknown) => setMsg({ tone: "error", text: friendlyError(e) });
  const restore = async (t: string) => {
    setBusy("restore");
    setMsg(null);
    try {
      const r = await importAll(t);
      setMsg({ tone: "ok", text: `Restored ${r.days} logged days${DEMO ? "" : " to your account"}.` });
    } catch (e) {
      if (e instanceof Error && e.message === "bad backup") setMsg({ tone: "error", text: "That doesn't look like a backup. Paste the full text from Copy backup." });
      else fail(e);
    } finally {
      setBusy(null);
    }
  };
  return (
    <>
      <p className="t-secondary">
        {DEMO ? "This is a demo, so progress is saved only in this browser." : "Progress is saved to your account and syncs across devices."} A backup is a
        copy you can keep, or use to restore days you erased.
      </p>
      <div className="chips">
        <Button
          variant="primary"
          disabled={busy !== null}
          onClick={() => {
            const t = exportAll();
            setText(t);
            navigator.clipboard?.writeText(t).then(
              () => setMsg({ tone: "ok", text: "Backup copied to clipboard." }),
              () => setMsg({ tone: "ok", text: "Backup is in the box below. Copy it with ⌘C or Ctrl+C." }),
            );
          }}
        >
          Copy backup
        </Button>
        <Button variant="soft" loading={busy === "restore"} disabled={busy !== null || !text.trim()} onClick={() => restore(text)}>
          {busy === "restore" ? "Restoring…" : "Restore from box"}
        </Button>
        <Button variant="soft" disabled={busy !== null} onClick={() => file.current?.click()}>
          Restore from file
        </Button>
        <input
          ref={file}
          type="file"
          accept="application/json,.json,.txt"
          hidden
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            if (!f) return;
            f.text().then((t) => {
              setText(t);
              restore(t);
            });
          }}
        />
        <Button
          variant="danger"
          loading={busy === "reset"}
          disabled={busy !== null}
          onClick={async () => {
            if (!armed) {
              setArmed(true);
              setMsg({
                tone: "error",
                text: DEMO
                  ? "This erases every logged day, check-in and garden flower in this browser."
                  : "This erases every logged day, check-in and garden flower from your account, on every device.",
              });
              setTimeout(() => setArmed(false), 4000);
              return;
            }
            setArmed(false);
            setBusy("reset");
            setMsg(null);
            try {
              await resetAll();
              setText("");
              setMsg({ tone: "ok", text: "Progress erased." });
            } catch (e) {
              fail(e);
            } finally {
              setBusy(null);
            }
          }}
        >
          {busy === "reset" ? "Erasing…" : armed ? "Tap again to erase all" : "Reset progress"}
        </Button>
      </div>
      <textarea className="ds-field__input mono" aria-label="Backup data" spellCheck={false} value={text} onChange={(e) => setText(e.target.value)} placeholder="Backup text appears here" />
      {msg?.tone === "error" ? (
        <Callout tone="error" icon={<Icon.Info />}>
          {msg.text}
        </Callout>
      ) : (
        <span aria-live="polite" style={{ fontWeight: 700, fontSize: "var(--fs-sm)" }}>
          {msg?.text}
        </span>
      )}
    </>
  );
}

export function KaylaView() {
  const P = CONTENT.profile.rows;
  const fullBody = DAYS.find((d) => d.type.startsWith("Full-Body Pilates & Calisthenics"))!;
  const runner = DAYS.find((d) => d.type.startsWith("Runner-Focused"))!;
  const circuits = [fullBody, runner].map((d) => ({ d, c: parseCircuit(d.desc)! }));

  return (
    <section className="view">
      <SectionHeader eyebrow="Athlete, course, pacing & fuel" title="Kayla's playbook" />
      <div>
        <Accordion title="Profile & benchmark" subtitle="Malibu Moves half · 2:18:40 · Riegel → 4:49" defaultOpen>
          <KeyValueGrid items={CONTENT.overviewKpis.map((k) => ({ k: k.label, v: k.value, p: k.sub }))} />
          <KeyValueGrid
            items={P.filter((r) => !r[0].startsWith("Benchmark Splits")).map((r) => ({
              k: r[0],
              v: r[1],
              p: `${r[2]} · ${r[4]}`,
            }))}
          />
          <div>
            <span className="t-eyebrow">Malibu Moves mile splits</span>
            <Splits />
            <p className="t-muted" style={{ fontSize: "var(--fs-sm)" }}>
              {P.find((r) => r[0].includes("10–13"))?.[3]} — the plan answers with progressive long runs and 45–60 g/hr gut training.
            </p>
          </div>
        </Accordion>

        <Accordion title="SF course strategy" subtitle="+1,148 ft gain · 5 segments · 10:52–11:27 /mi">
          <div className="segments">
            {CONTENT.course.rows.map((r, i) => (
              <div key={i} className="segment">
                <div className="segment__head">
                  <span className="segment__n">{i < 5 ? i + 1 : "Σ"}</span>
                  <div>
                    <b>{r[0].replace(/^Segment \d:\s*/, "")}</b>
                    <span className="t-muted">
                      {r[1]} · {r[2]}
                    </span>
                  </div>
                  <span className="ds-chip">{r[6]}</span>
                </div>
                <p>
                  <b>Pace:</b> {r[4]}
                </p>
                <p>
                  <b>Fuel:</b> {r[5]}
                </p>
                <p className="t-muted">{r[3]}</p>
              </div>
            ))}
          </div>
        </Accordion>

        <Accordion title="Pace & heart-rate zones" subtitle="Calibrated from the 2:18:40 benchmark">
          <DataTable
            minWidth={760}
            header={["Zone", "Pace", "HR / RPE", "Purpose", "When", "Feel"]}
            rows={ZONES.map((z) => [
              <span key="z" className="zone-cell">
                <i style={{ background: ZONE_COLOR[z.n] }} />Z{z.n} {z.name}
              </span>,
              <span key="p" className="nowrap">{z.pace}</span>,
              z.hr,
              z.purpose,
              z.sessions,
              z.feel,
            ])}
          />
        </Accordion>

        <Accordion title="Weekly rhythm" subtitle="Stage 1 (exam) vs Stage 2 (build)">
          <DataTable minWidth={860} header={CONTENT.microcycle.header.slice(0, 6)} rows={CONTENT.microcycle.rows.map((r) => [<b key="d">{r[0]}</b>, ...r.slice(1, 6)])} />
        </Accordion>

        <Accordion title="Wednesday Pilates & calisthenics" subtitle="Alternating weekly · 100% bodyweight · zero equipment">
          <div className="circuits">
            {circuits.map(({ d, c }) => (
              <div key={d.i} className="circuit">
                <b>{d.type}</b>
                <span className="t-muted">{c.intro}</span>
                <ol>
                  {c.items.map((it, i) => (
                    <li key={i}>{it}</li>
                  ))}
                </ol>
                <span className="t-muted">Focus: {d.note}</span>
              </div>
            ))}
          </div>
        </Accordion>

        <Accordion title="Nutrition by phase" subtitle="1,850 → 2,800 kcal · 1.8–2.2 g/kg protein">
          <KeyValueGrid items={CONTENT.nutritionKpis.map((k) => ({ k: k.label, v: k.value, p: k.sub }))} />
          <DataTable minWidth={860} header={CONTENT.macros.header} rows={CONTENT.macros.rows.map((r) => [<b key="p">{r[0]}</b>, ...r.slice(1)])} />
          <span className="t-eyebrow">Meal templates</span>
          <DataTable
            minWidth={900}
            header={["Meal", "When", "Exam day (Stage 1)", "Build day (Stage 2)", "Macros", "Tip"]}
            rows={CONTENT.meals.rows.map((r) => [<b key="m">{r[0]}</b>, r[1], r[2], r[3], r[4], r[6]])}
          />
        </Accordion>

        <Accordion title="Long-run gut training" subtitle="20 → 60 g carbs/hr, built week by week">
          <DataTable minWidth={860} header={CONTENT.gut.header} rows={CONTENT.gut.rows.map((r) => [<b key="l">{r[0]}</b>, ...r.slice(1)])} />
          <Callout icon={<Icon.Info />}>
            <b>Nothing new on race day.</b> Test every gel and pre-run meal on Saturday long runs first.
          </Callout>
        </Accordion>

        <Accordion title="Race day, hour by hour" subtitle="Sunday July 25, 2027 · 5:15 AM gun">
          <div className="race-tl">
            {CONTENT.raceDay.rows.map((r, i) => (
              <div key={i} className="race-tl__row">
                <div>
                  <b>{r[0]}</b>
                  <span>{r[1]}</span>
                </div>
                <div>
                  <p>
                    <b>{r[6]}</b>
                  </p>
                  <p>{r[2]}</p>
                  <p className="t-muted">
                    {r[3]} · {r[5]}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </Accordion>

        {!DEMO && (
          <>
          <Accordion title="Updates from Babe, the Developer" subtitle={`${UPDATES.length} note${UPDATES.length === 1 ? "" : "s"} · latest ${fmtShort(parseISO(UPDATES[0].date))}`} id="updates">
            <div className="devlog">
              {UPDATES.map((u) => (
                <UpdateNote key={u.id} update={u} />
              ))}
            </div>
          </Accordion>

          <Accordion title="Account" subtitle="Sign-in & sync">
            <Account />
          </Accordion>
          </>
        )}

        <Accordion title="Backup & restore" subtitle="Keep a copy of your progress">
          <Backup />
        </Accordion>
      </div>
    </section>
  );
}
