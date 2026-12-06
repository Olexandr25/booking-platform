"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button, Card, CardContent, Input, Label } from "@booking/ui";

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
    <Card>
      <CardContent className="space-y-4 pt-6">
        <div className="flex gap-2">
          <Button
            type="button"
            variant={mode === "sign-in" ? "default" : "secondary"}
            disabled={busy || mode === "sign-in"}
            onClick={() => setMode("sign-in")}
          >
            Sign in
          </Button>
          <Button
            type="button"
            variant={mode === "register" ? "default" : "secondary"}
            disabled={busy || mode === "register"}
            onClick={() => setMode("register")}
          >
            Register
          </Button>
        </div>

        <form className="space-y-4" onSubmit={submitPassword}>
          {mode === "register" ? (
            <div className="space-y-2">
              <Label htmlFor="auth-name">Name</Label>
              <Input
                id="auth-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                name="name"
                autoComplete="name"
              />
            </div>
          ) : null}
          <div className="space-y-2">
            <Label htmlFor="auth-email">Email</Label>
            <Input
              id="auth-email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              name="email"
              type="email"
              required
              autoComplete="email"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="auth-password">Password</Label>
            <Input
              id="auth-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              name="password"
              type="password"
              required
              minLength={8}
              autoComplete={mode === "sign-in" ? "current-password" : "new-password"}
            />
          </div>
          <Button type="submit" disabled={busy}>
            {mode === "sign-in" ? "Sign in" : "Create account"}
          </Button>
        </form>

        <Button
          type="button"
          variant="outline"
          disabled={busy || !email}
          onClick={sendMagicLink}
        >
          Email me a sign-in link
        </Button>

        {demoHints ? (
          <p className="text-sm text-muted-foreground">
            Memory-mock demos: {demoHints.platformEmail} /{" "}
            {demoHints.companyOwnerEmail} — password{" "}
            <code>{demoHints.password}</code>
          </p>
        ) : null}

        {error ? (
          <p className="text-sm text-destructive" role="alert">
            {error}
          </p>
        ) : null}
        {message ? (
          <p className="text-sm text-muted-foreground" role="status">
            {message}
          </p>
        ) : null}
        {magicPath ? (
          <p className="text-sm">
            Dev link: <a href={magicPath}>{magicPath}</a>
          </p>
        ) : null}
      </CardContent>
    </Card>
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
    <Card>
      <CardContent className="space-y-4 pt-6">
        <div>
          <h2 className="font-display text-xl font-medium">Invite / magic link</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Token present: {token ? "yes" : "no"}
          </p>
        </div>
        <form className="space-y-4" onSubmit={onSubmit}>
          <div className="space-y-2">
            <Label htmlFor="set-password">New password</Label>
            <Input
              id="set-password"
              name="password"
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="new-password"
            />
          </div>
          <Button type="submit" disabled={busy || !token}>
            Set password
          </Button>
          {error ? (
            <p className="text-sm text-destructive" role="alert">
              {error}
            </p>
          ) : null}
        </form>
      </CardContent>
    </Card>
  );
}
