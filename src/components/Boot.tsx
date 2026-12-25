import { useCallback, useEffect, useState } from "react";
import { Button, Callout, Card, Icon, Spinner } from "../design-system";
import App from "../App";
import { SignInView } from "../views/SignInView";
import { PLAN } from "../lib/plan";
import { configError, friendlyError } from "../lib/supabase";
import { clearLocal, loadAll } from "../state/log";
import { loadPet } from "../state/pet";
import { touchPush } from "../state/push";
import { signOut, startAuth, useSession } from "../state/session";
import { isIdle } from "../state/sync";
import { useTheme } from "../state/useTheme";
import logo from "../assets/logo.png";

/** Keep the splash up at least this long so it doesn't flash on fast connections. */
const MIN_SPLASH = 450;

type Load = { state: "idle" | "loading" | "ready" } | { state: "error"; message: string };

/** First screen: logo + spinner while Supabase restores the session and fetches data. */
export function SplashScreen({ message = "Loading your plan…" }: { message?: string }) {
  return (
    <div className="splash" role="status" aria-live="polite">
      <div className="splash__mark">
        <Spinner size={124} className="splash__ring" />
        <img src={logo} alt="" width={88} height={88} />
      </div>
      <b className="splash__title">Road to SF</b>
      <span className="splash__msg">{message}</span>
    </div>
  );
}

/** Session + data gate in front of the app: splash → sign in → load error → app. */
export function Boot() {
  useTheme(); // applies the theme on the splash and sign-in screens too
  const session = useSession();
  const userId = session.status === "signedIn" ? session.userId : null;
  const [load, setLoad] = useState<Load>({ state: "idle" });
  const [minDone, setMinDone] = useState(false);

  useEffect(() => {
    startAuth();
    const t = window.setTimeout(() => setMinDone(true), MIN_SPLASH);
    return () => window.clearTimeout(t);
  }, []);

  const fetchAll = useCallback(() => {
    setLoad({ state: "loading" });
    loadAll().then(
      () => {
        setLoad({ state: "ready" });
        void loadPet(); // never blocks the app: the Pet tab shows its own loading and errors
        void touchPush();
      },
      (e: unknown) => setLoad({ state: "error", message: friendlyError(e) }),
    );
  }, []);

  useEffect(() => {
    if (userId) fetchAll();
    else {
      clearLocal();
      setLoad({ state: "idle" });
    }
  }, [userId, fetchAll]);

  // Pick up changes made on another device when the tab comes back (skipped while local edits are unsaved).
  useEffect(() => {
    if (load.state !== "ready") return;
    const on = () => {
      if (document.visibilityState === "visible" && isIdle()) loadAll().then(loadPet).then(touchPush).catch(() => {});
    };
    document.addEventListener("visibilitychange", on);
    return () => document.removeEventListener("visibilitychange", on);
  }, [load.state]);

  if (configError) return <BootError title="Almost there" message={configError} />;
  if (!minDone || session.status === "loading") return <SplashScreen />;
  if (session.status === "signedOut") return <SignInView />;
  if (load.state === "error")
    return <BootError title="Couldn't load your progress" message={load.message} onRetry={fetchAll} email={session.email} />;
  if (load.state !== "ready") return <SplashScreen />;
  return <App key={PLAN.id} />;
}

function BootError({ title, message, onRetry, email }: { title: string; message: string; onRetry?: () => void; email?: string }) {
  const [leaving, setLeaving] = useState(false);
  return (
    <main className="wrap boot">
      <Card size="lg" className="boot__card">
        <img className="boot__logo" src={logo} alt="" width={64} height={64} />
        <h1 className="boot__title">{title}</h1>
        <Callout tone="error" icon={<Icon.Info />}>
          {message}
        </Callout>
        {onRetry && <p className="t-secondary">Check your connection and try again. Nothing you logged is lost: it's stored in your account.</p>}
        <div className="chips">
          {onRetry && (
            <Button variant="primary" onClick={onRetry}>
              Try again
            </Button>
          )}
          {email && (
            <Button
              variant="soft"
              loading={leaving}
              onClick={() => {
                setLeaving(true);
                signOut().catch(() => setLeaving(false));
              }}
            >
              Sign out of {email}
            </Button>
          )}
        </div>
      </Card>
    </main>
  );
}
