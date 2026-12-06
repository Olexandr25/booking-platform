"use client";

import { useMemo, useState } from "react";
import type { SubscriptionStatus } from "@booking/domain";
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
    defaultLocale: string;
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

function badgeClass(status: SubscriptionStatus) {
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
  const [companies, setCompanies] = useState(initialCompanies);
  const [invitations, setInvitations] = useState(initialInvitations);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [newName, setNewName] = useState("");
  const [newSlug, setNewSlug] = useState("");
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
    companies.find((c) => c.company.id === selectedCompanyId) ?? filtered[0] ?? null;

  function upsertCompany(next: PlatformCompany) {
    setCompanies((prev) => {
      const idx = prev.findIndex((c) => c.company.id === next.company.id);
      if (idx < 0) return [...prev, next].sort((a, b) =>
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
          defaultLocale: "en",
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message ?? "Create failed");
      upsertCompany(json.company);
      setNewName("");
      setNewSlug("");
      setStatus(`Created ${json.company.company.name} with 18-day trial.`);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function patchSubscription(action: string, body: Record<string, unknown>) {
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
      setStatus(`Updated ${json.company.company.name} → ${json.company.copy.statusLabel}.`);
      setReason("");
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function sendInvite() {
    if (!selected && inviteRole !== "platform_admin" && inviteRole !== "platform_owner") {
      setError("Select a company for company-scoped invites.");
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
          ? `Invite queued. Set-password path: ${json.setPasswordPath}`
          : "Invite queued on email outbox (drain via /api/jobs/drain-outbox).",
      );
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={styles.layout}>
      <div className={styles.toolbar}>
        <div className={styles.fieldGrow}>
          <label htmlFor="platform-query">Search</label>
          <input
            id="platform-query"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Name or slug"
          />
        </div>
        <div className={styles.field}>
          <label htmlFor="platform-status">Status</label>
          <select
            id="platform-status"
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as PlatformStatusFilter)
            }
          >
            {STATUS_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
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
                  <th>Company</th>
                  <th>Status</th>
                  <th>Trial ends</th>
                  <th>Paid until</th>
                  <th>New bookings</th>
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
                      <span className={badgeClass(row.subscription.status)}>
                        {row.copy.statusLabel}
                      </span>
                    </td>
                    <td>{ymd(row.subscription.trialEndsAt)}</td>
                    <td>{ymd(row.subscription.currentPeriodEnd)}</td>
                    <td>
                      {row.acceptsNewBookings ? (
                        "Allowed"
                      ) : (
                        <span title={row.bookingBlockMessage ?? undefined}>
                          Blocked
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <section className={styles.panel}>
            <h2>Create company</h2>
            <p className={styles.muted}>
              Starts a locked <strong>18-day trial</strong>. No card / Stripe.
            </p>
            <div className={styles.field}>
              <label htmlFor="new-name">Name</label>
              <input
                id="new-name"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
              />
            </div>
            <div className={styles.field}>
              <label htmlFor="new-slug">Slug</label>
              <input
                id="new-slug"
                value={newSlug}
                onChange={(e) => setNewSlug(e.target.value)}
                placeholder="acme-studio"
              />
            </div>
            <div className={styles.actions}>
              <button
                type="button"
                className={styles.button}
                disabled={busy || !newName.trim() || !newSlug.trim()}
                onClick={() => void createCompany()}
              >
                Create + start trial
              </button>
            </div>
          </section>
        </div>

        <div className={styles.layout}>
          <section className={styles.panel}>
            <h2>Company detail</h2>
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
                <span className={badgeClass(selected.subscription.status)}>
                  {selected.copy.statusLabel} · {selected.subscription.plan}
                </span>
                <div className={styles.callout}>
                  <strong>Company-facing copy</strong>
                  <div>{selected.copy.companyFacingMessage}</div>
                  <p className={styles.muted}>{selected.copy.opsNote}</p>
                </div>
                {!selected.acceptsNewBookings ? (
                  <p className={styles.error}>
                    New bookings blocked: {selected.bookingBlockMessage}
                  </p>
                ) : (
                  <p className={styles.status}>New bookings allowed.</p>
                )}

                <div className={styles.field}>
                  <label htmlFor="end-date">Set / extend end date (manual billing)</label>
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
                    Mark paid + set end date
                  </button>
                </div>

                <div className={styles.field}>
                  <label htmlFor="reason">Suspend / access-denied reason</label>
                  <textarea
                    id="reason"
                    rows={3}
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder="Shown when new bookings are blocked"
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
                    Suspend
                  </button>
                  <button
                    type="button"
                    className={styles.buttonDanger}
                    disabled={busy || !reason.trim()}
                    onClick={() =>
                      void patchSubscription("access_deny", { reason })
                    }
                  >
                    Access deny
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
                    Reactivate
                  </button>
                </div>
              </>
            ) : (
              <p className={styles.muted}>Select a company from the table.</p>
            )}
          </section>

          <section className={styles.panel}>
            <h2>Invites (stub)</h2>
            <p className={styles.muted}>
              Creates invite rows for platform/company roles. Magic-link redeem
              still stubbed under /auth/set-password.
            </p>
            <div className={styles.field}>
              <label htmlFor="invite-email">Email</label>
              <input
                id="invite-email"
                type="email"
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
              />
            </div>
            <div className={styles.field}>
              <label htmlFor="invite-role">Role</label>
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
                Create invite stub
              </button>
            </div>
            <ul className={styles.muted} style={{ margin: 0, paddingLeft: "1.1rem" }}>
              {invitations.slice(0, 8).map((inv) => (
                <li key={inv.id}>
                  {inv.email} · {inv.role}
                  {inv.companyId ? " · company" : " · platform"} · expires{" "}
                  {ymd(inv.expiresAt)}
                </li>
              ))}
              {invitations.length === 0 ? <li>No invites yet.</li> : null}
            </ul>
          </section>
        </div>
      </div>

      {status ? <p className={styles.status}>{status}</p> : null}
      {error ? <p className={styles.error}>{error}</p> : null}
    </div>
  );
}
