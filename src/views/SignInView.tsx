import { useState, type FormEvent } from "react";
import { Button, Callout, Card, Icon, TextField } from "../design-system";
import { signInWithEmail, signInWithPassword, verifyEmailCode } from "../state/session";
import { friendlyError } from "../lib/supabase";
import logo from "../assets/logo.png";

type Step =
  | { name: "password"; busy: boolean; error?: string }
  | { name: "link"; busy: boolean; error?: string }
  | { name: "sent"; busy: "code" | "resend" | null; error?: string; resent?: boolean };

const msg = friendlyError;

/**
 * Sign-in: email + password first (no email sent — works in the home-screen app and avoids
 * Supabase's email limits). Fallback: email a sign-in link (also accepts a 6-digit code if the
 * email template includes one), for a forgotten password or an account without one yet.
 */
export function SignInView() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [step, setStep] = useState<Step>({ name: "password", busy: false });

  const signIn = async (e: FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) return;
    setStep({ name: "password", busy: true });
    try {
      await signInWithPassword(email.trim(), password);
      // Success flips the session; Boot takes over from here.
    } catch (err) {
      setStep({ name: "password", busy: false, error: msg(err) });
    }
  };

  const send = async (e?: FormEvent) => {
    e?.preventDefault();
    const addr = email.trim();
    if (!addr) return;
    setStep({ name: "link", busy: true });
    try {
      await signInWithEmail(addr);
      setStep({ name: "sent", busy: null });
    } catch (err) {
      setStep({ name: "link", busy: false, error: msg(err) });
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
    } catch (err) {
      setStep({ name: "sent", busy: null, error: msg(err) });
    }
  };

  const emailField = (disabled: boolean) => (
    <TextField
      label="Email"
      type="email"
      autoComplete="username"
      inputMode="email"
      required
      value={email}
      onChange={(e) => setEmail(e.target.value)}
      placeholder="you@example.com"
      disabled={disabled}
    />
  );
  const errorBox = (text?: string) =>
    text && (
      <Callout tone="error" icon={<Icon.Info />}>
        {text}
      </Callout>
    );

  return (
    <main className="wrap boot">
      <Card size="lg" className="boot__card">
        <img className="boot__logo" src={logo} alt="" width={64} height={64} />
        <h1 className="boot__title">Road to SF</h1>

        {step.name === "password" && (
          <form className="boot__form" onSubmit={signIn}>
            <p className="t-secondary">Sign in to see your plan. Your progress is saved to your account, so it's the same on your phone and laptop.</p>
            {emailField(step.busy)}
            <TextField
              label="Password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={step.busy}
            />
            {errorBox(step.error)}
            <Button type="submit" variant="primary" size="lg" block loading={step.busy} disabled={!email.trim() || !password}>
              {step.busy ? "Signing in…" : "Sign in"}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              disabled={step.busy}
              onClick={() => {
                setPassword("");
                setStep({ name: "link", busy: false });
              }}
            >
              Forgot password? Email me a sign-in link
            </Button>
          </form>
        )}

        {step.name === "link" && (
          <form className="boot__form" onSubmit={send}>
            <p className="t-secondary">We'll email you a link that signs you in. Once you're in, you can set a new password in the Kayla tab.</p>
            {emailField(step.busy)}
            {errorBox(step.error)}
            <Button type="submit" variant="primary" size="lg" block loading={step.busy}>
              {step.busy ? "Sending…" : "Email me a sign-in link"}
            </Button>
            <Button variant="ghost" size="sm" disabled={step.busy} onClick={() => setStep({ name: "password", busy: false })}>
              Back to password sign-in
            </Button>
          </form>
        )}

        {step.name === "sent" && (
          <form className="boot__form" onSubmit={verify}>
            <Callout icon={<Icon.Check />}>
              <b>Check your inbox.</b> We sent a sign-in link to {email.trim()}. Open it on this device.
            </Callout>
            <TextField
              label="Or enter the 6-digit code from the email, if it has one"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={10}
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
              placeholder="123456"
              disabled={step.busy === "code"}
            />
            {errorBox(step.error)}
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
                  setStep({ name: "password", busy: false });
                }}
              >
                Back to password sign-in
              </Button>
            </div>
          </form>
        )}
      </Card>
    </main>
  );
}
