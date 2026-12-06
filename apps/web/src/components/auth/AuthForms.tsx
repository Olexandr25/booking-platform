"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  magicLinkInputSchema,
  registerInputSchema,
  setPasswordInputSchema,
  signInInputSchema,
} from "@booking/domain";
import { Button, Card, CardContent, Input, Label } from "@booking/ui";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import {
  useMagicLink,
  useRegister,
  useSetPassword,
  useSignIn,
} from "@/lib/query/auth";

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

const signInFormSchema = signInInputSchema;
const registerFormSchema = registerInputSchema;

type SignInValues = z.infer<typeof signInFormSchema>;
type RegisterValues = z.infer<typeof registerFormSchema>;

export function AuthForms({
  surface,
  initialMode = "sign-in",
  demoHints,
}: AuthFormsProps) {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>(initialMode);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [magicPath, setMagicPath] = useState<string | null>(null);

  const defaultEmail =
    surface === "platform"
      ? (demoHints?.platformEmail ?? "")
      : (demoHints?.companyOwnerEmail ?? "");
  const defaultPassword = demoHints?.password ?? "";

  const signInForm = useForm<SignInValues>({
    resolver: zodResolver(signInFormSchema),
    defaultValues: { email: defaultEmail, password: defaultPassword },
  });

  const registerForm = useForm<RegisterValues>({
    resolver: zodResolver(registerFormSchema),
    defaultValues: {
      email: defaultEmail,
      password: defaultPassword,
      name: "",
    },
  });

  const signIn = useSignIn();
  const registerMut = useRegister();
  const magicLink = useMagicLink();
  const busy =
    signIn.isPending || registerMut.isPending || magicLink.isPending;

  async function onSignIn(values: SignInValues) {
    setError(null);
    setMessage(null);
    try {
      await signIn.mutateAsync(values);
      router.push(surface === "platform" ? "/platform" : "/app");
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  async function onRegister(values: RegisterValues) {
    setError(null);
    setMessage(null);
    try {
      await registerMut.mutateAsync({
        ...values,
        name: values.name || undefined,
      });
      router.push(surface === "platform" ? "/platform" : "/app");
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  async function sendMagicLink() {
    setError(null);
    setMessage(null);
    setMagicPath(null);
    const email =
      mode === "sign-in"
        ? signInForm.getValues("email")
        : registerForm.getValues("email");
    const parsed = magicLinkInputSchema.safeParse({ email });
    if (!parsed.success) {
      setError(parsed.error.flatten().formErrors.join("; ") || "Invalid email");
      return;
    }
    try {
      const data = await magicLink.mutateAsync(parsed.data);
      setMessage(data.message ?? "Check your email for a set-password link.");
      if (data.setPasswordPath) setMagicPath(data.setPasswordPath);
    } catch (err) {
      setError((err as Error).message);
    }
  }

  const activeEmail =
    mode === "sign-in"
      ? signInForm.watch("email")
      : registerForm.watch("email");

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

        {mode === "sign-in" ? (
          <form
            className="space-y-4"
            onSubmit={signInForm.handleSubmit(onSignIn)}
            noValidate
          >
            <div className="space-y-2">
              <Label htmlFor="auth-email">Email</Label>
              <Input
                id="auth-email"
                type="email"
                autoComplete="email"
                aria-invalid={!!signInForm.formState.errors.email}
                {...signInForm.register("email")}
              />
              {signInForm.formState.errors.email ? (
                <p className="text-sm text-destructive" role="alert">
                  {signInForm.formState.errors.email.message}
                </p>
              ) : null}
            </div>
            <div className="space-y-2">
              <Label htmlFor="auth-password">Password</Label>
              <Input
                id="auth-password"
                type="password"
                autoComplete="current-password"
                aria-invalid={!!signInForm.formState.errors.password}
                {...signInForm.register("password")}
              />
              {signInForm.formState.errors.password ? (
                <p className="text-sm text-destructive" role="alert">
                  {signInForm.formState.errors.password.message}
                </p>
              ) : null}
            </div>
            <Button type="submit" disabled={busy}>
              Sign in
            </Button>
          </form>
        ) : (
          <form
            className="space-y-4"
            onSubmit={registerForm.handleSubmit(onRegister)}
            noValidate
          >
            <div className="space-y-2">
              <Label htmlFor="auth-name">Name</Label>
              <Input
                id="auth-name"
                autoComplete="name"
                {...registerForm.register("name")}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="auth-email-reg">Email</Label>
              <Input
                id="auth-email-reg"
                type="email"
                autoComplete="email"
                aria-invalid={!!registerForm.formState.errors.email}
                {...registerForm.register("email")}
              />
              {registerForm.formState.errors.email ? (
                <p className="text-sm text-destructive" role="alert">
                  {registerForm.formState.errors.email.message}
                </p>
              ) : null}
            </div>
            <div className="space-y-2">
              <Label htmlFor="auth-password-reg">Password</Label>
              <Input
                id="auth-password-reg"
                type="password"
                autoComplete="new-password"
                aria-invalid={!!registerForm.formState.errors.password}
                {...registerForm.register("password")}
              />
              {registerForm.formState.errors.password ? (
                <p className="text-sm text-destructive" role="alert">
                  {registerForm.formState.errors.password.message}
                </p>
              ) : null}
            </div>
            <Button type="submit" disabled={busy}>
              Create account
            </Button>
          </form>
        )}

        <Button
          type="button"
          variant="outline"
          disabled={busy || !activeEmail}
          onClick={() => void sendMagicLink()}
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

const setPasswordFormSchema = setPasswordInputSchema.pick({ password: true });

type SetPasswordValues = z.infer<typeof setPasswordFormSchema>;

export function SetPasswordForm({ token }: { token?: string }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const setPassword = useSetPassword();
  const form = useForm<SetPasswordValues>({
    resolver: zodResolver(setPasswordFormSchema),
    defaultValues: { password: "" },
  });

  async function onSubmit(values: SetPasswordValues) {
    if (!token) {
      setError("Missing invite / magic-link token in the URL.");
      return;
    }
    setError(null);
    try {
      const data = await setPassword.mutateAsync({
        token,
        password: values.password,
      });
      const roles = data.session?.roles ?? [];
      if (roles.some((r) => r.startsWith("platform_"))) {
        router.push("/platform");
      } else if (
        data.session?.companyId ||
        roles.some((r) => r.startsWith("company_") || r === "staff")
      ) {
        router.push("/app");
      } else {
        router.push("/");
      }
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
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
        <form
          className="space-y-4"
          onSubmit={form.handleSubmit(onSubmit)}
          noValidate
        >
          <div className="space-y-2">
            <Label htmlFor="set-password">New password</Label>
            <Input
              id="set-password"
              type="password"
              autoComplete="new-password"
              aria-invalid={!!form.formState.errors.password}
              {...form.register("password")}
            />
            {form.formState.errors.password ? (
              <p className="text-sm text-destructive" role="alert">
                {form.formState.errors.password.message}
              </p>
            ) : null}
          </div>
          <Button
            type="submit"
            disabled={setPassword.isPending || !token}
          >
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
