import { z } from "zod";
import { bookingContactSchema } from "@booking/domain";

/** Contacts step: required name/phone/email + consent checkbox. */
export const bookingContactsFormSchema = bookingContactSchema.extend({
  consentAccepted: z.boolean().refine((value) => value === true, {
    message: "Consent is required",
  }),
});

export type BookingContactsFormValues = z.infer<
  typeof bookingContactsFormSchema
>;
