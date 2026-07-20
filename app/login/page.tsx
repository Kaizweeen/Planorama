"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import AuthShell from "@/components/AuthShell";
import { Icon, GoogleIcon } from "@/components/ui";

const OAUTH_ERRORS: Record<string, string> = {
  google_unconfigured: "Google sign-in isn't set up yet. Use your email and password, or add Google credentials (see DEPLOY.md).",
  google_failed: "Google sign-in didn't complete. Please try again.",
};

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "forgot">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [sent, setSent] = useState(false);

  // Surface ?error=... from the Google OAuth redirect.
  useEffect(() => {
    const code = new URLSearchParams(window.location.search).get("error");
    if (code && OAUTH_ERRORS[code]) setError(OAUTH_ERRORS[code]);
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim() || !password) {
      setError("Enter your email and password.");
      return;
    }
    setLoading(true);
    setError("");
    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    if (res.ok) {
      router.push("/dashboard");
      router.refresh();
    } else {
      const d = await res.json().catch(() => ({}));
      setError(d.error || "Login failed.");
      setLoading(false);
    }
  }

  if (mode === "forgot") {
    return (
      <AuthShell>
        <h1>Reset password</h1>
        <p className="sub">Enter your email and we&apos;ll send you a reset link.</p>
        {sent ? (
          <div className="reset-success">
            <Icon name="check" size={18} strokeWidth={2.4} />
            <span>Reset link sent! In this demo, just head back and log in.</span>
          </div>
        ) : (
          <form onSubmit={(e) => { e.preventDefault(); if (email.trim()) setSent(true); else setError("Please enter your email address."); }}>
            <label className="in-field">
              <Icon name="mail" size={17} />
              <input type="email" placeholder="Email address" aria-label="Email address" value={email} onChange={(e) => setEmail(e.target.value)} />
            </label>
            {error && <p className="field-err">{error}</p>}
            <button type="submit" className="btn btn-primary login-btn">Send reset link</button>
          </form>
        )}
        <p className="signup-row">
          <button className="link" style={{ fontSize: 14 }} onClick={() => { setMode("login"); setSent(false); setError(""); }}>← Back to log in</button>
        </p>
      </AuthShell>
    );
  }

  return (
    <AuthShell>
      <h1>Welcome back!</h1>
      <p className="sub">Log in to continue to Planorama.</p>
      <form onSubmit={submit} noValidate>
        <label className="in-field">
          <Icon name="mail" size={17} />
          <input type="email" placeholder="Email address" aria-label="Email address" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} autoFocus />
        </label>
        <label className="in-field">
          <Icon name="lock" size={17} />
          <input type={show ? "text" : "password"} placeholder="Password" aria-label="Password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
          <button type="button" className="eye-btn" onClick={() => setShow((s) => !s)} aria-label={show ? "Hide password" : "Show password"}>
            <Icon name="eye" size={17} />
          </button>
        </label>
        {error && <p className="field-err">{error}</p>}
        <button type="button" className="link forgot" onClick={() => { setMode("forgot"); setError(""); }}>Forgot password?</button>
        <button type="submit" className="btn btn-primary login-btn" disabled={loading}>{loading ? "Signing in…" : "Log In"}</button>
      </form>
      <div className="or-row">or</div>
      <button className="google-btn" disabled={googleLoading} onClick={() => { setGoogleLoading(true); window.location.href = "/api/auth/google"; }}>
        <GoogleIcon />
        {googleLoading ? "Connecting to Google…" : "Continue with Google"}
      </button>
      <p className="signup-row">Don&apos;t have an account? <Link className="link" style={{ fontSize: 14 }} href="/register">Sign up</Link></p>
    </AuthShell>
  );
}
