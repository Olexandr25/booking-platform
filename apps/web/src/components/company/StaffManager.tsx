"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { CopyLinkButton } from "@/components/share/CopyLinkButton";
import { staffBookPath } from "@/lib/booking/deep-links";
import type { ServiceRecord, StaffRecord } from "@/lib/data/types";
import styles from "./forms.module.css";

type Draft = {
  id?: string;
  displayName: string;
  photoUrl: string;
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
  const t = useTranslations("company.staff");
  const tCommon = useTranslations("common");
  const [staffList, setStaffList] = useState(initialStaff);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);

  function startCreate() {
    setDraft({
      displayName: "",
      photoUrl: "",
      isActive: true,
      serviceIds: [],
    });
  }

  function startEdit(member: StaffRecord) {
    setDraft({
      id: member.id,
      displayName: member.displayName,
      photoUrl: member.photoUrl ?? "",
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
      body: JSON.stringify({
        ...draft,
        photoUrl: draft.photoUrl.trim() || null,
      }),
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
    setStatus(t("saved"));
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
          {t("add")}
        </button>
      </div>

      {draft ? (
        <div className={styles.listItem}>
          <div className={styles.field}>
            <label>{t("displayName")}</label>
            <input
              value={draft.displayName}
              onChange={(e) =>
                setDraft({ ...draft, displayName: e.target.value })
              }
            />
          </div>
          <div className={styles.field}>
            <label>{t("photoUrl")}</label>
            <input
              value={draft.photoUrl}
              onChange={(e) => setDraft({ ...draft, photoUrl: e.target.value })}
              placeholder="https://"
            />
            <span className={styles.muted}>{t("photoHint")}</span>
            {draft.photoUrl.trim() ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={draft.photoUrl.trim()}
                alt=""
                className="mt-1 h-16 w-16 rounded-full object-cover"
              />
            ) : null}
          </div>
          <label className={styles.muted}>
            <input
              type="checkbox"
              checked={draft.isActive}
              onChange={(e) =>
                setDraft({ ...draft, isActive: e.target.checked })
              }
            />{" "}
            {tCommon("active")}
          </label>
          <p className={styles.muted}>{t("servicesHint")}</p>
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
            <button
              type="button"
              className={styles.button}
              disabled={!draft.displayName.trim()}
              onClick={() => void saveDraft()}
            >
              {tCommon("save")}
            </button>
            <button
              type="button"
              className={styles.buttonSecondary}
              onClick={() => setDraft(null)}
            >
              {tCommon("cancel")}
            </button>
          </div>
        </div>
      ) : null}

      <ul className={styles.list}>
        {staffList.map((member) => (
          <li key={member.id} className={styles.listItem}>
            <div className="flex items-center gap-3">
              {member.photoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={member.photoUrl}
                  alt=""
                  className="h-12 w-12 shrink-0 rounded-full object-cover"
                />
              ) : (
                <div
                  aria-hidden
                  className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-muted text-sm font-medium text-muted-foreground"
                >
                  {member.displayName.slice(0, 1).toUpperCase()}
                </div>
              )}
              <div className="min-w-0 grid gap-0.5">
                <strong className="truncate">{member.displayName}</strong>
                <span className={styles.muted}>
                  {t("servicesCount", { count: member.serviceIds.length })}
                  {member.isActive ? "" : ` · ${tCommon("inactive")}`}
                </span>
              </div>
            </div>
            <div className={styles.actions}>
              <CopyLinkButton
                path={staffBookPath(companySlug, member.id)}
                label={tCommon("copyLink")}
              />
              <button
                type="button"
                className={styles.buttonSecondary}
                onClick={() => startEdit(member)}
              >
                {tCommon("edit")}
              </button>
              <button
                type="button"
                className={styles.buttonDanger}
                onClick={() => void removeStaff(member.id)}
              >
                {tCommon("delete")}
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
