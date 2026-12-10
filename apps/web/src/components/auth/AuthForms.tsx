"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  magicLinkInputSchema,
  registerInputSchema,
  setPasswordInputSchema,
  signInInputSchema,
} from "@booking/domain";
import { Button, Card, CardContent, Input, Label } from "@booking/ui";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import {
  useMagicLink,
  useRegister,
  useSetPassword,
  useSignIn,
} from "@/lib/query/auth";
import { slugifyCompanyName } from "@/lib/slug";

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

type SignInValues = z.infer<typeof signInFormSchema>;
type RegisterValues = z.infer<typeof registerInputSchema>;

export function AuthForms({
  surface,
  initialMode = "sign-in",
  demoHints,
}: AuthFormsProps) {
  const t = useTranslations("auth");
  const tCommon = useTranslations("common");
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
    resolver: zodResolver(registerInputSchema),
    defaultValues: {
      email: defaultEmail,
      password: defaultPassword,
      name: "",
      companyName: "",
      companySlug: "",
      companyDescription: "",
      companyLocale: "en",
    },
  });

  const companyName = registerForm.watch("companyName");
  useEffect(() => {
    if (surface !== "company" || mode !== "register") return;
    registerForm.setValue("companySlug", slugifyCompanyName(companyName || ""), {
      shouldValidate: Boolean(companyName),
    });
  }, [companyName, mode, registerForm, surface]);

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
      if (surface === "company") {
        const companyName = values.companyName?.trim();
        const companySlug = values.companySlug?.trim();
        if (!companyName || !companySlug) {
          setError(t("companyName"));
          return;
        }
        await registerMut.mutateAsync({
          email: values.email,
          password: values.password,
          name: values.name || undefined,
          companyName,
          companySlug,
          companyDescription: values.companyDescription?.trim() || null,
          companyLocale: values.companyLocale ?? "en",
        });
      } else {
        await registerMut.mutateAsync({
          email: values.email,
          password: values.password,
          name: values.name || undefined,
        });
      }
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
      setError(t("invalidEmail"));
      return;
    }
    try {
      const data = await magicLink.mutateAsync(parsed.data);
      setMessage(data.message ?? t("magicLink"));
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
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant={mode === "sign-in" ? "default" : "secondary"}
            disabled={busy || mode === "sign-in"}
            onClick={() => setMode("sign-in")}
            className="min-h-10"
          >
            {t("signIn")}
          </Button>
          <Button
            type="button"
            variant={mode === "register" ? "default" : "secondary"}
            disabled={busy || mode === "register"}
            onClick={() => setMode("register")}
            className="min-h-10"
          >
            {t("register")}
          </Button>
        </div>

        {mode === "sign-in" ? (
          <form
            className="space-y-4"
            onSubmit={signInForm.handleSubmit(onSignIn)}
            noValidate
          >
            <div className="space-y-2">
              <Label htmlFor="auth-email">{t("email")}</Label>
              <Input
                id="auth-email"
                type="email"
                autoComplete="email"
                className="h-10"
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
              <Label htmlFor="auth-password">{t("password")}</Label>
              <Input
                id="auth-password"
                type="password"
                autoComplete="current-password"
                className="h-10"
                aria-invalid={!!signInForm.formState.errors.password}
                {...signInForm.register("password")}
              />
              {signInForm.formState.errors.password ? (
                <p className="text-sm text-destructive" role="alert">
                  {signInForm.formState.errors.password.message}
                </p>
              ) : null}
            </div>
            <Button type="submit" disabled={busy} className="min-h-10">
              {t("signIn")}
            </Button>
          </form>
        ) : (
          <form
            className="space-y-4"
            onSubmit={registerForm.handleSubmit(onRegister)}
            noValidate
          >
            {surface === "company" ? (
              <p className="m-0 text-sm text-muted-foreground">
                {t("registerCompanyHint")}
              </p>
            ) : null}
            <div className="space-y-2">
              <Label htmlFor="auth-name">{t("name")}</Label>
              <Input
                id="auth-name"
                autoComplete="name"
                className="h-10"
                {...registerForm.register("name")}
              />
            </div>
            {surface === "company" ? (
              <>
                <div className="space-y-2">
                  <Label htmlFor="auth-company-name">{t("companyName")}</Label>
                  <Input
                    id="auth-company-name"
                    className="h-10"
                    aria-invalid={!!registerForm.formState.errors.companyName}
                    {...registerForm.register("companyName")}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="auth-company-slug">{t("companySlug")}</Label>
                  <Input
                    id="auth-company-slug"
                    className="h-10"
                    aria-invalid={!!registerForm.formState.errors.companySlug}
                    {...registerForm.register("companySlug")}
                  />
                  <p className="text-sm text-muted-foreground">
                    {t("companySlugHint", {
                      slug: registerForm.watch("companySlug") || "…",
                    })}
                  </p>
                </div>
              </>
            ) : null}
            <div className="space-y-2">
              <Label htmlFor="auth-email-reg">{t("email")}</Label>
              <Input
                id="auth-email-reg"
                type="email"
                autoComplete="email"
                className="h-10"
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
              <Label htmlFor="auth-password-reg">{t("password")}</Label>
              <Input
                id="auth-password-reg"
                type="password"
                autoComplete="new-password"
                className="h-10"
                aria-invalid={!!registerForm.formState.errors.password}
                {...registerForm.register("password")}
              />
              {registerForm.formState.errors.password ? (
                <p className="text-sm text-destructive" role="alert">
                  {registerForm.formState.errors.password.message}
                </p>
              ) : null}
            </div>
            <Button type="submit" disabled={busy} className="min-h-10">
              {t("register")}
            </Button>
          </form>
        )}

        <Button
          type="button"
          variant="outline"
          disabled={busy || !activeEmail}
          onClick={() => void sendMagicLink()}
          className="min-h-10"
        >
          {t("magicLink")}
        </Button>

        {demoHints ? (
          <p className="text-sm text-muted-foreground">
            Memory-mock demos: {demoHints.platformEmail} /{" "}
            {demoHints.companyOwnerEmail} — {t("password").toLowerCase()}{" "}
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
        {busy ? (
          <p className="text-sm text-muted-foreground">{tCommon("loading")}</p>
        ) : null}
      </CardContent>
    </Card>
  );
}

const setPasswordFormSchema = setPasswordInputSchema.pick({ password: true });

type SetPasswordValues = z.infer<typeof setPasswordFormSchema>;

export function SetPasswordForm({ token }: { token?: string }) {
  const t = useTranslations("auth");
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
        router.push("/app/onboarding");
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
          <h2 className="font-display text-xl font-medium">{t("setPassword")}</h2>
          <p className="mt-1 text-sm text-muted-foreground">{t("inviteHint")}</p>
        </div>
        <form
          className="space-y-4"
          onSubmit={form.handleSubmit(onSubmit)}
          noValidate
        >
          <div className="space-y-2">
            <Label htmlFor="set-password">{t("password")}</Label>
            <Input
              id="set-password"
              type="password"
              autoComplete="new-password"
              className="h-10"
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
            className="min-h-10"
          >
            {t("setPassword")}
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
