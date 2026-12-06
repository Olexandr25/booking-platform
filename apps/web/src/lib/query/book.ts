"use client";

import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import type { CreateBookingInput } from "@booking/domain";
import type { SlotOffer } from "@/lib/data/types";
import { apiJson } from "./client-api";
import { bookingKeys } from "./keys";

export type SlotsResponse = {
  ok: true;
  slots: SlotOffer[];
};

export type ClientBooking = {
  id: string;
  status: string;
  startsAt: string;
  endsAt: string;
  staffDisplayName: string;
  serviceNames: string[];
  contactName: string;
  contactPhone: string;
  contactEmail: string;
  timezone: string;
  companyName: string;
  reviewId: string | null;
  canReview: boolean;
};

export type MyBookingsResponse = {
  ok: true;
  upcoming: ClientBooking[];
  past: ClientBooking[];
};

export function useBookSlots(input: {
  companySlug: string;
  date: string;
  serviceIds: string[];
  staffId: string | null;
  enabled: boolean;
}) {
  return useQuery({
    queryKey: bookingKeys.slots(
      input.companySlug,
      input.date,
      input.serviceIds,
      input.staffId,
    ),
    enabled: input.enabled && input.serviceIds.length > 0,
    queryFn: async () => {
      const params = new URLSearchParams();
      params.set("date", input.date);
      for (const id of input.serviceIds) params.append("serviceId", id);
      if (input.staffId) params.set("staffId", input.staffId);
      return apiJson<SlotsResponse>(
        `/api/book/${input.companySlug}/slots?${params.toString()}`,
      );
    },
  });
}

export type CreateBookingClientInput = {
  serviceIds: string[];
  staffId: string;
  startsAt: string;
  contact: CreateBookingInput["contact"];
  consentVersion: string;
  consentAccepted: true;
  idempotencyKey: string;
};

export function useCreateBooking(companySlug: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateBookingClientInput) =>
      apiJson<{
        ok: true;
        booking: { id: string };
        reused?: boolean;
      }>(`/api/book/${companySlug}/create`, {
        method: "POST",
        body: JSON.stringify(input),
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: [...bookingKeys.all, "me", companySlug],
      });
    },
  });
}

export function useMyBookingsLookup(
  companySlug: string,
  contact: { phone: string; email: string },
  enabled: boolean,
) {
  return useQuery({
    queryKey: bookingKeys.me(companySlug, contact.phone, contact.email),
    enabled,
    queryFn: async () => {
      const params = new URLSearchParams();
      if (contact.phone.trim()) params.set("phone", contact.phone.trim());
      if (contact.email.trim()) params.set("email", contact.email.trim());
      return apiJson<MyBookingsResponse>(
        `/api/book/${companySlug}/me?${params.toString()}`,
      );
    },
  });
}

export function useCancelClientBooking(companySlug: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: {
      bookingId: string;
      phone?: string;
      email?: string;
    }) =>
      apiJson<{ ok: true }>(`/api/book/${companySlug}/me`, {
        method: "POST",
        body: JSON.stringify(input),
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: [...bookingKeys.all, "me", companySlug],
      });
    },
  });
}

export function useSubmitClientReview(companySlug: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: {
      bookingId: string;
      rating: number;
      body: string;
      phone?: string;
      email?: string;
    }) =>
      apiJson<{ ok: true }>(`/api/book/${companySlug}/reviews`, {
        method: "POST",
        body: JSON.stringify(input),
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: [...bookingKeys.all, "me", companySlug],
      });
    },
  });
}
