"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Button, Input, Label } from "@booking/ui";
import { useTranslations } from "next-intl";
import { Controller, useForm } from "react-hook-form";
import {
  bookingContactsFormSchema,
  type BookingContactsFormValues,
} from "@/lib/forms/booking-contacts";
import styles from "../company/forms.module.css";

type Props = {
  consentVersion: string;
  consentBody: string;
  defaultValues: {
    name: string;
    phone: string;
    email: string;
    consentAccepted: boolean;
  };
  submitting: boolean;
  onBack: () => void;
  onSubmit: (values: BookingContactsFormValues) => void | Promise<void>;
};

export function BookingContactsForm({
  consentVersion,
  consentBody,
  defaultValues,
  submitting,
  onBack,
  onSubmit,
}: Props) {
  const t = useTranslations("book");
  const tCommon = useTranslations("common");
  const form = useForm<BookingContactsFormValues>({
    resolver: zodResolver(bookingContactsFormSchema),
    defaultValues: {
      name: defaultValues.name,
      phone: defaultValues.phone,
      email: defaultValues.email,
      consentAccepted: defaultValues.consentAccepted,
    },
  });

  return (
    <form
      className={styles.stack}
      onSubmit={form.handleSubmit((values) => void onSubmit(values))}
      noValidate
    >
      <div className={styles.field}>
        <Label htmlFor="contact-name">{t("name")}</Label>
        <Input
          id="contact-name"
          className="h-10"
          aria-invalid={!!form.formState.errors.name}
          {...form.register("name")}
        />
        {form.formState.errors.name ? (
          <p className={styles.error} role="alert">
            {form.formState.errors.name.message}
          </p>
        ) : null}
      </div>
      <div className={styles.field}>
        <Label htmlFor="contact-phone">{t("phone")}</Label>
        <Input
          id="contact-phone"
          type="tel"
          className="h-10"
          aria-invalid={!!form.formState.errors.phone}
          {...form.register("phone")}
        />
        {form.formState.errors.phone ? (
          <p className={styles.error} role="alert">
            {form.formState.errors.phone.message}
          </p>
        ) : null}
      </div>
      <div className={styles.field}>
        <Label htmlFor="contact-email">{t("email")}</Label>
        <Input
          id="contact-email"
          type="email"
          className="h-10"
          aria-invalid={!!form.formState.errors.email}
          {...form.register("email")}
        />
        {form.formState.errors.email ? (
          <p className={styles.error} role="alert">
            {form.formState.errors.email.message}
          </p>
        ) : null}
      </div>
      <Controller
        control={form.control}
        name="consentAccepted"
        render={({ field }) => (
          <label
            className={styles.muted}
            style={{ display: "grid", gap: "0.4rem" }}
          >
            <span>
              <input
                type="checkbox"
                checked={field.value === true}
                onChange={(e) =>
                  field.onChange(e.target.checked ? true : false)
                }
                onBlur={field.onBlur}
                ref={field.ref}
              />{" "}
              {t("consentLabel", { version: consentVersion })}
            </span>
            <span>{consentBody}</span>
          </label>
        )}
      />
      {form.formState.errors.consentAccepted ? (
        <p className={styles.error} role="alert">
          {form.formState.errors.consentAccepted.message}
        </p>
      ) : null}
      <div className={styles.actions}>
        <Button
          type="button"
          variant="secondary"
          onClick={onBack}
          className="min-h-10"
        >
          {tCommon("back")}
        </Button>
        <Button type="submit" disabled={submitting} className="min-h-10">
          {submitting ? t("confirming") : t("confirmBooking")}
        </Button>
      </div>
    </form>
  );
}
