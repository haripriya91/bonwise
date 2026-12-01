import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { supabase } from "./supabase";
import "./AuthDialog.css";

export type AuthMode = "signin" | "signup" | "forgot" | "verify" | "reset";
const titles: Record<AuthMode, string> = {
  signin: "Welcome back.", signup: "Create your account.",
  forgot: "Reset your password.", verify: "Check your inbox.", reset: "Choose a new password.",
};
const callback = (recovery = false) => `${window.location.origin}/?auth=${recovery ? "recovery" : "confirmed"}`;

/** Supabase owns credentials, sessions and email tokens; no passwords reach FastAPI. */
export function AuthDialog({ initialMode = "signin", initialError, recoveryReady = false, emailActionsEnabled = false, onClose, onSignedIn } : {
  initialMode?: AuthMode; initialError: string | null; recoveryReady?: boolean;
  emailActionsEnabled?: boolean;
  onClose: () => void; onSignedIn: () => void;
}) {
  // Email account actions stay hidden until SMTP delivery is configured.
  const [mode, setMode] = useState<AuthMode>(
    !emailActionsEnabled && ["signup", "forgot", "verify"].includes(initialMode) ? "signin" : initialMode,
  );
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(initialError);
  const [message, setMessage] = useState("");
  const [cooldown, setCooldown] = useState(0);
  const dialog = useRef<HTMLDialogElement>(null);
  const pending = useRef(false);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    const element = dialog.current, opener = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    if (element && !element.open) element.showModal();
    document.body.style.overflow = "hidden";
    return () => { mounted.current = false; element?.close(); document.body.style.overflow = overflow; opener?.focus(); };
  }, []);
  useEffect(() => { setError(initialError); }, [initialError]);
  useEffect(() => {
    if (!cooldown) return;
    const timer = window.setTimeout(() => setCooldown(value => Math.max(0, value - 1)), 1000);
    return () => window.clearTimeout(timer);
  }, [cooldown]);
  function switchMode(next: AuthMode) {
    if (pending.current || (!emailActionsEnabled && ["signup", "forgot", "verify"].includes(next))) return;
    setMode(next); setPassword(""); setConfirmation(""); setVisible(false); setError(null); setMessage("");
  }
  async function signInWithGoogle() {
    if (!supabase || pending.current) return;
    pending.current = true; setBusy(true); setError(null); setMessage("");
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: `${window.location.origin}/?auth=google` },
      });
      if (error) throw error;
      // Supabase redirects to Google. Only an authenticated callback opens the app.
    } catch {
      if (mounted.current) setError("Google sign-in could not start. Please try again or use your existing email login.");
    } finally {
      pending.current = false;
      if (mounted.current) setBusy(false);
    }
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase || pending.current) return;
    const newPassword = mode === "signup" || mode === "reset";
    if (newPassword && (password.length < 12 || password !== confirmation)) {
      setError("Use at least 12 characters and enter the same password twice."); return;
    }
    if ((mode === "verify" || mode === "forgot") && cooldown) return;
    pending.current = true; setBusy(true); setError(null); setMessage("");
    try {
      if (mode === "signin") {
        const result = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (result.error) {
          if (result.error.code === "email_not_confirmed") {
            if (emailActionsEnabled) {
              setMode("verify"); setMessage("Confirm your email before logging in. You can request another link below.");
            } else setError("This email account is not activated. Continue with Google or use an existing confirmed account.");
          } else setError("Could not log in. Check your email and password, then try again.");
          return;
        }
        onSignedIn();
      } else if (mode === "signup") {
        const result = await supabase.auth.signUp({ email: email.trim(), password, options: { emailRedirectTo: callback() } });
        if (result.error) throw result.error;
        if (result.data.session) onSignedIn();
        else {
          setMode("verify"); setCooldown(60);
          setMessage("If this address can be registered, a confirmation link will arrive shortly. Check spam too. If you already have an account, log in or reset your password.");
        }
      } else if (mode === "verify") {
        const result = await supabase.auth.resend({ type: "signup", email: email.trim(), options: { emailRedirectTo: callback() } });
        if (result.error) throw result.error;
        setCooldown(60); setMessage("If confirmation is available for this address, a new link will arrive shortly.");
      } else if (mode === "forgot") {
        const result = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: callback(true) });
        if (result.error) throw result.error;
        setCooldown(60); setMessage("If an account exists for this address, a password reset link will arrive shortly. Check spam too.");
      } else {
        if (!recoveryReady) { setError("This reset link is invalid or expired. Request a new one."); return; }
        const result = await supabase.auth.updateUser({ password });
        if (result.error) throw result.error;
        setMessage("Password updated. You can continue to your household.");
        onSignedIn();
      }
    } catch (cause) {
      // Show known actionable codes, never raw provider responses or account details.
      const code = typeof cause === "object" && cause !== null && "code" in cause ? String(cause.code) : "";
      setError(code === "weak_password" ? "Choose a stronger password with at least 12 characters." :
        code === "same_password" ? "Choose a different password from your current one." :
        code.includes("rate_limit") || code === "over_email_send_rate_limit" ? "Too many attempts. Wait a few minutes before trying again." :
        mode === "signin" ? "Could not log in. Please try again." :
        "Could not complete this request. Try again shortly. If email does not arrive, contact the project owner.");
    } finally {
      pending.current = false;
      if (mounted.current) { setBusy(false); setPassword(""); setConfirmation(""); }
    }
  }
  const hasPassword = mode === "signin" || mode === "signup" || mode === "reset";
  const newPassword = mode === "signup" || mode === "reset";
  const submitLabel = mode === "signin" ? "Log in" : mode === "signup" ? "Create account" : mode === "forgot" ? "Send reset link" : mode === "verify" ? "Resend confirmation" : "Save new password";
  return <dialog className="bonwise-login" ref={dialog} aria-labelledby="auth-title" aria-describedby="auth-description"
    onCancel={event => { event.preventDefault(); if (!busy) onClose(); }}>
    <button type="button" className="login-close" disabled={busy} aria-label="Close account dialog" onClick={onClose}>×</button>
    <div className="login-brand"><span className="login-mark" aria-hidden="true">b</span>bonwise</div>
    <h2 id="auth-title">{mode === "signin" && initialMode === "signup" ? "Welcome to Bonwise." : titles[mode]}</h2>
    <p className="login-description" id="auth-description">{mode === "signup" ? "Start a private household. Review every purchase before saving." : mode === "reset" ? "Set a password with at least 12 characters." : "Your purchases, your household, your account."}</p>
    {(mode === "signin" || mode === "signup") && <div className="google-auth">
      <button type="button" className="google-signin" disabled={!supabase || busy} onClick={() => void signInWithGoogle()}>Continue with Google</button>
      <p className="auth-divider">or use email</p>
    </div>}
    <form onSubmit={submit} aria-busy={busy}>
      {mode !== "reset" && <><label htmlFor="auth-email">Email address</label><input id="auth-email" type="email" autoComplete="email" maxLength={254} value={email} onChange={event => setEmail(event.target.value)} required disabled={!supabase || busy} /></>}
      {hasPassword && <><label htmlFor="auth-password">{mode === "reset" ? "New password" : "Password"}</label><div className="login-password">
        <input id="auth-password" type={visible ? "text" : "password"} autoComplete={newPassword ? "new-password" : "current-password"} minLength={newPassword ? 12 : undefined} maxLength={128} value={password} onChange={event => setPassword(event.target.value)} required disabled={!supabase || busy} />
        <button type="button" disabled={busy} onClick={() => setVisible(value => !value)} aria-label={visible ? "Hide password" : "Show password"}>{visible ? "Hide" : "Show"}</button>
      </div></>}
      {newPassword && <><label htmlFor="auth-confirm">Confirm password</label><input id="auth-confirm" type={visible ? "text" : "password"} autoComplete="new-password" minLength={12} maxLength={128} value={confirmation} onChange={event => setConfirmation(event.target.value)} required disabled={!supabase || busy} /><small>At least 12 characters. Never reuse an important password.</small></>}
      {!supabase && <p role="alert">Account access is not configured in this environment.</p>}
      {mode === "reset" && !recoveryReady && <p role="alert">{emailActionsEnabled ? "This reset link is invalid or expired. Request a new link below." : "This reset link is invalid or expired. Close this dialog and sign in again."}</p>}
      {error && <p className="notice error-message" role="alert">{error}</p>}
      {message && <p className="notice" role="status">{message}</p>}
      <button className="login-submit" type="submit" disabled={!supabase || busy || (mode === "reset" && !recoveryReady) || ((mode === "verify" || mode === "forgot") && cooldown > 0)}>{busy ? "Please wait…" : ((mode === "verify" || mode === "forgot") && cooldown > 0) ? `Try again in ${cooldown}s` : submitLabel}</button>
    </form>
    {emailActionsEnabled && <div className="auth-links">
      {mode !== "signin" && <button type="button" disabled={busy} onClick={() => mode === "reset" ? onClose() : switchMode("signin")}>Back to log in</button>}
      {mode === "signin" && <><button type="button" disabled={busy} onClick={() => switchMode("signup")}>Create an account</button><button type="button" disabled={busy} onClick={() => switchMode("forgot")}>Forgot password?</button><button type="button" disabled={busy} onClick={() => switchMode("verify")}>Resend verification email</button></>}
      {mode === "reset" && <button type="button" disabled={busy} onClick={() => switchMode("forgot")}>Request a new reset link</button>}
    </div>}
    <p className="login-end">Photo · Voice · Text — your household, your way.</p>
  </dialog>;
}
