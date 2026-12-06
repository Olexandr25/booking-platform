"use client";

import { useState } from "react";
import {
  useCompanyReviews,
  useToggleReviewHidden,
} from "@/lib/query/company";
import styles from "./forms.module.css";

function stars(rating: number): string {
  return "★".repeat(rating) + "☆".repeat(Math.max(0, 5 - rating));
}

export function ReviewsManager() {
  const [status, setStatus] = useState<string | null>(null);
  const reviewsQuery = useCompanyReviews();
  const toggleHidden = useToggleReviewHidden();

  const reviews = reviewsQuery.data?.reviews ?? [];
  const loading = reviewsQuery.isLoading;
  const error =
    reviewsQuery.error?.message ??
    (toggleHidden.error ? toggleHidden.error.message : null);

  if (loading) {
    return <p className={styles.muted}>Loading reviews…</p>;
  }

  return (
    <div className={styles.stack}>
      <p className={styles.muted} style={{ margin: 0 }}>
        Client reviews after completed bookings. Hide is a moderation stub
        (no delete).
      </p>

      {error ? <p className={styles.error}>{error}</p> : null}
      {status ? <p className={styles.status}>{status}</p> : null}

      {reviews.length === 0 ? (
        <p className={styles.muted}>No reviews yet.</p>
      ) : (
        <ul className={styles.list}>
          {reviews.map((review) => (
            <li key={review.id} className={styles.listItem}>
              <strong>
                {stars(review.rating)} · {review.authorName}
              </strong>
              <div className={styles.muted}>
                {review.staffDisplayName ?? "Any staff"}
                {review.serviceName ? ` · ${review.serviceName}` : ""}
                {review.isHidden ? " · hidden" : ""}
              </div>
              <p style={{ margin: "0.35rem 0 0" }}>{review.body}</p>
              <div className={styles.actions}>
                <button
                  type="button"
                  className={styles.buttonSecondary}
                  disabled={toggleHidden.isPending}
                  onClick={() => {
                    setStatus(null);
                    toggleHidden.mutate(
                      { reviewId: review.id, isHidden: !review.isHidden },
                      {
                        onSuccess: (data) => {
                          setStatus(
                            data.review.isHidden
                              ? "Review hidden."
                              : "Review visible.",
                          );
                        },
                      },
                    );
                  }}
                >
                  {review.isHidden ? "Show" : "Hide"}
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
