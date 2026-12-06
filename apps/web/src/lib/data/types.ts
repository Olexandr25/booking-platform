import type { Locale, SubscriptionStatus } from "@booking/domain";

export type CompanyRecord = {
  id: string;
  name: string;
  slug: string;
  defaultLocale: Locale;
  createdAt: string;
  updatedAt: string;
};

export type LocationRecord = {
  id: string;
  companyId: string;
  name: string;
  address: string | null;
  timezone: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
};

export type CategoryRecord = {
  id: string;
  companyId: string;
  locationId: string;
  name: string;
  sortOrder: number;
};

export type ServiceRecord = {
  id: string;
  companyId: string;
  locationId: string;
  categoryId: string | null;
  name: string;
  durationMinutes: number;
  priceCents: number | null;
  currency: string;
  isActive: boolean;
};

export type StaffRecord = {
  id: string;
  companyId: string;
  locationId: string;
  displayName: string;
  isActive: boolean;
  serviceIds: string[];
};

export type AvailabilityRuleRecord = {
  id: string;
  companyId: string;
  locationId: string;
  staffId: string;
  weekday: number;
  startTime: string;
  endTime: string;
};

export type AvailabilityBlockoutRecord = {
  id: string;
  companyId: string;
  locationId: string;
  staffId: string;
  date: string;
  isClosed: boolean;
  startTime: string | null;
  endTime: string | null;
};

export type SubscriptionRecord = {
  id: string;
  companyId: string;
  plan: "trial" | "paid_monthly";
  status: SubscriptionStatus;
  trialEndsAt: string | null;
  currentPeriodEnd: string | null;
  suspendReason: string | null;
  accessDeniedReason: string | null;
};

export type CompanyBundle = {
  company: CompanyRecord;
  location: LocationRecord;
  categories: CategoryRecord[];
  services: ServiceRecord[];
  staff: StaffRecord[];
  rules: AvailabilityRuleRecord[];
  blockouts: AvailabilityBlockoutRecord[];
  subscription: SubscriptionRecord;
};

export type DataSourceMode = "postgres" | "memory-mock";
