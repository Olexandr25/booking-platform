import { z } from "zod";

export const signInInputSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8).max(200),
});
export type SignInInput = z.infer<typeof signInInputSchema>;

export const registerInputSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8).max(200),
  name: z.string().min(1).max(200).optional(),
});
export type RegisterInput = z.infer<typeof registerInputSchema>;

export const setPasswordInputSchema = z.object({
  token: z.string().min(16).max(500),
  password: z.string().min(8).max(200),
});
export type SetPasswordInput = z.infer<typeof setPasswordInputSchema>;

export const magicLinkInputSchema = z.object({
  email: z.string().email(),
});
export type MagicLinkInput = z.infer<typeof magicLinkInputSchema>;
