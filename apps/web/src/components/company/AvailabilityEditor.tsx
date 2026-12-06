"use client";

import { useMemo, useState } from "react";
import type {
  AvailabilityBlockoutRecord,
  AvailabilityRuleRecord,
  StaffRecord,
} from "@/lib/data/types";
import styles from "./forms.module.css";

const WEEKDAYS = [
  { value: 1, label: "Mon" },
  { value: 2, label: "Tue" },
  { value: 3, label: "Wed" },
  { value: 4, label: "Thu" },
  { value: 5, label: "Fri" },
  { value: 6, label: "Sat" },
  { value: 0, label: "Sun" },
] as const;

type Props = {
  initialRules: AvailabilityRuleRecord[];
  initialBlockouts: AvailabilityBlockoutRecord[];
  staff: StaffRecord[];
};

export function AvailabilityEditor({
  initialRules,
  initialBlockouts,
  staff,
}: Props) {
  const [rules, setRules] = useState(initialRules);
  const [blockouts, setBlockouts] = useState(initialBlockouts);
  const [staffId, setStaffId] = useState(staff[0]?.id ?? "");
  const [weekday, setWeekday] = useState(1);
  const [startTime, setStartTime] = useState("09:00");
  const [endTime, setEndTime] = useState("17:00");
  const [blockDate, setBlockDate] = useState("");
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const staffName = useMemo(() => {
    const map = new Map(staff.map((s) => [s.id, s.displayName]));
    return (id: string) => map.get(id) ?? "Staff";
  }, [staff]);

  function addRule() {
    if (!staffId) return;
    setRules((prev) => [
      ...prev,
      {
        id: crypto.randomUUID(),
        companyId: "",
        locationId: "",
        staffId,
        weekday,
        startTime,
        endTime,
      },
    ]);
  }

  function addBlockout() {
    if (!staffId || !blockDate) return;
    setBlockouts((prev) => [
      ...prev,
      {
        id: crypto.randomUUID(),
        companyId: "",
        locationId: "",
        staffId,
        date: blockDate,
        isClosed: true,
        startTime: null,
        endTime: null,
      },
    ]);
  }

  async function saveAll() {
    setSaving(true);
    setError(null);
    setStatus(null);
    try {
      const res = await fetch("/api/company/availability", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          rules: rules.map((rule) => ({
            id: rule.id,
            staffId: rule.staffId,
            weekday: rule.weekday,
            startTime: rule.startTime,
            endTime: rule.endTime,
          })),
          blockouts: blockouts.map((block) => ({
            id: block.id,
            staffId: block.staffId,
            date: block.date,
            isClosed: block.isClosed,
            startTime: block.startTime,
            endTime: block.endTime,
          })),
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message ?? "Save failed");
      setRules(json.rules);
      setBlockouts(json.blockouts);
      setStatus("Availability saved.");
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className={styles.stack}>
      <div className={styles.field}>
        <label>Staff for new rows</label>
        <select value={staffId} onChange={(e) => setStaffId(e.target.value)}>
          {staff.map((member) => (
            <option key={member.id} value={member.id}>
              {member.displayName}
            </option>
          ))}
        </select>
      </div>

      <section className={styles.stack}>
        <h2 style={{ margin: 0, fontFamily: "var(--bp-font-display)" }}>
          Weekly hours
        </h2>
        <div className={styles.field}>
          <label>Weekday</label>
          <select
            value={weekday}
            onChange={(e) => setWeekday(Number(e.target.value))}
          >
            {WEEKDAYS.map((day) => (
              <option key={day.value} value={day.value}>
                {day.label}
              </option>
            ))}
          </select>
        </div>
        <div className={styles.field}>
          <label>Start</label>
          <input
            type="time"
            value={startTime}
            onChange={(e) => setStartTime(e.target.value)}
          />
        </div>
        <div className={styles.field}>
          <label>End</label>
          <input
            type="time"
            value={endTime}
            onChange={(e) => setEndTime(e.target.value)}
          />
        </div>
        <div className={styles.actions}>
          <button type="button" className={styles.buttonSecondary} onClick={addRule}>
            Add weekly rule
          </button>
        </div>
        <ul className={styles.list}>
          {rules.map((rule) => (
            <li key={rule.id} className={styles.listItem}>
              <strong>
                {staffName(rule.staffId)} ·{" "}
                {WEEKDAYS.find((d) => d.value === rule.weekday)?.label}
              </strong>
              <span className={styles.muted}>
                {rule.startTime} – {rule.endTime}
              </span>
              <div className={styles.actions}>
                <button
                  type="button"
                  className={styles.buttonDanger}
                  onClick={() =>
                    setRules((prev) => prev.filter((r) => r.id !== rule.id))
                  }
                >
                  Remove
                </button>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className={styles.stack}>
        <h2 style={{ margin: 0, fontFamily: "var(--bp-font-display)" }}>
          Blockouts
        </h2>
        <div className={styles.field}>
          <label>Date</label>
          <input
            type="date"
            value={blockDate}
            onChange={(e) => setBlockDate(e.target.value)}
          />
        </div>
        <div className={styles.actions}>
          <button
            type="button"
            className={styles.buttonSecondary}
            onClick={addBlockout}
            disabled={!blockDate}
          >
            Add full-day blockout
          </button>
        </div>
        <ul className={styles.list}>
          {blockouts.map((block) => (
            <li key={block.id} className={styles.listItem}>
              <strong>
                {staffName(block.staffId)} · {block.date}
              </strong>
              <span className={styles.muted}>
                {block.isClosed ? "Closed all day" : "Partial"}
              </span>
              <div className={styles.actions}>
                <button
                  type="button"
                  className={styles.buttonDanger}
                  onClick={() =>
                    setBlockouts((prev) =>
                      prev.filter((b) => b.id !== block.id),
                    )
                  }
                >
                  Remove
                </button>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <div className={styles.actions}>
        <button
          type="button"
          className={styles.button}
          onClick={saveAll}
          disabled={saving}
        >
          {saving ? "Saving…" : "Save availability"}
        </button>
      </div>
      {status ? <p className={styles.status}>{status}</p> : null}
      {error ? <p className={styles.error}>{error}</p> : null}
    </div>
  );
}
