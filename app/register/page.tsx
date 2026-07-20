"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import AuthShell from "@/components/AuthShell";
import { Icon, GoogleIcon } from "@/components/ui";

export default function RegisterPage() {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!fullName.trim() || !email.trim() || !password) {
      setError("Please fill in your name, email, and password.");
      return;
    }
    if (password !== confirm) {
      setError("Passwords don't match.");
      return;
    }
    setLoading(true);
    setError("");
    const res = await fetch("/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ full_name: fullName, email, password }),
    });
    if (res.ok) {
      router.push("/dashboard");
      router.refresh();
    } else {
      const d = await res.json().catch(() => ({}));
      setError(d.error || "Registration failed.");
      setLoading(false);
    }
  }

  return (
    <AuthShell>
      <h1>Create your account</h1>
      <p className="sub">Join Planorama and start aligning schedules.</p>
      <form onSubmit={submit} noValidate>
        <label className="in-field">
          <Icon name="user" size={17} />
          <input type="text" placeholder="Full name" aria-label="Full name" autoComplete="name" value={fullName} onChange={(e) => setFullName(e.target.value)} autoFocus />
        </label>
        <label className="in-field">
          <Icon name="mail" size={17} />
          <input type="email" placeholder="Email address" aria-label="Email address" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <label className="in-field">
          <Icon name="lock" size={17} />
          <input type={show ? "text" : "password"} placeholder="Password" aria-label="Password" value={password} onChange={(e) => setPassword(e.target.value)} />
          <button type="button" className="eye-btn" onClick={() => setShow((s) => !s)} aria-label={show ? "Hide password" : "Show password"}>
            <Icon name="eye" size={17} />
          </button>
        </label>
        <label className="in-field">
          <Icon name="lock-check" size={17} />
          <input type={show ? "text" : "password"} placeholder="Confirm password" aria-label="Confirm password" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
        </label>
        {error && <p className="field-err">{error}</p>}
        <button type="submit" className="btn btn-primary login-btn" disabled={loading}>{loading ? "Creating account…" : "Sign Up"}</button>
      </form>
      <div className="or-row">or</div>
      <button className="google-btn" disabled={googleLoading} onClick={() => { setGoogleLoading(true); window.location.href = "/api/auth/google"; }}>
        <GoogleIcon />
        {googleLoading ? "Connecting to Google…" : "Sign up with Google"}
      </button>
      <p className="signup-row">Already have an account? <Link className="link" style={{ fontSize: 14 }} href="/login">Log in</Link></p>
    </AuthShell>
  );
}
