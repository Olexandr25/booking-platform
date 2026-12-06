"use client";

import { create } from "zustand";
import type { SubscriptionStatus } from "@booking/domain";

export type PlatformStatusFilter = SubscriptionStatus | "all";

type PlatformUiState = {
  statusFilter: PlatformStatusFilter;
  query: string;
  selectedCompanyId: string | null;
  setStatusFilter: (status: PlatformStatusFilter) => void;
  setQuery: (query: string) => void;
  setSelectedCompanyId: (id: string | null) => void;
};

/** Platform console filters (Zustand — not Redux). */
export const usePlatformUiStore = create<PlatformUiState>((set) => ({
  statusFilter: "all",
  query: "",
  selectedCompanyId: null,
  setStatusFilter: (statusFilter) => set({ statusFilter }),
  setQuery: (query) => set({ query }),
  setSelectedCompanyId: (selectedCompanyId) => set({ selectedCompanyId }),
}));
