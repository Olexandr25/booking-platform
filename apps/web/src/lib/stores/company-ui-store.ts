"use client";

import { create } from "zustand";

export type ServiceDraft = {
  id?: string;
  categoryId: string | null;
  name: string;
  durationMinutes: number;
  priceCents: string;
  currency: string;
  isActive: boolean;
};

type CompanyUiState = {
  serviceDraft: ServiceDraft | null;
  setServiceDraft: (draft: ServiceDraft | null) => void;
  patchServiceDraft: (patch: Partial<ServiceDraft>) => void;
};

/** Company editor drafts (Zustand — not Redux). Booking wizard lives in booking-wizard-store. */
export const useCompanyUiStore = create<CompanyUiState>((set) => ({
  serviceDraft: null,
  setServiceDraft: (draft) => set({ serviceDraft: draft }),
  patchServiceDraft: (patch) =>
    set((state) =>
      state.serviceDraft
        ? { serviceDraft: { ...state.serviceDraft, ...patch } }
        : state,
    ),
}));
