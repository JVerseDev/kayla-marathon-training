import { useRef, useState } from "react";
import { Button, Callout, Field, Pix, TextArea } from "../design-system/pocket";
import { DEMO } from "../lib/mode";
import { friendlyError } from "../lib/supabase";
import { exportAll, importAll, resetAll } from "../state/log";
import { setPassword, signOut, useSession } from "../state/session";
import { replayTour } from "../state/firstOpen";
import { replayWelcome } from "../state/welcome";

/* What's yours in the Locker, the same on both tabs: the account and the backup. */

export function Account() {
  const session = useSession();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  if (session.status !== "signedIn") return null;
  return (
    <>
      <p>
        Signed in as <b>{session.email}</b>. Your log, check-ins, garden and theme are saved to this account and sync across devices.
      </p>
      {err && (
        <Callout tone="error" icon={<Pix name="info" />}>
          {err}
        </Callout>
      )}
      <PasswordForm email={session.email} />
      <div className="you__row">
        <Button variant="secondary" onClick={replayWelcome}>
          Replay the welcome guide
        </Button>
        <Button variant="secondary" onClick={replayTour}>
          What's new, once more
        </Button>
        <Button
          variant="secondary"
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
      className="you__form"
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
      <Field
        label="Set a new password"
        type="password"
        autoComplete="new-password"
        minLength={MIN_PASSWORD}
        value={pw}
        onChange={(e) => setPw(e.target.value)}
        placeholder={`At least ${MIN_PASSWORD} characters`}
        disabled={busy}
        hint={tooShort ? `${MIN_PASSWORD - pw.length} more characters to go.` : undefined}
      />
      {msg?.tone === "error" ? (
        <Callout tone="error" icon={<Pix name="info" />}>
          {msg.text}
        </Callout>
      ) : (
        msg && (
          <b aria-live="polite">{msg.text}</b>
        )
      )}
      <div className="you__row">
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
      <p>
        {DEMO ? "This is a demo, so progress is saved only in this browser." : "Progress is saved to your account and syncs across devices."} A backup is a
        copy you can keep, or use to restore days you erased.
      </p>
      <div className="you__row">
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
        <Button variant="secondary" loading={busy === "restore"} disabled={busy !== null || !text.trim()} onClick={() => restore(text)}>
          {busy === "restore" ? "Restoring…" : "Restore from box"}
        </Button>
        <Button variant="secondary" disabled={busy !== null} onClick={() => file.current?.click()}>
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
      <TextArea label="Backup data" className="you__backup" spellCheck={false} value={text} onChange={(e) => setText(e.target.value)} placeholder="Backup text appears here" />
      {msg?.tone === "error" ? (
        <Callout tone="error" icon={<Pix name="info" />}>
          {msg.text}
        </Callout>
      ) : (
        <b aria-live="polite">{msg?.text}</b>
      )}
    </>
  );
}
