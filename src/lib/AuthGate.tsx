import { createContext, useContext, useEffect, useState, type FormEvent, type ReactNode } from "react";
import { supabase, isSupabaseConfigured } from "./supabase";
import "./auth-gate.css";

type Props = { children: ReactNode };
type Mode = "signin" | "signup" | "reset";

type NexusAuthState = { signedIn:boolean; guest:boolean };
const NexusAuthContext = createContext<NexusAuthState>({ signedIn:false, guest:false });
export const useNexusAuth = () => useContext(NexusAuthContext);

export function AuthGate({ children }: Props) {
  const [ready, setReady] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  const [guest, setGuest] = useState(() => localStorage.getItem("nexus-guest-mode") === "true");
  const [mode, setMode] = useState<Mode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [deletionOpen, setDeletionOpen] = useState(false);
  const [deletionConfirmation, setDeletionConfirmation] = useState("");
  const [deletionBusy, setDeletionBusy] = useState(false);
  const [deletionMessage, setDeletionMessage] = useState("");

  useEffect(() => {
    const client = supabase;
    if (!client) { setReady(true); return; }
    let alive = true;

    // Listen before restoring the session so a fast OAuth callback cannot be missed.
    const { data: authListener } = client.auth.onAuthStateChange((_event, session) => {
      if (!alive) return;
      setSignedIn(Boolean(session));
      if (session) {
        localStorage.removeItem("nexus-guest-mode");
        setGuest(false);
      }
    });

    const restoreSession = async () => {
      try {
        const callbackUrl = new URL(window.location.href);
        const oauthCode = callbackUrl.searchParams.get("code");
        const callbackError = callbackUrl.searchParams.get("error_description")
          || callbackUrl.searchParams.get("error");

        // Handle the PKCE callback explicitly and keep the login screen hidden until it finishes.
        if (oauthCode) {
          const { data, error } = await client.auth.exchangeCodeForSession(oauthCode);
          if (error) throw error;
          if (alive) setSignedIn(Boolean(data.session));
          callbackUrl.searchParams.delete("code");
          callbackUrl.searchParams.delete("state");
          callbackUrl.searchParams.delete("error");
          callbackUrl.searchParams.delete("error_description");
          callbackUrl.searchParams.delete("error_code");
          window.history.replaceState(window.history.state, "", callbackUrl.pathname + callbackUrl.search + callbackUrl.hash);
        } else if (callbackError) {
          if (alive) setMessage(callbackError);
          callbackUrl.searchParams.delete("error");
          callbackUrl.searchParams.delete("error_description");
          callbackUrl.searchParams.delete("error_code");
          window.history.replaceState(window.history.state, "", callbackUrl.pathname + callbackUrl.search + callbackUrl.hash);
        }

        const { data, error } = await client.auth.getSession();
        if (error) throw error;
        if (alive) setSignedIn(Boolean(data.session));
      } catch (error) {
        if (alive) {
          setMessage(error instanceof Error
            ? error.message
            : "NEXUS couldn't restore your Google sign-in. Please try signing in again.");
          const { data } = await client.auth.getSession();
          if (alive) setSignedIn(Boolean(data.session));
        }
      } finally {
        if (alive) setReady(true);
      }
    };

    void restoreSession();
    return () => { alive = false; authListener.subscription.unsubscribe(); };
  }, []);

  useEffect(() => {
    const openSignIn = () => {
      localStorage.removeItem("nexus-guest-mode");
      setGuest(false);
      setMode("signin");
      setMessage("Sign in or create an account to use creator features.");
    };
    window.addEventListener("nexus:require-auth", openSignIn);
    return () => window.removeEventListener("nexus:require-auth", openSignIn);
  }, []);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!supabase) { setMessage("Supabase isn't connected in this environment yet. Add the Project URL and publishable key."); return; }
    setBusy(true); setMessage("");
    try {
      if (mode === "reset") {
        const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: window.location.origin });
        if (error) throw error;
        setMessage("Password reset email sent. Check your inbox.");
      } else if (mode === "signup") {
        const cleanEmail = email.trim().toLowerCase();
        const cleanDisplayName = displayName.trim().slice(0, 60) || cleanEmail.split("@")[0];
        const { data, error } = await supabase.auth.signUp({
          email: cleanEmail, password,
          options: { data: { display_name: cleanDisplayName }, emailRedirectTo: window.location.origin }
        });
        if (error) throw error;
        setMessage(data.session ? "Account created. Welcome to NEXUS!" : "Account created. Check your email to confirm your address. Open the confirmation link on this same NEXUS website.");
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim().toLowerCase(), password });
        if (error) throw error;
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Authentication could not be completed.");
    } finally { setBusy(false); }
  };

  const googleSignIn = async () => {
    setMessage("");
    if (!supabase) {
      setMessage("Google sign-in is unavailable because the NEXUS account service has not loaded its Supabase settings. Refresh the page; if this continues, the app's account settings need checking.");
      return;
    }
    setBusy(true);
    try {
      // Request the OAuth URL without relying on the SDK's implicit browser redirect.
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: window.location.origin,
          skipBrowserRedirect: true
        }
      });
      if (error) throw error;
      if (!data.url) throw new Error("Google sign-in did not return a redirect link. Check that Google is enabled in the NEXUS Supabase authentication providers.");
      window.location.assign(data.url);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Google sign-in could not be started. Check the Google provider settings and try again.");
      setBusy(false);
    }
  };

  const continueAsGuest = () => { localStorage.setItem("nexus-guest-mode", "true"); setGuest(true); };
  const returnToAccount = () => { localStorage.removeItem("nexus-guest-mode"); setGuest(false); };
  const signOut = async () => {
    if (!supabase) { setSignedIn(false); return; }
    const { error } = await supabase.auth.signOut();
    if (error) { setMessage(error.message); return; }
    setSignedIn(false);
    setMessage("");
  };
  if (!ready) return <div className="nexus-auth-loading"><div className="nexus-auth-mark">N</div><span>Preparing your creative space…</span></div>;
  const submitDeletionRequest = async (event: FormEvent) => {
    event.preventDefault();
    if (!supabase || deletionConfirmation !== "DELETE") return;
    setDeletionBusy(true); setDeletionMessage("");
    try {
      const { data } = await supabase.auth.getSession();
      const token = data.session?.access_token;
      if (!token) throw new Error("Your session expired. Sign in again and retry.");
      const response = await fetch("/api/account/deletion-request", {
        method: "POST",
        headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
        body: JSON.stringify({ confirmation: deletionConfirmation })
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.error || "The request could not be submitted.");
      setDeletionMessage(payload.alreadyPending
        ? "A deletion request is already pending for this account."
        : "Your deletion request has been securely recorded. Your account remains active until the operator completes the request.");
      setDeletionConfirmation("");
    } catch (error) {
      setDeletionMessage(error instanceof Error ? error.message : "The deletion request could not be submitted.");
    } finally { setDeletionBusy(false); }
  };
  if (signedIn) return <NexusAuthContext.Provider value={{signedIn,guest:false}}>{children}
    <button className="nexus-auth-access" onClick={signOut}>Sign out</button>
    <button className="nexus-auth-delete-access" onClick={() => { setDeletionOpen(true); setDeletionMessage(""); }}>Account deletion</button>
    {deletionOpen && <div className="nexus-delete-overlay" role="presentation"><section className="nexus-delete-dialog" role="dialog" aria-modal="true" aria-labelledby="nexus-delete-title">
      <button className="nexus-delete-close" type="button" onClick={() => setDeletionOpen(false)} aria-label="Close">×</button>
      <span className="nexus-delete-eyebrow">PRIVACY CONTROL</span><h2 id="nexus-delete-title">Request account deletion</h2>
      <p>This submits a secure request to the NEXUS operator. Your account is not deleted immediately; the operator must verify and process the request. TikTok posts already published are not deleted by this request.</p>
      <form onSubmit={submitDeletionRequest}>
        <label htmlFor="nexus-delete-confirm">Type DELETE to confirm</label>
        <input id="nexus-delete-confirm" value={deletionConfirmation} onChange={event => setDeletionConfirmation(event.target.value)} autoComplete="off" required />
        <button className="nexus-delete-submit" type="submit" disabled={deletionBusy || deletionConfirmation !== "DELETE"}>{deletionBusy ? "Submitting…" : "Submit deletion request"}</button>
      </form>
      {deletionMessage && <p className="nexus-delete-message" role="status">{deletionMessage}</p>}
      <button className="nexus-delete-cancel" type="button" onClick={() => setDeletionOpen(false)}>Close</button>
      <a href="/data-deletion/">Read the data deletion policy</a>
    </section></div>}
  </NexusAuthContext.Provider>;
  if (guest) return <NexusAuthContext.Provider value={{signedIn:false,guest:true}}>{children}<button className="nexus-auth-access" onClick={returnToAccount}>Sign in / Create account</button></NexusAuthContext.Provider>;

  const configured = isSupabaseConfigured;
  return <main className="nexus-auth-screen"><section className="nexus-auth-card">
    <div className="nexus-auth-brand"><span className="nexus-auth-mark">N</span><span>NEXUS <b>STUDIO</b></span></div>
    <div className="nexus-auth-eyebrow">YOUR CREATIVE WORLD</div>
    <h1>{mode === "signup" ? "Create your space." : mode === "reset" ? "Reset your password." : "Create without limits."}</h1>
    <p className="nexus-auth-intro">Edit, create and share your ideas with the NEXUS creator community.</p>
    {mode !== "reset" && <div className="nexus-auth-socials">
      <button type="button" onClick={googleSignIn} disabled={busy}>Continue with Google</button>
    </div>}
    <div className="nexus-auth-divider"><span>or use email</span></div>
    <form className="nexus-auth-form" onSubmit={submit}>
      {mode === "signup" && <label>Display name<input value={displayName} onChange={e => setDisplayName(e.target.value)} placeholder="Your creator name" autoComplete="name" /></label>}
      <label>Email address<input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" autoComplete="email" required /></label>
      {mode !== "reset" && <label>Password<input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="At least 6 characters" minLength={6} autoComplete={mode === "signup" ? "new-password" : "current-password"} required /></label>}
      <button className="nexus-auth-primary" type="submit" disabled={busy || !configured}>{busy ? "Please wait…" : mode === "signup" ? "Create account" : mode === "reset" ? "Send reset link" : "Sign in"}</button>
    </form>
    {mode === "signin" && <button className="nexus-auth-text-button" onClick={() => { setMode("reset"); setMessage(""); }}>Forgot password?</button>}
    <div className="nexus-auth-switch">{mode === "reset" ? <button onClick={() => setMode("signin")}>Back to sign in</button> : mode === "signup" ? <>Already have an account? <button onClick={() => setMode("signin")}>Sign in</button></> : <>New to NEXUS? <button onClick={() => setMode("signup")}>Create account</button></>}</div>
    {message && <p className="nexus-auth-message" role="status">{message}</p>}
    {!configured && <p className="nexus-auth-note">Add your NEXUS Supabase Project URL and publishable key to enable accounts in this environment.</p>}
    <button className="nexus-auth-guest" onClick={continueAsGuest}>Explore as a guest <span>→</span></button>
    <p className="nexus-auth-legal">Guest browsing is open. Sign in to publish, follow, like, comment and save.</p>
  </section></main>;
}
