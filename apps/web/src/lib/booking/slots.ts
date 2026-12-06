import type {
  AvailabilityBlockoutRecord,
  AvailabilityRuleRecord,
  BookingRecord,
  ServiceRecord,
  SlotOffer,
  StaffRecord,
} from "@/lib/data/types";
import {
  getZonedWeekday,
  hmFromMinutes,
  minutesFromHm,
  zonedLocalToUtc,
} from "./timezone";

export const SLOT_STEP_MINUTES = 15;

const ACTIVE_BOOKING_STATUSES = new Set([
  "pending",
  "confirmed",
]);

export function totalDurationMinutes(
  services: ServiceRecord[],
  serviceIds: string[],
): number {
  return serviceIds.reduce((sum, id) => {
    const service = services.find((s) => s.id === id && s.isActive);
    if (!service) throw new Error(`Unknown or inactive service: ${id}`);
    return sum + service.durationMinutes;
  }, 0);
}

export function eligibleStaffForServices(
  staff: StaffRecord[],
  serviceIds: string[],
  staffId: string | null,
): StaffRecord[] {
  const capable = staff.filter(
    (member) =>
      member.isActive &&
      serviceIds.every((id) => member.serviceIds.includes(id)),
  );
  if (staffId) {
    return capable.filter((member) => member.id === staffId);
  }
  return capable;
}

function rangesOverlap(
  aStart: number,
  aEnd: number,
  bStart: number,
  bEnd: number,
): boolean {
  return aStart < bEnd && bStart < aEnd;
}

function busyIntervalsUtc(
  bookings: BookingRecord[],
  staffId: string,
): Array<{ start: number; end: number }> {
  return bookings
    .filter(
      (b) =>
        b.staffId === staffId &&
        ACTIVE_BOOKING_STATUSES.has(b.status) &&
        Boolean(b.startsAt) &&
        Boolean(b.endsAt),
    )
    .map((b) => ({
      start: new Date(b.startsAt).getTime(),
      end: new Date(b.endsAt).getTime(),
    }));
}

function staffDayWindows(
  staffId: string,
  dateYmd: string,
  weekday: number,
  rules: AvailabilityRuleRecord[],
  blockouts: AvailabilityBlockoutRecord[],
): Array<{ startMin: number; endMin: number }> {
  const dayBlock = blockouts.find(
    (b) => b.staffId === staffId && b.date === dateYmd,
  );
  if (dayBlock?.isClosed) return [];

  const dayRules = rules.filter(
    (r) => r.staffId === staffId && r.weekday === weekday,
  );
  if (dayRules.length === 0) return [];

  if (dayBlock && !dayBlock.isClosed && dayBlock.startTime && dayBlock.endTime) {
    // Partial open override — treat as the only window for the day.
    return [
      {
        startMin: minutesFromHm(dayBlock.startTime),
        endMin: minutesFromHm(dayBlock.endTime),
      },
    ];
  }

  return dayRules.map((rule) => ({
    startMin: minutesFromHm(rule.startTime),
    endMin: minutesFromHm(rule.endTime),
  }));
}

export function computeSlots(input: {
  dateYmd: string;
  timezone: string;
  durationMinutes: number;
  staffCandidates: StaffRecord[];
  rules: AvailabilityRuleRecord[];
  blockouts: AvailabilityBlockoutRecord[];
  bookings: BookingRecord[];
  now?: Date;
}): SlotOffer[] {
  const {
    dateYmd,
    timezone,
    durationMinutes,
    staffCandidates,
    rules,
    blockouts,
    bookings,
    now = new Date(),
  } = input;

  if (durationMinutes <= 0 || staffCandidates.length === 0) return [];

  const weekday = getZonedWeekday(dateYmd, timezone);
  const offers: SlotOffer[] = [];
  const seen = new Set<string>();

  for (const member of staffCandidates) {
    const windows = staffDayWindows(
      member.id,
      dateYmd,
      weekday,
      rules,
      blockouts,
    );
    const busy = busyIntervalsUtc(bookings, member.id);

    for (const window of windows) {
      for (
        let startMin = window.startMin;
        startMin + durationMinutes <= window.endMin;
        startMin += SLOT_STEP_MINUTES
      ) {
        const startHm = hmFromMinutes(startMin);
        const endHm = hmFromMinutes(startMin + durationMinutes);
        const startsAt = zonedLocalToUtc(dateYmd, startHm, timezone);
        const endsAt = zonedLocalToUtc(dateYmd, endHm, timezone);

        if (startsAt.getTime() < now.getTime()) continue;

        const startMs = startsAt.getTime();
        const endMs = endsAt.getTime();
        const conflict = busy.some((b) =>
          rangesOverlap(startMs, endMs, b.start, b.end),
        );
        if (conflict) continue;

        const key = `${startsAt.toISOString()}|${member.id}`;
        if (seen.has(key)) continue;
        seen.add(key);

        offers.push({
          startsAt: startsAt.toISOString(),
          endsAt: endsAt.toISOString(),
          staffId: member.id,
          staffDisplayName: member.displayName,
        });
      }
    }
  }

  return offers.sort((a, b) => a.startsAt.localeCompare(b.startsAt));
}

export function isSlotStillFree(input: {
  startsAt: Date;
  endsAt: Date;
  staffId: string;
  bookings: BookingRecord[];
  excludeBookingId?: string;
}): boolean {
  const startMs = input.startsAt.getTime();
  const endMs = input.endsAt.getTime();
  return !input.bookings.some((b) => {
    if (b.staffId !== input.staffId) return false;
    if (!ACTIVE_BOOKING_STATUSES.has(b.status)) return false;
    if (input.excludeBookingId && b.id === input.excludeBookingId) return false;
    return rangesOverlap(
      startMs,
      endMs,
      new Date(b.startsAt).getTime(),
      new Date(b.endsAt).getTime(),
    );
  });
}
