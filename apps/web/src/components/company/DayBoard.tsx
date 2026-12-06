"use client";

import { useCallback, useEffect, useState } from "react";
import {
  useCompanyUiStore,
  type DayBoardScope,
} from "@/lib/stores/company-ui-store";
import type { StaffRecord } from "@/lib/data/types";
import styles from "./forms.module.css";

type BoardBooking = {
  id: string;
  staffId: string;
  staffDisplayName: string;
  contactName: string;
  contactPhone: string;
  contactEmail: string;
  status: string;
  startsAt: string;
  endsAt: string;
  serviceNames: string[];
};

function formatTime(iso: string, timeZone: string): string {
  return new Intl.DateTimeFormat(undefined, {
    timeZone,
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

function statusActions(status: string): Array<{
  label: string;
  next: "confirmed" | "completed" | "cancelled" | "no_show";
  danger?: boolean;
}> {
  if (status === "pending") {
    return [
      { label: "Confirm", next: "confirmed" },
      { label: "Cancel", next: "cancelled", danger: true },
    ];
  }
  if (status === "confirmed") {
    return [
      { label: "Complete", next: "completed" },
      { label: "No-show", next: "no_show" },
      { label: "Cancel", next: "cancelled", danger: true },
    ];
  }
  return [];
}

export function DayBoard() {
  const dateYmd = useCompanyUiStore((s) => s.dayBoardDateYmd);
  const scope = useCompanyUiStore((s) => s.dayBoardScope);
  const ownStaffId = useCompanyUiStore((s) => s.dayBoardOwnStaffId);
  const setDateYmd = useCompanyUiStore((s) => s.setDayBoardDateYmd);
  const setScope = useCompanyUiStore((s) => s.setDayBoardScope);
  const setOwnStaffId = useCompanyUiStore((s) => s.setDayBoardOwnStaffId);

  const [timezone, setTimezone] = useState("Europe/Kyiv");
  const [staff, setStaff] = useState<StaffRecord[]>([]);
  const [bookings, setBookings] = useState<BoardBooking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({
        date: dateYmd,
        scope,
      });
      if (scope === "own" && ownStaffId) {
        params.set("staffId", ownStaffId);
      }
      const res = await fetch(`/api/company/bookings?${params.toString()}`);
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.message ?? "Could not load day board");
      }
      setTimezone(json.timezone ?? "UTC");
      setStaff(json.staff ?? []);
      setBookings(json.bookings ?? []);
      if (
        scope === "own" &&
        !ownStaffId &&
        Array.isArray(json.staff) &&
        json.staff.length > 0
      ) {
        setOwnStaffId(json.staff[0].id);
      }
    } catch (err) {
      setBookings([]);
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, [dateYmd, scope, ownStaffId, setOwnStaffId]);

  useEffect(() => {
    void load();
  }, [load]);

  async function changeStatus(
    bookingId: string,
    next: "confirmed" | "completed" | "cancelled" | "no_show",
  ) {
    setBusyId(bookingId);
    setError(null);
    try {
      const res = await fetch(`/api/company/bookings/${bookingId}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ status: next }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message ?? "Status update failed");
      setBookings((prev) =>
        prev.map((b) => (b.id === bookingId ? { ...b, ...json.booking } : b)),
      );
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusyId(null);
    }
  }

  function onScopeChange(next: DayBoardScope) {
    setScope(next);
    if (next === "own" && !ownStaffId && staff[0]) {
      setOwnStaffId(staff[0].id);
    }
  }

  return (
    <section className={styles.stack} aria-label="Day board">
      <header className={styles.stack} style={{ gap: "0.5rem" }}>
        <h2 style={{ margin: 0, fontSize: "1.15rem" }}>Today’s bookings</h2>
        <p className={styles.muted} style={{ margin: 0 }}>
          Confirm, complete, or cancel · Own / All staff toggle
        </p>
      </header>

      <div className={styles.actions} style={{ marginTop: 0 }}>
        <label className={styles.field} style={{ flex: "1 1 10rem" }}>
          <span>Date</span>
          <input
            type="date"
            value={dateYmd}
            onChange={(e) => setDateYmd(e.target.value)}
          />
        </label>
        <div
          role="group"
          aria-label="Staff scope"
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
              {value === "all" ? "All staff" : "Own"}
            </button>
          ))}
        </div>
      </div>

      {scope === "own" ? (
        <label className={styles.field}>
          <span>Staff (own view)</span>
          <select
            value={ownStaffId ?? ""}
            onChange={(e) => setOwnStaffId(e.target.value || null)}
          >
            <option value="">Select staff…</option>
            {staff.map((member) => (
              <option key={member.id} value={member.id}>
                {member.displayName}
              </option>
            ))}
          </select>
        </label>
      ) : null}

      {error ? <p className={styles.error}>{error}</p> : null}
      {loading ? <p className={styles.muted}>Loading…</p> : null}

      {!loading && bookings.length === 0 && !error ? (
        <p className={styles.muted}>No bookings for this day.</p>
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
                  {formatTime(booking.startsAt, timezone)}–
                  {formatTime(booking.endsAt, timezone)}
                </strong>
                <span className={styles.muted}>{booking.status}</span>
              </div>
              <div>
                {booking.contactName || "Guest"} · {booking.contactPhone}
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
                      disabled={busyId === booking.id}
                      onClick={() => changeStatus(booking.id, action.next)}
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
