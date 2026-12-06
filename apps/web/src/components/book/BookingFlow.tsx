"use client";

import { useEffect, useMemo } from "react";
import { useCompanyUiStore } from "@/lib/stores/company-ui-store";
import type {
  CategoryRecord,
  ServiceRecord,
  StaffRecord,
} from "@/lib/data/types";
import styles from "../company/forms.module.css";

type Props = {
  companySlug: string;
  companyName: string;
  categories: CategoryRecord[];
  services: ServiceRecord[];
  staff: StaffRecord[];
  acceptsNewBookings: boolean;
  bookingBlockedMessage: string | null;
};

export function BookingFlow({
  companySlug,
  companyName,
  categories,
  services,
  staff,
  acceptsNewBookings,
  bookingBlockedMessage,
}: Props) {
  const wizard = useCompanyUiStore((s) => s.bookingWizard);
  const resetBookingWizard = useCompanyUiStore((s) => s.resetBookingWizard);
  const toggleWizardService = useCompanyUiStore((s) => s.toggleWizardService);
  const setBookingStep = useCompanyUiStore((s) => s.setBookingStep);
  const setWizardStaff = useCompanyUiStore((s) => s.setWizardStaff);

  useEffect(() => {
    if (wizard.companySlug !== companySlug) {
      resetBookingWizard(companySlug);
    }
  }, [companySlug, resetBookingWizard, wizard.companySlug]);

  const categoryName = useMemo(() => {
    const map = new Map(categories.map((c) => [c.id, c.name]));
    return (id: string | null) =>
      id ? (map.get(id) ?? "Other") : "Other";
  }, [categories]);

  const eligibleStaff = useMemo(() => {
    if (wizard.serviceIds.length === 0) return staff;
    return staff.filter((member) =>
      wizard.serviceIds.every((serviceId) =>
        member.serviceIds.includes(serviceId),
      ),
    );
  }, [staff, wizard.serviceIds]);

  return (
    <div className={styles.stack}>
      {!acceptsNewBookings ? (
        <p className={styles.error} role="alert">
          {bookingBlockedMessage ??
            "This company is not accepting new bookings."}
        </p>
      ) : null}

      <p className={styles.muted}>
        Booking at <strong>{companyName}</strong> · step{" "}
        {wizard.step === "services" ? "1/2 services" : "2/2 staff"}
      </p>

      {wizard.step === "services" ? (
        <section className={styles.stack}>
          <h2 style={{ margin: 0, fontFamily: "var(--bp-font-display)" }}>
            Choose services
          </h2>
          <ul className={styles.list}>
            {services.map((service) => {
              const selected = wizard.serviceIds.includes(service.id);
              return (
                <li key={service.id}>
                  <button
                    type="button"
                    className={styles.listItem}
                    onClick={() => toggleWizardService(service.id)}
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
                    <span className={styles.muted}>
                      {categoryName(service.categoryId)} ·{" "}
                      {service.durationMinutes} min
                      {service.priceCents != null
                        ? ` · ${(service.priceCents / 100).toFixed(2)} ${service.currency}`
                        : ""}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
          <div className={styles.actions}>
            <button
              type="button"
              className={styles.button}
              disabled={wizard.serviceIds.length === 0 || !acceptsNewBookings}
              onClick={() => setBookingStep("staff")}
            >
              Continue
            </button>
          </div>
        </section>
      ) : null}

      {wizard.step === "staff" ? (
        <section className={styles.stack}>
          <h2 style={{ margin: 0, fontFamily: "var(--bp-font-display)" }}>
            Staff or any
          </h2>
          <button
            type="button"
            className={styles.listItem}
            onClick={() => setWizardStaff(null, "any")}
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
            <strong>Any available</strong>
            <span className={styles.muted}>
              We’ll pick someone who can do your services.
            </span>
          </button>
          <ul className={styles.list}>
            {eligibleStaff.map((member) => {
              const selected =
                wizard.staffMode === "staff" && wizard.staffId === member.id;
              return (
                <li key={member.id}>
                  <button
                    type="button"
                    className={styles.listItem}
                    onClick={() => setWizardStaff(member.id, "staff")}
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
                    <strong>{member.displayName}</strong>
                  </button>
                </li>
              );
            })}
          </ul>
          <div className={styles.actions}>
            <button
              type="button"
              className={styles.buttonSecondary}
              onClick={() => setBookingStep("services")}
            >
              Back
            </button>
            <button type="button" className={styles.button} disabled>
              Slots coming next
            </button>
          </div>
          <p className={styles.muted}>
            Date/slots and contacts+consent are not in this slice yet.
          </p>
        </section>
      ) : null}
    </div>
  );
}
