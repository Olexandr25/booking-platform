"use client";

import { create } from "zustand";

export type ServiceDraft = {
  id?: string;
  categoryId: string | null;
  name: string;
  description: string;
  durationMinutes: number;
  priceCents: string;
  currency: string;
  isActive: boolean;
};

export type DayBoardScope = "own" | "all";

type CompanyUiState = {
  serviceDraft: ServiceDraft | null;
  setServiceDraft: (draft: ServiceDraft | null) => void;
  patchServiceDraft: (patch: Partial<ServiceDraft>) => void;
  /** Day board filters (Zustand — not Redux). */
  dayBoardDateYmd: string;
  dayBoardScope: DayBoardScope;
  /** Staff id used when scope=own and viewer is not linked to a staff row. */
  dayBoardOwnStaffId: string | null;
  setDayBoardDateYmd: (dateYmd: string) => void;
  setDayBoardScope: (scope: DayBoardScope) => void;
  setDayBoardOwnStaffId: (staffId: string | null) => void;
};

function todayYmd(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Kyiv",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

/** Company editor drafts + day-board filters (Zustand — not Redux). */
export const useCompanyUiStore = create<CompanyUiState>((set) => ({
  serviceDraft: null,
  setServiceDraft: (draft) => set({ serviceDraft: draft }),
  patchServiceDraft: (patch) =>
    set((state) =>
      state.serviceDraft
        ? { serviceDraft: { ...state.serviceDraft, ...patch } }
        : state,
    ),
  dayBoardDateYmd: todayYmd(),
  dayBoardScope: "all",
  dayBoardOwnStaffId: null,
  setDayBoardDateYmd: (dateYmd) => set({ dayBoardDateYmd: dateYmd }),
  setDayBoardScope: (scope) => set({ dayBoardScope: scope }),
  setDayBoardOwnStaffId: (staffId) => set({ dayBoardOwnStaffId: staffId }),
}));
