"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import styles from "../company/forms.module.css";

type ClientBooking = {
  id: string;
  status: string;
  startsAt: string;
  endsAt: string;
  staffDisplayName: string;
  serviceNames: string[];
  contactName: string;
  contactPhone: string;
  contactEmail: string;
  timezone: string;
  companyName: string;
  reviewId: string | null;
  canReview: boolean;
};

function formatWhen(iso: string, timeZone: string): string {
  return new Intl.DateTimeFormat(undefined, {
    timeZone,
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(iso));
}

export function MyBookings({
  companySlug,
  companyName,
  initialEmail,
}: {
  companySlug: string;
  companyName: string;
  initialEmail?: string | null;
}) {
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState(initialEmail ?? "");
  const [upcoming, setUpcoming] = useState<ClientBooking[]>([]);
  const [past, setPast] = useState<ClientBooking[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [reviewDraft, setReviewDraft] = useState<{
    bookingId: string;
    rating: number;
    body: string;
  } | null>(null);

  const lookup = useCallback(async () => {
    if (!phone.trim() && !email.trim()) {
      setError("Enter phone or email to find your bookings.");
      return;
    }
    setLoading(true);
    setError(null);
    setStatus(null);
    try {
      const params = new URLSearchParams();
      if (phone.trim()) params.set("phone", phone.trim());
      if (email.trim()) params.set("email", email.trim());
      const res = await fetch(
        `/api/book/${companySlug}/me?${params.toString()}`,
      );
      const json = await res.json();
      if (!res.ok) throw new Error(json.message ?? "Lookup failed");
      setUpcoming(json.upcoming ?? []);
      setPast(json.past ?? []);
      setLoaded(true);
      if (
        (json.upcoming?.length ?? 0) === 0 &&
        (json.past?.length ?? 0) === 0
      ) {
        setStatus("No bookings found for that contact.");
      }
    } catch (err) {
      setUpcoming([]);
      setPast([]);
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, [companySlug, phone, email]);

  useEffect(() => {
    if (initialEmail) {
      void lookup();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- auto-load once when session email present
  }, [initialEmail]);

  async function cancelBooking(booking: ClientBooking) {
    setBusyId(booking.id);
    setError(null);
    try {
      const res = await fetch(`/api/book/${companySlug}/me`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          bookingId: booking.id,
          phone: phone.trim() || undefined,
          email: email.trim() || undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message ?? "Cancel failed");
      setStatus("Booking cancelled.");
      await lookup();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusyId(null);
    }
  }

  async function submitReview() {
    if (!reviewDraft) return;
    setBusyId(reviewDraft.bookingId);
    setError(null);
    try {
      const res = await fetch(`/api/book/${companySlug}/reviews`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          bookingId: reviewDraft.bookingId,
          rating: reviewDraft.rating,
          body: reviewDraft.body,
          phone: phone.trim() || undefined,
          email: email.trim() || undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message ?? "Review failed");
      setStatus("Thanks — review submitted.");
      setReviewDraft(null);
      await lookup();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusyId(null);
    }
  }

  function renderList(
    title: string,
    items: ClientBooking[],
    allowCancel: boolean,
  ) {
    return (
      <section className={styles.stack}>
        <h3 style={{ margin: 0, fontSize: "1.05rem" }}>{title}</h3>
        {items.length === 0 ? (
          <p className={styles.muted}>None</p>
        ) : (
          <ul className={styles.list}>
            {items.map((booking) => (
              <li key={booking.id} className={styles.listItem}>
                <strong>{formatWhen(booking.startsAt, booking.timezone)}</strong>
                <div>
                  {booking.serviceNames.join(", ")} · {booking.staffDisplayName}
                </div>
                <div className={styles.muted}>{booking.status}</div>
                {allowCancel &&
                (booking.status === "pending" ||
                  booking.status === "confirmed") ? (
                  <div className={styles.actions}>
                    <button
                      type="button"
                      className={styles.buttonDanger}
                      disabled={busyId === booking.id}
                      onClick={() => cancelBooking(booking)}
                    >
                      Cancel booking
                    </button>
                  </div>
                ) : null}
                {booking.canReview ? (
                  <div className={styles.actions}>
                    <button
                      type="button"
                      className={styles.button}
                      onClick={() =>
                        setReviewDraft({
                          bookingId: booking.id,
                          rating: 5,
                          body: "",
                        })
                      }
                    >
                      Leave review
                    </button>
                  </div>
                ) : null}
                {booking.reviewId ? (
                  <div className={styles.muted}>Review submitted</div>
                ) : null}
                {reviewDraft?.bookingId === booking.id ? (
                  <div className={styles.stack} style={{ marginTop: "0.5rem" }}>
                    <div className={styles.field}>
                      <label htmlFor={`rating-${booking.id}`}>Rating</label>
                      <select
                        id={`rating-${booking.id}`}
                        value={reviewDraft.rating}
                        onChange={(e) =>
                          setReviewDraft({
                            ...reviewDraft,
                            rating: Number(e.target.value),
                          })
                        }
                      >
                        {[5, 4, 3, 2, 1].map((n) => (
                          <option key={n} value={n}>
                            {n} star{n === 1 ? "" : "s"}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className={styles.field}>
                      <label htmlFor={`body-${booking.id}`}>Your review</label>
                      <textarea
                        id={`body-${booking.id}`}
                        rows={3}
                        value={reviewDraft.body}
                        onChange={(e) =>
                          setReviewDraft({
                            ...reviewDraft,
                            body: e.target.value,
                          })
                        }
                        placeholder="How was your visit?"
                      />
                    </div>
                    <div className={styles.actions}>
                      <button
                        type="button"
                        className={styles.button}
                        disabled={
                          busyId === booking.id || !reviewDraft.body.trim()
                        }
                        onClick={() => void submitReview()}
                      >
                        Submit review
                      </button>
                      <button
                        type="button"
                        className={styles.buttonSecondary}
                        onClick={() => setReviewDraft(null)}
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </section>
    );
  }

  return (
    <div className={styles.stack}>
      <p className={styles.muted} style={{ margin: 0 }}>
        Look up your {companyName} bookings with the phone or email used at
        confirm. Cancel anytime (no time limit). After completed visits you can
        leave a review.
      </p>

      <div className={styles.stack}>
        <label className={styles.field}>
          <span>Phone</span>
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+380…"
            autoComplete="tel"
          />
        </label>
        <label className={styles.field}>
          <span>Email</span>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            autoComplete="email"
          />
        </label>
        <div className={styles.actions}>
          <button
            type="button"
            className={styles.button}
            onClick={() => void lookup()}
            disabled={loading}
          >
            {loading ? "Looking up…" : "Find my bookings"}
          </button>
          <Link href={`/book/${companySlug}`} className={styles.buttonSecondary}>
            Book again
          </Link>
        </div>
      </div>

      {error ? <p className={styles.error}>{error}</p> : null}
      {status ? <p className={styles.status}>{status}</p> : null}

      {loaded ? (
        <>
          {renderList("Upcoming", upcoming, true)}
          {renderList("Past", past, false)}
        </>
      ) : null}
    </div>
  );
}
