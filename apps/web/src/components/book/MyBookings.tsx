"use client";

import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import {
  useCancelClientBooking,
  useMyBookingsLookup,
  useSubmitClientReview,
  type ClientBooking,
} from "@/lib/query/book";
import styles from "../company/forms.module.css";

function formatWhen(iso: string, timeZone: string, locale: string): string {
  return new Intl.DateTimeFormat(locale, {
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
  const t = useTranslations("book");
  const tCommon = useTranslations("common");
  const locale = useLocale();
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState(initialEmail ?? "");
  const [lookupKey, setLookupKey] = useState<{
    phone: string;
    email: string;
  } | null>(initialEmail ? { phone: "", email: initialEmail } : null);
  const [status, setStatus] = useState<string | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);
  const [reviewDraft, setReviewDraft] = useState<{
    bookingId: string;
    rating: number;
    body: string;
  } | null>(null);

  const bookingsQuery = useMyBookingsLookup(
    companySlug,
    lookupKey ?? { phone: "", email: "" },
    Boolean(lookupKey),
  );
  const cancelBookingMut = useCancelClientBooking(companySlug);
  const submitReviewMut = useSubmitClientReview(companySlug);

  const upcoming = bookingsQuery.data?.upcoming ?? [];
  const past = bookingsQuery.data?.past ?? [];
  const loaded =
    Boolean(lookupKey) && !bookingsQuery.isLoading && !bookingsQuery.isError;
  const loading = bookingsQuery.isFetching;
  const error =
    localError ??
    bookingsQuery.error?.message ??
    cancelBookingMut.error?.message ??
    submitReviewMut.error?.message ??
    null;

  useEffect(() => {
    if (
      loaded &&
      upcoming.length === 0 &&
      past.length === 0 &&
      !bookingsQuery.isFetching
    ) {
      setStatus(t("noBookingsFound"));
    }
  }, [loaded, upcoming.length, past.length, bookingsQuery.isFetching, t]);

  function runLookup() {
    if (!phone.trim() && !email.trim()) {
      setLocalError(t("enterContact"));
      setLookupKey(null);
      return;
    }
    setLocalError(null);
    setStatus(null);
    setLookupKey({ phone: phone.trim(), email: email.trim() });
  }

  async function cancelBooking(booking: ClientBooking) {
    setStatus(null);
    try {
      await cancelBookingMut.mutateAsync({
        bookingId: booking.id,
        phone: phone.trim() || undefined,
        email: email.trim() || undefined,
      });
      setStatus(t("cancelled"));
      await bookingsQuery.refetch();
    } catch {
      // error surfaced via mutation state
    }
  }

  async function submitReview() {
    if (!reviewDraft) return;
    setStatus(null);
    try {
      await submitReviewMut.mutateAsync({
        bookingId: reviewDraft.bookingId,
        rating: reviewDraft.rating,
        body: reviewDraft.body,
        phone: phone.trim() || undefined,
        email: email.trim() || undefined,
      });
      setStatus(t("thanksReview"));
      setReviewDraft(null);
      await bookingsQuery.refetch();
    } catch {
      // error surfaced via mutation state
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
          <p className={styles.muted}>{t("none")}</p>
        ) : (
          <ul className={styles.list}>
            {items.map((booking) => (
              <li key={booking.id} className={styles.listItem}>
                <strong>
                  {formatWhen(booking.startsAt, booking.timezone, locale)}
                </strong>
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
                      disabled={cancelBookingMut.isPending}
                      onClick={() => void cancelBooking(booking)}
                    >
                      {t("cancelBooking")}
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
                      {t("leaveReview")}
                    </button>
                  </div>
                ) : null}
                {booking.reviewId ? (
                  <div className={styles.muted}>{t("reviewSubmitted")}</div>
                ) : null}
                {reviewDraft?.bookingId === booking.id ? (
                  <div className={styles.stack} style={{ marginTop: "0.5rem" }}>
                    <div className={styles.field}>
                      <label htmlFor={`rating-${booking.id}`}>{t("rating")}</label>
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
                            {t("stars", { count: n })}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className={styles.field}>
                      <label htmlFor={`body-${booking.id}`}>
                        {t("yourReview")}
                      </label>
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
                        placeholder={t("reviewPlaceholder")}
                      />
                    </div>
                    <div className={styles.actions}>
                      <button
                        type="button"
                        className={styles.button}
                        disabled={
                          submitReviewMut.isPending || !reviewDraft.body.trim()
                        }
                        onClick={() => void submitReview()}
                      >
                        {t("submitReview")}
                      </button>
                      <button
                        type="button"
                        className={styles.buttonSecondary}
                        onClick={() => setReviewDraft(null)}
                      >
                        {tCommon("cancel")}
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
        {t("lookupIntro", { company: companyName })}
      </p>

      <div className={styles.stack}>
        <label className={styles.field}>
          <span>{t("phone")}</span>
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+380…"
            autoComplete="tel"
          />
        </label>
        <label className={styles.field}>
          <span>{t("email")}</span>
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
            onClick={runLookup}
            disabled={loading}
          >
            {loading ? t("lookingUp") : t("findBookings")}
          </button>
          <Link href={`/book/${companySlug}`} className={styles.buttonSecondary}>
            {t("bookAgain")}
          </Link>
        </div>
      </div>

      {error ? <p className={styles.error}>{error}</p> : null}
      {status ? <p className={styles.status}>{status}</p> : null}

      {loaded ? (
        <>
          {renderList(t("upcoming"), upcoming, true)}
          {renderList(t("past"), past, false)}
        </>
      ) : null}
    </div>
  );
}
