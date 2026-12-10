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
  /** When set, provisions a company and owner membership in one step. */
  companyName: z.string().min(1).max(200).optional(),
  companySlug: z
    .string()
    .min(2)
    .max(64)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
    .optional(),
  companyDescription: z.string().max(2000).optional().nullable(),
  companyLocale: z.enum(["en", "uk", "de", "es", "fr", "nl"]).optional(),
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
