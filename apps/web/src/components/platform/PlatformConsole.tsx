"use client";

import { useEffect, useMemo, useState } from "react";
import type { Locale, SubscriptionStatus } from "@booking/domain";
import { localeLabels, locales } from "@booking/i18n";
import { useTranslations } from "next-intl";
import {
  usePlatformUiStore,
  type PlatformStatusFilter,
} from "@/lib/stores/platform-ui-store";
import styles from "./platform.module.css";

type PlatformCopy = {
  statusLabel: string;
  companyFacingMessage: string;
  opsNote: string;
};

type PlatformCompany = {
  company: {
    id: string;
    name: string;
    slug: string;
    description: string | null;
    defaultLocale: string;
    isActive: boolean;
  };
  location: { name: string; timezone: string } | null;
  subscription: {
    status: SubscriptionStatus;
    plan: "trial" | "paid_monthly";
    trialEndsAt: string | null;
    currentPeriodEnd: string | null;
    suspendReason: string | null;
    accessDeniedReason: string | null;
  };
  acceptsNewBookings: boolean;
  bookingBlockMessage: string | null;
  copy: PlatformCopy;
};

type Invitation = {
  id: string;
  email: string;
  role: string;
  companyId: string | null;
  expiresAt: string;
};

const STATUS_OPTIONS: PlatformStatusFilter[] = [
  "all",
  "trial",
  "active",
  "suspended",
  "access_denied",
];

const TRIAL_DAYS = 18;

function badgeClass(row: PlatformCompany) {
  if (!row.company.isActive) return `${styles.badge} ${styles.badgeInactive}`;
  const status = row.subscription.status;
  if (status === "trial") return `${styles.badge} ${styles.badgeTrial}`;
  if (status === "active") return `${styles.badge} ${styles.badgeActive}`;
  if (status === "suspended") return `${styles.badge} ${styles.badgeSuspended}`;
  return `${styles.badge} ${styles.badgeDenied}`;
}

function ymd(iso: string | null) {
  return iso ? iso.slice(0, 10) : "—";
}

export function PlatformConsole({
  initialCompanies,
  initialInvitations,
}: {
  initialCompanies: PlatformCompany[];
  initialInvitations: Invitation[];
}) {
  const t = useTranslations("platform.console");
  const tCommon = useTranslations("common");
  const [companies, setCompanies] = useState(initialCompanies);
  const [invitations, setInvitations] = useState(initialInvitations);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [newName, setNewName] = useState("");
  const [newSlug, setNewSlug] = useState("");
  const [newDescription, setNewDescription] = useState("");
  const [newLocale, setNewLocale] = useState<Locale>("en");
  const [editName, setEditName] = useState("");
  const [editSlug, setEditSlug] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editLocale, setEditLocale] = useState<Locale>("en");
  const [endDate, setEndDate] = useState("");
  const [reason, setReason] = useState("");
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState("company_owner");

  const statusFilter = usePlatformUiStore((s) => s.statusFilter);
  const query = usePlatformUiStore((s) => s.query);
  const selectedCompanyId = usePlatformUiStore((s) => s.selectedCompanyId);
  const setStatusFilter = usePlatformUiStore((s) => s.setStatusFilter);
  const setQuery = usePlatformUiStore((s) => s.setQuery);
  const setSelectedCompanyId = usePlatformUiStore((s) => s.setSelectedCompanyId);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return companies.filter((row) => {
      if (statusFilter !== "all" && row.subscription.status !== statusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        row.company.name.toLowerCase().includes(q) ||
        row.company.slug.toLowerCase().includes(q)
      );
    });
  }, [companies, query, statusFilter]);

  const selected =
    companies.find((c) => c.company.id === selectedCompanyId) ??
    filtered[0] ??
    null;

  useEffect(() => {
    if (!selected) return;
    setEditName(selected.company.name);
    setEditSlug(selected.company.slug);
    setEditDescription(selected.company.description ?? "");
    setEditLocale((selected.company.defaultLocale as Locale) || "en");
  }, [selected?.company.id]);

  function upsertCompany(next: PlatformCompany) {
    setCompanies((prev) => {
      const idx = prev.findIndex((c) => c.company.id === next.company.id);
      if (idx < 0)
        return [...prev, next].sort((a, b) =>
          a.company.name.localeCompare(b.company.name),
        );
      const copy = [...prev];
      copy[idx] = next;
      return copy;
    });
    setSelectedCompanyId(next.company.id);
  }

  async function createCompany() {
    setBusy(true);
    setError(null);
    setStatus(null);
    try {
      const res = await fetch("/api/platform/companies", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          name: newName,
          slug: newSlug,
          description: newDescription.trim() ? newDescription.trim() : null,
          defaultLocale: newLocale,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message ?? "Create failed");
      upsertCompany(json.company);
      setNewName("");
      setNewSlug("");
      setNewDescription("");
      setNewLocale("en");
      setStatus(
        t("created", { name: json.company.company.name, days: TRIAL_DAYS }),
      );
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function saveCompanyEdit() {
    if (!selected) return;
    setBusy(true);
    setError(null);
    setStatus(null);
    try {
      const res = await fetch(
        `/api/platform/companies/${selected.company.id}`,
        {
          method: "PATCH",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            action: "update",
            name: editName,
            slug: editSlug,
            description: editDescription.trim() ? editDescription.trim() : null,
            defaultLocale: editLocale,
          }),
        },
      );
      const json = await res.json();
      if (!res.ok) throw new Error(json.message ?? "Update failed");
      upsertCompany(json.company);
      setStatus(t("saved", { name: json.company.company.name }));
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function setCompanyActive(isActive: boolean) {
    if (!selected) return;
    setBusy(true);
    setError(null);
    setStatus(null);
    try {
      const res = await fetch(
        `/api/platform/companies/${selected.company.id}`,
        {
          method: "PATCH",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ action: "set_active", isActive }),
        },
      );
      const json = await res.json();
      if (!res.ok) throw new Error(json.message ?? "Update failed");
      upsertCompany(json.company);
      setStatus(
        isActive
          ? t("reactivated", { name: json.company.company.name })
          : t("deactivated", { name: json.company.company.name }),
      );
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function patchSubscription(
    action: string,
    body: Record<string, unknown>,
  ) {
    if (!selected) return;
    setBusy(true);
    setError(null);
    setStatus(null);
    try {
      const res = await fetch(
        `/api/platform/companies/${selected.company.id}/subscription`,
        {
          method: "PATCH",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ action, ...body }),
        },
      );
      const json = await res.json();
      if (!res.ok) throw new Error(json.message ?? "Update failed");
      upsertCompany(json.company);
      setStatus(
        t("updatedStatus", {
          name: json.company.company.name,
          status: json.company.copy.statusLabel,
        }),
      );
      setReason("");
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function sendInvite() {
    if (
      !selected &&
      inviteRole !== "platform_admin" &&
      inviteRole !== "platform_owner"
    ) {
      setError(t("inviteNeedCompany"));
      return;
    }
    setBusy(true);
    setError(null);
    setStatus(null);
    try {
      const isPlatform =
        inviteRole === "platform_admin" || inviteRole === "platform_owner";
      const res = await fetch("/api/platform/invitations", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          email: inviteEmail,
          role: inviteRole,
          companyId: isPlatform ? null : selected?.company.id ?? null,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message ?? "Invite failed");
      setInvitations((prev) => [json.invitation, ...prev]);
      setInviteEmail("");
      setStatus(
        json.setPasswordPath
          ? t("inviteQueuedPath", { path: json.setPasswordPath })
          : t("inviteQueued"),
      );
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  function statusOptionLabel(opt: PlatformStatusFilter) {
    if (opt === "all") return t("statusAll");
    if (opt === "trial") return t("filterTrial");
    if (opt === "active") return t("filterActive");
    if (opt === "suspended") return t("filterSuspended");
    return t("filterAccessDenied");
  }

  return (
    <div className={styles.layout}>
      <div className={styles.toolbar}>
        <div className={styles.fieldGrow}>
          <label htmlFor="platform-query">{t("search")}</label>
          <input
            id="platform-query"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t("searchPlaceholder")}
          />
        </div>
        <div className={styles.field}>
          <label htmlFor="platform-status">{t("statusFilter")}</label>
          <select
            id="platform-status"
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as PlatformStatusFilter)
            }
          >
            {STATUS_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {statusOptionLabel(opt)}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className={styles.layoutSplit}>
        <div className={styles.layout}>
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>{t("colCompany")}</th>
                  <th>{t("colStatus")}</th>
                  <th>{t("colCompanyActive")}</th>
                  <th>{t("colTrialEnds")}</th>
                  <th>{t("colPaidUntil")}</th>
                  <th>{t("colNewBookings")}</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((row) => (
                  <tr key={row.company.id}>
                    <td>
                      <button
                        type="button"
                        className={styles.linkish}
                        onClick={() => setSelectedCompanyId(row.company.id)}
                      >
                        <strong>{row.company.name}</strong>
                      </button>
                      <div className={styles.muted}>/{row.company.slug}</div>
                    </td>
                    <td>
                      <span className={badgeClass(row)}>
                        {row.copy.statusLabel}
                      </span>
                    </td>
                    <td>
                      {row.company.isActive
                        ? tCommon("active")
                        : tCommon("inactive")}
                    </td>
                    <td>{ymd(row.subscription.trialEndsAt)}</td>
                    <td>{ymd(row.subscription.currentPeriodEnd)}</td>
                    <td>
                      {row.acceptsNewBookings ? (
                        t("bookingsAllowed")
                      ) : (
                        <span title={row.bookingBlockMessage ?? undefined}>
                          {t("bookingsBlocked")}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <section className={styles.panel}>
            <h2>{t("createTitle")}</h2>
            <p className={styles.muted}>
              {t("createHint", { days: TRIAL_DAYS })}
            </p>
            <div className={styles.field}>
              <label htmlFor="new-name">{t("name")}</label>
              <input
                id="new-name"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
              />
            </div>
            <div className={styles.field}>
              <label htmlFor="new-slug">{t("slug")}</label>
              <input
                id="new-slug"
                value={newSlug}
                onChange={(e) => setNewSlug(e.target.value)}
                placeholder={t("slugPlaceholder")}
              />
            </div>
            <div className={styles.field}>
              <label htmlFor="new-description">{t("description")}</label>
              <textarea
                id="new-description"
                rows={2}
                value={newDescription}
                onChange={(e) => setNewDescription(e.target.value)}
              />
            </div>
            <div className={styles.field}>
              <label htmlFor="new-locale">{t("locale")}</label>
              <select
                id="new-locale"
                value={newLocale}
                onChange={(e) => setNewLocale(e.target.value as Locale)}
              >
                {locales.map((loc) => (
                  <option key={loc} value={loc}>
                    {localeLabels[loc]}
                  </option>
                ))}
              </select>
            </div>
            <div className={styles.actions}>
              <button
                type="button"
                className={styles.button}
                disabled={busy || !newName.trim() || !newSlug.trim()}
                onClick={() => void createCompany()}
              >
                {t("createAction")}
              </button>
            </div>
          </section>
        </div>

        <div className={styles.layout}>
          <section className={styles.panel}>
            <h2>{t("detailTitle")}</h2>
            {selected ? (
              <>
                <div>
                  <strong>{selected.company.name}</strong>
                  <p className={styles.muted}>
                    /book/{selected.company.slug}
                    {selected.location
                      ? ` · ${selected.location.name} (${selected.location.timezone})`
                      : ""}
                  </p>
                </div>
                <span className={badgeClass(selected)}>
                  {selected.copy.statusLabel} · {selected.subscription.plan}
                </span>
                <p className={styles.muted}>
                  {selected.company.isActive
                    ? t("companyActive")
                    : t("companyInactive")}
                </p>
                <div className={styles.callout}>
                  <strong>Company-facing copy</strong>
                  <div>{selected.copy.companyFacingMessage}</div>
                  <p className={styles.muted}>{selected.copy.opsNote}</p>
                </div>
                {!selected.acceptsNewBookings ? (
                  <p className={styles.error}>
                    {t("newBookingsBlocked", {
                      message: selected.bookingBlockMessage ?? "",
                    })}
                  </p>
                ) : (
                  <p className={styles.status}>{t("newBookingsAllowed")}</p>
                )}

                <h3>{t("editTitle")}</h3>
                <div className={styles.field}>
                  <label htmlFor="edit-name">{t("name")}</label>
                  <input
                    id="edit-name"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                  />
                </div>
                <div className={styles.field}>
                  <label htmlFor="edit-slug">{t("slug")}</label>
                  <input
                    id="edit-slug"
                    value={editSlug}
                    onChange={(e) => setEditSlug(e.target.value)}
                  />
                </div>
                <div className={styles.field}>
                  <label htmlFor="edit-description">{t("description")}</label>
                  <textarea
                    id="edit-description"
                    rows={2}
                    value={editDescription}
                    onChange={(e) => setEditDescription(e.target.value)}
                  />
                </div>
                <div className={styles.field}>
                  <label htmlFor="edit-locale">{t("locale")}</label>
                  <select
                    id="edit-locale"
                    value={editLocale}
                    onChange={(e) => setEditLocale(e.target.value as Locale)}
                  >
                    {locales.map((loc) => (
                      <option key={loc} value={loc}>
                        {localeLabels[loc]}
                      </option>
                    ))}
                  </select>
                </div>
                <div className={styles.actions}>
                  <button
                    type="button"
                    className={styles.button}
                    disabled={
                      busy || !editName.trim() || !editSlug.trim()
                    }
                    onClick={() => void saveCompanyEdit()}
                  >
                    {t("saveEdit")}
                  </button>
                  {selected.company.isActive ? (
                    <button
                      type="button"
                      className={styles.buttonDanger}
                      disabled={busy}
                      onClick={() => void setCompanyActive(false)}
                    >
                      {t("deactivate")}
                    </button>
                  ) : (
                    <button
                      type="button"
                      className={styles.buttonSecondary}
                      disabled={busy}
                      onClick={() => void setCompanyActive(true)}
                    >
                      {t("reactivate")}
                    </button>
                  )}
                </div>

                <div className={styles.field}>
                  <label htmlFor="end-date">{t("endDate")}</label>
                  <input
                    id="end-date"
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                  />
                </div>
                <div className={styles.actions}>
                  <button
                    type="button"
                    className={styles.button}
                    disabled={busy || !endDate}
                    onClick={() =>
                      void patchSubscription("set_end_date", {
                        currentPeriodEnd: `${endDate}T23:59:59.000Z`,
                        markPaidActive: true,
                      })
                    }
                  >
                    {t("markPaid")}
                  </button>
                </div>

                <div className={styles.field}>
                  <label htmlFor="reason">{t("reason")}</label>
                  <textarea
                    id="reason"
                    rows={3}
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder={t("reasonPlaceholder")}
                  />
                </div>
                <div className={styles.actions}>
                  <button
                    type="button"
                    className={styles.buttonDanger}
                    disabled={busy || !reason.trim()}
                    onClick={() =>
                      void patchSubscription("suspend", { reason })
                    }
                  >
                    {t("suspend")}
                  </button>
                  <button
                    type="button"
                    className={styles.buttonDanger}
                    disabled={busy || !reason.trim()}
                    onClick={() =>
                      void patchSubscription("access_deny", { reason })
                    }
                  >
                    {t("accessDeny")}
                  </button>
                  <button
                    type="button"
                    className={styles.buttonSecondary}
                    disabled={busy}
                    onClick={() =>
                      void patchSubscription("reactivate", {
                        currentPeriodEnd: endDate
                          ? `${endDate}T23:59:59.000Z`
                          : undefined,
                      })
                    }
                  >
                    {t("reactivateSub")}
                  </button>
                </div>
              </>
            ) : (
              <p className={styles.muted}>{t("selectHint")}</p>
            )}
          </section>

          <section className={styles.panel}>
            <h2>{t("invitesTitle")}</h2>
            <p className={styles.muted}>{t("invitesHint")}</p>
            <div className={styles.field}>
              <label htmlFor="invite-email">{t("inviteEmail")}</label>
              <input
                id="invite-email"
                type="email"
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
              />
            </div>
            <div className={styles.field}>
              <label htmlFor="invite-role">{t("inviteRole")}</label>
              <select
                id="invite-role"
                value={inviteRole}
                onChange={(e) => setInviteRole(e.target.value)}
              >
                <option value="platform_admin">platform_admin</option>
                <option value="platform_owner">platform_owner</option>
                <option value="company_owner">company_owner</option>
                <option value="company_admin">company_admin</option>
                <option value="staff">staff</option>
              </select>
            </div>
            <div className={styles.actions}>
              <button
                type="button"
                className={styles.buttonSecondary}
                disabled={busy || !inviteEmail.trim()}
                onClick={() => void sendInvite()}
              >
                {t("inviteAction")}
              </button>
            </div>
            <ul
              className={styles.muted}
              style={{ margin: 0, paddingLeft: "1.1rem" }}
            >
              {invitations.slice(0, 8).map((inv) => (
                <li key={inv.id}>
                  {inv.email} · {inv.role}
                  {inv.companyId ? " · company" : " · platform"} · expires{" "}
                  {ymd(inv.expiresAt)}
                </li>
              ))}
              {invitations.length === 0 ? <li>{t("noInvites")}</li> : null}
            </ul>
          </section>
        </div>
      </div>

      {status ? <p className={styles.status}>{status}</p> : null}
      {error ? <p className={styles.error}>{error}</p> : null}
    </div>
  );
}
