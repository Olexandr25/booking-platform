"use client";

import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { useCompanyUiStore } from "@/lib/stores/company-ui-store";
import { CopyLinkButton } from "@/components/share/CopyLinkButton";
import { serviceBookPath } from "@/lib/booking/deep-links";
import type { CategoryRecord, ServiceRecord } from "@/lib/data/types";
import styles from "./forms.module.css";

type Props = {
  companySlug: string;
  initialCategories: CategoryRecord[];
  initialServices: ServiceRecord[];
};

export function ServicesManager({
  companySlug,
  initialCategories,
  initialServices,
}: Props) {
  const t = useTranslations("company.services");
  const tCommon = useTranslations("common");
  const [categories, setCategories] = useState(initialCategories);
  const [services, setServices] = useState(initialServices);
  const [categoryName, setCategoryName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);

  const serviceDraft = useCompanyUiStore((s) => s.serviceDraft);
  const setServiceDraft = useCompanyUiStore((s) => s.setServiceDraft);
  const patchServiceDraft = useCompanyUiStore((s) => s.patchServiceDraft);

  const categoryNameById = useMemo(() => {
    const map = new Map(categories.map((c) => [c.id, c.name]));
    return map;
  }, [categories]);

  async function addCategory() {
    setError(null);
    const res = await fetch("/api/company/categories", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        name: categoryName,
        sortOrder: categories.length,
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      setError(json.message ?? "Could not add category");
      return;
    }
    setCategories((prev) => [...prev, json.category]);
    setCategoryName("");
    setStatus(t("categoryAdded"));
  }

  async function removeCategory(id: string) {
    setError(null);
    const res = await fetch(`/api/company/categories?id=${id}`, {
      method: "DELETE",
    });
    const json = await res.json();
    if (!res.ok) {
      setError(json.message ?? "Could not delete category");
      return;
    }
    setCategories((prev) => prev.filter((c) => c.id !== id));
    setServices((prev) =>
      prev.map((s) =>
        s.categoryId === id ? { ...s, categoryId: null } : s,
      ),
    );
  }

  function startCreateService() {
    setServiceDraft({
      categoryId: categories[0]?.id ?? null,
      name: "",
      description: "",
      durationMinutes: 30,
      priceCents: "",
      currency: "EUR",
      isActive: true,
    });
  }

  function startEditService(service: ServiceRecord) {
    setServiceDraft({
      id: service.id,
      categoryId: service.categoryId,
      name: service.name,
      description: service.description ?? "",
      durationMinutes: service.durationMinutes,
      priceCents:
        service.priceCents == null ? "" : String(service.priceCents / 100),
      currency: service.currency,
      isActive: service.isActive,
    });
  }

  async function saveServiceDraft() {
    if (!serviceDraft) return;
    setError(null);
    const price =
      serviceDraft.priceCents.trim() === ""
        ? null
        : Math.round(Number(serviceDraft.priceCents) * 100);
    const res = await fetch("/api/company/services", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        id: serviceDraft.id,
        categoryId: serviceDraft.categoryId,
        name: serviceDraft.name,
        description: serviceDraft.description.trim() || null,
        durationMinutes: serviceDraft.durationMinutes,
        priceCents: Number.isFinite(price as number) ? price : null,
        currency: serviceDraft.currency,
        isActive: serviceDraft.isActive,
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      setError(json.message ?? "Could not save service");
      return;
    }
    setServices((prev) => {
      const idx = prev.findIndex((s) => s.id === json.service.id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = json.service;
        return next;
      }
      return [...prev, json.service];
    });
    setServiceDraft(null);
    setStatus(t("saved"));
  }

  async function removeService(id: string) {
    setError(null);
    const res = await fetch(`/api/company/services?id=${id}`, {
      method: "DELETE",
    });
    const json = await res.json();
    if (!res.ok) {
      setError(json.message ?? "Could not delete service");
      return;
    }
    setServices((prev) => prev.filter((s) => s.id !== id));
  }

  return (
    <div className={styles.stack}>
      <section className={styles.stack}>
        <h2 style={{ margin: 0, fontFamily: "var(--bp-font-display)" }}>
          {t("categories")}
        </h2>
        <div className={styles.field}>
          <label htmlFor="new-category">{t("newCategory")}</label>
          <input
            id="new-category"
            value={categoryName}
            onChange={(e) => setCategoryName(e.target.value)}
            placeholder={t("categoryPlaceholder")}
          />
        </div>
        <div className={styles.actions}>
          <button
            type="button"
            className={styles.button}
            onClick={() => void addCategory()}
            disabled={!categoryName.trim()}
          >
            {t("addCategory")}
          </button>
        </div>
        <ul className={styles.list}>
          {categories.map((category) => (
            <li key={category.id} className={styles.listItem}>
              <strong>{category.name}</strong>
              <div className={styles.actions}>
                <button
                  type="button"
                  className={styles.buttonDanger}
                  onClick={() => void removeCategory(category.id)}
                >
                  {tCommon("delete")}
                </button>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className={styles.stack}>
        <h2 style={{ margin: 0, fontFamily: "var(--bp-font-display)" }}>
          {t("title")}
        </h2>
        <div className={styles.actions}>
          <button
            type="button"
            className={styles.button}
            onClick={startCreateService}
          >
            {t("newService")}
          </button>
        </div>

        {serviceDraft ? (
          <div className={styles.listItem}>
            <div className={styles.field}>
              <label>{t("name")}</label>
              <input
                value={serviceDraft.name}
                onChange={(e) => patchServiceDraft({ name: e.target.value })}
              />
            </div>
            <div className={styles.field}>
              <label>{t("description")}</label>
              <textarea
                rows={3}
                value={serviceDraft.description}
                onChange={(e) =>
                  patchServiceDraft({ description: e.target.value })
                }
              />
            </div>
            <div className={styles.field}>
              <label>{t("category")}</label>
              <select
                value={serviceDraft.categoryId ?? ""}
                onChange={(e) =>
                  patchServiceDraft({
                    categoryId: e.target.value || null,
                  })
                }
              >
                <option value="">{tCommon("none")}</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div className={styles.field}>
              <label>{t("duration")}</label>
              <input
                type="number"
                min={5}
                value={serviceDraft.durationMinutes}
                onChange={(e) =>
                  patchServiceDraft({
                    durationMinutes: Number(e.target.value),
                  })
                }
              />
            </div>
            <div className={styles.field}>
              <label>{t("price")}</label>
              <input
                inputMode="decimal"
                value={serviceDraft.priceCents}
                onChange={(e) =>
                  patchServiceDraft({ priceCents: e.target.value })
                }
                placeholder="25.00"
              />
            </div>
            <label className={styles.muted}>
              <input
                type="checkbox"
                checked={serviceDraft.isActive}
                onChange={(e) =>
                  patchServiceDraft({ isActive: e.target.checked })
                }
              />{" "}
              {tCommon("active")}
            </label>
            <div className={styles.actions}>
              <button
                type="button"
                className={styles.button}
                disabled={!serviceDraft.name.trim()}
                onClick={() => void saveServiceDraft()}
              >
                {t("saveService")}
              </button>
              <button
                type="button"
                className={styles.buttonSecondary}
                onClick={() => setServiceDraft(null)}
              >
                {tCommon("cancel")}
              </button>
            </div>
          </div>
        ) : null}

        <ul className={styles.list}>
          {services.map((service) => (
            <li key={service.id} className={styles.listItem}>
              <strong>{service.name}</strong>
              {service.description ? (
                <span className={styles.muted}>{service.description}</span>
              ) : null}
              <span className={styles.muted}>
                {service.durationMinutes} {tCommon("min")}
                {service.priceCents != null
                  ? ` · ${(service.priceCents / 100).toFixed(2)} ${service.currency}`
                  : ""}
                {service.categoryId
                  ? ` · ${categoryNameById.get(service.categoryId) ?? t("category")}`
                  : ""}
                {service.isActive ? "" : ` · ${tCommon("inactive")}`}
              </span>
              <div className={styles.actions}>
                <CopyLinkButton
                  path={serviceBookPath(companySlug, service.id)}
                  label={tCommon("copyLink")}
                />
                <button
                  type="button"
                  className={styles.buttonSecondary}
                  onClick={() => startEditService(service)}
                >
                  {tCommon("edit")}
                </button>
                <button
                  type="button"
                  className={styles.buttonDanger}
                  onClick={() => void removeService(service.id)}
                >
                  {tCommon("delete")}
                </button>
              </div>
            </li>
          ))}
        </ul>
      </section>

      {status ? <p className={styles.status}>{status}</p> : null}
      {error ? <p className={styles.error}>{error}</p> : null}
    </div>
  );
}
