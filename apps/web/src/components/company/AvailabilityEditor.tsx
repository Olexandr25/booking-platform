"use client";

import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import type {
  AvailabilityBlockoutRecord,
  AvailabilityRuleRecord,
  StaffRecord,
} from "@/lib/data/types";
import styles from "./forms.module.css";

const WEEKDAY_VALUES = [1, 2, 3, 4, 5, 6, 0] as const;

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
  const t = useTranslations("company.availability");
  const tCommon = useTranslations("common");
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
    return (id: string) => map.get(id) ?? t("staffFallback");
  }, [staff, t]);

  function weekdayLabel(value: number): string {
    return t(`weekdays.${value}` as "weekdays.0");
  }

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
      if (!res.ok) throw new Error(json.message ?? t("saveFailed"));
      setRules(json.rules);
      setBlockouts(json.blockouts);
      setStatus(t("saved"));
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className={styles.stack}>
      <div className={styles.field}>
        <label>{t("staffForRows")}</label>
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
          {t("weeklyHours")}
        </h2>
        <div className={styles.field}>
          <label>{t("weekday")}</label>
          <select
            value={weekday}
            onChange={(e) => setWeekday(Number(e.target.value))}
          >
            {WEEKDAY_VALUES.map((day) => (
              <option key={day} value={day}>
                {weekdayLabel(day)}
              </option>
            ))}
          </select>
        </div>
        <div className={styles.field}>
          <label>{t("start")}</label>
          <input
            type="time"
            value={startTime}
            onChange={(e) => setStartTime(e.target.value)}
          />
        </div>
        <div className={styles.field}>
          <label>{t("end")}</label>
          <input
            type="time"
            value={endTime}
            onChange={(e) => setEndTime(e.target.value)}
          />
        </div>
        <div className={styles.actions}>
          <button type="button" className={styles.buttonSecondary} onClick={addRule}>
            {t("addRule")}
          </button>
        </div>
        <ul className={styles.list}>
          {rules.map((rule) => (
            <li key={rule.id} className={styles.listItem}>
              <strong>
                {staffName(rule.staffId)} · {weekdayLabel(rule.weekday)}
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
                  {tCommon("remove")}
                </button>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className={styles.stack}>
        <h2 style={{ margin: 0, fontFamily: "var(--bp-font-display)" }}>
          {t("blockouts")}
        </h2>
        <div className={styles.field}>
          <label>{t("date")}</label>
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
            {t("addBlockout")}
          </button>
        </div>
        <ul className={styles.list}>
          {blockouts.map((block) => (
            <li key={block.id} className={styles.listItem}>
              <strong>
                {staffName(block.staffId)} · {block.date}
              </strong>
              <span className={styles.muted}>
                {block.isClosed ? t("closedAllDay") : t("partial")}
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
                  {tCommon("remove")}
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
          onClick={() => void saveAll()}
          disabled={saving}
        >
          {saving ? tCommon("saving") : t("save")}
        </button>
      </div>
      {status ? <p className={styles.status}>{status}</p> : null}
      {error ? <p className={styles.error}>{error}</p> : null}
    </div>
  );
}
