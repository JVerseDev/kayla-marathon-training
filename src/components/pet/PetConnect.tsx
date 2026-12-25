import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { Button, Callout, Card, Icon, PixelItem, Sheet, Spinner, TextField } from "../../design-system";
import { DEMO } from "../../lib/mode";
import { joinHome } from "../../state/pet";
import { disablePush, enablePush, pushState, testPush, type PushState } from "../../state/push";
import { PUBLIC_KEY, RUN_SHORTCUT, SHORTCUT_LINK, SHORTCUT_NAME, STEPS_URL, getStepKey, newStepKey, type StepKey } from "../../state/steps";

/* Setting things up between people and phones: joining, Apple Health steps, reminders. */

const message = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong. Try again.");
const Problem = ({ children }: { children: ReactNode }) => (
  <Callout tone="error" icon={<Icon.Info />}>
    {children}
  </Callout>
);

function CopyRow({ label, value, hide }: { label: string; value: string; hide?: boolean }) {
  const [state, setState] = useState<"" | "Copied" | "Hold to copy">("");
  return (
    <div className="pet-copy">
      <span>
        <small className="t-muted">{label}</small>
        <code>{hide ? `${value.slice(0, 14)}…` : value}</code>
      </span>
      <Button size="sm" variant="soft" onClick={() => (navigator.clipboard ? navigator.clipboard.writeText(value).then(() => setState("Copied"), () => setState("Hold to copy")) : setState("Hold to copy"))}>
        {state || "Copy"}
      </Button>
    </div>
  );
}

/* ---------- one home, two people ---------- */

export function InviteCard({ code, name }: { code: string; name: string }) {
  return (
    <Card size="lg" variant="tint">
      <h2 className="h-card">Raise {name} together</h2>
      <p className="t-secondary">On the other phone, open the Pet tab, find “Have an invite code?” and type this in.</p>
      <CopyRow label="Invite code" value={code} />
    </Card>
  );
}

/** `leaving`: the pet you'd give up by joining someone else's home. */
export function JoinCard({ leaving }: { leaving?: string }) {
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sure, setSure] = useState(false);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (leaving && !sure) return setSure(true);
    setBusy(true);
    setError("");
    try {
      await joinHome(code, !!leaving);
      window.scrollTo(0, 0);
    } catch (x) {
      setError(message(x));
      setSure(false);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Card size="lg">
      <h3 className="h-card">Have an invite code?</h3>
      <p className="t-secondary">{leaving ? "Join the pet on the other phone instead of raising this one." : "If a pet is already waiting for you, type the code from the other phone instead of adopting a new one."}</p>
      <form className="pet-inline" onSubmit={submit}>
        <TextField
          label="Invite code"
          value={code}
          maxLength={6}
          autoCapitalize="characters"
          autoCorrect="off"
          autoComplete="off"
          onChange={(e) => {
            setCode(e.target.value.toUpperCase());
            setSure(false);
          }}
        />
        <Button type="submit" variant={sure ? "danger" : "soft"} loading={busy} disabled={code.trim().length < 6}>
          {sure ? "Yes, join" : "Join"}
        </Button>
      </form>
      {sure && (
        <Callout tone="error" icon={<Icon.Info />}>
          {leaving} and everything you've earned here will be gone for good. Join the other pet?
        </Callout>
      )}
      {error && <Problem>{error}</Problem>}
    </Card>
  );
}

/* ---------- Apple Health ---------- */

const sinceText = (iso: string) => new Date(iso).toLocaleString([], { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });

/** Whether the Shortcut is connected. `undefined` while checking. */
export function useStepKey() {
  const [key, setKey] = useState<StepKey | null | undefined>(undefined);
  const refresh = () => getStepKey().then(setKey, () => setKey(null));
  useEffect(() => {
    if (!DEMO) void refresh();
  }, []);
  return { key, refresh };
}
export const SyncSteps = ({ connected, onConnect }: { connected: boolean; onConnect: () => void }) =>
  connected ? (
    <Button size="sm" variant="soft" icon={<PixelItem id="shoe" scale={1} />} onClick={() => (window.location.href = RUN_SHORTCUT)}>
      Sync steps
    </Button>
  ) : (
    <Button size="sm" variant="soft" icon={<PixelItem id="shoe" scale={1} />} onClick={onConnect}>
      Connect Apple Health
    </Button>
  );

export function HealthSheet({ open, onClose, info, onChanged }: { open: boolean; onClose: () => void; info: StepKey | null | undefined; onChanged: () => void }) {
  const [key, setKey] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const make = async () => {
    setBusy(true);
    setError("");
    try {
      setKey(await newStepKey());
      onChanged();
    } catch (e) {
      setError(message(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Sheet open={open} onClose={onClose} eyebrow="Apple Health" label="Connect Apple Health">
      <p className="t-secondary">Your iPhone's Shortcuts app can read your steps and send them to the pet. Only the step count is sent. Set it up once, on the phone that counts your steps.</p>
      {info?.lastUsedAt && (
        <Callout icon={<Icon.Check />}>
          <b>Connected.</b> Last steps arrived {sinceText(info.lastUsedAt)}.
        </Callout>
      )}
      {!key ? (
        <>
          <Button variant="primary" size="lg" block loading={busy} onClick={make}>
            {info ? "Make a new key" : "Start"}
          </Button>
          {info && <p className="t-muted">A new key replaces the old one, so the Shortcut on your phone will need it too.</p>}
        </>
      ) : (
        <>
          <Card size="lg">
            <h3 className="h-card">Your private key</h3>
            <p className="t-secondary">Shown only this once. It can add steps for you and do nothing else.</p>
            <CopyRow label="Key" value={key} hide />
          </Card>
          {SHORTCUT_LINK ? (
            <Card size="lg">
              <h3 className="h-card">Get the Shortcut</h3>
              <p className="t-secondary">Copy the key first. When you add the Shortcut it asks for the key: paste it in.</p>
              <a className="ds-btn ds-btn--primary ds-btn--block" href={SHORTCUT_LINK} target="_blank" rel="noreferrer">
                Add the Shortcut
              </a>
            </Card>
          ) : (
            <Card size="lg">
              <h3 className="h-card">Build the Shortcut</h3>
              <ol className="pet-steps">
                <li>
                  In the Shortcuts app tap <b>+</b> and name it <b>{SHORTCUT_NAME}</b>.
                </li>
                <li>
                  Add <b>Find Health Samples</b>. Type is <b>Steps</b>, Start Date is <b>today</b>.
                </li>
                <li>
                  Add <b>Calculate Statistics</b> and choose <b>Sum</b>.
                </li>
                <li>
                  Add <b>Get Contents of URL</b> with this address, then set Method to <b>POST</b>.
                  <CopyRow label="Address" value={STEPS_URL} />
                </li>
                <li>
                  Under Headers add <b>apikey</b>.
                  <CopyRow label="apikey" value={PUBLIC_KEY} hide />
                </li>
                <li>
                  Request Body is <b>JSON</b>. Add two Text fields: <b>p_key</b> with your private key, and <b>p_today</b> with the <b>Sum</b> from step 3.
                </li>
                <li>
                  Add <b>Show Notification</b> with <b>Contents of URL</b>, so you see that it worked.
                </li>
              </ol>
            </Card>
          )}
          <Card size="lg">
            <h3 className="h-card">Make it automatic</h3>
            <p className="t-secondary">
              In Shortcuts → Automation, add one that runs {SHORTCUT_NAME} every evening, and set it to <b>Run Immediately</b>. The phone has to be unlocked for Health to answer, so pick a time you usually have it in hand.
            </p>
          </Card>
          <Button variant="primary" size="lg" block onClick={() => (window.location.href = RUN_SHORTCUT)}>
            Try it now
          </Button>
        </>
      )}
      {error && <Problem>{error}</Problem>}
    </Sheet>
  );
}

/* ---------- reminders ---------- */

const PUSH_TEXT: Record<PushState, string> = {
  on: "On for this phone. At most one a day, never at night, and only when there's something to do.",
  off: "A gentle nudge when the pet needs you or there's good news. At most one a day, never at night.",
  denied: "Notifications are blocked for this app. Turn them on in your phone's (or browser's) notification settings, then come back.",
  install: "On iPhone, reminders work from the Home Screen app. In Safari tap Share → Add to Home Screen, then open it from there.",
  unsupported: "This browser can't show reminders, or they aren't set up yet.",
};
export function RemindersCard() {
  const [state, setState] = useState<PushState | null>(null);
  const [busy, setBusy] = useState<"" | "switch" | "test">("");
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  useEffect(() => {
    pushState().then(setState, () => setState("unsupported"));
  }, []);
  const run = async (what: "switch" | "test", f: () => Promise<void>) => {
    setBusy(what);
    setError("");
    setSent(false);
    try {
      await f();
    } catch (e) {
      setError(message(e));
    } finally {
      setBusy("");
    }
  };
  return (
    <Card size="lg">
      <h3 className="h-card">Reminders</h3>
      {state === null ? <Spinner size={20} label="Checking reminders" /> : <p className="t-secondary">{PUSH_TEXT[state]}</p>}
      {state === "off" && (
        <Button variant="primary" block loading={busy === "switch"} onClick={() => run("switch", async () => setState(await enablePush()))}>
          Turn on reminders
        </Button>
      )}
      {state === "on" && (
        <div className="chips">
          <Button variant="soft" loading={busy === "test"} disabled={!!busy} onClick={() => run("test", async () => setSent((await testPush(), true)))}>
            {sent ? "Sent!" : "Send a test"}
          </Button>
          <Button variant="ghost" loading={busy === "switch"} disabled={!!busy} onClick={() => run("switch", async () => setState(await disablePush()))}>
            Turn off
          </Button>
        </div>
      )}
      {error && <Problem>{error}</Problem>}
    </Card>
  );
}
