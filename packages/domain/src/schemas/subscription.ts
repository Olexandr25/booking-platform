import { z } from "zod";
import { subscriptionPlanSchema, subscriptionStatusSchema } from "./enums";

/** Trial length locked at 18 days. */
export const TRIAL_DAYS = 18 as const;

export const subscriptionSchema = z.object({
  id: z.string().uuid(),
  companyId: z.string().uuid(),
  plan: subscriptionPlanSchema,
  status: subscriptionStatusSchema,
  trialEndsAt: z.coerce.date().nullable(),
  currentPeriodEnd: z.coerce.date().nullable(),
  suspendReason: z.string().max(1000).nullable(),
  accessDeniedReason: z.string().max(1000).nullable(),
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),
});
export type Subscription = z.infer<typeof subscriptionSchema>;
