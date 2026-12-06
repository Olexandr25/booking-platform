"use client";

import { useState } from "react";
import { CopyLinkButton } from "@/components/share/CopyLinkButton";
import { staffBookPath } from "@/lib/booking/deep-links";
import type { ServiceRecord, StaffRecord } from "@/lib/data/types";
import styles from "./forms.module.css";

type Draft = {
  id?: string;
  displayName: string;
  isActive: boolean;
  serviceIds: string[];
};

export function StaffManager({
  companySlug,
  initialStaff,
  services,
}: {
  companySlug: string;
  initialStaff: StaffRecord[];
  services: ServiceRecord[];
}) {
  const [staffList, setStaffList] = useState(initialStaff);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);

  function startCreate() {
    setDraft({
      displayName: "",
      isActive: true,
      serviceIds: [],
    });
  }

  function startEdit(member: StaffRecord) {
    setDraft({
      id: member.id,
      displayName: member.displayName,
      isActive: member.isActive,
      serviceIds: [...member.serviceIds],
    });
  }

  function toggleService(serviceId: string) {
    if (!draft) return;
    setDraft({
      ...draft,
      serviceIds: draft.serviceIds.includes(serviceId)
        ? draft.serviceIds.filter((id) => id !== serviceId)
        : [...draft.serviceIds, serviceId],
    });
  }

  async function saveDraft() {
    if (!draft) return;
    setError(null);
    const res = await fetch("/api/company/staff", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(draft),
    });
    const json = await res.json();
    if (!res.ok) {
      setError(json.message ?? "Could not save staff");
      return;
    }
    setStaffList((prev) => {
      const idx = prev.findIndex((s) => s.id === json.staff.id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = json.staff;
        return next;
      }
      return [...prev, json.staff];
    });
    setDraft(null);
    setStatus("Staff saved.");
  }

  async function removeStaff(id: string) {
    setError(null);
    const res = await fetch(`/api/company/staff?id=${id}`, { method: "DELETE" });
    const json = await res.json();
    if (!res.ok) {
      setError(json.message ?? "Could not delete staff");
      return;
    }
    setStaffList((prev) => prev.filter((s) => s.id !== id));
  }

  return (
    <div className={styles.stack}>
      <div className={styles.actions}>
        <button type="button" className={styles.button} onClick={startCreate}>
          Add staff
        </button>
      </div>

      {draft ? (
        <div className={styles.listItem}>
          <div className={styles.field}>
            <label>Display name</label>
            <input
              value={draft.displayName}
              onChange={(e) =>
                setDraft({ ...draft, displayName: e.target.value })
              }
            />
          </div>
          <label className={styles.muted}>
            <input
              type="checkbox"
              checked={draft.isActive}
              onChange={(e) =>
                setDraft({ ...draft, isActive: e.target.checked })
              }
            />{" "}
            Active
          </label>
          <p className={styles.muted}>Services this staff can deliver</p>
          <div className={styles.chipRow}>
            {services.map((service) => {
              const active = draft.serviceIds.includes(service.id);
              return (
                <button
                  key={service.id}
                  type="button"
                  className={`${styles.chip} ${active ? styles.chipActive : ""}`}
                  onClick={() => toggleService(service.id)}
                >
                  {service.name}
                </button>
              );
            })}
          </div>
          <div className={styles.actions}>
            <button type="button" className={styles.button} onClick={saveDraft}>
              Save
            </button>
            <button
              type="button"
              className={styles.buttonSecondary}
              onClick={() => setDraft(null)}
            >
              Cancel
            </button>
          </div>
        </div>
      ) : null}

      <ul className={styles.list}>
        {staffList.map((member) => (
          <li key={member.id} className={styles.listItem}>
            <strong>{member.displayName}</strong>
            <span className={styles.muted}>
              {member.serviceIds.length} service
              {member.serviceIds.length === 1 ? "" : "s"}
              {member.isActive ? "" : " · inactive"}
            </span>
            <div className={styles.actions}>
              <CopyLinkButton
                path={staffBookPath(companySlug, member.id)}
                label="Copy link"
              />
              <button
                type="button"
                className={styles.buttonSecondary}
                onClick={() => startEdit(member)}
              >
                Edit
              </button>
              <button
                type="button"
                className={styles.buttonDanger}
                onClick={() => removeStaff(member.id)}
              >
                Delete
              </button>
            </div>
          </li>
        ))}
      </ul>

      {status ? <p className={styles.status}>{status}</p> : null}
      {error ? <p className={styles.error}>{error}</p> : null}
    </div>
  );
}
