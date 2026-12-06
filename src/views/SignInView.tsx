import { useState, type FormEvent } from "react";
import { Button, Callout, Card, Icon, TextField } from "../design-system";
import { signInWithEmail, verifyEmailCode } from "../state/session";
import { friendlyError } from "../lib/supabase";
import logo from "../assets/logo.png";

type Step =
  | { name: "email"; busy: boolean; error?: string }
  | { name: "sent"; busy: "code" | "resend" | null; error?: string; resent?: boolean };

const msg = friendlyError;

/** Magic-link sign-in. The email also works with a 6-digit code, for the home-screen app. */
export function SignInView() {
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [step, setStep] = useState<Step>({ name: "email", busy: false });

  const send = async (e?: FormEvent) => {
    e?.preventDefault();
    const addr = email.trim();
    if (!addr) return;
    setStep({ name: "email", busy: true });
    try {
      await signInWithEmail(addr);
      setStep({ name: "sent", busy: null });
    } catch (err) {
      setStep({ name: "email", busy: false, error: msg(err) });
    }
  };

  const resend = async () => {
    setStep({ name: "sent", busy: "resend" });
    try {
      await signInWithEmail(email.trim());
      setStep({ name: "sent", busy: null, resent: true });
    } catch (err) {
      setStep({ name: "sent", busy: null, error: msg(err) });
    }
  };

  const verify = async (e: FormEvent) => {
    e.preventDefault();
    if (code.trim().length < 6) return;
    setStep({ name: "sent", busy: "code" });
    try {
      await verifyEmailCode(email.trim(), code.trim());
      // Success flips the session; Boot takes over from here.
    } catch (err) {
      setStep({ name: "sent", busy: null, error: msg(err) });
    }
  };

  return (
    <main className="wrap boot">
      <Card size="lg" className="boot__card">
        <img className="boot__logo" src={logo} alt="" width={64} height={64} />
        <h1 className="boot__title">Road to SF</h1>
        {step.name === "email" ? (
          <form className="boot__form" onSubmit={send}>
            <p className="t-secondary">Sign in to see your plan. Your progress is saved to your account, so it's the same on your phone and laptop.</p>
            <TextField
              label="Email"
              type="email"
              autoComplete="email"
              inputMode="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              disabled={step.busy}
            />
            {step.error && (
              <Callout tone="error" icon={<Icon.Info />}>
                {step.error}
              </Callout>
            )}
            <Button type="submit" variant="primary" size="lg" block loading={step.busy}>
              {step.busy ? "Sending…" : "Email me a sign-in link"}
            </Button>
          </form>
        ) : (
          <form className="boot__form" onSubmit={verify}>
            <Callout icon={<Icon.Check />}>
              <b>Check your inbox.</b> We sent a sign-in link to {email.trim()}. Open it on this device.
            </Callout>
            <TextField
              label="Or enter the 6-digit code from the email"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={10}
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
              placeholder="123456"
              disabled={step.busy === "code"}
            />
            {step.error && (
              <Callout tone="error" icon={<Icon.Info />}>
                {step.error}
              </Callout>
            )}
            {step.resent && !step.error && (
              <span className="t-muted" aria-live="polite" style={{ fontSize: "var(--fs-sm)" }}>
                Sent another email.
              </span>
            )}
            <Button type="submit" variant="primary" block loading={step.busy === "code"} disabled={code.length < 6 || step.busy !== null}>
              Sign in with code
            </Button>
            <div className="chips">
              <Button variant="ghost" size="sm" loading={step.busy === "resend"} disabled={step.busy !== null} onClick={resend}>
                Resend email
              </Button>
              <Button
                variant="ghost"
                size="sm"
                disabled={step.busy !== null}
                onClick={() => {
                  setCode("");
                  setStep({ name: "email", busy: false });
                }}
              >
                Use a different email
              </Button>
            </div>
          </form>
        )}
      </Card>
    </main>
  );
}
