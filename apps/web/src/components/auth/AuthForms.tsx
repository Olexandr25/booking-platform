"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

type Mode = "sign-in" | "register";

type AuthFormsProps = {
  surface: "platform" | "company";
  initialMode?: Mode;
  demoHints?: {
    platformEmail: string;
    companyOwnerEmail: string;
    password: string;
  };
};

export function AuthForms({
  surface,
  initialMode = "sign-in",
  demoHints,
}: AuthFormsProps) {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>(initialMode);
  const [email, setEmail] = useState(
    surface === "platform"
      ? (demoHints?.platformEmail ?? "")
      : (demoHints?.companyOwnerEmail ?? ""),
  );
  const [password, setPassword] = useState(demoHints?.password ?? "");
  const [name, setName] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [magicPath, setMagicPath] = useState<string | null>(null);

  async function submitPassword(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const path = mode === "sign-in" ? "/api/auth/sign-in" : "/api/auth/register";
      const body =
        mode === "sign-in"
          ? { email, password }
          : { email, password, name: name || undefined };
      const res = await fetch(path, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        message?: string;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        throw new Error(data.message || data.error || "Request failed");
      }
      router.push(surface === "platform" ? "/platform" : "/app");
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function sendMagicLink() {
    setBusy(true);
    setError(null);
    setMessage(null);
    setMagicPath(null);
    try {
      const res = await fetch("/api/auth/magic-link", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        message?: string;
        setPasswordPath?: string;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        throw new Error(data.message || data.error || "Request failed");
      }
      setMessage(data.message ?? "Check your email for a set-password link.");
      if (data.setPasswordPath) setMagicPath(data.setPasswordPath);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="placeholder-panel">
      <div style={{ display: "flex", gap: "0.75rem", marginBottom: "1rem" }}>
        <button
          type="button"
          disabled={busy || mode === "sign-in"}
          onClick={() => setMode("sign-in")}
        >
          Sign in
        </button>
        <button
          type="button"
          disabled={busy || mode === "register"}
          onClick={() => setMode("register")}
        >
          Register
        </button>
      </div>

      <form onSubmit={submitPassword}>
        {mode === "register" ? (
          <label style={{ display: "grid", gap: "0.35rem", marginBottom: "0.75rem" }}>
            <span>Name</span>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              name="name"
              autoComplete="name"
              style={{ padding: "0.55rem 0.65rem" }}
            />
          </label>
        ) : null}
        <label style={{ display: "grid", gap: "0.35rem", marginBottom: "0.75rem" }}>
          <span>Email</span>
          <input
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            name="email"
            type="email"
            required
            autoComplete="email"
            style={{ padding: "0.55rem 0.65rem" }}
          />
        </label>
        <label style={{ display: "grid", gap: "0.35rem", marginBottom: "1rem" }}>
          <span>Password</span>
          <input
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            name="password"
            type="password"
            required
            minLength={8}
            autoComplete={mode === "sign-in" ? "current-password" : "new-password"}
            style={{ padding: "0.55rem 0.65rem" }}
          />
        </label>
        <button type="submit" disabled={busy}>
          {mode === "sign-in" ? "Sign in" : "Create account"}
        </button>
      </form>

      <p style={{ marginTop: "1rem" }}>
        <button type="button" disabled={busy || !email} onClick={sendMagicLink}>
          Email me a sign-in link
        </button>
      </p>

      {demoHints ? (
        <p style={{ marginTop: "1rem", fontSize: "0.9rem", opacity: 0.85 }}>
          Memory-mock demos: {demoHints.platformEmail} /{" "}
          {demoHints.companyOwnerEmail} — password{" "}
          <code>{demoHints.password}</code>
        </p>
      ) : null}

      {error ? (
        <p style={{ marginTop: "1rem", color: "crimson" }} role="alert">
          {error}
        </p>
      ) : null}
      {message ? (
        <p style={{ marginTop: "1rem" }} role="status">
          {message}
        </p>
      ) : null}
      {magicPath ? (
        <p style={{ marginTop: "0.5rem" }}>
          Dev link: <a href={magicPath}>{magicPath}</a>
        </p>
      ) : null}
    </div>
  );
}

export function SetPasswordForm({ token }: { token?: string }) {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (!token) {
      setError("Missing invite / magic-link token in the URL.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/set-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        message?: string;
        error?: string;
        session?: { roles?: string[]; companyId?: string | null };
      };
      if (!res.ok || !data.ok) {
        throw new Error(data.message || data.error || "Request failed");
      }
      const roles = data.session?.roles ?? [];
      if (roles.some((r) => r.startsWith("platform_"))) {
        router.push("/platform");
      } else if (data.session?.companyId || roles.some((r) => r.startsWith("company_") || r === "staff")) {
        router.push("/app");
      } else {
        router.push("/");
      }
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="placeholder-panel" onSubmit={onSubmit}>
      <h2>Invite / magic link</h2>
      <p style={{ marginBottom: "1rem" }}>
        Token present: {token ? "yes" : "no"}
      </p>
      <label style={{ display: "grid", gap: "0.35rem", marginBottom: "1rem" }}>
        <span>New password</span>
        <input
          name="password"
          type="password"
          required
          minLength={8}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="new-password"
          style={{ padding: "0.55rem" }}
        />
      </label>
      <button type="submit" disabled={busy || !token}>
        Set password
      </button>
      {error ? (
        <p style={{ marginTop: "1rem", color: "crimson" }} role="alert">
          {error}
        </p>
      ) : null}
    </form>
  );
}
