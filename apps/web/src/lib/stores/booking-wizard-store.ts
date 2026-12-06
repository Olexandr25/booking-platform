"use client";

import { create } from "zustand";
import type { SlotOffer } from "@/lib/data/types";

export type BookingWizardStep =
  | "services"
  | "staff"
  | "slots"
  | "contacts"
  | "confirm";

export type BookingWizardState = {
  companySlug: string | null;
  step: BookingWizardStep;
  serviceIds: string[];
  staffId: string | null;
  staffMode: "staff" | "any";
  dateYmd: string;
  selectedSlot: SlotOffer | null;
  contactName: string;
  contactPhone: string;
  contactEmail: string;
  consentAccepted: boolean;
  consentVersion: string;
  idempotencyKey: string;
  confirmedBookingId: string | null;
  error: string | null;
};

type BookingWizardActions = {
  hydrate: (companySlug: string, consentVersion: string) => void;
  applyDeepLink: (input: {
    serviceIds?: string[];
    staffId?: string | null;
  }) => void;
  setStep: (step: BookingWizardStep) => void;
  toggleService: (serviceId: string) => void;
  setStaff: (staffId: string | null, mode: "staff" | "any") => void;
  setDate: (dateYmd: string) => void;
  setSlot: (slot: SlotOffer | null) => void;
  setContact: (
    patch: Partial<
      Pick<
        BookingWizardState,
        "contactName" | "contactPhone" | "contactEmail" | "consentAccepted"
      >
    >,
  ) => void;
  setError: (error: string | null) => void;
  markConfirmed: (bookingId: string) => void;
  reset: (companySlug?: string | null, consentVersion?: string) => void;
};

function defaultDateYmd(): string {
  const d = new Date();
  // Prefer next weekday-ish local date for UX; exact slots filtered server-side.
  d.setDate(d.getDate() + 1);
  return d.toISOString().slice(0, 10);
}

function emptyState(
  companySlug: string | null = null,
  consentVersion = "v1",
): BookingWizardState {
  return {
    companySlug,
    step: "services",
    serviceIds: [],
    staffId: null,
    staffMode: "any",
    dateYmd: defaultDateYmd(),
    selectedSlot: null,
    contactName: "",
    contactPhone: "",
    contactEmail: "",
    consentAccepted: false,
    consentVersion,
    idempotencyKey: crypto.randomUUID(),
    confirmedBookingId: null,
    error: null,
  };
}

/** Client booking wizard (Zustand — not Redux). */
export const useBookingWizardStore = create<
  BookingWizardState & BookingWizardActions
>((set, get) => ({
  ...emptyState(),

  hydrate: (companySlug, consentVersion) => {
    const current = get();
    if (
      current.companySlug === companySlug &&
      current.consentVersion === consentVersion &&
      !current.confirmedBookingId
    ) {
      return;
    }
    set(emptyState(companySlug, consentVersion));
  },

  applyDeepLink: ({ serviceIds, staffId }) => {
    const patch: Partial<BookingWizardState> = {};
    if (serviceIds && serviceIds.length > 0) {
      patch.serviceIds = [...new Set(serviceIds)];
      patch.step = "staff";
    }
    if (staffId) {
      patch.staffId = staffId;
      patch.staffMode = "staff";
      patch.step =
        patch.serviceIds && patch.serviceIds.length > 0 ? "slots" : "services";
    }
    if (Object.keys(patch).length > 0) {
      set({
        ...patch,
        selectedSlot: null,
        confirmedBookingId: null,
        error: null,
      });
    }
  },

  setStep: (step) => set({ step, error: null }),

  toggleService: (serviceId) =>
    set((state) => {
      const exists = state.serviceIds.includes(serviceId);
      return {
        serviceIds: exists
          ? state.serviceIds.filter((id) => id !== serviceId)
          : [...state.serviceIds, serviceId],
        selectedSlot: null,
        confirmedBookingId: null,
      };
    }),

  setStaff: (staffId, mode) =>
    set({
      staffId,
      staffMode: mode,
      selectedSlot: null,
      confirmedBookingId: null,
    }),

  setDate: (dateYmd) =>
    set({ dateYmd, selectedSlot: null, confirmedBookingId: null }),

  setSlot: (slot) =>
    set({
      selectedSlot: slot,
      staffId: slot?.staffId ?? get().staffId,
      confirmedBookingId: null,
    }),

  setContact: (patch) => set(patch),

  setError: (error) => set({ error }),

  markConfirmed: (bookingId) =>
    set({
      confirmedBookingId: bookingId,
      step: "confirm",
      error: null,
      idempotencyKey: crypto.randomUUID(),
    }),

  reset: (companySlug = null, consentVersion = "v1") =>
    set(emptyState(companySlug, consentVersion)),
}));
