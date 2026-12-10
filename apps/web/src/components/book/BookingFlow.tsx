"use client";

import { useLocale, useTranslations } from "next-intl";
import { useEffect, useMemo } from "react";
import { useBookingWizardStore } from "@/lib/stores/booking-wizard-store";
import type {
  CategoryRecord,
  ConsentTextRecord,
  ServiceRecord,
  StaffRecord,
} from "@/lib/data/types";
import {
  companyBookPath,
  serviceBookPath,
  staffBookPath,
} from "@/lib/booking/deep-links";
import { CopyLinkButton } from "@/components/share/CopyLinkButton";
import { BookingContactsForm } from "@/components/book/BookingContactsForm";
import type { BookingContactsFormValues } from "@/lib/forms/booking-contacts";
import { isDefaultConsentBody } from "@/lib/i18n/defaults";
import { useBookSlots, useCreateBooking } from "@/lib/query/book";
import styles from "../company/forms.module.css";

type Props = {
  companySlug: string;
  companyName: string;
  timezone: string;
  categories: CategoryRecord[];
  services: ServiceRecord[];
  staff: StaffRecord[];
  consent: ConsentTextRecord | null;
  acceptsNewBookings: boolean;
  bookingBlockedMessage: string | null;
  initialServiceIds?: string[];
  initialStaffId?: string | null;
};

const STEPS = ["services", "staff", "slots", "contacts", "confirm"] as const;

export function BookingFlow({
  companySlug,
  companyName,
  timezone,
  categories,
  services,
  staff,
  consent,
  acceptsNewBookings,
  bookingBlockedMessage,
  initialServiceIds = [],
  initialStaffId = null,
}: Props) {
  const t = useTranslations("book");
  const tCommon = useTranslations("common");
  const locale = useLocale();
  const wizard = useBookingWizardStore();

  useEffect(() => {
    wizard.hydrate(companySlug, consent?.version ?? "v1");
    const knownServices = initialServiceIds.filter((id) =>
      services.some((s) => s.id === id),
    );
    const knownStaff =
      initialStaffId && staff.some((s) => s.id === initialStaffId)
        ? initialStaffId
        : null;
    if (knownServices.length > 0 || knownStaff) {
      wizard.applyDeepLink({
        serviceIds: knownServices,
        staffId: knownStaff,
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- hydrate once per slug/consent/deep-link
  }, [companySlug, consent?.version]);

  const categoryName = useMemo(() => {
    const map = new Map(categories.map((c) => [c.id, c.name]));
    return (id: string | null) =>
      id ? (map.get(id) ?? t("otherCategory")) : t("otherCategory");
  }, [categories, t]);

  const eligibleStaff = useMemo(() => {
    if (wizard.serviceIds.length === 0) return staff;
    return staff.filter((member) =>
      wizard.serviceIds.every((serviceId) =>
        member.serviceIds.includes(serviceId),
      ),
    );
  }, [staff, wizard.serviceIds]);

  const durationMinutes = useMemo(
    () =>
      wizard.serviceIds.reduce((sum, id) => {
        const service = services.find((s) => s.id === id);
        return sum + (service?.durationMinutes ?? 0);
      }, 0),
    [services, wizard.serviceIds],
  );

  const stepIndex = STEPS.indexOf(wizard.step);

  const slotsQuery = useBookSlots({
    companySlug,
    date: wizard.dateYmd,
    serviceIds: wizard.serviceIds,
    staffId:
      wizard.staffMode === "staff" && wizard.staffId ? wizard.staffId : null,
    enabled: acceptsNewBookings && wizard.step === "slots",
  });

  const createBooking = useCreateBooking(companySlug);
  const slots = slotsQuery.data?.slots ?? [];
  const loadingSlots = slotsQuery.isFetching;
  const submitting = createBooking.isPending;

  useEffect(() => {
    if (slotsQuery.error) {
      wizard.setError(slotsQuery.error.message);
    }
  }, [slotsQuery.error, wizard]);

  async function submitBooking(values: BookingContactsFormValues) {
    if (!wizard.selectedSlot) return;
    wizard.setContact({
      contactName: values.name,
      contactPhone: values.phone,
      contactEmail: values.email,
      consentAccepted: true,
    });
    wizard.setError(null);
    try {
      const result = await createBooking.mutateAsync({
        serviceIds: wizard.serviceIds,
        staffId: wizard.selectedSlot.staffId,
        startsAt: wizard.selectedSlot.startsAt,
        contact: {
          name: values.name,
          phone: values.phone,
          email: values.email,
        },
        consentVersion: wizard.consentVersion,
        consentAccepted: true,
        idempotencyKey: wizard.idempotencyKey,
      });
      wizard.markConfirmed(result.booking.id);
    } catch (error) {
      wizard.setError((error as Error).message);
    }
  }

  function formatSlotLabel(iso: string) {
    return new Intl.DateTimeFormat(locale, {
      timeZone: timezone,
      weekday: "short",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(iso));
  }

  return (
    <div className={styles.stack}>
      {!acceptsNewBookings ? (
        <p className={styles.error} role="alert">
          {bookingBlockedMessage ?? t("blocked")}
        </p>
      ) : null}

      <p className={styles.muted}>
        {t("stepProgress", {
          company: companyName,
          current: Math.max(stepIndex, 0) + 1,
          total: STEPS.length,
        })}
        {durationMinutes > 0
          ? t("durationSuffix", { minutes: durationMinutes })
          : ""}
      </p>

      <div className={styles.actions}>
        <CopyLinkButton
          path={companyBookPath(companySlug)}
          label={t("copyCompanyLink")}
        />
      </div>

      {wizard.step === "services" ? (
        <section className={styles.stack}>
          <h2 style={{ margin: 0, fontFamily: "var(--bp-font-display)" }}>
            {t("chooseServices")}
          </h2>
          <ul className={styles.list}>
            {services.map((service) => {
              const selected = wizard.serviceIds.includes(service.id);
              return (
                <li key={service.id} className={styles.stack}>
                  <button
                    type="button"
                    className={styles.listItem}
                    onClick={() => wizard.toggleService(service.id)}
                    style={{
                      width: "100%",
                      textAlign: "left",
                      cursor: "pointer",
                      borderColor: selected
                        ? "var(--bp-color-accent)"
                        : "var(--bp-color-line)",
                      background: selected
                        ? "var(--bp-color-accent-soft)"
                        : "var(--bp-color-paper-elevated)",
                    }}
                  >
                    <strong>{service.name}</strong>
                    {service.description ? (
                      <span className={styles.muted}>{service.description}</span>
                    ) : null}
                    <span className={styles.muted}>
                      {categoryName(service.categoryId)} ·{" "}
                      {service.durationMinutes} {tCommon("min")}
                      {service.priceCents != null
                        ? ` · ${(service.priceCents / 100).toFixed(2)} ${service.currency}`
                        : ""}
                    </span>
                  </button>
                  <div className={styles.actions}>
                    <CopyLinkButton
                      path={serviceBookPath(companySlug, service.id)}
                      label={t("copyServiceLink")}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
          <div className={styles.actions}>
            <button
              type="button"
              className={styles.button}
              disabled={wizard.serviceIds.length === 0 || !acceptsNewBookings}
              onClick={() => wizard.setStep("staff")}
            >
              {tCommon("continue")}
            </button>
          </div>
        </section>
      ) : null}

      {wizard.step === "staff" ? (
        <section className={styles.stack}>
          <h2 style={{ margin: 0, fontFamily: "var(--bp-font-display)" }}>
            {t("staffOrAny")}
          </h2>
          <button
            type="button"
            className={styles.listItem}
            onClick={() => wizard.setStaff(null, "any")}
            style={{
              width: "100%",
              textAlign: "left",
              cursor: "pointer",
              borderColor:
                wizard.staffMode === "any"
                  ? "var(--bp-color-accent)"
                  : "var(--bp-color-line)",
              background:
                wizard.staffMode === "any"
                  ? "var(--bp-color-accent-soft)"
                  : "var(--bp-color-paper-elevated)",
            }}
          >
            <strong>{t("anyAvailable")}</strong>
            <span className={styles.muted}>{t("anyAvailableHint")}</span>
          </button>
          <ul className={styles.list}>
            {eligibleStaff.map((member) => {
              const selected =
                wizard.staffMode === "staff" && wizard.staffId === member.id;
              return (
                <li key={member.id} className={styles.stack}>
                  <button
                    type="button"
                    className={styles.listItem}
                    onClick={() => wizard.setStaff(member.id, "staff")}
                    style={{
                      width: "100%",
                      textAlign: "left",
                      cursor: "pointer",
                      borderColor: selected
                        ? "var(--bp-color-accent)"
                        : "var(--bp-color-line)",
                      background: selected
                        ? "var(--bp-color-accent-soft)"
                        : "var(--bp-color-paper-elevated)",
                    }}
                  >
                    <span className="flex items-center gap-3">
                      {member.photoUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={member.photoUrl}
                          alt=""
                          className="h-10 w-10 rounded-full object-cover"
                        />
                      ) : null}
                      <strong>{member.displayName}</strong>
                    </span>
                  </button>
                  <div className={styles.actions}>
                    <CopyLinkButton
                      path={staffBookPath(companySlug, member.id)}
                      label={t("copyStaffLink")}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
          <div className={styles.actions}>
            <button
              type="button"
              className={styles.buttonSecondary}
              onClick={() => wizard.setStep("services")}
            >
              {tCommon("back")}
            </button>
            <button
              type="button"
              className={styles.button}
              disabled={
                !acceptsNewBookings ||
                (wizard.staffMode === "staff" && !wizard.staffId)
              }
              onClick={() => wizard.setStep("slots")}
            >
              {tCommon("continue")}
            </button>
          </div>
        </section>
      ) : null}

      {wizard.step === "slots" ? (
        <section className={styles.stack}>
          <h2 style={{ margin: 0, fontFamily: "var(--bp-font-display)" }}>
            {t("dateSlots")}
          </h2>
          <div className={styles.field}>
            <label htmlFor="book-date">{t("dateLabel", { timezone })}</label>
            <input
              id="book-date"
              type="date"
              value={wizard.dateYmd}
              onChange={(e) => wizard.setDate(e.target.value)}
            />
          </div>
          {loadingSlots ? (
            <p className={styles.muted}>{t("loadingSlots")}</p>
          ) : slots.length === 0 ? (
            <p className={styles.muted}>{t("noSlots")}</p>
          ) : (
            <ul className={styles.list}>
              {slots.map((slot) => {
                const selected =
                  wizard.selectedSlot?.startsAt === slot.startsAt &&
                  wizard.selectedSlot?.staffId === slot.staffId;
                return (
                  <li key={`${slot.startsAt}-${slot.staffId}`}>
                    <button
                      type="button"
                      className={styles.listItem}
                      onClick={() => wizard.setSlot(slot)}
                      style={{
                        width: "100%",
                        textAlign: "left",
                        cursor: "pointer",
                        borderColor: selected
                          ? "var(--bp-color-accent)"
                          : "var(--bp-color-line)",
                        background: selected
                          ? "var(--bp-color-accent-soft)"
                          : "var(--bp-color-paper-elevated)",
                      }}
                    >
                      <strong>{formatSlotLabel(slot.startsAt)}</strong>
                      <span className={styles.muted}>
                        {t("withStaff", { name: slot.staffDisplayName })}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
          <div className={styles.actions}>
            <button
              type="button"
              className={styles.buttonSecondary}
              onClick={() => wizard.setStep("staff")}
            >
              {tCommon("back")}
            </button>
            <button
              type="button"
              className={styles.button}
              disabled={!wizard.selectedSlot}
              onClick={() => wizard.setStep("contacts")}
            >
              {tCommon("continue")}
            </button>
          </div>
        </section>
      ) : null}

      {wizard.step === "contacts" ? (
        <section className={styles.stack}>
          <h2 style={{ margin: 0, fontFamily: "var(--bp-font-display)" }}>
            {t("yourDetails")}
          </h2>
          {wizard.selectedSlot ? (
            <p className={styles.muted}>
              {formatSlotLabel(wizard.selectedSlot.startsAt)} ·{" "}
              {wizard.selectedSlot.staffDisplayName}
            </p>
          ) : null}
          <BookingContactsForm
            consentVersion={consent?.version ?? wizard.consentVersion}
            consentBody={
              !consent?.body || isDefaultConsentBody(consent.body)
                ? t("defaultConsentBody")
                : consent.body
            }
            defaultValues={{
              name: wizard.contactName,
              phone: wizard.contactPhone,
              email: wizard.contactEmail,
              consentAccepted: wizard.consentAccepted,
            }}
            submitting={submitting}
            onBack={() => wizard.setStep("slots")}
            onSubmit={submitBooking}
          />
        </section>
      ) : null}

      {wizard.step === "confirm" ? (
        <section className={styles.stack}>
          <h2 style={{ margin: 0, fontFamily: "var(--bp-font-display)" }}>
            {t("confirmedTitle")}
          </h2>
          <p className={styles.status}>{t("confirmedHint")}</p>
          {wizard.selectedSlot ? (
            <div className={styles.listItem}>
              <strong>{formatSlotLabel(wizard.selectedSlot.startsAt)}</strong>
              <span className={styles.muted}>
                {wizard.selectedSlot.staffDisplayName} · {durationMinutes}{" "}
                {tCommon("min")}
              </span>
              <span className={styles.muted}>
                {t("ref", {
                  id: wizard.confirmedBookingId?.slice(0, 8) ?? "",
                })}
              </span>
            </div>
          ) : null}
          <div className={styles.actions}>
            <button
              type="button"
              className={styles.button}
              onClick={() => wizard.reset(companySlug, consent?.version ?? "v1")}
            >
              {t("bookAnother")}
            </button>
          </div>
        </section>
      ) : null}

      {wizard.error ? <p className={styles.error}>{wizard.error}</p> : null}
    </div>
  );
}
