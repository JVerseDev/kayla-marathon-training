import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { PixelItem } from "../../design-system";
import { Button, Callout, Field, Fold, Loader, Panel, Pix, Sheet } from "../../design-system/pocket";
import { DEMO } from "../../lib/mode";
import { PLAN } from "../../lib/plan";
import { joinHome } from "../../state/pet";
import { disablePush, enablePush, pushState, testPush, type PushState } from "../../state/push";
import { PUBLIC_KEY, RUN_SHORTCUT, SHORTCUT_LINK, SHORTCUT_NAME, STEPS_URL, getStepKey, newStepKey, resetStepKey, type StepKey } from "../../state/steps";

/* Setting things up between people and phones: joining, Apple Health steps, reminders. */

const message = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong. Try again.");
const Problem = ({ children }: { children: ReactNode }) => (
  <Callout tone="error" icon={<Pix name="info" />}>
    {children}
  </Callout>
);

function CopyRow({ label, value, hide }: { label: string; value: string; hide?: boolean }) {
  const [state, setState] = useState<"" | "Copied" | "Hold to copy">("");
  return (
    <div className="pet-copy">
      <span>
        <small>{label}</small>
        <code>{hide ? `${value.slice(0, 14)}…` : value}</code>
      </span>
      <Button size="sm" variant="secondary" onClick={() => (navigator.clipboard ? navigator.clipboard.writeText(value).then(() => setState("Copied"), () => setState("Hold to copy")) : setState("Hold to copy"))}>
        {state || "Copy"}
      </Button>
    </div>
  );
}

/* ---------- one home, two people ---------- */

export function InviteCard({ code, name }: { code: string; name: string }) {
  return (
    <Panel variant="tint">
      <h2 className="pk-panel__title">Raise {name} together</h2>
      <p className="pk-second">On {PLAN.partner}'s phone, open the Pet tab, find “Have an invite code?” and type this in.</p>
      <CopyRow label="Invite code" value={code} />
    </Panel>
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
    <Panel>
      <h3 className="pk-panel__title">Have an invite code?</h3>
      <p className="pk-second">{leaving ? "Join the pet on the other phone instead of raising this one." : `Type the code from ${PLAN.partner}'s Pet tab.`}</p>
      <form className="pet-inline" onSubmit={submit}>
        <Field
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
        <Button type="submit" variant={sure ? "danger" : "secondary"} loading={busy} disabled={code.trim().length < 6}>
          {sure ? "Yes, join" : "Join"}
        </Button>
      </form>
      {sure && (
        <Callout tone="error" icon={<Pix name="info" />}>
          {leaving} and everything you've earned here will be gone for good. Join the other pet?
        </Callout>
      )}
      {error && <Problem>{error}</Problem>}
    </Panel>
  );
}

/* ---------- Apple Health ---------- */

export const sinceText = (iso: string) => new Date(iso).toLocaleString([], { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });

/** Whether the Shortcut is connected. `undefined` while checking. */
export function useStepKey() {
  const [key, setKey] = useState<StepKey | null | undefined>(undefined);
  const refresh = () => getStepKey().then(setKey, () => setKey((k) => k ?? null));
  useEffect(() => {
    if (DEMO) return;
    void refresh();
    // Coming back from the Shortcuts app: show whether the steps arrived.
    const on = () => document.visibilityState === "visible" && void refresh();
    document.addEventListener("visibilitychange", on);
    return () => document.removeEventListener("visibilitychange", on);
  }, []);
  return { key, refresh };
}
export const SyncSteps = ({ connected, onConnect }: { connected: boolean; onConnect: () => void }) =>
  connected ? (
    <Button size="sm" variant="secondary" icon={<PixelItem id="shoe" scale={1} />} onClick={() => (window.location.href = RUN_SHORTCUT)}>
      Sync steps
    </Button>
  ) : (
    <Button size="sm" variant="secondary" icon={<PixelItem id="shoe" scale={1} />} onClick={onConnect}>
      Connect Apple Health
    </Button>
  );

/** Apple Health in the pet's settings: set it up, or start over. */
export function HealthCard({ info, onOpen, onChanged }: { info: StepKey | null | undefined; onOpen: () => void; onChanged: () => Promise<void> }) {
  const [sure, setSure] = useState(false);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");
  const reset = async () => {
    setBusy(true);
    setError("");
    try {
      await resetStepKey();
      await onChanged();
      setDone(true);
      setSure(false);
    } catch (e) {
      setError(message(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Panel>
      <h3 className="pk-panel__title">Apple Health</h3>
      <p className="pk-second">
        {info?.lastUsedAt ? `Your steps arrive through the Shortcut on your phone. Last time: ${sinceText(info.lastUsedAt)}.` : info ? "Almost there. No steps have arrived yet." : "Send your daily steps to the pet automatically."}
      </p>
      {done && !info && (
        <Callout icon={<Pix name="check" />}>
          <b>Step sync is reset.</b> In the Shortcuts app, delete the old {SHORTCUT_NAME} shortcut and its automation. Then connect again here.
        </Callout>
      )}
      <Button variant="secondary" block disabled={busy} onClick={onOpen}>
        {info ? "Shortcut setup" : "Connect Apple Health"}
      </Button>
      {info && !sure && (
        <Button variant="quiet" block onClick={() => setSure(true)}>
          Reset step sync
        </Button>
      )}
      {info && sure && (
        <>
          <Callout icon={<Pix name="info" />}>The Shortcut on your phone will stop working until you set it up again. Steps already saved stay. If today's number is wrong, fix it with “Edit steps” on the Pet tab.</Callout>
          <div className="pet-row">
            <Button variant="danger" loading={busy} onClick={reset}>
              Yes, reset
            </Button>
            <Button variant="quiet" disabled={busy} onClick={() => setSure(false)}>
              Cancel
            </Button>
          </div>
        </>
      )}
      {error && <Problem>{error}</Problem>}
    </Panel>
  );
}

/** One part of the recipe. Steps are numbered straight through all the parts, so `from` is the first number. */
const Part = ({ title, from, children }: { title: string; from: number; children: ReactNode }) => (
  <Panel>
    <h3 className="pk-panel__title">{title}</h3>
    <ol className="pet-steps" start={from}>
      {children}
    </ol>
  </Panel>
);

const Automate = ({ from }: { from: number }) => (
  <Part title="Make it run every day" from={from}>
    <li>
      In Shortcuts, open the <b>Automation</b> tab at the bottom and tap <b>+</b>.
    </li>
    <li>
      Choose <b>Time of Day</b>. Pick an evening time when you usually have your phone in hand (it has to be unlocked), and choose <b>Daily</b>.
    </li>
    <li>
      Choose <b>Run Immediately</b>, then tap <b>Next</b>.
    </li>
    <li>
      Choose <b>{SHORTCUT_NAME}</b>.
    </li>
  </Part>
);

/** Every tap in the Shortcuts app. `secret` is the private key, while it can still be shown. */
function ShortcutGuide({ secret }: { secret?: string }) {
  return (
    <>
      <p className="pk-second">Switch between this screen and the Shortcuts app as you go. Some words may look a little different on your iPhone.</p>
      <Part title="Create the Shortcut" from={1}>
        <li>
          Open the <b>Shortcuts</b> app and tap <b>+</b> at the top right.
        </li>
        <li>
          Tap the name at the top, choose <b>Rename</b>, and type <b>{SHORTCUT_NAME}</b>. It has to match exactly.
        </li>
      </Part>
      <Part title="Read your steps" from={3}>
        <li>
          Tap <b>Search Actions</b>, type <b>Find Health Samples</b>, and tap it.
        </li>
        <li>
          In the new block, tap the word after <b>Type</b> and choose <b>Steps</b>.
        </li>
        <li>
          On the <b>Start Date</b> line, change the middle part to <b>is today</b>. No such line? Tap <b>Add Filter</b> first.
        </li>
        <li>
          Wear an Apple Watch? Tap <b>Add Filter</b>, choose <b>Source</b>, leave it on <b>is</b>, and pick your Watch. Otherwise steps that your iPhone and your Watch both counted are added twice. No Watch? Skip this one.
        </li>
      </Part>
      <Part title="Add them up" from={7}>
        <li>
          Search for <b>Calculate Statistics</b> and tap it.
        </li>
        <li>
          Tap <b>Average</b> and change it to <b>Sum</b>.
        </li>
      </Part>
      <Part title="Send them to your pet" from={9}>
        <li>
          Search for <b>Get Contents of URL</b> and tap it.
        </li>
        <li>
          Copy this address, then paste it in the <b>URL</b> spot.
          <CopyRow label="Address" value={STEPS_URL} />
        </li>
        <li>
          Tap the small <b>arrow</b> on that block to see more options.
        </li>
        <li>
          Tap <b>Method</b> and change GET to <b>POST</b>.
        </li>
        <li>
          Tap <b>Headers</b>, then <b>Add new header</b>. On the left type <b>apikey</b>. On the right paste this.
          <CopyRow label="apikey" value={PUBLIC_KEY} hide />
        </li>
        <li>
          Check that <b>Request Body</b> says <b>JSON</b>.
        </li>
        <li>
          Tap <b>Add new field</b>, then <b>Text</b>. On the left type <b>p_key</b>. On the right paste your private key.
          {secret ? <CopyRow label="Private key" value={secret} hide /> : <p className="pk-second">Your key was shown only once. If you didn't save it in the Shortcut, tap “Make a new key” above.</p>}
        </li>
        <li>
          Tap <b>Add new field</b>, then <b>Text</b> again. On the left type <b>p_today</b>. Tap the right side, choose <b>Select Variable</b> above the keyboard, and tap the <b>Sum</b> result. It should turn into a colored bubble.
        </li>
      </Part>
      <Part title="Show that it worked" from={17}>
        <li>
          Search for <b>Show Notification</b> and tap it.
        </li>
        <li>
          Clear the text in it, choose <b>Select Variable</b>, and tap <b>Contents of URL</b>.
        </li>
        <li>
          Tap <b>▶</b> to try it, and <b>Allow</b> everything it asks for. You should see your steps and “steps sent”, with about the same number as in the Health app. Then tap <b>Done</b>.
        </li>
      </Part>
      <Automate from={20} />
    </>
  );
}

const HealthHelp = () => (
  <Fold title="Something not right?" label="Common fixes">
    <ul className="pet-steps">
      <li>
        <b>“Key is no longer valid”:</b> making a new key turns off the old one. Paste the newest key next to p_key.
      </li>
      <li>
        <b>An error, or nothing happens:</b> check that apikey, p_key and p_today are all lowercase with no spaces, and that Method is POST.
      </li>
      <li>
        <b>0 steps:</b> check that Type is Steps, the date is today, and p_today holds the Sum bubble, not typed words. Shortcuts also needs permission to read Steps in the Health app.
      </li>
      <li>
        <b>Too many steps:</b> your iPhone's and your Apple Watch's steps are being added together. In Find Health Samples, tap <b>Add Filter</b>, choose <b>Source</b>, leave it on <b>is</b>, and pick your Watch. If that gives 0 steps, change it to <b>is not</b> and pick your iPhone. Then tap the pet's name, tap “Edit steps”, and type in today's number from the Health app. Syncing never lowers it by itself.
      </li>
      <li>
        <b>Want to start over?</b> Tap the pet's name, then “Reset step sync”.
      </li>
    </ul>
  </Fold>
);

export function HealthSheet({ open, onClose, info, onChanged }: { open: boolean; onClose: () => void; info: StepKey | null | undefined; onChanged: () => void }) {
  const [key, setKey] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  // After a reset the key on screen is dead: go back to the start.
  useEffect(() => {
    if (info === null) setKey("");
  }, [info]);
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
    <Sheet open={open} onClose={onClose} eyebrow="Apple Health" title="Connect Apple Health">
      <p className="pk-second">Your iPhone's Shortcuts app can read your steps and send them to the pet. Only the step count is sent. Set it up once, on the phone that counts your steps.</p>
      {info?.lastUsedAt && (
        <Callout icon={<Pix name="check" />}>
          <b>Connected.</b> Last steps arrived {sinceText(info.lastUsedAt)}.
        </Callout>
      )}
      {!key ? (
        <>
          <Button variant="primary" size="lg" block loading={busy} onClick={make}>
            {info ? "Make a new key" : "Start"}
          </Button>
          {info && <p className="pk-second">A new key replaces the old one, so the Shortcut on your phone will need it too.</p>}
          {info && !SHORTCUT_LINK && (
            <Fold title="Show the setup steps" label="Every tap in the Shortcuts app">
              <ShortcutGuide />
            </Fold>
          )}
        </>
      ) : (
        <>
          <Panel>
            <h3 className="pk-panel__title">Your private key</h3>
            <p className="pk-second">Shown only this once, so keep this screen open until you're done. It can add steps for you and do nothing else.</p>
            <CopyRow label="Private key" value={key} hide />
          </Panel>
          {SHORTCUT_LINK ? (
            <>
              <Panel>
                <h3 className="pk-panel__title">Get the Shortcut</h3>
                <p className="pk-second">Copy the key first. When you add the Shortcut it asks for the key: paste it in.</p>
                <a className="pk-btn pk-btn--primary pk-btn--block" href={SHORTCUT_LINK} target="_blank" rel="noreferrer">
                  Add the Shortcut
                </a>
              </Panel>
              <Automate from={1} />
            </>
          ) : (
            <ShortcutGuide secret={key} />
          )}
          <Button variant="primary" size="lg" block onClick={() => (window.location.href = RUN_SHORTCUT)}>
            Try it now
          </Button>
        </>
      )}
      {error && <Problem>{error}</Problem>}
      {(key || info) && <HealthHelp />}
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
    <Panel>
      <h3 className="pk-panel__title">Reminders</h3>
      {state === null ? <Loader label="Checking reminders" /> : <p className="pk-second">{PUSH_TEXT[state]}</p>}
      {state === "off" && (
        <Button variant="primary" block loading={busy === "switch"} onClick={() => run("switch", async () => setState(await enablePush()))}>
          Turn on reminders
        </Button>
      )}
      {state === "on" && (
        <div className="pet-row">
          <Button variant="secondary" loading={busy === "test"} disabled={!!busy} onClick={() => run("test", async () => setSent((await testPush(), true)))}>
            {sent ? "Sent!" : "Send a test"}
          </Button>
          <Button variant="quiet" loading={busy === "switch"} disabled={!!busy} onClick={() => run("switch", async () => setState(await disablePush()))}>
            Turn off
          </Button>
        </div>
      )}
      {error && <Problem>{error}</Problem>}
    </Panel>
  );
}
