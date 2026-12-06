"use client";

import { useCallback, useEffect, useState } from "react";
import styles from "./forms.module.css";

type ReviewRow = {
  id: string;
  rating: number;
  body: string;
  authorName: string;
  staffDisplayName: string | null;
  serviceName: string | null;
  isHidden: boolean;
  createdAt: string;
};

function stars(rating: number): string {
  return "★".repeat(rating) + "☆".repeat(Math.max(0, 5 - rating));
}

export function ReviewsManager() {
  const [reviews, setReviews] = useState<ReviewRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/company/reviews");
      const json = await res.json();
      if (!res.ok) throw new Error(json.message ?? "Could not load reviews");
      setReviews(json.reviews ?? []);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function toggleHidden(review: ReviewRow) {
    setBusyId(review.id);
    setError(null);
    try {
      const res = await fetch(`/api/company/reviews/${review.id}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ isHidden: !review.isHidden }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message ?? "Could not update review");
      setReviews((prev) =>
        prev.map((r) => (r.id === json.review.id ? json.review : r)),
      );
      setStatus(json.review.isHidden ? "Review hidden." : "Review visible.");
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusyId(null);
    }
  }

  if (loading) {
    return <p className={styles.muted}>Loading reviews…</p>;
  }

  return (
    <div className={styles.stack}>
      <p className={styles.muted} style={{ margin: 0 }}>
        Client reviews after completed bookings. Hide is a moderation stub
        (no delete).
      </p>

      {reviews.length === 0 ? (
        <p className={styles.muted}>No reviews yet.</p>
      ) : (
        <ul className={styles.list}>
          {reviews.map((review) => (
            <li key={review.id} className={styles.listItem}>
              <strong>
                {stars(review.rating)} · {review.authorName}
              </strong>
              <div>
                {[review.serviceName, review.staffDisplayName]
                  .filter(Boolean)
                  .join(" · ") || "Company"}
              </div>
              <div>{review.body}</div>
              <div className={styles.muted}>
                {new Date(review.createdAt).toLocaleString()}
                {review.isHidden ? " · hidden" : ""}
              </div>
              <div className={styles.actions}>
                <button
                  type="button"
                  className={styles.buttonSecondary}
                  disabled={busyId === review.id}
                  onClick={() => void toggleHidden(review)}
                >
                  {review.isHidden ? "Unhide" : "Hide"}
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {status ? <p className={styles.status}>{status}</p> : null}
      {error ? <p className={styles.error}>{error}</p> : null}
    </div>
  );
}
