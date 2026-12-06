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

export type BookingWizardDraft = {
  companySlug: string | null;
  serviceIds: string[];
  staffId: string | null;
  /** "staff" | "any" — slots step later */
  staffMode: "staff" | "any";
  step: "services" | "staff" | "slots" | "contacts";
};

type CompanyUiState = {
  serviceDraft: ServiceDraft | null;
  setServiceDraft: (draft: ServiceDraft | null) => void;
  patchServiceDraft: (patch: Partial<ServiceDraft>) => void;

  bookingWizard: BookingWizardDraft;
  setBookingStep: (step: BookingWizardDraft["step"]) => void;
  toggleWizardService: (serviceId: string) => void;
  setWizardStaff: (staffId: string | null, mode: "staff" | "any") => void;
  resetBookingWizard: (companySlug?: string | null) => void;
};

const emptyWizard = (companySlug: string | null = null): BookingWizardDraft => ({
  companySlug,
  serviceIds: [],
  staffId: null,
  staffMode: "any",
  step: "services",
});

/**
 * Client UI state only (Zustand — not Redux).
 * Server data still comes from Route Handlers / RSC.
 */
export const useCompanyUiStore = create<CompanyUiState>((set) => ({
  serviceDraft: null,
  setServiceDraft: (draft) => set({ serviceDraft: draft }),
  patchServiceDraft: (patch) =>
    set((state) =>
      state.serviceDraft
        ? { serviceDraft: { ...state.serviceDraft, ...patch } }
        : state,
    ),

  bookingWizard: emptyWizard(),
  setBookingStep: (step) =>
    set((state) => ({
      bookingWizard: { ...state.bookingWizard, step },
    })),
  toggleWizardService: (serviceId) =>
    set((state) => {
      const exists = state.bookingWizard.serviceIds.includes(serviceId);
      return {
        bookingWizard: {
          ...state.bookingWizard,
          serviceIds: exists
            ? state.bookingWizard.serviceIds.filter((id) => id !== serviceId)
            : [...state.bookingWizard.serviceIds, serviceId],
        },
      };
    }),
  setWizardStaff: (staffId, mode) =>
    set((state) => ({
      bookingWizard: {
        ...state.bookingWizard,
        staffId,
        staffMode: mode,
      },
    })),
  resetBookingWizard: (companySlug = null) =>
    set({ bookingWizard: emptyWizard(companySlug) }),
}));
