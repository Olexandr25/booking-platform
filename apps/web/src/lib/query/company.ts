"use client";

import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import type {
  ActivateLocationInput,
  UpdateCompanyProfileInput,
  UpsertLocationInput,
} from "@booking/domain";
import type { LocationRecord, StaffRecord } from "@/lib/data/types";
import { apiJson } from "./client-api";
import { companyKeys } from "./keys";

export type DayBoardBooking = {
  id: string;
  staffId: string;
  staffDisplayName: string;
  contactName: string;
  contactPhone: string;
  contactEmail: string;
  status: string;
  startsAt: string;
  endsAt: string;
  serviceNames: string[];
};

export type DayBoardResponse = {
  ok: true;
  timezone: string;
  staff: StaffRecord[];
  bookings: DayBoardBooking[];
};

export type LocationsResponse = {
  ok: true;
  locations: LocationRecord[];
  activeLocationId: string;
};

export function useCompanyDayBoard(input: {
  date: string;
  scope: "own" | "all";
  staffId?: string | null;
}) {
  return useQuery({
    queryKey: companyKeys.bookings(input.date, input.scope, input.staffId),
    queryFn: async () => {
      const params = new URLSearchParams({
        date: input.date,
        scope: input.scope,
      });
      if (input.scope === "own" && input.staffId) {
        params.set("staffId", input.staffId);
      }
      return apiJson<DayBoardResponse>(
        `/api/company/bookings?${params.toString()}`,
      );
    },
  });
}

export function useUpdateBookingStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: {
      bookingId: string;
      status: "confirmed" | "completed" | "cancelled" | "no_show";
    }) =>
      apiJson<{ ok: true; booking: DayBoardBooking }>(
        `/api/company/bookings/${input.bookingId}`,
        {
          method: "PATCH",
          body: JSON.stringify({ status: input.status }),
        },
      ),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: companyKeys.all });
    },
  });
}

export function useCompanyLocations(initial?: LocationsResponse) {
  return useQuery({
    queryKey: companyKeys.locations(),
    queryFn: () => apiJson<LocationsResponse>("/api/company/locations"),
    initialData: initial,
  });
}

export function useUpsertLocation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: UpsertLocationInput) =>
      apiJson<{ ok: true; location: LocationRecord }>(
        "/api/company/locations",
        {
          method: "POST",
          body: JSON.stringify(input),
        },
      ),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: companyKeys.locations(),
      });
      void queryClient.invalidateQueries({ queryKey: companyKeys.bundle() });
    },
  });
}

export function useActivateLocation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: ActivateLocationInput) =>
      apiJson<{ ok: true; location: LocationRecord }>(
        "/api/company/locations",
        {
          method: "PUT",
          body: JSON.stringify(input),
        },
      ),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: companyKeys.locations(),
      });
      void queryClient.invalidateQueries({ queryKey: companyKeys.bundle() });
    },
  });
}

export function useUpdateCompanyProfile() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: UpdateCompanyProfileInput) =>
      apiJson<{ ok: true; company: unknown }>("/api/company/profile", {
        method: "PATCH",
        body: JSON.stringify(input),
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: companyKeys.profile() });
      void queryClient.invalidateQueries({ queryKey: companyKeys.bundle() });
    },
  });
}

export type ReviewRow = {
  id: string;
  rating: number;
  body: string;
  authorName: string;
  staffDisplayName: string | null;
  serviceName: string | null;
  isHidden: boolean;
  createdAt: string;
};

export function useCompanyReviews() {
  return useQuery({
    queryKey: companyKeys.reviews(),
    queryFn: () =>
      apiJson<{ ok: true; reviews: ReviewRow[] }>("/api/company/reviews"),
  });
}

export function useToggleReviewHidden() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { reviewId: string; isHidden: boolean }) =>
      apiJson<{ ok: true; review: ReviewRow }>(
        `/api/company/reviews/${input.reviewId}`,
        {
          method: "PATCH",
          body: JSON.stringify({ isHidden: input.isHidden }),
        },
      ),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: companyKeys.reviews() });
    },
  });
}
