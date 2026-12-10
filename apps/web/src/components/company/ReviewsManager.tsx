"use client";

import { useTranslations } from "next-intl";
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
  const t = useTranslations("company.reviews");
  const tCommon = useTranslations("common");
  const [status, setStatus] = useState<string | null>(null);
  const reviewsQuery = useCompanyReviews();
  const toggleHidden = useToggleReviewHidden();

  const reviews = reviewsQuery.data?.reviews ?? [];
  const loading = reviewsQuery.isLoading;
  const error =
    reviewsQuery.error?.message ??
    (toggleHidden.error ? toggleHidden.error.message : null);

  if (loading) {
    return <p className={styles.muted}>{t("loading")}</p>;
  }

  return (
    <div className={styles.stack}>
      <p className={styles.muted} style={{ margin: 0 }}>
        {t("intro")}
      </p>

      {error ? <p className={styles.error}>{error}</p> : null}
      {status ? <p className={styles.status}>{status}</p> : null}

      {reviews.length === 0 ? (
        <p className={styles.muted}>{t("empty")}</p>
      ) : (
        <ul className={styles.list}>
          {reviews.map((review) => (
            <li key={review.id} className={styles.listItem}>
              <strong>
                {stars(review.rating)} · {review.authorName}
              </strong>
              <div className={styles.muted}>
                {review.staffDisplayName ?? t("anyStaff")}
                {review.serviceName ? ` · ${review.serviceName}` : ""}
                {review.isHidden ? ` · ${t("hidden")}` : ""}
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
                              ? t("hiddenStatus")
                              : t("visibleStatus"),
                          );
                        },
                      },
                    );
                  }}
                >
                  {review.isHidden ? tCommon("show") : tCommon("hide")}
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
