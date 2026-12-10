"use client";

import { useLocale, useTranslations } from "next-intl";
import { useEffect } from "react";
import {
  useCompanyUiStore,
  type DayBoardScope,
} from "@/lib/stores/company-ui-store";
import {
  useCompanyDayBoard,
  useUpdateBookingStatus,
} from "@/lib/query/company";
import styles from "./forms.module.css";

function formatTime(iso: string, timeZone: string, locale: string): string {
  return new Intl.DateTimeFormat(locale, {
    timeZone,
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

export function DayBoard() {
  const t = useTranslations("company.dayBoard");
  const tCommon = useTranslations("common");
  const locale = useLocale();
  const dateYmd = useCompanyUiStore((s) => s.dayBoardDateYmd);
  const scope = useCompanyUiStore((s) => s.dayBoardScope);
  const ownStaffId = useCompanyUiStore((s) => s.dayBoardOwnStaffId);
  const setDateYmd = useCompanyUiStore((s) => s.setDayBoardDateYmd);
  const setScope = useCompanyUiStore((s) => s.setDayBoardScope);
  const setOwnStaffId = useCompanyUiStore((s) => s.setDayBoardOwnStaffId);

  const boardQuery = useCompanyDayBoard({
    date: dateYmd,
    scope,
    staffId: ownStaffId,
  });
  const updateStatus = useUpdateBookingStatus();

  const timezone = boardQuery.data?.timezone ?? "Europe/Kyiv";
  const staff = boardQuery.data?.staff ?? [];
  const bookings = boardQuery.data?.bookings ?? [];
  const loading = boardQuery.isLoading;
  const error =
    boardQuery.error?.message ??
    (updateStatus.error ? updateStatus.error.message : null);

  useEffect(() => {
    if (
      scope === "own" &&
      !ownStaffId &&
      staff.length > 0 &&
      staff[0]
    ) {
      setOwnStaffId(staff[0].id);
    }
  }, [scope, ownStaffId, staff, setOwnStaffId]);

  function onScopeChange(next: DayBoardScope) {
    setScope(next);
    if (next === "own" && !ownStaffId && staff[0]) {
      setOwnStaffId(staff[0].id);
    }
  }

  function statusActions(status: string): Array<{
    label: string;
    next: "confirmed" | "completed" | "cancelled" | "no_show";
    danger?: boolean;
  }> {
    if (status === "pending") {
      return [
        { label: t("confirm"), next: "confirmed" },
        { label: t("cancel"), next: "cancelled", danger: true },
      ];
    }
    if (status === "confirmed") {
      return [
        { label: t("complete"), next: "completed" },
        { label: t("noShow"), next: "no_show" },
        { label: t("cancel"), next: "cancelled", danger: true },
      ];
    }
    return [];
  }

  function statusLabel(status: string): string {
    const key = `status.${status}` as
      | "status.pending"
      | "status.confirmed"
      | "status.completed"
      | "status.cancelled"
      | "status.no_show";
    try {
      return t(key);
    } catch {
      return status;
    }
  }

  return (
    <section className={styles.stack} aria-label={t("aria")}>
      <header className={styles.stack} style={{ gap: "0.5rem" }}>
        <h2 style={{ margin: 0, fontSize: "1.15rem" }}>{t("title")}</h2>
        <p className={styles.muted} style={{ margin: 0 }}>
          {t("subtitle")}
        </p>
      </header>

      <div className={styles.actions} style={{ marginTop: 0 }}>
        <label className={styles.field} style={{ flex: "1 1 10rem" }}>
          <span>{t("date")}</span>
          <input
            type="date"
            value={dateYmd}
            onChange={(e) => setDateYmd(e.target.value)}
          />
        </label>
        <div
          role="group"
          aria-label={t("scopeAria")}
          className={styles.chipRow}
          style={{ alignItems: "flex-end", paddingBottom: "0.15rem" }}
        >
          {(["all", "own"] as const).map((value) => (
            <button
              key={value}
              type="button"
              className={
                scope === value ? `${styles.chip} ${styles.chipActive}` : styles.chip
              }
              onClick={() => onScopeChange(value)}
            >
              {value === "all" ? t("allStaff") : t("own")}
            </button>
          ))}
        </div>
      </div>

      {scope === "own" ? (
        <label className={styles.field}>
          <span>{t("ownStaff")}</span>
          <select
            value={ownStaffId ?? ""}
            onChange={(e) => setOwnStaffId(e.target.value || null)}
          >
            <option value="">{tCommon("none")}</option>
            {staff.map((member) => (
              <option key={member.id} value={member.id}>
                {member.displayName}
              </option>
            ))}
          </select>
        </label>
      ) : null}

      {error ? <p className={styles.error}>{error}</p> : null}
      {loading ? <p className={styles.muted}>{t("loading")}</p> : null}

      {!loading && bookings.length === 0 && !error ? (
        <p className={styles.muted}>{t("empty")}</p>
      ) : null}

      <ul className={styles.list}>
        {bookings.map((booking) => {
          const actions = statusActions(booking.status);
          return (
            <li key={booking.id} className={styles.listItem}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  gap: "0.75rem",
                  flexWrap: "wrap",
                }}
              >
                <strong>
                  {formatTime(booking.startsAt, timezone, locale)}–
                  {formatTime(booking.endsAt, timezone, locale)}
                </strong>
                <span className={styles.muted}>{statusLabel(booking.status)}</span>
              </div>
              <div>
                {booking.contactName || t("guest")} · {booking.contactPhone}
              </div>
              <div className={styles.muted}>
                {booking.staffDisplayName} · {booking.serviceNames.join(", ")}
              </div>
              {actions.length > 0 ? (
                <div className={styles.actions}>
                  {actions.map((action) => (
                    <button
                      key={action.next}
                      type="button"
                      className={
                        action.danger ? styles.buttonDanger : styles.buttonSecondary
                      }
                      disabled={updateStatus.isPending}
                      onClick={() =>
                        updateStatus.mutate({
                          bookingId: booking.id,
                          status: action.next,
                        })
                      }
                    >
                      {action.label}
                    </button>
                  ))}
                </div>
              ) : null}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
