"use client";

import { useMutation } from "@tanstack/react-query";
import type {
  MagicLinkInput,
  RegisterInput,
  SetPasswordInput,
  SignInInput,
} from "@booking/domain";
import { apiJson } from "./client-api";

export function useSignIn() {
  return useMutation({
    mutationFn: (input: SignInInput) =>
      apiJson<{ ok: true; session: unknown }>("/api/auth/sign-in", {
        method: "POST",
        body: JSON.stringify(input),
      }),
  });
}

export function useRegister() {
  return useMutation({
    mutationFn: (input: RegisterInput) =>
      apiJson<{ ok: true; session: unknown }>("/api/auth/register", {
        method: "POST",
        body: JSON.stringify(input),
      }),
  });
}

export function useMagicLink() {
  return useMutation({
    mutationFn: (input: MagicLinkInput) =>
      apiJson<{
        ok: true;
        message?: string;
        setPasswordPath?: string;
      }>("/api/auth/magic-link", {
        method: "POST",
        body: JSON.stringify(input),
      }),
  });
}

export function useSetPassword() {
  return useMutation({
    mutationFn: (input: SetPasswordInput) =>
      apiJson<{
        ok: true;
        session?: { roles?: string[]; companyId?: string | null };
      }>("/api/auth/set-password", {
        method: "POST",
        body: JSON.stringify(input),
      }),
  });
}
