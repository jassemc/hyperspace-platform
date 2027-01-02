import type { HttpClient, RequestParams } from "@hscowork/service-generator/runtime";
import { ContentType } from "@hscowork/service-generator/runtime";
import "server-only";

export interface ResponseErrorDto {
  /**
   * A URI reference identifying the problem type. Defaults to "about:blank" when absent.
   * @example "validation_failed"
   */
  type: string;
  /**
   * HTTP status code generated for this occurrence of the problem.
   * @example 422
   */
  status: number;
  /**
   * Short, human-readable summary of the problem type.
   * @example "Unprocessable Entity"
   */
  title: string;
  /**
   * The request path where this error occurred.
   * @example "/api/v1/bookings"
   */
  instance: string;
  /**
   * Human-readable explanation specific to this occurrence of the problem.
   * @example "Request validation failed"
   */
  detail: string;
  /**
   * ISO 8601 timestamp of when this error occurred.
   * @format date-time
   * @example "2026-04-01T12:00:00.000Z"
   */
  timestamp?: string;
  /**
   * Per-field validation errors. Present only on 422 validation failures.
   * @example [{"email":"email must be an email"}]
   */
  properties?: Array<Record<string, string>>;
}

/** For display only: the API checks the role again on every request. */
export type RoleType = "ADMIN" | "SUPER_ADMIN" | "STAFF" | "MEMBER";

export interface MeDto {
  /**
   * Local user id, the one stored in `recordedBy`; not the Supabase auth id.
   * @format uuid
   */
  id: string;
  /** @example "staff@hscowork.com" */
  email: string | null;
  /** For display only: the API checks the role again on every request. */
  roleType: RoleType;
}

export interface PageMetaDto {
  /**
   * The current page number.
   * @example 1
   */
  page: number;
  /**
   * The number of items per page.
   * @example 10
   */
  pageSize: number;
  /**
   * The total number of items across all pages.
   * @example 100
   */
  totalItems: number;
  /**
   * Indicates if there is a previous page available.
   * @example false
   */
  hasPreviousPage: boolean;
  /**
   * Indicates if there is a next page available.
   * @example true
   */
  hasNextPage: boolean;
}

export interface AddressDto {
  /** @example "Tunisia" */
  country?: string;
  /** @example "Bizerte" */
  state?: string;
  /** @example "Bizerte" */
  city?: string;
  /** @example "Rue Habib Bourguiba" */
  street?: string;
  /** @example "7000" */
  zip?: string;
  /**
   * Full display form; overrides the composed parts when present.
   * @example "Rue Habib Bourguiba, 7000 Bizerte, Tunisia"
   */
  formattedAddress?: string;
  /** @example 37.2744 */
  latitude?: number;
  /** @example 9.8739 */
  longitude?: number;
}

export interface TimeWindowDto {
  /** @example "08:00" */
  open: string;
  /** @example "18:00" */
  close: string;
}

export interface WeeklyOpeningHoursDto {
  mon?: Array<TimeWindowDto>;
  tue?: Array<TimeWindowDto>;
  wed?: Array<TimeWindowDto>;
  thu?: Array<TimeWindowDto>;
  fri?: Array<TimeWindowDto>;
  sat?: Array<TimeWindowDto>;
  sun?: Array<TimeWindowDto>;
}

export interface ClosedDayDto {
  /**
   * First closed day (inclusive).
   * @example "2026-03-20"
   */
  from: string;
  /**
   * Last closed day (inclusive).
   * @example "2026-03-20"
   */
  to: string;
  /** @example "Independence Day" */
  description: string;
  /**
   * 'yearly' repeats the range every year (fixed-date holidays);
   * omit for one-off closures.
   */
  occurrence?: "yearly";
}

export interface LocationDto {
  /**
   * Unique identifier
   * @format uuid
   * @example "9df3cd63-ad9a-48fb-8d48-2744da103c39"
   */
  id: string;
  /** @example "Hyperspace Bizerte" */
  name: string;
  address?: AddressDto | null;
  /** @example "Africa/Tunis" */
  timezone: string;
  openingHours?: WeeklyOpeningHoursDto | null;
  closedDays: Array<ClosedDayDto>;
  /** @example true */
  active: boolean;
  /**
   * The date of creation of the resource
   * @format date-time
   * @example "2025-05-25T10:03:33.169Z"
   */
  createdAt: string;
  /**
   * The date of the last update of the resource
   * @format date-time
   * @example "2025-05-25T10:03:33.169Z"
   */
  updatedAt: string;
}

export type Sort = "ASC" | "DESC";

export interface CreateLocationDto {
  /** @example "Hyperspace Bizerte" */
  name: string;
  address?: AddressDto;
  /**
   * IANA timezone name. Defaults to Africa/Tunis.
   * @default "Africa/Tunis"
   * @example "Africa/Tunis"
   */
  timezone?: string;
  openingHours?: WeeklyOpeningHoursDto;
  closedDays?: Array<ClosedDayDto>;
  /**
   * @default true
   * @example true
   */
  active?: boolean;
}

export interface UpdateLocationDto {
  /** @example "Hyperspace Bizerte" */
  name?: string;
  address?: AddressDto;
  /**
   * IANA timezone name. Defaults to Africa/Tunis.
   * @default "Africa/Tunis"
   * @example "Africa/Tunis"
   */
  timezone?: string;
  openingHours?: WeeklyOpeningHoursDto;
  closedDays?: Array<ClosedDayDto>;
  /**
   * @default true
   * @example true
   */
  active?: boolean;
}

export interface BusinessSettingsDto {
  /**
   * Unique identifier
   * @format uuid
   * @example "9df3cd63-ad9a-48fb-8d48-2744da103c39"
   */
  id: string;
  /** @example "Hyperspace" */
  legalName: string | null;
  /**
   * Matricule fiscal.
   * @example "1234567/A/M/000"
   */
  taxId: string | null;
  /**
   * Registre de commerce (RC).
   * @example "B0100002020"
   */
  registrationNumber: string | null;
  address: AddressDto | null;
  /** @example "contact@example.com" */
  email: string | null;
  /** @example "+216 00 000 000" */
  phone: string | null;
  /**
   * Tunisian IBAN without spaces.
   * @example "TN5910006035183598478831"
   */
  iban: string | null;
  /**
   * Default VAT rate, as a percentage.
   * @example 19
   */
  vatRate: number;
  /**
   * Timbre fiscal, in TND.
   * @example 1
   */
  stampDuty: number;
  /** @example "HS" */
  invoicePrefix: string;
  /**
   * Days from the issue date until an invoice is due.
   * @example 30
   */
  paymentDays: number;
  /**
   * The date of creation of the resource
   * @format date-time
   * @example "2025-05-25T10:03:33.169Z"
   */
  createdAt: string;
  /**
   * The date of the last update of the resource
   * @format date-time
   * @example "2025-05-25T10:03:33.169Z"
   */
  updatedAt: string;
}

export interface UpdateBusinessSettingsDto {
  /** @example "Hyperspace" */
  legalName?: string | null;
  /**
   * Matricule fiscal.
   * @example "1234567/A/M/000"
   */
  taxId?: string | null;
  /**
   * Registre de commerce (RC).
   * @example "B0100002020"
   */
  registrationNumber?: string | null;
  address?: AddressDto | null;
  /** @example "contact@example.com" */
  email?: string | null;
  /** @example "+216 00 000 000" */
  phone?: string | null;
  /**
   * Tunisian IBAN: TN and 22 digits, with valid check digits; spaces are removed.
   * @example "TN5910006035183598478831"
   */
  iban?: string | null;
  /**
   * Default VAT rate for new prices: a percentage from 0 to 100, 2 decimals.
   * @example 19
   */
  vatRate?: number;
  /**
   * Timbre fiscal in TND: 0 to 100, 3 decimals.
   * @example 1
   */
  stampDuty?: number;
  /**
   * 1 to 10 letters or digits but not `T` (tickets), stored in upper case; used from the next invoice.
   * @example "HS"
   */
  invoicePrefix?: string;
  /**
   * Whole days from the issue date until an invoice is due, 0 for on receipt; used from the next invoice.
   * @example 30
   */
  paymentDays?: number;
}

/**
 * DERIVED status (OfficeRnD vocabulary) — computed from membership,
 * charge and opportunity data, never stored, never manually set.
 */
export type CompanyStatus = "lead" | "drop-in" | "pending" | "active" | "former" | "inactive";

/** Never `ended`. */
export type MembershipStatus = "pending" | "active" | "paused" | "ended";

/** Whether the member holds it or their company does. */
export type CurrentPlanHolder = "member" | "company";

export interface CurrentPlanDto {
  /** @format uuid */
  membershipId: string;
  /**
   * The membership's own label, else the name of its plan.
   * @example "Full time +"
   */
  name: string;
  /** Never `ended`. */
  status: MembershipStatus;
  /** @example "2026-08-01" */
  startsAt: string;
  /**
   * The last active day, inclusive; null for open-ended.
   * @example "2026-12-31"
   */
  endsAt: string | null;
  /** Whether the member holds it or their company does. */
  heldBy: CurrentPlanHolder;
}

export interface CompanyDto {
  /**
   * Unique identifier
   * @format uuid
   * @example "9df3cd63-ad9a-48fb-8d48-2744da103c39"
   */
  id: string;
  /** @example "Acme Consulting SARL" */
  name: string;
  /**
   * Tunisian matricule fiscal.
   * @example "1234567/A/M/000"
   */
  taxId?: string | null;
  /** @example "2026-08-01" */
  startDate?: string | null;
  billingName?: string | null;
  registrationNumber?: string | null;
  billingAddress?: AddressDto | null;
  email?: string | null;
  phone?: string | null;
  description?: string | null;
  website?: string | null;
  /**
   * DERIVED status (OfficeRnD vocabulary) — computed from membership,
   * charge and opportunity data, never stored, never manually set.
   */
  status: CompanyStatus;
  tags: Array<string>;
  metadata: Record<string, any>;
  /** Lists only: the plans that run or start later, by start (DECISIONS #178). */
  currentPlans?: Array<CurrentPlanDto>;
  /**
   * Lists only: its members, deleted ones aside.
   * @example 4
   */
  memberCount?: number;
  /**
   * The date of creation of the resource
   * @format date-time
   * @example "2025-05-25T10:03:33.169Z"
   */
  createdAt: string;
  /**
   * The date of the last update of the resource
   * @format date-time
   * @example "2025-05-25T10:03:33.169Z"
   */
  updatedAt: string;
}

export interface CompanyStatusCountDto {
  status: CompanyStatus;
  /** @example 12 */
  count: number;
}

export interface CompanyWeekStatsDto {
  /**
   * Monday of the week, as a business date in Africa/Tunis.
   * @example "2026-08-24"
   */
  week: string;
  /**
   * Companies added that week, by created_at.
   * @example 3
   */
  created: number;
}

export interface CompanyStatsDto {
  /** @example 120 */
  total: number;
  /**
   * Every status, always — a zero reads as empty, a gap reads as broken.
   * Resolved, not grouped: status is derived, not a column.
   */
  byStatus: Array<CompanyStatusCountDto>;
  /**
   * Companies with at least one non-deleted member.
   * @example 80
   */
  withMembers: number;
  /** The last eight weeks, oldest first, always all eight; an empty week reads 0. */
  byWeek: Array<CompanyWeekStatsDto>;
}

export interface CreateCompanyDto {
  /** @example "Acme Consulting SARL" */
  name: string;
  /**
   * Tunisian matricule fiscal.
   * @example "1234567/A/M/000"
   */
  taxId?: string;
  /**
   * First business day of the relationship (Africa/Tunis date).
   * @example "2026-08-01"
   */
  startDate?: string;
  /**
   * Name printed on invoices when it differs from the display name.
   * @example "ACME CONSULTING SARL"
   */
  billingName?: string;
  /**
   * Registre de commerce (RC) number.
   * @example "B0123452012"
   */
  registrationNumber?: string;
  billingAddress?: AddressDto;
  /** @example "billing@acme.tn" */
  email?: string;
  /** @example "+21622123456" */
  phone?: string;
  description?: string;
  /** @example "https://acme.tn" */
  website?: string;
  tags?: Array<string>;
  metadata?: Record<string, any>;
}

export interface UpdateCompanyDto {
  /** @example "Acme Consulting SARL" */
  name?: string;
  /**
   * Tunisian matricule fiscal.
   * @example "1234567/A/M/000"
   */
  taxId?: string;
  /**
   * Name printed on invoices when it differs from the display name.
   * @example "ACME CONSULTING SARL"
   */
  billingName?: string;
  /**
   * Registre de commerce (RC) number.
   * @example "B0123452012"
   */
  registrationNumber?: string;
  billingAddress?: AddressDto;
  /** @example "billing@acme.tn" */
  email?: string;
  /** @example "+21622123456" */
  phone?: string;
  description?: string;
  /** @example "https://acme.tn" */
  website?: string;
  tags?: Array<string>;
  metadata?: Record<string, any>;
  /**
   * First business day of the relationship. `null` clears the date, and with
   * it the membership start-date floor.
   * @example "2026-08-01"
   */
  startDate?: string | null;
}

export interface CompanyRefDto {
  /** @format uuid */
  id: string;
  /** @example "Hyperspace SARL" */
  name: string;
  /**
   * The name on invoices when it is another one.
   * @example null
   */
  billingName: string | null;
  /** @example "+21671123456" */
  phone: string | null;
}

export type MemberSegment =
  | "student"
  | "freelancer"
  | "remote_employee"
  | "entrepreneur"
  | "company_team"
  | "visiting_professional"
  | "other";

/**
 * DERIVED, never stored: a `former`/`contact` pin, then memberships, day passes and one-off charges,
 * open opportunities; with none, the company's `drop-in`, else `contact`.
 */
export type MemberStatus = "lead" | "drop-in" | "pending" | "active" | "former" | "contact";

/** Manual lifecycle pin (staff-set via PUT /members/:id/status); null = auto. */
export type MemberStatusOverride = "former" | "contact";

export interface MemberDto {
  /**
   * Unique identifier
   * @format uuid
   * @example "9df3cd63-ad9a-48fb-8d48-2744da103c39"
   */
  id: string;
  /** @example "Mohamed Ali May" */
  fullName: string;
  email?: string | null;
  phone?: string | null;
  /** @format uuid */
  companyId?: string | null;
  company?: CompanyRefDto | null;
  /** True if this member receives their company's invoices. */
  isBillingPerson: boolean;
  /** True if this member is their company's contact person. */
  isContactPerson: boolean;
  segment?: MemberSegment | null;
  /**
   * DERIVED, never stored: a `former`/`contact` pin, then memberships, day passes and one-off charges,
   * open opportunities; with none, the company's `drop-in`, else `contact`.
   */
  status: MemberStatus;
  /** Manual lifecycle pin (staff-set via PUT /members/:id/status); null = auto. */
  statusOverride?: MemberStatusOverride | null;
  /** Printed on their own invoices instead of the full name. */
  billingName?: string | null;
  taxId?: string | null;
  billingAddress?: AddressDto | null;
  notes?: string | null;
  tags: Array<string>;
  metadata: Record<string, any>;
  /** Lists only: the plans that run or start later, by start (DECISIONS #178). */
  currentPlans?: Array<CurrentPlanDto>;
  /**
   * The date of creation of the resource
   * @format date-time
   * @example "2025-05-25T10:03:33.169Z"
   */
  createdAt: string;
  /**
   * The date of the last update of the resource
   * @format date-time
   * @example "2025-05-25T10:03:33.169Z"
   */
  updatedAt: string;
}

export interface MemberStatusCountDto {
  status: MemberStatus;
  /** @example 12 */
  count: number;
}

export interface MemberWeekStatsDto {
  /**
   * Monday of the week, as a business date in Africa/Tunis.
   * @example "2026-08-24"
   */
  week: string;
  /**
   * Members added that week, by created_at.
   * @example 3
   */
  created: number;
  /**
   * Members whose FIRST own membership starts that week (by starts_at). Day passes, company-billed
   * memberships and those cancelled before their first day do not count.
   * @example 2
   */
  joined: number;
}

export interface MemberStatsDto {
  /** @example 120 */
  total: number;
  /**
   * Every status, always — a zero reads as empty, a gap reads as broken.
   * Resolved, not grouped: status is derived, not a column.
   */
  byStatus: Array<MemberStatusCountDto>;
  /**
   * Members attached to a company.
   * @example 80
   */
  withCompany: number;
  /** The last eight weeks, oldest first, always all eight; an empty week reads 0. */
  byWeek: Array<MemberWeekStatsDto>;
}

export interface CreateMemberDto {
  /** @example "Mohamed Ali May" */
  fullName: string;
  /**
   * Required without a phone.
   * @example "mohamed@example.tn"
   */
  email?: string;
  /**
   * Required without an email, as for a NewPersonDto (DECISIONS #245).
   * @example "+21622123456"
   */
  phone?: string;
  /**
   * Employer company id.
   * @format uuid
   */
  companyId?: string;
  /**
   * Marks the company's invoice recipient; requires companyId.
   * @default false
   */
  isBillingPerson?: boolean;
  /**
   * Marks the company's contact person; requires companyId.
   * @default false
   */
  isContactPerson?: boolean;
  segment?: MemberSegment;
  /** Name on their invoices when it differs from the full name. */
  billingName?: string | null;
  /**
   * Tunisian matricule fiscal, for someone who works under their own.
   * @example "1234567/A/M/000"
   */
  taxId?: string | null;
  /** Replaced as a whole; null clears it. */
  billingAddress?: AddressDto | null;
  notes?: string;
  tags?: Array<string>;
  metadata?: Record<string, any>;
}

export interface UpdateMemberDto {
  /** @example "Mohamed Ali May" */
  fullName?: string;
  /**
   * Required without a phone.
   * @example "mohamed@example.tn"
   */
  email?: string;
  /**
   * Required without an email, as for a NewPersonDto (DECISIONS #245).
   * @example "+21622123456"
   */
  phone?: string;
  /**
   * Marks the company's invoice recipient; requires companyId.
   * @default false
   */
  isBillingPerson?: boolean;
  /**
   * Marks the company's contact person; requires companyId.
   * @default false
   */
  isContactPerson?: boolean;
  segment?: MemberSegment;
  /** Name on their invoices when it differs from the full name. */
  billingName?: string | null;
  /**
   * Tunisian matricule fiscal, for someone who works under their own.
   * @example "1234567/A/M/000"
   */
  taxId?: string | null;
  /** Replaced as a whole; null clears it. */
  billingAddress?: AddressDto | null;
  notes?: string;
  tags?: Array<string>;
  metadata?: Record<string, any>;
}

/** `former`/`contact` pins the status; `auto` clears the pin. */
export type MemberStatusUpdate = "former" | "contact" | "auto";

export interface UpdateMemberStatusDto {
  /** `former`/`contact` pins the status; `auto` clears the pin. */
  status: MemberStatusUpdate;
}

export interface UpdateMemberCompanyDto {
  /**
   * Target employer company; `null` detaches into a solo member.
   * @format uuid
   */
  companyId: string | null;
}

export type PlanKind = "recurring" | "one_off";

export interface PlanCategoryDto {
  /**
   * Unique identifier
   * @format uuid
   * @example "9df3cd63-ad9a-48fb-8d48-2744da103c39"
   */
  id: string;
  /** @example "domiciliation" */
  slug: string;
  /** @example "Domiciliation" */
  name: string;
  /** @example "Registered business address services." */
  description?: string | null;
  /** @example 3 */
  sortOrder: number;
  /**
   * True only for the migration-shipped defaults; never API-writable.
   * @example true
   */
  isDefault: boolean;
  /**
   * The date of creation of the resource
   * @format date-time
   * @example "2025-05-25T10:03:33.169Z"
   */
  createdAt: string;
  /**
   * The date of the last update of the resource
   * @format date-time
   * @example "2025-05-25T10:03:33.169Z"
   */
  updatedAt: string;
}

/**
 * Unit of the time one payment covers: the billing cycle, or the life of the credits of a
 * plan sold once. Null when it has no fixed length. Worked out, never sent.
 */
export type PlanPeriodType = "half_day" | "day" | "week" | "month";

export type PlanStatus = "active" | "archived";

export type BenefitKind = "credit" | "entitlement" | "amenity";

export type BenefitRenewal = "per_cycle" | "once";

export interface PlanBenefitDto {
  /**
   * Unique identifier
   * @format uuid
   * @example "9df3cd63-ad9a-48fb-8d48-2744da103c39"
   */
  id: string;
  benefitKind: BenefitKind;
  /** @example "half_day" */
  benefitType: string;
  /** @example 20 */
  amount?: number | null;
  renewal?: BenefitRenewal | null;
  /** @example 60 */
  expiresAfterDays?: number | null;
  /** @format uuid */
  resourceTypeId?: string | null;
  /**
   * The type's name, so a caller can render "5 × room hour — Meeting Room"
   * without fetching the resource types just for this label.
   * @example "Meeting Room"
   */
  resourceTypeName?: string | null;
  /**
   * Links an amenity-kind benefit to the structured amenities table.
   * @format uuid
   */
  amenityId?: string | null;
  /** @example "Locker" */
  amenityName?: string | null;
  /** @example "locker" */
  amenityIcon?: string | null;
  config: Record<string, any>;
  /**
   * The date of creation of the resource
   * @format date-time
   * @example "2025-05-25T10:03:33.169Z"
   */
  createdAt: string;
  /**
   * The date of the last update of the resource
   * @format date-time
   * @example "2025-05-25T10:03:33.169Z"
   */
  updatedAt: string;
}

export interface ExtraDto {
  /**
   * Unique identifier
   * @format uuid
   * @example "9df3cd63-ad9a-48fb-8d48-2744da103c39"
   */
  id: string;
  /** @example "locker" */
  slug: string;
  /** @example "Locker" */
  name: string;
  description?: string | null;
  /**
   * Price excluding VAT, in dinars (30 = 30 TND).
   * @example 30
   */
  priceHt: number;
  /**
   * VAT rate as a percentage (19 = 19%, 20.5 = 20.5%).
   * @example 19
   */
  vatRate: number;
  /** @example 0 */
  deposit: number;
  /**
   * Links this extra to the shared amenity vocabulary (name + icon).
   * @format uuid
   */
  amenityId?: string | null;
  /** @example "Screen" */
  amenityName?: string | null;
  /** @example "screen" */
  amenityIcon?: string | null;
  /**
   * The date of creation of the resource
   * @format date-time
   * @example "2025-05-25T10:03:33.169Z"
   */
  createdAt: string;
  /**
   * The date of the last update of the resource
   * @format date-time
   * @example "2025-05-25T10:03:33.169Z"
   */
  updatedAt: string;
}

export type DiscountKind = "plan" | "resource_rate";

export type FreeTimeUnit = "hour" | "day" | "week" | "month";

export type DiscountStatus = "active" | "archived";

export interface PlanRefDto {
  /** @format uuid */
  id: string;
  /** @example "Full time" */
  name: string;
}

export interface ResourceRateRefDto {
  /** @format uuid */
  id: string;
  /** @example "Meeting room, 1 hour" */
  name: string;
}

export interface DiscountDto {
  /**
   * Unique identifier
   * @format uuid
   * @example "9df3cd63-ad9a-48fb-8d48-2744da103c39"
   */
  id: string;
  /** @example "Loyalty 10 %" */
  name: string;
  /** @example "10LOYALTY" */
  code: string;
  kind: DiscountKind;
  /** @example 10 */
  percentOff?: number | null;
  /** @example null */
  amountOffHt?: number | null;
  /** @example null */
  freeCount?: number | null;
  freeUnit?: FreeTimeUnit | null;
  /**
   * Bills the discount is on; null = always.
   * @example 3
   */
  durationCycles?: number | null;
  /**
   * False refuses any other discount beside it.
   * @example true
   */
  combinable: boolean;
  /** @example "2026-09-01" */
  validFrom?: string | null;
  /** @example "2026-12-31" */
  validUntil?: string | null;
  status: DiscountStatus;
  planIds: Array<string>;
  /** The plans of `planIds`, in the same order. */
  plans: Array<PlanRefDto>;
  resourceRateIds: Array<string>;
  /** The room prices of `resourceRateIds`, in the same order. */
  resourceRates: Array<ResourceRateRefDto>;
  /**
   * Targets every plan (kind=plan) or every rate (kind=resource_rate).
   * @example false
   */
  appliesToAll: boolean;
  /**
   * "Show on the website" — only kind = plan may be true.
   * @example false
   */
  isPublic: boolean;
  /**
   * The date of creation of the resource
   * @format date-time
   * @example "2025-05-25T10:03:33.169Z"
   */
  createdAt: string;
  /**
   * The date of the last update of the resource
   * @format date-time
   * @example "2025-05-25T10:03:33.169Z"
   */
  updatedAt: string;
}

export interface PlanDto {
  /**
   * Unique identifier
   * @format uuid
   * @example "9df3cd63-ad9a-48fb-8d48-2744da103c39"
   */
  id: string;
  /** @example "full_time" */
  slug: string;
  /** @example "Full time +" */
  name: string;
  /** @example "FT_PLUS" */
  code?: string | null;
  kind: PlanKind;
  /**
   * Sales grouping (website sections); null = uncategorized.
   * @format uuid
   */
  categoryId?: string | null;
  category?: PlanCategoryDto | null;
  /** @example 1 */
  cycleMonths?: number | null;
  /**
   * Unit of the time one payment covers: the billing cycle, or the life of the credits of a
   * plan sold once. Null when it has no fixed length. Worked out, never sent.
   */
  periodType: PlanPeriodType | null;
  /**
   * How many of `periodType`: 2 with month = two months; 0 without a fixed length.
   * @example 1
   */
  periodValue: number;
  /** @example 240 */
  priceHt: number;
  /**
   * VAT rate as a percentage (19 = 19%, 20.5 = 20.5%).
   * @example 19
   */
  vatRate: number;
  /** @example 0 */
  deposit: number;
  /**
   * One-time joining fee, charged once at membership creation.
   * @example 0
   */
  setupFee: number;
  /** @example 0 */
  cancellationDays: number;
  status: PlanStatus;
  hidden: boolean;
  description?: string | null;
  terms: Record<string, any>;
  benefits: Array<PlanBenefitDto>;
  extras: Array<ExtraDto>;
  /**
   * Resource-rate discounts every membership on this plan receives at booking
   * (spec §5.3). Read live: a change counts at once for everyone on the plan.
   */
  rateDiscounts: Array<DiscountDto>;
  /**
   * OfficeRnD "Active" column: memberships on this plan with no end date or
   * ending today or later. 0 for a new plan.
   * @example 4
   */
  activeMemberships: number;
  /**
   * The date of creation of the resource
   * @format date-time
   * @example "2025-05-25T10:03:33.169Z"
   */
  createdAt: string;
  /**
   * The date of the last update of the resource
   * @format date-time
   * @example "2025-05-25T10:03:33.169Z"
   */
  updatedAt: string;
}

export interface CreatePlanBenefitDto {
  benefitKind: BenefitKind;
  /**
   * credit: half_day | room_hour | coin; entitlement: access_business_hours |
   * access_24_7 | domiciliation | dedicated_desk; amenity: the slug of the amenity.
   * @example "half_day"
   */
  benefitType: string;
  /**
   * Required for credits, forbidden otherwise.
   * @example 20
   */
  amount?: number;
  /** Required for credits, forbidden otherwise. */
  renewal?: BenefitRenewal;
  /** @example 60 */
  expiresAfterDays?: number;
  /**
   * Only allowed on room_hour credits.
   * @format uuid
   */
  resourceTypeId?: string;
  /**
   * Only allowed on amenity benefits; must reference an existing amenity.
   * @format uuid
   */
  amenityId?: string;
  config?: Record<string, any>;
}

export interface CreatePlanDto {
  /**
   * Stable machine identifier (snake_case), made from the name when left out. Fixed once
   * created: a PATCH with another one is a 409 `slug_is_fixed`.
   * @example "full_time"
   */
  slug?: string;
  /** @example "Full time +" */
  name: string;
  /** @example "FT_PLUS" */
  code?: string;
  kind: PlanKind;
  /**
   * Sales grouping (website sections). Send null on PATCH to clear.
   * @format uuid
   */
  categoryId?: string | null;
  /**
   * Required for recurring plans, forbidden for one-off plans.
   * @example 1
   */
  cycleMonths?: number;
  /**
   * Price excluding VAT, in dinars (240 = 240 TND).
   * @example 240
   */
  priceHt: number;
  /**
   * VAT rate as a percentage (20.5 = 20.5%). Defaults to the rate in the business settings.
   * @example 19
   */
  vatRate?: number;
  /** @default 0 */
  deposit?: number;
  /**
   * One-time joining fee, charged once at membership creation.
   * @default 0
   */
  setupFee?: number;
  /** @default 0 */
  cancellationDays?: number;
  /** @default false */
  hidden?: boolean;
  description?: string;
  terms?: Record<string, any>;
  benefits?: Array<CreatePlanBenefitDto>;
  /**
   * Extras (add-ons) offered with this plan. Full-replace semantics on
   * update, like benefits.
   */
  extraIds?: Array<string>;
  /**
   * Rate discounts for every membership on this plan; full replace, not contractual.
   * 404 discount_not_found; 422 discount_not_rate_kind unless an active resource_rate one, discount_not_eligible for free time.
   */
  rateDiscountIds?: Array<string>;
}

export interface UpdatePlanDto {
  /**
   * Stable machine identifier (snake_case), made from the name when left out. Fixed once
   * created: a PATCH with another one is a 409 `slug_is_fixed`.
   * @example "full_time"
   */
  slug?: string;
  /** @example "Full time +" */
  name?: string;
  /** @example "FT_PLUS" */
  code?: string;
  kind?: PlanKind;
  /**
   * Sales grouping (website sections). Send null on PATCH to clear.
   * @format uuid
   */
  categoryId?: string | null;
  /**
   * Required for recurring plans, forbidden for one-off plans.
   * @example 1
   */
  cycleMonths?: number;
  /**
   * Price excluding VAT, in dinars (240 = 240 TND).
   * @example 240
   */
  priceHt?: number;
  /**
   * VAT rate as a percentage (20.5 = 20.5%). Defaults to the rate in the business settings.
   * @example 19
   */
  vatRate?: number;
  /** @default 0 */
  deposit?: number;
  /**
   * One-time joining fee, charged once at membership creation.
   * @default 0
   */
  setupFee?: number;
  /** @default 0 */
  cancellationDays?: number;
  /** @default false */
  hidden?: boolean;
  description?: string;
  terms?: Record<string, any>;
  benefits?: Array<CreatePlanBenefitDto>;
  /**
   * Extras (add-ons) offered with this plan. Full-replace semantics on
   * update, like benefits.
   */
  extraIds?: Array<string>;
  /**
   * Rate discounts for every membership on this plan; full replace, not contractual.
   * 404 discount_not_found; 422 discount_not_rate_kind unless an active resource_rate one, discount_not_eligible for free time.
   */
  rateDiscountIds?: Array<string>;
}

export interface CategoryPlanDto {
  /** @format uuid */
  id: string;
  /** @example "Orbit" */
  name: string;
  /**
   * Not on the website, and only admins see it.
   * @example false
   */
  hidden: boolean;
}

export interface PlanCategoryListItemDto {
  /**
   * Unique identifier
   * @format uuid
   * @example "9df3cd63-ad9a-48fb-8d48-2744da103c39"
   */
  id: string;
  /** @example "domiciliation" */
  slug: string;
  /** @example "Domiciliation" */
  name: string;
  /** @example "Registered business address services." */
  description?: string | null;
  /** @example 3 */
  sortOrder: number;
  /**
   * True only for the migration-shipped defaults; never API-writable.
   * @example true
   */
  isDefault: boolean;
  /** The active plans of the category that the caller may see, oldest first. */
  plansOnSale: Array<CategoryPlanDto>;
  /**
   * The date of creation of the resource
   * @format date-time
   * @example "2025-05-25T10:03:33.169Z"
   */
  createdAt: string;
  /**
   * The date of the last update of the resource
   * @format date-time
   * @example "2025-05-25T10:03:33.169Z"
   */
  updatedAt: string;
}

export interface CreatePlanCategoryDto {
  /**
   * Stable machine identifier (snake_case); a PATCH with another one is 409 `slug_is_fixed`.
   * @example "domiciliation"
   */
  slug: string;
  /** @example "Domiciliation" */
  name: string;
  /** @example "Registered business address services." */
  description?: string;
  /**
   * Ascending display order for the website sections.
   * @default 0
   */
  sortOrder?: number;
}

export interface UpdatePlanCategoryDto {
  /**
   * Stable machine identifier (snake_case); a PATCH with another one is 409 `slug_is_fixed`.
   * @example "domiciliation"
   */
  slug?: string;
  /** @example "Domiciliation" */
  name?: string;
  /** @example "Registered business address services." */
  description?: string;
  /**
   * Ascending display order for the website sections.
   * @default 0
   */
  sortOrder?: number;
}

export type BookingMode = "hourly" | "daily" | "none";

export interface ResourceTypeDto {
  /**
   * Unique identifier
   * @format uuid
   * @example "9df3cd63-ad9a-48fb-8d48-2744da103c39"
   */
  id: string;
  /** @example "meeting_room" */
  slug: string;
  /** @example "Meeting Room" */
  name: string;
  /**
   * Name of the drawing shown for the type, as on amenities.
   * @example "presentation"
   */
  icon?: string | null;
  bookingMode: BookingMode;
  /** @example false */
  canAssign: boolean;
  /**
   * Whether resources of this type can be booked.
   * @example true
   */
  canBook: boolean;
  /**
   * True for pre-defined types; custom types are always false.
   * @example false
   */
  isDefault: boolean;
  /**
   * The date of creation of the resource
   * @format date-time
   * @example "2025-05-25T10:03:33.169Z"
   */
  createdAt: string;
  /**
   * The date of the last update of the resource
   * @format date-time
   * @example "2025-05-25T10:03:33.169Z"
   */
  updatedAt: string;
}

export interface CreateResourceTypeDto {
  /**
   * Stable machine identifier (snake_case); a PATCH with another one is 409 `slug_is_fixed`.
   * @example "meeting_room"
   */
  slug: string;
  /** @example "Meeting Room" */
  name: string;
  /**
   * Name of the drawing shown for the type; null takes it off.
   * @example "presentation"
   */
  icon?: string | null;
  bookingMode: BookingMode;
  /** @default false */
  canAssign?: boolean;
  /** Defaults to true whenever bookingMode is not `none`. */
  canBook?: boolean;
}

export interface UpdateResourceTypeDto {
  /**
   * Stable machine identifier (snake_case); a PATCH with another one is 409 `slug_is_fixed`.
   * @example "meeting_room"
   */
  slug?: string;
  /** @example "Meeting Room" */
  name?: string;
  /**
   * Name of the drawing shown for the type; null takes it off.
   * @example "presentation"
   */
  icon?: string | null;
  bookingMode?: BookingMode;
  /** @default false */
  canAssign?: boolean;
  /** Defaults to true whenever bookingMode is not `none`. */
  canBook?: boolean;
}

export interface ResourcePlanDto {
  /** @format uuid */
  id: string;
  /** @example "Private Office" */
  name: string;
  /**
   * Excluding VAT, in dinars.
   * @example 900
   */
  priceHt: number;
  /** @example 19 */
  vatRate: number;
  /**
   * Null = paid once.
   * @example 1
   */
  cycleMonths: number | null;
  /**
   * Unit of the time one payment covers: the billing cycle, or the life of the credits of a
   * plan sold once. Null when it has no fixed length. Worked out, never sent.
   */
  periodType: PlanPeriodType | null;
  /**
   * How many of `periodType`: 2 with month = two months; 0 without a fixed length.
   * @example 1
   */
  periodValue: number;
  status: PlanStatus;
  hidden: boolean;
  /** It promises a desk of one's own, so a desk sold only by such plans is not a shared one. */
  ownDesk: boolean;
}

export type ResourceAssignmentState = "current" | "upcoming" | "ended";

export interface ResourceHolderCompanyDto {
  /** @format uuid */
  id: string;
  /** @example "Hyperspace SARL" */
  name: string;
}

export interface ResourceHolderMemberDto {
  /** @format uuid */
  id: string;
  /** @example "Dali May" */
  fullName: string;
}

export interface ResourceHolderDto {
  /** @format uuid */
  id: string;
  /**
   * The membership's own name, else that of the plan it was sold as.
   * @example "Private Office"
   */
  name: string;
  company: ResourceHolderCompanyDto | null;
  member: ResourceHolderMemberDto | null;
}

export interface ResourceAssignmentDto {
  /** @format uuid */
  id: string;
  /**
   * The resource itself, or its parent when the whole parent was given out.
   * @format uuid
   */
  resourceId: string;
  state: ResourceAssignmentState;
  /**
   * @format date
   * @example "2026-08-01"
   */
  startsAt: string;
  /**
   * The first day without the resource; null = no end.
   * @format date
   * @example "2026-12-01"
   */
  endsAt?: string | null;
  notes?: string | null;
  membership: ResourceHolderDto;
}

export interface ResourceHeldDto {
  /** @format uuid */
  id: string;
  /**
   * The resource itself, or its parent when the whole parent is taken.
   * @format uuid
   */
  resourceId: string;
  /**
   * @format date
   * @example "2027-01-11"
   */
  startsAt: string;
  /**
   * The first day without it; null = no end known.
   * @format date
   * @example "2027-01-14"
   */
  endsAt: string | null;
  /** @example "Event partner" */
  reason: string;
}

export type BookingStatus = "pending" | "confirmed" | "cancelled" | "no_show";

export interface ResourceTodayBookingDto {
  /** @format uuid */
  id: string;
  /** @format date-time */
  startsAt: string;
  /** @format date-time */
  endsAt: string;
  status: BookingStatus;
  title: string | null;
  /** @example "Amel Ben Ali" */
  customerName: string | null;
}

export interface ResourceTodayBlockDto {
  /** @format uuid */
  id: string;
  /** @format date-time */
  startsAt: string;
  /** @format date-time */
  endsAt: string;
  /** @example "New carpet" */
  reason: string;
}

export interface ResourceTodayDto {
  /**
   * The day it is at the location.
   * @format date
   * @example "2026-08-24"
   */
  date: string;
  /**
   * IANA zone the windows are in; draw the day in it, not in the browser's.
   * @example "Africa/Tunis"
   */
  timezone: string;
  /** The hours it can be booked today; empty = closed. */
  windows: Array<TimeWindowDto>;
  /** The earliest first, with their real times even when they began yesterday. */
  bookings: Array<ResourceTodayBookingDto>;
  blocks: Array<ResourceTodayBlockDto>;
}

export type ResourceStatus = "available" | "reserved" | "partially_occupied" | "occupied" | "unavailable";

export interface ResourceRelativeDto {
  /** @format uuid */
  id: string;
  /** @example "Office 1, desk 2" */
  name: string;
  /** @format uuid */
  resourceTypeId: string;
  /** @example "Office Desk" */
  typeName: string;
  /** @example "office_desk" */
  typeSlug: string;
  /**
   * Name of the drawing of its type; null when it has none.
   * @example "armchair"
   */
  typeIcon: string | null;
  /** @example 1 */
  capacity: number;
  status: ResourceStatus;
  active: boolean;
  hidden: boolean;
}

export interface AvailabilityPeriodDto {
  /**
   * When availability begins.
   * @format date-time
   * @example "2026-01-01T00:00:00.000Z"
   */
  startDate: string;
  /**
   * When availability ends (exclusive); null = indefinite.
   * @format date-time
   * @example "2026-06-30T23:00:00.000Z"
   */
  endDate?: string | null;
}

export interface AmenityDto {
  /**
   * Unique identifier
   * @format uuid
   * @example "9df3cd63-ad9a-48fb-8d48-2744da103c39"
   */
  id: string;
  /** @example "projector" */
  slug: string;
  /** @example "Projector" */
  name: string;
  /** @example "projector" */
  icon?: string | null;
  /**
   * The date of creation of the resource
   * @format date-time
   * @example "2025-05-25T10:03:33.169Z"
   */
  createdAt: string;
  /**
   * The date of the last update of the resource
   * @format date-time
   * @example "2025-05-25T10:03:33.169Z"
   */
  updatedAt: string;
}

export type RateIntervalType = "once" | "hour" | "half_day" | "day" | "week" | "month";

export interface ResourceRateDto {
  /**
   * Unique identifier
   * @format uuid
   * @example "9df3cd63-ad9a-48fb-8d48-2744da103c39"
   */
  id: string;
  /** @example "Meeting Room — hourly" */
  name: string;
  /**
   * Unique short code — the line-item code on invoice exports.
   * @example "ROOM-H"
   */
  code?: string | null;
  description?: string | null;
  /**
   * The rate attaches only to resources of this type.
   * @format uuid
   */
  resourceTypeId: string;
  intervalType: RateIntervalType;
  /**
   * Weekend variant (Sat/Sun): overrides the standard rate of the same interval.
   * @example false
   */
  isWeekendRate: boolean;
  /**
   * Price of the option excluding VAT, in dinars (20.5 = 20.5 TND):
   * per unit for hour/day/week/month, flat for once/half_day.
   * @example 20.5
   */
  priceHt: number;
  /**
   * VAT rate as a percentage (19 = 19%, 20.5 = 20.5%).
   * @example 19
   */
  vatRate: number;
  extras: Array<ExtraDto>;
  /**
   * The date of creation of the resource
   * @format date-time
   * @example "2025-05-25T10:03:33.169Z"
   */
  createdAt: string;
  /**
   * The date of the last update of the resource
   * @format date-time
   * @example "2025-05-25T10:03:33.169Z"
   */
  updatedAt: string;
}

export interface ResourceDto {
  /**
   * Unique identifier
   * @format uuid
   * @example "9df3cd63-ad9a-48fb-8d48-2744da103c39"
   */
  id: string;
  /** @format uuid */
  locationId: string;
  /** @format uuid */
  resourceTypeId: string;
  /**
   * The type itself, so a caller can tell a bookable space from an
   * assignable one without fetching every resource type alongside.
   */
  resourceType?: ResourceTypeDto;
  /** @format uuid */
  parentId?: string | null;
  /**
   * Plans this resource is sold under (dedicated desks, private
   * offices, hot-desk pools); empty for bookable/structural resources.
   */
  targetPlanIds: Array<string>;
  /**
   * The same plans, the cheapest first. Like GET /plans, only admins see the
   * hidden and archived ones, so this can be shorter than `targetPlanIds`.
   */
  plans: Array<ResourcePlanDto>;
  /**
   * Who has it now and next, by start, then on a single read the last three that
   * ended. Reads by staff and admins only: left out for everyone else.
   */
  assignments?: Array<ResourceAssignmentDto>;
  /** When staff marked it as taken, now and next, by start. Left out like `assignments`. */
  holds?: Array<ResourceHeldDto>;
  /**
   * Today's hours and bookings, for what is booked by time and in use. It names
   * customers, so like `assignments` it is left out for everyone but staff.
   */
  today?: ResourceTodayDto;
  /** What it is inside of. On a single read only; null too when it is hidden from the caller. */
  parent?: ResourceRelativeDto | null;
  /** What is directly inside it, by name. On a single read only. */
  children?: Array<ResourceRelativeDto>;
  /** @example "meeting_room" */
  slug: string;
  /** @example "Meeting Room" */
  name: string;
  description?: string | null;
  /**
   * Card photo for the public website catalog. Server-managed via
   * PUT /resources/:id/image — never accepted as a plain string.
   * @example "https://cdn.hscowork.tn/spaces/office-1.jpg"
   */
  imageUrl?: string | null;
  /** @example 8 */
  capacity: number;
  bookingTimes?: WeeklyOpeningHoursDto | null;
  minDurationMin?: number | null;
  maxDurationMin?: number | null;
  /**
   * Minutes kept free between two bookings; null is none. Staff may book inside it.
   * @example 30
   */
  bookingGapMin?: number | null;
  /**
   * Hours ahead that members and visitors must book; null is no limit.
   * @example 2
   */
  minNoticeHours?: number | null;
  /**
   * Days ahead that members and visitors may book; null is no limit.
   * @example 60
   */
  maxAdvanceDays?: number | null;
  /** @example 24 */
  cancellationHours: number;
  /**
   * Periods during which the resource is available for booking or
   * assignment; empty = always available.
   */
  availability: Array<AvailabilityPeriodDto>;
  hidden: boolean;
  active: boolean;
  /**
   * Derived at read time (never stored): the resource's own occupancy
   * combined with its parent chain and, for parents, its children.
   */
  status: ResourceStatus;
  amenities: Array<AmenityDto>;
  /** Attached price options — at most one per (interval, weekend) slot. */
  rates: Array<ResourceRateDto>;
  /**
   * The date of creation of the resource
   * @format date-time
   * @example "2025-05-25T10:03:33.169Z"
   */
  createdAt: string;
  /**
   * The date of the last update of the resource
   * @format date-time
   * @example "2025-05-25T10:03:33.169Z"
   */
  updatedAt: string;
}

export interface ListCountDto {
  /**
   * The tab: a status, or a name such as `overdue` that the endpoint documents.
   * @example "sent"
   */
  key: string;
  /** @example 3 */
  count: number;
}

export interface ResourceTypeCountsDto {
  /**
   * All rows; not the sum of `counts`, as a row may be under two tabs.
   * @example 42
   */
  total: number;
  /** Every tab, always, also with 0. */
  counts: Array<ListCountDto>;
  /** @format uuid */
  resourceTypeId: string;
}

export interface ResourceCountsDto {
  /**
   * All rows; not the sum of `counts`, as a row may be under two tabs.
   * @example 42
   */
  total: number;
  /** Every tab, always, also with 0. */
  counts: Array<ListCountDto>;
  /** The same counts for each room type; a type without rooms is left out. */
  byType: Array<ResourceTypeCountsDto>;
}

export interface ResourceStatusDto {
  /**
   * Overall status: for children this reflects the parent chain, for
   * parents it includes the children's occupancy.
   */
  status: ResourceStatus;
  /** Status from the resource's own window and assignments only. */
  ownStatus: ResourceStatus;
}

export interface CreateResourceDto {
  /**
   * Minutes kept free between two bookings by the hour; null is none. Staff may book inside it.
   * @example 30
   */
  bookingGapMin?: number | null;
  /**
   * Hours ahead that members and visitors must book; null is no limit.
   * @example 2
   */
  minNoticeHours?: number | null;
  /**
   * Days ahead that members and visitors may book; null is no limit.
   * @example 60
   */
  maxAdvanceDays?: number | null;
  /** @format uuid */
  locationId: string;
  /** @format uuid */
  resourceTypeId: string;
  /**
   * The resource around this one (a desk inside an office); null takes it out.
   * 422 resource_parent_invalid when it would end up inside itself.
   * @format uuid
   */
  parentId?: string | null;
  /**
   * Those directly inside this one. Unknown: 404 reference_not_found, a loop: 422
   * resource_parent_invalid, one inside another resource: 422 resource_child_taken.
   */
  childIds?: Array<string>;
  /**
   * Plans this resource is sold under, any kind; full replace. Unknown: 404
   * reference_not_found, archived: 422 target_plan_invalid. Drives the public catalog.
   */
  targetPlanIds?: Array<string>;
  /**
   * Rates of this resource's exact type, at most one per (interval, weekend) slot;
   * full replace. Unknown: 404 reference_not_found, misfit: 422 rate_attachment_invalid.
   */
  rateIds?: Array<string>;
  /**
   * Stable machine identifier (snake_case), made from the name when left out. Fixed once
   * created: a PATCH with another one is a 409 `slug_is_fixed`.
   * @example "meeting_room"
   */
  slug?: string;
  /** @example "Meeting Room" */
  name: string;
  description?: string;
  /** @example 8 */
  capacity: number;
  /** Bookable windows; omit for anytime within opening hours. */
  bookingTimes?: WeeklyOpeningHoursDto;
  /**
   * The shortest one booking may be, in minutes; null is no limit.
   * @example 60
   */
  minDurationMin?: number | null;
  /**
   * The longest one booking may be, in minutes; null is no limit.
   * @example 480
   */
  maxDurationMin?: number | null;
  /**
   * @default 0
   * @example 24
   */
  cancellationHours?: number;
  /**
   * Periods that never overlap and end after they start (422 availability_periods_invalid);
   * outside them `unavailable`. `[]` (or none on create) = always available; full replace.
   */
  availability?: Array<AvailabilityPeriodDto>;
  /** @default false */
  hidden?: boolean;
  /** @default true */
  active?: boolean;
  /** Amenity ids to attach; full-replace semantics on update. */
  amenityIds?: Array<string>;
}

export interface UpdateResourceDto {
  /**
   * Minutes kept free between two bookings by the hour; null is none. Staff may book inside it.
   * @example 30
   */
  bookingGapMin?: number | null;
  /**
   * Hours ahead that members and visitors must book; null is no limit.
   * @example 2
   */
  minNoticeHours?: number | null;
  /**
   * Days ahead that members and visitors may book; null is no limit.
   * @example 60
   */
  maxAdvanceDays?: number | null;
  /** @format uuid */
  locationId?: string;
  /** @format uuid */
  resourceTypeId?: string;
  /**
   * The resource around this one (a desk inside an office); null takes it out.
   * 422 resource_parent_invalid when it would end up inside itself.
   * @format uuid
   */
  parentId?: string | null;
  /**
   * Plans this resource is sold under, any kind; full replace. Unknown: 404
   * reference_not_found, archived: 422 target_plan_invalid. Drives the public catalog.
   */
  targetPlanIds?: Array<string>;
  /**
   * Rates of this resource's exact type, at most one per (interval, weekend) slot;
   * full replace. Unknown: 404 reference_not_found, misfit: 422 rate_attachment_invalid.
   */
  rateIds?: Array<string>;
  /**
   * Stable machine identifier (snake_case), made from the name when left out. Fixed once
   * created: a PATCH with another one is a 409 `slug_is_fixed`.
   * @example "meeting_room"
   */
  slug?: string;
  /** @example "Meeting Room" */
  name?: string;
  description?: string;
  /** @example 8 */
  capacity?: number;
  /** Bookable windows; omit for anytime within opening hours. */
  bookingTimes?: WeeklyOpeningHoursDto;
  /**
   * The shortest one booking may be, in minutes; null is no limit.
   * @example 60
   */
  minDurationMin?: number | null;
  /**
   * The longest one booking may be, in minutes; null is no limit.
   * @example 480
   */
  maxDurationMin?: number | null;
  /**
   * @default 0
   * @example 24
   */
  cancellationHours?: number;
  /**
   * Periods that never overlap and end after they start (422 availability_periods_invalid);
   * outside them `unavailable`. `[]` (or none on create) = always available; full replace.
   */
  availability?: Array<AvailabilityPeriodDto>;
  /** @default false */
  hidden?: boolean;
  /** @default true */
  active?: boolean;
  /** Amenity ids to attach; full-replace semantics on update. */
  amenityIds?: Array<string>;
  /** Those to put inside this one, next to what is there; refused as `childIds` on create. */
  addChildIds?: Array<string>;
  /** Those to take out of this one; any that is not inside it is left alone. */
  removeChildIds?: Array<string>;
}

export interface FileDto {
  /**
   * The file to upload
   * @format binary
   */
  file: File;
}

export interface CreateResourceRateDto {
  /** @example "Meeting Room — hourly" */
  name: string;
  /**
   * Unique short code — becomes the line-item code on invoice exports.
   * @example "ROOM-H"
   */
  code?: string;
  description?: string;
  /**
   * Resource type the rate belongs to; its booking mode gates the interval.
   * @format uuid
   */
  resourceTypeId: string;
  intervalType: RateIntervalType;
  /**
   * Weekend variant; only hour/half_day/day intervals accept it.
   * @default false
   */
  isWeekendRate?: boolean;
  /**
   * Price of the option excluding VAT, in dinars (TND).
   * @example 20.5
   */
  priceHt: number;
  /**
   * VAT rate as a percentage. Defaults to the rate in the business settings.
   * @example 19
   */
  vatRate?: number;
  /**
   * Extras (add-ons) offered with this rate. Full-replace semantics on
   * update, like amenityIds/rateIds elsewhere in the catalog.
   */
  extraIds?: Array<string>;
}

export interface UpdateResourceRateDto {
  /** @example "Meeting Room — hourly" */
  name?: string;
  /**
   * Unique short code — becomes the line-item code on invoice exports.
   * @example "ROOM-H"
   */
  code?: string;
  description?: string;
  /**
   * Price of the option excluding VAT, in dinars (TND).
   * @example 20.5
   */
  priceHt?: number;
  /**
   * VAT rate as a percentage. Defaults to the rate in the business settings.
   * @example 19
   */
  vatRate?: number;
  /**
   * Extras (add-ons) offered with this rate. Full-replace semantics on
   * update, like amenityIds/rateIds elsewhere in the catalog.
   */
  extraIds?: Array<string>;
}

export interface CreateAmenityDto {
  /**
   * Stable machine identifier (snake_case); a PATCH with another one is 409 `slug_is_fixed`.
   * @example "projector"
   */
  slug: string;
  /** @example "Projector" */
  name: string;
  /** @example "projector" */
  icon?: string;
}

export interface UpdateAmenityDto {
  /**
   * Stable machine identifier (snake_case); a PATCH with another one is 409 `slug_is_fixed`.
   * @example "projector"
   */
  slug?: string;
  /** @example "Projector" */
  name?: string;
  /** @example "projector" */
  icon?: string;
}

export interface CreateExtraDto {
  /**
   * Stable machine identifier (snake_case), made from the name when left out. Fixed once
   * created: a PATCH with another one is a 409 `slug_is_fixed`.
   * @example "locker"
   */
  slug?: string;
  /** @example "Locker" */
  name: string;
  description?: string;
  /**
   * Price excluding VAT, in dinars (30 = 30 TND).
   * @example 30
   */
  priceHt: number;
  /**
   * VAT rate as a percentage (20.5 = 20.5%). Defaults to the rate in the business settings.
   * @example 19
   */
  vatRate?: number;
  /** @default 0 */
  deposit?: number;
  /**
   * Optional link to the shared amenity vocabulary (name + icon). On update,
   * omit it to keep the existing link or send `null` to clear it.
   * @format uuid
   */
  amenityId?: string | null;
}

export interface UpdateExtraDto {
  /**
   * Stable machine identifier (snake_case), made from the name when left out. Fixed once
   * created: a PATCH with another one is a 409 `slug_is_fixed`.
   * @example "locker"
   */
  slug?: string;
  /** @example "Locker" */
  name?: string;
  description?: string;
  /**
   * Price excluding VAT, in dinars (30 = 30 TND).
   * @example 30
   */
  priceHt?: number;
  /**
   * VAT rate as a percentage (20.5 = 20.5%). Defaults to the rate in the business settings.
   * @example 19
   */
  vatRate?: number;
  /** @default 0 */
  deposit?: number;
  /**
   * Optional link to the shared amenity vocabulary (name + icon). On update,
   * omit it to keep the existing link or send `null` to clear it.
   * @format uuid
   */
  amenityId?: string | null;
}

export interface CreateDiscountDto {
  /** @example "Loyalty 10 %" */
  name: string;
  /**
   * Unique among non-archived discounts, case-insensitive. Shown on invoices and typed by visitors as a discount code.
   * @example "10LOYALTY"
   */
  code: string;
  kind: DiscountKind;
  /** @example 10 */
  percentOff?: number;
  /** @example 15 */
  amountOffHt?: number;
  /**
   * Free time instead of percentOff/amountOffHt, with freeUnit. For a room, only through a voucher or chosen on one booking.
   * @min 1
   * @max 366
   * @example 1
   */
  freeCount?: number;
  /** Set with freeCount; a plan takes day, week or month, a room hour or day (422 discount_free_time_invalid). */
  freeUnit?: FreeTimeUnit;
  /**
   * Bills a plan discount is on, omitted = always; not with free time (422 discount_duration_invalid).
   * @min 1
   * @max 120
   * @example 3
   */
  durationCycles?: number;
  /**
   * False refuses any other discount beside it; default true.
   * @default true
   * @example true
   */
  combinable?: boolean;
  /**
   * Any kind may be time-boxed.
   * @example "2026-09-01"
   */
  validFrom?: string;
  /** @example "2026-12-31" */
  validUntil?: string;
  planIds?: Array<string>;
  resourceRateIds?: Array<string>;
  /**
   * Targets every plan (kind=plan) or every resource rate (kind=resource_rate)
   * without a list; a kind needs its own list or this flag (422 discount_targets_invalid).
   * @example false
   */
  appliesToAll?: boolean;
  /**
   * "Show on the website": a marketing offer on the landing/pricing pages and the
   * public booking page. Only kind = plan may be public (422 discount_targets_invalid).
   * @default false
   * @example false
   */
  isPublic?: boolean;
}

export interface UpdateDiscountDto {
  /** @example "Loyalty 10 %" */
  name?: string;
  /**
   * Unique among non-archived discounts, case-insensitive. Shown on invoices and typed by visitors as a discount code.
   * @example "10LOYALTY"
   */
  code?: string;
  /**
   * False refuses any other discount beside it; default true.
   * @default true
   * @example true
   */
  combinable?: boolean;
  planIds?: Array<string>;
  resourceRateIds?: Array<string>;
  /**
   * Targets every plan (kind=plan) or every resource rate (kind=resource_rate)
   * without a list; a kind needs its own list or this flag (422 discount_targets_invalid).
   * @example false
   */
  appliesToAll?: boolean;
  /**
   * "Show on the website": a marketing offer on the landing/pricing pages and the
   * public booking page. Only kind = plan may be public (422 discount_targets_invalid).
   * @default false
   * @example false
   */
  isPublic?: boolean;
  /** @example 10 */
  percentOff?: number | null;
  /** @example 15 */
  amountOffHt?: number | null;
  /** @example 1 */
  freeCount?: number | null;
  freeUnit?: FreeTimeUnit | null;
  /**
   * null = the discount lasts always.
   * @example 3
   */
  durationCycles?: number | null;
  /** @example "2026-09-01" */
  validFrom?: string | null;
  /** @example "2026-12-31" */
  validUntil?: string | null;
}

export type VoucherState = "open" | "used" | "expired" | "cancelled";

export interface DiscountScopeDto {
  /** @example false */
  all: boolean;
  /** Plan ids, or room price ids for a `resource_rate` discount. */
  ids: Array<string>;
}

export interface VoucherMemberDto {
  /** @format uuid */
  id: string;
  /** @example "Sami Ben Ali" */
  name: string;
}

export interface VoucherDto {
  /**
   * Unique identifier
   * @format uuid
   * @example "9df3cd63-ad9a-48fb-8d48-2744da103c39"
   */
  id: string;
  /**
   * As people read it; capitals, spaces and the dash do not matter when it is typed.
   * @example "K7PM-4XQ2"
   */
  code: string;
  state: VoucherState;
  /**
   * The discount it was copied from; null when that is gone.
   * @format uuid
   */
  discountId: string | null;
  /** @example "1FREEWEEK" */
  discountCode: string;
  /** @example "1 free week" */
  discountName: string;
  kind: DiscountKind;
  /** @example null */
  percentOff: number | null;
  /** @example null */
  amountOffHt: number | null;
  /**
   * Free time instead of a percentage or an amount, with `freeUnit`.
   * @example 1
   */
  freeCount: number | null;
  freeUnit: FreeTimeUnit | null;
  /**
   * Bills it is on once used; null = always.
   * @example null
   */
  durationCycles: number | null;
  /**
   * False when no other membership discount may be beside it.
   * @example true
   */
  combinable: boolean;
  scope: DiscountScopeDto;
  /** The person it was given to, a record only: whoever has the code can use it. */
  member: VoucherMemberDto | null;
  /** @example "Sara's friend" */
  holderName: string | null;
  /**
   * Last day it can be used, in Tunis time; null = none.
   * @example "2027-03-31"
   */
  validUntil: string | null;
  note: string | null;
  /**
   * The email of the user who made it: users have no other name. Null when unknown.
   * @example "staff@hscowork.com"
   */
  createdByName: string | null;
  /** @format date-time */
  usedAt: string | null;
  /**
   * The membership it was used on.
   * @format uuid
   */
  membershipId: string | null;
  /**
   * The booking it was used on.
   * @format uuid
   */
  bookingId: string | null;
  /** @format date-time */
  cancelledAt: string | null;
  /**
   * The date of creation of the resource
   * @format date-time
   * @example "2025-05-25T10:03:33.169Z"
   */
  createdAt: string;
  /**
   * The date of the last update of the resource
   * @format date-time
   * @example "2025-05-25T10:03:33.169Z"
   */
  updatedAt: string;
}

export interface CreateVouchersDto {
  /**
   * An active discount in its dates, else 422 discount_not_eligible. Its terms are copied now.
   * @format uuid
   */
  discountId: string;
  /**
   * How many vouchers to make, each with its own code.
   * @min 1
   * @max 100
   * @default 1
   * @example 1
   */
  count?: number;
  /** @format uuid */
  memberId?: string | null;
  /**
   * Who it is given to, when that is nobody on record.
   * @example "Sara's friend"
   */
  holderName?: string | null;
  /**
   * Left out = the discount's last day, else 3 months from today; null = no last day. Not before today.
   * @format date
   * @example "2027-03-31"
   */
  validUntil?: string | null;
  note?: string | null;
}

export type DiscountCodeType = "discount" | "voucher" | "unknown";

/** Why it cannot be used; null when it can, or when nothing has the code. */
export type DiscountCodeReason = "used" | "expired" | "cancelled" | "archived" | "not_started" | "ended";

export interface DiscountCodeDto {
  type: DiscountCodeType;
  /**
   * If it can be used today. What it counts for is checked when it is used.
   * @example true
   */
  usable: boolean;
  /** Why it cannot be used; null when it can, or when nothing has the code. */
  reason: DiscountCodeReason | null;
  /** Only for type `discount`. */
  discount: DiscountDto | null;
  /** Only for type `voucher`. */
  voucher: VoucherDto | null;
}

export interface PersonRefDto {
  /** @format uuid */
  id: string;
  /** @example "Dali May" */
  fullName: string;
  /**
   * The name on invoices when it is another one.
   * @example null
   */
  billingName: string | null;
  /** @example "dali@example.tn" */
  email: string | null;
  /** @example "+21622123456" */
  phone: string | null;
}

export type ChargeKind = "plan_fee" | "booking" | "store" | "one_off" | "deposit" | "setup_fee" | "discount";

/**
 * The kind of document this line has to go on, because it takes back a sale made on one;
 * null when both will do. The other kind is refused with 422 `refund_document_mismatch`.
 */
export type InvoiceKind = "invoice" | "ticket";

export interface ChargeDto {
  /**
   * Unique identifier
   * @format uuid
   * @example "9df3cd63-ad9a-48fb-8d48-2744da103c39"
   */
  id: string;
  /** @format uuid */
  memberId?: string | null;
  /** @format uuid */
  companyId?: string | null;
  /**
   * The member, name resolved server-side (#85); null on a company's charge.
   * `fullName` is blank rather than absent when the relation was not joined.
   */
  member?: PersonRefDto | null;
  company?: CompanyRefDto | null;
  /** @format uuid */
  membershipId?: string | null;
  /** @format uuid */
  bookingId?: string | null;
  /**
   * Soft reference to the one-off plan this fee was derived from, if any.
   * @format uuid
   */
  planId?: string | null;
  kind: ChargeKind;
  /** @example "Part time — cycle 1 (2026-07-12)" */
  description: string;
  /** @example 120 */
  amountHt: number;
  /**
   * VAT rate as a percentage (19 = 19%, 20.5 = 20.5%).
   * @example 19
   */
  vatRate: number;
  /**
   * Per-line VAT (derived, HT × rate / 100 rounded to 3 decimals).
   * @example 22.8
   */
  vat: number;
  accountingCode?: string | null;
  /**
   * The discount code behind a `discount` line, also set on the fee line it reduced; null on
   * every other row. GET /charges?discountCode= returns the rows of every discount that held it.
   * @example "LAUNCH20"
   */
  discountCode?: string | null;
  /** @format uuid */
  invoiceId?: string | null;
  /**
   * The kind of document this line has to go on, because it takes back a sale made on one;
   * null when both will do. The other kind is refused with 422 `refund_document_mismatch`.
   */
  reversesKind: InvoiceKind | null;
  /**
   * Added by hand and on no issued document: PATCH and DELETE /charges/:id take it.
   * @example false
   */
  editable: boolean;
  /**
   * The date of creation of the resource
   * @format date-time
   * @example "2025-05-25T10:03:33.169Z"
   */
  createdAt: string;
  /**
   * The date of the last update of the resource
   * @format date-time
   * @example "2025-05-25T10:03:33.169Z"
   */
  updatedAt: string;
}

export interface ListCountsDto {
  /**
   * All rows; not the sum of `counts`, as a row may be under two tabs.
   * @example 42
   */
  total: number;
  /** Every tab, always, also with 0. */
  counts: Array<ListCountDto>;
}

export interface ChargeStatsDto {
  /**
   * Sum of the charges not yet on an invoice, HT in dinars; negative lines count.
   * @example 420
   */
  uninvoicedHt: number;
  /**
   * The same with VAT, rounded per line.
   * @example 499.8
   */
  uninvoicedTtc: number;
  /**
   * How many charges `GET /charges?uninvoiced=true` lists.
   * @example 7
   */
  uninvoicedCount: number;
}

export interface CreateChargeDto {
  /** @format uuid */
  memberId?: string;
  /** @format uuid */
  companyId?: string;
  /**
   * Derive defaults from a one-off catalog plan. See class doc.
   * @format uuid
   */
  planId?: string;
  /** `deposit` only gives a deposit back: `amountHt` must be negative (422 `invalid_charge_kind`). */
  kind: "one_off" | "store" | "deposit";
  /**
   * Required unless `planId` is given (then the plan's name); a value that is sent
   * is validated even alongside `planId`, so an empty string is refused.
   * @example "Printing — 50 pages"
   */
  description?: string;
  /**
   * HT dinars (TND), never zero, negative for a credit-note line. Required unless
   * `planId` is given (then the plan's priceHt); a sent value is always validated.
   * @example 25
   */
  amountHt?: number;
  /**
   * VAT rate as a percentage. When omitted: the plan's `vatRate` if `planId` is given,
   * otherwise the rate in the business settings. A sent value always wins, with or without `planId`.
   * @example 19
   */
  vatRate?: number;
  /** @example "707" */
  accountingCode?: string;
}

export interface UpdateChargeDto {
  kind?: "one_off" | "store";
  /** @example "Printing — 50 pages" */
  description?: string;
  /**
   * HT dinars (TND), never zero.
   * @example 25
   */
  amountHt?: number;
  /** @example 19 */
  vatRate?: number;
  /**
   * null empties it.
   * @example "707"
   */
  accountingCode?: string | null;
}

export type InvoiceStatus = "draft" | "sent" | "paid" | "void";

export interface TakenBackDto {
  /**
   * Everything taken back, billed or not.
   * @example 119
   */
  total: number;
  /**
   * The part of `total` that is on no document yet, or only on a draft.
   * @example 0
   */
  waiting: number;
}

export interface InvoiceRefDto {
  /** @format uuid */
  id: string;
  /** @example "T-2027-0001" */
  number: string;
  /**
   * @format date
   * @example "2027-01-14"
   */
  issuedAt: string;
}

export interface WithholdingDto {
  /**
   * The number on the client's certificate.
   * @example "RS-2026-0117"
   */
  certificateNumber: string;
  /**
   * Withheld, in dinars.
   * @example 17.85
   */
  amount: number;
  /**
   * When it was recorded, or the date given for it.
   * @format date-time
   */
  paidAt: string;
}

export type PaymentCorrectionAction = "changed" | "removed";

export type PaymentKind = "payment" | "refund";

export type PaymentMethod = "cash" | "virement" | "card" | "check" | "withholding";

export interface PaymentRecorderDto {
  /** @format uuid */
  id: string;
  /** @example "staff@hscowork.com" */
  email: string | null;
}

export interface PaymentCorrectionDto {
  /** @format uuid */
  id: string;
  /** @format date-time */
  correctedAt: string;
  action: PaymentCorrectionAction;
  kind: PaymentKind;
  /**
   * The old amount, in dinars.
   * @example 200
   */
  amount: number;
  method: PaymentMethod;
  /** @example "VIR-2026-4471" */
  reference: string | null;
  /** @format date-time */
  paidAt: string;
  /** Who had recorded it; null when that user no longer exists. */
  recordedBy: PaymentRecorderDto | null;
  /** Who changed or removed it; null when that user no longer exists. */
  correctedBy: PaymentRecorderDto | null;
}

export interface InvoiceDto {
  /**
   * Unique identifier
   * @format uuid
   * @example "9df3cd63-ad9a-48fb-8d48-2744da103c39"
   */
  id: string;
  /** `ticket`: a till receipt, always paid in full and without a timbre. */
  kind: InvoiceKind;
  /** @format uuid */
  memberId?: string | null;
  /** @format uuid */
  companyId?: string | null;
  /** The invoiced member as it is today; null on a company's invoice, blank on write responses. */
  member?: PersonRefDto | null;
  /** The invoiced company as it is today; null on a member's invoice, blank on write responses. */
  company?: CompanyRefDto | null;
  /**
   * The invoiced member's name on reads; null on a company's invoice, blank on write responses.
   * @example "Dali May"
   */
  memberName?: string | null;
  /**
   * The invoiced company's name on reads; null on a member's invoice, blank on write responses.
   * @example "Lumina Dev Studio SARL"
   */
  companyName?: string | null;
  /**
   * The prefix comes from the business settings; null on a draft.
   * @example "HS-2026-0042"
   */
  number: string | null;
  /**
   * The day the number was drawn; null on a draft.
   * @example "2026-07-12"
   */
  issuedAt: string | null;
  /** @example "2026-07-12" */
  dueAt: string;
  status: InvoiceStatus;
  /** @example 325 */
  totalHt: number;
  /** @example 61.75 */
  totalVat: number;
  /**
   * Timbre fiscal in dinars, included in `totalTtc`; 0 on credit notes and zero invoices.
   * @example 1
   */
  stampDuty: number;
  /**
   * HT + VAT + timbre.
   * @example 387.75
   */
  totalTtc: number;
  /**
   * Σ recorded payments, tax withheld included (settlement progress). Always 0 on a credit note.
   * @example 200
   */
  paid: number;
  /**
   * Σ refunds given back on a credit note, in dinars, above zero; 0 on any other invoice.
   * Still owed back = −`totalTtc` − `refunded`; at 0 the credit note's status is `paid`.
   * @example 0
   */
  refunded: number;
  /**
   * What later lines take back from this document: a refund, a cancelled booking, a deposit
   * returned. Above 0, a switch and "refund this ticket" answer 409 `document_already_reversed`.
   */
  takenBack: TakenBackDto;
  /**
   * true when the automatic renewal of a membership made this invoice, as a draft for staff
   * to issue or discard; it stays true once issued.
   * @example false
   */
  autoRenewal: boolean;
  /** The document that took over this one, which is then `void`; null otherwise. */
  replacedBy: InvoiceRefDto | null;
  /** The document this one took over; null otherwise. */
  replaces: InvoiceRefDto | null;
  /** Retenues à la source, part of `paid`; only on `GET /invoices/:id`. */
  withholdings?: Array<WithholdingDto>;
  /** Payments and refunds changed or removed since, newest first; on `GET /invoices/:id`, for staff only. */
  paymentCorrections?: Array<PaymentCorrectionDto>;
  /** The frozen line items (auditable per-line VAT). */
  charges: Array<ChargeDto>;
  /**
   * The date of creation of the resource
   * @format date-time
   * @example "2025-05-25T10:03:33.169Z"
   */
  createdAt: string;
  /**
   * The date of the last update of the resource
   * @format date-time
   * @example "2025-05-25T10:03:33.169Z"
   */
  updatedAt: string;
}

export interface InvoiceStatsDto {
  /**
   * Still to collect on `sent` invoices, TTC in dinars: payments and what credit notes still owe back deducted.
   * @example 1240.5
   */
  outstandingTtc: number;
  /**
   * Still to collect on overdue invoices, TTC in dinars: payments deducted, credit notes left out.
   * @example 386.75
   */
  overdueTtc: number;
  /**
   * How many invoices `GET /invoices?overdue=true` lists.
   * @example 3
   */
  overdueCount: number;
}

export interface CreateInvoiceDto {
  /**
   * Customer: exactly one of memberId / companyId.
   * @format uuid
   */
  memberId?: string;
  /** @format uuid */
  companyId?: string;
  /**
   * Charges to invoice; omit to take ALL the customer's uninvoiced
   * charges, but not a membership bill that adds up to 0.
   */
  chargeIds?: Array<string>;
  /**
   * Defaults to the issue date plus `paymentDays` of the business settings.
   * @example "2026-08-11"
   */
  dueAt?: string;
  /**
   * Assemble the invoice for review: no number is drawn until `POST /invoices/:id/issue`,
   * which recomputes the totals; the charges are still claimed, so nothing else invoices them.
   * @default false
   */
  draft?: boolean;
}

export interface DocumentQuoteDto {
  /** @example 2 */
  lineCount: number;
  /** @example 320 */
  totalHt: number;
  /**
   * Rounded line by line, then added up.
   * @example 60.8
   */
  totalVat: number;
  /**
   * 0 on a ticket, and when there is nothing to pay.
   * @example 1
   */
  stampDuty: number;
  /**
   * With VAT and the timbre; negative when money goes back.
   * @example 381.8
   */
  totalTtc: number;
}

export interface QuoteDocumentDto {
  chargeIds: Array<string>;
  /** A ticket never carries the timbre. */
  kind: InvoiceKind;
}

/** How the whole ticket is paid; `withholding` is not a way to pay a ticket. */
export type RefundMethod = "cash" | "virement" | "card" | "check";

export interface InvoiceToTicketDto {
  /** How the whole ticket is paid; `withholding` is not a way to pay a ticket. */
  method: RefundMethod;
  /**
   * Transfer or check reference, kept on the payment.
   * @example "VIR-2026-4471"
   */
  reference?: string;
}

export interface PaymentDto {
  /**
   * Unique identifier
   * @format uuid
   * @example "9df3cd63-ad9a-48fb-8d48-2744da103c39"
   */
  id: string;
  /** @format uuid */
  invoiceId: string;
  /** `payment`: money received on an invoice. `refund`: money given back on a credit note. */
  kind: PaymentKind;
  /**
   * In dinars, above zero for both kinds.
   * @example 200
   */
  amount: number;
  method: PaymentMethod;
  /** @example "VIR-2026-4471" */
  reference?: string | null;
  /** @format date-time */
  paidAt: string;
  /**
   * Staff/admin user who recorded the payment.
   * @format uuid
   */
  recordedBy?: string | null;
  /**
   * The date of creation of the resource
   * @format date-time
   * @example "2025-05-25T10:03:33.169Z"
   */
  createdAt: string;
  /**
   * The date of the last update of the resource
   * @format date-time
   * @example "2025-05-25T10:03:33.169Z"
   */
  updatedAt: string;
}

export interface RecordPaymentResultDto {
  payment: PaymentDto;
  /**
   * Settlement progress after this payment.
   * @example 386.75
   */
  paid: number;
  /**
   * True when the payment settled the invoice (status flipped to paid).
   * @example true
   */
  settled: boolean;
}

export interface CreatePaymentDto {
  /** @example 200 */
  amount: number;
  method: PaymentMethod;
  /**
   * For `withholding`, the certificate number: required (422 `withholding_reference_required`), trimmed.
   * @example "VIR-2026-4471"
   */
  reference?: string;
  /**
   * Defaults to now.
   * @example "2026-07-12T14:30:00Z"
   */
  paidAt?: string;
}

export interface RecordRefundResultDto {
  /** The refund as recorded: a payment row of kind `refund`. */
  refund: PaymentDto;
  /**
   * Σ refunds of the credit note after this one, in dinars.
   * @example 142.8
   */
  refunded: number;
  /**
   * True when everything owed back was given: the credit note's status became `paid`.
   * @example true
   */
  settled: boolean;
}

export interface CreateRefundDto {
  /**
   * Given back, in dinars, above zero; at most what is still owed back (422 `refund_exceeds_balance`).
   * @example 142.8
   */
  amount: number;
  /** How the money went back; `withholding` is not a way to refund. */
  method: RefundMethod;
  /** @example "VIR-2026-4471" */
  reference?: string;
  /**
   * When the money went back. Defaults to now.
   * @example "2026-07-12T14:30:00Z"
   */
  paidAt?: string;
}

export interface PaymentInvoiceRefDto {
  /** @format uuid */
  id: string;
  /** @example "HS-2026-0042" */
  number: string | null;
}

export type PaymentCustomerKind = "member" | "company";

export interface PaymentCustomerDto {
  /**
   * The id of the member or of the company, by `kind`.
   * @format uuid
   */
  id: string;
  kind: PaymentCustomerKind;
  /**
   * The member's full name or the company's name, as it is today.
   * @example "Lumina Dev Studio SARL"
   */
  name: string;
}

export interface PaymentListItemDto {
  /**
   * Unique identifier
   * @format uuid
   * @example "9df3cd63-ad9a-48fb-8d48-2744da103c39"
   */
  id: string;
  /** `payment`: money received on an invoice. `refund`: money given back on a credit note. */
  kind: PaymentKind;
  /**
   * The day the money moved.
   * @format date-time
   */
  paidAt: string;
  /**
   * In dinars, above zero for both kinds.
   * @example 200
   */
  amount: number;
  method: PaymentMethod;
  /**
   * Transfer or check reference; the certificate number of a `withholding`.
   * @example "VIR-2026-4471"
   */
  reference: string | null;
  invoice: PaymentInvoiceRefDto;
  customer: PaymentCustomerDto;
  /** The user who recorded it; null when that user no longer exists. */
  recordedBy: PaymentRecorderDto | null;
  /**
   * PATCH and DELETE /payments/:id take it: false for money recorded with a ticket. An amount can
   * still be refused with 409 `document_already_reversed`.
   * @example true
   */
  editable: boolean;
  /**
   * The date of creation of the resource
   * @format date-time
   * @example "2025-05-25T10:03:33.169Z"
   */
  createdAt: string;
  /**
   * The date of the last update of the resource
   * @format date-time
   * @example "2025-05-25T10:03:33.169Z"
   */
  updatedAt: string;
}

export interface PaymentTotalsDto {
  /** @example 1200 */
  cash: number;
  /** @example 800 */
  virement: number;
  /** @example 150 */
  card: number;
  /** @example 0 */
  check: number;
  /**
   * Tax withheld by clients: settles invoices, but is not money received.
   * @example 17.85
   */
  withholding: number;
  /**
   * Σ refunds given back, above zero; already deducted from the methods and from `received`.
   * @example 142.8
   */
  refunded: number;
  /**
   * Money received, refunds deducted: every method except `withholding`.
   * @example 2150
   */
  received: number;
}

export interface PaymentPageDto {
  results: Array<PaymentListItemDto>;
  meta: PageMetaDto;
  /** Sums of every row that matches, not only this page. Admins only: absent for staff. */
  totals?: PaymentTotalsDto;
}

export interface PaymentStatsDto {
  /**
   * Payments dated in the range minus refunds dated in it, TTC in dinars; `withholding` left out.
   * @example 2150
   */
  receivedTtc: number;
}

export interface WithholdingRowDto {
  /**
   * The number on the client's certificate.
   * @example "RS-2026-0117"
   */
  certificateNumber: string;
  /**
   * Withheld, in dinars.
   * @example 17.85
   */
  amount: number;
  /**
   * When it was recorded, or the date given for it.
   * @format date-time
   */
  paidAt: string;
  /**
   * The payment it was recorded as.
   * @format uuid
   */
  id: string;
  /** @format uuid */
  invoiceId: string;
  /** @example "HS-2026-0042" */
  invoiceNumber: string;
  /**
   * The client as printed on the invoice.
   * @example "Atelier Nord SARL"
   */
  customerName: string;
}

export interface WithholdingReportDto {
  /**
   * Sum of the rows, in dinars.
   * @example 17.85
   */
  total: number;
  /** Every withholding of the range, oldest first. */
  rows: Array<WithholdingRowDto>;
}

export interface UpdatePaymentDto {
  /** @example 200 */
  amount?: number;
  /** A refund takes every method but `withholding` (422 `refund_method_not_allowed`). */
  method?: PaymentMethod;
  /**
   * null empties it; a `withholding` needs one (422 `withholding_reference_required`).
   * @example "VIR-2026-4471"
   */
  reference?: string | null;
  /** @example "2026-07-12T14:30:00Z" */
  paidAt?: string;
}

export interface TicketReportRowDto {
  /**
   * The day the tickets were made, in Tunis time.
   * @format date
   * @example "2026-12-31"
   */
  day: string;
  /**
   * VAT rate in percent.
   * @example 19
   */
  vatRate: number;
  /**
   * True for the deposit lines, which revenue leaves out.
   * @example false
   */
  deposit: boolean;
  /**
   * HT in dinars, refunds taken off.
   * @example 100
   */
  ht: number;
  /**
   * VAT in dinars, refunds taken off.
   * @example 19
   */
  vat: number;
  /**
   * HT + VAT in dinars.
   * @example 119
   */
  ttc: number;
}

export interface TicketReportSumDto {
  /**
   * How many tickets have a line in this sum; a refund ticket counts as one.
   * @example 3
   */
  count: number;
  /** @example 100 */
  ht: number;
  /** @example 19 */
  vat: number;
  /** @example 119 */
  ttc: number;
}

export interface TicketReportDto {
  /** One row per day and VAT rate, deposits apart: by day, then rate, then sales first. */
  rows: Array<TicketReportRowDto>;
  /** Every ticket of the period, replaced ones too, without deposits. */
  sales: TicketReportSumDto;
  /** The deposit lines of the tickets of the period. */
  deposits: TicketReportSumDto;
  /**
   * Part of `sales` that an invoice has since replaced, whenever it did; without deposits.
   * A ticket can be in this sum and in `replacedEarlierInvoice`.
   */
  replacedByInvoice: TicketReportSumDto;
  /**
   * Part of `sales` whose tickets replaced an invoice of an earlier month; without deposits.
   * A ticket can be in this sum and in `replacedByInvoice`.
   */
  replacedEarlierInvoice: TicketReportSumDto;
}

export interface CreateTicketDto {
  /**
   * Customer: exactly one of memberId / companyId.
   * @format uuid
   */
  memberId?: string;
  /** @format uuid */
  companyId?: string;
  /** The charges to bill, all of this customer; at least one. */
  chargeIds: Array<string>;
  /** How the money was paid, or given back when the total is negative; `withholding` is not a way to pay a ticket. */
  method: RefundMethod;
  /**
   * Transfer or check reference, kept on the payment.
   * @example "VIR-2026-4471"
   */
  reference?: string;
  /**
   * The total staff saw and took the money for, below zero for a refund. When a charge changed
   * since, 409 `ticket_total_changed` and nothing is saved.
   * @example 119
   */
  expectedTotalTtc?: number;
}

export interface RefundTicketDto {
  /** How the money was given back; it may differ from how the ticket was paid. */
  method: RefundMethod;
  /**
   * Transfer or check reference, kept on the refund.
   * @example "VIR-2026-4471"
   */
  reference?: string;
}

export interface TicketToInvoiceDto {
  /** How the timbre is paid; required (422 `stamp_method_required`) while the settings have one. */
  stampMethod?: RefundMethod;
  /**
   * Transfer or check reference, kept on the payment of the timbre.
   * @example "VIR-2026-4471"
   */
  stampReference?: string;
}

export interface CreditTransactionDto {
  /**
   * Unique identifier
   * @format uuid
   * @example "9df3cd63-ad9a-48fb-8d48-2744da103c39"
   */
  id: string;
  /** @example "half_day" */
  creditType: string;
  /** @example -1 */
  delta: number;
  /** @format uuid */
  bookingId?: string | null;
  /** @format uuid */
  checkinId?: string | null;
  /**
   * Resource-type scope of the grant/consumption; NULL = wildcard.
   * @format uuid
   */
  resourceTypeId?: string | null;
  /** @format date-time */
  expiresAt?: string | null;
  reason?: string | null;
  /** @format date-time */
  occurredAt: string;
  /**
   * The date of creation of the resource
   * @format date-time
   * @example "2025-05-25T10:03:33.169Z"
   */
  createdAt: string;
  /**
   * The date of the last update of the resource
   * @format date-time
   * @example "2025-05-25T10:03:33.169Z"
   */
  updatedAt: string;
}

export type CreditTransactionKind = "grant" | "consumption";

export interface CreditBalanceDto {
  /** @example "half_day" */
  creditType: string;
  /**
   * Currently usable amount (non-expired grants minus consumption, FIFO).
   * @example 18
   */
  available: number;
  /** @example 20 */
  granted: number;
  /** @example 2 */
  consumed: number;
  /**
   * Credits lost to expiry (granted, never consumed, now expired).
   * @example 0
   */
  expired: number;
  /**
   * Earliest upcoming expiry among grants still holding balance.
   * @format date-time
   */
  nextExpiry?: string | null;
}

export interface MembershipCreditBalancesDto {
  /** @format uuid */
  membershipId: string;
  balances: Array<CreditBalanceDto>;
}

export interface CreditBalancesDto {
  memberships: Array<MembershipCreditBalancesDto>;
}

export interface CreditTypeDto {
  /** @example "room_hour" */
  creditType: string;
}

export interface GrantCreditDto {
  /** @format uuid */
  membershipId: string;
  /** @example "room_hour" */
  creditType: string;
  /** @example 5 */
  amount: number;
  /**
   * Must lie in the future; omit for a never-expiring grant.
   * @format date-time
   */
  expiresAt?: string;
  /**
   * Restricts the grant to one resource type; omit for wildcard.
   * @format uuid
   */
  resourceTypeId?: string;
  /** @example "goodwill — meeting overran the booked slot" */
  reason?: string;
}

export interface UpdateCreditDto {
  /**
   * Future date-time, or null for a never-expiring grant.
   * @format date-time
   */
  expiresAt?: string | null;
  /**
   * Resource-type scope, or null for wildcard.
   * @format uuid
   */
  resourceTypeId?: string | null;
  /** @example "granted for the wrong resource type" */
  reason?: string;
}

/** Who receives this membership's charges. */
export type MembershipBillTo = "member" | "company";

export interface MembershipPlanDto {
  /** @format uuid */
  id: string;
  /** @example "Full time" */
  name: string;
  /** @example "FLEX" */
  code?: string | null;
}

export interface MembershipDiscountDto {
  /**
   * The membership's own copy, not the discount; empty on a quote.
   * @example "7b0c2f0e-1f8e-4c39-9d0a-3f4f0c1b2a10"
   */
  id: string;
  /**
   * The discount it was copied from; null when that is gone.
   * @format uuid
   */
  discountId?: string | null;
  /**
   * The voucher that gave it; null = staff chose the discount.
   * @example "K7PM-4XQ2"
   */
  voucherCode?: string | null;
  kind: DiscountKind;
  /** @example "STUDENT" */
  code: string;
  /** @example "Student 20%" */
  name: string;
  /** @example 20 */
  percentOff?: number | null;
  /** @example null */
  amountOffHt?: number | null;
  /**
   * False when a percentage reduces the extras too, on memberships sold before that rule.
   * @example true
   */
  planFeeOnly: boolean;
  /**
   * Free time instead of a percentage or an amount, with `freeUnit`.
   * @example null
   */
  freeCount?: number | null;
  freeUnit?: FreeTimeUnit | null;
  /**
   * Bills it is on; null = always.
   * @example 3
   */
  durationCycles?: number | null;
  /**
   * False when no other membership discount may be beside it.
   * @example true
   */
  combinable: boolean;
  scope: DiscountScopeDto;
  /** @example "2027-09-30" */
  lastDay?: string | null;
  note?: string | null;
  /**
   * Null on a quote.
   * @format date-time
   */
  addedAt?: string | null;
  /**
   * Bills it still reduces; null = always, or free time.
   * @example 2
   */
  billsLeft?: number | null;
  /**
   * Free days not used yet; null when it gives no free time.
   * @example null
   */
  freeDaysLeft?: number | null;
}

export interface MembershipCycleDto {
  /** @example 200 */
  planListHt: number;
  /** @example 238 */
  planListTtc: number;
  /**
   * What the discounts take off the plan, 0 or negative.
   * @example -20
   */
  planDiscountHt: number;
  /** @example 180 */
  planHt: number;
  /**
   * The extras at list price.
   * @example 20
   */
  extrasHt: number;
  /** @example 23.8 */
  extrasTtc: number;
  /**
   * What the discounts take off the extras, 0 or negative.
   * @example 0
   */
  extrasDiscountHt: number;
  /** @example -20 */
  discountHt: number;
  /** @example -23.8 */
  discountTtc: number;
  /**
   * Plan and extras less the discounts.
   * @example 200
   */
  totalHt: number;
  /** @example 238 */
  totalTtc: number;
}

export interface MembershipQuotePricedLineDto {
  kind: ChargeKind;
  /** @example "Private Office — cycle 1 (2026-09-08)" */
  description: string;
  /**
   * HT dinars; negative on `discount` lines.
   * @example 900
   */
  amountHt: number;
  /** @example 19 */
  vatRate: number;
  /**
   * On a discount line and on the fee line it reduces (#55); null elsewhere.
   * @example "LAUNCH20"
   */
  discountCode?: string | null;
  /**
   * The VAT of this line in dinars, rounded as an invoice rounds it; negative on a discount.
   * @example 171
   */
  vat: number;
}

export interface MembershipNextBillDto {
  /**
   * First day of the cycle it is for, the same as `nextRenewalAt`.
   * @example "2027-02-01"
   */
  startsAt: string;
  /** Fees and discounts; with a planned change of plan on its terms, and the deposit it adds. */
  lines: Array<MembershipQuotePricedLineDto>;
  /**
   * Sum of `lines`, HT in dinars.
   * @example 295.333
   */
  totalHt: number;
  /**
   * The same with VAT, without the timbre.
   * @example 351.446
   */
  totalTtc: number;
}

export interface MembershipResourceDto {
  /** @format uuid */
  id: string;
  /** @example "Alpha Room" */
  name: string;
  /** @example "private_office" */
  typeSlug: string;
  /** @example "2026-08-01" */
  startsAt: string;
  /**
   * The first free day, as on an assignment; null for open-ended.
   * @example "2027-01-01"
   */
  endsAt: string | null;
}

export interface PlannedPlanChangeDto {
  /** @format uuid */
  planId: string;
  /** @example "Full Time" */
  planName: string;
  /**
   * Plan and extras less the discounts that last, per cycle, HT in dinars.
   * @example 300
   */
  cycleNetHt: number;
  /**
   * The same with VAT.
   * @example 357
   */
  cycleNetTtc: number;
  /** @example 1 */
  cycleMonths: number;
  /**
   * Another price on the same plan, not a move to another one.
   * @example false
   */
  priceOnly: boolean;
  /** What the move adds as it starts, less what was given meanwhile; their `id` is empty. */
  addedDiscounts: Array<MembershipDiscountDto>;
  /** The `id` of the discounts that end with the move. */
  removedDiscountIds: Array<string>;
}

export type DayPassPayment = "not_invoiced" | "open" | "paid" | "refunded";

export interface DayPassDto {
  /** @example 2 */
  halfDays: number;
  /** @example 1 */
  halfDaysUsed: number;
  payment: DayPassPayment;
  /**
   * Nothing to pay: its price is 0, or a discount takes all of it off. False once refunded.
   * @example false
   */
  free: boolean;
}

export interface MembershipDto {
  /**
   * Unique identifier
   * @format uuid
   * @example "9df3cd63-ad9a-48fb-8d48-2744da103c39"
   */
  id: string;
  /** @format uuid */
  memberId?: string | null;
  member?: PersonRefDto | null;
  /** @format uuid */
  companyId?: string | null;
  company?: CompanyRefDto | null;
  /** Who receives this membership's charges. */
  billTo: MembershipBillTo;
  /**
   * Soft reference to the (possibly archived) catalog plan.
   * @format uuid
   */
  planId: string;
  /** The LIVE plan's summary — never null; blank name when unjoined. */
  plan: MembershipPlanDto;
  /** The contractual terms this membership runs on — frozen at creation. */
  planSnapshot: Record<string, any>;
  /**
   * Unit of the time one payment covers: the billing cycle, or the life of the credits of a
   * plan sold once. Null when it has no fixed length; from the terms it was sold on.
   */
  periodType: PlanPeriodType | null;
  /**
   * How many of `periodType`: 2 with month = two months; 0 without a fixed length.
   * @example 1
   */
  periodValue: number;
  /**
   * Custom label; falls back to the snapshot plan name when unset.
   * @example "Office 3 — Acme"
   */
  name: string;
  /** @example "2026-08-01" */
  startsAt: string;
  /** @example "2026-12-31" */
  endsAt?: string | null;
  /** @example "2026-11-30" */
  cancelledAt?: string | null;
  /** Derived from dates on every read. */
  status: MembershipStatus;
  notes?: string | null;
  /**
   * What still counts, oldest first, room discounts too; for a plan sold once what was on its
   * bill. `planSnapshot.plan.discount` is an old copy, not to be read.
   */
  discounts: Array<MembershipDiscountDto>;
  /**
   * On the last bill only, not in `discounts` any more: used up, or its last day is over. A change of plan
   * now can remove them by `id`. Only when one membership is read.
   */
  runningBillDiscounts?: Array<MembershipDiscountDto>;
  /**
   * The usual price of a cycle: with the discounts that last always, for a plan sold once with
   * those of its bill. Forms and lists show it and never work it out (DECISIONS #243).
   */
  cycle: MembershipCycleDto;
  /**
   * Whether its next cycles are billed without a click, on a draft invoice for staff to issue.
   * False for a plan paid once (DECISIONS #260).
   * @example true
   */
  autoRenew: boolean;
  /**
   * The day the next cycle is to be billed, past when its renewal is overdue. Null when
   * none will come (one-off, cancelled, ended); absent from write responses.
   * @example "2026-09-01"
   */
  nextRenewalAt?: string | null;
  /**
   * That renewal needs the Renew button: renewed by hand, or due from before `autoRenew` was
   * turned on. Only when one membership is read (DECISIONS #260).
   * @example false
   */
  nextRenewalByHand?: boolean;
  /** What that renewal will charge, null when none will come. Only when one membership is read. */
  nextBill?: MembershipNextBillDto | null;
  /**
   * Deposit still held, HT in dinars: paid (on a paid invoice) less given back with
   * `POST /memberships/:id/deposit-return`. Only on `GET /memberships/:id`.
   * @example 900
   */
  depositHeldHt?: number;
  /**
   * The same with VAT.
   * @example 1071
   */
  depositHeldTtc?: number;
  /** The list only: its rooms and desks, by start (DECISIONS #178). */
  resources?: Array<MembershipResourceDto>;
  /** The plan it moves to at `nextRenewalAt`; null when none is planned (DECISIONS #225). */
  plannedChange?: PlannedPlanChangeDto | null;
  /** Set on a day pass, null on a membership; absent from write responses. */
  dayPass?: DayPassDto | null;
  /**
   * The date of creation of the resource
   * @format date-time
   * @example "2025-05-25T10:03:33.169Z"
   */
  createdAt: string;
  /**
   * The date of the last update of the resource
   * @format date-time
   * @example "2025-05-25T10:03:33.169Z"
   */
  updatedAt: string;
}

export interface MembershipStatusCountDto {
  status: MembershipStatus;
  /** @example 12 */
  count: number;
}

export interface MembershipBillToCountDto {
  billTo: MembershipBillTo;
  /** @example 8 */
  count: number;
}

export interface MembershipPlanCountDto {
  /** @format uuid */
  planId: string;
  /**
   * The LIVE plan's name — blank if the plan row has since vanished.
   * @example "Flex Desk"
   */
  name: string;
  /** @example 5 */
  count: number;
}

export interface MembershipWeekStatsDto {
  /**
   * Monday of the week, as a business date in Africa/Tunis.
   * @example "2026-08-24"
   */
  week: string;
  /**
   * Memberships created that week, by created_at.
   * @example 3
   */
  created: number;
  /**
   * Memberships whose term begins that week, by starts_at, without those cancelled before it.
   * @example 2
   */
  starting: number;
}

export interface MembershipStatsDto {
  /** @example 120 */
  total: number;
  /**
   * All four statuses, always (a zero reads as empty, a gap as broken), derived from
   * the same dates and pauses as each membership's `status`.
   */
  byStatus: Array<MembershipStatusCountDto>;
  /** Both bill-to values, always. */
  byBillTo: Array<MembershipBillToCountDto>;
  /** Plans with at least one matching membership, busiest first. */
  byPlan: Array<MembershipPlanCountDto>;
  /**
   * The last eight weeks, oldest first, always all eight: a quiet week reads as zero
   * rather than going missing.
   */
  byWeek: Array<MembershipWeekStatsDto>;
}

export interface UpdateMembershipDto {
  /**
   * New custom label. Omit to keep the current one.
   * @example "Office 3 — Acme"
   */
  name?: string;
  /**
   * Renew it without a click or by hand. On again counts from that day, earlier cycles stay to staff.
   * @example true
   */
  autoRenew?: boolean;
  notes?: string;
  /**
   * INCLUSIVE last active day, or `null` for open-ended; no notice, so a past date ends it
   * now. Assignments are capped at endsAt + 1; a later end never re-extends them.
   * @example "2027-01-31"
   */
  endsAt?: string | null;
}

export type PlanChangeStart = "now" | "next_renewal";

export interface PlanChangeCreditsDto {
  /** @example "meeting_room_hours" */
  creditType: string;
  /**
   * What the new plan gives for the cycle.
   * @example 20
   */
  granted: number;
  /**
   * Plan credits already used in this cycle, which count against the new ones.
   * @example 4
   */
  used: number;
  /**
   * Left to use; never below zero.
   * @example 16
   */
  available: number;
}

export interface PlanChangeDto {
  startsFrom: PlanChangeStart;
  /**
   * First day of the first cycle on the new plan.
   * @example "2026-09-01"
   */
  effectiveFrom: string;
  /** @example "Full Time" */
  planName: string;
  /**
   * The new plan for one whole cycle, HT in dinars.
   * @example 300
   */
  cycleNetHt: number;
  /**
   * The same with VAT.
   * @example 357
   */
  cycleNetTtc: number;
  /**
   * Of this cycle, already on an issued invoice, HT; 0 when nothing is, or at the next renewal.
   * @example 200
   */
  invoicedHt: number;
  /**
   * The same with VAT.
   * @example 238
   */
  invoicedTtc: number;
  /**
   * The new charges. On an invoiced cycle only the difference, negative when the new plan costs
   * less; at the next renewal what that renewal will charge.
   */
  lines: Array<MembershipQuotePricedLineDto>;
  /**
   * Sum of `lines`, HT in dinars.
   * @example 100
   */
  totalHt: number;
  /**
   * The same with VAT.
   * @example 119
   */
  totalTtc: number;
  /** Only for a change that counts now; empty at the next renewal. */
  credits: Array<PlanChangeCreditsDto>;
}

export interface GivenDiscountDto {
  /** @format uuid */
  discountId?: string;
  /**
   * As typed: capitals, spaces and dashes do not matter. Used once; a preview or quote only checks it.
   * @example "K7PM-4XQ2"
   */
  voucherCode?: string;
  /**
   * It does not count for a cycle that starts, or a booking, after this day. Not before today.
   * @format date
   * @example "2027-09-30"
   */
  lastDay?: string | null;
  note?: string | null;
}

export interface ChangePlanDto {
  /** @format uuid */
  planId: string;
  /** Plan extras selected at creation (must be attached to the plan). */
  extraIds?: Array<string>;
  /**
   * Overrides the plan price for this membership only; null/omitted = plan price.
   * VAT, deposit and extras are unaffected.
   * @example 180
   */
  priceHt?: number;
  /**
   * Overrides the plan's deposit for THIS membership only (0 = waived); extras'
   * deposits are unaffected.
   * @example 100
   */
  deposit?: number;
  startsFrom: PlanChangeStart;
  /** Discounts to add. */
  discounts?: Array<GivenDiscountDto>;
  /** The `id` of entries in `discounts` or `runningBillDiscounts` of the membership, not the discount's. */
  removeDiscountIds?: Array<string>;
}

export interface ChangePriceDto {
  /**
   * Per cycle, HT in dinars.
   * @example 250
   */
  priceHt: number;
  startsFrom: PlanChangeStart;
}

export interface DiscountPreviewDto {
  /** Null when no bill will come, so the discount would take nothing off the plan. */
  nextBill?: MembershipNextBillDto | null;
  /**
   * The usual price of a cycle as `cycle.totalHt`; with a planned change, as its `cycleNetHt`.
   * @example 370
   */
  usualNetHt: number;
  /**
   * The same with VAT.
   * @example 440.3
   */
  usualNetTtc: number;
}

export interface MembershipPauseDto {
  /**
   * Unique identifier
   * @format uuid
   * @example "9df3cd63-ad9a-48fb-8d48-2744da103c39"
   */
  id: string;
  /** @format uuid */
  membershipId: string;
  /**
   * First paused day, inclusive.
   * @example "2026-09-01"
   */
  startsAt: string;
  /**
   * First active day again, EXCLUSIVE; null while still paused.
   * @example "2026-10-01"
   */
  endsAt?: string | null;
  /** @example "Travelling" */
  reason?: string | null;
  /**
   * The date of creation of the resource
   * @format date-time
   * @example "2025-05-25T10:03:33.169Z"
   */
  createdAt: string;
  /**
   * The date of the last update of the resource
   * @format date-time
   * @example "2025-05-25T10:03:33.169Z"
   */
  updatedAt: string;
}

export interface CreateMembershipPauseDto {
  /**
   * First paused day, inclusive. Must fall inside the membership.
   * @example "2026-09-01"
   */
  startsAt: string;
  /**
   * First active day again, EXCLUSIVE. Omit for an open-ended pause
   * closed later by resume. Silently capped at the membership's end.
   * @example "2026-10-01"
   */
  endsAt?: string;
  /** @example "Travelling" */
  reason?: string;
}

export interface ResumeMembershipDto {
  /**
   * First active day again, EXCLUSIVE. Defaults to today, so resuming
   * without a body makes the membership active again immediately.
   * @example "2026-09-20"
   */
  endsAt?: string;
}

export interface DepositReturnResultDto {
  /** The negative `deposit` lines written, one per VAT rate and document, not yet billed. */
  charges: Array<ChargeDto>;
  /**
   * Given back by this call, HT in dinars, above zero.
   * @example 900
   */
  returnedHt: number;
  /**
   * Deposit still held on the membership after this call, HT in dinars.
   * @example 0
   */
  depositHeldHt: number;
}

export interface ReturnDepositDto {
  /**
   * How much to give back, HT in dinars, above zero, up to three decimals. Left out: everything
   * still held. More than is held is refused (422 `deposit_return_exceeds_held`).
   * @example 900
   */
  amountHt?: number;
}

export interface ResourceRefDto {
  /** @format uuid */
  id: string;
  /** @example "Alpha Room" */
  name: string;
}

export interface AssignmentDto {
  /**
   * Unique identifier
   * @format uuid
   * @example "9df3cd63-ad9a-48fb-8d48-2744da103c39"
   */
  id: string;
  /** @format uuid */
  resourceId: string;
  resource: ResourceRefDto;
  /** @format uuid */
  membershipId: string;
  /** @example "2026-08-01" */
  startsAt: string;
  /** @example "2026-12-31" */
  endsAt?: string | null;
  notes?: string | null;
  /**
   * The date of creation of the resource
   * @format date-time
   * @example "2025-05-25T10:03:33.169Z"
   */
  createdAt: string;
  /**
   * The date of the last update of the resource
   * @format date-time
   * @example "2025-05-25T10:03:33.169Z"
   */
  updatedAt: string;
}

export interface CreateAssignmentDto {
  /** @format uuid */
  resourceId: string;
  /** @format uuid */
  membershipId: string;
  /**
   * First day of the assignment (Africa/Tunis business date).
   * @example "2026-08-01"
   */
  startsAt: string;
  /**
   * Optional planned end; omit for open-ended.
   * @example "2026-12-31"
   */
  endsAt?: string;
  notes?: string;
}

export interface EndAssignmentDto {
  /**
   * First free day (exclusive end), at most the planned one; capped at the membership's last active day + 1.
   * @example "2026-09-01"
   */
  endsAt: string;
}

export interface RelocateAssignmentDto {
  /**
   * Destination resource (must be assignable).
   * @format uuid
   */
  resourceId: string;
  /**
   * Day the move takes effect: old assignment ends, new one starts.
   * @example "2026-09-01"
   */
  effectiveDate: string;
}

export interface ResourceHoldDto {
  /**
   * Unique identifier
   * @format uuid
   * @example "9df3cd63-ad9a-48fb-8d48-2744da103c39"
   */
  id: string;
  /** @format uuid */
  resourceId: string;
  /**
   * @format date
   * @example "2027-01-11"
   */
  startsAt: string;
  /**
   * The first free day; null = no end known.
   * @format date
   * @example "2027-01-14"
   */
  endsAt: string | null;
  /** @example "Event partner" */
  reason: string;
  /**
   * The date of creation of the resource
   * @format date-time
   * @example "2025-05-25T10:03:33.169Z"
   */
  createdAt: string;
  /**
   * The date of the last update of the resource
   * @format date-time
   * @example "2025-05-25T10:03:33.169Z"
   */
  updatedAt: string;
}

export interface CreateResourceHoldDto {
  /** @format uuid */
  resourceId: string;
  /**
   * @format date
   * @example "2027-01-11"
   */
  startsAt: string;
  /**
   * The first free day; left out or null = no end known.
   * @format date
   * @example "2027-01-14"
   */
  endsAt?: string | null;
  /**
   * @maxLength 200
   * @example "Event partner"
   */
  reason: string;
}

export interface UpdateResourceHoldDto {
  /**
   * @format date
   * @example "2027-01-11"
   */
  startsAt?: string;
  /**
   * The first free day; left out or null = no end known.
   * @format date
   * @example "2027-01-14"
   */
  endsAt?: string | null;
  /**
   * @maxLength 200
   * @example "Event partner"
   */
  reason?: string;
}

export type CheckinMethod = "qr" | "manual";

export type EntitlementUsed = "access_24_7" | "access_business_hours" | "half_day_credit" | "visitor" | "trial";

export interface CheckinDto {
  /**
   * Unique identifier
   * @format uuid
   * @example "9df3cd63-ad9a-48fb-8d48-2744da103c39"
   */
  id: string;
  /** @format uuid */
  memberId: string;
  /** @format uuid */
  locationId: string;
  /** @format date-time */
  checkedInAt: string;
  /** @format date-time */
  checkedOutAt?: string | null;
  method: CheckinMethod;
  entitlementUsed: EntitlementUsed;
  /**
   * The request a trial day answers; null on other visits.
   * @format uuid
   */
  opportunityId?: string | null;
  /**
   * Who is on site, resolved server-side so no separate member lookup is
   * needed (#85). Mirrors BookingDto.member.
   */
  member?: PersonRefDto | null;
  /**
   * A late invoice of this person or their employer; filled on lists, null elsewhere.
   * @format uuid
   */
  overdueInvoiceId: string | null;
  /**
   * The date of creation of the resource
   * @format date-time
   * @example "2025-05-25T10:03:33.169Z"
   */
  createdAt: string;
  /**
   * The date of the last update of the resource
   * @format date-time
   * @example "2025-05-25T10:03:33.169Z"
   */
  updatedAt: string;
}

export interface CreateCheckinDto {
  /**
   * Target member. Staff/admin only — member-role callers check
   * themselves in and must omit this (or pass their own member id).
   * @format uuid
   */
  memberId?: string;
  /**
   * Optional when exactly one active location exists.
   * @format uuid
   */
  locationId?: string;
  /**
   * Staff-only manual override (§6.2.5): records a visitor or trial
   * check-in without entitlements or credits.
   */
  force?: "visitor" | "trial";
  /**
   * Staff-only. When the visit started; defaults to now. Authorization
   * (opening hours, half-day window) is evaluated at this instant.
   * @example "2026-07-13T09:00:00Z"
   */
  checkedInAt?: string;
  /**
   * Staff-only. When the visit ended; omit to leave the check-in open.
   * Must be after `checkedInAt`.
   * @example "2026-07-13T12:30:00Z"
   */
  checkedOutAt?: string;
}

export interface CheckOutDto {
  /**
   * Staff-only. When they left; defaults to now.
   * @example "2026-07-13T12:30:00Z"
   */
  checkedOutAt?: string;
}

export interface VisitHistoryDto {
  /** @example 3 */
  visitorVisits: number;
  /** @example 1 */
  trialDays: number;
  /** @format date-time */
  lastTrialAt: string | null;
}

export interface CheckoutTermsDto {
  /**
   * Leaving after this uses the second half-day; null when it costs nothing more.
   * @format date-time
   */
  secondHalfDayFrom: string | null;
  /** The day already paid it; leaving earlier gives it back. */
  secondHalfDaySpent: boolean;
  /** False when no credit is left to pay it with. */
  creditAvailable: boolean;
}

export interface CorrectionTermsDto {
  /**
   * Half-day credits it spends; negative when it gives some back.
   * @example 1
   */
  creditChange: number;
  /** False when no credit is left: the extra half-day then stays unpaid. */
  creditAvailable: boolean;
}

export interface ChangeVisitPersonDto {
  /**
   * Who really came.
   * @format uuid
   */
  memberId: string;
  /** Lets them in for free, without a plan or credits. */
  force?: "visitor" | "trial";
}

export interface UpdateCheckinDto {
  /**
   * When the visit really began, on the same day.
   * @example "2026-07-13T09:00:00Z"
   */
  checkedInAt?: string;
  /**
   * When a finished visit really ended.
   * @example "2026-07-13T12:30:00Z"
   */
  checkedOutAt?: string;
}

export interface OccupancyBucketDto {
  /**
   * The hour. By day it is a label, not an instant: the Tunis day with `T00:00:00.000Z`.
   * @format date-time
   */
  bucket: string;
  /**
   * Peak concurrent open check-ins within the bucket.
   * @example 12
   */
  concurrent: number;
  /**
   * Desks of the location at query time.
   * @example 20
   */
  capacity: number;
  /**
   * concurrent / capacity, rounded to 4 decimals; 0 when capacity is 0.
   * @example 0.6
   */
  occupancyRate: number;
  /**
   * Day granularity only: total check-ins started that Tunis day.
   * @example 31
   */
  totalCheckins?: number;
}

export interface SeatsDto {
  /** @example 9 */
  capacity: number;
  /**
   * Check-ins open right now.
   * @example 7
   */
  present: number;
  /**
   * Desks taken on that day: given to a membership, or sold with daily access or a day pass.
   * @example 5
   */
  held: number;
  /** Plans on sale whose membership takes a desk without one being given. */
  dailyPlanIds: Array<string>;
  /** Those of `dailyPlanIds` with no desk left that day, whatever other plans still have. */
  soldOutPlanIds: Array<string>;
}

export type BookingSource = "portal" | "staff" | "public";

export interface QuoteExtraDto {
  /** @format uuid */
  extraId: string;
  /** @example "Catering" */
  name: string;
  /** @example 50 */
  priceHt: number;
  /** @example 7 */
  vatRate: number;
  /** @example 53.5 */
  totalTtc: number;
}

export interface DiscountRateScopeDto {
  /** @example false */
  all: boolean;
  rateIds: Array<string>;
}

export interface BookingDiscountDto {
  /** @format uuid */
  discountId: string;
  /** @example "ROOM10" */
  code: string;
  /** @example null */
  percentOff: number | null;
  /** @example null */
  amountOffHt: number | null;
  /**
   * Free hours or days instead, with `freeUnit`; both are missing when it gives none.
   * @example 2
   */
  freeCount?: number | null;
  freeUnit?: FreeTimeUnit | null;
  /** Missing on a booking confirmed before the rateScope field existed. */
  rateScope?: DiscountRateScopeDto | null;
}

export interface QuoteDiscountDto {
  /**
   * Null for one given to a membership when the discount it was copied from is gone.
   * @format uuid
   */
  discountId: string | null;
  /** @example "MEMBER10" */
  code: string;
  /** `code`: chosen by staff or a code, `voucher`: from one, `membership`: given to it, `plan`: of its plan. */
  source: "code" | "voucher" | "membership" | "plan";
  /**
   * The voucher behind it, for `voucher` only; `code` stays the code of the discount.
   * @example null
   */
  voucherCode: string | null;
  /**
   * Negative HT amount taken off the room line.
   * @example -5
   */
  amountHt: number;
}

export interface BookingValueDto {
  /**
   * The room before the discount; null when free or covered by credits.
   * @example 100
   */
  roomListHt: number | null;
  /** @example 119 */
  roomListTtc: number | null;
  /**
   * What the discount takes off the room, 0 or negative; on a PENDING one, what it would take.
   * @example -10
   */
  discountHt: number;
  /** @example -11.9 */
  discountTtc: number;
  /**
   * The room after the discount; null when free or covered by credits.
   * @example 90
   */
  roomHt: number | null;
  /** @example 107.1 */
  roomTtc: number | null;
  /** @example 10 */
  extrasHt: number;
  /** @example 11.9 */
  extrasTtc: number;
  /**
   * Room after the discount plus extras.
   * @example 100
   */
  totalHt: number;
  /**
   * The same with VAT, without the timbre.
   * @example 119
   */
  totalTtc: number;
}

export type BookingFreeReason = "partnership" | "internal_event" | "goodwill" | "staff";

export interface BookingDto {
  /**
   * Unique identifier
   * @format uuid
   * @example "9df3cd63-ad9a-48fb-8d48-2744da103c39"
   */
  id: string;
  /** @format uuid */
  resourceId: string;
  resource: ResourceRefDto;
  /** @format uuid */
  memberId?: string | null;
  member?: PersonRefDto | null;
  /** @format uuid */
  companyId?: string | null;
  company?: CompanyRefDto | null;
  /**
   * Who paid, when not who it was for (#86): an employee's booking drawn on the
   * company's pooled credits. `companyId` stays null; `?companyId` matches either.
   * @format uuid
   */
  billedCompanyId?: string | null;
  /** @format date-time */
  startsAt: string;
  /** @format date-time */
  endsAt: string;
  status: BookingStatus;
  /**
   * NULL = fully credit-covered (§4.11).
   * @example null
   */
  priceHt?: number | null;
  /**
   * The room at list price, before the discount. Equals `priceHt` with no
   * discount or while PENDING; null when free or fully credit-covered.
   * @example 40
   */
  roomListHt?: number | null;
  /**
   * The list only, and only for staff: what is still to be paid, TTC in dinars, invoiced
   * or not. 0 when paid or when nothing was charged (DECISIONS #181).
   * @example 47.6
   */
  unpaidTtc?: number;
  source: BookingSource;
  title?: string | null;
  notes?: string | null;
  /**
   * When staff marked the people as arrived (DECISIONS #207).
   * @format date-time
   */
  arrivedAt: string | null;
  /**
   * Names of the people who come (DECISIONS #206).
   * @example ["Amira Trabelsi"]
   */
  guests: Array<string>;
  /**
   * Why it was declined or cancelled, when somebody said so (DECISIONS #203).
   * @example "Closed that day"
   */
  cancelReason: string | null;
  /** What a cancelled booking was. Null on others, and when it was cancelled before this was kept (DECISIONS #277). */
  statusBeforeCancel: BookingStatus | null;
  /** Snapshot of the extras priced at booking time (§6.3). */
  extras?: Array<QuoteExtraDto>;
  /**
   * Discount code typed on the website, verbatim (a hint for staff — spec §5.4).
   * @example "ROOM10"
   */
  requestedDiscountCode?: string | null;
  /** The resource-rate discount staff chose, or null; `appliedDiscount` is the one really used. */
  discount?: BookingDiscountDto | null;
  /**
   * The one discount taken off the room. Null when nothing was, while PENDING, and on bookings
   * priced before it was kept: show `discount` for those.
   */
  appliedDiscount?: QuoteDiscountDto | null;
  /**
   * The voucher used on it. Null when none is, also once the booking is cancelled or made free: it can be used again.
   * @example "K7PM-4XQ2"
   */
  voucherCode?: string | null;
  /** Room, discount and extras added up: lists and pages show it and never work it out (DECISIONS #243). */
  value: BookingValueDto;
  /**
   * Complimentary: no credits, no charges (spec 2026-08-28).
   * @example false
   */
  isFree: boolean;
  freeReason?: BookingFreeReason | null;
  /**
   * The date of creation of the resource
   * @format date-time
   * @example "2025-05-25T10:03:33.169Z"
   */
  createdAt: string;
  /**
   * The date of the last update of the resource
   * @format date-time
   * @example "2025-05-25T10:03:33.169Z"
   */
  updatedAt: string;
}

export type BookingSortBy = "startsAt" | "createdAt";

export interface BookingStatusCountDto {
  status: BookingStatus;
  /** @example 12 */
  count: number;
  /**
   * Their priceHt summed. Which statuses count as money is the caller's
   * call — cancelled is money released, no_show is money kept.
   * @example 480
   */
  valueHt: number;
}

export interface BookingSourceCountDto {
  source: BookingSource;
  /** @example 4 */
  count: number;
}

export interface BookingResourceCountDto {
  /** @format uuid */
  resourceId: string;
  /** @example "Alpha Room" */
  name: string;
  /** @example 9 */
  count: number;
}

export interface BookingWeekStatsDto {
  /**
   * Monday of the week, as a business date in Africa/Tunis.
   * @example "2026-08-24"
   */
  week: string;
  /**
   * Bookings taken that week, by when they were created.
   * @example 6
   */
  created: number;
  /**
   * Bookings whose slot starts that week, by startsAt.
   * @example 4
   */
  starting: number;
  /**
   * Their priceHt summed; credit-covered bookings contribute 0.
   * @example 320
   */
  bookedValueHt: number;
}

export interface BookingStatsDto {
  /** Every status, always — a zero reads as empty, a gap reads as broken. */
  byStatus: Array<BookingStatusCountDto>;
  bySource: Array<BookingSourceCountDto>;
  /** @example 42 */
  total: number;
  /**
   * Sum of priceHt; credit-covered bookings (NULL price) contribute 0.
   * @example 1240.5
   */
  bookedValueHt: number;
  byResource: Array<BookingResourceCountDto>;
  /**
   * The last eight weeks, oldest first, always all eight: a quiet week reads as
   * zero rather than going missing.
   */
  byWeek: Array<BookingWeekStatsDto>;
}

export interface AmenitySummaryDto {
  /** @format uuid */
  id: string;
  /** @example "Screen" */
  name: string;
  /** @example "tv" */
  icon: string | null;
}

export interface CalendarResourceSummaryDto {
  /** @format uuid */
  id: string;
  /** @example "Alpha Room" */
  name: string;
  /** @example 8 */
  capacity: number;
  imageUrl: string | null;
  /** @format uuid */
  resourceTypeId: string;
  bookingMode: BookingMode;
  /** @example 60 */
  minDurationMin: number | null;
  /** @example 480 */
  maxDurationMin: number | null;
  /** @example 24 */
  cancellationHours: number;
  amenities: Array<AmenitySummaryDto>;
}

export interface AvailabilityDayDto {
  /** @example "2026-07-13" */
  date: string;
  /** Bookable windows that day (booking_times ?? location hours). */
  windows: Array<TimeWindowDto>;
}

export interface CalendarBlockDto {
  /** @format uuid */
  bookingId: string;
  /** @format date-time */
  startsAt: string;
  /** @format date-time */
  endsAt: string;
  status: BookingStatus;
  title: string | null;
  /**
   * Resolved server-side; the grid must not re-derive it from ids.
   * @example "Amel Ben Ali"
   */
  customerName: string | null;
  source: BookingSource;
  /**
   * When staff marked the people as arrived.
   * @format date-time
   */
  arrivedAt: string | null;
  /**
   * TTC in dinars still to be paid, as on the booking list (DECISIONS #181).
   * @example 35.7
   */
  unpaidTtc: number;
}

export interface CalendarClosureDto {
  /** @format uuid */
  id: string;
  /** @format date-time */
  startsAt: string;
  /** @format date-time */
  endsAt: string;
  /** @example "New carpet" */
  reason: string;
}

export interface CalendarResourceDto {
  resource: CalendarResourceSummaryDto;
  days: Array<AvailabilityDayDto>;
  blocks: Array<CalendarBlockDto>;
  closures: Array<CalendarClosureDto>;
}

export interface BookingCalendarDto {
  /** @format date-time */
  from: string;
  /** @format date-time */
  to: string;
  /**
   * IANA zone of the location this grid belongs to. The time axis is
   * drawn in it — clients must not fall back to the browser's zone.
   * @example "Europe/Lisbon"
   */
  timezone: string;
  resources: Array<CalendarResourceDto>;
}

export interface NewPersonDto {
  /** @example "Mohamed Ali May" */
  fullName: string;
  /**
   * Required without a phone. One a member already has → 409 member_email_taken.
   * @example "mohamed@example.tn"
   */
  email?: string;
  /**
   * Required without an email.
   * @example "+21622123456"
   */
  phone?: string;
}

export interface CreateBookingDto {
  /** @format uuid */
  resourceId: string;
  /**
   * Customer (member XOR company XOR `newPerson`) — staff/admin only;
   * member-role callers book for themselves and must omit all three.
   * @format uuid
   */
  memberId?: string;
  /** @format uuid */
  companyId?: string;
  /** Someone not on record yet: added as a member together with the booking. */
  newPerson?: NewPersonDto;
  /** @example "2026-07-14T09:00:00Z" */
  startsAt: string;
  /** @example "2026-07-14T11:00:00Z" */
  endsAt: string;
  /** @example "Sprint planning" */
  title?: string;
  notes?: string;
  /**
   * Names of the people who come. On an update they replace the ones there; `[]` removes all.
   * @example ["Amira Trabelsi"]
   */
  guests?: Array<string>;
  /** Extras offered by the booked resource's rates (§6.3). */
  extraIds?: Array<string>;
  /**
   * Staff/admin only: waive the room AND the extras, consume no
   * credits. Requires `freeReason`.
   * @example false
   */
  isFree?: boolean;
  freeReason?: BookingFreeReason;
  /**
   * Staff-picked discount: an active, in-window resource_rate discount, else
   * 404 discount_not_found or 422 discount_not_eligible.
   * @format uuid
   */
  discountId?: string;
  /**
   * Staff only (403 `voucher_staff_only`), as typed, not with a `discountId`. Used when the booking is
   * saved and only if no other discount takes off more; else it stays open.
   * @example "K7PM-4XQ2"
   */
  voucherCode?: string | null;
  /**
   * Whether the customer's credits may pay. Staff have to say so: omitted, they
   * are not used. A member's own booking uses them unless false (DECISIONS #175).
   * @example true
   */
  useCredits?: boolean;
}

export interface QuoteConsumptionDto {
  /** @format uuid */
  membershipId: string;
  /**
   * room_hour credits taken from this membership.
   * @example 2
   */
  amount: number;
}

/** Which rate audience applies to the charged remainder. */
export type RateAudience = "member" | "visitor";

export interface BookingQuoteDto {
  /** @format uuid */
  resourceId: string;
  /**
   * Resource type of the booked resource — the credit scope consumed.
   * @format uuid
   */
  resourceTypeId: string;
  bookingMode: BookingMode;
  /**
   * Billable units: ceil(duration / hour|day).
   * @example 2
   */
  units: number;
  /**
   * Units covered by room_hour credits (FIFO across memberships).
   * @example 2
   */
  creditsCovered: number;
  /** @example 0 */
  chargedUnits: number;
  consumptionPlan: Array<QuoteConsumptionDto>;
  /** Which rate audience applies to the charged remainder. */
  audience?: RateAudience | null;
  /**
   * NULL when fully credit-covered (§4.11).
   * @example null
   */
  priceHt?: number | null;
  /** @example 19 */
  vatRate?: number | null;
  /** @example null */
  totalTtc?: number | null;
  /**
   * Room line at list price for the charged units (pro-rated frozen list when confirming a website request); null when free.
   * @example 40
   */
  roomListHt?: number | null;
  /** The one discount applied to the room line, or null. priceHt/totalTtc are already net. */
  discount?: QuoteDiscountDto | null;
  /**
   * Whether the discount code targets the winning rate, win or lose. False
   * makes confirm refuse with 422; null when no code was given or nothing priced.
   * @example null
   */
  codeDiscountApplies?: boolean | null;
  /**
   * Whether the booking would use the voucher sent: false when another discount takes off more,
   * credits pay all, or the booking is free. Null when none was sent.
   * @example null
   */
  voucherApplies?: boolean | null;
  /** Flat per-booking add-ons (§6.3) — never credit-covered. */
  extras: Array<QuoteExtraDto>;
  /**
   * priceHt + the sum of extras' priceHt (0 when fully free).
   * @example 90
   */
  grandTotalHt: number;
  /**
   * totalTtc + the sum of extras' totalTtc (0 when fully free).
   * @example 107.1
   */
  grandTotalTtc: number;
}

export interface BookingPriceOptionDto {
  /**
   * All credits the booking then uses, those it already used included.
   * @example 2
   */
  credits: number;
  /**
   * The room after its discount; null when credits cover it.
   * @example 40
   */
  roomHt: number | null;
  /** @example 47.6 */
  roomTtc: number | null;
  extras: Array<QuoteExtraDto>;
  /** @example 65 */
  totalHt: number;
  /** @example 77.35 */
  totalTtc: number;
}

export interface BookingCreditSourceDto {
  /** @format uuid */
  membershipId: string;
  /** @example "Full time +" */
  planName: string;
  /**
   * What it has left now, before this booking takes any more.
   * @example 8
   */
  available: number;
}

export interface BookingCreditChoiceDto {
  /**
   * Credits it would take on top of those it already uses; 0 = nothing to ask.
   * @example 2
   */
  newCredits: number;
  /**
   * Hours booked, so what the credits do not cover is known.
   * @example 2
   */
  hours: number;
  withCredits: BookingPriceOptionDto | null;
  /** Null when the room has no price, so only credits can pay for it. */
  withoutCredits: BookingPriceOptionDto | null;
  sources: Array<BookingCreditSourceDto>;
  /**
   * The issued invoice the room is already on: using credits then adds a correction.
   * @example "HS-2026-0018"
   */
  invoiceNumber: string | null;
}

export interface UpdateBookingDto {
  /** @example "Sprint planning" */
  title?: string;
  notes?: string;
  /**
   * Names of the people who come. On an update they replace the ones there; `[]` removes all.
   * @example ["Amira Trabelsi"]
   */
  guests?: Array<string>;
  /** Extras offered by the booked resource's rates (§6.3). */
  extraIds?: Array<string>;
  /**
   * Staff/admin only: waive the room AND the extras, consume no
   * credits. Requires `freeReason`.
   * @example false
   */
  isFree?: boolean;
  freeReason?: BookingFreeReason;
  /**
   * Whether the customer's credits may pay. Staff have to say so: omitted, they
   * are not used. A member's own booking uses them unless false (DECISIONS #175).
   * @example true
   */
  useCredits?: boolean;
  status?: "no_show";
  /**
   * Omitted = unchanged, null = no discount, which does not take a voucher off; else 404 discount_not_found
   * or 422 discount_not_eligible. CONFIRMED: money re-run; PENDING: stored for confirm.
   * @format uuid
   */
  discountId?: string | null;
  /**
   * Staff only. Omitted, or the one it has = kept while it wins, also past its last day; null = taken off.
   * Another, a `discountId`, or the booking made free opens it again. PENDING: 422 `voucher_at_confirm`.
   * @example "K7PM-4XQ2"
   */
  voucherCode?: string | null;
  /**
   * Reschedule: both times or neither (`reschedule_requires_both`). The
   * resource never moves (rate, extras and credits depend on it).
   * @example "2026-08-26T09:00:00Z"
   */
  startsAt?: string;
  /** @example "2026-08-26T11:00:00Z" */
  endsAt?: string;
}

export interface ConfirmBookingDto {
  /**
   * Staff/admin only: waive the room AND the extras, consume no
   * credits. Requires `freeReason`.
   * @example false
   */
  isFree?: boolean;
  freeReason?: BookingFreeReason;
  /**
   * Whether the customer's credits may pay. Staff have to say so: omitted, they
   * are not used. A member's own booking uses them unless false (DECISIONS #175).
   * @example true
   */
  useCredits?: boolean;
  /**
   * Staff-picked discount; wins over `discountCode`, null drops any. Omitting both keeps the one set while
   * PENDING, re-checked only for rate scope and full credit cover (422 discount_not_eligible), not status or window.
   * @format uuid
   */
  discountId?: string | null;
  /**
   * Code to apply: the requested one keeps it, another replaces it; null or omitted applies none, though omitting
   * both keeps the stored discount. Not an active, in-window resource-rate code for this resource → 422 discount_code_invalid.
   * @example "ROOM10"
   */
  discountCode?: string | null;
  /**
   * A voucher, as typed, not with another choice (422 `discount_or_voucher`). Used only if no other
   * discount takes off more; else it stays open.
   * @example "K7PM-4XQ2"
   */
  voucherCode?: string | null;
}

export interface BookingCreditReturnSourceDto {
  /** @format uuid */
  membershipId: string;
  /** @example "Full time +" */
  planName: string;
  /** @example 2 */
  credits: number;
  /**
   * How many of them can no longer be used: they ran out, or the plan ended.
   * @example 0
   */
  lost: number;
}

export interface BookingCreditReturnDto {
  /** The price now, with the credits. */
  withCredits: BookingPriceOptionDto;
  withoutCredits: BookingPriceOptionDto;
  sources: Array<BookingCreditReturnSourceDto>;
}

export interface BookingCreditOptionsDto {
  /** Null when no fitting credits are left, or the booking can no longer change. */
  use: BookingCreditChoiceDto | null;
  /** Null when it uses none, has no price in money, or can no longer change. */
  giveBack: BookingCreditReturnDto | null;
}

export interface SetBookingCreditsDto {
  /**
   * true uses all the credits that fit; false gives back those it uses.
   * @example true
   */
  useCredits: boolean;
}

export interface CancelBookingDto {
  /**
   * Why it is declined or cancelled. Kept for staff, sent to nobody.
   * @maxLength 500
   * @example "Closed that day"
   */
  reason?: string;
  /**
   * Also closes the open lead of a website request as lost, with the same reason. Ignored
   * from a member (DECISIONS #261).
   * @default false
   */
  closeLead?: boolean;
}

export interface SetArrivalDto {
  /** @example true */
  arrived: boolean;
}

export interface BringBackPreviewDto {
  /** Confirmed again, or waiting for an answer again. */
  status: BookingStatus;
  /** Its price with and without credits; both null for one that waits. */
  choice: BookingCreditChoiceDto;
  /**
   * The voucher it had that cannot be used again, so the price is without it.
   * @example "K7PM-4XQ2"
   */
  voucherLost: string | null;
  /**
   * The document that billed it and was refunded, so its price is billed again.
   * @example "HS-2027-0049"
   */
  refundedInvoice: string | null;
}

export interface BringBackBookingDto {
  /**
   * Whether the customer's credits may pay. Staff have to say so: omitted, they
   * are not used. A member's own booking uses them unless false (DECISIONS #175).
   * @example true
   */
  useCredits?: boolean;
}

export interface BookedRoomDto {
  /** @format uuid */
  id: string;
  /** @example "Alpha Room" */
  name: string;
  /** @example "Meeting room" */
  typeName: string;
  /** @example "meeting_room" */
  typeSlug: string;
  /** @example 8 */
  capacity: number;
  amenities: Array<AmenitySummaryDto>;
}

export interface BookedExtraDto {
  /** @format uuid */
  extraId: string;
  /** @example "Catering" */
  name: string;
  /** @example 50 */
  priceHt: number;
  /** @example 7 */
  vatRate: number;
  /** @example 53.5 */
  totalTtc: number;
  /**
   * Name of its drawing in the catalog of today; null when it has none.
   * @example "utensils"
   */
  icon: string | null;
}

export interface BookingRequestDto {
  /**
   * Unique identifier
   * @format uuid
   * @example "9df3cd63-ad9a-48fb-8d48-2744da103c39"
   */
  id: string;
  /**
   * The name typed with a website request, which may differ from the member's.
   * @example "Sami Ben Salah"
   */
  contactName: string | null;
  /**
   * The phone typed with a website request. Null when none was typed.
   * @example "+21622123456"
   */
  contactPhone: string | null;
  /**
   * The company typed with a website request. Null when none was typed.
   * @example "Acme SARL"
   */
  contactCompany: string | null;
}

export interface BookingDetailsDto {
  /**
   * Unique identifier
   * @format uuid
   * @example "9df3cd63-ad9a-48fb-8d48-2744da103c39"
   */
  id: string;
  /** @format uuid */
  resourceId: string;
  resource: BookedRoomDto;
  /** @format uuid */
  memberId?: string | null;
  member?: PersonRefDto | null;
  /** @format uuid */
  companyId?: string | null;
  company?: CompanyRefDto | null;
  /**
   * Who paid, when not who it was for (#86): an employee's booking drawn on the
   * company's pooled credits. `companyId` stays null; `?companyId` matches either.
   * @format uuid
   */
  billedCompanyId?: string | null;
  /** @format date-time */
  startsAt: string;
  /** @format date-time */
  endsAt: string;
  status: BookingStatus;
  /**
   * NULL = fully credit-covered (§4.11).
   * @example null
   */
  priceHt?: number | null;
  /**
   * The room at list price, before the discount. Equals `priceHt` with no
   * discount or while PENDING; null when free or fully credit-covered.
   * @example 40
   */
  roomListHt?: number | null;
  /**
   * The list only, and only for staff: what is still to be paid, TTC in dinars, invoiced
   * or not. 0 when paid or when nothing was charged (DECISIONS #181).
   * @example 47.6
   */
  unpaidTtc?: number;
  source: BookingSource;
  title?: string | null;
  notes?: string | null;
  /**
   * When staff marked the people as arrived (DECISIONS #207).
   * @format date-time
   */
  arrivedAt: string | null;
  /**
   * Names of the people who come (DECISIONS #206).
   * @example ["Amira Trabelsi"]
   */
  guests: Array<string>;
  /**
   * Why it was declined or cancelled, when somebody said so (DECISIONS #203).
   * @example "Closed that day"
   */
  cancelReason: string | null;
  /** What a cancelled booking was. Null on others, and when it was cancelled before this was kept (DECISIONS #277). */
  statusBeforeCancel: BookingStatus | null;
  /** Snapshot of the extras priced at booking time (§6.3). */
  extras?: Array<BookedExtraDto>;
  /**
   * Discount code typed on the website, verbatim (a hint for staff — spec §5.4).
   * @example "ROOM10"
   */
  requestedDiscountCode?: string | null;
  /** The resource-rate discount staff chose, or null; `appliedDiscount` is the one really used. */
  discount?: BookingDiscountDto | null;
  /**
   * The one discount taken off the room. Null when nothing was, while PENDING, and on bookings
   * priced before it was kept: show `discount` for those.
   */
  appliedDiscount?: QuoteDiscountDto | null;
  /**
   * The voucher used on it. Null when none is, also once the booking is cancelled or made free: it can be used again.
   * @example "K7PM-4XQ2"
   */
  voucherCode?: string | null;
  /** Room, discount and extras added up: lists and pages show it and never work it out (DECISIONS #243). */
  value: BookingValueDto;
  /**
   * Complimentary: no credits, no charges (spec 2026-08-28).
   * @example false
   */
  isFree: boolean;
  freeReason?: BookingFreeReason | null;
  /** The credits that it used. */
  credits: Array<CreditTransactionDto>;
  creditOptions: BookingCreditOptionsDto;
  /** The opportunity of a website booking; null for any other. */
  request: BookingRequestDto | null;
  /** The room on the day on which the booking starts. No `resources` when it can no longer be booked. */
  day: BookingCalendarDto;
  /**
   * The date of creation of the resource
   * @format date-time
   * @example "2025-05-25T10:03:33.169Z"
   */
  createdAt: string;
  /**
   * The date of the last update of the resource
   * @format date-time
   * @example "2025-05-25T10:03:33.169Z"
   */
  updatedAt: string;
}

export interface BookedSlotDto {
  /** @format date-time */
  startsAt: string;
  /** @format date-time */
  endsAt: string;
  /**
   * PENDING (a website request awaiting staff) or CONFIRMED; both hold the slot,
   * so draw a pending hold apart to tell "taken" from "asked for".
   */
  status: BookingStatus;
  /**
   * The room is out of use then, instead of booked.
   * @example false
   */
  blocked: boolean;
}

export interface BookingGapDto {
  /** @format date-time */
  startsAt: string;
  /** @format date-time */
  endsAt: string;
}

export interface AvailabilityDto {
  /** @format uuid */
  resourceId: string;
  /**
   * IANA zone of the resource's location; the wall-clock windows in `days[]`
   * only mean anything in this zone.
   * @example "Europe/Lisbon"
   */
  timezone: string;
  bookingMode: BookingMode;
  /** @example 60 */
  minDurationMin?: number | null;
  /** @example 480 */
  maxDurationMin?: number | null;
  /**
   * Hours ahead that members and visitors must book; null is no limit.
   * @example 2
   */
  minNoticeHours: number | null;
  /**
   * Days ahead that members and visitors may book, counted at the location; null is no limit.
   * @example 60
   */
  maxAdvanceDays: number | null;
  /** @example 24 */
  cancellationHours: number;
  days: Array<AvailabilityDayDto>;
  /** Bookings, requests and blocks overlapping the range, clipped to it. */
  bookings: Array<BookedSlotDto>;
  /** Times the gap between bookings keeps free: refused to members and visitors, open to staff. */
  gaps: Array<BookingGapDto>;
}

export interface RoomBlockDto {
  /**
   * Unique identifier
   * @format uuid
   * @example "9df3cd63-ad9a-48fb-8d48-2744da103c39"
   */
  id: string;
  /** @format uuid */
  resourceId: string;
  /** @format date-time */
  startsAt: string;
  /** @format date-time */
  endsAt: string;
  /** @example "New carpet" */
  reason: string;
  /**
   * The date of creation of the resource
   * @format date-time
   * @example "2025-05-25T10:03:33.169Z"
   */
  createdAt: string;
  /**
   * The date of the last update of the resource
   * @format date-time
   * @example "2025-05-25T10:03:33.169Z"
   */
  updatedAt: string;
}

export interface CreateRoomBlockDto {
  /** @format uuid */
  resourceId: string;
  /** @example "2027-01-11T08:00:00Z" */
  startsAt: string;
  /**
   * EXCLUSIVE end instant.
   * @example "2027-01-13T17:00:00Z"
   */
  endsAt: string;
  /**
   * @maxLength 200
   * @example "New carpet"
   */
  reason: string;
}

export interface UpdateRoomBlockDto {
  /** @example "2027-01-11T08:00:00Z" */
  startsAt?: string;
  /**
   * EXCLUSIVE end instant.
   * @example "2027-01-13T17:00:00Z"
   */
  endsAt?: string;
  /**
   * @maxLength 200
   * @example "New carpet"
   */
  reason?: string;
}

export type OpportunityInterest =
  | "coworking"
  | "domiciliation"
  | "private_office"
  | "meeting_room"
  | "free_day"
  | "other";

export type OpportunityStage = "new" | "contacted" | "tour" | "quote" | "won" | "lost";

export interface OpportunityPlanDto {
  /** @format uuid */
  id: string;
  /** @example "Full time" */
  name: string;
  /**
   * Price excluding VAT, in dinars (200 = 200 TND).
   * @example 200
   */
  priceHt: number;
  /**
   * In percent.
   * @example 19
   */
  vatRate: number;
}

export interface OpportunityResourceTypeDto {
  /** @format uuid */
  id: string;
  /** @example "Hot Desk" */
  name: string;
}

export interface RequestedExtraDto {
  /** @format uuid */
  extraId: string;
  /** @example "Locker" */
  name: string;
  /**
   * Price excluding VAT, in dinars (30 = 30 TND).
   * @example 30
   */
  priceHt: number;
  /**
   * VAT rate as a percentage (19 = 19%, 20.5 = 20.5%).
   * @example 19
   */
  vatRate: number;
}

export interface OpportunityBookingDto {
  /** @format uuid */
  id: string;
  /** @format date-time */
  startsAt: string;
  /** @format date-time */
  endsAt: string;
  status: BookingStatus;
  /** @example "Meeting Room" */
  resourceName: string;
  /**
   * The IANA zone of the booked space's location, to show the times in.
   * @example "Africa/Tunis"
   */
  timezone: string;
}

export interface OpportunityDto {
  /**
   * Unique identifier
   * @format uuid
   * @example "9df3cd63-ad9a-48fb-8d48-2744da103c39"
   */
  id: string;
  /** @format uuid */
  memberId: string;
  member: PersonRefDto;
  interest: OpportunityInterest;
  stage: OpportunityStage;
  /** @example 240 */
  expectedValue?: number | null;
  /** @example "website" */
  source?: string | null;
  notes?: string | null;
  /** @format date-time */
  closedAt?: string | null;
  /**
   * Why it was lost. NULL when nobody said, and at any other stage.
   * @example "Too far from home"
   */
  lostReason: string | null;
  /**
   * The plan a website visitor requested. NULL otherwise.
   * @format uuid
   */
  requestedPlanId?: string | null;
  requestedPlan?: OpportunityPlanDto | null;
  /**
   * The specific space the visitor or staff requested. NULL otherwise.
   * @format uuid
   */
  requestedResourceId?: string | null;
  requestedResource?: ResourceRefDto | null;
  /** The type of space a website visitor asked for, when any desk of it will do. */
  requestedResourceType: OpportunityResourceTypeDto | null;
  /**
   * Until when the website keeps the space asked for, unless the opportunity closes before.
   * Null when nothing is kept.
   * @format date-time
   */
  heldUntil: string | null;
  /** Paid add-ons selected with the requested plan. */
  requestedExtras: Array<RequestedExtraDto>;
  /**
   * The PLAN FEE ONLY part of the requested-plan quote (`expectedValue` adds the extras),
   * the figure for `CreateMembershipDto.priceHt` at conversion. Null when not from a plan request.
   * @example 200
   */
  requestedPlanPriceHt?: number | null;
  /**
   * The code the visitor typed, trimmed and upper-cased but never validated or priced;
   * staff keep or drop it at onboarding. Null when no code was given.
   * @example "SUMMER26"
   */
  requestedDiscountCode?: string | null;
  /**
   * The day the visitor asked for (trial day, meeting, move-in), a YYYY-MM-DD
   * business date: a wish to confirm, not a booking. Null when none was given.
   * @format date
   * @example "2026-09-15"
   */
  requestedDate?: string | null;
  /**
   * The inclusive last day asked for, a YYYY-MM-DD business date. Null when none was given.
   * @format date
   * @example "2026-09-30"
   */
  requestedEndDate?: string | null;
  booking?: OpportunityBookingDto | null;
  /**
   * The public plan offer live when the website quoted this request (#51, #52), to apply at
   * conversion; not the visitor's own `requestedDiscountCode`. Null when none applied.
   * @example "DOCSHOT25"
   */
  publicOfferCode?: string | null;
  /**
   * The name typed with a website request, which may differ from the member's.
   * @example "Sami Ben Salah"
   */
  contactName: string | null;
  /**
   * The phone typed with a website request. Null when none was typed.
   * @example "+21622123456"
   */
  contactPhone: string | null;
  /**
   * The company typed with a website request. Null when none was typed.
   * @example "Acme SARL"
   */
  contactCompany: string | null;
  /**
   * The space asked for on the website was taken at the time, and free again soon.
   * @example false
   */
  onWaitingList: boolean;
  /**
   * The date of creation of the resource
   * @format date-time
   * @example "2025-05-25T10:03:33.169Z"
   */
  createdAt: string;
  /**
   * The date of the last update of the resource
   * @format date-time
   * @example "2025-05-25T10:03:33.169Z"
   */
  updatedAt: string;
}

export interface OpportunityStageStatsDto {
  stage: OpportunityStage;
  /**
   * Leads sitting in this stage; every stage is present, zero included.
   * @example 3
   */
  count: number;
  /**
   * Their expected value summed, excluding VAT, in dinars. Which stages count
   * as pipeline is the caller's call (won is money made, lost is money gone).
   * @example 450
   */
  expectedValue: number;
}

export interface OpportunitySourceStatsDto {
  /**
   * Where the lead came from: free text, as stored on the leads.
   * @example "website"
   */
  source: string;
  /** @example 7 */
  count: number;
}

export interface OpportunityWeekStatsDto {
  /**
   * Monday of the week, as a business date in Africa/Tunis.
   * @example "2026-08-24"
   */
  week: string;
  /**
   * Leads opened that week.
   * @example 4
   */
  created: number;
  /**
   * Leads closed won that week — by when they closed, not when they opened.
   * @example 1
   */
  won: number;
  /** @example 0 */
  lost: number;
  /**
   * Expected value of the leads opened that week, excluding VAT, in dinars.
   * @example 800
   */
  value: number;
}

export interface OpportunityStatsDto {
  byStage: Array<OpportunityStageStatsDto>;
  /**
   * Every source present in the data, busiest first: the options a source filter
   * can offer. Leads without a source are left out.
   */
  bySource: Array<OpportunitySourceStatsDto>;
  /** The last eight weeks, oldest first, always all eight; an empty week reads 0. */
  byWeek: Array<OpportunityWeekStatsDto>;
}

export interface CreateOpportunityDto {
  /**
   * Exactly one of `memberId` and `newPerson`, else 422 person_xor_violation.
   * @format uuid
   */
  memberId?: string;
  /** Someone not on record yet: added as a member together with the opportunity. */
  newPerson?: NewPersonDto;
  interest: OpportunityInterest;
  /** @default "new" */
  stage?: OpportunityStage;
  /** @example 240 */
  expectedValue?: number;
  /** @example "walk-in" */
  source?: string;
  notes?: string;
  /**
   * Why it was lost; kept only at the stage `lost`.
   * @maxLength 500
   * @example "Too far from home"
   */
  lostReason?: string;
  /**
   * The plan a website visitor requested.
   * @format uuid
   */
  requestedPlanId?: string;
  /**
   * The specific space the visitor or staff requested.
   * @format uuid
   */
  requestedResourceId?: string;
  /** Paid add-ons selected with the requested plan. */
  requestedExtras?: Array<RequestedExtraDto>;
  /**
   * The PLAN FEE ONLY portion of the requested-plan quote (distinct from
   * `expectedValue`, which also includes extras).
   * @example 200
   */
  requestedPlanPriceHt?: number;
  /**
   * Discount code typed on the website (spec §5.4): stored trimmed and
   * upper-cased, never validated or priced.
   * @example "SUMMER26"
   */
  requestedDiscountCode?: string;
  /**
   * The day the visitor asked for, as a YYYY-MM-DD business date.
   * @format date
   * @example "2026-09-15"
   */
  requestedDate?: string;
  /**
   * The inclusive last day asked for, as a YYYY-MM-DD business date.
   * @format date
   * @example "2026-09-30"
   */
  requestedEndDate?: string;
  /**
   * The public plan offer live when the website quoted the request (#52).
   * @example "DOCSHOT25"
   */
  publicOfferCode?: string;
}

export interface UpdateOpportunityDto {
  /**
   * Exactly one of `memberId` and `newPerson`, else 422 person_xor_violation.
   * @format uuid
   */
  memberId?: string;
  interest?: OpportunityInterest;
  /** @default "new" */
  stage?: OpportunityStage;
  /** Paid add-ons selected with the requested plan. */
  requestedExtras?: Array<RequestedExtraDto>;
  /** @example 240 */
  expectedValue?: number | null;
  /** @example "walk-in" */
  source?: string | null;
  notes?: string | null;
  /**
   * Why it was lost; kept only at the stage `lost`, and forgotten when it is left.
   * @maxLength 500
   * @example "Too far from home"
   */
  lostReason?: string | null;
  /** @format uuid */
  requestedPlanId?: string | null;
  /** @format uuid */
  requestedResourceId?: string | null;
  /** @example 200 */
  requestedPlanPriceHt?: number | null;
  /**
   * Staff can clear the requested code on the opportunity itself.
   * @example "SUMMER26"
   */
  requestedDiscountCode?: string | null;
  /**
   * A date the lead no longer wants is cleared with null.
   * @format date
   * @example "2026-09-15"
   */
  requestedDate?: string | null;
  /**
   * The inclusive last day, as a YYYY-MM-DD business date; cleared with null.
   * @format date
   * @example "2026-09-30"
   */
  requestedEndDate?: string | null;
}

export interface MemberMembershipsSummaryDto {
  /** @example 3 */
  total: number;
  /**
   * Memberships whose derived status is active today.
   * @example 1
   */
  active: number;
  /** Newest five by creation. */
  items: Array<MembershipDto>;
}

export interface MemberDayPassesSummaryDto {
  /** @example 2 */
  total: number;
  /** Newest five by creation. */
  items: Array<MembershipDto>;
}

export interface MemberBookingsSummaryDto {
  /**
   * Every booking, past and cancelled ones too.
   * @example 14
   */
  total: number;
  /**
   * Confirmed bookings starting from now.
   * @example 2
   */
  upcoming: number;
  /** Next five upcoming, soonest first. */
  items: Array<BookingDto>;
}

export interface MemberCheckinsSummaryDto {
  /** @example 40 */
  total: number;
  /** The open check-in when the member is on site right now. */
  onSite?: CheckinDto | null;
  /** Last five, newest first. */
  items: Array<CheckinDto>;
}

export interface MemberCreditsSummaryDto {
  /** Per-membership balances, as `GET /credits/balances?memberId=` returns them. */
  balances: Array<MembershipCreditBalancesDto>;
  /**
   * Every ledger row they can see, as `GET /credits?memberId=` lists them.
   * @example 21
   */
  total: number;
  /** Last five ledger rows, newest first. */
  recent: Array<CreditTransactionDto>;
}

export interface MemberChargesSummaryDto {
  /** @example 12 */
  total: number;
  /**
   * Charges not yet on an invoice.
   * @example 2
   */
  uninvoiced: number;
  /** Latest five uninvoiced charges. */
  items: Array<ChargeDto>;
}

export interface InvoiceStatusCountDto {
  status: InvoiceStatus;
  /** @example 3 */
  count: number;
}

export interface MemberInvoicesSummaryDto {
  /** @example 9 */
  total: number;
  /**
   * Issued (sent) and not yet paid.
   * @example 1
   */
  open: number;
  /**
   * Sent and past their due date.
   * @example 1
   */
  overdue: number;
  /** Invoices per status; a status without any is left out. */
  byStatus: Array<InvoiceStatusCountDto>;
  /**
   * Σ (totalTtc − paid) over open invoices, in TND.
   * @example 120.5
   */
  outstandingTtc: number;
  /** Latest five open invoices. */
  items: Array<InvoiceDto>;
}

export interface MemberDetailsDto {
  /**
   * Unique identifier
   * @format uuid
   * @example "9df3cd63-ad9a-48fb-8d48-2744da103c39"
   */
  id: string;
  /** @example "Mohamed Ali May" */
  fullName: string;
  email?: string | null;
  phone?: string | null;
  /** @format uuid */
  companyId?: string | null;
  company?: CompanyRefDto | null;
  /** True if this member receives their company's invoices. */
  isBillingPerson: boolean;
  /** True if this member is their company's contact person. */
  isContactPerson: boolean;
  segment?: MemberSegment | null;
  /**
   * DERIVED, never stored: a `former`/`contact` pin, then memberships, day passes and one-off charges,
   * open opportunities; with none, the company's `drop-in`, else `contact`.
   */
  status: MemberStatus;
  /** Manual lifecycle pin (staff-set via PUT /members/:id/status); null = auto. */
  statusOverride?: MemberStatusOverride | null;
  /** Printed on their own invoices instead of the full name. */
  billingName?: string | null;
  taxId?: string | null;
  billingAddress?: AddressDto | null;
  notes?: string | null;
  tags: Array<string>;
  metadata: Record<string, any>;
  /** Lists only: the plans that run or start later, by start (DECISIONS #178). */
  currentPlans?: Array<CurrentPlanDto>;
  memberships: MemberMembershipsSummaryDto;
  dayPasses: MemberDayPassesSummaryDto;
  bookings: MemberBookingsSummaryDto;
  checkins: MemberCheckinsSummaryDto;
  credits: MemberCreditsSummaryDto;
  charges: MemberChargesSummaryDto;
  invoices: MemberInvoicesSummaryDto;
  /**
   * The date of creation of the resource
   * @format date-time
   * @example "2025-05-25T10:03:33.169Z"
   */
  createdAt: string;
  /**
   * The date of the last update of the resource
   * @format date-time
   * @example "2025-05-25T10:03:33.169Z"
   */
  updatedAt: string;
}

export interface CompanyMembersSummaryDto {
  /** @example 8 */
  total: number;
  /**
   * Members whose derived status is active.
   * @example 6
   */
  active: number;
  /** Newest five by creation. */
  items: Array<MemberDto>;
}

export interface CompanyDetailsDto {
  /**
   * Unique identifier
   * @format uuid
   * @example "9df3cd63-ad9a-48fb-8d48-2744da103c39"
   */
  id: string;
  /** @example "Acme Consulting SARL" */
  name: string;
  /**
   * Tunisian matricule fiscal.
   * @example "1234567/A/M/000"
   */
  taxId?: string | null;
  /** @example "2026-08-01" */
  startDate?: string | null;
  billingName?: string | null;
  registrationNumber?: string | null;
  billingAddress?: AddressDto | null;
  email?: string | null;
  phone?: string | null;
  description?: string | null;
  website?: string | null;
  /**
   * DERIVED status (OfficeRnD vocabulary) — computed from membership,
   * charge and opportunity data, never stored, never manually set.
   */
  status: CompanyStatus;
  tags: Array<string>;
  metadata: Record<string, any>;
  /** Lists only: the plans that run or start later, by start (DECISIONS #178). */
  currentPlans?: Array<CurrentPlanDto>;
  /**
   * Lists only: its members, deleted ones aside.
   * @example 4
   */
  memberCount?: number;
  members: CompanyMembersSummaryDto;
  memberships: MemberMembershipsSummaryDto;
  bookings: MemberBookingsSummaryDto;
  credits: MemberCreditsSummaryDto;
  charges: MemberChargesSummaryDto;
  invoices: MemberInvoicesSummaryDto;
  /**
   * The date of creation of the resource
   * @format date-time
   * @example "2025-05-25T10:03:33.169Z"
   */
  createdAt: string;
  /**
   * The date of the last update of the resource
   * @format date-time
   * @example "2025-05-25T10:03:33.169Z"
   */
  updatedAt: string;
}

export interface OnboardingResultDto {
  membership: MembershipDto;
  /**
   * The space held from day one, or null when the opportunity named none or one that
   * is not given to anybody, such as an open-space seat.
   */
  assignment?: AssignmentDto | null;
  /**
   * The converted opportunity, now stage=won.
   * @format uuid
   */
  opportunityId: string;
}

export interface OnboardLeadDto {
  /** @format uuid */
  opportunityId: string;
  /**
   * First day of the membership (Africa/Tunis business date).
   * @example "2026-09-01"
   */
  startsAt: string;
  /**
   * Optional fixed term: the LAST active day (inclusive), as CreateMembershipDto.endsAt.
   * @example "2027-02-28"
   */
  endsAt?: string;
  /** The discounts of the new membership. */
  discounts?: Array<GivenDiscountDto>;
  /**
   * The member's upcoming confirmed bookings the new credits should pay for, as listed by
   * POST /memberships/coverable-bookings. Omitted or empty covers none.
   */
  creditBookingIds?: Array<string>;
}

export interface MembershipQuoteDto {
  /** @example "Private Office" */
  planName: string;
  /** What the sale would give, as it stands before the first bill; each `id` is empty. */
  discounts: Array<MembershipDiscountDto>;
  lines: Array<MembershipQuotePricedLineDto>;
  /**
   * Plan fee + extras at list price, first cycle.
   * @example 940
   */
  cycleListHt: number;
  /**
   * Sum of the discount lines (≤ 0).
   * @example -188
   */
  cycleDiscountHt: number;
  /**
   * What the first cycle actually costs: cycleListHt + cycleDiscountHt.
   * @example 752
   */
  cycleNetHt: number;
  /**
   * A cycle with only the discounts that last always; for a plan sold once the same as cycleNetHt.
   * @example 752
   */
  usualNetHt: number;
  /**
   * The same with VAT.
   * @example 894.88
   */
  usualNetTtc: number;
  /**
   * Plan and extras deposits together — list price, never discounted.
   * @example 900
   */
  depositHt: number;
  /** @example 0 */
  setupFeeHt: number;
  /**
   * Everything charged at creation: cycleNetHt + depositHt + setupFeeHt.
   * @example 1652
   */
  dueAtCreationHt: number;
  /**
   * VAT of the first cycle, after the discount.
   * @example 136.8
   */
  cycleVat: number;
  /**
   * The first cycle with its VAT: cycleNetHt + cycleVat.
   * @example 856.8
   */
  cycleTtc: number;
  /**
   * The deposits with their VAT.
   * @example 1071
   */
  depositTtc: number;
  /**
   * The setup fee with its VAT.
   * @example 0
   */
  setupFeeTtc: number;
  /**
   * VAT of everything charged at creation.
   * @example 307.8
   */
  dueAtCreationVat: number;
  /**
   * Everything charged at creation with VAT, without the timbre: what a ticket comes to.
   * @example 1927.8
   */
  dueAtCreationTtc: number;
  /**
   * The timbre an invoice for it adds on top; 0 when there is nothing to pay.
   * @example 1
   */
  stampDuty: number;
}

export interface OnboardingQuoteDto {
  /** @format uuid */
  opportunityId: string;
  /**
   * First day of the membership; defaults to today (Africa/Tunis).
   * @example "2026-09-01"
   */
  startsAt?: string;
  /** The discounts of the new membership. */
  discounts?: Array<GivenDiscountDto>;
}

export interface CreateMembershipDto {
  /**
   * The customer; memberId and/or companyId is required. Both = an employee's
   * seat: entitlements are that member's alone and `billTo` decides who pays.
   * @format uuid
   */
  memberId?: string;
  /** @format uuid */
  companyId?: string;
  /**
   * Who receives the charges. Defaults to `company` when a companyId is
   * given, else `member`; must name a customer that is actually set.
   */
  billTo?: MembershipBillTo;
  /** @format uuid */
  planId: string;
  /**
   * First day of the membership (Africa/Tunis business date).
   * @example "2026-08-01"
   */
  startsAt: string;
  /**
   * The LAST active day (inclusive). Omitted = until cancelled, or for a one-off
   * plan until its last credit expires.
   * @example "2027-01-31"
   */
  endsAt?: string;
  /**
   * Renew it without a click. Omitted = true; ignored for a plan paid once.
   * @example true
   */
  autoRenew?: boolean;
  notes?: string;
  /** Plan extras selected at creation (must be attached to the plan). */
  extraIds?: Array<string>;
  /**
   * Overrides the plan price for this membership only; null/omitted = plan price.
   * VAT, deposit and extras are unaffected.
   * @example 180
   */
  priceHt?: number;
  /**
   * Optional custom label; omitted = the plan name is displayed.
   * @example "Office 3 — Acme"
   */
  name?: string;
  /**
   * Overrides the plan's deposit for THIS membership only (0 = waived); extras'
   * deposits are unaffected.
   * @example 100
   */
  deposit?: number;
  /**
   * Overrides the plan's one-time setup fee for THIS membership only (0 = waived);
   * charged once at creation.
   * @example 0
   */
  setupFee?: number;
  /** The discounts to give, one or more; each says which discount or voucher. */
  discounts?: Array<GivenDiscountDto>;
  /**
   * The member's upcoming confirmed bookings the new credits should pay for, as listed by
   * POST /memberships/coverable-bookings. Omitted or empty covers none.
   */
  creditBookingIds?: Array<string>;
  /** The member's open leads this sale answers, marked won with it. Others are left alone. */
  wonOpportunityIds?: Array<string>;
}

export interface QuoteMembershipDto {
  /** @format uuid */
  planId: string;
  /** Plan extras selected at creation (must be attached to the plan). */
  extraIds?: Array<string>;
  /**
   * Overrides the plan price for this membership only; null/omitted = plan price.
   * VAT, deposit and extras are unaffected.
   * @example 180
   */
  priceHt?: number;
  /**
   * Overrides the plan's deposit for THIS membership only (0 = waived); extras'
   * deposits are unaffected.
   * @example 100
   */
  deposit?: number;
  /**
   * Overrides the plan's one-time setup fee for THIS membership only (0 = waived);
   * charged once at creation.
   * @example 0
   */
  setupFee?: number;
  /** The discounts to give, one or more; each says which discount or voucher. */
  discounts?: Array<GivenDiscountDto>;
  /**
   * First day of the membership; defaults to today (Africa/Tunis).
   * @example "2026-09-01"
   */
  startsAt?: string;
}

export interface CoverableBookingsQueryDto {
  /** @format uuid */
  companyId?: string;
  /** @format uuid */
  planId: string;
  /**
   * First day of the membership (Africa/Tunis business date).
   * @example "2026-08-01"
   */
  startsAt: string;
  /**
   * The LAST active day (inclusive). Omitted = until cancelled, or for a one-off
   * plan until its last credit expires.
   * @example "2027-01-31"
   */
  endsAt?: string;
  /** Plan extras selected at creation (must be attached to the plan). */
  extraIds?: Array<string>;
  /**
   * Who will use the plan; a plan a whole company shares covers no booking.
   * @format uuid
   */
  memberId: string;
  /** The bookings chosen so far, to share the credits among them only. Omitted = all. */
  creditBookingIds?: Array<string>;
}

export interface CoverableBookingDto {
  /** @format uuid */
  bookingId: string;
  /** @example "Carthage Room" */
  resourceName: string;
  /** @format date-time */
  startsAt: string;
  /** @format date-time */
  endsAt: string;
  /**
   * Credits it takes; 0 when it is not chosen, or when earlier ones use them up.
   * @example 2
   */
  credits: number;
  /**
   * How much less the booking then costs, in TND before VAT.
   * @example 40
   */
  savingHt: number;
  /**
   * The same with VAT.
   * @example 47.6
   */
  savingTtc: number;
}

export interface ExpenseCategoryRefDto {
  /** @format uuid */
  id: string;
  /** @example "Supplies" */
  name: string;
}

export type ExpenseMethod = "cash" | "card" | "check" | "virement";

export interface ExpenseDto {
  /**
   * Unique identifier
   * @format uuid
   * @example "9df3cd63-ad9a-48fb-8d48-2744da103c39"
   */
  id: string;
  /**
   * The day it was paid, in Tunis time.
   * @format date
   * @example "2026-12-26"
   */
  spentOn: string;
  category: ExpenseCategoryRefDto;
  /**
   * The total on the receipt, in dinars.
   * @example 86.4
   */
  amount: number;
  /** @example "Coffee and cups" */
  description: string;
  method: ExpenseMethod;
  /**
   * The user who recorded it.
   * @format uuid
   */
  recordedBy: string | null;
  /**
   * The date of creation of the resource
   * @format date-time
   * @example "2025-05-25T10:03:33.169Z"
   */
  createdAt: string;
  /**
   * The date of the last update of the resource
   * @format date-time
   * @example "2025-05-25T10:03:33.169Z"
   */
  updatedAt: string;
}

export interface ExpensePageDto {
  results: Array<ExpenseDto>;
  meta: PageMetaDto;
  /**
   * Sum of every expense that matches, not only this page, in dinars. Admins only: absent for staff.
   * @example 618.4
   */
  total?: number;
}

export interface ExpenseStatsDto {
  /**
   * Sum of the expenses dated in the range, in dinars.
   * @example 618.4
   */
  spent: number;
}

export interface CreateExpenseDto {
  /**
   * The total on the receipt, in dinars, up to three decimals.
   * @example 86.4
   */
  amount: number;
  /** @format uuid */
  categoryId: string;
  /**
   * What was bought, and from whom.
   * @example "Coffee and cups"
   */
  description: string;
  /**
   * Today in Tunis when left out; never later than that.
   * @format date
   * @example "2026-12-26"
   */
  spentOn?: string;
  /** @default "cash" */
  method?: ExpenseMethod;
}

export interface UpdateExpenseDto {
  /**
   * The total on the receipt, in dinars, up to three decimals.
   * @example 86.4
   */
  amount?: number;
  /** @format uuid */
  categoryId?: string;
  /**
   * What was bought, and from whom.
   * @example "Coffee and cups"
   */
  description?: string;
  /**
   * Today in Tunis when left out; never later than that.
   * @format date
   * @example "2026-12-26"
   */
  spentOn?: string;
  /** @default "cash" */
  method?: ExpenseMethod;
}

export interface ExpenseCategoryDto {
  /**
   * Unique identifier
   * @format uuid
   * @example "9df3cd63-ad9a-48fb-8d48-2744da103c39"
   */
  id: string;
  /** @example "Supplies" */
  name: string;
  /** @example "Coffee, paper, soap." */
  description: string | null;
  /**
   * Ascending place in the list.
   * @example 5
   */
  sortOrder: number;
  /**
   * The one a new expense starts with; exactly one category has it.
   * @example false
   */
  isDefault: boolean;
  /**
   * The date of creation of the resource
   * @format date-time
   * @example "2025-05-25T10:03:33.169Z"
   */
  createdAt: string;
  /**
   * The date of the last update of the resource
   * @format date-time
   * @example "2025-05-25T10:03:33.169Z"
   */
  updatedAt: string;
}

export interface CreateExpenseCategoryDto {
  /**
   * Unique, whatever its case.
   * @example "Supplies"
   */
  name: string;
  /** @example "Coffee, paper, soap." */
  description?: string | null;
  /**
   * Ascending place in the list.
   * @default 0
   */
  sortOrder?: number;
  /**
   * True makes it the default in place of the current one.
   * @default false
   */
  isDefault?: boolean;
}

export interface UpdateExpenseCategoryDto {
  /**
   * Unique, whatever its case.
   * @example "Supplies"
   */
  name?: string;
  /** @example "Coffee, paper, soap." */
  description?: string | null;
  /**
   * Ascending place in the list.
   * @default 0
   */
  sortOrder?: number;
  /**
   * True makes it the default in place of the current one.
   * @default false
   */
  isDefault?: boolean;
}

export interface RevenueBucketDto {
  /**
   * Month ('2026-07'), day ('2026-07-05') or plan name ('Part time') / charge-kind bucket.
   * @example "2026-07"
   */
  bucket: string;
  /** @example 305 */
  totalHt: number;
  /** @example 57.95 */
  totalVat: number;
  /** @example 362.95 */
  totalTtc: number;
  /** @example 4 */
  chargeCount: number;
}

export interface ReceivedMonthDto {
  /** @example "2026-12" */
  month: string;
  /**
   * Paid in cash, TTC in dinars, before refunds; the same for the other methods.
   * @example 1200
   */
  cash: number;
  /** @example 150 */
  card: number;
  /** @example 0 */
  check: number;
  /** @example 800 */
  virement: number;
  /**
   * Refunds given back in the month, above zero, whatever the method.
   * @example 50
   */
  refundedTtc: number;
  /**
   * The four methods less `refundedTtc`; below zero when more was given back.
   * @example 2100
   */
  receivedTtc: number;
  /**
   * Tax withheld by clients: settles invoices, but is not in `receivedTtc`.
   * @example 17.85
   */
  withheldTtc: number;
}

export interface IncomeMonthDto {
  /** @example "2026-12" */
  month: string;
  /**
   * Fees of plans that renew, less their discounts, HT in dinars.
   * @example 5400
   */
  recurringHt: number;
  /**
   * Every other charge except deposits, HT in dinars.
   * @example 730
   */
  oneOffHt: number;
}

export interface IncomeDto {
  /**
   * What the memberships active today bring in per month, HT in dinars.
   * @example 5400
   */
  recurringNowHt: number;
  /**
   * How many memberships `recurringNowHt` counts.
   * @example 21
   */
  activeRecurring: number;
  months: Array<IncomeMonthDto>;
}

export interface LateInvoicesDto {
  /**
   * Days past the due date of the invoice.
   * @example "1-30"
   */
  age: "1-30" | "31-60" | "61+";
  /** @example 3 */
  count: number;
  /**
   * Still to collect on them, TTC in dinars, payments deducted.
   * @example 386.75
   */
  owedTtc: number;
}

export interface CollectionDto {
  /**
   * Days from issue to the payment that completed the invoice, one decimal; null when none was.
   * @example 12.4
   */
  averageDaysToPay: number | null;
  /**
   * How many invoices were completed in the range.
   * @example 38
   */
  invoicesCounted: number;
  /** Late today, whatever the range: always the three ages, youngest first. */
  late: Array<LateInvoicesDto>;
}

export interface RunningCostsMonthDto {
  /** @example "2026-12" */
  month: string;
  /**
   * Payments received in the month minus refunds given back in it, TTC in dinars; `withholding` left out.
   * @example 8420
   */
  receivedTtc: number;
  /**
   * Expenses of the month, in dinars.
   * @example 1310.5
   */
  spent: number;
}

export interface ExpenseBreakdownDto {
  /** @format uuid */
  categoryId: string;
  /**
   * The category's name today, for past months too.
   * @example "Supplies"
   */
  name: string;
  /** @example "2026-12" */
  month: string;
  /**
   * Spent on this category in the month, in dinars.
   * @example 86.4
   */
  amount: number;
}

export interface ActiveByPlanDto {
  /** @example "Part time" */
  planName: string;
  /** @example 12 */
  activeCount: number;
}

export interface ExpiringMembershipDto {
  /** @format uuid */
  membershipId: string;
  /** @example "Part time" */
  planName: string;
  /** @format uuid */
  memberId?: string | null;
  /**
   * The member's name, resolved server-side (#85).
   * @example "Dali May"
   */
  memberName?: string | null;
  /** @format uuid */
  companyId?: string | null;
  /** @example "Lumina Dev Studio SARL" */
  companyName?: string | null;
  /** @example "2026-08-01" */
  endsAt: string;
}

export interface ChurnCohortDto {
  /**
   * Cohort = membership start month.
   * @example "2026-05"
   */
  cohort: string;
  /** @example 10 */
  started: number;
  /** @example 3 */
  ended: number;
  /**
   * ended / started, 4 decimals.
   * @example 0.3
   */
  churnRate: number;
}

export interface MembershipAnalyticsDto {
  activeByPlan: Array<ActiveByPlanDto>;
  expiring: Array<ExpiringMembershipDto>;
  churnByCohort: Array<ChurnCohortDto>;
}

export interface MembershipMovementDto {
  /** @example "2026-12" */
  month: string;
  /**
   * Memberships whose first day is in the month; one still to start is not counted yet.
   * @example 4
   */
  started: number;
  /**
   * Memberships whose last day is in the month and has passed; a pause is not an end.
   * @example 1
   */
  ended: number;
  /**
   * Active on the last day of the month, today for the current one, 0 for a later one; not paused.
   * @example 27
   */
  activeAtEnd: number;
}

export interface QuietMemberDto {
  /** @format uuid */
  memberId: string;
  /** @example "Dali May" */
  memberName: string;
  /**
   * The plan they come with; with several, the one they have had longest.
   * @example "Full time"
   */
  planName: string;
  /**
   * Null when they never came.
   * @format date-time
   */
  lastCheckinAt: string | null;
  /**
   * Days since the last visit, or since the membership started when that is later.
   * @example 21
   */
  daysSince: number;
}

export interface QuietMembersDto {
  /**
   * Everybody who is quiet, also those past the 50 rows.
   * @example 6
   */
  total: number;
  /** Longest away first, 50 at most. */
  rows: Array<QuietMemberDto>;
}

export interface OpportunityMonthDto {
  /** @example "2026-12" */
  month: string;
  /**
   * Opportunities created in the month; the next three say where they stand today.
   * @example 12
   */
  arrived: number;
  /** @example 4 */
  won: number;
  /** @example 3 */
  lost: number;
  /**
   * Every stage but won and lost.
   * @example 5
   */
  open: number;
}

export interface SourceFiguresDto {
  /**
   * Null for the opportunities without a source.
   * @example "website"
   */
  source: string | null;
  /** @example 20 */
  arrived: number;
  /** @example 6 */
  won: number;
}

export interface InterestFiguresDto {
  interest: OpportunityInterest;
  /** @example 9 */
  arrived: number;
  /** @example 2 */
  won: number;
}

export interface OpportunityFiguresDto {
  months: Array<OpportunityMonthDto>;
  /** Over the whole range, largest `arrived` first. */
  bySource: Array<SourceFiguresDto>;
  /** Over the whole range, largest `arrived` first; only what somebody asked for. */
  byInterest: Array<InterestFiguresDto>;
  /**
   * Hours from arrival to the first stage change, one decimal; null when none is known.
   * @example 5.5
   */
  hoursToFirstContact: number | null;
  /**
   * How many opportunities `hoursToFirstContact` averages.
   * @example 14
   */
  contactedCounted: number;
  /**
   * Days from arrival to won, one decimal; null when none was won.
   * @example 8.2
   */
  daysToWon: number | null;
  /**
   * How many opportunities `daysToWon` averages.
   * @example 6
   */
  wonCounted: number;
}

export type Weekday = "mon" | "tue" | "wed" | "thu" | "fri" | "sat" | "sun";

export interface OpenSpaceDayDto {
  weekday: Weekday;
  /**
   * People there in each of `hours`, on average, one decimal; a day with nobody counts as 0.
   * @example [1.3,2.5,4]
   */
  average: Array<number>;
}

export interface OpenSpaceDto {
  /**
   * Hot-desk seats of today, used for past days too.
   * @example 9
   */
  seats: number;
  /**
   * Tunis clock hours, from the earliest opening of the week to the latest closing.
   * @example [9,10,11]
   */
  hours: Array<number>;
  /** Monday first; a weekday the location never opens is left out. */
  days: Array<OpenSpaceDayDto>;
  /**
   * Of `openDaysCounted`, those with an hour that had as many people as seats.
   * @example 4
   */
  daysAtAllSeats: number;
  /**
   * Days of the range the location opened, from its first check-in ever up to yesterday.
   * @example 22
   */
  openDaysCounted: number;
  /** The weekday with the most people over `hours`, on average; null when nobody came. */
  busiestWeekday: Weekday | null;
  /**
   * The fullest hour of this month, today included, over `seats`, at most 1; null without seats.
   * @example 0.71
   */
  peakShareThisMonth: number | null;
  /**
   * `held` of GET /attendance/seats, for today.
   * @example 7
   */
  seatsSoldToday: number;
}

export interface RoomTypeFiguresDto {
  /** @format uuid */
  resourceTypeId: string;
  /** @example "Meeting Room" */
  name: string;
  /**
   * Active rooms, those hidden from the website included.
   * @example 1
   */
  rooms: number;
  /**
   * Hours the rooms were open for booking since they were created, less `blockedHours`.
   * @example 238
   */
  bookableHours: number;
  /**
   * Open hours the rooms were out of use.
   * @example 2
   */
  blockedHours: number;
  /** @example 41.5 */
  paidHours: number;
  /**
   * Covered by credits in full; one paid in part is in `paidHours`.
   * @example 12
   */
  creditHours: number;
  /** @example 3 */
  freeHours: number;
  /**
   * Room price of the bookings that start in the range, HT in dinars, without extras.
   * @example 830
   */
  incomeHt: number;
}

export interface TrialMonthDto {
  /** @example "2026-12" */
  month: string;
  /**
   * Requests for a free day created in the month.
   * @example 8
   */
  requested: number;
  /**
   * Those of `requested` a trial day is linked to, whenever it was given.
   * @example 5
   */
  requestedCame: number;
  /**
   * People whose first trial day is in the month.
   * @example 6
   */
  came: number;
  /**
   * Those of `came` with a membership or a day pass that starts within 30 days.
   * @example 3
   */
  bought: number;
  /**
   * Those of `bought` with one that is not a day pass.
   * @example 2
   */
  tookMembership: number;
  /**
   * Trial days given to somebody who had one on an earlier day.
   * @example 1
   */
  repeats: number;
  /**
   * The current and the previous month: people can still buy within their 30 days.
   * @example true
   */
  stillCounting: boolean;
}

export interface TrialDaysDto {
  /**
   * Day of the oldest trial day linked to a request; null when none is.
   * @format date
   * @example "2026-12-30"
   */
  linkedSince: string | null;
  months: Array<TrialMonthDto>;
}

export interface DayPassMonthDto {
  /** @example "2026-12" */
  month: string;
  /**
   * Day passes for a day of the month.
   * @example 14
   */
  sold: number;
  /**
   * Those of `sold` with nothing left to pay, `dayPass.payment` of GET /memberships.
   * @example 11
   */
  paid: number;
  /**
   * Price of all `sold` less discounts, paid or not, HT in dinars.
   * @example 352.94
   */
  incomeHt: number;
}

export interface DayPassRegularDto {
  /** @format uuid */
  memberId: string;
  /** @example "Dali May" */
  memberName: string;
  /**
   * Day passes in the last 30 days, today included.
   * @example 5
   */
  bought: number;
  /**
   * Price of those of `bought` that are paid, less discounts, HT in dinars.
   * @example 105.882
   */
  paidHt: number;
  /**
   * Null when they never came.
   * @format date-time
   */
  lastCheckinAt: string | null;
}

export interface DayPassFiguresDto {
  months: Array<DayPassMonthDto>;
  /** Three or more in the last 30 days and no membership today; most first, 20 at most. */
  regulars: Array<DayPassRegularDto>;
}

export interface ComparedRunningCostsDto {
  current: Array<RunningCostsMonthDto>;
  before: Array<RunningCostsMonthDto>;
}

export interface ComparedIncomeDto {
  current: IncomeDto;
  before: IncomeDto;
}

export interface ComparedMembershipMovementDto {
  current: Array<MembershipMovementDto>;
  before: Array<MembershipMovementDto>;
}

export interface ComparedOpportunitiesDto {
  current: OpportunityFiguresDto;
  before: OpportunityFiguresDto;
}

export interface ComparedDayPassesDto {
  current: DayPassFiguresDto;
  before: DayPassFiguresDto;
}

export type ExpectedReasonKind = "booking" | "trial_request" | "membership_start" | "day_pass";

export interface ExpectedReasonDto {
  kind: ExpectedReasonKind;
  /**
   * Room name for a booking, plan name for a membership or day pass, empty for a trial request.
   * @example "Meeting room"
   */
  label: string;
  /** @format uuid */
  bookingId: string | null;
  /** @format date-time */
  startsAt: string | null;
  /** @format date-time */
  endsAt: string | null;
  /**
   * What is still to be paid for the booking, TTC in dinars; 0 for every other kind.
   * @example 35.7
   */
  unpaidTtc: number;
  /** @format uuid */
  opportunityId: string | null;
  /** @format uuid */
  membershipId: string | null;
  /**
   * False only for a day pass that is not paid yet; true once it was refunded.
   * @example true
   */
  paid: boolean;
}

/** Null when there is nothing to check in. */
export type ExpectedCheckIn = "plan" | "trial";

export interface ExpectedPersonDto {
  /** The member id, or `company:<companyId>:<bookingId>` without a person. */
  key: string;
  /** @format uuid */
  memberId: string | null;
  /** @example "Amira" */
  name: string;
  reasons: Array<ExpectedReasonDto>;
  /** Null when there is nothing to check in. */
  checkIn: ExpectedCheckIn | null;
}

export interface TomorrowDto {
  /** @example 3 */
  bookings: number;
  /** @format date-time */
  firstStartsAt: string | null;
  /** @example 1 */
  membershipsStarting: number;
  /** @example 2 */
  dayPasses: number;
  /** @example 0 */
  trialRequests: number;
  /** @example false */
  closed: boolean;
}

export interface ExpectedTodayDto {
  /** @example "2026-07-13" */
  date: string;
  people: Array<ExpectedPersonDto>;
  tomorrow: TomorrowDto;
}

export interface OpportunityGroupDto {
  /** @example 7 */
  total: number;
  rows: Array<OpportunityDto>;
}

export interface CustomerChargesDto {
  kind: PaymentCustomerKind;
  /** @format uuid */
  id: string;
  /** @example "Amira" */
  name: string;
  /**
   * Charges to bill: discount lines lower the total but are not counted.
   * @example 2
   */
  count: number;
  /** @example 120.5 */
  totalHt: number;
  /**
   * The same with VAT.
   * @example 143.395
   */
  totalTtc: number;
  /**
   * When the oldest of them was made.
   * @format date-time
   */
  since: string;
}

export interface CustomerChargesGroupDto {
  /** @example 7 */
  total: number;
  rows: Array<CustomerChargesDto>;
}

export interface InvoiceGroupDto {
  /** @example 7 */
  total: number;
  rows: Array<InvoiceDto>;
}

export interface MembershipGroupDto {
  /** @example 7 */
  total: number;
  rows: Array<MembershipDto>;
}

export interface WaitingDto {
  newOpportunities: OpportunityGroupDto;
  followUp: OpportunityGroupDto;
  readyToInvoice: CustomerChargesGroupDto;
  invoicesToIssue: InvoiceGroupDto;
  overdueInvoices: InvoiceGroupDto;
  toRenew: MembershipGroupDto;
  startingThisWeek: MembershipGroupDto;
  endingSoon: MembershipGroupDto;
}

export interface PublicPlanCategoryDto {
  /** @example "domiciliation" */
  slug: string;
  /** @example "Domiciliation" */
  name: string;
  /** @example "Registered business address services." */
  description?: string | null;
}

export interface PublicPlanBenefitDto {
  /** @example "credit" */
  kind: string;
  /**
   * Stable key of the benefit; for an amenity, the amenity's own slug.
   * @example "half_day"
   */
  type: string;
  /** @example 20 */
  amount?: number | null;
  /**
   * Resolved when the amenity benefit links to the structured amenities table.
   * @example "Locker"
   */
  amenityName?: string | null;
  /** @example "locker" */
  amenityIcon?: string | null;
}

export interface PublicPlanExtraDto {
  /**
   * Stable key, never shown: front ends translate the name by it.
   * @example "catering"
   */
  slug: string;
  /** @format uuid */
  id: string;
  /** @example "Locker" */
  name: string;
  /** @example 30 */
  priceHt: number;
  /** @example 19 */
  vatRate: number;
  /**
   * Resolved when the extra links to the amenities table.
   * @example "Locker"
   */
  amenityName?: string | null;
  /** @example "lock" */
  amenityIcon?: string | null;
}

export interface PublicOfferBillsDto {
  /** @example 3 */
  bills: number;
  /** @example 300 */
  priceHt: number;
  /**
   * priceHt × (1 + the plan's VAT rate).
   * @example 357
   */
  priceTtc: number;
}

export interface PublicOfferDto {
  /** @example "SUMMER26" */
  code: string;
  /** @example "Summer 2026" */
  name: string;
  /** @example 25 */
  percentOff?: number | null;
  /** @example null */
  amountOffHt?: number | null;
  /**
   * How many bills it lasts; null = always, or free time.
   * @example 3
   */
  durationCycles?: number | null;
  /**
   * Free time at the start, with `freeUnit`.
   * @example null
   */
  freeCount?: number | null;
  /** @example null */
  freeUnit?: FreeTimeUnit | null;
  /** @example "2026-12-31" */
  validUntil?: string | null;
  /**
   * The plan fee of the first bill, rounded to millimes; 0 when it is free.
   * @example 300
   */
  discountedPriceHt: number;
  /**
   * discountedPriceHt × (1 + the plan's VAT rate).
   * @example 357
   */
  discountedPriceTtc: number;
  /**
   * The bills the offer lowers, in order; the normal price comes after. Empty when it lasts
   * always, and on a plan sold once.
   */
  firstBills: Array<PublicOfferBillsDto>;
}

export interface PublicPlanDto {
  /**
   * Unique identifier
   * @format uuid
   * @example "9df3cd63-ad9a-48fb-8d48-2744da103c39"
   */
  id: string;
  /**
   * Stable key, never shown: front ends translate the name by it.
   * @example "full_time"
   */
  slug: string;
  /** @example "Part time" */
  name: string;
  /** @example "PART_TIME" */
  code?: string | null;
  /** @example "recurring" */
  kind: "recurring" | "one_off";
  /** @example 1 */
  cycleMonths?: number | null;
  /**
   * Unit of the time one payment covers: the billing cycle, or the life of the credits of a
   * plan sold once. Null when it has no fixed length. Worked out, never sent.
   */
  periodType: PlanPeriodType | null;
  /**
   * How many of `periodType`: 2 with month = two months; 0 without a fixed length.
   * @example 1
   */
  periodValue: number;
  /** @example 120 */
  priceHt: number;
  /** @example 19 */
  vatRate: number;
  /**
   * Convenience for the website: HT × (1 + VAT).
   * @example 142.8
   */
  priceTtc: number;
  /**
   * One-time joining fee HT, charged once when the membership starts.
   * @example 0
   */
  setupFee: number;
  description?: string | null;
  /** The website service section this plan belongs to; null = none. */
  category?: PublicPlanCategoryDto | null;
  /**
   * Visible unit resources sold under this plan and available now: 0 = sold out,
   * null = not unit-backed (no badge; pool seats are counted on the catalog card).
   * @example 3
   */
  availableResourcesCount: number | null;
  benefits: Array<PublicPlanBenefitDto>;
  /** Paid add-ons offered with this plan. */
  extras: Array<PublicPlanExtraDto>;
  /** The single best public offer on this plan, or null. */
  offer?: PublicOfferDto | null;
  /**
   * The date of creation of the resource
   * @format date-time
   * @example "2025-05-25T10:03:33.169Z"
   */
  createdAt: string;
  /**
   * The date of the last update of the resource
   * @format date-time
   * @example "2025-05-25T10:03:33.169Z"
   */
  updatedAt: string;
}

export interface PublicAmenityDto {
  /** @example "projector" */
  slug: string;
  /** @example "Projector" */
  name: string;
  /** @example "projector" */
  icon?: string | null;
}

export interface PublicRateExtraDto {
  /**
   * Stable key, never shown: front ends translate the name by it.
   * @example "catering"
   */
  slug: string;
  /** @format uuid */
  id: string;
  /** @example "Locker" */
  name: string;
  /** @example 30 */
  priceHt: number;
  /** @example 19 */
  vatRate: number;
  /**
   * Resolved when the extra links to the amenities table.
   * @example "Locker"
   */
  amenityName?: string | null;
  /** @example "lock" */
  amenityIcon?: string | null;
}

export interface PublicResourceRateDto {
  /**
   * Billing interval: once, hour, half_day, day, week or month.
   * @example "hour"
   */
  intervalType: string;
  /**
   * Applies on Sat/Sun instead of the standard rate of the interval.
   * @example false
   */
  isWeekendRate: boolean;
  /** @example 30 */
  priceHt: number;
  /** @example 19 */
  vatRate: number;
  /**
   * Convenience for the website: HT × (1 + VAT).
   * @example 35.7
   */
  priceTtc: number;
  /** Add-ons offered with this rate. */
  extras: Array<PublicRateExtraDto>;
}

export interface PublicTargetPlanDto {
  /**
   * Stable key, never shown: front ends translate the name by it.
   * @example "full_time"
   */
  slug: string;
  /** @format uuid */
  id: string;
  /** @example "Full time +" */
  name: string;
  /** @example "recurring" */
  kind: "recurring" | "one_off";
  /** @example 1 */
  cycleMonths?: number | null;
  /**
   * Unit of the time one payment covers: the billing cycle, or the life of the credits of a
   * plan sold once. Null when it has no fixed length. Worked out, never sent.
   */
  periodType: PlanPeriodType | null;
  /**
   * How many of `periodType`: 2 with month = two months; 0 without a fixed length.
   * @example 1
   */
  periodValue: number;
  /** @example 240 */
  priceHt: number;
  /** @example 19 */
  vatRate: number;
  /**
   * Convenience for the website: HT × (1 + VAT).
   * @example 285.6
   */
  priceTtc: number;
  /** The single best public offer on this plan, or null. */
  offer?: PublicOfferDto | null;
}

export interface PublicResourceDto {
  /**
   * Unique identifier
   * @format uuid
   * @example "9df3cd63-ad9a-48fb-8d48-2744da103c39"
   */
  id: string;
  /**
   * Stable key, never shown: front ends translate the name by it.
   * @example "meeting_room"
   */
  slug: string;
  /** @example "Meeting Room" */
  name: string;
  description?: string | null;
  /**
   * Card photo.
   * @example "https://cdn.hscowork.tn/spaces/office-1.jpg"
   */
  imageUrl?: string | null;
  /** @example "meeting_room" */
  resourceTypeSlug: string;
  /** @example "Meeting Room" */
  resourceTypeName: string;
  /** @example "hourly" */
  bookingMode: string;
  /** Derived live status — the card's availability badge. */
  status: ResourceStatus;
  /**
   * First day a space taken today (`partially_occupied`) is free again, YYYY-MM-DD in
   * Africa/Tunis. A forecast: the holder may stay longer. Null when not known.
   * @example "2027-02-01"
   */
  availableFrom: string | null;
  /**
   * Last day a space free today (`reserved`) stays free, YYYY-MM-DD in Africa/Tunis.
   * Null when nothing is planned after it or the day is not known.
   * @example "2027-01-09"
   */
  availableUntil: string | null;
  /** @example 8 */
  capacity: number;
  /**
   * Free rooms directly inside the space. Null for a space with nothing inside.
   * @example 5
   */
  availableUnitsCount?: number | null;
  /** @example 8 */
  totalUnitsCount?: number | null;
  /** @example 60 */
  minDurationMin?: number | null;
  /** @example 480 */
  maxDurationMin?: number | null;
  /** @example 24 */
  cancellationHours: number;
  amenities: Array<PublicAmenityDto>;
  /** Attached price options — one per (interval, weekend) slot. */
  rates: Array<PublicResourceRateDto>;
  /**
   * Plans this space is sold under, cheapest first; empty for purely
   * bookable spaces. Request via POST /public/plan-requests.
   */
  targetPlans: Array<PublicTargetPlanDto>;
  /**
   * The date of creation of the resource
   * @format date-time
   * @example "2025-05-25T10:03:33.169Z"
   */
  createdAt: string;
  /**
   * The date of the last update of the resource
   * @format date-time
   * @example "2025-05-25T10:03:33.169Z"
   */
  updatedAt: string;
}

export interface PublicResourceTypeDto {
  /** @example "meeting_room" */
  slug: string;
  /** @example "Meeting Room" */
  name: string;
  /** @example "hourly" */
  bookingMode: string;
  /**
   * True = cards of this tab book time slots; false = plan requests.
   * @example true
   */
  canBook: boolean;
}

export interface PublicBookingQuoteDto {
  /** @example 90 */
  priceHt?: number | null;
  extras: Array<QuoteExtraDto>;
  /** @example 90 */
  grandTotalHt: number;
  /** @example 107.1 */
  grandTotalTtc: number;
}

export interface BookingQuoteRequestDto {
  /** @format uuid */
  resourceId: string;
  /** @example "2026-07-20T09:00:00Z" */
  startsAt: string;
  /** @example "2026-07-20T11:00:00Z" */
  endsAt: string;
  extraIds?: Array<string>;
}

export interface BookingRequestResultDto {
  /** @format uuid */
  bookingId: string;
  /** @example "pending" */
  status: string;
  /**
   * NULL when fully credit-covered (§4.11).
   * @example null
   */
  priceHt?: number | null;
  extras: Array<QuoteExtraDto>;
  /**
   * priceHt + the sum of extras' priceHt (0 when fully free).
   * @example 80
   */
  grandTotalHt: number;
  /**
   * totalTtc + the sum of extras' totalTtc (0 when fully free).
   * @example 89.2
   */
  grandTotalTtc: number;
  /**
   * The code as typed (normalised), echoed back — not applied to any
   * price on this path. Staff keep or drop it at confirm.
   * @example "ROOM10"
   */
  discountCode?: string | null;
}

/**
 * Which public frontend sent this request — recorded as the
 * opportunity's `source`. Omitted keeps the historical `website`.
 */
export type RequestSource = "website" | "booking";

export interface CreateBookingRequestDto {
  /** @example "Sami Ben Salah" */
  fullName: string;
  /** @example "sami@company.tn" */
  email: string;
  /** @example "+21622123456" */
  phone?: string;
  /** @example "Acme SARL" */
  companyName?: string;
  /** @format uuid */
  resourceId: string;
  /** @example "2026-07-20T09:00:00Z" */
  startsAt: string;
  /** @example "2026-07-20T11:00:00Z" */
  endsAt: string;
  /** @example "Team workshop, 6 people" */
  notes?: string;
  /** Extras offered by the booked resource's rates (§6.3). */
  extraIds?: Array<string>;
  /**
   * Discount code typed on the website. Stored verbatim for staff; not
   * validated or priced here (spec §5.4).
   * @example "ROOM10"
   */
  discountCode?: string;
  /**
   * Which public frontend sent this request — recorded as the
   * opportunity's `source`. Omitted keeps the historical `website`.
   * @default "website"
   */
  source?: RequestSource;
}

export interface PlanRequestResultDto {
  /** @format uuid */
  opportunityId: string;
  /** @format uuid */
  planId: string;
  /**
   * The plan fee of the first bill: list price, or the public offer's price (#52).
   * @example 150
   */
  priceHt: number;
  /**
   * The plan's undiscounted list fee; equals priceHt when no offer applies.
   * @example 200
   */
  listPriceHt: number;
  /**
   * The public offer that priced this quote, or null; stored as `publicOfferCode`
   * for staff to apply at conversion, apart from the visitor's `discountCode`.
   */
  publicOffer?: PublicOfferDto | null;
  extras: Array<QuoteExtraDto>;
  /**
   * The first bill without deposits and setup fee: priceHt + the selected extras' priceHt.
   * @example 180
   */
  totalHt: number;
  /**
   * the plan fee TTC + the sum of the selected extras' totalTtc.
   * @example 214.2
   */
  totalTtc: number;
  /**
   * The code as typed (normalised), echoed back and not applied to any price;
   * staff keep or drop it at onboarding. Never replaced by the offer's code.
   * @example "SUMMER26"
   */
  discountCode?: string | null;
}

export interface CreatePlanRequestDto {
  /** @example "Sami Ben Salah" */
  fullName: string;
  /** @example "sami@company.tn" */
  email: string;
  /** @example "+21622123456" */
  phone?: string;
  /** @example "Acme SARL" */
  companyName?: string;
  /**
   * Plan to request; optional when `resourceId` names a space sold under exactly
   * one plan, REQUIRED (one of its plans) when it is sold under several.
   * @format uuid
   */
  planId?: string;
  /**
   * Space card the visitor clicked, recorded on the opportunity; the plan
   * resolves through its target plans. planId and/or resourceId is required.
   * @format uuid
   */
  resourceId?: string;
  /** Paid add-ons selected with the plan (§5 GET /public/plans). */
  extraIds?: Array<string>;
  /**
   * The first day the visitor wishes for (YYYY-MM-DD); staff confirm it.
   * @format date
   * @example "2027-03-01"
   */
  preferredDate?: string;
  /**
   * The last day wished for, inclusive (YYYY-MM-DD); staff confirm it.
   * @format date
   * @example "2027-08-31"
   */
  preferredEndDate?: string;
  /** @example "Interested in starting next month" */
  notes?: string;
  /** Defaults to the one matching the plan's category, `other` when none does. */
  interest?: OpportunityInterest;
  /**
   * Discount code typed on the website. Stored verbatim for staff; not
   * validated or priced here (spec §5.4).
   * @example "SUMMER26"
   */
  discountCode?: string;
  /**
   * Which public frontend sent this request — recorded as the
   * opportunity's `source`. Omitted keeps the historical `website`.
   * @default "website"
   */
  source?: RequestSource;
}

export interface ContactRequestResultDto {
  /** @format uuid */
  opportunityId: string;
}

export interface CreateContactRequestDto {
  /** @example "Sami Ben Salah" */
  fullName: string;
  /** @example "sami@company.tn" */
  email: string;
  /** @example "+21622123456" */
  phone?: string;
  /** @example "Acme SARL" */
  companyName?: string;
  /**
   * A slug from `GET /public/plan-categories` or a bare interest slug (e.g.
   * `meeting_room`); exclusive with `freeDay`, unknown → 422 unknown_category.
   * @example "coworking"
   */
  categorySlug?: string;
  /**
   * True to request a free trial day instead of a category.
   * @example true
   */
  freeDay?: boolean;
  /**
   * Preferred date (Africa/Tunis), stored as the opportunity's `requestedDate`.
   * @format date
   * @example "2026-09-01"
   */
  preferredDate?: string;
  /** @example "We are a team of 4" */
  notes?: string;
  /**
   * Which public frontend sent this request — recorded as the
   * opportunity's `source`. Omitted keeps the historical `website`.
   * @default "website"
   */
  source?: RequestSource;
}

export interface ListLocationsParams {
  /**
   * The number of items to skip before starting to collect the result set, starting from 0.
   * @default 0
   * @example 0
   */
  offset?: number;
  /**
   * The number of items to retrieve per page.
   * @default 10
   * @example 10
   */
  limit?: number;
  /** The direction to sort the results, either 'ASC' or 'DESC'. */
  sort?: Sort;
  /** The search term to filter results. */
  q?: string;
}

export interface ListCompaniesParams {
  /**
   * The number of items to skip before starting to collect the result set, starting from 0.
   * @default 0
   * @example 0
   */
  offset?: number;
  /**
   * The number of items to retrieve per page.
   * @default 10
   * @example 10
   */
  limit?: number;
  /** The direction to sort the results, either 'ASC' or 'DESC'. */
  sort?: Sort;
  /** Exact-match name filter (OfficeRnD-style); use `q` for fuzzy search. */
  name?: string;
  /**
   * Derived status. Not a column: the list resolves every candidate's status
   * first and pages the matches, so totals stay true.
   */
  status?: CompanyStatus;
  /**
   * Inclusive lower bound, an instant (not a date): the client turns the day it
   * means into instants, as for members.
   * @example "2026-08-01T00:00:00Z"
   */
  createdFrom?: string;
  /**
   * Exclusive upper bound.
   * @example "2026-08-08T00:00:00Z"
   */
  createdTo?: string;
  /** The search term to filter results. */
  q?: string;
}

export interface CompanyStatsParams {
  /** Exact-match name filter, as on the list; takes precedence over `q`. */
  name?: string;
  /** Matches name or email. */
  q?: string;
  /**
   * Inclusive lower bound, an instant (not a date): the client turns the day it
   * means into instants, as for members.
   * @example "2026-08-01T00:00:00Z"
   */
  createdFrom?: string;
  /**
   * Exclusive upper bound.
   * @example "2026-08-08T00:00:00Z"
   */
  createdTo?: string;
}

export interface ListMembersParams {
  /**
   * The number of items to skip before starting to collect the result set, starting from 0.
   * @default 0
   * @example 0
   */
  offset?: number;
  /**
   * The number of items to retrieve per page.
   * @default 10
   * @example 10
   */
  limit?: number;
  /** The direction to sort the results, either 'ASC' or 'DESC'. */
  sort?: Sort;
  /** @format uuid */
  companyId?: string;
  /** true → only people who belong to no company. */
  withoutCompany?: boolean;
  /**
   * Exact-match email filter (OfficeRnD-style), trimmed and case-insensitive; use
   * `q` for fuzzy search.
   */
  email?: string;
  /**
   * Derived lifecycle status. Not a column: the list resolves every
   * candidate's status first and pages the matches, so totals stay true.
   */
  status?: MemberStatus;
  /**
   * Inclusive lower bound, an instant (not a date): the client turns the day it
   * means into instants, as for opportunities.
   * @example "2026-08-01T00:00:00Z"
   */
  createdFrom?: string;
  /**
   * Exclusive upper bound.
   * @example "2026-08-08T00:00:00Z"
   */
  createdTo?: string;
  /** The search term to filter results. */
  q?: string;
}

export interface MemberStatsParams {
  /** @format uuid */
  companyId?: string;
  /** true → only people who belong to no company. */
  withoutCompany?: boolean;
  /** Exact-match email filter, trimmed and case-insensitive, as on the list. */
  email?: string;
  /**
   * Derived lifecycle status, as on the list: the counts cover only the members
   * resolved to it.
   */
  status?: MemberStatus;
  /** Matches fullName, email or phone. */
  q?: string;
  /**
   * Inclusive lower bound, an instant (not a date): the client turns the day it
   * means into instants, as for opportunities.
   * @example "2026-08-01T00:00:00Z"
   */
  createdFrom?: string;
  /**
   * Exclusive upper bound.
   * @example "2026-08-08T00:00:00Z"
   */
  createdTo?: string;
}

export interface ListPlansParams {
  /**
   * The number of items to skip before starting to collect the result set, starting from 0.
   * @default 0
   * @example 0
   */
  offset?: number;
  /**
   * The number of items to retrieve per page.
   * @default 10
   * @example 10
   */
  limit?: number;
  /** The direction to sort the results, either 'ASC' or 'DESC'. */
  sort?: Sort;
  /** Admin-only filter; ignored for other roles. */
  status?: PlanStatus;
  kind?: PlanKind;
  /** The search term to filter results. */
  q?: string;
}

export interface ListPlanCategoriesParams {
  /**
   * The number of items to skip before starting to collect the result set, starting from 0.
   * @default 0
   * @example 0
   */
  offset?: number;
  /**
   * The number of items to retrieve per page.
   * @default 10
   * @example 10
   */
  limit?: number;
  /** The direction to sort the results, either 'ASC' or 'DESC'. */
  sort?: Sort;
  /** The search term to filter results. */
  q?: string;
}

export interface ListResourceTypesParams {
  /**
   * The number of items to skip before starting to collect the result set, starting from 0.
   * @default 0
   * @example 0
   */
  offset?: number;
  /**
   * The number of items to retrieve per page.
   * @default 10
   * @example 10
   */
  limit?: number;
  /** The direction to sort the results, either 'ASC' or 'DESC'. */
  sort?: Sort;
  /** The search term to filter results. */
  q?: string;
}

export interface ListResourcesParams {
  /**
   * The number of items to skip before starting to collect the result set, starting from 0.
   * @default 0
   * @example 0
   */
  offset?: number;
  /**
   * The number of items to retrieve per page.
   * @default 10
   * @example 10
   */
  limit?: number;
  /** The direction to sort the results, either 'ASC' or 'DESC'. */
  sort?: Sort;
  /** @format uuid */
  locationId?: string;
  /** @format uuid */
  resourceTypeId?: string;
  /**
   * Keep only resources sold with this plan; each still gives all its plans.
   * @format uuid
   */
  planId?: string;
  /** Keep only resources whose derived status matches. */
  status?: ResourceStatus;
  /**
   * When true, keep only resources whose type allows booking (`canBook`).
   * @example true
   */
  canBook?: boolean;
  /**
   * When true, keep only resources whose type can be given to a membership (`canAssign`).
   * @example true
   */
  canAssign?: boolean;
  /** The search term to filter results. */
  q?: string;
}

export interface ResourceCountsParams {
  /** @format uuid */
  locationId?: string;
  /** @format uuid */
  resourceTypeId?: string;
  /**
   * Keep only resources sold with this plan; each still gives all its plans.
   * @format uuid
   */
  planId?: string;
  /**
   * When true, keep only resources whose type allows booking (`canBook`).
   * @example true
   */
  canBook?: boolean;
  /**
   * When true, keep only resources whose type can be given to a membership (`canAssign`).
   * @example true
   */
  canAssign?: boolean;
  /** The search term to filter results. */
  q?: string;
}

export interface ListResourceRatesParams {
  /**
   * The number of items to skip before starting to collect the result set, starting from 0.
   * @default 0
   * @example 0
   */
  offset?: number;
  /**
   * The number of items to retrieve per page.
   * @default 10
   * @example 10
   */
  limit?: number;
  /** The direction to sort the results, either 'ASC' or 'DESC'. */
  sort?: Sort;
  /** @format uuid */
  resourceTypeId?: string;
  /** The search term to filter results. */
  q?: string;
}

export interface ListAmenitiesParams {
  /**
   * The number of items to skip before starting to collect the result set, starting from 0.
   * @default 0
   * @example 0
   */
  offset?: number;
  /**
   * The number of items to retrieve per page.
   * @default 10
   * @example 10
   */
  limit?: number;
  /** The direction to sort the results, either 'ASC' or 'DESC'. */
  sort?: Sort;
  /** The search term to filter results. */
  q?: string;
}

export interface ListExtrasParams {
  /**
   * The number of items to skip before starting to collect the result set, starting from 0.
   * @default 0
   * @example 0
   */
  offset?: number;
  /**
   * The number of items to retrieve per page.
   * @default 10
   * @example 10
   */
  limit?: number;
  /** The direction to sort the results, either 'ASC' or 'DESC'. */
  sort?: Sort;
  /** The search term to filter results. */
  q?: string;
}

export interface ListDiscountsParams {
  /**
   * The number of items to skip before starting to collect the result set, starting from 0.
   * @default 0
   * @example 0
   */
  offset?: number;
  /**
   * The number of items to retrieve per page.
   * @default 10
   * @example 10
   */
  limit?: number;
  /** The direction to sort the results, either 'ASC' or 'DESC'. */
  sort?: Sort;
  kind?: DiscountKind;
  status?: DiscountStatus;
  /**
   * The search term to filter results.
   * @example "LOYAL"
   */
  q?: string;
}

export interface ListVouchersParams {
  /**
   * The number of items to skip before starting to collect the result set, starting from 0.
   * @default 0
   * @example 0
   */
  offset?: number;
  /**
   * The number of items to retrieve per page.
   * @default 10
   * @example 10
   */
  limit?: number;
  /** The direction to sort the results, either 'ASC' or 'DESC'. */
  sort?: Sort;
  state?: VoucherState;
  /** @format uuid */
  memberId?: string;
  /**
   * Part of the code as typed, of the name of who it was given to, or of the discount's code.
   * @example "k7pm-4xq2"
   */
  q?: string;
}

export interface ListChargesParams {
  /**
   * The number of items to skip before starting to collect the result set, starting from 0.
   * @default 0
   * @example 0
   */
  offset?: number;
  /**
   * The number of items to retrieve per page.
   * @default 10
   * @example 10
   */
  limit?: number;
  /** The direction to sort the results, either 'ASC' or 'DESC'. */
  sort?: Sort;
  /** @format uuid */
  memberId?: string;
  /**
   * Only the rows a discount code produced or reduced (case-insensitive).
   * @example "LAUNCH20"
   */
  discountCode?: string;
  /** @format uuid */
  companyId?: string;
  /**
   * Only the charges a membership produced: plan fees, deposits charged and given back, discounts.
   * @format uuid
   */
  membershipId?: string;
  kind?: ChargeKind;
  /** true → only charges not yet on an invoice, without membership bills that add up to 0. */
  uninvoiced?: boolean;
  /** The search term to filter results. */
  q?: string;
}

export interface ChargeCountsParams {
  /** @format uuid */
  memberId?: string;
  /**
   * Only the rows a discount code produced or reduced (case-insensitive).
   * @example "LAUNCH20"
   */
  discountCode?: string;
  /** @format uuid */
  companyId?: string;
  /**
   * Only the charges a membership produced: plan fees, deposits charged and given back, discounts.
   * @format uuid
   */
  membershipId?: string;
  kind?: ChargeKind;
  /** The search term to filter results. */
  q?: string;
}

export interface ListInvoicesParams {
  /**
   * The number of items to skip before starting to collect the result set, starting from 0.
   * @default 0
   * @example 0
   */
  offset?: number;
  /**
   * The number of items to retrieve per page.
   * @default 10
   * @example 10
   */
  limit?: number;
  /** The direction to sort the results, either 'ASC' or 'DESC'. */
  sort?: Sort;
  /** Only invoices, or only tickets; both when left out. */
  kind?: InvoiceKind;
  /**
   * First day of issue listed, `YYYY-MM-DD` in Tunis time; leaves drafts out.
   * @format date
   * @example "2026-12-01"
   */
  issuedFrom?: string;
  /**
   * Last day of issue listed, included, `YYYY-MM-DD` in Tunis time; leaves drafts out.
   * @format date
   * @example "2026-12-31"
   */
  issuedTo?: string;
  status?: InvoiceStatus;
  /** @format uuid */
  memberId?: string;
  /** @format uuid */
  companyId?: string;
  /** true → only `sent` invoices past their due date, longest overdue first (`sort` is ignored). */
  overdue?: boolean;
  /** The search term to filter results. */
  q?: string;
}

export interface InvoiceCountsParams {
  /** Only invoices, or only tickets; both when left out. */
  kind?: InvoiceKind;
  /**
   * First day of issue listed, `YYYY-MM-DD` in Tunis time; leaves drafts out.
   * @format date
   * @example "2026-12-01"
   */
  issuedFrom?: string;
  /**
   * Last day of issue listed, included, `YYYY-MM-DD` in Tunis time; leaves drafts out.
   * @format date
   * @example "2026-12-31"
   */
  issuedTo?: string;
  /** @format uuid */
  memberId?: string;
  /** @format uuid */
  companyId?: string;
  /** The search term to filter results. */
  q?: string;
}

export interface ListPaymentsParams {
  /**
   * The number of items to skip before starting to collect the result set, starting from 0.
   * @default 0
   * @example 0
   */
  offset?: number;
  /**
   * The number of items to retrieve per page.
   * @default 10
   * @example 10
   */
  limit?: number;
  /** The direction to sort the results, either 'ASC' or 'DESC'. */
  sort?: Sort;
  /**
   * First day listed, `YYYY-MM-DD` in Tunis time.
   * @format date
   * @example "2026-12-01"
   */
  from?: string;
  /**
   * Last day listed, included whole, `YYYY-MM-DD` in Tunis time.
   * @format date
   * @example "2026-12-31"
   */
  to?: string;
  method?: PaymentMethod;
  /** Only payments, or only refunds. */
  kind?: PaymentKind;
  /** The search term to filter results. */
  q?: string;
}

export interface PaymentStatsParams {
  /**
   * First day counted, `YYYY-MM-DD` in Tunis time.
   * @format date
   * @example "2026-12-01"
   */
  from: string;
  /**
   * Last day counted, included whole, `YYYY-MM-DD` in Tunis time.
   * @format date
   * @example "2026-12-25"
   */
  to: string;
}

export interface ListWithholdingsParams {
  /**
   * First day counted, `YYYY-MM-DD` in Tunis time.
   * @format date
   * @example "2026-12-01"
   */
  from: string;
  /**
   * Last day counted, included whole, `YYYY-MM-DD` in Tunis time.
   * @format date
   * @example "2026-12-25"
   */
  to: string;
}

export interface GetTicketReportParams {
  /**
   * First day counted, `YYYY-MM-DD` in Tunis time.
   * @format date
   * @example "2026-12-01"
   */
  from: string;
  /**
   * Last day counted, included whole, `YYYY-MM-DD` in Tunis time.
   * @format date
   * @example "2026-12-25"
   */
  to: string;
}

export interface ListCreditsParams {
  /**
   * The number of items to skip before starting to collect the result set, starting from 0.
   * @default 0
   * @example 0
   */
  offset?: number;
  /**
   * The number of items to retrieve per page.
   * @default 10
   * @example 10
   */
  limit?: number;
  /** The direction to sort the results, either 'ASC' or 'DESC'. */
  sort?: Sort;
  /** @format uuid */
  membershipId?: string;
  /**
   * Memberships held by the member OR their employer company.
   * @format uuid
   */
  memberId?: string;
  /** @format uuid */
  companyId?: string;
  /** @format uuid */
  bookingId?: string;
  /** @format uuid */
  checkinId?: string;
  /** @example "room_hour" */
  creditType?: string;
  /** grant = positive deltas, consumption = negative deltas. */
  kind?: CreditTransactionKind;
  /**
   * Inclusive lower bound on occurred_at.
   * @format date-time
   */
  startDate?: string;
  /**
   * Inclusive upper bound on occurred_at.
   * @format date-time
   */
  endDate?: string;
  /** The search term to filter results. */
  q?: string;
}

export interface GetCreditBalancesParams {
  /** @format uuid */
  membershipId?: string;
  /**
   * Memberships held by the member OR their employer company.
   * @format uuid
   */
  memberId?: string;
  /** @format uuid */
  companyId?: string;
  /**
   * Inclusive start of the statement window.
   * @format date-time
   */
  startDate?: string;
  /**
   * Inclusive end of the statement window; defaults to now.
   * @format date-time
   */
  endDate?: string;
}

export interface ListMembershipsParams {
  /**
   * The number of items to skip before starting to collect the result set, starting from 0.
   * @default 0
   * @example 0
   */
  offset?: number;
  /**
   * The number of items to retrieve per page.
   * @default 10
   * @example 10
   */
  limit?: number;
  /** The direction to sort the results, either 'ASC' or 'DESC'. */
  sort?: Sort;
  /** Filters on the DERIVED status via date conditions. */
  status?: MembershipStatus;
  /** @format uuid */
  planId?: string;
  /**
   * Memberships held DIRECTLY by this member (no employer-company pooling).
   * @format uuid
   */
  memberId?: string;
  /** @format uuid */
  companyId?: string;
  /**
   * Memberships billed to this company or held by any of its members. Mutually exclusive with companyId.
   * @format uuid
   */
  forCompanyId?: string;
  /**
   * Memberships whose ends_at falls on or before this date.
   * @example "2026-09-01"
   */
  expiringBefore?: string;
  /** `true` keeps active memberships whose next cycle has started and is not billed yet. */
  renewalDue?: boolean;
  /** `true` keeps day passes only, `false` leaves them out (DECISIONS #224). */
  dayPass?: boolean;
  /**
   * Keeps those whose first day, for a day pass the day it is for, is this one or later.
   * @format date
   * @example "2026-12-01"
   */
  from?: string;
  /**
   * Keeps those whose first day, for a day pass the day it is for, is this one or earlier.
   * @format date
   * @example "2026-12-31"
   */
  to?: string;
  /** The search term to filter results. */
  q?: string;
}

export interface MembershipStatsParams {
  /** Counts only memberships with this derived status, as the list filters them. */
  status?: MembershipStatus;
  /**
   * Counts only memberships whose ends_at falls on or before this date.
   * @example "2026-09-01"
   */
  expiringBefore?: string;
  /** `true` keeps active memberships whose next cycle has started and is not billed yet. */
  renewalDue?: boolean;
  /** `true` keeps day passes only, `false` leaves them out (DECISIONS #224). */
  dayPass?: boolean;
  /**
   * Keeps those whose first day, for a day pass the day it is for, is this one or later.
   * @format date
   * @example "2026-12-01"
   */
  from?: string;
  /**
   * Keeps those whose first day, for a day pass the day it is for, is this one or earlier.
   * @format date
   * @example "2026-12-31"
   */
  to?: string;
  /** @format uuid */
  planId?: string;
  /**
   * Memberships held DIRECTLY by this member (no employer-company pooling).
   * @format uuid
   */
  memberId?: string;
  /** @format uuid */
  companyId?: string;
  /**
   * Memberships billed to this company or held by any of its members. Mutually exclusive with companyId.
   * @format uuid
   */
  forCompanyId?: string;
  /** Matches the membership label, the member name or the company name. */
  q?: string;
}

export interface ListAssignmentsParams {
  /**
   * The number of items to skip before starting to collect the result set, starting from 0.
   * @default 0
   * @example 0
   */
  offset?: number;
  /**
   * The number of items to retrieve per page.
   * @default 10
   * @example 10
   */
  limit?: number;
  /** The direction to sort the results, either 'ASC' or 'DESC'. */
  sort?: Sort;
  /** @format uuid */
  resourceId?: string;
  /** @format uuid */
  membershipId?: string;
  /**
   * Only assignments covering this business date.
   * @example "2026-08-01"
   */
  activeOn?: string;
  /** The search term to filter results. */
  q?: string;
}

export interface ListResourceHoldsParams {
  /** @format uuid */
  resourceId: string;
}

export interface ListCheckinsParams {
  /**
   * The number of items to skip before starting to collect the result set, starting from 0.
   * @default 0
   * @example 0
   */
  offset?: number;
  /**
   * The number of items to retrieve per page.
   * @default 10
   * @example 10
   */
  limit?: number;
  /** The direction to sort the results, either 'ASC' or 'DESC'. */
  sort?: Sort;
  /** @example "2026-07-01T00:00:00Z" */
  from?: string;
  /** @example "2026-07-31T23:59:59Z" */
  to?: string;
  /** @format uuid */
  memberId?: string;
  /** true → only visits still running (no `checkedOutAt`). */
  open?: boolean;
  /** The search term to filter results. */
  q?: string;
}

export interface GetVisitHistoryParams {
  /** @format uuid */
  memberId: string;
}

export interface GetCorrectionTermsParams {
  /**
   * When the visit really began, on the same day.
   * @example "2026-07-13T09:00:00Z"
   */
  checkedInAt?: string;
  /**
   * When a finished visit really ended.
   * @example "2026-07-13T12:30:00Z"
   */
  checkedOutAt?: string;
  id: string;
}

export interface GetOccupancyParams {
  /** @example "2026-07-13T00:00:00Z" */
  from: string;
  /** @example "2026-07-13T23:59:59Z" */
  to: string;
  /** @default "hour" */
  granularity?: "hour" | "day";
  /** @format uuid */
  locationId?: string;
}

export interface GetSeatsParams {
  /**
   * First day to look at; today when omitted.
   * @example "2026-07-13"
   */
  from?: string;
  /** @format uuid */
  locationId?: string;
}

export interface ListBookingsParams {
  /**
   * The number of items to skip before starting to collect the result set, starting from 0.
   * @default 0
   * @example 0
   */
  offset?: number;
  /**
   * The number of items to retrieve per page.
   * @default 10
   * @example 10
   */
  limit?: number;
  /** The direction to sort the results, either 'ASC' or 'DESC'. */
  sort?: Sort;
  /** @format uuid */
  resourceId?: string;
  /** @example "2026-07-01T00:00:00Z" */
  from?: string;
  /** @example "2026-07-31T23:59:59Z" */
  to?: string;
  /**
   * Filters on when the booking was requested, not when it happens (#87).
   * @example "2026-09-11T17:00:00Z"
   */
  createdFrom?: string;
  /** @example "2026-09-14T09:00:00Z" */
  createdTo?: string;
  /**
   * Which column `sort` orders by: `startsAt` (default, the calendar view) or
   * `createdAt` (the triage view, newest requests first).
   */
  sortBy?: BookingSortBy;
  status?: BookingStatus;
  source?: BookingSource;
  /**
   * Customer filter; member XOR company, same as the booking itself.
   * @format uuid
   */
  memberId?: string;
  /** @format uuid */
  companyId?: string;
  /**
   * Query strings arrive as text; "true"/"false" become booleans.
   * @example true
   */
  isFree?: boolean;
  /** The search term to filter results. */
  q?: string;
}

export interface BookingCountsParams {
  q?: string;
  /** @format uuid */
  resourceId?: string;
  /** @example "2026-08-01T00:00:00Z" */
  from?: string;
  /** @example "2026-08-31T23:59:59Z" */
  to?: string;
  /**
   * When the booking was requested, not when it happens, as in the list.
   * @example "2026-09-11T17:00:00Z"
   */
  createdFrom?: string;
  /** @example "2026-09-14T09:00:00Z" */
  createdTo?: string;
  source?: BookingSource;
  /** @format uuid */
  memberId?: string;
  /** @format uuid */
  companyId?: string;
  /**
   * Query strings arrive as text; "true"/"false" become booleans.
   * @example true
   */
  isFree?: boolean;
}

export interface GetBookingStatsParams {
  q?: string;
  /** @format uuid */
  resourceId?: string;
  /** @example "2026-08-01T00:00:00Z" */
  from?: string;
  /** @example "2026-08-31T23:59:59Z" */
  to?: string;
  /**
   * When the booking was requested, not when it happens, as in the list.
   * @example "2026-09-11T17:00:00Z"
   */
  createdFrom?: string;
  /** @example "2026-09-14T09:00:00Z" */
  createdTo?: string;
  source?: BookingSource;
  /** @format uuid */
  memberId?: string;
  /** @format uuid */
  companyId?: string;
  /**
   * Query strings arrive as text; "true"/"false" become booleans.
   * @example true
   */
  isFree?: boolean;
}

export interface GetBookingCalendarParams {
  /**
   * Inclusive start instant.
   * @example "2026-08-24T00:00:00Z"
   */
  from: string;
  /**
   * EXCLUSIVE end instant — a one-day grid is midnight to midnight.
   * @example "2026-08-25T00:00:00Z"
   */
  to: string;
  /**
   * Comma-separated; omit for every bookable room in scope.
   * @example "6f9619ff-8b86-4d11-b42d-00c04fc964ff,c6a2f0de-9a2c-4a1e-9b7a-2f1d3c4b5a60"
   */
  resourceIds?: string;
  /** @format uuid */
  resourceTypeId?: string;
  /** @format uuid */
  locationId?: string;
}

export interface GetResourceAvailabilityParams {
  /**
   * Inclusive start instant.
   * @example "2026-07-13T00:00:00Z"
   */
  from: string;
  /**
   * EXCLUSIVE end instant, as in the calendar: to cover 13–19 July, pass the
   * 20th at 00:00, not the 19th at 23:59:59.
   * @example "2026-07-20T00:00:00Z"
   */
  to: string;
  /**
   * The booking being rescheduled: its own booked slot is left out, so the
   * slot it already holds reads as free.
   * @format uuid
   */
  excludeBookingId?: string;
  id: string;
}

export interface ListRoomBlocksParams {
  /** @format uuid */
  resourceId: string;
  /**
   * Only blocks that end after this instant; now when left out.
   * @example "2027-01-01T00:00:00Z"
   */
  from?: string;
}

export interface ListOpportunitiesParams {
  /**
   * The number of items to skip before starting to collect the result set, starting from 0.
   * @default 0
   * @example 0
   */
  offset?: number;
  /**
   * The number of items to retrieve per page.
   * @default 10
   * @example 10
   */
  limit?: number;
  /** The direction to sort the results, either 'ASC' or 'DESC'. */
  sort?: Sort;
  /**
   * Exact match on the free-text source; the options come from stats.
   * @example "website"
   */
  source?: string;
  stage?: OpportunityStage;
  interest?: OpportunityInterest;
  /** @format uuid */
  memberId?: string;
  /**
   * An instant, not a date: an opportunity has no location, so the server has
   * no timezone to decide what "a day" is. The client sends the instants.
   * @example "2026-08-01T00:00:00Z"
   */
  createdFrom?: string;
  /**
   * Exclusive upper bound.
   * @example "2026-08-08T00:00:00Z"
   */
  createdTo?: string;
  /**
   * true → only `new` leads whose website booking still waits for an answer;
   * false → every other lead. Omit for both.
   */
  awaitingBooking?: boolean;
  /** The search term to filter results. */
  q?: string;
}

export interface OpportunityStatsParams {
  /** Same search as the list: the person, or what was typed with the request. */
  q?: string;
  /**
   * Exact match on the free-text source, as on the list.
   * @example "website"
   */
  source?: string;
  /** Only the leads in this stage, as on the list. */
  stage?: OpportunityStage;
  interest?: OpportunityInterest;
  /**
   * Only this member's leads, as on the list.
   * @format uuid
   */
  memberId?: string;
  /**
   * An instant, not a date: an opportunity has no location, so the server has
   * no timezone to decide what "a day" is. The client sends the instants.
   * @example "2026-08-01T00:00:00Z"
   */
  createdFrom?: string;
  /**
   * Exclusive upper bound.
   * @example "2026-08-08T00:00:00Z"
   */
  createdTo?: string;
  /** As on the list: true → only leads waiting behind their booking, false → the others. */
  awaitingBooking?: boolean;
}

export interface ListExpensesParams {
  /**
   * The number of items to skip before starting to collect the result set, starting from 0.
   * @default 0
   * @example 0
   */
  offset?: number;
  /**
   * The number of items to retrieve per page.
   * @default 10
   * @example 10
   */
  limit?: number;
  /** The direction to sort the results, either 'ASC' or 'DESC'. */
  sort?: Sort;
  /**
   * First day listed, in Tunis time.
   * @format date
   * @example "2026-12-01"
   */
  from?: string;
  /**
   * Last day listed, in Tunis time.
   * @format date
   * @example "2026-12-31"
   */
  to?: string;
  /**
   * The id of one category.
   * @format uuid
   */
  category?: string;
  /** The search term to filter results. */
  q?: string;
}

export interface ExpenseStatsParams {
  /**
   * First day counted, `YYYY-MM-DD` in Tunis time.
   * @format date
   * @example "2026-12-01"
   */
  from: string;
  /**
   * Last day counted, included whole, `YYYY-MM-DD` in Tunis time.
   * @format date
   * @example "2026-12-25"
   */
  to: string;
}

export interface ListExpenseCategoriesParams {
  /**
   * The number of items to skip before starting to collect the result set, starting from 0.
   * @default 0
   * @example 0
   */
  offset?: number;
  /**
   * The number of items to retrieve per page.
   * @default 10
   * @example 10
   */
  limit?: number;
  /** The direction to sort the results, either 'ASC' or 'DESC'. */
  sort?: Sort;
  /** The search term to filter results. */
  q?: string;
}

export interface AnalyticsOccupancyParams {
  /** @example "2026-07-13T00:00:00Z" */
  from: string;
  /** @example "2026-07-13T23:59:59Z" */
  to: string;
  /** @default "hour" */
  granularity?: "hour" | "day";
  /** @format uuid */
  locationId?: string;
}

export interface AnalyticsRevenueParams {
  /**
   * First day counted, `YYYY-MM-DD` in Tunis time.
   * @format date
   * @example "2026-12-01"
   */
  from: string;
  /**
   * Last day counted, included whole, `YYYY-MM-DD` in Tunis time.
   * @format date
   * @example "2026-12-25"
   */
  to: string;
  /** @default "month" */
  groupBy?: "month" | "day" | "plan";
}

export interface AnalyticsReceivedParams {
  /**
   * First day counted, `YYYY-MM-DD` in Tunis time.
   * @format date
   * @example "2026-12-01"
   */
  from: string;
  /**
   * Last day counted, included whole, `YYYY-MM-DD` in Tunis time.
   * @format date
   * @example "2026-12-25"
   */
  to: string;
  /**
   * With `day`, there is a row per day and `month` holds that day, `2026-12-05`.
   * @default "month"
   */
  groupBy?: "month" | "day";
}

export interface AnalyticsIncomeParams {
  /**
   * First day counted, `YYYY-MM-DD` in Tunis time.
   * @format date
   * @example "2026-12-01"
   */
  from: string;
  /**
   * Last day counted, included whole, `YYYY-MM-DD` in Tunis time.
   * @format date
   * @example "2026-12-25"
   */
  to: string;
  /**
   * With `day`, there is a row per day and `month` holds that day, `2026-12-05`.
   * @default "month"
   */
  groupBy?: "month" | "day";
}

export interface AnalyticsCollectionParams {
  /**
   * First day counted, `YYYY-MM-DD` in Tunis time.
   * @format date
   * @example "2026-12-01"
   */
  from: string;
  /**
   * Last day counted, included whole, `YYYY-MM-DD` in Tunis time.
   * @format date
   * @example "2026-12-25"
   */
  to: string;
}

export interface AnalyticsRunningCostsParams {
  /**
   * First day counted, `YYYY-MM-DD` in Tunis time.
   * @format date
   * @example "2026-12-01"
   */
  from: string;
  /**
   * Last day counted, included whole, `YYYY-MM-DD` in Tunis time.
   * @format date
   * @example "2026-12-25"
   */
  to: string;
  /**
   * With `day`, there is a row per day and `month` holds that day, `2026-12-05`.
   * @default "month"
   */
  groupBy?: "month" | "day";
}

export interface AnalyticsExpensesParams {
  /**
   * First day counted, `YYYY-MM-DD` in Tunis time.
   * @format date
   * @example "2026-12-01"
   */
  from: string;
  /**
   * Last day counted, included whole, `YYYY-MM-DD` in Tunis time.
   * @format date
   * @example "2026-12-25"
   */
  to: string;
}

export interface AnalyticsMembershipsParams {
  /**
   * @min 1
   * @max 365
   * @default 30
   */
  expiringWithinDays?: number;
}

export interface AnalyticsMembershipMovementParams {
  /**
   * First day counted, `YYYY-MM-DD` in Tunis time.
   * @format date
   * @example "2026-12-01"
   */
  from: string;
  /**
   * Last day counted, included whole, `YYYY-MM-DD` in Tunis time.
   * @format date
   * @example "2026-12-25"
   */
  to: string;
  /**
   * With `day`, there is a row per day and `month` holds that day, `2026-12-05`.
   * @default "month"
   */
  groupBy?: "month" | "day";
}

export interface AnalyticsQuietMembersParams {
  /**
   * How many days without a visit make somebody quiet.
   * @min 1
   * @max 365
   * @default 14
   */
  days?: number;
}

export interface AnalyticsOpportunitiesParams {
  /**
   * First day counted, `YYYY-MM-DD` in Tunis time.
   * @format date
   * @example "2026-12-01"
   */
  from: string;
  /**
   * Last day counted, included whole, `YYYY-MM-DD` in Tunis time.
   * @format date
   * @example "2026-12-25"
   */
  to: string;
  /**
   * With `day`, there is a row per day and `month` holds that day, `2026-12-05`.
   * @default "month"
   */
  groupBy?: "month" | "day";
}

export interface AnalyticsOpenSpaceParams {
  /**
   * First day counted, `YYYY-MM-DD` in Tunis time.
   * @format date
   * @example "2026-12-01"
   */
  from: string;
  /**
   * Last day counted, included whole, `YYYY-MM-DD` in Tunis time.
   * @format date
   * @example "2026-12-25"
   */
  to: string;
}

export interface AnalyticsRoomTypesParams {
  /**
   * First day counted, `YYYY-MM-DD` in Tunis time.
   * @format date
   * @example "2026-12-01"
   */
  from: string;
  /**
   * Last day counted, included whole, `YYYY-MM-DD` in Tunis time.
   * @format date
   * @example "2026-12-25"
   */
  to: string;
}

export interface AnalyticsTrialDaysParams {
  /**
   * First day counted, `YYYY-MM-DD` in Tunis time.
   * @format date
   * @example "2026-12-01"
   */
  from: string;
  /**
   * Last day counted, included whole, `YYYY-MM-DD` in Tunis time.
   * @format date
   * @example "2026-12-25"
   */
  to: string;
  /**
   * With `day`, there is a row per day and `month` holds that day, `2026-12-05`.
   * @default "month"
   */
  groupBy?: "month" | "day";
}

export interface AnalyticsDayPassesParams {
  /**
   * First day counted, `YYYY-MM-DD` in Tunis time.
   * @format date
   * @example "2026-12-01"
   */
  from: string;
  /**
   * Last day counted, included whole, `YYYY-MM-DD` in Tunis time.
   * @format date
   * @example "2026-12-25"
   */
  to: string;
  /**
   * With `day`, there is a row per day and `month` holds that day, `2026-12-05`.
   * @default "month"
   */
  groupBy?: "month" | "day";
}

export interface ComparedRunningCostsParams {
  /**
   * First day counted, `YYYY-MM-DD` in Tunis time.
   * @format date
   * @example "2026-12-01"
   */
  from: string;
  /**
   * Last day counted, included whole, `YYYY-MM-DD` in Tunis time.
   * @format date
   * @example "2026-12-25"
   */
  to: string;
  /**
   * With `day`, there is a row per day and `month` holds that day, `2026-12-05`.
   * @default "month"
   */
  groupBy?: "month" | "day";
  /**
   * First day of the period to compare with.
   * @format date
   * @example "2025-12-01"
   */
  compareFrom: string;
  /**
   * Last day of the period to compare with, included whole.
   * @format date
   * @example "2025-12-25"
   */
  compareTo: string;
}

export interface ComparedIncomeParams {
  /**
   * First day counted, `YYYY-MM-DD` in Tunis time.
   * @format date
   * @example "2026-12-01"
   */
  from: string;
  /**
   * Last day counted, included whole, `YYYY-MM-DD` in Tunis time.
   * @format date
   * @example "2026-12-25"
   */
  to: string;
  /**
   * With `day`, there is a row per day and `month` holds that day, `2026-12-05`.
   * @default "month"
   */
  groupBy?: "month" | "day";
  /**
   * First day of the period to compare with.
   * @format date
   * @example "2025-12-01"
   */
  compareFrom: string;
  /**
   * Last day of the period to compare with, included whole.
   * @format date
   * @example "2025-12-25"
   */
  compareTo: string;
}

export interface ComparedMembershipMovementParams {
  /**
   * First day counted, `YYYY-MM-DD` in Tunis time.
   * @format date
   * @example "2026-12-01"
   */
  from: string;
  /**
   * Last day counted, included whole, `YYYY-MM-DD` in Tunis time.
   * @format date
   * @example "2026-12-25"
   */
  to: string;
  /**
   * With `day`, there is a row per day and `month` holds that day, `2026-12-05`.
   * @default "month"
   */
  groupBy?: "month" | "day";
  /**
   * First day of the period to compare with.
   * @format date
   * @example "2025-12-01"
   */
  compareFrom: string;
  /**
   * Last day of the period to compare with, included whole.
   * @format date
   * @example "2025-12-25"
   */
  compareTo: string;
}

export interface ComparedOpportunitiesParams {
  /**
   * First day counted, `YYYY-MM-DD` in Tunis time.
   * @format date
   * @example "2026-12-01"
   */
  from: string;
  /**
   * Last day counted, included whole, `YYYY-MM-DD` in Tunis time.
   * @format date
   * @example "2026-12-25"
   */
  to: string;
  /**
   * With `day`, there is a row per day and `month` holds that day, `2026-12-05`.
   * @default "month"
   */
  groupBy?: "month" | "day";
  /**
   * First day of the period to compare with.
   * @format date
   * @example "2025-12-01"
   */
  compareFrom: string;
  /**
   * Last day of the period to compare with, included whole.
   * @format date
   * @example "2025-12-25"
   */
  compareTo: string;
}

export interface ComparedDayPassesParams {
  /**
   * First day counted, `YYYY-MM-DD` in Tunis time.
   * @format date
   * @example "2026-12-01"
   */
  from: string;
  /**
   * Last day counted, included whole, `YYYY-MM-DD` in Tunis time.
   * @format date
   * @example "2026-12-25"
   */
  to: string;
  /**
   * With `day`, there is a row per day and `month` holds that day, `2026-12-05`.
   * @default "month"
   */
  groupBy?: "month" | "day";
  /**
   * First day of the period to compare with.
   * @format date
   * @example "2025-12-01"
   */
  compareFrom: string;
  /**
   * Last day of the period to compare with, included whole.
   * @format date
   * @example "2025-12-25"
   */
  compareTo: string;
}

export interface GetExpectedTodayParams {
  /**
   * The business date; today when omitted.
   * @example "2026-07-13"
   */
  date?: string;
}

export interface PublicListPlansParams {
  /**
   * Category slug, as returned by GET /public/plan-categories.
   * @example "domiciliation"
   */
  category?: string;
}

export interface PublicResourceAvailabilityParams {
  /**
   * Inclusive start instant.
   * @example "2026-07-13T00:00:00Z"
   */
  from: string;
  /**
   * EXCLUSIVE end instant, as in the calendar: to cover 13–19 July, pass the
   * 20th at 00:00, not the 19th at 23:59:59.
   * @example "2026-07-20T00:00:00Z"
   */
  to: string;
  id: string;
}

export interface PublicListResourcesParams {
  /**
   * Resource-type slug, as returned by GET /public/resource-types.
   * @example "meeting_room"
   */
  resourceType?: string;
  /**
   * Plan code from GET /public/plans. Unknown
   * code = empty list.
   * @example "DAY_PASS"
   */
  planCode?: string;
  /**
   * First day the space must be free (YYYY-MM-DD); alone it means that single day.
   * @format date
   * @example "2027-03-01"
   */
  from?: string;
  /**
   * Last day the space must be free, inclusive (YYYY-MM-DD); needs `from`.
   * @format date
   * @example "2027-08-31"
   */
  to?: string;
}

export namespace Api {
  /**
   * @description Open to every role. A user without one gets 403 `no_role_assigned`.
   * @tags Users
   * @name GetMe
   * @summary Get the signed-in user and its role
   * @request GET:/api/v1/users/me
   * @secure
   * @response `200` `(MeDto)` 200
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403
   * @response `422` `(ResponseErrorDto)` Unprocessable Entity
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `MeDto`
   */
  export namespace GetMe {
    export type RequestParams = {};
    export type RequestQuery = {};
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = MeDto;
  }

  /**
 * @description Paginated list of locations. `q` filters by name.
 * @tags Locations
 * @name ListLocations
 * @summary List locations
 * @request GET:/api/v1/locations
 * @secure
 * @response `200` `{
    results: Array<LocationDto>,
    meta: PageMetaDto,

}` 200
 * @response `401` `(ResponseErrorDto)` 401 Unauthorized
 * @response `403` `((ResponseErrorDto))` 403 403
 * @response `422` `(ResponseErrorDto)` Unprocessable Entity
 * @response `429` `(ResponseErrorDto)` Too Many Requests
 * @response `500` `(ResponseErrorDto)` Internal Server Error
 * @response `default` `void`
*/
  export namespace ListLocations {
    export type RequestParams = {};
    export type RequestQuery = {
      /**
       * The number of items to skip before starting to collect the result set, starting from 0.
       * @default 0
       * @example 0
       */
      offset?: number;
      /**
       * The number of items to retrieve per page.
       * @default 10
       * @example 10
       */
      limit?: number;
      /** The direction to sort the results, either 'ASC' or 'DESC'. */
      sort?: Sort;
      /** The search term to filter results. */
      q?: string;
    };
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = {
      results: Array<LocationDto>;
      meta: PageMetaDto;
    };
  }

  /**
   * @description Opening hours, closed days, address and timezone are runtime configuration — they can be changed at any time via PATCH.
   * @tags Locations
   * @name CreateLocation
   * @summary Create a location
   * @request POST:/api/v1/locations
   * @secure
   * @response `201` `(LocationDto)` 201
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `422` `(ResponseErrorDto)` Unprocessable Entity
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `LocationDto`
   */
  export namespace CreateLocation {
    export type RequestParams = {};
    export type RequestQuery = {};
    export type RequestBody = CreateLocationDto;
    export type RequestHeaders = {};
    export type ResponseBody = LocationDto;
  }

  /**
   * No description
   * @tags Locations
   * @name GetLocation
   * @summary Get a location
   * @request GET:/api/v1/locations/{id}
   * @secure
   * @response `200` `(LocationDto)` 200
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `404` `(ResponseErrorDto)` Not Found
   * @response `422` `(ResponseErrorDto)` Unprocessable Entity
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `LocationDto`
   */
  export namespace GetLocation {
    export type RequestParams = {
      id: string;
    };
    export type RequestQuery = {};
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = LocationDto;
  }

  /**
   * No description
   * @tags Locations
   * @name UpdateLocation
   * @summary Update a location
   * @request PATCH:/api/v1/locations/{id}
   * @secure
   * @response `200` `(LocationDto)` 200
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `404` `(ResponseErrorDto)` Not Found
   * @response `422` `(ResponseErrorDto)` Unprocessable Entity
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `LocationDto`
   */
  export namespace UpdateLocation {
    export type RequestParams = {
      id: string;
    };
    export type RequestQuery = {};
    export type RequestBody = UpdateLocationDto;
    export type RequestHeaders = {};
    export type ResponseBody = LocationDto;
  }

  /**
   * @description The seller's details on invoices and the invoice defaults.
   * @tags Business settings
   * @name GetBusinessSettings
   * @summary Get the business settings
   * @request GET:/api/v1/business-settings
   * @secure
   * @response `200` `(BusinessSettingsDto)` 200
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `422` `(ResponseErrorDto)` Unprocessable Entity
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `BusinessSettingsDto`
   */
  export namespace GetBusinessSettings {
    export type RequestParams = {};
    export type RequestQuery = {};
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = BusinessSettingsDto;
  }

  /**
   * @description Only the fields sent are changed; null clears a seller detail.
   * @tags Business settings
   * @name UpdateBusinessSettings
   * @summary Update the business settings
   * @request PATCH:/api/v1/business-settings
   * @secure
   * @response `200` `(BusinessSettingsDto)` 200
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `422` `(ResponseErrorDto)` Unprocessable Entity
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `BusinessSettingsDto`
   */
  export namespace UpdateBusinessSettings {
    export type RequestParams = {};
    export type RequestQuery = {};
    export type RequestBody = UpdateBusinessSettingsDto;
    export type RequestHeaders = {};
    export type ResponseBody = BusinessSettingsDto;
  }

  /**
 * @description Paginated list. `q` fuzzy-matches name/email; `name` is exact-match. `status` is derived from membership/charge/opportunity data — never stored — and can be filtered on. `createdFrom` is inclusive, `createdTo` exclusive. Each row also carries `currentPlans` (its own and its members') and `memberCount`.
 * @tags Companies
 * @name ListCompanies
 * @summary List companies
 * @request GET:/api/v1/companies
 * @secure
 * @response `200` `{
    results: Array<CompanyDto>,
    meta: PageMetaDto,

}` 200
 * @response `401` `(ResponseErrorDto)` 401 Unauthorized
 * @response `403` `((ResponseErrorDto))` 403 403
 * @response `422` `(ResponseErrorDto)` Unprocessable Entity
 * @response `429` `(ResponseErrorDto)` Too Many Requests
 * @response `500` `(ResponseErrorDto)` Internal Server Error
 * @response `default` `void`
*/
  export namespace ListCompanies {
    export type RequestParams = {};
    export type RequestQuery = {
      /**
       * The number of items to skip before starting to collect the result set, starting from 0.
       * @default 0
       * @example 0
       */
      offset?: number;
      /**
       * The number of items to retrieve per page.
       * @default 10
       * @example 10
       */
      limit?: number;
      /** The direction to sort the results, either 'ASC' or 'DESC'. */
      sort?: Sort;
      /** Exact-match name filter (OfficeRnD-style); use `q` for fuzzy search. */
      name?: string;
      /**
       * Derived status. Not a column: the list resolves every candidate's status
       * first and pages the matches, so totals stay true.
       */
      status?: CompanyStatus;
      /**
       * Inclusive lower bound, an instant (not a date): the client turns the day it
       * means into instants, as for members.
       * @example "2026-08-01T00:00:00Z"
       */
      createdFrom?: string;
      /**
       * Exclusive upper bound.
       * @example "2026-08-08T00:00:00Z"
       */
      createdTo?: string;
      /** The search term to filter results. */
      q?: string;
    };
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = {
      results: Array<CompanyDto>;
      meta: PageMetaDto;
    };
  }

  /**
   * @description `status` is derived from membership/charge/opportunity data — never stored.
   * @tags Companies
   * @name CreateCompany
   * @summary Create a company
   * @request POST:/api/v1/companies
   * @secure
   * @response `201` `(CompanyDto)` 201
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `422` `(ResponseErrorDto)` Unprocessable Entity
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `CompanyDto`
   */
  export namespace CreateCompany {
    export type RequestParams = {};
    export type RequestQuery = {};
    export type RequestBody = CreateCompanyDto;
    export type RequestHeaders = {};
    export type ResponseBody = CompanyDto;
  }

  /**
   * @description Counts by derived status plus companies with at least one member, plus an eight-week creation trend. Accepts the list filters (`name`, `q`, `createdFrom`, `createdTo`) without `status` and pagination.
   * @tags Companies
   * @name CompanyStats
   * @summary Company statistics
   * @request GET:/api/v1/companies/stats
   * @secure
   * @response `200` `(CompanyStatsDto)` 200
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `422` `(ResponseErrorDto)` Unprocessable Entity
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `CompanyStatsDto`
   */
  export namespace CompanyStats {
    export type RequestParams = {};
    export type RequestQuery = {
      /** Exact-match name filter, as on the list; takes precedence over `q`. */
      name?: string;
      /** Matches name or email. */
      q?: string;
      /**
       * Inclusive lower bound, an instant (not a date): the client turns the day it
       * means into instants, as for members.
       * @example "2026-08-01T00:00:00Z"
       */
      createdFrom?: string;
      /**
       * Exclusive upper bound.
       * @example "2026-08-08T00:00:00Z"
       */
      createdTo?: string;
    };
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = CompanyStatsDto;
  }

  /**
   * @description `status` is derived from membership/charge/opportunity data — never stored. `startDate: null` clears the date and with it the membership start-date floor.
   * @tags Companies
   * @name UpdateCompany
   * @summary Update a company
   * @request PATCH:/api/v1/companies/{id}
   * @secure
   * @response `200` `(CompanyDto)` 200
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `404` `(ResponseErrorDto)` Not Found
   * @response `422` `(ResponseErrorDto)` Unprocessable Entity
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `CompanyDto`
   */
  export namespace UpdateCompany {
    export type RequestParams = {
      id: string;
    };
    export type RequestQuery = {};
    export type RequestBody = UpdateCompanyDto;
    export type RequestHeaders = {};
    export type ResponseBody = CompanyDto;
  }

  /**
   * @description The company row plus one block per domain — members, memberships, bookings, credits, charges, invoices — each a count and its five most relevant rows. Memberships cover the whole roster (the company’s own plans plus seats held by its members, as `?forCompanyId=` lists them); every other block is the company’s own rows. Use the list endpoints for the full, paginated history.
   * @tags Companies
   * @name GetCompany
   * @summary Get a company with its overview
   * @request GET:/api/v1/companies/{id}
   * @secure
   * @response `200` `(CompanyDetailsDto)` 200
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `404` `(ResponseErrorDto)` Not Found
   * @response `422` `(ResponseErrorDto)` Unprocessable Entity
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `CompanyDetailsDto`
   */
  export namespace GetCompany {
    export type RequestParams = {
      id: string;
    };
    export type RequestQuery = {};
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = CompanyDetailsDto;
  }

  /**
 * @description Paginated list. `q` fuzzy-matches name/email/phone; `email` is exact-match; filter by `companyId` and creation time with `createdFrom`/`createdTo` (ISO instants, upper bound exclusive). The `status` field on each result is derived on read, never stored: a manual `statusOverride` pin (set via PUT /members/:id/status) wins, otherwise it derives from memberships, then day passes and one-off charges, then open opportunities; with none of them, `drop-in` at a drop-in company, otherwise `contact`. `status` can also be used as a filter — since it is derived rather than a column, matching candidates are resolved before paging, so `totalItems` is always the exact count of matches, never a post-page approximation.
 * @tags Members
 * @name ListMembers
 * @summary List members
 * @request GET:/api/v1/members
 * @secure
 * @response `200` `{
    results: Array<MemberDto>,
    meta: PageMetaDto,

}` 200
 * @response `401` `(ResponseErrorDto)` 401 Unauthorized
 * @response `403` `((ResponseErrorDto))` 403 403
 * @response `422` `(ResponseErrorDto)` Unprocessable Entity
 * @response `429` `(ResponseErrorDto)` Too Many Requests
 * @response `500` `(ResponseErrorDto)` Internal Server Error
 * @response `default` `void`
*/
  export namespace ListMembers {
    export type RequestParams = {};
    export type RequestQuery = {
      /**
       * The number of items to skip before starting to collect the result set, starting from 0.
       * @default 0
       * @example 0
       */
      offset?: number;
      /**
       * The number of items to retrieve per page.
       * @default 10
       * @example 10
       */
      limit?: number;
      /** The direction to sort the results, either 'ASC' or 'DESC'. */
      sort?: Sort;
      /** @format uuid */
      companyId?: string;
      /** true → only people who belong to no company. */
      withoutCompany?: boolean;
      /**
       * Exact-match email filter (OfficeRnD-style), trimmed and case-insensitive; use
       * `q` for fuzzy search.
       */
      email?: string;
      /**
       * Derived lifecycle status. Not a column: the list resolves every
       * candidate's status first and pages the matches, so totals stay true.
       */
      status?: MemberStatus;
      /**
       * Inclusive lower bound, an instant (not a date): the client turns the day it
       * means into instants, as for opportunities.
       * @example "2026-08-01T00:00:00Z"
       */
      createdFrom?: string;
      /**
       * Exclusive upper bound.
       * @example "2026-08-08T00:00:00Z"
       */
      createdTo?: string;
      /** The search term to filter results. */
      q?: string;
    };
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = {
      results: Array<MemberDto>;
      meta: PageMetaDto;
    };
  }

  /**
   * No description
   * @tags Members
   * @name CreateMember
   * @summary Create a member
   * @request POST:/api/v1/members
   * @secure
   * @response `201` `(MemberDto)` 201
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `404` `(ResponseErrorDto)` Not Found
   * @response `409` `(ResponseErrorDto)` Conflict
   * @response `422` `(ResponseErrorDto)` Unprocessable Entity Unprocessable Entity
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `MemberDto`
   */
  export namespace CreateMember {
    export type RequestParams = {};
    export type RequestQuery = {};
    export type RequestBody = CreateMemberDto;
    export type RequestHeaders = {};
    export type ResponseBody = MemberDto;
  }

  /**
   * @description Counts by derived status and employer, plus an eight-week creation trend. Accepts the list filters without pagination (`companyId`, `email`, `status`, `q`, and `createdFrom`/`createdTo` as ISO instants, upper bound exclusive) so the cards match the rows on screen.
   * @tags Members
   * @name MemberStats
   * @summary Member statistics
   * @request GET:/api/v1/members/stats
   * @secure
   * @response `200` `(MemberStatsDto)` 200
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `422` `(ResponseErrorDto)` Unprocessable Entity
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `MemberStatsDto`
   */
  export namespace MemberStats {
    export type RequestParams = {};
    export type RequestQuery = {
      /** @format uuid */
      companyId?: string;
      /** true → only people who belong to no company. */
      withoutCompany?: boolean;
      /** Exact-match email filter, trimmed and case-insensitive, as on the list. */
      email?: string;
      /**
       * Derived lifecycle status, as on the list: the counts cover only the members
       * resolved to it.
       */
      status?: MemberStatus;
      /** Matches fullName, email or phone. */
      q?: string;
      /**
       * Inclusive lower bound, an instant (not a date): the client turns the day it
       * means into instants, as for opportunities.
       * @example "2026-08-01T00:00:00Z"
       */
      createdFrom?: string;
      /**
       * Exclusive upper bound.
       * @example "2026-08-08T00:00:00Z"
       */
      createdTo?: string;
    };
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = MemberStatsDto;
  }

  /**
   * @description Staff/admin may update all business fields except `companyId` — sending it is rejected with 422; moving a member is PUT /members/:id/company. A member-role caller may only update their own record, restricted to fullName, email and phone — any other field is rejected with 403. The user link is never updatable here.
   * @tags Members
   * @name UpdateMember
   * @summary Update a member
   * @request PATCH:/api/v1/members/{id}
   * @secure
   * @response `200` `(MemberDto)` 200
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403 403
   * @response `404` `(ResponseErrorDto)` Not Found
   * @response `409` `(ResponseErrorDto)` Conflict
   * @response `422` `(ResponseErrorDto)` Unprocessable Entity Unprocessable Entity
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `MemberDto`
   */
  export namespace UpdateMember {
    export type RequestParams = {
      id: string;
    };
    export type RequestQuery = {};
    export type RequestBody = UpdateMemberDto;
    export type RequestHeaders = {};
    export type ResponseBody = MemberDto;
  }

  /**
   * @description Staff and admins can fetch any member; a member-role caller can only fetch the member record linked to their account. The response is the member row plus one block per domain (memberships, bookings, check-ins, credits, charges, invoices), each a count and its five most relevant rows. Blocks list DIRECT holdings only — rows naming this member — never the employer company’s own; use the list endpoints with `memberId` for the full, paginated history.
   * @tags Members
   * @name GetMember
   * @summary Get a member with their overview
   * @request GET:/api/v1/members/{id}
   * @secure
   * @response `200` `(MemberDetailsDto)` 200
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `(ResponseErrorDto)` 403 403 Forbidden
   * @response `404` `(ResponseErrorDto)` Not Found
   * @response `422` `(ResponseErrorDto)` Unprocessable Entity
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `MemberDetailsDto`
   */
  export namespace GetMember {
    export type RequestParams = {
      id: string;
    };
    export type RequestQuery = {};
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = MemberDetailsDto;
  }

  /**
   * @description Manually pins the derived `status` to `former` or `contact`; a pinned status never auto-updates. Send `auto` to clear the pin and let the status derive from membership, charge and opportunity data again.
   * @tags Members
   * @name UpdateMemberStatus
   * @summary Pin or clear a member lifecycle status
   * @request PUT:/api/v1/members/{id}/status
   * @secure
   * @response `200` `(MemberDto)` 200
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `404` `(ResponseErrorDto)` Not Found
   * @response `422` `(ResponseErrorDto)` Unprocessable Entity
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `MemberDto`
   */
  export namespace UpdateMemberStatus {
    export type RequestParams = {
      id: string;
    };
    export type RequestQuery = {};
    export type RequestBody = UpdateMemberStatusDto;
    export type RequestHeaders = {};
    export type ResponseBody = MemberDto;
  }

  /**
   * @description The only way to re-assign a member — `companyId` is not accepted by PATCH /members/:id, which rejects it with 422. Send `null` to detach the member into a solo member. A move that really changes the company clears `isBillingPerson`/`isContactPerson`: those roles are held within a company and are never carried across. Re-sending the current company is a no-op and keeps the flags.
   * @tags Members
   * @name UpdateMemberCompany
   * @summary Move a member to another company
   * @request PUT:/api/v1/members/{id}/company
   * @secure
   * @response `200` `(MemberDto)` 200
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `404` `((ResponseErrorDto))` 404
   * @response `422` `(ResponseErrorDto)` Unprocessable Entity
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `MemberDto`
   */
  export namespace UpdateMemberCompany {
    export type RequestParams = {
      id: string;
    };
    export type RequestQuery = {};
    export type RequestBody = UpdateMemberCompanyDto;
    export type RequestHeaders = {};
    export type ResponseBody = MemberDto;
  }

  /**
 * @description Staff and members see active, non-hidden plans only; admins see everything and may filter by `status`; any caller may filter by `kind`. Benefits are embedded, and each plan reports its current `activeMemberships` count (active + pending). Prices are dinars (TND) HT; VAT as a percentage rate.
 * @tags Plans
 * @name ListPlans
 * @summary List plans
 * @request GET:/api/v1/plans
 * @secure
 * @response `200` `{
    results: Array<PlanDto>,
    meta: PageMetaDto,

}` 200
 * @response `401` `(ResponseErrorDto)` 401 Unauthorized
 * @response `403` `((ResponseErrorDto))` 403 403
 * @response `422` `(ResponseErrorDto)` Unprocessable Entity
 * @response `429` `(ResponseErrorDto)` Too Many Requests
 * @response `500` `(ResponseErrorDto)` Internal Server Error
 * @response `default` `void`
*/
  export namespace ListPlans {
    export type RequestParams = {};
    export type RequestQuery = {
      /**
       * The number of items to skip before starting to collect the result set, starting from 0.
       * @default 0
       * @example 0
       */
      offset?: number;
      /**
       * The number of items to retrieve per page.
       * @default 10
       * @example 10
       */
      limit?: number;
      /** The direction to sort the results, either 'ASC' or 'DESC'. */
      sort?: Sort;
      /** Admin-only filter; ignored for other roles. */
      status?: PlanStatus;
      kind?: PlanKind;
      /** The search term to filter results. */
      q?: string;
    };
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = {
      results: Array<PlanDto>;
      meta: PageMetaDto;
    };
  }

  /**
   * @description Plan and benefits are persisted in a single transaction. Credit benefits require amount + renewal; entitlements/amenities must not define them; resourceTypeId only scopes room_hour credits.
   * @tags Plans
   * @name CreatePlan
   * @summary Create a plan with nested benefits
   * @request POST:/api/v1/plans
   * @secure
   * @response `201` `(PlanDto)` 201
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `409` `(ResponseErrorDto)` Conflict
   * @response `422` `(ResponseErrorDto)` Unprocessable Entity Unprocessable Entity
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `PlanDto`
   */
  export namespace CreatePlan {
    export type RequestParams = {};
    export type RequestQuery = {};
    export type RequestBody = CreatePlanDto;
    export type RequestHeaders = {};
    export type ResponseBody = PlanDto;
  }

  /**
   * No description
   * @tags Plans
   * @name GetPlan
   * @summary Get a plan
   * @request GET:/api/v1/plans/{id}
   * @secure
   * @response `200` `(PlanDto)` 200
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `404` `(ResponseErrorDto)` Not Found
   * @response `422` `(ResponseErrorDto)` Unprocessable Entity
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `PlanDto`
   */
  export namespace GetPlan {
    export type RequestParams = {
      id: string;
    };
    export type RequestQuery = {};
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = PlanDto;
  }

  /**
   * @description Changes the plan itself; its id stays. New terms are for new memberships: the existing ones keep the price, credits and extras of their snapshot, also at a renewal. Only rateDiscountIds counts at once for everyone on the plan. An archived plan is refused (409).
   * @tags Plans
   * @name UpdatePlan
   * @summary Update a plan, sold or not
   * @request PATCH:/api/v1/plans/{id}
   * @secure
   * @response `200` `(PlanDto)` 200
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `404` `(ResponseErrorDto)` Not Found
   * @response `409` `(ResponseErrorDto)` Conflict Conflict
   * @response `422` `(ResponseErrorDto)` Unprocessable Entity
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `PlanDto`
   */
  export namespace UpdatePlan {
    export type RequestParams = {
      id: string;
    };
    export type RequestQuery = {};
    export type RequestBody = UpdatePlanDto;
    export type RequestHeaders = {};
    export type ResponseBody = PlanDto;
  }

  /**
   * @description Nobody new can get the plan, and no room offers it any more. Memberships on it go on and renew as before. The code is free for a new plan. POST /plans/:id/unarchive sells it again.
   * @tags Plans
   * @name ArchivePlan
   * @summary Stop selling a plan
   * @request POST:/api/v1/plans/{id}/archive
   * @secure
   * @response `200` `(PlanDto)` 200
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `404` `(ResponseErrorDto)` Not Found
   * @response `409` `(ResponseErrorDto)` Conflict
   * @response `422` `(ResponseErrorDto)` Unprocessable Entity
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `PlanDto`
   */
  export namespace ArchivePlan {
    export type RequestParams = {
      id: string;
    };
    export type RequestQuery = {};
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = PlanDto;
  }

  /**
   * @description The same plan with its price, benefits, extras and discounts. Its code is null when another plan took it meanwhile. No room offers it until it is chosen there again.
   * @tags Plans
   * @name UnarchivePlan
   * @summary Sell an archived plan again
   * @request POST:/api/v1/plans/{id}/unarchive
   * @secure
   * @response `200` `(PlanDto)` 200
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `404` `(ResponseErrorDto)` Not Found
   * @response `409` `(ResponseErrorDto)` Conflict
   * @response `422` `(ResponseErrorDto)` Unprocessable Entity
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `PlanDto`
   */
  export namespace UnarchivePlan {
    export type RequestParams = {
      id: string;
    };
    export type RequestQuery = {};
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = PlanDto;
  }

  /**
 * @description Sales groupings behind the website service sections (coworking, private offices, domiciliation, …), in display order. Defaults are shipped by migrations (isDefault); staff-created categories extend the vocabulary without code changes. `plansOnSale` names the active plans of each; only admins see the hidden ones.
 * @tags Plan Categories
 * @name ListPlanCategories
 * @summary List plan categories
 * @request GET:/api/v1/plan-categories
 * @secure
 * @response `200` `{
    results: Array<PlanCategoryListItemDto>,
    meta: PageMetaDto,

}` 200
 * @response `401` `(ResponseErrorDto)` 401 Unauthorized
 * @response `403` `((ResponseErrorDto))` 403 403
 * @response `422` `(ResponseErrorDto)` Unprocessable Entity
 * @response `429` `(ResponseErrorDto)` Too Many Requests
 * @response `500` `(ResponseErrorDto)` Internal Server Error
 * @response `default` `void`
*/
  export namespace ListPlanCategories {
    export type RequestParams = {};
    export type RequestQuery = {
      /**
       * The number of items to skip before starting to collect the result set, starting from 0.
       * @default 0
       * @example 0
       */
      offset?: number;
      /**
       * The number of items to retrieve per page.
       * @default 10
       * @example 10
       */
      limit?: number;
      /** The direction to sort the results, either 'ASC' or 'DESC'. */
      sort?: Sort;
      /** The search term to filter results. */
      q?: string;
    };
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = {
      results: Array<PlanCategoryListItemDto>;
      meta: PageMetaDto;
    };
  }

  /**
   * No description
   * @tags Plan Categories
   * @name CreatePlanCategory
   * @summary Create a plan category
   * @request POST:/api/v1/plan-categories
   * @secure
   * @response `201` `(PlanCategoryDto)` 201
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `409` `(ResponseErrorDto)` Conflict
   * @response `422` `(ResponseErrorDto)` Unprocessable Entity
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `PlanCategoryDto`
   */
  export namespace CreatePlanCategory {
    export type RequestParams = {};
    export type RequestQuery = {};
    export type RequestBody = CreatePlanCategoryDto;
    export type RequestHeaders = {};
    export type ResponseBody = PlanCategoryDto;
  }

  /**
   * No description
   * @tags Plan Categories
   * @name GetPlanCategory
   * @summary Get a plan category
   * @request GET:/api/v1/plan-categories/{id}
   * @secure
   * @response `200` `(PlanCategoryDto)` 200
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `404` `(ResponseErrorDto)` Not Found
   * @response `422` `(ResponseErrorDto)` Unprocessable Entity
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `PlanCategoryDto`
   */
  export namespace GetPlanCategory {
    export type RequestParams = {
      id: string;
    };
    export type RequestQuery = {};
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = PlanCategoryDto;
  }

  /**
   * No description
   * @tags Plan Categories
   * @name UpdatePlanCategory
   * @summary Update a plan category
   * @request PATCH:/api/v1/plan-categories/{id}
   * @secure
   * @response `200` `(PlanCategoryDto)` 200
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `404` `(ResponseErrorDto)` Not Found
   * @response `409` `(ResponseErrorDto)` Conflict
   * @response `422` `(ResponseErrorDto)` Unprocessable Entity
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `PlanCategoryDto`
   */
  export namespace UpdatePlanCategory {
    export type RequestParams = {
      id: string;
    };
    export type RequestQuery = {};
    export type RequestBody = UpdatePlanCategoryDto;
    export type RequestHeaders = {};
    export type ResponseBody = PlanCategoryDto;
  }

  /**
 * No description
 * @tags Resource Types
 * @name ListResourceTypes
 * @summary List resource types
 * @request GET:/api/v1/resource-types
 * @secure
 * @response `200` `{
    results: Array<ResourceTypeDto>,
    meta: PageMetaDto,

}` 200
 * @response `401` `(ResponseErrorDto)` 401 Unauthorized
 * @response `403` `((ResponseErrorDto))` 403 403
 * @response `422` `(ResponseErrorDto)` Unprocessable Entity
 * @response `429` `(ResponseErrorDto)` Too Many Requests
 * @response `500` `(ResponseErrorDto)` Internal Server Error
 * @response `default` `void`
*/
  export namespace ListResourceTypes {
    export type RequestParams = {};
    export type RequestQuery = {
      /**
       * The number of items to skip before starting to collect the result set, starting from 0.
       * @default 0
       * @example 0
       */
      offset?: number;
      /**
       * The number of items to retrieve per page.
       * @default 10
       * @example 10
       */
      limit?: number;
      /** The direction to sort the results, either 'ASC' or 'DESC'. */
      sort?: Sort;
      /** The search term to filter results. */
      q?: string;
    };
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = {
      results: Array<ResourceTypeDto>;
      meta: PageMetaDto;
    };
  }

  /**
   * No description
   * @tags Resource Types
   * @name CreateResourceType
   * @summary Create a resource type
   * @request POST:/api/v1/resource-types
   * @secure
   * @response `201` `(ResourceTypeDto)` 201
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `409` `(ResponseErrorDto)` Conflict
   * @response `422` `(ResponseErrorDto)` Unprocessable Entity Unprocessable Entity
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `ResourceTypeDto`
   */
  export namespace CreateResourceType {
    export type RequestParams = {};
    export type RequestQuery = {};
    export type RequestBody = CreateResourceTypeDto;
    export type RequestHeaders = {};
    export type ResponseBody = ResourceTypeDto;
  }

  /**
   * No description
   * @tags Resource Types
   * @name GetResourceType
   * @summary Get a resource type
   * @request GET:/api/v1/resource-types/{id}
   * @secure
   * @response `200` `(ResourceTypeDto)` 200
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `404` `(ResponseErrorDto)` Not Found
   * @response `422` `(ResponseErrorDto)` Unprocessable Entity
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `ResourceTypeDto`
   */
  export namespace GetResourceType {
    export type RequestParams = {
      id: string;
    };
    export type RequestQuery = {};
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = ResourceTypeDto;
  }

  /**
   * No description
   * @tags Resource Types
   * @name UpdateResourceType
   * @summary Update a resource type
   * @request PATCH:/api/v1/resource-types/{id}
   * @secure
   * @response `200` `(ResourceTypeDto)` 200
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `404` `(ResponseErrorDto)` Not Found
   * @response `409` `(ResponseErrorDto)` Conflict
   * @response `422` `(ResponseErrorDto)` Unprocessable Entity Unprocessable Entity
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `ResourceTypeDto`
   */
  export namespace UpdateResourceType {
    export type RequestParams = {
      id: string;
    };
    export type RequestQuery = {};
    export type RequestBody = UpdateResourceTypeDto;
    export type RequestHeaders = {};
    export type ResponseBody = ResourceTypeDto;
  }

  /**
 * @description Staff and admins see all resources; members see only non-hidden ones. Filter by locationId / resourceTypeId; `q` matches the name. `status` keeps only resources whose derived status matches (computed over the full result set, then paginated).
 * @tags Resources
 * @name ListResources
 * @summary List resources
 * @request GET:/api/v1/resources
 * @secure
 * @response `200` `{
    results: Array<ResourceDto>,
    meta: PageMetaDto,

}` 200
 * @response `401` `(ResponseErrorDto)` 401 Unauthorized
 * @response `403` `((ResponseErrorDto))` 403 403
 * @response `422` `(ResponseErrorDto)` Unprocessable Entity
 * @response `429` `(ResponseErrorDto)` Too Many Requests
 * @response `500` `(ResponseErrorDto)` Internal Server Error
 * @response `default` `void`
*/
  export namespace ListResources {
    export type RequestParams = {};
    export type RequestQuery = {
      /**
       * The number of items to skip before starting to collect the result set, starting from 0.
       * @default 0
       * @example 0
       */
      offset?: number;
      /**
       * The number of items to retrieve per page.
       * @default 10
       * @example 10
       */
      limit?: number;
      /** The direction to sort the results, either 'ASC' or 'DESC'. */
      sort?: Sort;
      /** @format uuid */
      locationId?: string;
      /** @format uuid */
      resourceTypeId?: string;
      /**
       * Keep only resources sold with this plan; each still gives all its plans.
       * @format uuid
       */
      planId?: string;
      /** Keep only resources whose derived status matches. */
      status?: ResourceStatus;
      /**
       * When true, keep only resources whose type allows booking (`canBook`).
       * @example true
       */
      canBook?: boolean;
      /**
       * When true, keep only resources whose type can be given to a membership (`canAssign`).
       * @example true
       */
      canAssign?: boolean;
      /** The search term to filter results. */
      q?: string;
    };
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = {
      results: Array<ResourceDto>;
      meta: PageMetaDto;
    };
  }

  /**
   * @description Capacity, booking windows, durations and cancellation policy are runtime configuration, editable at any time via PATCH.
   * @tags Resources
   * @name CreateResource
   * @summary Create a resource
   * @request POST:/api/v1/resources
   * @secure
   * @response `201` `(ResourceDto)` 201
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `404` `(ResponseErrorDto)` Not Found
   * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `ResourceDto`
   */
  export namespace CreateResource {
    export type RequestParams = {};
    export type RequestQuery = {};
    export type RequestBody = CreateResourceDto;
    export type RequestHeaders = {};
    export type ResponseBody = ResourceDto;
  }

  /**
   * @description Takes the filters of the list, except `status`, and shows members the same ones as the list. Keys: every derived status. `byType` has the same counts for each room type.
   * @tags Resources
   * @name ResourceCounts
   * @summary How many resources each tab holds
   * @request GET:/api/v1/resources/counts
   * @secure
   * @response `200` `(ResourceCountsDto)` 200
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `422` `(ResponseErrorDto)` Unprocessable Entity
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `ResourceCountsDto`
   */
  export namespace ResourceCounts {
    export type RequestParams = {};
    export type RequestQuery = {
      /** @format uuid */
      locationId?: string;
      /** @format uuid */
      resourceTypeId?: string;
      /**
       * Keep only resources sold with this plan; each still gives all its plans.
       * @format uuid
       */
      planId?: string;
      /**
       * When true, keep only resources whose type allows booking (`canBook`).
       * @example true
       */
      canBook?: boolean;
      /**
       * When true, keep only resources whose type can be given to a membership (`canAssign`).
       * @example true
       */
      canAssign?: boolean;
      /** The search term to filter results. */
      q?: string;
    };
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = ResourceCountsDto;
  }

  /**
   * No description
   * @tags Resources
   * @name GetResource
   * @summary Get a resource
   * @request GET:/api/v1/resources/{id}
   * @secure
   * @response `200` `(ResourceDto)` 200
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `404` `(ResponseErrorDto)` Not Found
   * @response `422` `(ResponseErrorDto)` Unprocessable Entity
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `ResourceDto`
   */
  export namespace GetResource {
    export type RequestParams = {
      id: string;
    };
    export type RequestQuery = {};
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = ResourceDto;
  }

  /**
   * No description
   * @tags Resources
   * @name UpdateResource
   * @summary Update a resource
   * @request PATCH:/api/v1/resources/{id}
   * @secure
   * @response `200` `(ResourceDto)` 200
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `404` `(ResponseErrorDto)` Not Found
   * @response `409` `(ResponseErrorDto)` Conflict
   * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `ResourceDto`
   */
  export namespace UpdateResource {
    export type RequestParams = {
      id: string;
    };
    export type RequestQuery = {};
    export type RequestBody = UpdateResourceDto;
    export type RequestHeaders = {};
    export type ResponseBody = ResourceDto;
  }

  /**
   * @description OfficeRnD-style derived occupancy. `status` reflects the parent chain and, for parents, the children; `ownStatus` derives from the resource's own availability window and assignments only.
   * @tags Resources
   * @name GetResourceStatus
   * @summary Get a resource status
   * @request GET:/api/v1/resources/{id}/status
   * @secure
   * @response `200` `(ResourceStatusDto)` 200
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `404` `(ResponseErrorDto)` Not Found
   * @response `422` `(ResponseErrorDto)` Unprocessable Entity
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `ResourceStatusDto`
   */
  export namespace GetResourceStatus {
    export type RequestParams = {
      id: string;
    };
    export type RequestQuery = {};
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = ResourceStatusDto;
  }

  /**
   * @description Stores the image in the public resource-images bucket and sets imageUrl; a previous image is replaced. jpg/jpeg/png only. @FileUpload documents the 413/415 responses.
   * @tags Resources
   * @name UploadResourceImage
   * @summary Upload a resource's catalog photo
   * @request PUT:/api/v1/resources/{id}/image
   * @secure
   * @response `200` `(ResourceDto)` 200
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `404` `(ResponseErrorDto)` Not Found
   * @response `413` `(ResponseErrorDto)` Payload Too Large
   * @response `415` `(ResponseErrorDto)` Unsupported Media Type
   * @response `422` `(ResponseErrorDto)` Unprocessable Entity Unprocessable Entity
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `ResourceDto`
   */
  export namespace UploadResourceImage {
    export type RequestParams = {
      id: string;
    };
    export type RequestQuery = {};
    export type RequestBody = FileDto;
    export type RequestHeaders = {};
    export type ResponseBody = ResourceDto;
  }

  /**
   * No description
   * @tags Resources
   * @name DeleteResourceImage
   * @summary Remove a resource's catalog photo
   * @request DELETE:/api/v1/resources/{id}/image
   * @secure
   * @response `200` `(ResourceDto)` 200
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `404` `(ResponseErrorDto)` Not Found
   * @response `422` `(ResponseErrorDto)` Unprocessable Entity
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `ResourceDto`
   */
  export namespace DeleteResourceImage {
    export type RequestParams = {
      id: string;
    };
    export type RequestQuery = {};
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = ResourceDto;
  }

  /**
 * @description Rates are standalone, shareable, single-price objects typed by resource type; resources attach a set of them via `rateIds` (one per interval/weekend slot). Prices are dinars (TND) HT; VAT as a percentage rate. Filter by resourceTypeId; `q` matches the name.
 * @tags Resource Rates
 * @name ListResourceRates
 * @summary List resource rates
 * @request GET:/api/v1/resource-rates
 * @secure
 * @response `200` `{
    results: Array<ResourceRateDto>,
    meta: PageMetaDto,

}` 200
 * @response `401` `(ResponseErrorDto)` 401 Unauthorized
 * @response `403` `((ResponseErrorDto))` 403 403
 * @response `422` `(ResponseErrorDto)` Unprocessable Entity
 * @response `429` `(ResponseErrorDto)` Too Many Requests
 * @response `500` `(ResponseErrorDto)` Internal Server Error
 * @response `default` `void`
*/
  export namespace ListResourceRates {
    export type RequestParams = {};
    export type RequestQuery = {
      /**
       * The number of items to skip before starting to collect the result set, starting from 0.
       * @default 0
       * @example 0
       */
      offset?: number;
      /**
       * The number of items to retrieve per page.
       * @default 10
       * @example 10
       */
      limit?: number;
      /** The direction to sort the results, either 'ASC' or 'DESC'. */
      sort?: Sort;
      /** @format uuid */
      resourceTypeId?: string;
      /** The search term to filter results. */
      q?: string;
    };
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = {
      results: Array<ResourceRateDto>;
      meta: PageMetaDto;
    };
  }

  /**
   * @description Creates a standalone single-price rate for one resource type; attach it to resources via their `rateIds`. Intervals must fit the type's booking mode (hourly → once/hour/half_day/day, daily → once/day/week/month); weekend variants exist only for hour/half_day/day.
   * @tags Resource Rates
   * @name CreateResourceRate
   * @summary Create a resource rate
   * @request POST:/api/v1/resource-rates
   * @secure
   * @response `201` `(ResourceRateDto)` 201
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `404` `(ResponseErrorDto)` Not Found
   * @response `409` `(ResponseErrorDto)` Conflict
   * @response `422` `(ResponseErrorDto)` Unprocessable Entity Unprocessable Entity
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `ResourceRateDto`
   */
  export namespace CreateResourceRate {
    export type RequestParams = {};
    export type RequestQuery = {};
    export type RequestBody = CreateResourceRateDto;
    export type RequestHeaders = {};
    export type ResponseBody = ResourceRateDto;
  }

  /**
   * No description
   * @tags Resource Rates
   * @name GetResourceRate
   * @summary Get a resource rate
   * @request GET:/api/v1/resource-rates/{id}
   * @secure
   * @response `200` `(ResourceRateDto)` 200
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `404` `(ResponseErrorDto)` Not Found
   * @response `422` `(ResponseErrorDto)` Unprocessable Entity
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `ResourceRateDto`
   */
  export namespace GetResourceRate {
    export type RequestParams = {
      id: string;
    };
    export type RequestQuery = {};
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = ResourceRateDto;
  }

  /**
   * No description
   * @tags Resource Rates
   * @name UpdateResourceRate
   * @summary Update a resource rate (type/interval/weekend are immutable)
   * @request PATCH:/api/v1/resource-rates/{id}
   * @secure
   * @response `200` `(ResourceRateDto)` 200
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `404` `(ResponseErrorDto)` Not Found
   * @response `409` `(ResponseErrorDto)` Conflict
   * @response `422` `(ResponseErrorDto)` Unprocessable Entity
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `ResourceRateDto`
   */
  export namespace UpdateResourceRate {
    export type RequestParams = {
      id: string;
    };
    export type RequestQuery = {};
    export type RequestBody = UpdateResourceRateDto;
    export type RequestHeaders = {};
    export type ResponseBody = ResourceRateDto;
  }

  /**
 * No description
 * @tags Amenities
 * @name ListAmenities
 * @summary List amenities
 * @request GET:/api/v1/amenities
 * @secure
 * @response `200` `{
    results: Array<AmenityDto>,
    meta: PageMetaDto,

}` 200
 * @response `401` `(ResponseErrorDto)` 401 Unauthorized
 * @response `403` `((ResponseErrorDto))` 403 403
 * @response `422` `(ResponseErrorDto)` Unprocessable Entity
 * @response `429` `(ResponseErrorDto)` Too Many Requests
 * @response `500` `(ResponseErrorDto)` Internal Server Error
 * @response `default` `void`
*/
  export namespace ListAmenities {
    export type RequestParams = {};
    export type RequestQuery = {
      /**
       * The number of items to skip before starting to collect the result set, starting from 0.
       * @default 0
       * @example 0
       */
      offset?: number;
      /**
       * The number of items to retrieve per page.
       * @default 10
       * @example 10
       */
      limit?: number;
      /** The direction to sort the results, either 'ASC' or 'DESC'. */
      sort?: Sort;
      /** The search term to filter results. */
      q?: string;
    };
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = {
      results: Array<AmenityDto>;
      meta: PageMetaDto;
    };
  }

  /**
   * No description
   * @tags Amenities
   * @name CreateAmenity
   * @summary Create an amenity
   * @request POST:/api/v1/amenities
   * @secure
   * @response `201` `(AmenityDto)` 201
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `409` `(ResponseErrorDto)` Conflict
   * @response `422` `(ResponseErrorDto)` Unprocessable Entity
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `AmenityDto`
   */
  export namespace CreateAmenity {
    export type RequestParams = {};
    export type RequestQuery = {};
    export type RequestBody = CreateAmenityDto;
    export type RequestHeaders = {};
    export type ResponseBody = AmenityDto;
  }

  /**
   * No description
   * @tags Amenities
   * @name GetAmenity
   * @summary Get an amenity
   * @request GET:/api/v1/amenities/{id}
   * @secure
   * @response `200` `(AmenityDto)` 200
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `404` `(ResponseErrorDto)` Not Found
   * @response `422` `(ResponseErrorDto)` Unprocessable Entity
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `AmenityDto`
   */
  export namespace GetAmenity {
    export type RequestParams = {
      id: string;
    };
    export type RequestQuery = {};
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = AmenityDto;
  }

  /**
   * No description
   * @tags Amenities
   * @name UpdateAmenity
   * @summary Update an amenity
   * @request PATCH:/api/v1/amenities/{id}
   * @secure
   * @response `200` `(AmenityDto)` 200
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `404` `(ResponseErrorDto)` Not Found
   * @response `422` `(ResponseErrorDto)` Unprocessable Entity
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `AmenityDto`
   */
  export namespace UpdateAmenity {
    export type RequestParams = {
      id: string;
    };
    export type RequestQuery = {};
    export type RequestBody = UpdateAmenityDto;
    export type RequestHeaders = {};
    export type ResponseBody = AmenityDto;
  }

  /**
 * @description Priced add-ons (lockers, parking, catering) attached to plans (per cycle) or resource rates (per booking). Prices are dinars (TND) HT; VAT as a percentage rate.
 * @tags Extras
 * @name ListExtras
 * @summary List extras
 * @request GET:/api/v1/extras
 * @secure
 * @response `200` `{
    results: Array<ExtraDto>,
    meta: PageMetaDto,

}` 200
 * @response `401` `(ResponseErrorDto)` 401 Unauthorized
 * @response `403` `((ResponseErrorDto))` 403 403
 * @response `422` `(ResponseErrorDto)` Unprocessable Entity
 * @response `429` `(ResponseErrorDto)` Too Many Requests
 * @response `500` `(ResponseErrorDto)` Internal Server Error
 * @response `default` `void`
*/
  export namespace ListExtras {
    export type RequestParams = {};
    export type RequestQuery = {
      /**
       * The number of items to skip before starting to collect the result set, starting from 0.
       * @default 0
       * @example 0
       */
      offset?: number;
      /**
       * The number of items to retrieve per page.
       * @default 10
       * @example 10
       */
      limit?: number;
      /** The direction to sort the results, either 'ASC' or 'DESC'. */
      sort?: Sort;
      /** The search term to filter results. */
      q?: string;
    };
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = {
      results: Array<ExtraDto>;
      meta: PageMetaDto;
    };
  }

  /**
   * No description
   * @tags Extras
   * @name CreateExtra
   * @summary Create an extra
   * @request POST:/api/v1/extras
   * @secure
   * @response `201` `(ExtraDto)` 201
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `422` `(ResponseErrorDto)` Unprocessable Entity
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `ExtraDto`
   */
  export namespace CreateExtra {
    export type RequestParams = {};
    export type RequestQuery = {};
    export type RequestBody = CreateExtraDto;
    export type RequestHeaders = {};
    export type ResponseBody = ExtraDto;
  }

  /**
   * No description
   * @tags Extras
   * @name GetExtra
   * @summary Get an extra
   * @request GET:/api/v1/extras/{id}
   * @secure
   * @response `200` `(ExtraDto)` 200
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `404` `(ResponseErrorDto)` Not Found
   * @response `422` `(ResponseErrorDto)` Unprocessable Entity
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `ExtraDto`
   */
  export namespace GetExtra {
    export type RequestParams = {
      id: string;
    };
    export type RequestQuery = {};
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = ExtraDto;
  }

  /**
   * No description
   * @tags Extras
   * @name UpdateExtra
   * @summary Update an extra
   * @request PATCH:/api/v1/extras/{id}
   * @secure
   * @response `200` `(ExtraDto)` 200
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `404` `(ResponseErrorDto)` Not Found
   * @response `422` `(ResponseErrorDto)` Unprocessable Entity
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `ExtraDto`
   */
  export namespace UpdateExtra {
    export type RequestParams = {
      id: string;
    };
    export type RequestQuery = {};
    export type RequestBody = UpdateExtraDto;
    export type RequestHeaders = {};
    export type ResponseBody = ExtraDto;
  }

  /**
 * @description Plan discounts (per membership) and resource-rate discounts (granted by plans and/or claimed by code at booking confirm). Either kind may target every plan/rate via appliesToAll and carry a validity window. Filter by kind, status or code fragment.
 * @tags Discounts
 * @name ListDiscounts
 * @summary List discounts
 * @request GET:/api/v1/discounts
 * @secure
 * @response `200` `{
    results: Array<DiscountDto>,
    meta: PageMetaDto,

}` 200
 * @response `401` `(ResponseErrorDto)` 401 Unauthorized
 * @response `403` `((ResponseErrorDto))` 403 403
 * @response `422` `(ResponseErrorDto)` Unprocessable Entity
 * @response `429` `(ResponseErrorDto)` Too Many Requests
 * @response `500` `(ResponseErrorDto)` Internal Server Error
 * @response `default` `void`
*/
  export namespace ListDiscounts {
    export type RequestParams = {};
    export type RequestQuery = {
      /**
       * The number of items to skip before starting to collect the result set, starting from 0.
       * @default 0
       * @example 0
       */
      offset?: number;
      /**
       * The number of items to retrieve per page.
       * @default 10
       * @example 10
       */
      limit?: number;
      /** The direction to sort the results, either 'ASC' or 'DESC'. */
      sort?: Sort;
      kind?: DiscountKind;
      status?: DiscountStatus;
      /**
       * The search term to filter results.
       * @example "LOYAL"
       */
      q?: string;
    };
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = {
      results: Array<DiscountDto>;
      meta: PageMetaDto;
    };
  }

  /**
   * No description
   * @tags Discounts
   * @name CreateDiscount
   * @summary Create a discount
   * @request POST:/api/v1/discounts
   * @secure
   * @response `201` `(DiscountDto)` 201
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `404` `((ResponseErrorDto))` 404
   * @response `409` `(ResponseErrorDto)` Conflict
   * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `DiscountDto`
   */
  export namespace CreateDiscount {
    export type RequestParams = {};
    export type RequestQuery = {};
    export type RequestBody = CreateDiscountDto;
    export type RequestHeaders = {};
    export type ResponseBody = DiscountDto;
  }

  /**
   * No description
   * @tags Discounts
   * @name GetDiscount
   * @summary Get a discount
   * @request GET:/api/v1/discounts/{id}
   * @secure
   * @response `200` `(DiscountDto)` 200
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `404` `(ResponseErrorDto)` Not Found
   * @response `422` `(ResponseErrorDto)` Unprocessable Entity
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `DiscountDto`
   */
  export namespace GetDiscount {
    export type RequestParams = {
      id: string;
    };
    export type RequestQuery = {};
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = DiscountDto;
  }

  /**
   * @description kind is immutable. Changes never touch existing membership snapshots or charge rows.
   * @tags Discounts
   * @name UpdateDiscount
   * @summary Update a discount
   * @request PATCH:/api/v1/discounts/{id}
   * @secure
   * @response `200` `(DiscountDto)` 200
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `404` `((ResponseErrorDto))` 404
   * @response `409` `((ResponseErrorDto))` 409
   * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `DiscountDto`
   */
  export namespace UpdateDiscount {
    export type RequestParams = {
      id: string;
    };
    export type RequestQuery = {};
    export type RequestBody = UpdateDiscountDto;
    export type RequestHeaders = {};
    export type ResponseBody = DiscountDto;
  }

  /**
   * @description Stops new assignments; existing snapshots and charges keep their values. Archiving is one-way: an archived discount can neither be archived again nor edited, and its code is free for a new discount.
   * @tags Discounts
   * @name ArchiveDiscount
   * @summary Archive a discount
   * @request POST:/api/v1/discounts/{id}/archive
   * @secure
   * @response `200` `(DiscountDto)` 200
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `404` `(ResponseErrorDto)` Not Found
   * @response `409` `(ResponseErrorDto)` Conflict
   * @response `422` `(ResponseErrorDto)` Unprocessable Entity
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `DiscountDto`
   */
  export namespace ArchiveDiscount {
    export type RequestParams = {
      id: string;
    };
    export type RequestQuery = {};
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = DiscountDto;
  }

  /**
 * @description Filters by state and by the person it was given to. `q` looks in the code as typed, in the names and in the code of the discount.
 * @tags Vouchers
 * @name ListVouchers
 * @summary List vouchers, newest first
 * @request GET:/api/v1/vouchers
 * @secure
 * @response `200` `{
    results: Array<VoucherDto>,
    meta: PageMetaDto,

}` 200
 * @response `401` `(ResponseErrorDto)` 401 Unauthorized
 * @response `403` `((ResponseErrorDto))` 403 403
 * @response `422` `(ResponseErrorDto)` Unprocessable Entity
 * @response `429` `(ResponseErrorDto)` Too Many Requests
 * @response `500` `(ResponseErrorDto)` Internal Server Error
 * @response `default` `void`
*/
  export namespace ListVouchers {
    export type RequestParams = {};
    export type RequestQuery = {
      /**
       * The number of items to skip before starting to collect the result set, starting from 0.
       * @default 0
       * @example 0
       */
      offset?: number;
      /**
       * The number of items to retrieve per page.
       * @default 10
       * @example 10
       */
      limit?: number;
      /** The direction to sort the results, either 'ASC' or 'DESC'. */
      sort?: Sort;
      state?: VoucherState;
      /** @format uuid */
      memberId?: string;
      /**
       * Part of the code as typed, of the name of who it was given to, or of the discount's code.
       * @example "k7pm-4xq2"
       */
      q?: string;
    };
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = {
      results: Array<VoucherDto>;
      meta: PageMetaDto;
    };
  }

  /**
   * @description Each one gives the discount one time. The terms are copied: a later edit or archive of the discount does not change the voucher.
   * @tags Vouchers
   * @name CreateVouchers
   * @summary Make vouchers
   * @request POST:/api/v1/vouchers
   * @secure
   * @response `201` `Array<VoucherDto>` 201
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `404` `((ResponseErrorDto))` 404
   * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `Array<VoucherDto>`
   */
  export namespace CreateVouchers {
    export type RequestParams = {};
    export type RequestQuery = {};
    export type RequestBody = CreateVouchersDto;
    export type RequestHeaders = {};
    export type ResponseBody = Array<VoucherDto>;
  }

  /**
   * @description The code stops working, for good. An open or expired voucher can be cancelled, a used one cannot.
   * @tags Vouchers
   * @name CancelVoucher
   * @summary Cancel a voucher
   * @request POST:/api/v1/vouchers/{id}/cancel
   * @secure
   * @response `200` `(VoucherDto)` 200
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `404` `(ResponseErrorDto)` Not Found
   * @response `409` `((ResponseErrorDto))` 409
   * @response `422` `(ResponseErrorDto)` Unprocessable Entity
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `VoucherDto`
   */
  export namespace CancelVoucher {
    export type RequestParams = {
      id: string;
    };
    export type RequestQuery = {};
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = VoucherDto;
  }

  /**
   * @description A discount, a voucher or nothing, and if it can be used today. Always 200, and it never uses the voucher. A live discount goes before an archived one with the same code.
   * @tags Discounts
   * @name LookUpDiscountCode
   * @summary Say what a typed code is
   * @request GET:/api/v1/discount-codes/{code}
   * @secure
   * @response `200` `(DiscountCodeDto)` 200
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `422` `(ResponseErrorDto)` Unprocessable Entity
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `DiscountCodeDto`
   */
  export namespace LookUpDiscountCode {
    export type RequestParams = {
      code: string;
    };
    export type RequestQuery = {};
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = DiscountCodeDto;
  }

  /**
 * @description Staff/admin billing screen. Filter by customer, kind and `uninvoiced=true` (what the next invoice would pick up, so without the lines of a membership bill that adds up to 0); `q` matches the description and the customer name.
 * @tags Billing
 * @name ListCharges
 * @summary List charges
 * @request GET:/api/v1/charges
 * @secure
 * @response `200` `{
    results: Array<ChargeDto>,
    meta: PageMetaDto,

}` 200
 * @response `401` `(ResponseErrorDto)` 401 Unauthorized
 * @response `403` `((ResponseErrorDto))` 403 403
 * @response `422` `(ResponseErrorDto)` Unprocessable Entity
 * @response `429` `(ResponseErrorDto)` Too Many Requests
 * @response `500` `(ResponseErrorDto)` Internal Server Error
 * @response `default` `void`
*/
  export namespace ListCharges {
    export type RequestParams = {};
    export type RequestQuery = {
      /**
       * The number of items to skip before starting to collect the result set, starting from 0.
       * @default 0
       * @example 0
       */
      offset?: number;
      /**
       * The number of items to retrieve per page.
       * @default 10
       * @example 10
       */
      limit?: number;
      /** The direction to sort the results, either 'ASC' or 'DESC'. */
      sort?: Sort;
      /** @format uuid */
      memberId?: string;
      /**
       * Only the rows a discount code produced or reduced (case-insensitive).
       * @example "LAUNCH20"
       */
      discountCode?: string;
      /** @format uuid */
      companyId?: string;
      /**
       * Only the charges a membership produced: plan fees, deposits charged and given back, discounts.
       * @format uuid
       */
      membershipId?: string;
      kind?: ChargeKind;
      /** true → only charges not yet on an invoice, without membership bills that add up to 0. */
      uninvoiced?: boolean;
      /** The search term to filter results. */
      q?: string;
    };
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = {
      results: Array<ChargeDto>;
      meta: PageMetaDto;
    };
  }

  /**
   * @description plan_fee and booking charges are flow-generated and cannot be created here. Negative amounts are credit-note lines. Kind `deposit` is only for giving a deposit back: its amount must be negative, and revenue does not change. A membership’s deposit is given back with `POST /memberships/:id/deposit-return`, which keeps the right VAT rate and never exceeds what is held. Passing `planId` derives amountHt/description/vatRate/accountingCode from a one-off catalog plan (any may still be overridden) — OfficeRnD’s "add a fee from a plan".
   * @tags Billing
   * @name CreateCharge
   * @summary Create a manual charge (one_off / store / deposit given back)
   * @request POST:/api/v1/charges
   * @secure
   * @response `201` `(ChargeDto)` 201
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `ChargeDto`
   */
  export namespace CreateCharge {
    export type RequestParams = {};
    export type RequestQuery = {};
    export type RequestBody = CreateChargeDto;
    export type RequestHeaders = {};
    export type ResponseBody = ChargeDto;
  }

  /**
   * @description Takes the filters of the list, except `uninvoiced`, which is the one key. No amounts.
   * @tags Billing
   * @name ChargeCounts
   * @summary How many charges each tab holds
   * @request GET:/api/v1/charges/counts
   * @secure
   * @response `200` `(ListCountsDto)` 200
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `422` `(ResponseErrorDto)` Unprocessable Entity
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `ListCountsDto`
   */
  export namespace ChargeCounts {
    export type RequestParams = {};
    export type RequestQuery = {
      /** @format uuid */
      memberId?: string;
      /**
       * Only the rows a discount code produced or reduced (case-insensitive).
       * @example "LAUNCH20"
       */
      discountCode?: string;
      /** @format uuid */
      companyId?: string;
      /**
       * Only the charges a membership produced: plan fees, deposits charged and given back, discounts.
       * @format uuid
       */
      membershipId?: string;
      kind?: ChargeKind;
      /** The search term to filter results. */
      q?: string;
    };
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = ListCountsDto;
  }

  /**
   * @description Covers the charges `GET /charges?uninvoiced=true` lists.
   * @tags Billing
   * @name ChargeStats
   * @summary Charges ready to invoice (admin only)
   * @request GET:/api/v1/charges/stats
   * @secure
   * @response `200` `(ChargeStatsDto)` 200
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `422` `(ResponseErrorDto)` Unprocessable Entity
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `ChargeStatsDto`
   */
  export namespace ChargeStats {
    export type RequestParams = {};
    export type RequestQuery = {};
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = ChargeStatsDto;
  }

  /**
   * @description Only while it is on no document or on a draft, which gets new totals. `ChargeDto.editable` says which charges these are.
   * @tags Billing
   * @name UpdateCharge
   * @summary Change a charge added by hand
   * @request PATCH:/api/v1/charges/{id}
   * @secure
   * @response `200` `(ChargeDto)` 200
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `404` `(ResponseErrorDto)` Not Found
   * @response `409` `((ResponseErrorDto))` 409
   * @response `422` `(ResponseErrorDto)` Unprocessable Entity
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `ChargeDto`
   */
  export namespace UpdateCharge {
    export type RequestParams = {
      id: string;
    };
    export type RequestQuery = {};
    export type RequestBody = UpdateChargeDto;
    export type RequestHeaders = {};
    export type ResponseBody = ChargeDto;
  }

  /**
   * @description For good, under the same rules as a change. A draft that loses its last line stays, but cannot be issued.
   * @tags Billing
   * @name DeleteCharge
   * @summary Remove a charge added by hand
   * @request DELETE:/api/v1/charges/{id}
   * @secure
   * @response `204` `void` 204
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `404` `(ResponseErrorDto)` Not Found
   * @response `409` `((ResponseErrorDto))` 409
   * @response `422` `(ResponseErrorDto)` Unprocessable Entity
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `void`
   */
  export namespace DeleteCharge {
    export type RequestParams = {
      id: string;
    };
    export type RequestQuery = {};
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = void;
  }

  /**
 * @description Invoices and tickets; `kind` keeps one of them. Staff/admin see all (filters status/customer); member-role callers see their own and their employer company's invoices. `overdue=true` keeps unpaid invoices past their due date, longest overdue first; `issuedFrom` and `issuedTo` bound the day of issue, both included, and leave drafts out; `q` matches the number and the customer name. Each result embeds its frozen charge lines and payment progress.
 * @tags Billing
 * @name ListInvoices
 * @summary List invoices
 * @request GET:/api/v1/invoices
 * @secure
 * @response `200` `{
    results: Array<InvoiceDto>,
    meta: PageMetaDto,

}` 200
 * @response `401` `(ResponseErrorDto)` 401 Unauthorized
 * @response `403` `((ResponseErrorDto))` 403 403
 * @response `422` `(ResponseErrorDto)` Unprocessable Entity Unprocessable Entity
 * @response `429` `(ResponseErrorDto)` Too Many Requests
 * @response `500` `(ResponseErrorDto)` Internal Server Error
 * @response `default` `void`
*/
  export namespace ListInvoices {
    export type RequestParams = {};
    export type RequestQuery = {
      /**
       * The number of items to skip before starting to collect the result set, starting from 0.
       * @default 0
       * @example 0
       */
      offset?: number;
      /**
       * The number of items to retrieve per page.
       * @default 10
       * @example 10
       */
      limit?: number;
      /** The direction to sort the results, either 'ASC' or 'DESC'. */
      sort?: Sort;
      /** Only invoices, or only tickets; both when left out. */
      kind?: InvoiceKind;
      /**
       * First day of issue listed, `YYYY-MM-DD` in Tunis time; leaves drafts out.
       * @format date
       * @example "2026-12-01"
       */
      issuedFrom?: string;
      /**
       * Last day of issue listed, included, `YYYY-MM-DD` in Tunis time; leaves drafts out.
       * @format date
       * @example "2026-12-31"
       */
      issuedTo?: string;
      status?: InvoiceStatus;
      /** @format uuid */
      memberId?: string;
      /** @format uuid */
      companyId?: string;
      /** true → only `sent` invoices past their due date, longest overdue first (`sort` is ignored). */
      overdue?: boolean;
      /** The search term to filter results. */
      q?: string;
    };
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = {
      results: Array<InvoiceDto>;
      meta: PageMetaDto;
    };
  }

  /**
   * @description Claims the given chargeIds — or ALL charges that `GET /charges?uninvoiced=true` lists for the customer — race-safely, freezes HT/VAT/TTC totals (VAT rounded per line, plus the timbre when there is something to pay), copies both parties and draws the next PREFIX-YYYY-NNNN number. A negative selection produces a credit note. Invoices are born issued (status sent). Charges of cancelled/pending bookings are never billable: the sweep skips them silently, an explicit chargeIds selection naming one fails with 422. The same goes for lines that take back a sale made on a ticket.
   * @tags Billing
   * @name CreateInvoice
   * @summary Issue an invoice (§6.4)
   * @request POST:/api/v1/invoices
   * @secure
   * @response `201` `(InvoiceDto)` 201
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `404` `(ResponseErrorDto)` Not Found
   * @response `409` `(ResponseErrorDto)` Conflict
   * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `InvoiceDto`
   */
  export namespace CreateInvoice {
    export type RequestParams = {};
    export type RequestQuery = {};
    export type RequestBody = CreateInvoiceDto;
    export type RequestHeaders = {};
    export type ResponseBody = InvoiceDto;
  }

  /**
   * @description Takes the filters of the list, except `status` and `overdue`, which are the tabs. Keys: every status, and `overdue`, whose invoices are also counted under `sent`. No amounts.
   * @tags Billing
   * @name InvoiceCounts
   * @summary How many invoices each tab holds
   * @request GET:/api/v1/invoices/counts
   * @secure
   * @response `200` `(ListCountsDto)` 200
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `422` `(ResponseErrorDto)` Unprocessable Entity Unprocessable Entity
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `ListCountsDto`
   */
  export namespace InvoiceCounts {
    export type RequestParams = {};
    export type RequestQuery = {
      /** Only invoices, or only tickets; both when left out. */
      kind?: InvoiceKind;
      /**
       * First day of issue listed, `YYYY-MM-DD` in Tunis time; leaves drafts out.
       * @format date
       * @example "2026-12-01"
       */
      issuedFrom?: string;
      /**
       * Last day of issue listed, included, `YYYY-MM-DD` in Tunis time; leaves drafts out.
       * @format date
       * @example "2026-12-31"
       */
      issuedTo?: string;
      /** @format uuid */
      memberId?: string;
      /** @format uuid */
      companyId?: string;
      /** The search term to filter results. */
      q?: string;
    };
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = ListCountsDto;
  }

  /**
   * @description Outstanding is net of payments and of what credit notes still owe back. Overdue covers the invoices `GET /invoices?overdue=true` lists, net of payments.
   * @tags Billing
   * @name InvoiceStats
   * @summary Money still to collect (admin only)
   * @request GET:/api/v1/invoices/stats
   * @secure
   * @response `200` `(InvoiceStatsDto)` 200
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `422` `(ResponseErrorDto)` Unprocessable Entity
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `InvoiceStatsDto`
   */
  export namespace InvoiceStats {
    export type RequestParams = {};
    export type RequestQuery = {};
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = InvoiceStatsDto;
  }

  /**
   * @description Streams the invoice as a French VAT facture PDF (attachment named after the invoice number, e.g. HS-2026-0042.pdf). Totals are printed from the frozen invoice columns; void invoices are marked ANNULÉE and negative totals render as a facture d’avoir. A ticket is one page as wide as an 80 mm receipt roll instead (T-2027-0001.pdf); once an invoice replaced it, it names that invoice and prints no lines. Member-role callers may only download their own invoices.
   * @tags Billing
   * @name DownloadInvoicePdf
   * @summary Download an invoice as a PDF
   * @request GET:/api/v1/invoices/{id}/download
   * @secure
   * @response `200` `File` The invoice PDF
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403 403
   * @response `404` `(ResponseErrorDto)` Not Found
   * @response `422` `(ResponseErrorDto)` Unprocessable Entity
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `void`
   */
  export namespace DownloadInvoicePdf {
    export type RequestParams = {
      id: string;
    };
    export type RequestQuery = {};
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = File;
  }

  /**
   * No description
   * @tags Billing
   * @name GetInvoice
   * @summary Get an invoice
   * @request GET:/api/v1/invoices/{id}
   * @secure
   * @response `200` `(InvoiceDto)` 200
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403 403
   * @response `404` `(ResponseErrorDto)` Not Found
   * @response `409` `(ResponseErrorDto)` Conflict
   * @response `422` `(ResponseErrorDto)` Unprocessable Entity
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `InvoiceDto`
   */
  export namespace GetInvoice {
    export type RequestParams = {
      id: string;
    };
    export type RequestQuery = {};
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = InvoiceDto;
  }

  /**
   * @description Drafts only — the charges are released back to uninvoiced. An issued invoice is retired with void, never deleted.
   * @tags Billing
   * @name DeleteDraftInvoice
   * @summary Drafts only — an issued invoice is retired with void (§4.14).
   * @request DELETE:/api/v1/invoices/{id}
   * @secure
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `404` `(ResponseErrorDto)` Not Found
   * @response `409` `(ResponseErrorDto)` Conflict
   * @response `422` `(ResponseErrorDto)` Unprocessable Entity
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `void`
   */
  export namespace DeleteDraftInvoice {
    export type RequestParams = {
      id: string;
    };
    export type RequestQuery = {};
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = any;
  }

  /**
   * @description What a document for these charges would come to: the sum before VAT, the VAT rounded line by line, the timbre and the total. A ticket has no timbre, and neither has a document with nothing to pay. Nothing is written, and whether the lines may go on one document is only checked when it is made.
   * @tags Billing
   * @name QuoteDocument
   * @summary Price chosen charges as an invoice or a ticket (dry-run)
   * @request POST:/api/v1/invoices/quote
   * @secure
   * @response `200` `(DocumentQuoteDto)` 200
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `404` `(ResponseErrorDto)` Not Found
   * @response `422` `(ResponseErrorDto)` Unprocessable Entity
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `DocumentQuoteDto`
   */
  export namespace QuoteDocument {
    export type RequestParams = {};
    export type RequestQuery = {};
    export type RequestBody = QuoteDocumentDto;
    export type RequestHeaders = {};
    export type ResponseBody = DocumentQuoteDto;
  }

  /**
   * @description Draws the sequential number, stamps today as the issue date and re-freezes the totals, with the timbre, from the charges as they stand now. Both parties are copied, and the invoice becomes immutable.
   * @tags Billing
   * @name IssueInvoice
   * @summary Issue a draft invoice
   * @request POST:/api/v1/invoices/{id}/issue
   * @secure
   * @response `200` `(InvoiceDto)` 200
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `404` `(ResponseErrorDto)` Not Found
   * @response `409` `(ResponseErrorDto)` Conflict
   * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `InvoiceDto`
   */
  export namespace IssueInvoice {
    export type RequestParams = {
      id: string;
    };
    export type RequestQuery = {};
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = InvoiceDto;
  }

  /**
   * @description Requires zero recorded payments. The invoice’s charges are released back to uninvoiced so they can be re-invoiced. Those of a cancelled booking are deleted with the uninvoiced lines that take them back: nothing was received, so nothing is given back.
   * @tags Billing
   * @name VoidInvoice
   * @summary Admin only (§5) — enforced by the roles list, not just permissions.
   * @request POST:/api/v1/invoices/{id}/void
   * @secure
   * @response `200` `(InvoiceDto)` 200
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `404` `(ResponseErrorDto)` Not Found
   * @response `409` `((ResponseErrorDto))` 409
   * @response `422` `(ResponseErrorDto)` Unprocessable Entity
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `InvoiceDto`
   */
  export namespace VoidInvoice {
    export type RequestParams = {
      id: string;
    };
    export type RequestQuery = {};
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = InvoiceDto;
  }

  /**
   * @description Answers the ticket, without a timbre and paid now in full. A draft becomes the ticket itself and keeps its id. A sent invoice, for admins only, becomes `void`, keeps its number and names the new ticket in `replacedBy`; its lines move to the ticket. When it holds only a part of what a booking gives back, discard or void it and bill all the lines with `POST /tickets`.
   * @tags Billing
   * @name InvoiceToTicket
   * @summary Staff too, for a draft; the service keeps a sent invoice for admins, as void does.
   * @request POST:/api/v1/invoices/{id}/to-ticket
   * @secure
   * @response `200` `(InvoiceDto)` 200
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `(ResponseErrorDto)` 403 403 Forbidden
   * @response `404` `(ResponseErrorDto)` Not Found
   * @response `409` `((ResponseErrorDto))` 409
   * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `InvoiceDto`
   */
  export namespace InvoiceToTicket {
    export type RequestParams = {
      id: string;
    };
    export type RequestQuery = {};
    export type RequestBody = InvoiceToTicketDto;
    export type RequestHeaders = {};
    export type ResponseBody = InvoiceDto;
  }

  /**
   * @description Payments accumulate; when Σ payments reach the TTC total the invoice flips to paid. A payment exceeding the remaining balance is rejected (the recording locks the invoice row, so concurrent payments cannot double-settle); a draft must be issued first. recorded_by is the calling staff user, resolved server-side. `withholding` (retenue à la source) is the amount on the client’s certificate: it settles the invoice without being money received, and needs the certificate number as `reference`.
   * @tags Billing
   * @name RecordPayment
   * @summary Record a payment against an invoice
   * @request POST:/api/v1/invoices/{id}/payments
   * @secure
   * @response `201` `(RecordPaymentResultDto)` 201
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `404` `(ResponseErrorDto)` Not Found
   * @response `409` `((ResponseErrorDto))` 409
   * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `RecordPaymentResultDto`
   */
  export namespace RecordPayment {
    export type RequestParams = {
      id: string;
    };
    export type RequestQuery = {};
    export type RequestBody = CreatePaymentDto;
    export type RequestHeaders = {};
    export type ResponseBody = RecordPaymentResultDto;
  }

  /**
   * @description The mirror of a payment: only an issued credit note (status `sent`, negative total) takes refunds. They accumulate; when they reach the total owed back the credit note becomes `paid`. A refund above what is still owed back is refused (the invoice row is locked, so two refunds cannot both pass). The money counts as given back on the refund’s own day in every received figure.
   * @tags Billing
   * @name RecordRefund
   * @summary On a credit note only: the money given back (DECISIONS #210).
   * @request POST:/api/v1/invoices/{id}/refunds
   * @secure
   * @response `201` `(RecordRefundResultDto)` 201
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `404` `(ResponseErrorDto)` Not Found
   * @response `409` `((ResponseErrorDto))` 409
   * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `RecordRefundResultDto`
   */
  export namespace RecordRefund {
    export type RequestParams = {
      id: string;
    };
    export type RequestQuery = {};
    export type RequestBody = CreateRefundDto;
    export type RequestHeaders = {};
    export type ResponseBody = RecordRefundResultDto;
  }

  /**
   * @description Who paid or was refunded, when, how much and how. Filters by day (`from` and `to`, calendar days in Tunis time, both included), `method`, `kind` and `q`, which looks in the invoice number, the customer’s name and the reference. `totals` sums every match, not only this page, with refunds deducted, and is there for admins only.
   * @tags Billing
   * @name ListPayments
   * @summary List payments and refunds, newest first
   * @request GET:/api/v1/payments
   * @secure
   * @response `200` `(PaymentPageDto)` 200
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `422` `(ResponseErrorDto)` Unprocessable Entity Unprocessable Entity
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `PaymentPageDto`
   */
  export namespace ListPayments {
    export type RequestParams = {};
    export type RequestQuery = {
      /**
       * The number of items to skip before starting to collect the result set, starting from 0.
       * @default 0
       * @example 0
       */
      offset?: number;
      /**
       * The number of items to retrieve per page.
       * @default 10
       * @example 10
       */
      limit?: number;
      /** The direction to sort the results, either 'ASC' or 'DESC'. */
      sort?: Sort;
      /**
       * First day listed, `YYYY-MM-DD` in Tunis time.
       * @format date
       * @example "2026-12-01"
       */
      from?: string;
      /**
       * Last day listed, included whole, `YYYY-MM-DD` in Tunis time.
       * @format date
       * @example "2026-12-31"
       */
      to?: string;
      method?: PaymentMethod;
      /** Only payments, or only refunds. */
      kind?: PaymentKind;
      /** The search term to filter results. */
      q?: string;
    };
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = PaymentPageDto;
  }

  /**
   * @description Sums payments by payment date, not by invoice date, less the refunds given back in the range. `from` and `to` are calendar days in Tunis time, both included. `withholding` payments are left out: the client kept that money as tax.
   * @tags Billing
   * @name PaymentStats
   * @summary Money received in a date range (admin only)
   * @request GET:/api/v1/payments/stats
   * @secure
   * @response `200` `(PaymentStatsDto)` 200
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `422` `(ResponseErrorDto)` Unprocessable Entity Unprocessable Entity
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `PaymentStatsDto`
   */
  export namespace PaymentStats {
    export type RequestParams = {};
    export type RequestQuery = {
      /**
       * First day counted, `YYYY-MM-DD` in Tunis time.
       * @format date
       * @example "2026-12-01"
       */
      from: string;
      /**
       * Last day counted, included whole, `YYYY-MM-DD` in Tunis time.
       * @format date
       * @example "2026-12-25"
       */
      to: string;
    };
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = PaymentStatsDto;
  }

  /**
   * @description Every `withholding` payment by payment date, oldest first and not paged, with the total: what the accountant sets off against the company’s own tax. `from` and `to` are calendar days in Tunis time, both included.
   * @tags Billing
   * @name ListWithholdings
   * @summary Retenues à la source in a date range (admin only)
   * @request GET:/api/v1/payments/withholdings
   * @secure
   * @response `200` `(WithholdingReportDto)` 200
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `422` `(ResponseErrorDto)` Unprocessable Entity Unprocessable Entity
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `WithholdingReportDto`
   */
  export namespace ListWithholdings {
    export type RequestParams = {};
    export type RequestQuery = {
      /**
       * First day counted, `YYYY-MM-DD` in Tunis time.
       * @format date
       * @example "2026-12-01"
       */
      from: string;
      /**
       * Last day counted, included whole, `YYYY-MM-DD` in Tunis time.
       * @format date
       * @example "2026-12-25"
       */
      to: string;
    };
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = WithholdingReportDto;
  }

  /**
   * @description The status of the invoice follows: `paid` when its total is reached, else `sent`. The old values and who changed them stay in `paymentCorrections` of the invoice. The money of a ticket, or of the invoice that replaced one, cannot be changed.
   * @tags Billing
   * @name UpdatePayment
   * @summary Correct a payment or refund typed wrongly
   * @request PATCH:/api/v1/payments/{id}
   * @secure
   * @response `200` `(PaymentDto)` 200
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `404` `(ResponseErrorDto)` Not Found
   * @response `409` `((ResponseErrorDto))` 409
   * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `PaymentDto`
   */
  export namespace UpdatePayment {
    export type RequestParams = {
      id: string;
    };
    export type RequestQuery = {};
    export type RequestBody = UpdatePaymentDto;
    export type RequestHeaders = {};
    export type ResponseBody = PaymentDto;
  }

  /**
   * @description It leaves every list and total, and its invoice is `sent` again. What it was and who removed it stay in `paymentCorrections` of the invoice. The same money is locked as for a change.
   * @tags Billing
   * @name DeletePayment
   * @summary Remove a payment or refund typed wrongly
   * @request DELETE:/api/v1/payments/{id}
   * @secure
   * @response `204` `void` 204
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `404` `(ResponseErrorDto)` Not Found
   * @response `409` `((ResponseErrorDto))` 409
   * @response `422` `(ResponseErrorDto)` Unprocessable Entity
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `void`
   */
  export namespace DeletePayment {
    export type RequestParams = {
      id: string;
    };
    export type RequestQuery = {};
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = void;
  }

  /**
   * @description By the day each ticket was made, `from` and `to` in Tunis time and both included: HT, VAT and total per day and VAT rate, refund tickets taken off, and the sums of the period. Deposits are apart. A ticket an invoice replaced still counts; `replacedByInvoice` and `replacedEarlierInvoice` (tickets that replaced an invoice of an earlier month) each show sales that an invoice counts too. A ticket can be in both. The accountant decides in which month that VAT is declared.
   * @tags Billing
   * @name GetTicketReport
   * @summary Tickets of a period with their VAT (admin only)
   * @request GET:/api/v1/tickets/report
   * @secure
   * @response `200` `(TicketReportDto)` 200
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `422` `(ResponseErrorDto)` Unprocessable Entity Unprocessable Entity
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `TicketReportDto`
   */
  export namespace GetTicketReport {
    export type RequestParams = {};
    export type RequestQuery = {
      /**
       * First day counted, `YYYY-MM-DD` in Tunis time.
       * @format date
       * @example "2026-12-01"
       */
      from: string;
      /**
       * Last day counted, included whole, `YYYY-MM-DD` in Tunis time.
       * @format date
       * @example "2026-12-25"
       */
      to: string;
    };
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = TicketReportDto;
  }

  /**
   * @description Claims the charges as `POST /invoices` does, freezes the totals without a timbre, draws the next T-YYYY-NNNN number and records the payment of the whole total, all in one save: a ticket is always `paid`. A negative total makes a refund ticket, and the money given back is recorded instead; it is never more than the lines take back from sales made on a ticket. What a booking gives back goes on one ticket: a line on a draft counts as left out, so discard the draft first. Read it with `GET /invoices/:id`, list it with `GET /invoices?kind=ticket`.
   * @tags Billing
   * @name CreateTicket
   * @summary Bill a customer with a ticket (till receipt)
   * @request POST:/api/v1/tickets
   * @secure
   * @response `201` `(InvoiceDto)` 201
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `404` `((ResponseErrorDto))` 404
   * @response `409` `((ResponseErrorDto))` 409
   * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `InvoiceDto`
   */
  export namespace CreateTicket {
    export type RequestParams = {};
    export type RequestQuery = {};
    export type RequestBody = CreateTicketDto;
    export type RequestHeaders = {};
    export type ResponseBody = InvoiceDto;
  }

  /**
   * @description Writes every line of the ticket again with the opposite amount, puts them on a new refund ticket and records the money given back, all in one save; answers the refund ticket. The pass, the membership or the booking behind the ticket is not cancelled.
   * @tags Billing
   * @name RefundTicket
   * @summary Refund a whole ticket
   * @request POST:/api/v1/tickets/{id}/refund
   * @secure
   * @response `201` `(InvoiceDto)` 201
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `404` `(ResponseErrorDto)` Not Found
   * @response `409` `((ResponseErrorDto))` 409
   * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `InvoiceDto`
   */
  export namespace RefundTicket {
    export type RequestParams = {
      id: string;
    };
    export type RequestQuery = {};
    export type RequestBody = RefundTicketDto;
    export type RequestHeaders = {};
    export type ResponseBody = InvoiceDto;
  }

  /**
   * @description Makes an invoice of today for the same customer, with a new number and the timbre, and answers it. It takes over the lines and the payment of the ticket, whose amount, day, way of paying and recorder stay; the timbre is a second payment, made now, so the invoice is `paid`. The ticket becomes `void`, keeps its number and totals, and names the invoice in `replacedBy`.
   * @tags Billing
   * @name TicketToInvoice
   * @summary Switch a ticket to an invoice
   * @request POST:/api/v1/tickets/{id}/to-invoice
   * @secure
   * @response `200` `(InvoiceDto)` 200
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `404` `((ResponseErrorDto))` 404
   * @response `409` `((ResponseErrorDto))` 409
   * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `InvoiceDto`
   */
  export namespace TicketToInvoice {
    export type RequestParams = {
      id: string;
    };
    export type RequestQuery = {};
    export type RequestBody = TicketToInvoiceDto;
    export type RequestHeaders = {};
    export type ResponseBody = InvoiceDto;
  }

  /**
 * @description Cross-cutting ledger listing. Filters: membership, booking, check-in, credit type, kind (grant/consumption), member (memberships held by the member or their employer company — the pool they actually spend), company, and an occurred_at range (startDate/endDate, both inclusive and independently optional). `q` matches the name of the member or company holding the membership. Balances live on GET /credits/balances — they are per-membership computations, not row queries.
 * @tags Credits
 * @name ListCredits
 * @summary List credit ledger rows
 * @request GET:/api/v1/credits
 * @secure
 * @response `200` `{
    results: Array<CreditTransactionDto>,
    meta: PageMetaDto,

}` 200
 * @response `401` `(ResponseErrorDto)` 401 Unauthorized
 * @response `403` `((ResponseErrorDto))` 403 403
 * @response `422` `(ResponseErrorDto)` Unprocessable Entity Unprocessable Entity
 * @response `429` `(ResponseErrorDto)` Too Many Requests
 * @response `500` `(ResponseErrorDto)` Internal Server Error
 * @response `default` `void`
*/
  export namespace ListCredits {
    export type RequestParams = {};
    export type RequestQuery = {
      /**
       * The number of items to skip before starting to collect the result set, starting from 0.
       * @default 0
       * @example 0
       */
      offset?: number;
      /**
       * The number of items to retrieve per page.
       * @default 10
       * @example 10
       */
      limit?: number;
      /** The direction to sort the results, either 'ASC' or 'DESC'. */
      sort?: Sort;
      /** @format uuid */
      membershipId?: string;
      /**
       * Memberships held by the member OR their employer company.
       * @format uuid
       */
      memberId?: string;
      /** @format uuid */
      companyId?: string;
      /** @format uuid */
      bookingId?: string;
      /** @format uuid */
      checkinId?: string;
      /** @example "room_hour" */
      creditType?: string;
      /** grant = positive deltas, consumption = negative deltas. */
      kind?: CreditTransactionKind;
      /**
       * Inclusive lower bound on occurred_at.
       * @format date-time
       */
      startDate?: string;
      /**
       * Inclusive upper bound on occurred_at.
       * @format date-time
       */
      endDate?: string;
      /** The search term to filter results. */
      q?: string;
    };
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = {
      results: Array<CreditTransactionDto>;
      meta: PageMetaDto;
    };
  }

  /**
   * @description Staff/admin comps, goodwill and corrections — the only entry path for credits outside plan create/renew. An optional resource-type scope restricts where the credits are spendable (NULL = any); an optional future expiry bounds them in time.
   * @tags Credits
   * @name GrantCredit
   * @summary Manually grant credits to a membership
   * @request POST:/api/v1/credits
   * @secure
   * @response `201` `(CreditTransactionDto)` 201
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `404` `((ResponseErrorDto))` 404
   * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `CreditTransactionDto`
   */
  export namespace GrantCredit {
    export type RequestParams = {};
    export type RequestQuery = {};
    export type RequestBody = GrantCreditDto;
    export type RequestHeaders = {};
    export type ResponseBody = CreditTransactionDto;
  }

  /**
   * @description FIFO, expiry-aware balances grouped per membership, one entry per credit type. `memberId` covers memberships held by the member or their employer company; at least one id filter is required. With startDate/endDate the result is a STATEMENT for that window: granted/consumed/expired count only movement inside it, while available is the balance as of endDate (cumulative — the start bound cannot apply to it), so granted = consumed + expired + available holds only without a startDate. Members see their own balances via GET /me.
   * @tags Credits
   * @name GetCreditBalances
   * @summary Credit balances of a membership, member or company
   * @request GET:/api/v1/credits/balances
   * @secure
   * @response `200` `(CreditBalancesDto)` 200
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `404` `(ResponseErrorDto)` Not Found
   * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `CreditBalancesDto`
   */
  export namespace GetCreditBalances {
    export type RequestParams = {};
    export type RequestQuery = {
      /** @format uuid */
      membershipId?: string;
      /**
       * Memberships held by the member OR their employer company.
       * @format uuid
       */
      memberId?: string;
      /** @format uuid */
      companyId?: string;
      /**
       * Inclusive start of the statement window.
       * @format date-time
       */
      startDate?: string;
      /**
       * Inclusive end of the statement window; defaults to now.
       * @format date-time
       */
      endDate?: string;
    };
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = CreditBalancesDto;
  }

  /**
   * @description What bookings and check-ins spend, then any other kind a plan gives. A kind is matched letter by letter when it is spent.
   * @tags Credits
   * @name ListCreditTypes
   * @summary Kinds of credit that staff can give
   * @request GET:/api/v1/credits/types
   * @secure
   * @response `200` `Array<CreditTypeDto>`
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `422` `(ResponseErrorDto)` Unprocessable Entity
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `Array<CreditTypeDto>`
   */
  export namespace ListCreditTypes {
    export type RequestParams = {};
    export type RequestQuery = {};
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = Array<CreditTypeDto>;
  }

  /**
   * No description
   * @tags Credits
   * @name GetCredit
   * @summary Get a credit ledger row
   * @request GET:/api/v1/credits/{id}
   * @secure
   * @response `200` `(CreditTransactionDto)` 200
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `404` `(ResponseErrorDto)` Not Found
   * @response `422` `(ResponseErrorDto)` Unprocessable Entity
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `CreditTransactionDto`
   */
  export namespace GetCredit {
    export type RequestParams = {
      id: string;
    };
    export type RequestQuery = {};
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = CreditTransactionDto;
  }

  /**
   * @description Grants only — consumptions are immutable (they belong to their booking/check-in). Explicit null clears a field (open-ended expiry / wildcard scope). A scope change that would orphan an already-allocated consumption is refused.
   * @tags Credits
   * @name UpdateCredit
   * @summary Correct a credit GRANT row
   * @request PATCH:/api/v1/credits/{id}
   * @secure
   * @response `200` `(CreditTransactionDto)` 200
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `404` `((ResponseErrorDto))` 404
   * @response `409` `((ResponseErrorDto))` 409
   * @response `422` `(ResponseErrorDto)` Unprocessable Entity Unprocessable Entity
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `CreditTransactionDto`
   */
  export namespace UpdateCredit {
    export type RequestParams = {
      id: string;
    };
    export type RequestQuery = {};
    export type RequestBody = UpdateCreditDto;
    export type RequestHeaders = {};
    export type ResponseBody = CreditTransactionDto;
  }

  /**
   * @description Deletes a grant no consumption has been allocated against (fat-fingered manual grant). Anything already touched by consumption — and every consumption row — is refused: the ledger is append-only and corrections are compensating entries.
   * @tags Credits
   * @name DeleteCredit
   * @summary Void an UNCONSUMED grant (admin)
   * @request DELETE:/api/v1/credits/{id}
   * @secure
   * @response `204` `void` 204
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `404` `(ResponseErrorDto)` Not Found
   * @response `409` `((ResponseErrorDto))` 409
   * @response `422` `(ResponseErrorDto)` Unprocessable Entity
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `void`
   */
  export namespace DeleteCredit {
    export type RequestParams = {
      id: string;
    };
    export type RequestQuery = {};
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = void;
  }

  /**
 * @description Staff/admin only. `status` filters the derived lifecycle in the query (dates and pauses), so the totals match the tabs; `expiringBefore` matches ends_at ≤ date (renewal follow-ups); `memberId`/`companyId` filter the direct holder (no employer-company pooling), while `forCompanyId` returns a company's whole roster — its own memberships plus those held by its members — and cannot be combined with `companyId`. `q` searches the membership label, the member name and the company name. `from` and `to` (`YYYY-MM-DD`, both included, either one alone) keep the memberships whose first day is in the range: with `dayPass=true` the day a pass is for, as GET /analytics/day-passes counts it, though a pass cancelled before its day is listed, as `ended`, and not counted there. Each row carries the `resources` it has now or gets later.
 * @tags Memberships
 * @name ListMemberships
 * @summary List memberships
 * @request GET:/api/v1/memberships
 * @secure
 * @response `200` `{
    results: Array<MembershipDto>,
    meta: PageMetaDto,

}` 200
 * @response `401` `(ResponseErrorDto)` 401 Unauthorized
 * @response `403` `((ResponseErrorDto))` 403 403
 * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
 * @response `429` `(ResponseErrorDto)` Too Many Requests
 * @response `500` `(ResponseErrorDto)` Internal Server Error
 * @response `default` `void`
*/
  export namespace ListMemberships {
    export type RequestParams = {};
    export type RequestQuery = {
      /**
       * The number of items to skip before starting to collect the result set, starting from 0.
       * @default 0
       * @example 0
       */
      offset?: number;
      /**
       * The number of items to retrieve per page.
       * @default 10
       * @example 10
       */
      limit?: number;
      /** The direction to sort the results, either 'ASC' or 'DESC'. */
      sort?: Sort;
      /** Filters on the DERIVED status via date conditions. */
      status?: MembershipStatus;
      /** @format uuid */
      planId?: string;
      /**
       * Memberships held DIRECTLY by this member (no employer-company pooling).
       * @format uuid
       */
      memberId?: string;
      /** @format uuid */
      companyId?: string;
      /**
       * Memberships billed to this company or held by any of its members. Mutually exclusive with companyId.
       * @format uuid
       */
      forCompanyId?: string;
      /**
       * Memberships whose ends_at falls on or before this date.
       * @example "2026-09-01"
       */
      expiringBefore?: string;
      /** `true` keeps active memberships whose next cycle has started and is not billed yet. */
      renewalDue?: boolean;
      /** `true` keeps day passes only, `false` leaves them out (DECISIONS #224). */
      dayPass?: boolean;
      /**
       * Keeps those whose first day, for a day pass the day it is for, is this one or later.
       * @format date
       * @example "2026-12-01"
       */
      from?: string;
      /**
       * Keeps those whose first day, for a day pass the day it is for, is this one or earlier.
       * @format date
       * @example "2026-12-31"
       */
      to?: string;
      /** The search term to filter results. */
      q?: string;
    };
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = {
      results: Array<MembershipDto>;
      meta: PageMetaDto;
    };
  }

  /**
   * @description Single transaction: validates the customer (member XOR company), snapshots the plan + benefits, grants initial credits (with expiry), writes the plan_fee (and deposit) charge. Status is derived from the dates. An optional endsAt makes the membership fixed-term (inclusive last active day). Optional overrides: priceHt and deposit (0 = waived) write into the snapshot only; name defaults to the plan name. discounts are copied to the membership with their terms of today. A voucher in discounts is used by the sale. Credits the plan grants also pay for the bookings in creditBookingIds, earliest first.
   * @tags Memberships
   * @name CreateMembership
   * @summary Create a membership (§6.1)
   * @request POST:/api/v1/memberships
   * @secure
   * @response `201` `(MembershipDto)` 201
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `404` `(ResponseErrorDto)` Not Found
   * @response `409` `((ResponseErrorDto))` 409
   * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `MembershipDto`
   */
  export namespace CreateMembership {
    export type RequestParams = {};
    export type RequestQuery = {};
    export type RequestBody = CreateMembershipDto;
    export type RequestHeaders = {};
    export type ResponseBody = MembershipDto;
  }

  /**
   * @description Counts by derived status (dates and pauses, in the query — the same rule the list filters on), by bill-to and by plan, plus an eight-week trend of memberships created and memberships starting. Accepts the list filters, `status` and `expiringBefore`, `from` and `to` included, minus pagination.
   * @tags Memberships
   * @name MembershipStats
   * @summary Membership statistics
   * @request GET:/api/v1/memberships/stats
   * @secure
   * @response `200` `(MembershipStatsDto)` 200
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `MembershipStatsDto`
   */
  export namespace MembershipStats {
    export type RequestParams = {};
    export type RequestQuery = {
      /** Counts only memberships with this derived status, as the list filters them. */
      status?: MembershipStatus;
      /**
       * Counts only memberships whose ends_at falls on or before this date.
       * @example "2026-09-01"
       */
      expiringBefore?: string;
      /** `true` keeps active memberships whose next cycle has started and is not billed yet. */
      renewalDue?: boolean;
      /** `true` keeps day passes only, `false` leaves them out (DECISIONS #224). */
      dayPass?: boolean;
      /**
       * Keeps those whose first day, for a day pass the day it is for, is this one or later.
       * @format date
       * @example "2026-12-01"
       */
      from?: string;
      /**
       * Keeps those whose first day, for a day pass the day it is for, is this one or earlier.
       * @format date
       * @example "2026-12-31"
       */
      to?: string;
      /** @format uuid */
      planId?: string;
      /**
       * Memberships held DIRECTLY by this member (no employer-company pooling).
       * @format uuid
       */
      memberId?: string;
      /** @format uuid */
      companyId?: string;
      /**
       * Memberships billed to this company or held by any of its members. Mutually exclusive with companyId.
       * @format uuid
       */
      forCompanyId?: string;
      /** Matches the membership label, the member name or the company name. */
      q?: string;
    };
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = MembershipStatsDto;
  }

  /**
   * @description Members reach only memberships held by themselves or their employer company, without the notes staff wrote on it and its discounts. planSnapshot carries the contractual terms.
   * @tags Memberships
   * @name GetMembership
   * @summary Get a membership
   * @request GET:/api/v1/memberships/{id}
   * @secure
   * @response `200` `(MembershipDto)` 200
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `(ResponseErrorDto)` 403 403 Forbidden
   * @response `404` `(ResponseErrorDto)` Not Found
   * @response `422` `(ResponseErrorDto)` Unprocessable Entity
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `MembershipDto`
   */
  export namespace GetMembership {
    export type RequestParams = {
      id: string;
    };
    export type RequestQuery = {};
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = MembershipDto;
  }

  /**
   * @description Cosmetic fields (name/notes), automatic renewal and the end date. The discounts have their own endpoints. endsAt: move the INCLUSIVE last active day with no notice period (today or a past date ends the membership at once), or null to make it open-ended; assignments are capped at endsAt + 1 in the same transaction, and a later end never re-extends assignments capped earlier. Other contractual terms (startsAt included) are frozen in planSnapshot.
   * @tags Memberships
   * @name UpdateMembership
   * @summary Update a membership label/notes/end date
   * @request PATCH:/api/v1/memberships/{id}
   * @secure
   * @response `200` `(MembershipDto)` 200
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `404` `(ResponseErrorDto)` Not Found
   * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `MembershipDto`
   */
  export namespace UpdateMembership {
    export type RequestParams = {
      id: string;
    };
    export type RequestQuery = {};
    export type RequestBody = UpdateMembershipDto;
    export type RequestHeaders = {};
    export type ResponseBody = MembershipDto;
  }

  /**
   * @description `next_renewal` keeps the change with the membership until its next cycle is billed. `now` puts the new plan in place of the old one for the whole running cycle: charges not on an issued invoice are replaced, an invoiced cycle gets a line with the difference, and the new credits are given less what was used in this cycle. Old plan credits are never kept. A higher deposit is charged for the difference; a lower one gives nothing back. The membership keeps its discounts but those in `removeDiscountIds`; one that is not for the new plan must be removed, else 422 `discount_not_eligible`. The running bill then keeps the discounts it had: one added since counts from the next bill on. A voucher in `discounts` is used when the change is saved, also for the next renewal; it opens again when that change is dropped or replaced.
   * @tags Memberships
   * @name ChangeMembershipPlan
   * @summary Move a membership to another plan
   * @request POST:/api/v1/memberships/{id}/plan-change
   * @secure
   * @response `200` `(PlanChangeDto)` 200
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `404` `((ResponseErrorDto))` 404
   * @response `409` `((ResponseErrorDto))` 409
   * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `PlanChangeDto`
   */
  export namespace ChangeMembershipPlan {
    export type RequestParams = {
      id: string;
    };
    export type RequestQuery = {};
    export type RequestBody = ChangePlanDto;
    export type RequestHeaders = {};
    export type ResponseBody = PlanChangeDto;
  }

  /**
   * @description Does nothing when none is planned. The vouchers the change used open again. It works after the membership has ended too.
   * @tags Memberships
   * @name DropMembershipPlanChange
   * @summary Drop the change of plan or price planned for the next renewal
   * @request DELETE:/api/v1/memberships/{id}/plan-change
   * @secure
   * @response `204` `void` 204
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `404` `(ResponseErrorDto)` Not Found
   * @response `422` `(ResponseErrorDto)` Unprocessable Entity
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `void`
   */
  export namespace DropMembershipPlanChange {
    export type RequestParams = {
      id: string;
    };
    export type RequestQuery = {};
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = void;
  }

  /**
   * @description The same answer and refusals as the change. Saves nothing.
   * @tags Memberships
   * @name PreviewMembershipPlanChange
   * @summary What a change of plan would do
   * @request POST:/api/v1/memberships/{id}/plan-change/preview
   * @secure
   * @response `200` `(PlanChangeDto)` 200
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `404` `((ResponseErrorDto))` 404
   * @response `409` `((ResponseErrorDto))` 409
   * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `PlanChangeDto`
   */
  export namespace PreviewMembershipPlanChange {
    export type RequestParams = {
      id: string;
    };
    export type RequestQuery = {};
    export type RequestBody = ChangePlanDto;
    export type RequestHeaders = {};
    export type ResponseBody = PlanChangeDto;
  }

  /**
   * @description Credits, deposit, extras and discount stay, also on a plan no longer sold. `next_renewal` keeps the price until the next cycle is billed. `now` counts for the whole running cycle: its fee is replaced, or on an invoiced cycle a line with the difference added. That bill keeps the discounts it had: one added since counts from the next bill on, one removed since still counts.
   * @tags Memberships
   * @name ChangeMembershipPrice
   * @summary Change the price of one membership
   * @request POST:/api/v1/memberships/{id}/price-change
   * @secure
   * @response `200` `(PlanChangeDto)` 200
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `404` `(ResponseErrorDto)` Not Found
   * @response `409` `((ResponseErrorDto))` 409
   * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `PlanChangeDto`
   */
  export namespace ChangeMembershipPrice {
    export type RequestParams = {
      id: string;
    };
    export type RequestQuery = {};
    export type RequestBody = ChangePriceDto;
    export type RequestHeaders = {};
    export type ResponseBody = PlanChangeDto;
  }

  /**
   * @description The same answer and refusals as the change. Saves nothing.
   * @tags Memberships
   * @name PreviewMembershipPriceChange
   * @summary What a change of price would do
   * @request POST:/api/v1/memberships/{id}/price-change/preview
   * @secure
   * @response `200` `(PlanChangeDto)` 200
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `404` `(ResponseErrorDto)` Not Found
   * @response `409` `((ResponseErrorDto))` 409
   * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `PlanChangeDto`
   */
  export namespace PreviewMembershipPriceChange {
    export type RequestParams = {
      id: string;
    };
    export type RequestQuery = {};
    export type RequestBody = ChangePriceDto;
    export type RequestHeaders = {};
    export type ResponseBody = PlanChangeDto;
  }

  /**
   * @description Copied with its terms of today, beside the discounts the membership has. It counts from the next bill on; bills made already do not change. While a move to another plan waits it must also be for that plan, and go with the discounts the move adds. On a plan sold once only room discounts can be added: its bill is made. A voucher is used by this, and opens again when the discount is removed before any bill had it. Answers the membership as GET /memberships/:id does.
   * @tags Memberships
   * @name AddMembershipDiscount
   * @summary Give a discount to a membership
   * @request POST:/api/v1/memberships/{id}/discounts
   * @secure
   * @response `201` `(MembershipDto)` 201
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `404` `((ResponseErrorDto))` 404
   * @response `409` `((ResponseErrorDto))` 409
   * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `MembershipDto`
   */
  export namespace AddMembershipDiscount {
    export type RequestParams = {
      id: string;
    };
    export type RequestQuery = {};
    export type RequestBody = GivenDiscountDto;
    export type RequestHeaders = {};
    export type ResponseBody = MembershipDto;
  }

  /**
   * @description The same refusals as giving the discount. Saves nothing and uses no voucher. `nextBill` is null when no bill will come.
   * @tags Memberships
   * @name PreviewMembershipDiscount
   * @summary The next bill and the usual price with one more discount
   * @request POST:/api/v1/memberships/{id}/discounts/preview
   * @secure
   * @response `200` `(DiscountPreviewDto)` 200
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `404` `((ResponseErrorDto))` 404
   * @response `409` `((ResponseErrorDto))` 409
   * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `DiscountPreviewDto`
   */
  export namespace PreviewMembershipDiscount {
    export type RequestParams = {
      id: string;
    };
    export type RequestQuery = {};
    export type RequestBody = GivenDiscountDto;
    export type RequestHeaders = {};
    export type ResponseBody = DiscountPreviewDto;
  }

  /**
   * @description `rowId` is the `id` in the `discounts` of the membership, not the discount. Bills made already keep it, so a plan discount of a plan sold once cannot go. Answers the membership as GET /memberships/:id does.
   * @tags Memberships
   * @name RemoveMembershipDiscount
   * @summary Take a discount off a membership
   * @request DELETE:/api/v1/memberships/{id}/discounts/{rowId}
   * @secure
   * @response `200` `(MembershipDto)` 200
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `404` `((ResponseErrorDto))` 404
   * @response `409` `((ResponseErrorDto))` 409
   * @response `422` `(ResponseErrorDto)` Unprocessable Entity
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `MembershipDto`
   */
  export namespace RemoveMembershipDiscount {
    export type RequestParams = {
      id: string;
      rowId: string;
    };
    export type RequestQuery = {};
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = MembershipDto;
  }

  /**
   * @description Sets cancelled_at = today and ends_at per the SNAPSHOT's cancellationDays notice period — never later than an agreed fixed-term ends_at. The membership stays active until ends_at passes; one cancelled before its first day never runs, and is `ended` at once whatever its ends_at, and gives back its office or desk the same day.
   * @tags Memberships
   * @name CancelMembership
   * @summary Cancel a membership
   * @request POST:/api/v1/memberships/{id}/cancel
   * @secure
   * @response `200` `(MembershipDto)` 200
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `404` `(ResponseErrorDto)` Not Found
   * @response `409` `(ResponseErrorDto)` Conflict
   * @response `422` `(ResponseErrorDto)` Unprocessable Entity
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `MembershipDto`
   */
  export namespace CancelMembership {
    export type RequestParams = {
      id: string;
    };
    export type RequestQuery = {};
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = MembershipDto;
  }

  /**
   * @description Pauses are history: resuming closes a row, it never deletes one.
   * @tags Memberships
   * @name ListMembershipPauses
   * @summary List a membership’s pause history
   * @request GET:/api/v1/memberships/{id}/pauses
   * @secure
   * @response `200` `Array<MembershipPauseDto>`
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `404` `(ResponseErrorDto)` Not Found
   * @response `422` `(ResponseErrorDto)` Unprocessable Entity
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `Array<MembershipPauseDto>`
   */
  export namespace ListMembershipPauses {
    export type RequestParams = {
      id: string;
    };
    export type RequestQuery = {};
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = Array<MembershipPauseDto>;
  }

  /**
   * @description Suspends the membership for a half-open date range (startsAt inclusive, endsAt exclusive; omit endsAt to pause indefinitely and close it later with resume). While paused the membership grants no credits, check-ins or bookings, and a cycle covered end to end by pauses is not billed — a partially paused cycle bills in full. The resource assignment is KEPT and credits already granted keep their original expiry.
   * @tags Memberships
   * @name PauseMembership
   * @summary Pause a membership
   * @request POST:/api/v1/memberships/{id}/pause
   * @secure
   * @response `201` `(MembershipPauseDto)` 201
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `404` `(ResponseErrorDto)` Not Found
   * @response `409` `(ResponseErrorDto)` Conflict
   * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `MembershipPauseDto`
   */
  export namespace PauseMembership {
    export type RequestParams = {
      id: string;
    };
    export type RequestQuery = {};
    export type RequestBody = CreateMembershipPauseDto;
    export type RequestHeaders = {};
    export type ResponseBody = MembershipPauseDto;
  }

  /**
   * @description Closes the open pause. endsAt is the first ACTIVE day again and defaults to today. A pause resumed on the day it started is removed, as it never lasted a day.
   * @tags Memberships
   * @name ResumeMembership
   * @summary Resume a paused membership
   * @request POST:/api/v1/memberships/{id}/resume
   * @secure
   * @response `200` `(MembershipPauseDto)` 200
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `404` `(ResponseErrorDto)` Not Found
   * @response `409` `(ResponseErrorDto)` Conflict
   * @response `422` `(ResponseErrorDto)` Unprocessable Entity Unprocessable Entity
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `MembershipPauseDto`
   */
  export namespace ResumeMembership {
    export type RequestParams = {
      id: string;
    };
    export type RequestQuery = {};
    export type RequestBody = ResumeMembershipDto;
    export type RequestHeaders = {};
    export type ResponseBody = MembershipPauseDto;
  }

  /**
   * @description Held is what the membership’s `deposit` charges add up to, per VAT rate. This writes negative `deposit` charges on the membership, one per VAT rate and document it was paid on, each at the rate it was charged at; a part is taken from the lowest rate first. Without `amountHt` everything held is given back. No document is made: bill the lines on the kind their `reversesKind` names, a ticket, or a credit note with its refund recorded on it.
   * @tags Memberships
   * @name ReturnMembershipDeposit
   * @summary Writes the negative deposit lines; staff then invoice them as a credit note (DECISIONS #211).
   * @request POST:/api/v1/memberships/{id}/deposit-return
   * @secure
   * @response `201` `(DepositReturnResultDto)` 201
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `404` `(ResponseErrorDto)` Not Found
   * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `DepositReturnResultDto`
   */
  export namespace ReturnMembershipDeposit {
    export type RequestParams = {
      id: string;
    };
    export type RequestQuery = {};
    export type RequestBody = ReturnDepositDto;
    export type RequestHeaders = {};
    export type ResponseBody = DepositReturnResultDto;
  }

  /**
   * @description Cycles are anchored to starts_at. Grants the per-cycle credits (expiring at the cycle's end) and writes the cycle's plan_fee charge. Recurring plans only, and not once the membership has ended: move its end date first.
   * @tags Memberships
   * @name RenewMembership
   * @summary Renew the next billing cycle
   * @request POST:/api/v1/memberships/{id}/renew
   * @secure
   * @response `200` `(MembershipDto)` 200
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `404` `(ResponseErrorDto)` Not Found
   * @response `409` `(ResponseErrorDto)` Conflict
   * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `MembershipDto`
   */
  export namespace RenewMembership {
    export type RequestParams = {
      id: string;
    };
    export type RequestQuery = {};
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = MembershipDto;
  }

  /**
 * @description Staff/admin only. `activeOn` matches assignments covering that business date (startsAt ≤ date < endsAt, endsAt NULL = open).
 * @tags Assignments
 * @name ListAssignments
 * @summary List resource assignments
 * @request GET:/api/v1/assignments
 * @secure
 * @response `200` `{
    results: Array<AssignmentDto>,
    meta: PageMetaDto,

}` 200
 * @response `401` `(ResponseErrorDto)` 401 Unauthorized
 * @response `403` `((ResponseErrorDto))` 403 403
 * @response `422` `(ResponseErrorDto)` Unprocessable Entity
 * @response `429` `(ResponseErrorDto)` Too Many Requests
 * @response `500` `(ResponseErrorDto)` Internal Server Error
 * @response `default` `void`
*/
  export namespace ListAssignments {
    export type RequestParams = {};
    export type RequestQuery = {
      /**
       * The number of items to skip before starting to collect the result set, starting from 0.
       * @default 0
       * @example 0
       */
      offset?: number;
      /**
       * The number of items to retrieve per page.
       * @default 10
       * @example 10
       */
      limit?: number;
      /** The direction to sort the results, either 'ASC' or 'DESC'. */
      sort?: Sort;
      /** @format uuid */
      resourceId?: string;
      /** @format uuid */
      membershipId?: string;
      /**
       * Only assignments covering this business date.
       * @example "2026-08-01"
       */
      activeOn?: string;
      /** The search term to filter results. */
      q?: string;
    };
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = {
      results: Array<AssignmentDto>;
      meta: PageMetaDto;
    };
  }

  /**
   * @description The resource type must be canAssign and the membership must not be ended. Overlaps for the same resource are rejected at the database (GiST exclusion) — 23P01 → 409. On a fixed-term membership an omitted or later `endsAt` is silently CAPPED to the day after the membership ends (its ends_at is the last active day, an assignment ends_at is the first free day), never rejected — read the response to see the stored boundary.
   * @tags Assignments
   * @name CreateAssignment
   * @summary Assign a resource to a membership
   * @request POST:/api/v1/assignments
   * @secure
   * @response `201` `(AssignmentDto)` 201
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `409` `(ResponseErrorDto)` Conflict
   * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `AssignmentDto`
   */
  export namespace CreateAssignment {
    export type RequestParams = {};
    export type RequestQuery = {};
    export type RequestBody = CreateAssignmentDto;
    export type RequestHeaders = {};
    export type ResponseBody = AssignmentDto;
  }

  /**
   * @description Sets ends_at (half-open: endsAt is the first free day). One with a planned end can end earlier, never later. One that is over is rejected.
   * @tags Assignments
   * @name EndAssignment
   * @summary End an assignment that is not over
   * @request POST:/api/v1/assignments/{id}/end
   * @secure
   * @response `200` `(AssignmentDto)` 200
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `404` `(ResponseErrorDto)` Not Found
   * @response `409` `(ResponseErrorDto)` Conflict
   * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `AssignmentDto`
   */
  export namespace EndAssignment {
    export type RequestParams = {
      id: string;
    };
    export type RequestQuery = {};
    export type RequestBody = EndAssignmentDto;
    export type RequestHeaders = {};
    export type ResponseBody = AssignmentDto;
  }

  /**
   * @description OfficeRnD relocate: ends the current assignment at effectiveDate and opens a new one on the destination resource, in one transaction. A planned end is kept. One that has not started can also move from its first day; the old row is then deleted. On a fixed-term membership the successor is silently CAPPED to the day after the membership ends (its ends_at is the last active day, an assignment ends_at is the first free day), never rejected — read the response to see the stored boundary.
   * @tags Assignments
   * @name RelocateAssignment
   * @summary Relocate an assignment to another resource
   * @request POST:/api/v1/assignments/{id}/relocate
   * @secure
   * @response `201` `(AssignmentDto)` 201
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `404` `(ResponseErrorDto)` Not Found
   * @response `409` `((ResponseErrorDto))` 409
   * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `AssignmentDto`
   */
  export namespace RelocateAssignment {
    export type RequestParams = {
      id: string;
    };
    export type RequestQuery = {};
    export type RequestBody = RelocateAssignmentDto;
    export type RequestHeaders = {};
    export type ResponseBody = AssignmentDto;
  }

  /**
   * @description For one given by mistake. An end must be after the start, so on its first day an assignment cannot be ended that same day. After that it is history: end it instead.
   * @tags Assignments
   * @name DeleteAssignment
   * @summary Delete an assignment until its first day is over
   * @request DELETE:/api/v1/assignments/{id}
   * @secure
   * @response `204` `void` 204
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `404` `(ResponseErrorDto)` Not Found
   * @response `409` `(ResponseErrorDto)` Conflict
   * @response `422` `(ResponseErrorDto)` Unprocessable Entity
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `void`
   */
  export namespace DeleteAssignment {
    export type RequestParams = {
      id: string;
    };
    export type RequestQuery = {};
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = void;
  }

  /**
   * @description Staff-only. Those that are over are left out.
   * @tags Resource holds
   * @name ListResourceHolds
   * @summary Days a desk or office is marked as taken, earliest first
   * @request GET:/api/v1/resource-holds
   * @secure
   * @response `200` `Array<ResourceHoldDto>`
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `422` `(ResponseErrorDto)` Unprocessable Entity
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `Array<ResourceHoldDto>`
   */
  export namespace ListResourceHolds {
    export type RequestParams = {};
    export type RequestQuery = {
      /** @format uuid */
      resourceId: string;
    };
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = Array<ResourceHoldDto>;
  }

  /**
   * @description Staff-only. It counts like a room given to a membership, on the website too, which never gets the reason. `endsAt` is the first free day; without one it stays taken until it is changed or deleted.
   * @tags Resource holds
   * @name CreateResourceHold
   * @summary Mark a desk or office as taken, without a membership
   * @request POST:/api/v1/resource-holds
   * @secure
   * @response `201` `(ResourceHoldDto)` 201
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `404` `(ResponseErrorDto)` Not Found
   * @response `409` `((ResponseErrorDto))` 409
   * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `ResourceHoldDto`
   */
  export namespace CreateResourceHold {
    export type RequestParams = {};
    export type RequestQuery = {};
    export type RequestBody = CreateResourceHoldDto;
    export type RequestHeaders = {};
    export type ResponseBody = ResourceHoldDto;
  }

  /**
   * @description Setting `endsAt` to today frees the room today.
   * @tags Resource holds
   * @name UpdateResourceHold
   * @summary Change the days or the reason of a resource hold
   * @request PATCH:/api/v1/resource-holds/{id}
   * @secure
   * @response `200` `(ResourceHoldDto)` 200
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `404` `(ResponseErrorDto)` Not Found
   * @response `409` `((ResponseErrorDto))` 409
   * @response `422` `(ResponseErrorDto)` Unprocessable Entity Unprocessable Entity
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `ResourceHoldDto`
   */
  export namespace UpdateResourceHold {
    export type RequestParams = {
      id: string;
    };
    export type RequestQuery = {};
    export type RequestBody = UpdateResourceHoldDto;
    export type RequestHeaders = {};
    export type ResponseBody = ResourceHoldDto;
  }

  /**
   * No description
   * @tags Resource holds
   * @name DeleteResourceHold
   * @summary Remove a resource hold, as if it had never been there
   * @request DELETE:/api/v1/resource-holds/{id}
   * @secure
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `404` `(ResponseErrorDto)` Not Found
   * @response `422` `(ResponseErrorDto)` Unprocessable Entity
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `void`
   */
  export namespace DeleteResourceHold {
    export type RequestParams = {
      id: string;
    };
    export type RequestQuery = {};
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = any;
  }

  /**
   * @description QR flow: the static QR at the door opens the portal page, which calls this endpoint with the member’s own token (method=qr; memberId omitted). Staff check any member in (method=manual) and may force `visitor`/`trial` and set `checkedInAt`/`checkedOutAt` to record a past visit (authorization is evaluated at `checkedInAt`). Authorization walks §6.2 in order: 24/7 entitlement → business-hours entitlement → half-day credit (consumed FIFO, atomic with the check-in; a same-half-day return consumes nothing) → forced → precise denial.
   * @tags Attendance
   * @name CheckIn
   * @summary Check a member in (§6.2 authorization)
   * @request POST:/api/v1/checkins
   * @secure
   * @response `201` `(CheckinDto)` 201
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403 403
   * @response `409` `(ResponseErrorDto)` Conflict
   * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `CheckinDto`
   */
  export namespace CheckIn {
    export type RequestParams = {};
    export type RequestQuery = {};
    export type RequestBody = CreateCheckinDto;
    export type RequestHeaders = {};
    export type ResponseBody = CheckinDto;
  }

  /**
 * @description Staff/admin only. Filter by from/to/memberId and `open=true` (visits still running); `q` matches member name and email.
 * @tags Attendance
 * @name ListCheckins
 * @summary List check-ins
 * @request GET:/api/v1/checkins
 * @secure
 * @response `200` `{
    results: Array<CheckinDto>,
    meta: PageMetaDto,

}` 200
 * @response `401` `(ResponseErrorDto)` 401 Unauthorized
 * @response `403` `((ResponseErrorDto))` 403 403
 * @response `422` `(ResponseErrorDto)` Unprocessable Entity
 * @response `429` `(ResponseErrorDto)` Too Many Requests
 * @response `500` `(ResponseErrorDto)` Internal Server Error
 * @response `default` `void`
*/
  export namespace ListCheckins {
    export type RequestParams = {};
    export type RequestQuery = {
      /**
       * The number of items to skip before starting to collect the result set, starting from 0.
       * @default 0
       * @example 0
       */
      offset?: number;
      /**
       * The number of items to retrieve per page.
       * @default 10
       * @example 10
       */
      limit?: number;
      /** The direction to sort the results, either 'ASC' or 'DESC'. */
      sort?: Sort;
      /** @example "2026-07-01T00:00:00Z" */
      from?: string;
      /** @example "2026-07-31T23:59:59Z" */
      to?: string;
      /** @format uuid */
      memberId?: string;
      /** true → only visits still running (no `checkedOutAt`). */
      open?: boolean;
      /** The search term to filter results. */
      q?: string;
    };
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = {
      results: Array<CheckinDto>;
      meta: PageMetaDto;
    };
  }

  /**
   * @description Staff may set `checkedOutAt`. A visit paid with a half-day credit that began before 13:00 and ends after it spends a second credit; when none is left the visit still closes and nothing is spent.
   * @tags Attendance
   * @name CheckOut
   * @summary Check out (close the presence interval)
   * @request POST:/api/v1/checkins/{id}/checkout
   * @secure
   * @response `200` `(CheckinDto)` 200
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `(ResponseErrorDto)` 403 403 Forbidden
   * @response `404` `(ResponseErrorDto)` Not Found
   * @response `409` `(ResponseErrorDto)` Conflict
   * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `CheckinDto`
   */
  export namespace CheckOut {
    export type RequestParams = {
      id: string;
    };
    export type RequestQuery = {};
    export type RequestBody = CheckOutDto;
    export type RequestHeaders = {};
    export type ResponseBody = CheckinDto;
  }

  /**
   * @description Staff/admin only. Visitor and trial-day check-ins so far. Nothing is refused on them: staff decide about a second trial day.
   * @tags Attendance
   * @name GetVisitHistory
   * @summary How often somebody came for free
   * @request GET:/api/v1/checkins/history
   * @secure
   * @response `200` `(VisitHistoryDto)` 200
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `422` `(ResponseErrorDto)` Unprocessable Entity
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `VisitHistoryDto`
   */
  export namespace GetVisitHistory {
    export type RequestParams = {};
    export type RequestQuery = {
      /** @format uuid */
      memberId: string;
    };
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = VisitHistoryDto;
  }

  /**
   * @description Staff/admin only. Says from when leaving uses a second half-day credit, and whether one is left.
   * @tags Attendance
   * @name GetCheckoutTerms
   * @summary What the leaving time costs a visit
   * @request GET:/api/v1/checkins/{id}/checkout-terms
   * @secure
   * @response `200` `(CheckoutTermsDto)` 200
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `404` `(ResponseErrorDto)` Not Found
   * @response `422` `(ResponseErrorDto)` Unprocessable Entity
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `CheckoutTermsDto`
   */
  export namespace GetCheckoutTerms {
    export type RequestParams = {
      id: string;
    };
    export type RequestQuery = {};
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = CheckoutTermsDto;
  }

  /**
   * @description Staff/admin only, and nothing is saved. Takes the same times as the correction and answers how many half-day credits it would spend or give back, and whether one is left. Without one the correction is still accepted and the extra half-day stays unpaid.
   * @tags Attendance
   * @name GetCorrectionTerms
   * @summary What corrected times cost a visit
   * @request GET:/api/v1/checkins/{id}/correction-terms
   * @secure
   * @response `200` `(CorrectionTermsDto)` 200
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `404` `(ResponseErrorDto)` Not Found
   * @response `409` `(ResponseErrorDto)` Conflict
   * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `CorrectionTermsDto`
   */
  export namespace GetCorrectionTerms {
    export type RequestParams = {
      id: string;
    };
    export type RequestQuery = {
      /**
       * When the visit really began, on the same day.
       * @example "2026-07-13T09:00:00Z"
       */
      checkedInAt?: string;
      /**
       * When a finished visit really ended.
       * @example "2026-07-13T12:30:00Z"
       */
      checkedOutAt?: string;
    };
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = CorrectionTermsDto;
  }

  /**
   * @description Staff/admin only, for a visit entered for the wrong person. Gives the credits back, then checks the new person in at the same times under the usual rules, all in one step: a refusal changes nothing. The visit keeps its id, so asking again is harmless.
   * @tags Attendance
   * @name ChangeVisitPerson
   * @summary Enter a visit for somebody else instead
   * @request POST:/api/v1/checkins/{id}/person
   * @secure
   * @response `200` `(CheckinDto)` 200
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403 403
   * @response `404` `((ResponseErrorDto))` 404
   * @response `409` `(ResponseErrorDto)` Conflict
   * @response `422` `(ResponseErrorDto)` Unprocessable Entity
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `CheckinDto`
   */
  export namespace ChangeVisitPerson {
    export type RequestParams = {
      id: string;
    };
    export type RequestQuery = {};
    export type RequestBody = ChangeVisitPersonDto;
    export type RequestHeaders = {};
    export type ResponseBody = CheckinDto;
  }

  /**
   * @description Staff/admin only. The arrival stays on its day. The half-day credits of the day follow the new times: one is spent or given back.
   * @tags Attendance
   * @name UpdateCheckin
   * @summary Correct when a visit began or ended
   * @request PATCH:/api/v1/checkins/{id}
   * @secure
   * @response `200` `(CheckinDto)` 200
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `404` `(ResponseErrorDto)` Not Found
   * @response `409` `(ResponseErrorDto)` Conflict
   * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `CheckinDto`
   */
  export namespace UpdateCheckin {
    export type RequestParams = {
      id: string;
    };
    export type RequestQuery = {};
    export type RequestBody = UpdateCheckinDto;
    export type RequestHeaders = {};
    export type ResponseBody = CheckinDto;
  }

  /**
   * @description Staff/admin only. Its half-day credits are given back, except one that also paid for another visit of the same half-day.
   * @tags Attendance
   * @name DeleteCheckin
   * @summary Delete a visit entered by mistake
   * @request DELETE:/api/v1/checkins/{id}
   * @secure
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `404` `(ResponseErrorDto)` Not Found
   * @response `422` `(ResponseErrorDto)` Unprocessable Entity
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `void`
   */
  export namespace DeleteCheckin {
    export type RequestParams = {
      id: string;
    };
    export type RequestQuery = {};
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = any;
  }

  /**
   * @description Hourly buckets of concurrent presence intervals (open check-ins count until now) against the location’s active hot-desk capacity. granularity=day returns per-day PEAK hourly concurrency plus total check-ins, by day in Africa/Tunis: ask from the first instant of the first Tunis day to the last instant of the last one. `bucket` is then that day as a label, `YYYY-MM-DDT00:00:00.000Z`. Bookable-room utilization arrives with Phase 4 bookings.
   * @tags Attendance
   * @name GetOccupancy
   * @summary Occupancy: concurrent check-ins vs hot-desk capacity
   * @request GET:/api/v1/attendance/occupancy
   * @secure
   * @response `200` `(OccupancyBucketDto)` 200
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `Array<OccupancyBucketDto>`
   */
  export namespace GetOccupancy {
    export type RequestParams = {};
    export type RequestQuery = {
      /** @example "2026-07-13T00:00:00Z" */
      from: string;
      /** @example "2026-07-13T23:59:59Z" */
      to: string;
      /** @default "hour" */
      granularity?: "hour" | "day";
      /** @format uuid */
      locationId?: string;
    };
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = OccupancyBucketDto;
  }

  /**
   * @description People checked in now, and memberships holding a daily seat on the given day, against the open-space capacity. A warning for staff: no check-in or sale is refused on it.
   * @tags Attendance
   * @name GetSeats
   * @summary Open-space seats, taken and sold
   * @request GET:/api/v1/attendance/seats
   * @secure
   * @response `200` `(SeatsDto)` 200
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `422` `(ResponseErrorDto)` Unprocessable Entity Unprocessable Entity
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `SeatsDto`
   */
  export namespace GetSeats {
    export type RequestParams = {};
    export type RequestQuery = {
      /**
       * First day to look at; today when omitted.
       * @example "2026-07-13"
       */
      from?: string;
      /** @format uuid */
      locationId?: string;
    };
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = SeatsDto;
  }

  /**
 * @description Staff/admin see everything; member-role callers see their own and their employer company's bookings. Filters: resourceId, status, source, memberId, companyId, isFree, and from/to (interval overlap — a booking matches when it touches the range). `q` searches title, notes and the customer name. createdFrom/createdTo filter when the request CAME IN rather than when the room is used, and sortBy=createdAt orders by it — the Monday-morning "what arrived over the weekend" view. Staff also get `unpaidTtc`, what is still to be paid on each.
 * @tags Bookings
 * @name ListBookings
 * @summary List bookings
 * @request GET:/api/v1/bookings
 * @secure
 * @response `200` `{
    results: Array<BookingDto>,
    meta: PageMetaDto,

}` 200
 * @response `401` `(ResponseErrorDto)` 401 Unauthorized
 * @response `403` `((ResponseErrorDto))` 403 403
 * @response `422` `(ResponseErrorDto)` Unprocessable Entity
 * @response `429` `(ResponseErrorDto)` Too Many Requests
 * @response `500` `(ResponseErrorDto)` Internal Server Error
 * @response `default` `void`
*/
  export namespace ListBookings {
    export type RequestParams = {};
    export type RequestQuery = {
      /**
       * The number of items to skip before starting to collect the result set, starting from 0.
       * @default 0
       * @example 0
       */
      offset?: number;
      /**
       * The number of items to retrieve per page.
       * @default 10
       * @example 10
       */
      limit?: number;
      /** The direction to sort the results, either 'ASC' or 'DESC'. */
      sort?: Sort;
      /** @format uuid */
      resourceId?: string;
      /** @example "2026-07-01T00:00:00Z" */
      from?: string;
      /** @example "2026-07-31T23:59:59Z" */
      to?: string;
      /**
       * Filters on when the booking was requested, not when it happens (#87).
       * @example "2026-09-11T17:00:00Z"
       */
      createdFrom?: string;
      /** @example "2026-09-14T09:00:00Z" */
      createdTo?: string;
      /**
       * Which column `sort` orders by: `startsAt` (default, the calendar view) or
       * `createdAt` (the triage view, newest requests first).
       */
      sortBy?: BookingSortBy;
      status?: BookingStatus;
      source?: BookingSource;
      /**
       * Customer filter; member XOR company, same as the booking itself.
       * @format uuid
       */
      memberId?: string;
      /** @format uuid */
      companyId?: string;
      /**
       * Query strings arrive as text; "true"/"false" become booleans.
       * @example true
       */
      isFree?: boolean;
      /** The search term to filter results. */
      q?: string;
    };
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = {
      results: Array<BookingDto>;
      meta: PageMetaDto;
    };
  }

  /**
   * @description Members book for themselves (source=portal); staff book for any member XOR company XOR `newPerson`, who is added with the booking or not at all (source=staff). Pricing: room_hour credits first (scope from the GRANTS the membership holds — a wildcard grant covers any type — drained soonest-expiring first), remainder at the member rate — or the visitor rate without a membership. price_ht is NULL when fully credit-covered. Conflicts are impossible at the database level (GiST exclusion constraint). Staff may pass isFree + freeReason: no credits are consumed and no charges written (room and extras alike). Staff may send a `voucherCode` instead of a `discountId`: it is used when it wins the price, and stays open when another discount takes off more, which `voucherCode` null in the answer says.
   * @tags Bookings
   * @name CreateBooking
   * @summary Create a booking (§6.3 credit-first pricing)
   * @request POST:/api/v1/bookings
   * @secure
   * @response `201` `(BookingDto)` 201
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403 403
   * @response `404` `((ResponseErrorDto))` 404
   * @response `409` `((ResponseErrorDto))` 409
   * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `BookingDto`
   */
  export namespace CreateBooking {
    export type RequestParams = {};
    export type RequestQuery = {};
    export type RequestBody = CreateBookingDto;
    export type RequestHeaders = {};
    export type ResponseBody = BookingDto;
  }

  /**
   * @description Staff/admin only. Takes the filters of the list, except `status`. Keys: every status, and `upcoming`: confirmed and not over yet, also counted under `confirmed`. No amounts; those are in the stats.
   * @tags Bookings
   * @name BookingCounts
   * @summary How many bookings each tab holds
   * @request GET:/api/v1/bookings/counts
   * @secure
   * @response `200` `(ListCountsDto)` 200
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `422` `(ResponseErrorDto)` Unprocessable Entity
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `ListCountsDto`
   */
  export namespace BookingCounts {
    export type RequestParams = {};
    export type RequestQuery = {
      q?: string;
      /** @format uuid */
      resourceId?: string;
      /** @example "2026-08-01T00:00:00Z" */
      from?: string;
      /** @example "2026-08-31T23:59:59Z" */
      to?: string;
      /**
       * When the booking was requested, not when it happens, as in the list.
       * @example "2026-09-11T17:00:00Z"
       */
      createdFrom?: string;
      /** @example "2026-09-14T09:00:00Z" */
      createdTo?: string;
      source?: BookingSource;
      /** @format uuid */
      memberId?: string;
      /** @format uuid */
      companyId?: string;
      /**
       * Query strings arrive as text; "true"/"false" become booleans.
       * @example true
       */
      isFree?: boolean;
    };
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = ListCountsDto;
  }

  /**
   * @description Staff/admin only — unlike the list, this is never scoped to a caller's own bookings, so it stays off the member role entirely. Counts for the list tabs and the summary cards, computed in the database. Takes the same filters as the list except `status` — the counts are the per-status breakdown, so filtering by it would collapse them. Every status is present, zero included. Because `status` is not accepted, `total` and `bookedValueHt` NEVER narrow by it: on a status tab they still describe every row the other filters match, not the visible ones, and `bookedValueHt` sums cancelled and no-show bookings along with the rest. Label them accordingly — they are range totals, not tab totals. Also returns `byResource` (busiest room first) and `byWeek` — the last eight weeks, oldest first, always all eight, so a chart drawn from it keeps its shape. There is no weekly cancellation series: bookings have no cancelled_at column, and updated_at moves on any title or notes edit.
   * @tags Bookings
   * @name GetBookingStats
   * @summary Booking counts, values and weekly trend
   * @request GET:/api/v1/bookings/stats
   * @secure
   * @response `200` `(BookingStatsDto)` 200
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `422` `(ResponseErrorDto)` Unprocessable Entity
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `BookingStatsDto`
   */
  export namespace GetBookingStats {
    export type RequestParams = {};
    export type RequestQuery = {
      q?: string;
      /** @format uuid */
      resourceId?: string;
      /** @example "2026-08-01T00:00:00Z" */
      from?: string;
      /** @example "2026-08-31T23:59:59Z" */
      to?: string;
      /**
       * When the booking was requested, not when it happens, as in the list.
       * @example "2026-09-11T17:00:00Z"
       */
      createdFrom?: string;
      /** @example "2026-09-14T09:00:00Z" */
      createdTo?: string;
      source?: BookingSource;
      /** @format uuid */
      memberId?: string;
      /** @format uuid */
      companyId?: string;
      /**
       * Query strings arrive as text; "true"/"false" become booleans.
       * @example true
       */
      isFree?: boolean;
    };
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = BookingStatsDto;
  }

  /**
   * @description Everything one grid needs in a single read: per bookable room, its header summary, its bookable windows per local day, and its pending and confirmed bookings as blocks. `from` is inclusive and `to` is exclusive, so a one-day grid is midnight to midnight. Range ≤ 31 days. The grid covers one location — its timezone is on the envelope.
   * @tags Bookings
   * @name GetBookingCalendar
   * @summary Calendar grid: rooms, windows and blocks
   * @request GET:/api/v1/bookings/calendar
   * @secure
   * @response `200` `(BookingCalendarDto)` 200
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `404` `(ResponseErrorDto)` Not Found
   * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `BookingCalendarDto`
   */
  export namespace GetBookingCalendar {
    export type RequestParams = {};
    export type RequestQuery = {
      /**
       * Inclusive start instant.
       * @example "2026-08-24T00:00:00Z"
       */
      from: string;
      /**
       * EXCLUSIVE end instant — a one-day grid is midnight to midnight.
       * @example "2026-08-25T00:00:00Z"
       */
      to: string;
      /**
       * Comma-separated; omit for every bookable room in scope.
       * @example "6f9619ff-8b86-4d11-b42d-00c04fc964ff,c6a2f0de-9a2c-4a1e-9b7a-2f1d3c4b5a60"
       */
      resourceIds?: string;
      /** @format uuid */
      resourceTypeId?: string;
      /** @format uuid */
      locationId?: string;
    };
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = BookingCalendarDto;
  }

  /**
   * No description
   * @tags Bookings
   * @name GetBooking
   * @summary Get a booking
   * @request GET:/api/v1/bookings/{id}
   * @secure
   * @response `200` `(BookingDto)` 200
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `(ResponseErrorDto)` 403 403 Forbidden
   * @response `404` `(ResponseErrorDto)` Not Found
   * @response `422` `(ResponseErrorDto)` Unprocessable Entity
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `BookingDto`
   */
  export namespace GetBooking {
    export type RequestParams = {
      id: string;
    };
    export type RequestQuery = {};
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = BookingDto;
  }

  /**
   * @description Title, notes and guests anytime; staff may flag no_show after the start time, never on a cancelled booking. Passing startsAt AND endsAt reschedules: the slot is re-checked (ignoring this booking itself), the room is re-priced at the new duration and its credits and charges are reversed and re-applied. Passing extraIds replaces the extras ([] removes them all; omitted leaves them alone) and re-runs the money the same way. Extras that stay keep the prices they were booked at; only newly added ones are priced live. Passing discountId changes the booking's discount (docs/superpowers/plans/2026-08-29-booking-patch-discount.md): null removes it, an id resolves the same way as create's discountId and re-runs the money like an extraIds change for a CONFIRMED booking; a PENDING booking has no money yet, so only its stored snapshot is replaced. Passing isFree makes a CONFIRMED booking free (with freeReason: charges and credits are taken back) or paid (the room at its price of today). The resource cannot change — moving a booking between rooms is still cancel + rebook. The voucher of a booking stays while it wins the price, also past its last day; it opens again when it does not, when the booking is made free, or with `voucherCode` null, another voucher or a `discountId`. Members may edit inside the cancellation window.
   * @tags Bookings
   * @name UpdateBooking
   * @summary Update a booking (metadata, no_show, reschedule, extras)
   * @request PATCH:/api/v1/bookings/{id}
   * @secure
   * @response `200` `(BookingDto)` 200
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403 403
   * @response `404` `((ResponseErrorDto))` 404
   * @response `409` `((ResponseErrorDto))` 409
   * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `BookingDto`
   */
  export namespace UpdateBooking {
    export type RequestParams = {
      id: string;
    };
    export type RequestQuery = {};
    export type RequestBody = UpdateBookingDto;
    export type RequestHeaders = {};
    export type ResponseBody = BookingDto;
  }

  /**
   * @description Runs the exact create pipeline (validation + §6.3 pricing) and returns the quote — units, credits covered, remainder price and TTC total — without booking anything. The portal pre-flight; create re-computes the quote server-side. A voucher is checked, never used: `voucherApplies` says if the booking would use it.
   * @tags Bookings
   * @name ValidateBooking
   * @summary Validate a booking (dry-run quote, nothing persisted)
   * @request POST:/api/v1/bookings/validate
   * @secure
   * @response `200` `(BookingQuoteDto)` 200
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403 403
   * @response `404` `((ResponseErrorDto))` 404
   * @response `409` `((ResponseErrorDto))` 409
   * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `BookingQuoteDto`
   */
  export namespace ValidateBooking {
    export type RequestParams = {};
    export type RequestQuery = {};
    export type RequestBody = CreateBookingDto;
    export type RequestHeaders = {};
    export type ResponseBody = BookingQuoteDto;
  }

  /**
   * @description Staff-only. Takes the body of the change itself, makes it once without and once with the customer's credits, and undoes both. `newCredits` 0 means there is nothing to ask. Send the change with `useCredits: true` when the answer is yes; without it no new credits are used. The refusals are those of the change.
   * @tags Bookings
   * @name GetCreateBookingCreditChoice
   * @summary What to ask about credits: create a booking
   * @request POST:/api/v1/bookings/credit-choice
   * @secure
   * @response `200` `(BookingCreditChoiceDto)` 200
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `422` `(ResponseErrorDto)` Unprocessable Entity
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `BookingCreditChoiceDto`
   */
  export namespace GetCreateBookingCreditChoice {
    export type RequestParams = {};
    export type RequestQuery = {};
    export type RequestBody = CreateBookingDto;
    export type RequestHeaders = {};
    export type ResponseBody = BookingCreditChoiceDto;
  }

  /**
   * @description Staff-only. Takes the body of the change itself, makes it once without and once with the customer's credits, and undoes both. `newCredits` 0 means there is nothing to ask. Send the change with `useCredits: true` when the answer is yes; without it no new credits are used. The refusals are those of the change.
   * @tags Bookings
   * @name GetUpdateBookingCreditChoice
   * @summary What to ask about credits: update a booking
   * @request POST:/api/v1/bookings/{id}/credit-choice
   * @secure
   * @response `200` `(BookingCreditChoiceDto)` 200
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `422` `(ResponseErrorDto)` Unprocessable Entity
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `BookingCreditChoiceDto`
   */
  export namespace GetUpdateBookingCreditChoice {
    export type RequestParams = {
      id: string;
    };
    export type RequestQuery = {};
    export type RequestBody = UpdateBookingDto;
    export type RequestHeaders = {};
    export type ResponseBody = BookingCreditChoiceDto;
  }

  /**
   * @description Staff-only. Takes the body of the change itself, makes it once without and once with the customer's credits, and undoes both. `newCredits` 0 means there is nothing to ask. Send the change with `useCredits: true` when the answer is yes; without it no new credits are used. The refusals are those of the change.
   * @tags Bookings
   * @name GetConfirmBookingCreditChoice
   * @summary What to ask about credits: confirm a booking
   * @request POST:/api/v1/bookings/{id}/confirm/credit-choice
   * @secure
   * @response `200` `(BookingCreditChoiceDto)` 200
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `422` `(ResponseErrorDto)` Unprocessable Entity
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `BookingCreditChoiceDto`
   */
  export namespace GetConfirmBookingCreditChoice {
    export type RequestParams = {
      id: string;
    };
    export type RequestQuery = {};
    export type RequestBody = ConfirmBookingDto;
    export type RequestHeaders = {};
    export type ResponseBody = BookingCreditChoiceDto;
  }

  /**
   * @description Staff-only. `use` says what paying with credits would do to a confirmed booking that has not started, `giveBack` what paying in money again would do. Each is null when it is not possible. Nothing is saved.
   * @tags Bookings
   * @name GetBookingCreditOptions
   * @summary What can change about the credits of a booking
   * @request GET:/api/v1/bookings/{id}/credits
   * @secure
   * @response `200` `(BookingCreditOptionsDto)` 200
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `404` `(ResponseErrorDto)` Not Found
   * @response `422` `(ResponseErrorDto)` Unprocessable Entity
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `BookingCreditOptionsDto`
   */
  export namespace GetBookingCreditOptions {
    export type RequestParams = {
      id: string;
    };
    export type RequestQuery = {};
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = BookingCreditOptionsDto;
  }

  /**
   * @description Staff-only, for a confirmed booking that is not free and has not started. true uses all the credits that fit, on top of those it uses; false gives back those it uses and charges the room. The time and the extras stay.
   * @tags Bookings
   * @name SetBookingCredits
   * @summary Pay a booking with credits, or in money again
   * @request PUT:/api/v1/bookings/{id}/credits
   * @secure
   * @response `200` `(BookingDto)` 200
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `404` `(ResponseErrorDto)` Not Found
   * @response `409` `((ResponseErrorDto))` 409
   * @response `422` `(ResponseErrorDto)` Unprocessable Entity
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `BookingDto`
   */
  export namespace SetBookingCredits {
    export type RequestParams = {
      id: string;
    };
    export type RequestQuery = {};
    export type RequestBody = SetBookingCreditsDto;
    export type RequestHeaders = {};
    export type ResponseBody = BookingDto;
  }

  /**
   * @description Staff cancel anytime; members while now < startsAt − the resource's cancellationHours. The booking’s consumed credits are restored (the linked ledger rows are removed) and its charge is deleted when not yet invoiced. Cancelled bookings free the slot. An optional `reason` is kept on the booking for staff and sent to nobody. Its voucher can be used again, also when the booking was invoiced. With `closeLead`, staff also close the open lead of a website request as lost, with the same reason; without it the lead stays as it is.
   * @tags Bookings
   * @name CancelBooking
   * @summary Cancel a booking (refunds credits, voids uninvoiced charge)
   * @request POST:/api/v1/bookings/{id}/cancel
   * @secure
   * @response `200` `(BookingDto)` 200
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403 403
   * @response `409` `(ResponseErrorDto)` Conflict
   * @response `422` `(ResponseErrorDto)` Unprocessable Entity
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `BookingDto`
   */
  export namespace CancelBooking {
    export type RequestParams = {
      id: string;
    };
    export type RequestQuery = {};
    export type RequestBody = CancelBookingDto;
    export type RequestHeaders = {};
    export type ResponseBody = BookingDto;
  }

  /**
   * @description Staff-only, on a confirmed booking, from its day in Tunis on. Marking twice keeps the first time. It is not a check-in: nobody is counted in the space and no entitlement or credit is used.
   * @tags Bookings
   * @name SetBookingArrival
   * @summary Mark the people of a booking as arrived, or take it back
   * @request PUT:/api/v1/bookings/{id}/arrival
   * @secure
   * @response `200` `(BookingDto)` 200
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `404` `(ResponseErrorDto)` Not Found
   * @response `409` `(ResponseErrorDto)` Conflict
   * @response `422` `(ResponseErrorDto)` Unprocessable Entity Unprocessable Entity
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `BookingDto`
   */
  export namespace SetBookingArrival {
    export type RequestParams = {
      id: string;
    };
    export type RequestQuery = {};
    export type RequestBody = SetArrivalDto;
    export type RequestHeaders = {};
    export type ResponseBody = BookingDto;
  }

  /**
   * @description Staff-only. The booking is again what it was before it was marked: confirmed, or a request still waiting for an answer. Marking it freed the slot, so the slot is checked again. No charge or credit moves.
   * @tags Bookings
   * @name UndoNoShow
   * @summary Take a no-show mark back
   * @request POST:/api/v1/bookings/{id}/undo-no-show
   * @secure
   * @response `200` `(BookingDto)` 200
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `404` `(ResponseErrorDto)` Not Found
   * @response `409` `((ResponseErrorDto))` 409
   * @response `422` `(ResponseErrorDto)` Unprocessable Entity
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `BookingDto`
   */
  export namespace UndoNoShow {
    export type RequestParams = {
      id: string;
    };
    export type RequestQuery = {};
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = BookingDto;
  }

  /**
   * @description Staff-only. Its status and its price with and without credits. Refused for the same reasons as bringing it back. Nothing is saved.
   * @tags Bookings
   * @name GetBringBackPreview
   * @summary What bringing a cancelled booking back would do
   * @request GET:/api/v1/bookings/{id}/bring-back
   * @secure
   * @response `200` `(BringBackPreviewDto)` 200
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `404` `(ResponseErrorDto)` Not Found
   * @response `409` `((ResponseErrorDto))` 409
   * @response `422` `(ResponseErrorDto)` Unprocessable Entity
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `BringBackPreviewDto`
   */
  export namespace GetBringBackPreview {
    export type RequestParams = {
      id: string;
    };
    export type RequestQuery = {};
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = BringBackPreviewDto;
  }

  /**
   * @description Staff-only. The booking is again what it was: confirmed, or a request waiting for an answer. The time must still be free. The room, its discount and the extras cost what was agreed. A refund nobody issued yet is dropped and the first bill counts again; otherwise it is charged again. Its voucher is used again when it is still open. One cancelled before all this was kept waits for an answer, at the price of today.
   * @tags Bookings
   * @name BringBackBooking
   * @summary Bring a cancelled booking back
   * @request POST:/api/v1/bookings/{id}/bring-back
   * @secure
   * @response `200` `(BookingDto)` 200
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `404` `(ResponseErrorDto)` Not Found
   * @response `409` `((ResponseErrorDto))` 409
   * @response `422` `(ResponseErrorDto)` Unprocessable Entity
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `BookingDto`
   */
  export namespace BringBackBooking {
    export type RequestParams = {
      id: string;
    };
    export type RequestQuery = {};
    export type RequestBody = BringBackBookingDto;
    export type RequestHeaders = {};
    export type ResponseBody = BookingDto;
  }

  /**
   * @description Staff-only. Re-checks availability, prices the booking per §6.3 (typically the visitor rate → a booking charge) and flips it to confirmed — from then on it blocks the slot. The open lead the website request created moves to won. Optional body { isFree, freeReason } confirms a partner request as complimentary. A `voucherCode` is used when it wins the price.
   * @tags Bookings
   * @name ConfirmBooking
   * @summary Staff confirmation of website booking requests.
   * @request POST:/api/v1/bookings/{id}/confirm
   * @secure
   * @response `200` `(BookingDto)` 200
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `404` `((ResponseErrorDto))` 404
   * @response `409` `((ResponseErrorDto))` 409
   * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `BookingDto`
   */
  export namespace ConfirmBooking {
    export type RequestParams = {
      id: string;
    };
    export type RequestQuery = {};
    export type RequestBody = ConfirmBookingDto;
    export type RequestHeaders = {};
    export type ResponseBody = BookingDto;
  }

  /**
   * @description Staff-only. The booking with its room, the icons of its extras, the credits it used and what can change about them, what was typed with a website request, and the day of the room.
   * @tags Bookings
   * @name GetBookingDetails
   * @summary One answer for the panel of a booking, instead of a call for each part of it.
   * @request GET:/api/v1/bookings/{id}/details
   * @secure
   * @response `200` `(BookingDetailsDto)` 200
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `404` `(ResponseErrorDto)` Not Found
   * @response `422` `(ResponseErrorDto)` Unprocessable Entity
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `BookingDetailsDto`
   */
  export namespace GetBookingDetails {
    export type RequestParams = {
      id: string;
    };
    export type RequestQuery = {};
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = BookingDetailsDto;
  }

  /**
   * @description Bookable windows per day (booking_times, falling back to the location opening hours, minus closed days) plus booked slots, pending or confirmed, clipped to the range (≤ 31 days). `from` is inclusive and `to` is exclusive, so a week is midnight to midnight — the day `to` lands on is not part of the range. Clients render free slots; the server re-validates at create time. The response carries the resource location's IANA `timezone`; the `days[]` windows ("08:00") are wall-clock in that zone, not UTC. `excludeBookingId` drops one booking from the booked slots — pass the booking being rescheduled so its own current slot reads as free.
   * @tags Resources
   * @name GetResourceAvailability
   * @summary Resource availability (windows + booked slots)
   * @request GET:/api/v1/resources/{id}/availability
   * @secure
   * @response `200` `(AvailabilityDto)` 200
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `404` `(ResponseErrorDto)` Not Found
   * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `AvailabilityDto`
   */
  export namespace GetResourceAvailability {
    export type RequestParams = {
      id: string;
    };
    export type RequestQuery = {
      /**
       * Inclusive start instant.
       * @example "2026-07-13T00:00:00Z"
       */
      from: string;
      /**
       * EXCLUSIVE end instant, as in the calendar: to cover 13–19 July, pass the
       * 20th at 00:00, not the 19th at 23:59:59.
       * @example "2026-07-20T00:00:00Z"
       */
      to: string;
      /**
       * The booking being rescheduled: its own booked slot is left out, so the
       * slot it already holds reads as free.
       * @format uuid
       */
      excludeBookingId?: string;
    };
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = AvailabilityDto;
  }

  /**
   * @description Staff-only. Those that are over are left out.
   * @tags Room blocks
   * @name ListRoomBlocks
   * @summary Times a room is out of use, earliest first
   * @request GET:/api/v1/room-blocks
   * @secure
   * @response `200` `Array<RoomBlockDto>`
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `422` `(ResponseErrorDto)` Unprocessable Entity
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `Array<RoomBlockDto>`
   */
  export namespace ListRoomBlocks {
    export type RequestParams = {};
    export type RequestQuery = {
      /** @format uuid */
      resourceId: string;
      /**
       * Only blocks that end after this instant; now when left out.
       * @example "2027-01-01T00:00:00Z"
       */
      from?: string;
    };
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = Array<RoomBlockDto>;
  }

  /**
   * @description Staff-only. Nobody can book the room then, on the website either, where the time only shows as taken. A booking or a request that holds part of the time has to be moved or cancelled first.
   * @tags Room blocks
   * @name CreateRoomBlock
   * @summary Take a room out of use for a time
   * @request POST:/api/v1/room-blocks
   * @secure
   * @response `201` `(RoomBlockDto)` 201
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `404` `(ResponseErrorDto)` Not Found
   * @response `409` `((ResponseErrorDto))` 409
   * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `RoomBlockDto`
   */
  export namespace CreateRoomBlock {
    export type RequestParams = {};
    export type RequestQuery = {};
    export type RequestBody = CreateRoomBlockDto;
    export type RequestHeaders = {};
    export type ResponseBody = RoomBlockDto;
  }

  /**
   * No description
   * @tags Room blocks
   * @name UpdateRoomBlock
   * @summary Change the time or the reason of a room block
   * @request PATCH:/api/v1/room-blocks/{id}
   * @secure
   * @response `200` `(RoomBlockDto)` 200
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `404` `(ResponseErrorDto)` Not Found
   * @response `409` `((ResponseErrorDto))` 409
   * @response `422` `(ResponseErrorDto)` Unprocessable Entity Unprocessable Entity
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `RoomBlockDto`
   */
  export namespace UpdateRoomBlock {
    export type RequestParams = {
      id: string;
    };
    export type RequestQuery = {};
    export type RequestBody = UpdateRoomBlockDto;
    export type RequestHeaders = {};
    export type ResponseBody = RoomBlockDto;
  }

  /**
   * No description
   * @tags Room blocks
   * @name DeleteRoomBlock
   * @summary Remove a room block, so the time can be booked again
   * @request DELETE:/api/v1/room-blocks/{id}
   * @secure
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `404` `(ResponseErrorDto)` Not Found
   * @response `422` `(ResponseErrorDto)` Unprocessable Entity
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `void`
   */
  export namespace DeleteRoomBlock {
    export type RequestParams = {
      id: string;
    };
    export type RequestQuery = {};
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = any;
  }

  /**
 * @description Pipeline view. Filter by stage, interest, source or memberId; `q` searches the name, email and phone of the person, and the name, phone and company typed with a request. `awaitingBooking=false` leaves out the new leads whose website booking still waits for an answer, because staff answer those as a booking. Filter by creation time with createdFrom/createdTo (ISO instants, upper bound exclusive). They are instants rather than dates because an opportunity has no location and therefore no timezone in which to define a day — the client decides what day it means.
 * @tags CRM
 * @name ListOpportunities
 * @summary List opportunities
 * @request GET:/api/v1/opportunities
 * @secure
 * @response `200` `{
    results: Array<OpportunityDto>,
    meta: PageMetaDto,

}` 200
 * @response `401` `(ResponseErrorDto)` 401 Unauthorized
 * @response `403` `((ResponseErrorDto))` 403 403
 * @response `422` `(ResponseErrorDto)` Unprocessable Entity
 * @response `429` `(ResponseErrorDto)` Too Many Requests
 * @response `500` `(ResponseErrorDto)` Internal Server Error
 * @response `default` `void`
*/
  export namespace ListOpportunities {
    export type RequestParams = {};
    export type RequestQuery = {
      /**
       * The number of items to skip before starting to collect the result set, starting from 0.
       * @default 0
       * @example 0
       */
      offset?: number;
      /**
       * The number of items to retrieve per page.
       * @default 10
       * @example 10
       */
      limit?: number;
      /** The direction to sort the results, either 'ASC' or 'DESC'. */
      sort?: Sort;
      /**
       * Exact match on the free-text source; the options come from stats.
       * @example "website"
       */
      source?: string;
      stage?: OpportunityStage;
      interest?: OpportunityInterest;
      /** @format uuid */
      memberId?: string;
      /**
       * An instant, not a date: an opportunity has no location, so the server has
       * no timezone to decide what "a day" is. The client sends the instants.
       * @example "2026-08-01T00:00:00Z"
       */
      createdFrom?: string;
      /**
       * Exclusive upper bound.
       * @example "2026-08-08T00:00:00Z"
       */
      createdTo?: string;
      /**
       * true → only `new` leads whose website booking still waits for an answer;
       * false → every other lead. Omit for both.
       */
      awaitingBooking?: boolean;
      /** The search term to filter results. */
      q?: string;
    };
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = {
      results: Array<OpportunityDto>;
      meta: PageMetaDto;
    };
  }

  /**
   * @description Always attached to a member record, an existing one or `newPerson`, who is added with it or not at all; an open opportunity makes its member a `lead`. The website booking-request flow also creates opportunities automatically.
   * @tags CRM
   * @name CreateOpportunity
   * @summary Create an opportunity
   * @request POST:/api/v1/opportunities
   * @secure
   * @response `201` `(OpportunityDto)` 201
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `409` `(ResponseErrorDto)` Conflict
   * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `OpportunityDto`
   */
  export namespace CreateOpportunity {
    export type RequestParams = {};
    export type RequestQuery = {};
    export type RequestBody = CreateOpportunityDto;
    export type RequestHeaders = {};
    export type ResponseBody = OpportunityDto;
  }

  /**
   * @description What the filters above the list need, in one request: per stage, how many leads and what they are worth, and every source present in the data with its count. Totals, the open/won/lost split and the pipeline all follow from the stage rows. Accepts the same filters as the list (q, stage, interest, source, memberId, awaitingBooking and the created range), so the numbers match the rows on screen. Every stage is present, zero included; sources are those that exist, busiest first; and byWeek carries the last eight weeks of leads opened, won and lost, always all eight so a quiet week reads as zero rather than going missing. Filter by creation time with createdFrom/createdTo (ISO instants, upper bound exclusive). They are instants rather than dates because an opportunity has no location and therefore no timezone in which to define a day — the client decides what day it means.
   * @tags CRM
   * @name OpportunityStats
   * @summary Pipeline totals
   * @request GET:/api/v1/opportunities/stats
   * @secure
   * @response `200` `(OpportunityStatsDto)` 200
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `422` `(ResponseErrorDto)` Unprocessable Entity
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `OpportunityStatsDto`
   */
  export namespace OpportunityStats {
    export type RequestParams = {};
    export type RequestQuery = {
      /** Same search as the list: the person, or what was typed with the request. */
      q?: string;
      /**
       * Exact match on the free-text source, as on the list.
       * @example "website"
       */
      source?: string;
      /** Only the leads in this stage, as on the list. */
      stage?: OpportunityStage;
      interest?: OpportunityInterest;
      /**
       * Only this member's leads, as on the list.
       * @format uuid
       */
      memberId?: string;
      /**
       * An instant, not a date: an opportunity has no location, so the server has
       * no timezone to decide what "a day" is. The client sends the instants.
       * @example "2026-08-01T00:00:00Z"
       */
      createdFrom?: string;
      /**
       * Exclusive upper bound.
       * @example "2026-08-08T00:00:00Z"
       */
      createdTo?: string;
      /** As on the list: true → only leads waiting behind their booking, false → the others. */
      awaitingBooking?: boolean;
    };
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = OpportunityStatsDto;
  }

  /**
   * @description The same object as a row of the list.
   * @tags CRM
   * @name GetOpportunity
   * @summary Get an opportunity
   * @request GET:/api/v1/opportunities/{id}
   * @secure
   * @response `200` `(OpportunityDto)` 200
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `404` `(ResponseErrorDto)` Not Found
   * @response `422` `(ResponseErrorDto)` Unprocessable Entity
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `OpportunityDto`
   */
  export namespace GetOpportunity {
    export type RequestParams = {
      id: string;
    };
    export type RequestQuery = {};
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = OpportunityDto;
  }

  /**
   * @description Moving the stage to won/lost stamps closedAt; moving it back out clears it. `lostReason` is kept only while the stage is lost.
   * @tags CRM
   * @name UpdateOpportunity
   * @summary Update an opportunity
   * @request PATCH:/api/v1/opportunities/{id}
   * @secure
   * @response `200` `(OpportunityDto)` 200
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `404` `(ResponseErrorDto)` Not Found
   * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `OpportunityDto`
   */
  export namespace UpdateOpportunity {
    export type RequestParams = {
      id: string;
    };
    export type RequestQuery = {};
    export type RequestBody = UpdateOpportunityDto;
    export type RequestHeaders = {};
    export type ResponseBody = OpportunityDto;
  }

  /**
   * @description ONE transaction: creates the membership from the opportunity (requested plan, extras, quoted plan-fee figure), grants its initial credits and charges, and marks the opportunity won. Those credits also pay for the bookings in creditBookingIds, earliest first. When the opportunity names a space it is assigned from day one (assignable resources only, for now); when it names none the membership is created anyway and `assignment` comes back null, for staff to assign later. The request carries the dates, the discounts and those bookings — to change what is sold, PATCH the opportunity first.
   * @tags Onboarding
   * @name OnboardLead
   * @summary Onboard a lead (opportunity → membership + assignment)
   * @request POST:/api/v1/onboarding
   * @secure
   * @response `201` `(OnboardingResultDto)` 201
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `404` `((ResponseErrorDto))` 404
   * @response `409` `((ResponseErrorDto))` 409
   * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `OnboardingResultDto`
   */
  export namespace OnboardLead {
    export type RequestParams = {};
    export type RequestQuery = {};
    export type RequestBody = OnboardLeadDto;
    export type RequestHeaders = {};
    export type ResponseBody = OnboardingResultDto;
  }

  /**
   * @description Prices the membership the opportunity would become — the first cycle's plan fee and extras at list price, the discount lines for the discounts as sent, the same as in POST /onboarding, the deposits (never discounted, and labelled so) and the setup fee — exactly as the conversion will write them. The convert-lead drawer calls this as staff change the discounts; the conversion re-computes everything itself.
   * @tags Onboarding
   * @name QuoteOnboarding
   * @summary Quote a lead conversion (dry-run, nothing persisted)
   * @request POST:/api/v1/onboarding/quote
   * @secure
   * @response `200` `(MembershipQuoteDto)` 200
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `404` `((ResponseErrorDto))` 404
   * @response `409` `((ResponseErrorDto))` 409
   * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `MembershipQuoteDto`
   */
  export namespace QuoteOnboarding {
    export type RequestParams = {};
    export type RequestQuery = {};
    export type RequestBody = OnboardingQuoteDto;
    export type RequestHeaders = {};
    export type ResponseBody = MembershipQuoteDto;
  }

  /**
   * @description What POST /memberships would charge for these terms: the first cycle with its discounts, the deposits and the setup fee, line by line, each with its VAT. The totals come with VAT, and stampDuty is what an invoice adds on top. Forms show this instead of working the price out themselves; the sale computes it again. usualNetHt is the price once free time and discounts for a number of bills are used up. A voucher is checked, not used.
   * @tags Memberships
   * @name QuoteMembership
   * @summary Price a membership sale (dry-run, nothing persisted)
   * @request POST:/api/v1/memberships/quote
   * @secure
   * @response `200` `(MembershipQuoteDto)` 200
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `404` `((ResponseErrorDto))` 404
   * @response `409` `((ResponseErrorDto))` 409
   * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `MembershipQuoteDto`
   */
  export namespace QuoteMembership {
    export type RequestParams = {};
    export type RequestQuery = {};
    export type RequestBody = QuoteMembershipDto;
    export type RequestHeaders = {};
    export type ResponseBody = MembershipQuoteDto;
  }

  /**
   * @description The member's upcoming confirmed bookings that the credits of the plan about to be sold could pay for, earliest first. Never listed: free ones, those that already spent credits and those on an issued invoice. Staff leave out the ones already paid and send the others as creditBookingIds to POST /memberships or POST /onboarding. Refuses what the sale itself would refuse.
   * @tags Memberships
   * @name ListCoverableBookings
   * @summary Bookings a new plan could pay for (dry-run, nothing persisted)
   * @request POST:/api/v1/memberships/coverable-bookings
   * @secure
   * @response `200` `Array<CoverableBookingDto>`
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `422` `(ResponseErrorDto)` Unprocessable Entity Unprocessable Entity
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `Array<CoverableBookingDto>`
   */
  export namespace ListCoverableBookings {
    export type RequestParams = {};
    export type RequestQuery = {};
    export type RequestBody = CoverableBookingsQueryDto;
    export type RequestHeaders = {};
    export type ResponseBody = Array<CoverableBookingDto>;
  }

  /**
   * @description Filters by day (`from` and `to`, both included), `category` and `q`, which looks in the description. `total` sums every match, not only this page, and is there for admins only.
   * @tags Expenses
   * @name ListExpenses
   * @summary List expenses, newest first
   * @request GET:/api/v1/expenses
   * @secure
   * @response `200` `(ExpensePageDto)` 200
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `422` `(ResponseErrorDto)` Unprocessable Entity Unprocessable Entity
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `ExpensePageDto`
   */
  export namespace ListExpenses {
    export type RequestParams = {};
    export type RequestQuery = {
      /**
       * The number of items to skip before starting to collect the result set, starting from 0.
       * @default 0
       * @example 0
       */
      offset?: number;
      /**
       * The number of items to retrieve per page.
       * @default 10
       * @example 10
       */
      limit?: number;
      /** The direction to sort the results, either 'ASC' or 'DESC'. */
      sort?: Sort;
      /**
       * First day listed, in Tunis time.
       * @format date
       * @example "2026-12-01"
       */
      from?: string;
      /**
       * Last day listed, in Tunis time.
       * @format date
       * @example "2026-12-31"
       */
      to?: string;
      /**
       * The id of one category.
       * @format uuid
       */
      category?: string;
      /** The search term to filter results. */
      q?: string;
    };
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = ExpensePageDto;
  }

  /**
   * @description Dated today and paid in cash unless said otherwise.
   * @tags Expenses
   * @name CreateExpense
   * @summary Record an expense
   * @request POST:/api/v1/expenses
   * @secure
   * @response `201` `(ExpenseDto)` 201
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `404` `(ResponseErrorDto)` Not Found
   * @response `422` `(ResponseErrorDto)` Unprocessable Entity Unprocessable Entity
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `ExpenseDto`
   */
  export namespace CreateExpense {
    export type RequestParams = {};
    export type RequestQuery = {};
    export type RequestBody = CreateExpenseDto;
    export type RequestHeaders = {};
    export type ResponseBody = ExpenseDto;
  }

  /**
   * @description `from` and `to` are calendar days, both included.
   * @tags Expenses
   * @name ExpenseStats
   * @summary Money spent in a date range (admin only)
   * @request GET:/api/v1/expenses/stats
   * @secure
   * @response `200` `(ExpenseStatsDto)` 200
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `422` `(ResponseErrorDto)` Unprocessable Entity Unprocessable Entity
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `ExpenseStatsDto`
   */
  export namespace ExpenseStats {
    export type RequestParams = {};
    export type RequestQuery = {
      /**
       * First day counted, `YYYY-MM-DD` in Tunis time.
       * @format date
       * @example "2026-12-01"
       */
      from: string;
      /**
       * Last day counted, included whole, `YYYY-MM-DD` in Tunis time.
       * @format date
       * @example "2026-12-25"
       */
      to: string;
    };
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = ExpenseStatsDto;
  }

  /**
   * No description
   * @tags Expenses
   * @name UpdateExpense
   * @summary Change an expense
   * @request PATCH:/api/v1/expenses/{id}
   * @secure
   * @response `200` `(ExpenseDto)` 200
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `404` `((ResponseErrorDto))` 404
   * @response `422` `(ResponseErrorDto)` Unprocessable Entity Unprocessable Entity
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `ExpenseDto`
   */
  export namespace UpdateExpense {
    export type RequestParams = {
      id: string;
    };
    export type RequestQuery = {};
    export type RequestBody = UpdateExpenseDto;
    export type RequestHeaders = {};
    export type ResponseBody = ExpenseDto;
  }

  /**
   * @description It leaves every list and total; the row is kept in the database.
   * @tags Expenses
   * @name DeleteExpense
   * @summary Delete an expense
   * @request DELETE:/api/v1/expenses/{id}
   * @secure
   * @response `204` `void` 204
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `404` `(ResponseErrorDto)` Not Found
   * @response `422` `(ResponseErrorDto)` Unprocessable Entity
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `void`
   */
  export namespace DeleteExpense {
    export type RequestParams = {
      id: string;
    };
    export type RequestQuery = {};
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = void;
  }

  /**
 * No description
 * @tags Expense Categories
 * @name ListExpenseCategories
 * @summary List expense categories in their set order
 * @request GET:/api/v1/expense-categories
 * @secure
 * @response `200` `{
    results: Array<ExpenseCategoryDto>,
    meta: PageMetaDto,

}` 200
 * @response `401` `(ResponseErrorDto)` 401 Unauthorized
 * @response `403` `((ResponseErrorDto))` 403 403
 * @response `422` `(ResponseErrorDto)` Unprocessable Entity
 * @response `429` `(ResponseErrorDto)` Too Many Requests
 * @response `500` `(ResponseErrorDto)` Internal Server Error
 * @response `default` `void`
*/
  export namespace ListExpenseCategories {
    export type RequestParams = {};
    export type RequestQuery = {
      /**
       * The number of items to skip before starting to collect the result set, starting from 0.
       * @default 0
       * @example 0
       */
      offset?: number;
      /**
       * The number of items to retrieve per page.
       * @default 10
       * @example 10
       */
      limit?: number;
      /** The direction to sort the results, either 'ASC' or 'DESC'. */
      sort?: Sort;
      /** The search term to filter results. */
      q?: string;
    };
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = {
      results: Array<ExpenseCategoryDto>;
      meta: PageMetaDto;
    };
  }

  /**
   * No description
   * @tags Expense Categories
   * @name CreateExpenseCategory
   * @summary Create an expense category (admin only)
   * @request POST:/api/v1/expense-categories
   * @secure
   * @response `201` `(ExpenseCategoryDto)` 201
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `409` `(ResponseErrorDto)` Conflict
   * @response `422` `(ResponseErrorDto)` Unprocessable Entity
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `ExpenseCategoryDto`
   */
  export namespace CreateExpenseCategory {
    export type RequestParams = {};
    export type RequestQuery = {};
    export type RequestBody = CreateExpenseCategoryDto;
    export type RequestHeaders = {};
    export type ResponseBody = ExpenseCategoryDto;
  }

  /**
   * No description
   * @tags Expense Categories
   * @name GetExpenseCategory
   * @summary Get an expense category
   * @request GET:/api/v1/expense-categories/{id}
   * @secure
   * @response `200` `(ExpenseCategoryDto)` 200
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `404` `(ResponseErrorDto)` Not Found
   * @response `422` `(ResponseErrorDto)` Unprocessable Entity
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `ExpenseCategoryDto`
   */
  export namespace GetExpenseCategory {
    export type RequestParams = {
      id: string;
    };
    export type RequestQuery = {};
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = ExpenseCategoryDto;
  }

  /**
   * @description A new name shows on old expenses too. `isDefault: true` takes the mark from the current default; `false` on that one is refused.
   * @tags Expense Categories
   * @name UpdateExpenseCategory
   * @summary Change an expense category (admin only)
   * @request PATCH:/api/v1/expense-categories/{id}
   * @secure
   * @response `200` `(ExpenseCategoryDto)` 200
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `404` `(ResponseErrorDto)` Not Found
   * @response `409` `(ResponseErrorDto)` Conflict
   * @response `422` `(ResponseErrorDto)` Unprocessable Entity Unprocessable Entity
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `ExpenseCategoryDto`
   */
  export namespace UpdateExpenseCategory {
    export type RequestParams = {
      id: string;
    };
    export type RequestQuery = {};
    export type RequestBody = UpdateExpenseCategoryDto;
    export type RequestHeaders = {};
    export type ResponseBody = ExpenseCategoryDto;
  }

  /**
   * @description Same engine as /attendance/occupancy, gated to the owner: concurrent check-ins vs hot-desk capacity per hour/day. A day is a day in Africa/Tunis: ask from its first to its last instant.
   * @tags Analytics
   * @name AnalyticsOccupancy
   * @summary Occupancy analytics (admin)
   * @request GET:/api/v1/analytics/occupancy
   * @secure
   * @response `200` `Array<OccupancyBucketDto>` 200
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `Array<OccupancyBucketDto>`
   */
  export namespace AnalyticsOccupancy {
    export type RequestParams = {};
    export type RequestQuery = {
      /** @example "2026-07-13T00:00:00Z" */
      from: string;
      /** @example "2026-07-13T23:59:59Z" */
      to: string;
      /** @default "hour" */
      granularity?: "hour" | "day";
      /** @format uuid */
      locationId?: string;
    };
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = Array<OccupancyBucketDto>;
  }

  /**
   * @description HT/VAT/TTC sums in dinars (TND). group_by=plan buckets membership-linked charges by the name their plan has today; other charges by kind. `deposit` charges are left out: a deposit may have to be given back.
   * @tags Analytics
   * @name AnalyticsRevenue
   * @summary Revenue by month, day or plan (accrual over charges)
   * @request GET:/api/v1/analytics/revenue
   * @secure
   * @response `200` `Array<RevenueBucketDto>` 200
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `Array<RevenueBucketDto>`
   */
  export namespace AnalyticsRevenue {
    export type RequestParams = {};
    export type RequestQuery = {
      /**
       * First day counted, `YYYY-MM-DD` in Tunis time.
       * @format date
       * @example "2026-12-01"
       */
      from: string;
      /**
       * Last day counted, included whole, `YYYY-MM-DD` in Tunis time.
       * @format date
       * @example "2026-12-25"
       */
      to: string;
      /** @default "month" */
      groupBy?: "month" | "day" | "plan";
    };
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = Array<RevenueBucketDto>;
  }

  /**
   * @description Payments by payment date, refunds by their own date, in Tunis time. `receivedTtc` is the figure of GET /payments/stats. One row per month of the range, zeros included.
   * @tags Analytics
   * @name AnalyticsReceived
   * @summary Money received by month and method (admin)
   * @request GET:/api/v1/analytics/received
   * @secure
   * @response `200` `Array<ReceivedMonthDto>` 200
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `Array<ReceivedMonthDto>`
   */
  export namespace AnalyticsReceived {
    export type RequestParams = {};
    export type RequestQuery = {
      /**
       * First day counted, `YYYY-MM-DD` in Tunis time.
       * @format date
       * @example "2026-12-01"
       */
      from: string;
      /**
       * Last day counted, included whole, `YYYY-MM-DD` in Tunis time.
       * @format date
       * @example "2026-12-25"
       */
      to: string;
      /**
       * With `day`, there is a row per day and `month` holds that day, `2026-12-05`.
       * @default "month"
       */
      groupBy?: "month" | "day";
    };
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = Array<ReceivedMonthDto>;
  }

  /**
   * @description `recurringNowHt` is one month of every membership active today on a plan that renews, whatever the range, less those cancelled before they began. `months` are the charges by the month they were written in, HT, without deposits.
   * @tags Analytics
   * @name AnalyticsIncome
   * @summary Recurring against one-off income (admin)
   * @request GET:/api/v1/analytics/income
   * @secure
   * @response `200` `(IncomeDto)` 200
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `IncomeDto`
   */
  export namespace AnalyticsIncome {
    export type RequestParams = {};
    export type RequestQuery = {
      /**
       * First day counted, `YYYY-MM-DD` in Tunis time.
       * @format date
       * @example "2026-12-01"
       */
      from: string;
      /**
       * Last day counted, included whole, `YYYY-MM-DD` in Tunis time.
       * @format date
       * @example "2026-12-25"
       */
      to: string;
      /**
       * With `day`, there is a row per day and `month` holds that day, `2026-12-05`.
       * @default "month"
       */
      groupBy?: "month" | "day";
    };
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = IncomeDto;
  }

  /**
   * @description The average covers invoices whose last payment, withholdings included, falls in the range; one paid before its issue day counts 0 days. Tickets, and invoices that replaced a ticket, are left out: they were paid at the till. `late` is as of today, whatever the range, and adds up to `overdueTtc` of GET /invoices/stats.
   * @tags Analytics
   * @name AnalyticsCollection
   * @summary Days clients take to pay, and late invoices by age (admin)
   * @request GET:/api/v1/analytics/collection
   * @secure
   * @response `200` `(CollectionDto)` 200
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `CollectionDto`
   */
  export namespace AnalyticsCollection {
    export type RequestParams = {};
    export type RequestQuery = {
      /**
       * First day counted, `YYYY-MM-DD` in Tunis time.
       * @format date
       * @example "2026-12-01"
       */
      from: string;
      /**
       * Last day counted, included whole, `YYYY-MM-DD` in Tunis time.
       * @format date
       * @example "2026-12-25"
       */
      to: string;
    };
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = CollectionDto;
  }

  /**
   * @description Received is payments by payment date, less refunds by their date, `withholding` left out. Spent is expenses by their day. Months with neither are left out. Salaries and taxes are not recorded, so the difference is not profit.
   * @tags Analytics
   * @name AnalyticsRunningCosts
   * @summary Money received and spent, by month (admin)
   * @request GET:/api/v1/analytics/running-costs
   * @secure
   * @response `200` `Array<RunningCostsMonthDto>` 200
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `Array<RunningCostsMonthDto>`
   */
  export namespace AnalyticsRunningCosts {
    export type RequestParams = {};
    export type RequestQuery = {
      /**
       * First day counted, `YYYY-MM-DD` in Tunis time.
       * @format date
       * @example "2026-12-01"
       */
      from: string;
      /**
       * Last day counted, included whole, `YYYY-MM-DD` in Tunis time.
       * @format date
       * @example "2026-12-25"
       */
      to: string;
      /**
       * With `day`, there is a row per day and `month` holds that day, `2026-12-05`.
       * @default "month"
       */
      groupBy?: "month" | "day";
    };
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = Array<RunningCostsMonthDto>;
  }

  /**
   * @description One row per category and month with something in it, under the name the category has today.
   * @tags Analytics
   * @name AnalyticsExpenses
   * @summary Expenses by category and month (admin)
   * @request GET:/api/v1/analytics/expenses
   * @secure
   * @response `200` `Array<ExpenseBreakdownDto>` 200
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `Array<ExpenseBreakdownDto>`
   */
  export namespace AnalyticsExpenses {
    export type RequestParams = {};
    export type RequestQuery = {
      /**
       * First day counted, `YYYY-MM-DD` in Tunis time.
       * @format date
       * @example "2026-12-01"
       */
      from: string;
      /**
       * Last day counted, included whole, `YYYY-MM-DD` in Tunis time.
       * @format date
       * @example "2026-12-25"
       */
      to: string;
    };
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = Array<ExpenseBreakdownDto>;
  }

  /**
   * @description A membership cancelled before it began is in none of them, even while its notice runs.
   * @tags Analytics
   * @name AnalyticsMemberships
   * @summary Membership KPIs: active by plan, expiring, churn cohorts
   * @request GET:/api/v1/analytics/memberships
   * @secure
   * @response `200` `(MembershipAnalyticsDto)` 200
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `422` `(ResponseErrorDto)` Unprocessable Entity
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `MembershipAnalyticsDto`
   */
  export namespace AnalyticsMemberships {
    export type RequestParams = {};
    export type RequestQuery = {
      /**
       * @min 1
       * @max 365
       * @default 30
       */
      expiringWithinDays?: number;
    };
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = MembershipAnalyticsDto;
  }

  /**
   * @description Day passes are left out, a company membership counts once, and a change of plan is neither a start nor an end. One cancelled before it began is in no column. One ending on the last day of a month is in both `ended` and `activeAtEnd`. `activeAtEnd` of the current month is as of today, the `active` count of GET /memberships/stats?dayPass=false. One row per month of the range, all zeros for a month that has not started.
   * @tags Analytics
   * @name AnalyticsMembershipMovement
   * @summary Memberships started and ended, by month (admin)
   * @request GET:/api/v1/analytics/membership-movement
   * @secure
   * @response `200` `Array<MembershipMovementDto>` 200
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `Array<MembershipMovementDto>`
   */
  export namespace AnalyticsMembershipMovement {
    export type RequestParams = {};
    export type RequestQuery = {
      /**
       * First day counted, `YYYY-MM-DD` in Tunis time.
       * @format date
       * @example "2026-12-01"
       */
      from: string;
      /**
       * Last day counted, included whole, `YYYY-MM-DD` in Tunis time.
       * @format date
       * @example "2026-12-25"
       */
      to: string;
      /**
       * With `day`, there is a row per day and `month` holds that day, `2026-12-05`.
       * @default "month"
       */
      groupBy?: "month" | "day";
    };
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = Array<MembershipMovementDto>;
  }

  /**
   * @description People an active membership covers, their own or their company’s, without a check-in for `days` days, counted from the start of the membership when that is later. Only plans with access, a desk or half-days count; day passes do not.
   * @tags Analytics
   * @name AnalyticsQuietMembers
   * @summary Members who stopped coming (admin)
   * @request GET:/api/v1/analytics/quiet-members
   * @secure
   * @response `200` `(QuietMembersDto)` 200
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `422` `(ResponseErrorDto)` Unprocessable Entity Unprocessable Entity
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `QuietMembersDto`
   */
  export namespace AnalyticsQuietMembers {
    export type RequestParams = {};
    export type RequestQuery = {
      /**
       * How many days without a visit make somebody quiet.
       * @min 1
       * @max 365
       * @default 14
       */
      days?: number;
    };
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = QuietMembersDto;
  }

  /**
   * @description Everything covers the opportunities created in the range, counted where they stand today. The time to a first contact runs until the stage first left `new`; it is not known for opportunities recorded in a later stage, nor for those answered before this was recorded, and `contactedCounted` leaves them out. One row in `months` per month of the range.
   * @tags Analytics
   * @name AnalyticsOpportunities
   * @summary Opportunities by month, source and interest (admin)
   * @request GET:/api/v1/analytics/opportunities
   * @secure
   * @response `200` `(OpportunityFiguresDto)` 200
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `OpportunityFiguresDto`
   */
  export namespace AnalyticsOpportunities {
    export type RequestParams = {};
    export type RequestQuery = {
      /**
       * First day counted, `YYYY-MM-DD` in Tunis time.
       * @format date
       * @example "2026-12-01"
       */
      from: string;
      /**
       * Last day counted, included whole, `YYYY-MM-DD` in Tunis time.
       * @format date
       * @example "2026-12-25"
       */
      to: string;
      /**
       * With `day`, there is a row per day and `month` holds that day, `2026-12-05`.
       * @default "month"
       */
      groupBy?: "month" | "day";
    };
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = OpportunityFiguresDto;
  }

  /**
   * @description Everybody checked in during an hour counts, whatever they came for, as in GET /analytics/occupancy. The averages and the full days cover the range from the first check-in ever up to yesterday; without such a day they are zeros. A holiday counts in the averages like any other day, but is not an open day. `seats`, `seatsSoldToday` and `peakShareThisMonth` are as of today, whatever the range.
   * @tags Analytics
   * @name AnalyticsOpenSpace
   * @summary When the open space fills up (admin)
   * @request GET:/api/v1/analytics/open-space
   * @secure
   * @response `200` `(OpenSpaceDto)` 200
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `OpenSpaceDto`
   */
  export namespace AnalyticsOpenSpace {
    export type RequestParams = {};
    export type RequestQuery = {
      /**
       * First day counted, `YYYY-MM-DD` in Tunis time.
       * @format date
       * @example "2026-12-01"
       */
      from: string;
      /**
       * Last day counted, included whole, `YYYY-MM-DD` in Tunis time.
       * @format date
       * @example "2026-12-25"
       */
      to: string;
    };
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = OpenSpaceDto;
  }

  /**
   * @description Confirmed and no-show bookings of the range, up to yesterday; a range that starts later gives zeros. The bookable and blocked hours of a room count from the day it was created. A room booked by the day counts its open hours, not its nights. Every booking counts its own hours, so a no-show and the booking that took over its slot count both, as their income does. A booking partly in the range gives its hours inside it; its income counts in full when it starts in the range, else not at all.
   * @tags Analytics
   * @name AnalyticsRoomTypes
   * @summary How the rooms that can be booked are used, by type (admin)
   * @request GET:/api/v1/analytics/room-types
   * @secure
   * @response `200` `Array<RoomTypeFiguresDto>` 200
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `Array<RoomTypeFiguresDto>`
   */
  export namespace AnalyticsRoomTypes {
    export type RequestParams = {};
    export type RequestQuery = {
      /**
       * First day counted, `YYYY-MM-DD` in Tunis time.
       * @format date
       * @example "2026-12-01"
       */
      from: string;
      /**
       * Last day counted, included whole, `YYYY-MM-DD` in Tunis time.
       * @format date
       * @example "2026-12-25"
       */
      to: string;
    };
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = Array<RoomTypeFiguresDto>;
  }

  /**
   * @description A trial day is a check-in staff recorded as one. `came`, `bought` and `tookMembership` follow people from their first trial day; the 30 days start on that day, and a membership of their company counts as theirs. Trial days from before `linkedSince` are not linked to a request, so `requestedCame` misses them. One row per month of the range.
   * @tags Analytics
   * @name AnalyticsTrialDays
   * @summary What trial days lead to, by month (admin)
   * @request GET:/api/v1/analytics/trial-days
   * @secure
   * @response `200` `(TrialDaysDto)` 200
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `TrialDaysDto`
   */
  export namespace AnalyticsTrialDays {
    export type RequestParams = {};
    export type RequestQuery = {
      /**
       * First day counted, `YYYY-MM-DD` in Tunis time.
       * @format date
       * @example "2026-12-01"
       */
      from: string;
      /**
       * Last day counted, included whole, `YYYY-MM-DD` in Tunis time.
       * @format date
       * @example "2026-12-25"
       */
      to: string;
      /**
       * With `day`, there is a row per day and `month` holds that day, `2026-12-05`.
       * @default "month"
       */
      groupBy?: "month" | "day";
    };
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = TrialDaysDto;
  }

  /**
   * @description `months` counts by the day a pass is for, the rows of GET /memberships?dayPass=true without those cancelled before their day. `regulars` is as of today, whatever the range; a membership of their company takes somebody off it.
   * @tags Analytics
   * @name AnalyticsDayPasses
   * @summary Day passes by month, and who keeps buying them (admin)
   * @request GET:/api/v1/analytics/day-passes
   * @secure
   * @response `200` `(DayPassFiguresDto)` 200
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `DayPassFiguresDto`
   */
  export namespace AnalyticsDayPasses {
    export type RequestParams = {};
    export type RequestQuery = {
      /**
       * First day counted, `YYYY-MM-DD` in Tunis time.
       * @format date
       * @example "2026-12-01"
       */
      from: string;
      /**
       * Last day counted, included whole, `YYYY-MM-DD` in Tunis time.
       * @format date
       * @example "2026-12-25"
       */
      to: string;
      /**
       * With `day`, there is a row per day and `month` holds that day, `2026-12-05`.
       * @default "month"
       */
      groupBy?: "month" | "day";
    };
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = DayPassFiguresDto;
  }

  /**
   * @description `current` is what GET /analytics/running-costs gives for from/to, `before` what it gives for compareFrom/compareTo.
   * @tags Analytics
   * @name ComparedRunningCosts
   * @summary GET /analytics/running-costs for a period and an earlier one (admin)
   * @request GET:/api/v1/analytics/compared/running-costs
   * @secure
   * @response `200` `(ComparedRunningCostsDto)` 200
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `ComparedRunningCostsDto`
   */
  export namespace ComparedRunningCosts {
    export type RequestParams = {};
    export type RequestQuery = {
      /**
       * First day counted, `YYYY-MM-DD` in Tunis time.
       * @format date
       * @example "2026-12-01"
       */
      from: string;
      /**
       * Last day counted, included whole, `YYYY-MM-DD` in Tunis time.
       * @format date
       * @example "2026-12-25"
       */
      to: string;
      /**
       * With `day`, there is a row per day and `month` holds that day, `2026-12-05`.
       * @default "month"
       */
      groupBy?: "month" | "day";
      /**
       * First day of the period to compare with.
       * @format date
       * @example "2025-12-01"
       */
      compareFrom: string;
      /**
       * Last day of the period to compare with, included whole.
       * @format date
       * @example "2025-12-25"
       */
      compareTo: string;
    };
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = ComparedRunningCostsDto;
  }

  /**
   * @description `current` is what GET /analytics/income gives for from/to, `before` what it gives for compareFrom/compareTo.
   * @tags Analytics
   * @name ComparedIncome
   * @summary GET /analytics/income for a period and an earlier one (admin)
   * @request GET:/api/v1/analytics/compared/income
   * @secure
   * @response `200` `(ComparedIncomeDto)` 200
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `ComparedIncomeDto`
   */
  export namespace ComparedIncome {
    export type RequestParams = {};
    export type RequestQuery = {
      /**
       * First day counted, `YYYY-MM-DD` in Tunis time.
       * @format date
       * @example "2026-12-01"
       */
      from: string;
      /**
       * Last day counted, included whole, `YYYY-MM-DD` in Tunis time.
       * @format date
       * @example "2026-12-25"
       */
      to: string;
      /**
       * With `day`, there is a row per day and `month` holds that day, `2026-12-05`.
       * @default "month"
       */
      groupBy?: "month" | "day";
      /**
       * First day of the period to compare with.
       * @format date
       * @example "2025-12-01"
       */
      compareFrom: string;
      /**
       * Last day of the period to compare with, included whole.
       * @format date
       * @example "2025-12-25"
       */
      compareTo: string;
    };
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = ComparedIncomeDto;
  }

  /**
   * @description `current` is what GET /analytics/membership-movement gives for from/to, `before` what it gives for compareFrom/compareTo.
   * @tags Analytics
   * @name ComparedMembershipMovement
   * @summary GET /analytics/membership-movement for a period and an earlier one (admin)
   * @request GET:/api/v1/analytics/compared/membership-movement
   * @secure
   * @response `200` `(ComparedMembershipMovementDto)` 200
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `ComparedMembershipMovementDto`
   */
  export namespace ComparedMembershipMovement {
    export type RequestParams = {};
    export type RequestQuery = {
      /**
       * First day counted, `YYYY-MM-DD` in Tunis time.
       * @format date
       * @example "2026-12-01"
       */
      from: string;
      /**
       * Last day counted, included whole, `YYYY-MM-DD` in Tunis time.
       * @format date
       * @example "2026-12-25"
       */
      to: string;
      /**
       * With `day`, there is a row per day and `month` holds that day, `2026-12-05`.
       * @default "month"
       */
      groupBy?: "month" | "day";
      /**
       * First day of the period to compare with.
       * @format date
       * @example "2025-12-01"
       */
      compareFrom: string;
      /**
       * Last day of the period to compare with, included whole.
       * @format date
       * @example "2025-12-25"
       */
      compareTo: string;
    };
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = ComparedMembershipMovementDto;
  }

  /**
   * @description `current` is what GET /analytics/opportunities gives for from/to, `before` what it gives for compareFrom/compareTo.
   * @tags Analytics
   * @name ComparedOpportunities
   * @summary GET /analytics/opportunities for a period and an earlier one (admin)
   * @request GET:/api/v1/analytics/compared/opportunities
   * @secure
   * @response `200` `(ComparedOpportunitiesDto)` 200
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `ComparedOpportunitiesDto`
   */
  export namespace ComparedOpportunities {
    export type RequestParams = {};
    export type RequestQuery = {
      /**
       * First day counted, `YYYY-MM-DD` in Tunis time.
       * @format date
       * @example "2026-12-01"
       */
      from: string;
      /**
       * Last day counted, included whole, `YYYY-MM-DD` in Tunis time.
       * @format date
       * @example "2026-12-25"
       */
      to: string;
      /**
       * With `day`, there is a row per day and `month` holds that day, `2026-12-05`.
       * @default "month"
       */
      groupBy?: "month" | "day";
      /**
       * First day of the period to compare with.
       * @format date
       * @example "2025-12-01"
       */
      compareFrom: string;
      /**
       * Last day of the period to compare with, included whole.
       * @format date
       * @example "2025-12-25"
       */
      compareTo: string;
    };
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = ComparedOpportunitiesDto;
  }

  /**
   * @description `current` is what GET /analytics/day-passes gives for from/to, `before` what it gives for compareFrom/compareTo.
   * @tags Analytics
   * @name ComparedDayPasses
   * @summary GET /analytics/day-passes for a period and an earlier one (admin)
   * @request GET:/api/v1/analytics/compared/day-passes
   * @secure
   * @response `200` `(ComparedDayPassesDto)` 200
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `ComparedDayPassesDto`
   */
  export namespace ComparedDayPasses {
    export type RequestParams = {};
    export type RequestQuery = {
      /**
       * First day counted, `YYYY-MM-DD` in Tunis time.
       * @format date
       * @example "2026-12-01"
       */
      from: string;
      /**
       * Last day counted, included whole, `YYYY-MM-DD` in Tunis time.
       * @format date
       * @example "2026-12-25"
       */
      to: string;
      /**
       * With `day`, there is a row per day and `month` holds that day, `2026-12-05`.
       * @default "month"
       */
      groupBy?: "month" | "day";
      /**
       * First day of the period to compare with.
       * @format date
       * @example "2025-12-01"
       */
      compareFrom: string;
      /**
       * Last day of the period to compare with, included whole.
       * @format date
       * @example "2025-12-25"
       */
      compareTo: string;
    };
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = ComparedDayPassesDto;
  }

  /**
   * @description Staff/admin only. Room bookings not marked arrived, trial-day requests, memberships starting and day passes; all but bookings leave once the person has checked in that day.
   * @tags Today
   * @name GetExpectedToday
   * @summary Who is expected on a day, and what comes the day after
   * @request GET:/api/v1/today/expected
   * @secure
   * @response `200` `(ExpectedTodayDto)` 200
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `422` `(ResponseErrorDto)` Unprocessable Entity
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `ExpectedTodayDto`
   */
  export namespace GetExpectedToday {
    export type RequestParams = {};
    export type RequestQuery = {
      /**
       * The business date; today when omitted.
       * @example "2026-07-13"
       */
      date?: string;
    };
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = ExpectedTodayDto;
  }

  /**
   * @description Staff/admin only. Opportunities, charges to invoice, invoices and memberships; each group has its total and at most five rows, shaped as the matching list returns them.
   * @tags Today
   * @name GetWaiting
   * @summary Everything waiting for staff, in eight groups
   * @request GET:/api/v1/today/waiting
   * @secure
   * @response `200` `(WaitingDto)` 200
   * @response `401` `(ResponseErrorDto)` 401 Unauthorized
   * @response `403` `((ResponseErrorDto))` 403 403
   * @response `422` `(ResponseErrorDto)` Unprocessable Entity
   * @response `429` `(ResponseErrorDto)` Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `WaitingDto`
   */
  export namespace GetWaiting {
    export type RequestParams = {};
    export type RequestQuery = {};
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = WaitingDto;
  }

  /**
   * @description Active, non-hidden plans, cheapest first. Filter by ?category=<slug> for one service section (see GET /public/plan-categories). Each plan carries `offer`: the public, active, in-window discount that takes most off its first bill, then off its first 12 bills — null when none applies. discountedPriceHt/Ttc is the plan fee of the first bill. When the offer ends, `firstBills` lists the lowered bills and priceHt/Ttc comes after them. Free time is not offered on a plan sold once. Server-to-server only.
   * @tags Public (website)
   * @name PublicListPlans
   * @summary Plans for the website pricing page
   * @request GET:/api/v1/public/plans
   * @response `200` `(PublicPlanDto)` 200
   * @response `401` `(ResponseErrorDto)` Unauthorized
   * @response `422` `(ResponseErrorDto)` Unprocessable Entity
   * @response `429` `(ResponseErrorDto)` Too Many Requests Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `Array<PublicPlanDto>`
   */
  export namespace PublicListPlans {
    export type RequestParams = {};
    export type RequestQuery = {
      /**
       * Category slug, as returned by GET /public/plan-categories.
       * @example "domiciliation"
       */
      category?: string;
    };
    export type RequestBody = never;
    export type RequestHeaders = {
      /** Pre-provisioned service key (see SERVICE_API_KEYS). No user identity is attached to this group. */
      "X-Api-Key": string;
    };
    export type ResponseBody = PublicPlanDto;
  }

  /**
   * @description Plan categories with at least one visible plan (coworking, private offices, domiciliation, …), in display order — the website landing/pricing sections. Server-to-server only.
   * @tags Public (website)
   * @name PublicListPlanCategories
   * @summary Service sections for the website
   * @request GET:/api/v1/public/plan-categories
   * @response `200` `(PublicPlanCategoryDto)` 200
   * @response `401` `(ResponseErrorDto)` Unauthorized
   * @response `422` `(ResponseErrorDto)` Unprocessable Entity
   * @response `429` `(ResponseErrorDto)` Too Many Requests Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `Array<PublicPlanCategoryDto>`
   */
  export namespace PublicListPlanCategories {
    export type RequestParams = {};
    export type RequestQuery = {};
    export type RequestBody = never;
    export type RequestHeaders = {
      /** Pre-provisioned service key (see SERVICE_API_KEYS). No user identity is attached to this group. */
      "X-Api-Key": string;
    };
    export type ResponseBody = PublicPlanCategoryDto;
  }

  /**
   * @description Any bookable, visible resource. Bookable windows + booked slots. The response carries the resource location's IANA `timezone`; the `days[]` windows ("08:00") are wall-clock in that zone, not UTC or the browser's zone — render them against `timezone`, not a compiled-in default.
   * @tags Public (website)
   * @name PublicResourceAvailability
   * @summary Resource availability for the website
   * @request GET:/api/v1/public/resources/{id}/availability
   * @response `200` `(AvailabilityDto)` 200
   * @response `401` `(ResponseErrorDto)` Unauthorized
   * @response `422` `(ResponseErrorDto)` Unprocessable Entity Unprocessable Entity
   * @response `429` `(ResponseErrorDto)` Too Many Requests Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `AvailabilityDto`
   */
  export namespace PublicResourceAvailability {
    export type RequestParams = {
      id: string;
    };
    export type RequestQuery = {
      /**
       * Inclusive start instant.
       * @example "2026-07-13T00:00:00Z"
       */
      from: string;
      /**
       * EXCLUSIVE end instant, as in the calendar: to cover 13–19 July, pass the
       * 20th at 00:00, not the 19th at 23:59:59.
       * @example "2026-07-20T00:00:00Z"
       */
      to: string;
    };
    export type RequestBody = never;
    export type RequestHeaders = {
      /** Pre-provisioned service key (see SERVICE_API_KEYS). No user identity is attached to this group. */
      "X-Api-Key": string;
    };
    export type ResponseBody = AvailabilityDto;
  }

  /**
   * @description Active, visible, sellable spaces: bookable ones carry rates, plan-sold ones carry their target plans (cheapest first, each with its own `offer` — see GET /public/plans). Every card has a derived status badge; a desk or an office kept for a request reads as `occupied`, and so do as many of the last free desks as members without one of their own need. Filter by ?resourceType=<slug> for one catalog tab, and/or ?planCode=<code> for the spaces sold under one plan. ?from=<day> and ?to=<day> (YYYY-MM-DD, Africa/Tunis, `to` inclusive, `from` alone = that single day) keep only what is free: a plan-sold space for every day of the period, a bookable room when it still has one slot in the first 31 days. `availableUnitsCount` then counts the units free for the whole period, while `status` always describes today, as do `availableUntil` (last free day of a space free now) and `availableFrom` (first free day of one taken now). Server-to-server only.
   * @tags Public (website)
   * @name PublicListResources
   * @summary Space catalog for the website
   * @request GET:/api/v1/public/resources
   * @response `200` `(PublicResourceDto)` 200
   * @response `401` `(ResponseErrorDto)` Unauthorized
   * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
   * @response `429` `(ResponseErrorDto)` Too Many Requests Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `Array<PublicResourceDto>`
   */
  export namespace PublicListResources {
    export type RequestParams = {};
    export type RequestQuery = {
      /**
       * Resource-type slug, as returned by GET /public/resource-types.
       * @example "meeting_room"
       */
      resourceType?: string;
      /**
       * Plan code from GET /public/plans. Unknown
       * code = empty list.
       * @example "DAY_PASS"
       */
      planCode?: string;
      /**
       * First day the space must be free (YYYY-MM-DD); alone it means that single day.
       * @format date
       * @example "2027-03-01"
       */
      from?: string;
      /**
       * Last day the space must be free, inclusive (YYYY-MM-DD); needs `from`.
       * @format date
       * @example "2027-08-31"
       */
      to?: string;
    };
    export type RequestBody = never;
    export type RequestHeaders = {
      /** Pre-provisioned service key (see SERVICE_API_KEYS). No user identity is attached to this group. */
      "X-Api-Key": string;
    };
    export type ResponseBody = PublicResourceDto;
  }

  /**
   * @description Resource types with at least one publicly visible space, for the catalog tab bar. Server-to-server only.
   * @tags Public (website)
   * @name PublicListResourceTypes
   * @summary Catalog tabs for the website
   * @request GET:/api/v1/public/resource-types
   * @response `200` `(PublicResourceTypeDto)` 200
   * @response `401` `(ResponseErrorDto)` Unauthorized
   * @response `422` `(ResponseErrorDto)` Unprocessable Entity
   * @response `429` `(ResponseErrorDto)` Too Many Requests Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `Array<PublicResourceTypeDto>`
   */
  export namespace PublicListResourceTypes {
    export type RequestParams = {};
    export type RequestQuery = {};
    export type RequestBody = never;
    export type RequestHeaders = {
      /** Pre-provisioned service key (see SERVICE_API_KEYS). No user identity is attached to this group. */
      "X-Api-Key": string;
    };
    export type ResponseBody = PublicResourceTypeDto;
  }

  /**
   * @description The §6.3 price the visitor would be charged for this resource, slot and extras — the same pricing path POST /public/booking-requests uses, quoted anonymously so the figure never depends on a resolved member. Nothing is created and no slot is held; call it on every duration, slot or extras change to keep the order summary honest (#64).
   * @tags Public (website)
   * @name PublicQuoteBookingRequest
   * @summary Dry-run price for a website booking slot
   * @request POST:/api/v1/public/booking-requests/quote
   * @response `200` `(PublicBookingQuoteDto)` 200
   * @response `401` `(ResponseErrorDto)` Unauthorized
   * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
   * @response `429` `(ResponseErrorDto)` Too Many Requests Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `PublicBookingQuoteDto`
   */
  export namespace PublicQuoteBookingRequest {
    export type RequestParams = {};
    export type RequestQuery = {};
    export type RequestBody = BookingQuoteRequestDto;
    export type RequestHeaders = {
      /** Pre-provisioned service key (see SERVICE_API_KEYS). No user identity is attached to this group. */
      "X-Api-Key": string;
    };
    export type ResponseBody = PublicBookingQuoteDto;
  }

  /**
   * @description Creates member (visitor) + PENDING booking + opportunity in one transaction; staff confirms (and prices) later. Identity comes only from the body — no user account involved. `discountCode`, if sent, is stored verbatim on the booking for staff to review — it is never validated or priced on this path.
   * @tags Public (website)
   * @name PublicCreateBookingRequest
   * @summary Website booking request
   * @request POST:/api/v1/public/booking-requests
   * @response `201` `(BookingRequestResultDto)` 201
   * @response `401` `(ResponseErrorDto)` Unauthorized
   * @response `409` `((ResponseErrorDto))` 409
   * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
   * @response `429` `(ResponseErrorDto)` Too Many Requests Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `BookingRequestResultDto`
   */
  export namespace PublicCreateBookingRequest {
    export type RequestParams = {};
    export type RequestQuery = {};
    export type RequestBody = CreateBookingRequestDto;
    export type RequestHeaders = {
      /** Pre-provisioned service key (see SERVICE_API_KEYS). No user identity is attached to this group. */
      "X-Api-Key": string;
    };
    export type ResponseBody = BookingRequestResultDto;
  }

  /**
   * @description Creates member (visitor) + opportunity carrying the requested plan, its selected extras and its value in one transaction; staff convert it into a membership at the price the visitor saw. The answer quotes the first bill; for an offer that ends, the opportunity is valued at the normal price. Send planId (pricing page) or resourceId (a catalog space card — the plan resolves via its target plans, and planId picks one when the space is sold under several). A space is checked against its status today, or, when `preferredDate` is sent, against that first day only: the rest of the wished period is not checked. Identity comes only from the body — no user account involved. `discountCode`, if sent, is stored verbatim on the opportunity for staff to review — it is never validated or priced on this path.
   * @tags Public (website)
   * @name PublicCreatePlanRequest
   * @summary Website plan request
   * @request POST:/api/v1/public/plan-requests
   * @response `201` `(PlanRequestResultDto)` 201
   * @response `401` `(ResponseErrorDto)` Unauthorized
   * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
   * @response `429` `(ResponseErrorDto)` Too Many Requests Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `PlanRequestResultDto`
   */
  export namespace PublicCreatePlanRequest {
    export type RequestParams = {};
    export type RequestQuery = {};
    export type RequestBody = CreatePlanRequestDto;
    export type RequestHeaders = {
      /** Pre-provisioned service key (see SERVICE_API_KEYS). No user identity is attached to this group. */
      "X-Api-Key": string;
    };
    export type ResponseBody = PlanRequestResultDto;
  }

  /**
   * @description Creates member (visitor) + opportunity for a lightweight lead: the visitor asks about a service category (categorySlug, see GET /public/plan-categories; bare interest slugs like meeting_room are accepted too) OR wants a free trial day (freeDay, stored as the free_day interest) — exactly one of the two. preferredDate becomes the opportunity requestedDate and notes are kept verbatim, for every interest. No plan and no quote; the priced funnels stay /plan-requests and /booking-requests. Identity comes only from the body — no user account involved.
   * @tags Public (website)
   * @name PublicCreateContactRequest
   * @summary Landing-page contact request
   * @request POST:/api/v1/public/contact-requests
   * @response `201` `(ContactRequestResultDto)` 201
   * @response `401` `(ResponseErrorDto)` Unauthorized
   * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
   * @response `429` `(ResponseErrorDto)` Too Many Requests Too Many Requests
   * @response `500` `(ResponseErrorDto)` Internal Server Error
   * @response `default` `ContactRequestResultDto`
   */
  export namespace PublicCreateContactRequest {
    export type RequestParams = {};
    export type RequestQuery = {};
    export type RequestBody = CreateContactRequestDto;
    export type RequestHeaders = {
      /** Pre-provisioned service key (see SERVICE_API_KEYS). No user identity is attached to this group. */
      "X-Api-Key": string;
    };
    export type ResponseBody = ContactRequestResultDto;
  }

  /**
 * No description
 * @tags Health
 * @name HealthCheckerControllerCheckDatabase
 * @request GET:/api/health/database
 * @response `200` `{
  \** @example "ok" *\
    status?: string,
  \** @example {"database":{"status":"up"}} *\
    info?: Record<string,{
    status: string,
    [key: string]: any,

}>,
  \** @example {} *\
    error?: Record<string,{
    status: string,
    [key: string]: any,

}>,
  \** @example {"database":{"status":"up"}} *\
    details?: Record<string,{
    status: string,
    [key: string]: any,

}>,

}` The Health Check is successful
 * @response `503` `{
  \** @example "error" *\
    status?: string,
  \** @example {"database":{"status":"up"}} *\
    info?: Record<string,{
    status: string,
    [key: string]: any,

}>,
  \** @example {"redis":{"status":"down","message":"Could not connect"}} *\
    error?: Record<string,{
    status: string,
    [key: string]: any,

}>,
  \** @example {"database":{"status":"up"},"redis":{"status":"down","message":"Could not connect"}} *\
    details?: Record<string,{
    status: string,
    [key: string]: any,

}>,

}` The Health Check is not successful
 * @response `default` `object`
*/
  export namespace HealthCheckerControllerCheckDatabase {
    export type RequestParams = {};
    export type RequestQuery = {};
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = {
      /** @example "ok" */
      status?: string;
      /** @example {"database":{"status":"up"}} */
      info?: Record<
        string,
        {
          status: string;
          [key: string]: any;
        }
      >;
      /** @example {} */
      error?: Record<
        string,
        {
          status: string;
          [key: string]: any;
        }
      >;
      /** @example {"database":{"status":"up"}} */
      details?: Record<
        string,
        {
          status: string;
          [key: string]: any;
        }
      >;
    };
  }

  /**
 * No description
 * @tags Health
 * @name HealthCheckerControllerCheckSupabase
 * @request GET:/api/health/supabase
 * @response `200` `{
  \** @example "ok" *\
    status?: string,
  \** @example {"database":{"status":"up"}} *\
    info?: Record<string,{
    status: string,
    [key: string]: any,

}>,
  \** @example {} *\
    error?: Record<string,{
    status: string,
    [key: string]: any,

}>,
  \** @example {"database":{"status":"up"}} *\
    details?: Record<string,{
    status: string,
    [key: string]: any,

}>,

}` The Health Check is successful
 * @response `503` `{
  \** @example "error" *\
    status?: string,
  \** @example {"database":{"status":"up"}} *\
    info?: Record<string,{
    status: string,
    [key: string]: any,

}>,
  \** @example {"redis":{"status":"down","message":"Could not connect"}} *\
    error?: Record<string,{
    status: string,
    [key: string]: any,

}>,
  \** @example {"database":{"status":"up"},"redis":{"status":"down","message":"Could not connect"}} *\
    details?: Record<string,{
    status: string,
    [key: string]: any,

}>,

}` The Health Check is not successful
 * @response `default` `object`
*/
  export namespace HealthCheckerControllerCheckSupabase {
    export type RequestParams = {};
    export type RequestQuery = {};
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = {
      /** @example "ok" */
      status?: string;
      /** @example {"database":{"status":"up"}} */
      info?: Record<
        string,
        {
          status: string;
          [key: string]: any;
        }
      >;
      /** @example {} */
      error?: Record<
        string,
        {
          status: string;
          [key: string]: any;
        }
      >;
      /** @example {"database":{"status":"up"}} */
      details?: Record<
        string,
        {
          status: string;
          [key: string]: any;
        }
      >;
    };
  }

  /**
 * No description
 * @tags Health
 * @name HealthCheckerControllerCheckMonitoring
 * @request GET:/api/health/monitoring
 * @response `200` `{
  \** @example "ok" *\
    status?: string,
  \** @example {"database":{"status":"up"}} *\
    info?: Record<string,{
    status: string,
    [key: string]: any,

}>,
  \** @example {} *\
    error?: Record<string,{
    status: string,
    [key: string]: any,

}>,
  \** @example {"database":{"status":"up"}} *\
    details?: Record<string,{
    status: string,
    [key: string]: any,

}>,

}` The Health Check is successful
 * @response `503` `{
  \** @example "error" *\
    status?: string,
  \** @example {"database":{"status":"up"}} *\
    info?: Record<string,{
    status: string,
    [key: string]: any,

}>,
  \** @example {"redis":{"status":"down","message":"Could not connect"}} *\
    error?: Record<string,{
    status: string,
    [key: string]: any,

}>,
  \** @example {"database":{"status":"up"},"redis":{"status":"down","message":"Could not connect"}} *\
    details?: Record<string,{
    status: string,
    [key: string]: any,

}>,

}` The Health Check is not successful
 * @response `default` `object`
*/
  export namespace HealthCheckerControllerCheckMonitoring {
    export type RequestParams = {};
    export type RequestQuery = {};
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = {
      /** @example "ok" */
      status?: string;
      /** @example {"database":{"status":"up"}} */
      info?: Record<
        string,
        {
          status: string;
          [key: string]: any;
        }
      >;
      /** @example {} */
      error?: Record<
        string,
        {
          status: string;
          [key: string]: any;
        }
      >;
      /** @example {"database":{"status":"up"}} */
      details?: Record<
        string,
        {
          status: string;
          [key: string]: any;
        }
      >;
    };
  }

  /**
 * No description
 * @tags Health
 * @name HealthCheckerControllerCheckInstance
 * @request GET:/api/health/instance
 * @response `200` `{
  \** @example "ok" *\
    status?: string,
  \** @example {"database":{"status":"up"}} *\
    info?: Record<string,{
    status: string,
    [key: string]: any,

}>,
  \** @example {} *\
    error?: Record<string,{
    status: string,
    [key: string]: any,

}>,
  \** @example {"database":{"status":"up"}} *\
    details?: Record<string,{
    status: string,
    [key: string]: any,

}>,

}` The Health Check is successful
 * @response `503` `{
  \** @example "error" *\
    status?: string,
  \** @example {"database":{"status":"up"}} *\
    info?: Record<string,{
    status: string,
    [key: string]: any,

}>,
  \** @example {"redis":{"status":"down","message":"Could not connect"}} *\
    error?: Record<string,{
    status: string,
    [key: string]: any,

}>,
  \** @example {"database":{"status":"up"},"redis":{"status":"down","message":"Could not connect"}} *\
    details?: Record<string,{
    status: string,
    [key: string]: any,

}>,

}` The Health Check is not successful
 * @response `default` `object`
*/
  export namespace HealthCheckerControllerCheckInstance {
    export type RequestParams = {};
    export type RequestQuery = {};
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = {
      /** @example "ok" */
      status?: string;
      /** @example {"database":{"status":"up"}} */
      info?: Record<
        string,
        {
          status: string;
          [key: string]: any;
        }
      >;
      /** @example {} */
      error?: Record<
        string,
        {
          status: string;
          [key: string]: any;
        }
      >;
      /** @example {"database":{"status":"up"}} */
      details?: Record<
        string,
        {
          status: string;
          [key: string]: any;
        }
      >;
    };
  }
}

export namespace Health {
  /**
 * No description
 * @tags Health
 * @name HealthCheckerControllerCheck
 * @request GET:/health
 * @response `200` `{
  \** @example "ok" *\
    status?: string,
  \** @example {"database":{"status":"up"}} *\
    info?: Record<string,{
    status: string,
    [key: string]: any,

}>,
  \** @example {} *\
    error?: Record<string,{
    status: string,
    [key: string]: any,

}>,
  \** @example {"database":{"status":"up"}} *\
    details?: Record<string,{
    status: string,
    [key: string]: any,

}>,

}` The Health Check is successful
 * @response `503` `{
  \** @example "error" *\
    status?: string,
  \** @example {"database":{"status":"up"}} *\
    info?: Record<string,{
    status: string,
    [key: string]: any,

}>,
  \** @example {"redis":{"status":"down","message":"Could not connect"}} *\
    error?: Record<string,{
    status: string,
    [key: string]: any,

}>,
  \** @example {"database":{"status":"up"},"redis":{"status":"down","message":"Could not connect"}} *\
    details?: Record<string,{
    status: string,
    [key: string]: any,

}>,

}` The Health Check is not successful
 * @response `default` `object`
*/
  export namespace HealthCheckerControllerCheck {
    export type RequestParams = {};
    export type RequestQuery = {};
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = {
      /** @example "ok" */
      status?: string;
      /** @example {"database":{"status":"up"}} */
      info?: Record<
        string,
        {
          status: string;
          [key: string]: any;
        }
      >;
      /** @example {} */
      error?: Record<
        string,
        {
          status: string;
          [key: string]: any;
        }
      >;
      /** @example {"database":{"status":"up"}} */
      details?: Record<
        string,
        {
          status: string;
          [key: string]: any;
        }
      >;
    };
  }
}

/**
 * @title Hyperspace OS API
 * @version 0.0.1
 * @baseUrl /
 * @contact
 *
 * Hyperspace OS backend API
 */
export class HsService<SecurityDataType extends unknown> {
  http: HttpClient<SecurityDataType>;

  constructor(http: HttpClient<SecurityDataType>) {
    this.http = http;
  }

  /**
   * No description
   *
   * @tags App
   * @name AppControllerAppInfo
   * @request GET:/
   * @response `default` `object`
   */
  appControllerAppInfo = (params: RequestParams = {}) =>
    this.http.request<any, object>({
      path: `/`,
      method: "GET",
      ...params,
    });

  api = {
    /**
     * @description Open to every role. A user without one gets 403 `no_role_assigned`.
     *
     * @tags Users
     * @name GetMe
     * @summary Get the signed-in user and its role
     * @request GET:/api/v1/users/me
     * @secure
     * @response `200` `(MeDto)` 200
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403
     * @response `422` `(ResponseErrorDto)` Unprocessable Entity
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `MeDto`
     */
    getMe: (params: RequestParams = {}) =>
      this.http.request<MeDto, ResponseErrorDto | MeDto>({
        path: `/api/v1/users/me`,
        method: "GET",
        secure: true,
        format: "json",
        ...params,
      }),

    /**
 * @description Paginated list of locations. `q` filters by name.
 *
 * @tags Locations
 * @name ListLocations
 * @summary List locations
 * @request GET:/api/v1/locations
 * @secure
 * @response `200` `{
    results: Array<LocationDto>,
    meta: PageMetaDto,

}` 200
 * @response `401` `(ResponseErrorDto)` 401 Unauthorized
 * @response `403` `((ResponseErrorDto))` 403 403
 * @response `422` `(ResponseErrorDto)` Unprocessable Entity
 * @response `429` `(ResponseErrorDto)` Too Many Requests
 * @response `500` `(ResponseErrorDto)` Internal Server Error
 * @response `default` `void`
 */
    listLocations: (query: ListLocationsParams, params: RequestParams = {}) =>
      this.http.request<
        {
          results: Array<LocationDto>;
          meta: PageMetaDto;
        },
        ResponseErrorDto | void
      >({
        path: `/api/v1/locations`,
        method: "GET",
        query: query,
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * @description Opening hours, closed days, address and timezone are runtime configuration — they can be changed at any time via PATCH.
     *
     * @tags Locations
     * @name CreateLocation
     * @summary Create a location
     * @request POST:/api/v1/locations
     * @secure
     * @response `201` `(LocationDto)` 201
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `422` `(ResponseErrorDto)` Unprocessable Entity
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `LocationDto`
     */
    createLocation: (data: CreateLocationDto, params: RequestParams = {}) =>
      this.http.request<LocationDto, ResponseErrorDto | LocationDto>({
        path: `/api/v1/locations`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Locations
     * @name GetLocation
     * @summary Get a location
     * @request GET:/api/v1/locations/{id}
     * @secure
     * @response `200` `(LocationDto)` 200
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `404` `(ResponseErrorDto)` Not Found
     * @response `422` `(ResponseErrorDto)` Unprocessable Entity
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `LocationDto`
     */
    getLocation: (id: string, params: RequestParams = {}) =>
      this.http.request<LocationDto, ResponseErrorDto | LocationDto>({
        path: `/api/v1/locations/${id}`,
        method: "GET",
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Locations
     * @name UpdateLocation
     * @summary Update a location
     * @request PATCH:/api/v1/locations/{id}
     * @secure
     * @response `200` `(LocationDto)` 200
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `404` `(ResponseErrorDto)` Not Found
     * @response `422` `(ResponseErrorDto)` Unprocessable Entity
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `LocationDto`
     */
    updateLocation: (id: string, data: UpdateLocationDto, params: RequestParams = {}) =>
      this.http.request<LocationDto, ResponseErrorDto | LocationDto>({
        path: `/api/v1/locations/${id}`,
        method: "PATCH",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * @description The seller's details on invoices and the invoice defaults.
     *
     * @tags Business settings
     * @name GetBusinessSettings
     * @summary Get the business settings
     * @request GET:/api/v1/business-settings
     * @secure
     * @response `200` `(BusinessSettingsDto)` 200
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `422` `(ResponseErrorDto)` Unprocessable Entity
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `BusinessSettingsDto`
     */
    getBusinessSettings: (params: RequestParams = {}) =>
      this.http.request<BusinessSettingsDto, ResponseErrorDto | BusinessSettingsDto>({
        path: `/api/v1/business-settings`,
        method: "GET",
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * @description Only the fields sent are changed; null clears a seller detail.
     *
     * @tags Business settings
     * @name UpdateBusinessSettings
     * @summary Update the business settings
     * @request PATCH:/api/v1/business-settings
     * @secure
     * @response `200` `(BusinessSettingsDto)` 200
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `422` `(ResponseErrorDto)` Unprocessable Entity
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `BusinessSettingsDto`
     */
    updateBusinessSettings: (data: UpdateBusinessSettingsDto, params: RequestParams = {}) =>
      this.http.request<BusinessSettingsDto, ResponseErrorDto | BusinessSettingsDto>({
        path: `/api/v1/business-settings`,
        method: "PATCH",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
 * @description Paginated list. `q` fuzzy-matches name/email; `name` is exact-match. `status` is derived from membership/charge/opportunity data — never stored — and can be filtered on. `createdFrom` is inclusive, `createdTo` exclusive. Each row also carries `currentPlans` (its own and its members') and `memberCount`.
 *
 * @tags Companies
 * @name ListCompanies
 * @summary List companies
 * @request GET:/api/v1/companies
 * @secure
 * @response `200` `{
    results: Array<CompanyDto>,
    meta: PageMetaDto,

}` 200
 * @response `401` `(ResponseErrorDto)` 401 Unauthorized
 * @response `403` `((ResponseErrorDto))` 403 403
 * @response `422` `(ResponseErrorDto)` Unprocessable Entity
 * @response `429` `(ResponseErrorDto)` Too Many Requests
 * @response `500` `(ResponseErrorDto)` Internal Server Error
 * @response `default` `void`
 */
    listCompanies: (query: ListCompaniesParams, params: RequestParams = {}) =>
      this.http.request<
        {
          results: Array<CompanyDto>;
          meta: PageMetaDto;
        },
        ResponseErrorDto | void
      >({
        path: `/api/v1/companies`,
        method: "GET",
        query: query,
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * @description `status` is derived from membership/charge/opportunity data — never stored.
     *
     * @tags Companies
     * @name CreateCompany
     * @summary Create a company
     * @request POST:/api/v1/companies
     * @secure
     * @response `201` `(CompanyDto)` 201
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `422` `(ResponseErrorDto)` Unprocessable Entity
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `CompanyDto`
     */
    createCompany: (data: CreateCompanyDto, params: RequestParams = {}) =>
      this.http.request<CompanyDto, ResponseErrorDto | CompanyDto>({
        path: `/api/v1/companies`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * @description Counts by derived status plus companies with at least one member, plus an eight-week creation trend. Accepts the list filters (`name`, `q`, `createdFrom`, `createdTo`) without `status` and pagination.
     *
     * @tags Companies
     * @name CompanyStats
     * @summary Company statistics
     * @request GET:/api/v1/companies/stats
     * @secure
     * @response `200` `(CompanyStatsDto)` 200
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `422` `(ResponseErrorDto)` Unprocessable Entity
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `CompanyStatsDto`
     */
    companyStats: (query: CompanyStatsParams, params: RequestParams = {}) =>
      this.http.request<CompanyStatsDto, ResponseErrorDto | CompanyStatsDto>({
        path: `/api/v1/companies/stats`,
        method: "GET",
        query: query,
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * @description `status` is derived from membership/charge/opportunity data — never stored. `startDate: null` clears the date and with it the membership start-date floor.
     *
     * @tags Companies
     * @name UpdateCompany
     * @summary Update a company
     * @request PATCH:/api/v1/companies/{id}
     * @secure
     * @response `200` `(CompanyDto)` 200
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `404` `(ResponseErrorDto)` Not Found
     * @response `422` `(ResponseErrorDto)` Unprocessable Entity
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `CompanyDto`
     */
    updateCompany: (id: string, data: UpdateCompanyDto, params: RequestParams = {}) =>
      this.http.request<CompanyDto, ResponseErrorDto | CompanyDto>({
        path: `/api/v1/companies/${id}`,
        method: "PATCH",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * @description The company row plus one block per domain — members, memberships, bookings, credits, charges, invoices — each a count and its five most relevant rows. Memberships cover the whole roster (the company’s own plans plus seats held by its members, as `?forCompanyId=` lists them); every other block is the company’s own rows. Use the list endpoints for the full, paginated history.
     *
     * @tags Companies
     * @name GetCompany
     * @summary Get a company with its overview
     * @request GET:/api/v1/companies/{id}
     * @secure
     * @response `200` `(CompanyDetailsDto)` 200
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `404` `(ResponseErrorDto)` Not Found
     * @response `422` `(ResponseErrorDto)` Unprocessable Entity
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `CompanyDetailsDto`
     */
    getCompany: (id: string, params: RequestParams = {}) =>
      this.http.request<CompanyDetailsDto, ResponseErrorDto | CompanyDetailsDto>({
        path: `/api/v1/companies/${id}`,
        method: "GET",
        secure: true,
        format: "json",
        ...params,
      }),

    /**
 * @description Paginated list. `q` fuzzy-matches name/email/phone; `email` is exact-match; filter by `companyId` and creation time with `createdFrom`/`createdTo` (ISO instants, upper bound exclusive). The `status` field on each result is derived on read, never stored: a manual `statusOverride` pin (set via PUT /members/:id/status) wins, otherwise it derives from memberships, then day passes and one-off charges, then open opportunities; with none of them, `drop-in` at a drop-in company, otherwise `contact`. `status` can also be used as a filter — since it is derived rather than a column, matching candidates are resolved before paging, so `totalItems` is always the exact count of matches, never a post-page approximation.
 *
 * @tags Members
 * @name ListMembers
 * @summary List members
 * @request GET:/api/v1/members
 * @secure
 * @response `200` `{
    results: Array<MemberDto>,
    meta: PageMetaDto,

}` 200
 * @response `401` `(ResponseErrorDto)` 401 Unauthorized
 * @response `403` `((ResponseErrorDto))` 403 403
 * @response `422` `(ResponseErrorDto)` Unprocessable Entity
 * @response `429` `(ResponseErrorDto)` Too Many Requests
 * @response `500` `(ResponseErrorDto)` Internal Server Error
 * @response `default` `void`
 */
    listMembers: (query: ListMembersParams, params: RequestParams = {}) =>
      this.http.request<
        {
          results: Array<MemberDto>;
          meta: PageMetaDto;
        },
        ResponseErrorDto | void
      >({
        path: `/api/v1/members`,
        method: "GET",
        query: query,
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Members
     * @name CreateMember
     * @summary Create a member
     * @request POST:/api/v1/members
     * @secure
     * @response `201` `(MemberDto)` 201
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `404` `(ResponseErrorDto)` Not Found
     * @response `409` `(ResponseErrorDto)` Conflict
     * @response `422` `(ResponseErrorDto)` Unprocessable Entity Unprocessable Entity
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `MemberDto`
     */
    createMember: (data: CreateMemberDto, params: RequestParams = {}) =>
      this.http.request<MemberDto, ResponseErrorDto | MemberDto>({
        path: `/api/v1/members`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * @description Counts by derived status and employer, plus an eight-week creation trend. Accepts the list filters without pagination (`companyId`, `email`, `status`, `q`, and `createdFrom`/`createdTo` as ISO instants, upper bound exclusive) so the cards match the rows on screen.
     *
     * @tags Members
     * @name MemberStats
     * @summary Member statistics
     * @request GET:/api/v1/members/stats
     * @secure
     * @response `200` `(MemberStatsDto)` 200
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `422` `(ResponseErrorDto)` Unprocessable Entity
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `MemberStatsDto`
     */
    memberStats: (query: MemberStatsParams, params: RequestParams = {}) =>
      this.http.request<MemberStatsDto, ResponseErrorDto | MemberStatsDto>({
        path: `/api/v1/members/stats`,
        method: "GET",
        query: query,
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * @description Staff/admin may update all business fields except `companyId` — sending it is rejected with 422; moving a member is PUT /members/:id/company. A member-role caller may only update their own record, restricted to fullName, email and phone — any other field is rejected with 403. The user link is never updatable here.
     *
     * @tags Members
     * @name UpdateMember
     * @summary Update a member
     * @request PATCH:/api/v1/members/{id}
     * @secure
     * @response `200` `(MemberDto)` 200
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403 403
     * @response `404` `(ResponseErrorDto)` Not Found
     * @response `409` `(ResponseErrorDto)` Conflict
     * @response `422` `(ResponseErrorDto)` Unprocessable Entity Unprocessable Entity
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `MemberDto`
     */
    updateMember: (id: string, data: UpdateMemberDto, params: RequestParams = {}) =>
      this.http.request<MemberDto, ResponseErrorDto | MemberDto>({
        path: `/api/v1/members/${id}`,
        method: "PATCH",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * @description Staff and admins can fetch any member; a member-role caller can only fetch the member record linked to their account. The response is the member row plus one block per domain (memberships, bookings, check-ins, credits, charges, invoices), each a count and its five most relevant rows. Blocks list DIRECT holdings only — rows naming this member — never the employer company’s own; use the list endpoints with `memberId` for the full, paginated history.
     *
     * @tags Members
     * @name GetMember
     * @summary Get a member with their overview
     * @request GET:/api/v1/members/{id}
     * @secure
     * @response `200` `(MemberDetailsDto)` 200
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `(ResponseErrorDto)` 403 403 Forbidden
     * @response `404` `(ResponseErrorDto)` Not Found
     * @response `422` `(ResponseErrorDto)` Unprocessable Entity
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `MemberDetailsDto`
     */
    getMember: (id: string, params: RequestParams = {}) =>
      this.http.request<MemberDetailsDto, ResponseErrorDto | MemberDetailsDto>({
        path: `/api/v1/members/${id}`,
        method: "GET",
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * @description Manually pins the derived `status` to `former` or `contact`; a pinned status never auto-updates. Send `auto` to clear the pin and let the status derive from membership, charge and opportunity data again.
     *
     * @tags Members
     * @name UpdateMemberStatus
     * @summary Pin or clear a member lifecycle status
     * @request PUT:/api/v1/members/{id}/status
     * @secure
     * @response `200` `(MemberDto)` 200
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `404` `(ResponseErrorDto)` Not Found
     * @response `422` `(ResponseErrorDto)` Unprocessable Entity
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `MemberDto`
     */
    updateMemberStatus: (id: string, data: UpdateMemberStatusDto, params: RequestParams = {}) =>
      this.http.request<MemberDto, ResponseErrorDto | MemberDto>({
        path: `/api/v1/members/${id}/status`,
        method: "PUT",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * @description The only way to re-assign a member — `companyId` is not accepted by PATCH /members/:id, which rejects it with 422. Send `null` to detach the member into a solo member. A move that really changes the company clears `isBillingPerson`/`isContactPerson`: those roles are held within a company and are never carried across. Re-sending the current company is a no-op and keeps the flags.
     *
     * @tags Members
     * @name UpdateMemberCompany
     * @summary Move a member to another company
     * @request PUT:/api/v1/members/{id}/company
     * @secure
     * @response `200` `(MemberDto)` 200
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `404` `((ResponseErrorDto))` 404
     * @response `422` `(ResponseErrorDto)` Unprocessable Entity
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `MemberDto`
     */
    updateMemberCompany: (id: string, data: UpdateMemberCompanyDto, params: RequestParams = {}) =>
      this.http.request<MemberDto, ResponseErrorDto | MemberDto>({
        path: `/api/v1/members/${id}/company`,
        method: "PUT",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
 * @description Staff and members see active, non-hidden plans only; admins see everything and may filter by `status`; any caller may filter by `kind`. Benefits are embedded, and each plan reports its current `activeMemberships` count (active + pending). Prices are dinars (TND) HT; VAT as a percentage rate.
 *
 * @tags Plans
 * @name ListPlans
 * @summary List plans
 * @request GET:/api/v1/plans
 * @secure
 * @response `200` `{
    results: Array<PlanDto>,
    meta: PageMetaDto,

}` 200
 * @response `401` `(ResponseErrorDto)` 401 Unauthorized
 * @response `403` `((ResponseErrorDto))` 403 403
 * @response `422` `(ResponseErrorDto)` Unprocessable Entity
 * @response `429` `(ResponseErrorDto)` Too Many Requests
 * @response `500` `(ResponseErrorDto)` Internal Server Error
 * @response `default` `void`
 */
    listPlans: (query: ListPlansParams, params: RequestParams = {}) =>
      this.http.request<
        {
          results: Array<PlanDto>;
          meta: PageMetaDto;
        },
        ResponseErrorDto | void
      >({
        path: `/api/v1/plans`,
        method: "GET",
        query: query,
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * @description Plan and benefits are persisted in a single transaction. Credit benefits require amount + renewal; entitlements/amenities must not define them; resourceTypeId only scopes room_hour credits.
     *
     * @tags Plans
     * @name CreatePlan
     * @summary Create a plan with nested benefits
     * @request POST:/api/v1/plans
     * @secure
     * @response `201` `(PlanDto)` 201
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `409` `(ResponseErrorDto)` Conflict
     * @response `422` `(ResponseErrorDto)` Unprocessable Entity Unprocessable Entity
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `PlanDto`
     */
    createPlan: (data: CreatePlanDto, params: RequestParams = {}) =>
      this.http.request<PlanDto, ResponseErrorDto | PlanDto>({
        path: `/api/v1/plans`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Plans
     * @name GetPlan
     * @summary Get a plan
     * @request GET:/api/v1/plans/{id}
     * @secure
     * @response `200` `(PlanDto)` 200
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `404` `(ResponseErrorDto)` Not Found
     * @response `422` `(ResponseErrorDto)` Unprocessable Entity
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `PlanDto`
     */
    getPlan: (id: string, params: RequestParams = {}) =>
      this.http.request<PlanDto, ResponseErrorDto | PlanDto>({
        path: `/api/v1/plans/${id}`,
        method: "GET",
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * @description Changes the plan itself; its id stays. New terms are for new memberships: the existing ones keep the price, credits and extras of their snapshot, also at a renewal. Only rateDiscountIds counts at once for everyone on the plan. An archived plan is refused (409).
     *
     * @tags Plans
     * @name UpdatePlan
     * @summary Update a plan, sold or not
     * @request PATCH:/api/v1/plans/{id}
     * @secure
     * @response `200` `(PlanDto)` 200
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `404` `(ResponseErrorDto)` Not Found
     * @response `409` `(ResponseErrorDto)` Conflict Conflict
     * @response `422` `(ResponseErrorDto)` Unprocessable Entity
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `PlanDto`
     */
    updatePlan: (id: string, data: UpdatePlanDto, params: RequestParams = {}) =>
      this.http.request<PlanDto, ResponseErrorDto | PlanDto>({
        path: `/api/v1/plans/${id}`,
        method: "PATCH",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * @description Nobody new can get the plan, and no room offers it any more. Memberships on it go on and renew as before. The code is free for a new plan. POST /plans/:id/unarchive sells it again.
     *
     * @tags Plans
     * @name ArchivePlan
     * @summary Stop selling a plan
     * @request POST:/api/v1/plans/{id}/archive
     * @secure
     * @response `200` `(PlanDto)` 200
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `404` `(ResponseErrorDto)` Not Found
     * @response `409` `(ResponseErrorDto)` Conflict
     * @response `422` `(ResponseErrorDto)` Unprocessable Entity
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `PlanDto`
     */
    archivePlan: (id: string, params: RequestParams = {}) =>
      this.http.request<PlanDto, ResponseErrorDto | PlanDto>({
        path: `/api/v1/plans/${id}/archive`,
        method: "POST",
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * @description The same plan with its price, benefits, extras and discounts. Its code is null when another plan took it meanwhile. No room offers it until it is chosen there again.
     *
     * @tags Plans
     * @name UnarchivePlan
     * @summary Sell an archived plan again
     * @request POST:/api/v1/plans/{id}/unarchive
     * @secure
     * @response `200` `(PlanDto)` 200
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `404` `(ResponseErrorDto)` Not Found
     * @response `409` `(ResponseErrorDto)` Conflict
     * @response `422` `(ResponseErrorDto)` Unprocessable Entity
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `PlanDto`
     */
    unarchivePlan: (id: string, params: RequestParams = {}) =>
      this.http.request<PlanDto, ResponseErrorDto | PlanDto>({
        path: `/api/v1/plans/${id}/unarchive`,
        method: "POST",
        secure: true,
        format: "json",
        ...params,
      }),

    /**
 * @description Sales groupings behind the website service sections (coworking, private offices, domiciliation, …), in display order. Defaults are shipped by migrations (isDefault); staff-created categories extend the vocabulary without code changes. `plansOnSale` names the active plans of each; only admins see the hidden ones.
 *
 * @tags Plan Categories
 * @name ListPlanCategories
 * @summary List plan categories
 * @request GET:/api/v1/plan-categories
 * @secure
 * @response `200` `{
    results: Array<PlanCategoryListItemDto>,
    meta: PageMetaDto,

}` 200
 * @response `401` `(ResponseErrorDto)` 401 Unauthorized
 * @response `403` `((ResponseErrorDto))` 403 403
 * @response `422` `(ResponseErrorDto)` Unprocessable Entity
 * @response `429` `(ResponseErrorDto)` Too Many Requests
 * @response `500` `(ResponseErrorDto)` Internal Server Error
 * @response `default` `void`
 */
    listPlanCategories: (query: ListPlanCategoriesParams, params: RequestParams = {}) =>
      this.http.request<
        {
          results: Array<PlanCategoryListItemDto>;
          meta: PageMetaDto;
        },
        ResponseErrorDto | void
      >({
        path: `/api/v1/plan-categories`,
        method: "GET",
        query: query,
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Plan Categories
     * @name CreatePlanCategory
     * @summary Create a plan category
     * @request POST:/api/v1/plan-categories
     * @secure
     * @response `201` `(PlanCategoryDto)` 201
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `409` `(ResponseErrorDto)` Conflict
     * @response `422` `(ResponseErrorDto)` Unprocessable Entity
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `PlanCategoryDto`
     */
    createPlanCategory: (data: CreatePlanCategoryDto, params: RequestParams = {}) =>
      this.http.request<PlanCategoryDto, ResponseErrorDto | PlanCategoryDto>({
        path: `/api/v1/plan-categories`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Plan Categories
     * @name GetPlanCategory
     * @summary Get a plan category
     * @request GET:/api/v1/plan-categories/{id}
     * @secure
     * @response `200` `(PlanCategoryDto)` 200
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `404` `(ResponseErrorDto)` Not Found
     * @response `422` `(ResponseErrorDto)` Unprocessable Entity
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `PlanCategoryDto`
     */
    getPlanCategory: (id: string, params: RequestParams = {}) =>
      this.http.request<PlanCategoryDto, ResponseErrorDto | PlanCategoryDto>({
        path: `/api/v1/plan-categories/${id}`,
        method: "GET",
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Plan Categories
     * @name UpdatePlanCategory
     * @summary Update a plan category
     * @request PATCH:/api/v1/plan-categories/{id}
     * @secure
     * @response `200` `(PlanCategoryDto)` 200
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `404` `(ResponseErrorDto)` Not Found
     * @response `409` `(ResponseErrorDto)` Conflict
     * @response `422` `(ResponseErrorDto)` Unprocessable Entity
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `PlanCategoryDto`
     */
    updatePlanCategory: (id: string, data: UpdatePlanCategoryDto, params: RequestParams = {}) =>
      this.http.request<PlanCategoryDto, ResponseErrorDto | PlanCategoryDto>({
        path: `/api/v1/plan-categories/${id}`,
        method: "PATCH",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
 * No description
 *
 * @tags Resource Types
 * @name ListResourceTypes
 * @summary List resource types
 * @request GET:/api/v1/resource-types
 * @secure
 * @response `200` `{
    results: Array<ResourceTypeDto>,
    meta: PageMetaDto,

}` 200
 * @response `401` `(ResponseErrorDto)` 401 Unauthorized
 * @response `403` `((ResponseErrorDto))` 403 403
 * @response `422` `(ResponseErrorDto)` Unprocessable Entity
 * @response `429` `(ResponseErrorDto)` Too Many Requests
 * @response `500` `(ResponseErrorDto)` Internal Server Error
 * @response `default` `void`
 */
    listResourceTypes: (query: ListResourceTypesParams, params: RequestParams = {}) =>
      this.http.request<
        {
          results: Array<ResourceTypeDto>;
          meta: PageMetaDto;
        },
        ResponseErrorDto | void
      >({
        path: `/api/v1/resource-types`,
        method: "GET",
        query: query,
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Resource Types
     * @name CreateResourceType
     * @summary Create a resource type
     * @request POST:/api/v1/resource-types
     * @secure
     * @response `201` `(ResourceTypeDto)` 201
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `409` `(ResponseErrorDto)` Conflict
     * @response `422` `(ResponseErrorDto)` Unprocessable Entity Unprocessable Entity
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `ResourceTypeDto`
     */
    createResourceType: (data: CreateResourceTypeDto, params: RequestParams = {}) =>
      this.http.request<ResourceTypeDto, ResponseErrorDto | ResourceTypeDto>({
        path: `/api/v1/resource-types`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Resource Types
     * @name GetResourceType
     * @summary Get a resource type
     * @request GET:/api/v1/resource-types/{id}
     * @secure
     * @response `200` `(ResourceTypeDto)` 200
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `404` `(ResponseErrorDto)` Not Found
     * @response `422` `(ResponseErrorDto)` Unprocessable Entity
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `ResourceTypeDto`
     */
    getResourceType: (id: string, params: RequestParams = {}) =>
      this.http.request<ResourceTypeDto, ResponseErrorDto | ResourceTypeDto>({
        path: `/api/v1/resource-types/${id}`,
        method: "GET",
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Resource Types
     * @name UpdateResourceType
     * @summary Update a resource type
     * @request PATCH:/api/v1/resource-types/{id}
     * @secure
     * @response `200` `(ResourceTypeDto)` 200
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `404` `(ResponseErrorDto)` Not Found
     * @response `409` `(ResponseErrorDto)` Conflict
     * @response `422` `(ResponseErrorDto)` Unprocessable Entity Unprocessable Entity
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `ResourceTypeDto`
     */
    updateResourceType: (id: string, data: UpdateResourceTypeDto, params: RequestParams = {}) =>
      this.http.request<ResourceTypeDto, ResponseErrorDto | ResourceTypeDto>({
        path: `/api/v1/resource-types/${id}`,
        method: "PATCH",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
 * @description Staff and admins see all resources; members see only non-hidden ones. Filter by locationId / resourceTypeId; `q` matches the name. `status` keeps only resources whose derived status matches (computed over the full result set, then paginated).
 *
 * @tags Resources
 * @name ListResources
 * @summary List resources
 * @request GET:/api/v1/resources
 * @secure
 * @response `200` `{
    results: Array<ResourceDto>,
    meta: PageMetaDto,

}` 200
 * @response `401` `(ResponseErrorDto)` 401 Unauthorized
 * @response `403` `((ResponseErrorDto))` 403 403
 * @response `422` `(ResponseErrorDto)` Unprocessable Entity
 * @response `429` `(ResponseErrorDto)` Too Many Requests
 * @response `500` `(ResponseErrorDto)` Internal Server Error
 * @response `default` `void`
 */
    listResources: (query: ListResourcesParams, params: RequestParams = {}) =>
      this.http.request<
        {
          results: Array<ResourceDto>;
          meta: PageMetaDto;
        },
        ResponseErrorDto | void
      >({
        path: `/api/v1/resources`,
        method: "GET",
        query: query,
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * @description Capacity, booking windows, durations and cancellation policy are runtime configuration, editable at any time via PATCH.
     *
     * @tags Resources
     * @name CreateResource
     * @summary Create a resource
     * @request POST:/api/v1/resources
     * @secure
     * @response `201` `(ResourceDto)` 201
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `404` `(ResponseErrorDto)` Not Found
     * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `ResourceDto`
     */
    createResource: (data: CreateResourceDto, params: RequestParams = {}) =>
      this.http.request<ResourceDto, ResponseErrorDto | ResourceDto>({
        path: `/api/v1/resources`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * @description Takes the filters of the list, except `status`, and shows members the same ones as the list. Keys: every derived status. `byType` has the same counts for each room type.
     *
     * @tags Resources
     * @name ResourceCounts
     * @summary How many resources each tab holds
     * @request GET:/api/v1/resources/counts
     * @secure
     * @response `200` `(ResourceCountsDto)` 200
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `422` `(ResponseErrorDto)` Unprocessable Entity
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `ResourceCountsDto`
     */
    resourceCounts: (query: ResourceCountsParams, params: RequestParams = {}) =>
      this.http.request<ResourceCountsDto, ResponseErrorDto | ResourceCountsDto>({
        path: `/api/v1/resources/counts`,
        method: "GET",
        query: query,
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Resources
     * @name GetResource
     * @summary Get a resource
     * @request GET:/api/v1/resources/{id}
     * @secure
     * @response `200` `(ResourceDto)` 200
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `404` `(ResponseErrorDto)` Not Found
     * @response `422` `(ResponseErrorDto)` Unprocessable Entity
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `ResourceDto`
     */
    getResource: (id: string, params: RequestParams = {}) =>
      this.http.request<ResourceDto, ResponseErrorDto | ResourceDto>({
        path: `/api/v1/resources/${id}`,
        method: "GET",
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Resources
     * @name UpdateResource
     * @summary Update a resource
     * @request PATCH:/api/v1/resources/{id}
     * @secure
     * @response `200` `(ResourceDto)` 200
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `404` `(ResponseErrorDto)` Not Found
     * @response `409` `(ResponseErrorDto)` Conflict
     * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `ResourceDto`
     */
    updateResource: (id: string, data: UpdateResourceDto, params: RequestParams = {}) =>
      this.http.request<ResourceDto, ResponseErrorDto | ResourceDto>({
        path: `/api/v1/resources/${id}`,
        method: "PATCH",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * @description OfficeRnD-style derived occupancy. `status` reflects the parent chain and, for parents, the children; `ownStatus` derives from the resource's own availability window and assignments only.
     *
     * @tags Resources
     * @name GetResourceStatus
     * @summary Get a resource status
     * @request GET:/api/v1/resources/{id}/status
     * @secure
     * @response `200` `(ResourceStatusDto)` 200
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `404` `(ResponseErrorDto)` Not Found
     * @response `422` `(ResponseErrorDto)` Unprocessable Entity
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `ResourceStatusDto`
     */
    getResourceStatus: (id: string, params: RequestParams = {}) =>
      this.http.request<ResourceStatusDto, ResponseErrorDto | ResourceStatusDto>({
        path: `/api/v1/resources/${id}/status`,
        method: "GET",
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * @description Stores the image in the public resource-images bucket and sets imageUrl; a previous image is replaced. jpg/jpeg/png only. @FileUpload documents the 413/415 responses.
     *
     * @tags Resources
     * @name UploadResourceImage
     * @summary Upload a resource's catalog photo
     * @request PUT:/api/v1/resources/{id}/image
     * @secure
     * @response `200` `(ResourceDto)` 200
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `404` `(ResponseErrorDto)` Not Found
     * @response `413` `(ResponseErrorDto)` Payload Too Large
     * @response `415` `(ResponseErrorDto)` Unsupported Media Type
     * @response `422` `(ResponseErrorDto)` Unprocessable Entity Unprocessable Entity
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `ResourceDto`
     */
    uploadResourceImage: (id: string, data: FileDto, params: RequestParams = {}) =>
      this.http.request<ResourceDto, ResponseErrorDto | ResourceDto>({
        path: `/api/v1/resources/${id}/image`,
        method: "PUT",
        body: data,
        secure: true,
        type: ContentType.FormData,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Resources
     * @name DeleteResourceImage
     * @summary Remove a resource's catalog photo
     * @request DELETE:/api/v1/resources/{id}/image
     * @secure
     * @response `200` `(ResourceDto)` 200
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `404` `(ResponseErrorDto)` Not Found
     * @response `422` `(ResponseErrorDto)` Unprocessable Entity
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `ResourceDto`
     */
    deleteResourceImage: (id: string, params: RequestParams = {}) =>
      this.http.request<ResourceDto, ResponseErrorDto | ResourceDto>({
        path: `/api/v1/resources/${id}/image`,
        method: "DELETE",
        secure: true,
        format: "json",
        ...params,
      }),

    /**
 * @description Rates are standalone, shareable, single-price objects typed by resource type; resources attach a set of them via `rateIds` (one per interval/weekend slot). Prices are dinars (TND) HT; VAT as a percentage rate. Filter by resourceTypeId; `q` matches the name.
 *
 * @tags Resource Rates
 * @name ListResourceRates
 * @summary List resource rates
 * @request GET:/api/v1/resource-rates
 * @secure
 * @response `200` `{
    results: Array<ResourceRateDto>,
    meta: PageMetaDto,

}` 200
 * @response `401` `(ResponseErrorDto)` 401 Unauthorized
 * @response `403` `((ResponseErrorDto))` 403 403
 * @response `422` `(ResponseErrorDto)` Unprocessable Entity
 * @response `429` `(ResponseErrorDto)` Too Many Requests
 * @response `500` `(ResponseErrorDto)` Internal Server Error
 * @response `default` `void`
 */
    listResourceRates: (query: ListResourceRatesParams, params: RequestParams = {}) =>
      this.http.request<
        {
          results: Array<ResourceRateDto>;
          meta: PageMetaDto;
        },
        ResponseErrorDto | void
      >({
        path: `/api/v1/resource-rates`,
        method: "GET",
        query: query,
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * @description Creates a standalone single-price rate for one resource type; attach it to resources via their `rateIds`. Intervals must fit the type's booking mode (hourly → once/hour/half_day/day, daily → once/day/week/month); weekend variants exist only for hour/half_day/day.
     *
     * @tags Resource Rates
     * @name CreateResourceRate
     * @summary Create a resource rate
     * @request POST:/api/v1/resource-rates
     * @secure
     * @response `201` `(ResourceRateDto)` 201
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `404` `(ResponseErrorDto)` Not Found
     * @response `409` `(ResponseErrorDto)` Conflict
     * @response `422` `(ResponseErrorDto)` Unprocessable Entity Unprocessable Entity
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `ResourceRateDto`
     */
    createResourceRate: (data: CreateResourceRateDto, params: RequestParams = {}) =>
      this.http.request<ResourceRateDto, ResponseErrorDto | ResourceRateDto>({
        path: `/api/v1/resource-rates`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Resource Rates
     * @name GetResourceRate
     * @summary Get a resource rate
     * @request GET:/api/v1/resource-rates/{id}
     * @secure
     * @response `200` `(ResourceRateDto)` 200
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `404` `(ResponseErrorDto)` Not Found
     * @response `422` `(ResponseErrorDto)` Unprocessable Entity
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `ResourceRateDto`
     */
    getResourceRate: (id: string, params: RequestParams = {}) =>
      this.http.request<ResourceRateDto, ResponseErrorDto | ResourceRateDto>({
        path: `/api/v1/resource-rates/${id}`,
        method: "GET",
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Resource Rates
     * @name UpdateResourceRate
     * @summary Update a resource rate (type/interval/weekend are immutable)
     * @request PATCH:/api/v1/resource-rates/{id}
     * @secure
     * @response `200` `(ResourceRateDto)` 200
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `404` `(ResponseErrorDto)` Not Found
     * @response `409` `(ResponseErrorDto)` Conflict
     * @response `422` `(ResponseErrorDto)` Unprocessable Entity
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `ResourceRateDto`
     */
    updateResourceRate: (id: string, data: UpdateResourceRateDto, params: RequestParams = {}) =>
      this.http.request<ResourceRateDto, ResponseErrorDto | ResourceRateDto>({
        path: `/api/v1/resource-rates/${id}`,
        method: "PATCH",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
 * No description
 *
 * @tags Amenities
 * @name ListAmenities
 * @summary List amenities
 * @request GET:/api/v1/amenities
 * @secure
 * @response `200` `{
    results: Array<AmenityDto>,
    meta: PageMetaDto,

}` 200
 * @response `401` `(ResponseErrorDto)` 401 Unauthorized
 * @response `403` `((ResponseErrorDto))` 403 403
 * @response `422` `(ResponseErrorDto)` Unprocessable Entity
 * @response `429` `(ResponseErrorDto)` Too Many Requests
 * @response `500` `(ResponseErrorDto)` Internal Server Error
 * @response `default` `void`
 */
    listAmenities: (query: ListAmenitiesParams, params: RequestParams = {}) =>
      this.http.request<
        {
          results: Array<AmenityDto>;
          meta: PageMetaDto;
        },
        ResponseErrorDto | void
      >({
        path: `/api/v1/amenities`,
        method: "GET",
        query: query,
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Amenities
     * @name CreateAmenity
     * @summary Create an amenity
     * @request POST:/api/v1/amenities
     * @secure
     * @response `201` `(AmenityDto)` 201
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `409` `(ResponseErrorDto)` Conflict
     * @response `422` `(ResponseErrorDto)` Unprocessable Entity
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `AmenityDto`
     */
    createAmenity: (data: CreateAmenityDto, params: RequestParams = {}) =>
      this.http.request<AmenityDto, ResponseErrorDto | AmenityDto>({
        path: `/api/v1/amenities`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Amenities
     * @name GetAmenity
     * @summary Get an amenity
     * @request GET:/api/v1/amenities/{id}
     * @secure
     * @response `200` `(AmenityDto)` 200
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `404` `(ResponseErrorDto)` Not Found
     * @response `422` `(ResponseErrorDto)` Unprocessable Entity
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `AmenityDto`
     */
    getAmenity: (id: string, params: RequestParams = {}) =>
      this.http.request<AmenityDto, ResponseErrorDto | AmenityDto>({
        path: `/api/v1/amenities/${id}`,
        method: "GET",
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Amenities
     * @name UpdateAmenity
     * @summary Update an amenity
     * @request PATCH:/api/v1/amenities/{id}
     * @secure
     * @response `200` `(AmenityDto)` 200
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `404` `(ResponseErrorDto)` Not Found
     * @response `422` `(ResponseErrorDto)` Unprocessable Entity
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `AmenityDto`
     */
    updateAmenity: (id: string, data: UpdateAmenityDto, params: RequestParams = {}) =>
      this.http.request<AmenityDto, ResponseErrorDto | AmenityDto>({
        path: `/api/v1/amenities/${id}`,
        method: "PATCH",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
 * @description Priced add-ons (lockers, parking, catering) attached to plans (per cycle) or resource rates (per booking). Prices are dinars (TND) HT; VAT as a percentage rate.
 *
 * @tags Extras
 * @name ListExtras
 * @summary List extras
 * @request GET:/api/v1/extras
 * @secure
 * @response `200` `{
    results: Array<ExtraDto>,
    meta: PageMetaDto,

}` 200
 * @response `401` `(ResponseErrorDto)` 401 Unauthorized
 * @response `403` `((ResponseErrorDto))` 403 403
 * @response `422` `(ResponseErrorDto)` Unprocessable Entity
 * @response `429` `(ResponseErrorDto)` Too Many Requests
 * @response `500` `(ResponseErrorDto)` Internal Server Error
 * @response `default` `void`
 */
    listExtras: (query: ListExtrasParams, params: RequestParams = {}) =>
      this.http.request<
        {
          results: Array<ExtraDto>;
          meta: PageMetaDto;
        },
        ResponseErrorDto | void
      >({
        path: `/api/v1/extras`,
        method: "GET",
        query: query,
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Extras
     * @name CreateExtra
     * @summary Create an extra
     * @request POST:/api/v1/extras
     * @secure
     * @response `201` `(ExtraDto)` 201
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `422` `(ResponseErrorDto)` Unprocessable Entity
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `ExtraDto`
     */
    createExtra: (data: CreateExtraDto, params: RequestParams = {}) =>
      this.http.request<ExtraDto, ResponseErrorDto | ExtraDto>({
        path: `/api/v1/extras`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Extras
     * @name GetExtra
     * @summary Get an extra
     * @request GET:/api/v1/extras/{id}
     * @secure
     * @response `200` `(ExtraDto)` 200
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `404` `(ResponseErrorDto)` Not Found
     * @response `422` `(ResponseErrorDto)` Unprocessable Entity
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `ExtraDto`
     */
    getExtra: (id: string, params: RequestParams = {}) =>
      this.http.request<ExtraDto, ResponseErrorDto | ExtraDto>({
        path: `/api/v1/extras/${id}`,
        method: "GET",
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Extras
     * @name UpdateExtra
     * @summary Update an extra
     * @request PATCH:/api/v1/extras/{id}
     * @secure
     * @response `200` `(ExtraDto)` 200
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `404` `(ResponseErrorDto)` Not Found
     * @response `422` `(ResponseErrorDto)` Unprocessable Entity
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `ExtraDto`
     */
    updateExtra: (id: string, data: UpdateExtraDto, params: RequestParams = {}) =>
      this.http.request<ExtraDto, ResponseErrorDto | ExtraDto>({
        path: `/api/v1/extras/${id}`,
        method: "PATCH",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
 * @description Plan discounts (per membership) and resource-rate discounts (granted by plans and/or claimed by code at booking confirm). Either kind may target every plan/rate via appliesToAll and carry a validity window. Filter by kind, status or code fragment.
 *
 * @tags Discounts
 * @name ListDiscounts
 * @summary List discounts
 * @request GET:/api/v1/discounts
 * @secure
 * @response `200` `{
    results: Array<DiscountDto>,
    meta: PageMetaDto,

}` 200
 * @response `401` `(ResponseErrorDto)` 401 Unauthorized
 * @response `403` `((ResponseErrorDto))` 403 403
 * @response `422` `(ResponseErrorDto)` Unprocessable Entity
 * @response `429` `(ResponseErrorDto)` Too Many Requests
 * @response `500` `(ResponseErrorDto)` Internal Server Error
 * @response `default` `void`
 */
    listDiscounts: (query: ListDiscountsParams, params: RequestParams = {}) =>
      this.http.request<
        {
          results: Array<DiscountDto>;
          meta: PageMetaDto;
        },
        ResponseErrorDto | void
      >({
        path: `/api/v1/discounts`,
        method: "GET",
        query: query,
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Discounts
     * @name CreateDiscount
     * @summary Create a discount
     * @request POST:/api/v1/discounts
     * @secure
     * @response `201` `(DiscountDto)` 201
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `404` `((ResponseErrorDto))` 404
     * @response `409` `(ResponseErrorDto)` Conflict
     * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `DiscountDto`
     */
    createDiscount: (data: CreateDiscountDto, params: RequestParams = {}) =>
      this.http.request<DiscountDto, ResponseErrorDto | DiscountDto>({
        path: `/api/v1/discounts`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Discounts
     * @name GetDiscount
     * @summary Get a discount
     * @request GET:/api/v1/discounts/{id}
     * @secure
     * @response `200` `(DiscountDto)` 200
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `404` `(ResponseErrorDto)` Not Found
     * @response `422` `(ResponseErrorDto)` Unprocessable Entity
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `DiscountDto`
     */
    getDiscount: (id: string, params: RequestParams = {}) =>
      this.http.request<DiscountDto, ResponseErrorDto | DiscountDto>({
        path: `/api/v1/discounts/${id}`,
        method: "GET",
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * @description kind is immutable. Changes never touch existing membership snapshots or charge rows.
     *
     * @tags Discounts
     * @name UpdateDiscount
     * @summary Update a discount
     * @request PATCH:/api/v1/discounts/{id}
     * @secure
     * @response `200` `(DiscountDto)` 200
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `404` `((ResponseErrorDto))` 404
     * @response `409` `((ResponseErrorDto))` 409
     * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `DiscountDto`
     */
    updateDiscount: (id: string, data: UpdateDiscountDto, params: RequestParams = {}) =>
      this.http.request<DiscountDto, ResponseErrorDto | DiscountDto>({
        path: `/api/v1/discounts/${id}`,
        method: "PATCH",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * @description Stops new assignments; existing snapshots and charges keep their values. Archiving is one-way: an archived discount can neither be archived again nor edited, and its code is free for a new discount.
     *
     * @tags Discounts
     * @name ArchiveDiscount
     * @summary Archive a discount
     * @request POST:/api/v1/discounts/{id}/archive
     * @secure
     * @response `200` `(DiscountDto)` 200
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `404` `(ResponseErrorDto)` Not Found
     * @response `409` `(ResponseErrorDto)` Conflict
     * @response `422` `(ResponseErrorDto)` Unprocessable Entity
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `DiscountDto`
     */
    archiveDiscount: (id: string, params: RequestParams = {}) =>
      this.http.request<DiscountDto, ResponseErrorDto | DiscountDto>({
        path: `/api/v1/discounts/${id}/archive`,
        method: "POST",
        secure: true,
        format: "json",
        ...params,
      }),

    /**
 * @description Filters by state and by the person it was given to. `q` looks in the code as typed, in the names and in the code of the discount.
 *
 * @tags Vouchers
 * @name ListVouchers
 * @summary List vouchers, newest first
 * @request GET:/api/v1/vouchers
 * @secure
 * @response `200` `{
    results: Array<VoucherDto>,
    meta: PageMetaDto,

}` 200
 * @response `401` `(ResponseErrorDto)` 401 Unauthorized
 * @response `403` `((ResponseErrorDto))` 403 403
 * @response `422` `(ResponseErrorDto)` Unprocessable Entity
 * @response `429` `(ResponseErrorDto)` Too Many Requests
 * @response `500` `(ResponseErrorDto)` Internal Server Error
 * @response `default` `void`
 */
    listVouchers: (query: ListVouchersParams, params: RequestParams = {}) =>
      this.http.request<
        {
          results: Array<VoucherDto>;
          meta: PageMetaDto;
        },
        ResponseErrorDto | void
      >({
        path: `/api/v1/vouchers`,
        method: "GET",
        query: query,
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * @description Each one gives the discount one time. The terms are copied: a later edit or archive of the discount does not change the voucher.
     *
     * @tags Vouchers
     * @name CreateVouchers
     * @summary Make vouchers
     * @request POST:/api/v1/vouchers
     * @secure
     * @response `201` `Array<VoucherDto>` 201
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `404` `((ResponseErrorDto))` 404
     * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `Array<VoucherDto>`
     */
    createVouchers: (data: CreateVouchersDto, params: RequestParams = {}) =>
      this.http.request<Array<VoucherDto>, ResponseErrorDto | Array<VoucherDto>>({
        path: `/api/v1/vouchers`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * @description The code stops working, for good. An open or expired voucher can be cancelled, a used one cannot.
     *
     * @tags Vouchers
     * @name CancelVoucher
     * @summary Cancel a voucher
     * @request POST:/api/v1/vouchers/{id}/cancel
     * @secure
     * @response `200` `(VoucherDto)` 200
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `404` `(ResponseErrorDto)` Not Found
     * @response `409` `((ResponseErrorDto))` 409
     * @response `422` `(ResponseErrorDto)` Unprocessable Entity
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `VoucherDto`
     */
    cancelVoucher: (id: string, params: RequestParams = {}) =>
      this.http.request<VoucherDto, ResponseErrorDto | VoucherDto>({
        path: `/api/v1/vouchers/${id}/cancel`,
        method: "POST",
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * @description A discount, a voucher or nothing, and if it can be used today. Always 200, and it never uses the voucher. A live discount goes before an archived one with the same code.
     *
     * @tags Discounts
     * @name LookUpDiscountCode
     * @summary Say what a typed code is
     * @request GET:/api/v1/discount-codes/{code}
     * @secure
     * @response `200` `(DiscountCodeDto)` 200
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `422` `(ResponseErrorDto)` Unprocessable Entity
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `DiscountCodeDto`
     */
    lookUpDiscountCode: (code: string, params: RequestParams = {}) =>
      this.http.request<DiscountCodeDto, ResponseErrorDto | DiscountCodeDto>({
        path: `/api/v1/discount-codes/${code}`,
        method: "GET",
        secure: true,
        format: "json",
        ...params,
      }),

    /**
 * @description Staff/admin billing screen. Filter by customer, kind and `uninvoiced=true` (what the next invoice would pick up, so without the lines of a membership bill that adds up to 0); `q` matches the description and the customer name.
 *
 * @tags Billing
 * @name ListCharges
 * @summary List charges
 * @request GET:/api/v1/charges
 * @secure
 * @response `200` `{
    results: Array<ChargeDto>,
    meta: PageMetaDto,

}` 200
 * @response `401` `(ResponseErrorDto)` 401 Unauthorized
 * @response `403` `((ResponseErrorDto))` 403 403
 * @response `422` `(ResponseErrorDto)` Unprocessable Entity
 * @response `429` `(ResponseErrorDto)` Too Many Requests
 * @response `500` `(ResponseErrorDto)` Internal Server Error
 * @response `default` `void`
 */
    listCharges: (query: ListChargesParams, params: RequestParams = {}) =>
      this.http.request<
        {
          results: Array<ChargeDto>;
          meta: PageMetaDto;
        },
        ResponseErrorDto | void
      >({
        path: `/api/v1/charges`,
        method: "GET",
        query: query,
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * @description plan_fee and booking charges are flow-generated and cannot be created here. Negative amounts are credit-note lines. Kind `deposit` is only for giving a deposit back: its amount must be negative, and revenue does not change. A membership’s deposit is given back with `POST /memberships/:id/deposit-return`, which keeps the right VAT rate and never exceeds what is held. Passing `planId` derives amountHt/description/vatRate/accountingCode from a one-off catalog plan (any may still be overridden) — OfficeRnD’s "add a fee from a plan".
     *
     * @tags Billing
     * @name CreateCharge
     * @summary Create a manual charge (one_off / store / deposit given back)
     * @request POST:/api/v1/charges
     * @secure
     * @response `201` `(ChargeDto)` 201
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `ChargeDto`
     */
    createCharge: (data: CreateChargeDto, params: RequestParams = {}) =>
      this.http.request<ChargeDto, ResponseErrorDto | ChargeDto>({
        path: `/api/v1/charges`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * @description Takes the filters of the list, except `uninvoiced`, which is the one key. No amounts.
     *
     * @tags Billing
     * @name ChargeCounts
     * @summary How many charges each tab holds
     * @request GET:/api/v1/charges/counts
     * @secure
     * @response `200` `(ListCountsDto)` 200
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `422` `(ResponseErrorDto)` Unprocessable Entity
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `ListCountsDto`
     */
    chargeCounts: (query: ChargeCountsParams, params: RequestParams = {}) =>
      this.http.request<ListCountsDto, ResponseErrorDto | ListCountsDto>({
        path: `/api/v1/charges/counts`,
        method: "GET",
        query: query,
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * @description Covers the charges `GET /charges?uninvoiced=true` lists.
     *
     * @tags Billing
     * @name ChargeStats
     * @summary Charges ready to invoice (admin only)
     * @request GET:/api/v1/charges/stats
     * @secure
     * @response `200` `(ChargeStatsDto)` 200
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `422` `(ResponseErrorDto)` Unprocessable Entity
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `ChargeStatsDto`
     */
    chargeStats: (params: RequestParams = {}) =>
      this.http.request<ChargeStatsDto, ResponseErrorDto | ChargeStatsDto>({
        path: `/api/v1/charges/stats`,
        method: "GET",
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * @description Only while it is on no document or on a draft, which gets new totals. `ChargeDto.editable` says which charges these are.
     *
     * @tags Billing
     * @name UpdateCharge
     * @summary Change a charge added by hand
     * @request PATCH:/api/v1/charges/{id}
     * @secure
     * @response `200` `(ChargeDto)` 200
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `404` `(ResponseErrorDto)` Not Found
     * @response `409` `((ResponseErrorDto))` 409
     * @response `422` `(ResponseErrorDto)` Unprocessable Entity
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `ChargeDto`
     */
    updateCharge: (id: string, data: UpdateChargeDto, params: RequestParams = {}) =>
      this.http.request<ChargeDto, ResponseErrorDto | ChargeDto>({
        path: `/api/v1/charges/${id}`,
        method: "PATCH",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * @description For good, under the same rules as a change. A draft that loses its last line stays, but cannot be issued.
     *
     * @tags Billing
     * @name DeleteCharge
     * @summary Remove a charge added by hand
     * @request DELETE:/api/v1/charges/{id}
     * @secure
     * @response `204` `void` 204
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `404` `(ResponseErrorDto)` Not Found
     * @response `409` `((ResponseErrorDto))` 409
     * @response `422` `(ResponseErrorDto)` Unprocessable Entity
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `void`
     */
    deleteCharge: (id: string, params: RequestParams = {}) =>
      this.http.request<void, ResponseErrorDto | void>({
        path: `/api/v1/charges/${id}`,
        method: "DELETE",
        secure: true,
        ...params,
      }),

    /**
 * @description Invoices and tickets; `kind` keeps one of them. Staff/admin see all (filters status/customer); member-role callers see their own and their employer company's invoices. `overdue=true` keeps unpaid invoices past their due date, longest overdue first; `issuedFrom` and `issuedTo` bound the day of issue, both included, and leave drafts out; `q` matches the number and the customer name. Each result embeds its frozen charge lines and payment progress.
 *
 * @tags Billing
 * @name ListInvoices
 * @summary List invoices
 * @request GET:/api/v1/invoices
 * @secure
 * @response `200` `{
    results: Array<InvoiceDto>,
    meta: PageMetaDto,

}` 200
 * @response `401` `(ResponseErrorDto)` 401 Unauthorized
 * @response `403` `((ResponseErrorDto))` 403 403
 * @response `422` `(ResponseErrorDto)` Unprocessable Entity Unprocessable Entity
 * @response `429` `(ResponseErrorDto)` Too Many Requests
 * @response `500` `(ResponseErrorDto)` Internal Server Error
 * @response `default` `void`
 */
    listInvoices: (query: ListInvoicesParams, params: RequestParams = {}) =>
      this.http.request<
        {
          results: Array<InvoiceDto>;
          meta: PageMetaDto;
        },
        ResponseErrorDto | void
      >({
        path: `/api/v1/invoices`,
        method: "GET",
        query: query,
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * @description Claims the given chargeIds — or ALL charges that `GET /charges?uninvoiced=true` lists for the customer — race-safely, freezes HT/VAT/TTC totals (VAT rounded per line, plus the timbre when there is something to pay), copies both parties and draws the next PREFIX-YYYY-NNNN number. A negative selection produces a credit note. Invoices are born issued (status sent). Charges of cancelled/pending bookings are never billable: the sweep skips them silently, an explicit chargeIds selection naming one fails with 422. The same goes for lines that take back a sale made on a ticket.
     *
     * @tags Billing
     * @name CreateInvoice
     * @summary Issue an invoice (§6.4)
     * @request POST:/api/v1/invoices
     * @secure
     * @response `201` `(InvoiceDto)` 201
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `404` `(ResponseErrorDto)` Not Found
     * @response `409` `(ResponseErrorDto)` Conflict
     * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `InvoiceDto`
     */
    createInvoice: (data: CreateInvoiceDto, params: RequestParams = {}) =>
      this.http.request<InvoiceDto, ResponseErrorDto | InvoiceDto>({
        path: `/api/v1/invoices`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * @description Takes the filters of the list, except `status` and `overdue`, which are the tabs. Keys: every status, and `overdue`, whose invoices are also counted under `sent`. No amounts.
     *
     * @tags Billing
     * @name InvoiceCounts
     * @summary How many invoices each tab holds
     * @request GET:/api/v1/invoices/counts
     * @secure
     * @response `200` `(ListCountsDto)` 200
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `422` `(ResponseErrorDto)` Unprocessable Entity Unprocessable Entity
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `ListCountsDto`
     */
    invoiceCounts: (query: InvoiceCountsParams, params: RequestParams = {}) =>
      this.http.request<ListCountsDto, ResponseErrorDto | ListCountsDto>({
        path: `/api/v1/invoices/counts`,
        method: "GET",
        query: query,
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * @description Outstanding is net of payments and of what credit notes still owe back. Overdue covers the invoices `GET /invoices?overdue=true` lists, net of payments.
     *
     * @tags Billing
     * @name InvoiceStats
     * @summary Money still to collect (admin only)
     * @request GET:/api/v1/invoices/stats
     * @secure
     * @response `200` `(InvoiceStatsDto)` 200
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `422` `(ResponseErrorDto)` Unprocessable Entity
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `InvoiceStatsDto`
     */
    invoiceStats: (params: RequestParams = {}) =>
      this.http.request<InvoiceStatsDto, ResponseErrorDto | InvoiceStatsDto>({
        path: `/api/v1/invoices/stats`,
        method: "GET",
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * @description Streams the invoice as a French VAT facture PDF (attachment named after the invoice number, e.g. HS-2026-0042.pdf). Totals are printed from the frozen invoice columns; void invoices are marked ANNULÉE and negative totals render as a facture d’avoir. A ticket is one page as wide as an 80 mm receipt roll instead (T-2027-0001.pdf); once an invoice replaced it, it names that invoice and prints no lines. Member-role callers may only download their own invoices.
     *
     * @tags Billing
     * @name DownloadInvoicePdf
     * @summary Download an invoice as a PDF
     * @request GET:/api/v1/invoices/{id}/download
     * @secure
     * @response `200` `File` The invoice PDF
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403 403
     * @response `404` `(ResponseErrorDto)` Not Found
     * @response `422` `(ResponseErrorDto)` Unprocessable Entity
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `void`
     */
    downloadInvoicePdf: (id: string, params: RequestParams = {}) =>
      this.http.request<File, ResponseErrorDto | void>({
        path: `/api/v1/invoices/${id}/download`,
        method: "GET",
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Billing
     * @name GetInvoice
     * @summary Get an invoice
     * @request GET:/api/v1/invoices/{id}
     * @secure
     * @response `200` `(InvoiceDto)` 200
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403 403
     * @response `404` `(ResponseErrorDto)` Not Found
     * @response `409` `(ResponseErrorDto)` Conflict
     * @response `422` `(ResponseErrorDto)` Unprocessable Entity
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `InvoiceDto`
     */
    getInvoice: (id: string, params: RequestParams = {}) =>
      this.http.request<InvoiceDto, ResponseErrorDto | InvoiceDto>({
        path: `/api/v1/invoices/${id}`,
        method: "GET",
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * @description Drafts only — the charges are released back to uninvoiced. An issued invoice is retired with void, never deleted.
     *
     * @tags Billing
     * @name DeleteDraftInvoice
     * @summary Drafts only — an issued invoice is retired with void (§4.14).
     * @request DELETE:/api/v1/invoices/{id}
     * @secure
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `404` `(ResponseErrorDto)` Not Found
     * @response `409` `(ResponseErrorDto)` Conflict
     * @response `422` `(ResponseErrorDto)` Unprocessable Entity
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `void`
     */
    deleteDraftInvoice: (id: string, params: RequestParams = {}) =>
      this.http.request<any, ResponseErrorDto | void>({
        path: `/api/v1/invoices/${id}`,
        method: "DELETE",
        secure: true,
        ...params,
      }),

    /**
     * @description What a document for these charges would come to: the sum before VAT, the VAT rounded line by line, the timbre and the total. A ticket has no timbre, and neither has a document with nothing to pay. Nothing is written, and whether the lines may go on one document is only checked when it is made.
     *
     * @tags Billing
     * @name QuoteDocument
     * @summary Price chosen charges as an invoice or a ticket (dry-run)
     * @request POST:/api/v1/invoices/quote
     * @secure
     * @response `200` `(DocumentQuoteDto)` 200
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `404` `(ResponseErrorDto)` Not Found
     * @response `422` `(ResponseErrorDto)` Unprocessable Entity
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `DocumentQuoteDto`
     */
    quoteDocument: (data: QuoteDocumentDto, params: RequestParams = {}) =>
      this.http.request<DocumentQuoteDto, ResponseErrorDto | DocumentQuoteDto>({
        path: `/api/v1/invoices/quote`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * @description Draws the sequential number, stamps today as the issue date and re-freezes the totals, with the timbre, from the charges as they stand now. Both parties are copied, and the invoice becomes immutable.
     *
     * @tags Billing
     * @name IssueInvoice
     * @summary Issue a draft invoice
     * @request POST:/api/v1/invoices/{id}/issue
     * @secure
     * @response `200` `(InvoiceDto)` 200
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `404` `(ResponseErrorDto)` Not Found
     * @response `409` `(ResponseErrorDto)` Conflict
     * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `InvoiceDto`
     */
    issueInvoice: (id: string, params: RequestParams = {}) =>
      this.http.request<InvoiceDto, ResponseErrorDto | InvoiceDto>({
        path: `/api/v1/invoices/${id}/issue`,
        method: "POST",
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * @description Requires zero recorded payments. The invoice’s charges are released back to uninvoiced so they can be re-invoiced. Those of a cancelled booking are deleted with the uninvoiced lines that take them back: nothing was received, so nothing is given back.
     *
     * @tags Billing
     * @name VoidInvoice
     * @summary Admin only (§5) — enforced by the roles list, not just permissions.
     * @request POST:/api/v1/invoices/{id}/void
     * @secure
     * @response `200` `(InvoiceDto)` 200
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `404` `(ResponseErrorDto)` Not Found
     * @response `409` `((ResponseErrorDto))` 409
     * @response `422` `(ResponseErrorDto)` Unprocessable Entity
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `InvoiceDto`
     */
    voidInvoice: (id: string, params: RequestParams = {}) =>
      this.http.request<InvoiceDto, ResponseErrorDto | InvoiceDto>({
        path: `/api/v1/invoices/${id}/void`,
        method: "POST",
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * @description Answers the ticket, without a timbre and paid now in full. A draft becomes the ticket itself and keeps its id. A sent invoice, for admins only, becomes `void`, keeps its number and names the new ticket in `replacedBy`; its lines move to the ticket. When it holds only a part of what a booking gives back, discard or void it and bill all the lines with `POST /tickets`.
     *
     * @tags Billing
     * @name InvoiceToTicket
     * @summary Staff too, for a draft; the service keeps a sent invoice for admins, as void does.
     * @request POST:/api/v1/invoices/{id}/to-ticket
     * @secure
     * @response `200` `(InvoiceDto)` 200
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `(ResponseErrorDto)` 403 403 Forbidden
     * @response `404` `(ResponseErrorDto)` Not Found
     * @response `409` `((ResponseErrorDto))` 409
     * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `InvoiceDto`
     */
    invoiceToTicket: (id: string, data: InvoiceToTicketDto, params: RequestParams = {}) =>
      this.http.request<InvoiceDto, ResponseErrorDto | InvoiceDto>({
        path: `/api/v1/invoices/${id}/to-ticket`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * @description Payments accumulate; when Σ payments reach the TTC total the invoice flips to paid. A payment exceeding the remaining balance is rejected (the recording locks the invoice row, so concurrent payments cannot double-settle); a draft must be issued first. recorded_by is the calling staff user, resolved server-side. `withholding` (retenue à la source) is the amount on the client’s certificate: it settles the invoice without being money received, and needs the certificate number as `reference`.
     *
     * @tags Billing
     * @name RecordPayment
     * @summary Record a payment against an invoice
     * @request POST:/api/v1/invoices/{id}/payments
     * @secure
     * @response `201` `(RecordPaymentResultDto)` 201
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `404` `(ResponseErrorDto)` Not Found
     * @response `409` `((ResponseErrorDto))` 409
     * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `RecordPaymentResultDto`
     */
    recordPayment: (id: string, data: CreatePaymentDto, params: RequestParams = {}) =>
      this.http.request<RecordPaymentResultDto, ResponseErrorDto | RecordPaymentResultDto>({
        path: `/api/v1/invoices/${id}/payments`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * @description The mirror of a payment: only an issued credit note (status `sent`, negative total) takes refunds. They accumulate; when they reach the total owed back the credit note becomes `paid`. A refund above what is still owed back is refused (the invoice row is locked, so two refunds cannot both pass). The money counts as given back on the refund’s own day in every received figure.
     *
     * @tags Billing
     * @name RecordRefund
     * @summary On a credit note only: the money given back (DECISIONS #210).
     * @request POST:/api/v1/invoices/{id}/refunds
     * @secure
     * @response `201` `(RecordRefundResultDto)` 201
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `404` `(ResponseErrorDto)` Not Found
     * @response `409` `((ResponseErrorDto))` 409
     * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `RecordRefundResultDto`
     */
    recordRefund: (id: string, data: CreateRefundDto, params: RequestParams = {}) =>
      this.http.request<RecordRefundResultDto, ResponseErrorDto | RecordRefundResultDto>({
        path: `/api/v1/invoices/${id}/refunds`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * @description Who paid or was refunded, when, how much and how. Filters by day (`from` and `to`, calendar days in Tunis time, both included), `method`, `kind` and `q`, which looks in the invoice number, the customer’s name and the reference. `totals` sums every match, not only this page, with refunds deducted, and is there for admins only.
     *
     * @tags Billing
     * @name ListPayments
     * @summary List payments and refunds, newest first
     * @request GET:/api/v1/payments
     * @secure
     * @response `200` `(PaymentPageDto)` 200
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `422` `(ResponseErrorDto)` Unprocessable Entity Unprocessable Entity
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `PaymentPageDto`
     */
    listPayments: (query: ListPaymentsParams, params: RequestParams = {}) =>
      this.http.request<PaymentPageDto, ResponseErrorDto | PaymentPageDto>({
        path: `/api/v1/payments`,
        method: "GET",
        query: query,
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * @description Sums payments by payment date, not by invoice date, less the refunds given back in the range. `from` and `to` are calendar days in Tunis time, both included. `withholding` payments are left out: the client kept that money as tax.
     *
     * @tags Billing
     * @name PaymentStats
     * @summary Money received in a date range (admin only)
     * @request GET:/api/v1/payments/stats
     * @secure
     * @response `200` `(PaymentStatsDto)` 200
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `422` `(ResponseErrorDto)` Unprocessable Entity Unprocessable Entity
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `PaymentStatsDto`
     */
    paymentStats: (query: PaymentStatsParams, params: RequestParams = {}) =>
      this.http.request<PaymentStatsDto, ResponseErrorDto | PaymentStatsDto>({
        path: `/api/v1/payments/stats`,
        method: "GET",
        query: query,
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * @description Every `withholding` payment by payment date, oldest first and not paged, with the total: what the accountant sets off against the company’s own tax. `from` and `to` are calendar days in Tunis time, both included.
     *
     * @tags Billing
     * @name ListWithholdings
     * @summary Retenues à la source in a date range (admin only)
     * @request GET:/api/v1/payments/withholdings
     * @secure
     * @response `200` `(WithholdingReportDto)` 200
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `422` `(ResponseErrorDto)` Unprocessable Entity Unprocessable Entity
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `WithholdingReportDto`
     */
    listWithholdings: (query: ListWithholdingsParams, params: RequestParams = {}) =>
      this.http.request<WithholdingReportDto, ResponseErrorDto | WithholdingReportDto>({
        path: `/api/v1/payments/withholdings`,
        method: "GET",
        query: query,
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * @description The status of the invoice follows: `paid` when its total is reached, else `sent`. The old values and who changed them stay in `paymentCorrections` of the invoice. The money of a ticket, or of the invoice that replaced one, cannot be changed.
     *
     * @tags Billing
     * @name UpdatePayment
     * @summary Correct a payment or refund typed wrongly
     * @request PATCH:/api/v1/payments/{id}
     * @secure
     * @response `200` `(PaymentDto)` 200
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `404` `(ResponseErrorDto)` Not Found
     * @response `409` `((ResponseErrorDto))` 409
     * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `PaymentDto`
     */
    updatePayment: (id: string, data: UpdatePaymentDto, params: RequestParams = {}) =>
      this.http.request<PaymentDto, ResponseErrorDto | PaymentDto>({
        path: `/api/v1/payments/${id}`,
        method: "PATCH",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * @description It leaves every list and total, and its invoice is `sent` again. What it was and who removed it stay in `paymentCorrections` of the invoice. The same money is locked as for a change.
     *
     * @tags Billing
     * @name DeletePayment
     * @summary Remove a payment or refund typed wrongly
     * @request DELETE:/api/v1/payments/{id}
     * @secure
     * @response `204` `void` 204
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `404` `(ResponseErrorDto)` Not Found
     * @response `409` `((ResponseErrorDto))` 409
     * @response `422` `(ResponseErrorDto)` Unprocessable Entity
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `void`
     */
    deletePayment: (id: string, params: RequestParams = {}) =>
      this.http.request<void, ResponseErrorDto | void>({
        path: `/api/v1/payments/${id}`,
        method: "DELETE",
        secure: true,
        ...params,
      }),

    /**
     * @description By the day each ticket was made, `from` and `to` in Tunis time and both included: HT, VAT and total per day and VAT rate, refund tickets taken off, and the sums of the period. Deposits are apart. A ticket an invoice replaced still counts; `replacedByInvoice` and `replacedEarlierInvoice` (tickets that replaced an invoice of an earlier month) each show sales that an invoice counts too. A ticket can be in both. The accountant decides in which month that VAT is declared.
     *
     * @tags Billing
     * @name GetTicketReport
     * @summary Tickets of a period with their VAT (admin only)
     * @request GET:/api/v1/tickets/report
     * @secure
     * @response `200` `(TicketReportDto)` 200
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `422` `(ResponseErrorDto)` Unprocessable Entity Unprocessable Entity
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `TicketReportDto`
     */
    getTicketReport: (query: GetTicketReportParams, params: RequestParams = {}) =>
      this.http.request<TicketReportDto, ResponseErrorDto | TicketReportDto>({
        path: `/api/v1/tickets/report`,
        method: "GET",
        query: query,
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * @description Claims the charges as `POST /invoices` does, freezes the totals without a timbre, draws the next T-YYYY-NNNN number and records the payment of the whole total, all in one save: a ticket is always `paid`. A negative total makes a refund ticket, and the money given back is recorded instead; it is never more than the lines take back from sales made on a ticket. What a booking gives back goes on one ticket: a line on a draft counts as left out, so discard the draft first. Read it with `GET /invoices/:id`, list it with `GET /invoices?kind=ticket`.
     *
     * @tags Billing
     * @name CreateTicket
     * @summary Bill a customer with a ticket (till receipt)
     * @request POST:/api/v1/tickets
     * @secure
     * @response `201` `(InvoiceDto)` 201
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `404` `((ResponseErrorDto))` 404
     * @response `409` `((ResponseErrorDto))` 409
     * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `InvoiceDto`
     */
    createTicket: (data: CreateTicketDto, params: RequestParams = {}) =>
      this.http.request<InvoiceDto, ResponseErrorDto | InvoiceDto>({
        path: `/api/v1/tickets`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * @description Writes every line of the ticket again with the opposite amount, puts them on a new refund ticket and records the money given back, all in one save; answers the refund ticket. The pass, the membership or the booking behind the ticket is not cancelled.
     *
     * @tags Billing
     * @name RefundTicket
     * @summary Refund a whole ticket
     * @request POST:/api/v1/tickets/{id}/refund
     * @secure
     * @response `201` `(InvoiceDto)` 201
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `404` `(ResponseErrorDto)` Not Found
     * @response `409` `((ResponseErrorDto))` 409
     * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `InvoiceDto`
     */
    refundTicket: (id: string, data: RefundTicketDto, params: RequestParams = {}) =>
      this.http.request<InvoiceDto, ResponseErrorDto | InvoiceDto>({
        path: `/api/v1/tickets/${id}/refund`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * @description Makes an invoice of today for the same customer, with a new number and the timbre, and answers it. It takes over the lines and the payment of the ticket, whose amount, day, way of paying and recorder stay; the timbre is a second payment, made now, so the invoice is `paid`. The ticket becomes `void`, keeps its number and totals, and names the invoice in `replacedBy`.
     *
     * @tags Billing
     * @name TicketToInvoice
     * @summary Switch a ticket to an invoice
     * @request POST:/api/v1/tickets/{id}/to-invoice
     * @secure
     * @response `200` `(InvoiceDto)` 200
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `404` `((ResponseErrorDto))` 404
     * @response `409` `((ResponseErrorDto))` 409
     * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `InvoiceDto`
     */
    ticketToInvoice: (id: string, data: TicketToInvoiceDto, params: RequestParams = {}) =>
      this.http.request<InvoiceDto, ResponseErrorDto | InvoiceDto>({
        path: `/api/v1/tickets/${id}/to-invoice`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
 * @description Cross-cutting ledger listing. Filters: membership, booking, check-in, credit type, kind (grant/consumption), member (memberships held by the member or their employer company — the pool they actually spend), company, and an occurred_at range (startDate/endDate, both inclusive and independently optional). `q` matches the name of the member or company holding the membership. Balances live on GET /credits/balances — they are per-membership computations, not row queries.
 *
 * @tags Credits
 * @name ListCredits
 * @summary List credit ledger rows
 * @request GET:/api/v1/credits
 * @secure
 * @response `200` `{
    results: Array<CreditTransactionDto>,
    meta: PageMetaDto,

}` 200
 * @response `401` `(ResponseErrorDto)` 401 Unauthorized
 * @response `403` `((ResponseErrorDto))` 403 403
 * @response `422` `(ResponseErrorDto)` Unprocessable Entity Unprocessable Entity
 * @response `429` `(ResponseErrorDto)` Too Many Requests
 * @response `500` `(ResponseErrorDto)` Internal Server Error
 * @response `default` `void`
 */
    listCredits: (query: ListCreditsParams, params: RequestParams = {}) =>
      this.http.request<
        {
          results: Array<CreditTransactionDto>;
          meta: PageMetaDto;
        },
        ResponseErrorDto | void
      >({
        path: `/api/v1/credits`,
        method: "GET",
        query: query,
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * @description Staff/admin comps, goodwill and corrections — the only entry path for credits outside plan create/renew. An optional resource-type scope restricts where the credits are spendable (NULL = any); an optional future expiry bounds them in time.
     *
     * @tags Credits
     * @name GrantCredit
     * @summary Manually grant credits to a membership
     * @request POST:/api/v1/credits
     * @secure
     * @response `201` `(CreditTransactionDto)` 201
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `404` `((ResponseErrorDto))` 404
     * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `CreditTransactionDto`
     */
    grantCredit: (data: GrantCreditDto, params: RequestParams = {}) =>
      this.http.request<CreditTransactionDto, ResponseErrorDto | CreditTransactionDto>({
        path: `/api/v1/credits`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * @description FIFO, expiry-aware balances grouped per membership, one entry per credit type. `memberId` covers memberships held by the member or their employer company; at least one id filter is required. With startDate/endDate the result is a STATEMENT for that window: granted/consumed/expired count only movement inside it, while available is the balance as of endDate (cumulative — the start bound cannot apply to it), so granted = consumed + expired + available holds only without a startDate. Members see their own balances via GET /me.
     *
     * @tags Credits
     * @name GetCreditBalances
     * @summary Credit balances of a membership, member or company
     * @request GET:/api/v1/credits/balances
     * @secure
     * @response `200` `(CreditBalancesDto)` 200
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `404` `(ResponseErrorDto)` Not Found
     * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `CreditBalancesDto`
     */
    getCreditBalances: (query: GetCreditBalancesParams, params: RequestParams = {}) =>
      this.http.request<CreditBalancesDto, ResponseErrorDto | CreditBalancesDto>({
        path: `/api/v1/credits/balances`,
        method: "GET",
        query: query,
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * @description What bookings and check-ins spend, then any other kind a plan gives. A kind is matched letter by letter when it is spent.
     *
     * @tags Credits
     * @name ListCreditTypes
     * @summary Kinds of credit that staff can give
     * @request GET:/api/v1/credits/types
     * @secure
     * @response `200` `Array<CreditTypeDto>`
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `422` `(ResponseErrorDto)` Unprocessable Entity
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `Array<CreditTypeDto>`
     */
    listCreditTypes: (params: RequestParams = {}) =>
      this.http.request<Array<CreditTypeDto>, ResponseErrorDto | Array<CreditTypeDto>>({
        path: `/api/v1/credits/types`,
        method: "GET",
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Credits
     * @name GetCredit
     * @summary Get a credit ledger row
     * @request GET:/api/v1/credits/{id}
     * @secure
     * @response `200` `(CreditTransactionDto)` 200
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `404` `(ResponseErrorDto)` Not Found
     * @response `422` `(ResponseErrorDto)` Unprocessable Entity
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `CreditTransactionDto`
     */
    getCredit: (id: string, params: RequestParams = {}) =>
      this.http.request<CreditTransactionDto, ResponseErrorDto | CreditTransactionDto>({
        path: `/api/v1/credits/${id}`,
        method: "GET",
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * @description Grants only — consumptions are immutable (they belong to their booking/check-in). Explicit null clears a field (open-ended expiry / wildcard scope). A scope change that would orphan an already-allocated consumption is refused.
     *
     * @tags Credits
     * @name UpdateCredit
     * @summary Correct a credit GRANT row
     * @request PATCH:/api/v1/credits/{id}
     * @secure
     * @response `200` `(CreditTransactionDto)` 200
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `404` `((ResponseErrorDto))` 404
     * @response `409` `((ResponseErrorDto))` 409
     * @response `422` `(ResponseErrorDto)` Unprocessable Entity Unprocessable Entity
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `CreditTransactionDto`
     */
    updateCredit: (id: string, data: UpdateCreditDto, params: RequestParams = {}) =>
      this.http.request<CreditTransactionDto, ResponseErrorDto | CreditTransactionDto>({
        path: `/api/v1/credits/${id}`,
        method: "PATCH",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * @description Deletes a grant no consumption has been allocated against (fat-fingered manual grant). Anything already touched by consumption — and every consumption row — is refused: the ledger is append-only and corrections are compensating entries.
     *
     * @tags Credits
     * @name DeleteCredit
     * @summary Void an UNCONSUMED grant (admin)
     * @request DELETE:/api/v1/credits/{id}
     * @secure
     * @response `204` `void` 204
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `404` `(ResponseErrorDto)` Not Found
     * @response `409` `((ResponseErrorDto))` 409
     * @response `422` `(ResponseErrorDto)` Unprocessable Entity
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `void`
     */
    deleteCredit: (id: string, params: RequestParams = {}) =>
      this.http.request<void, ResponseErrorDto | void>({
        path: `/api/v1/credits/${id}`,
        method: "DELETE",
        secure: true,
        ...params,
      }),

    /**
 * @description Staff/admin only. `status` filters the derived lifecycle in the query (dates and pauses), so the totals match the tabs; `expiringBefore` matches ends_at ≤ date (renewal follow-ups); `memberId`/`companyId` filter the direct holder (no employer-company pooling), while `forCompanyId` returns a company's whole roster — its own memberships plus those held by its members — and cannot be combined with `companyId`. `q` searches the membership label, the member name and the company name. `from` and `to` (`YYYY-MM-DD`, both included, either one alone) keep the memberships whose first day is in the range: with `dayPass=true` the day a pass is for, as GET /analytics/day-passes counts it, though a pass cancelled before its day is listed, as `ended`, and not counted there. Each row carries the `resources` it has now or gets later.
 *
 * @tags Memberships
 * @name ListMemberships
 * @summary List memberships
 * @request GET:/api/v1/memberships
 * @secure
 * @response `200` `{
    results: Array<MembershipDto>,
    meta: PageMetaDto,

}` 200
 * @response `401` `(ResponseErrorDto)` 401 Unauthorized
 * @response `403` `((ResponseErrorDto))` 403 403
 * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
 * @response `429` `(ResponseErrorDto)` Too Many Requests
 * @response `500` `(ResponseErrorDto)` Internal Server Error
 * @response `default` `void`
 */
    listMemberships: (query: ListMembershipsParams, params: RequestParams = {}) =>
      this.http.request<
        {
          results: Array<MembershipDto>;
          meta: PageMetaDto;
        },
        ResponseErrorDto | void
      >({
        path: `/api/v1/memberships`,
        method: "GET",
        query: query,
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * @description Single transaction: validates the customer (member XOR company), snapshots the plan + benefits, grants initial credits (with expiry), writes the plan_fee (and deposit) charge. Status is derived from the dates. An optional endsAt makes the membership fixed-term (inclusive last active day). Optional overrides: priceHt and deposit (0 = waived) write into the snapshot only; name defaults to the plan name. discounts are copied to the membership with their terms of today. A voucher in discounts is used by the sale. Credits the plan grants also pay for the bookings in creditBookingIds, earliest first.
     *
     * @tags Memberships
     * @name CreateMembership
     * @summary Create a membership (§6.1)
     * @request POST:/api/v1/memberships
     * @secure
     * @response `201` `(MembershipDto)` 201
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `404` `(ResponseErrorDto)` Not Found
     * @response `409` `((ResponseErrorDto))` 409
     * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `MembershipDto`
     */
    createMembership: (data: CreateMembershipDto, params: RequestParams = {}) =>
      this.http.request<MembershipDto, ResponseErrorDto | MembershipDto>({
        path: `/api/v1/memberships`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * @description Counts by derived status (dates and pauses, in the query — the same rule the list filters on), by bill-to and by plan, plus an eight-week trend of memberships created and memberships starting. Accepts the list filters, `status` and `expiringBefore`, `from` and `to` included, minus pagination.
     *
     * @tags Memberships
     * @name MembershipStats
     * @summary Membership statistics
     * @request GET:/api/v1/memberships/stats
     * @secure
     * @response `200` `(MembershipStatsDto)` 200
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `MembershipStatsDto`
     */
    membershipStats: (query: MembershipStatsParams, params: RequestParams = {}) =>
      this.http.request<MembershipStatsDto, ResponseErrorDto | MembershipStatsDto>({
        path: `/api/v1/memberships/stats`,
        method: "GET",
        query: query,
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * @description Members reach only memberships held by themselves or their employer company, without the notes staff wrote on it and its discounts. planSnapshot carries the contractual terms.
     *
     * @tags Memberships
     * @name GetMembership
     * @summary Get a membership
     * @request GET:/api/v1/memberships/{id}
     * @secure
     * @response `200` `(MembershipDto)` 200
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `(ResponseErrorDto)` 403 403 Forbidden
     * @response `404` `(ResponseErrorDto)` Not Found
     * @response `422` `(ResponseErrorDto)` Unprocessable Entity
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `MembershipDto`
     */
    getMembership: (id: string, params: RequestParams = {}) =>
      this.http.request<MembershipDto, ResponseErrorDto | MembershipDto>({
        path: `/api/v1/memberships/${id}`,
        method: "GET",
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * @description Cosmetic fields (name/notes), automatic renewal and the end date. The discounts have their own endpoints. endsAt: move the INCLUSIVE last active day with no notice period (today or a past date ends the membership at once), or null to make it open-ended; assignments are capped at endsAt + 1 in the same transaction, and a later end never re-extends assignments capped earlier. Other contractual terms (startsAt included) are frozen in planSnapshot.
     *
     * @tags Memberships
     * @name UpdateMembership
     * @summary Update a membership label/notes/end date
     * @request PATCH:/api/v1/memberships/{id}
     * @secure
     * @response `200` `(MembershipDto)` 200
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `404` `(ResponseErrorDto)` Not Found
     * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `MembershipDto`
     */
    updateMembership: (id: string, data: UpdateMembershipDto, params: RequestParams = {}) =>
      this.http.request<MembershipDto, ResponseErrorDto | MembershipDto>({
        path: `/api/v1/memberships/${id}`,
        method: "PATCH",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * @description `next_renewal` keeps the change with the membership until its next cycle is billed. `now` puts the new plan in place of the old one for the whole running cycle: charges not on an issued invoice are replaced, an invoiced cycle gets a line with the difference, and the new credits are given less what was used in this cycle. Old plan credits are never kept. A higher deposit is charged for the difference; a lower one gives nothing back. The membership keeps its discounts but those in `removeDiscountIds`; one that is not for the new plan must be removed, else 422 `discount_not_eligible`. The running bill then keeps the discounts it had: one added since counts from the next bill on. A voucher in `discounts` is used when the change is saved, also for the next renewal; it opens again when that change is dropped or replaced.
     *
     * @tags Memberships
     * @name ChangeMembershipPlan
     * @summary Move a membership to another plan
     * @request POST:/api/v1/memberships/{id}/plan-change
     * @secure
     * @response `200` `(PlanChangeDto)` 200
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `404` `((ResponseErrorDto))` 404
     * @response `409` `((ResponseErrorDto))` 409
     * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `PlanChangeDto`
     */
    changeMembershipPlan: (id: string, data: ChangePlanDto, params: RequestParams = {}) =>
      this.http.request<PlanChangeDto, ResponseErrorDto | PlanChangeDto>({
        path: `/api/v1/memberships/${id}/plan-change`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * @description Does nothing when none is planned. The vouchers the change used open again. It works after the membership has ended too.
     *
     * @tags Memberships
     * @name DropMembershipPlanChange
     * @summary Drop the change of plan or price planned for the next renewal
     * @request DELETE:/api/v1/memberships/{id}/plan-change
     * @secure
     * @response `204` `void` 204
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `404` `(ResponseErrorDto)` Not Found
     * @response `422` `(ResponseErrorDto)` Unprocessable Entity
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `void`
     */
    dropMembershipPlanChange: (id: string, params: RequestParams = {}) =>
      this.http.request<void, ResponseErrorDto | void>({
        path: `/api/v1/memberships/${id}/plan-change`,
        method: "DELETE",
        secure: true,
        ...params,
      }),

    /**
     * @description The same answer and refusals as the change. Saves nothing.
     *
     * @tags Memberships
     * @name PreviewMembershipPlanChange
     * @summary What a change of plan would do
     * @request POST:/api/v1/memberships/{id}/plan-change/preview
     * @secure
     * @response `200` `(PlanChangeDto)` 200
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `404` `((ResponseErrorDto))` 404
     * @response `409` `((ResponseErrorDto))` 409
     * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `PlanChangeDto`
     */
    previewMembershipPlanChange: (id: string, data: ChangePlanDto, params: RequestParams = {}) =>
      this.http.request<PlanChangeDto, ResponseErrorDto | PlanChangeDto>({
        path: `/api/v1/memberships/${id}/plan-change/preview`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * @description Credits, deposit, extras and discount stay, also on a plan no longer sold. `next_renewal` keeps the price until the next cycle is billed. `now` counts for the whole running cycle: its fee is replaced, or on an invoiced cycle a line with the difference added. That bill keeps the discounts it had: one added since counts from the next bill on, one removed since still counts.
     *
     * @tags Memberships
     * @name ChangeMembershipPrice
     * @summary Change the price of one membership
     * @request POST:/api/v1/memberships/{id}/price-change
     * @secure
     * @response `200` `(PlanChangeDto)` 200
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `404` `(ResponseErrorDto)` Not Found
     * @response `409` `((ResponseErrorDto))` 409
     * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `PlanChangeDto`
     */
    changeMembershipPrice: (id: string, data: ChangePriceDto, params: RequestParams = {}) =>
      this.http.request<PlanChangeDto, ResponseErrorDto | PlanChangeDto>({
        path: `/api/v1/memberships/${id}/price-change`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * @description The same answer and refusals as the change. Saves nothing.
     *
     * @tags Memberships
     * @name PreviewMembershipPriceChange
     * @summary What a change of price would do
     * @request POST:/api/v1/memberships/{id}/price-change/preview
     * @secure
     * @response `200` `(PlanChangeDto)` 200
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `404` `(ResponseErrorDto)` Not Found
     * @response `409` `((ResponseErrorDto))` 409
     * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `PlanChangeDto`
     */
    previewMembershipPriceChange: (id: string, data: ChangePriceDto, params: RequestParams = {}) =>
      this.http.request<PlanChangeDto, ResponseErrorDto | PlanChangeDto>({
        path: `/api/v1/memberships/${id}/price-change/preview`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * @description Copied with its terms of today, beside the discounts the membership has. It counts from the next bill on; bills made already do not change. While a move to another plan waits it must also be for that plan, and go with the discounts the move adds. On a plan sold once only room discounts can be added: its bill is made. A voucher is used by this, and opens again when the discount is removed before any bill had it. Answers the membership as GET /memberships/:id does.
     *
     * @tags Memberships
     * @name AddMembershipDiscount
     * @summary Give a discount to a membership
     * @request POST:/api/v1/memberships/{id}/discounts
     * @secure
     * @response `201` `(MembershipDto)` 201
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `404` `((ResponseErrorDto))` 404
     * @response `409` `((ResponseErrorDto))` 409
     * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `MembershipDto`
     */
    addMembershipDiscount: (id: string, data: GivenDiscountDto, params: RequestParams = {}) =>
      this.http.request<MembershipDto, ResponseErrorDto | MembershipDto>({
        path: `/api/v1/memberships/${id}/discounts`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * @description The same refusals as giving the discount. Saves nothing and uses no voucher. `nextBill` is null when no bill will come.
     *
     * @tags Memberships
     * @name PreviewMembershipDiscount
     * @summary The next bill and the usual price with one more discount
     * @request POST:/api/v1/memberships/{id}/discounts/preview
     * @secure
     * @response `200` `(DiscountPreviewDto)` 200
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `404` `((ResponseErrorDto))` 404
     * @response `409` `((ResponseErrorDto))` 409
     * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `DiscountPreviewDto`
     */
    previewMembershipDiscount: (id: string, data: GivenDiscountDto, params: RequestParams = {}) =>
      this.http.request<DiscountPreviewDto, ResponseErrorDto | DiscountPreviewDto>({
        path: `/api/v1/memberships/${id}/discounts/preview`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * @description `rowId` is the `id` in the `discounts` of the membership, not the discount. Bills made already keep it, so a plan discount of a plan sold once cannot go. Answers the membership as GET /memberships/:id does.
     *
     * @tags Memberships
     * @name RemoveMembershipDiscount
     * @summary Take a discount off a membership
     * @request DELETE:/api/v1/memberships/{id}/discounts/{rowId}
     * @secure
     * @response `200` `(MembershipDto)` 200
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `404` `((ResponseErrorDto))` 404
     * @response `409` `((ResponseErrorDto))` 409
     * @response `422` `(ResponseErrorDto)` Unprocessable Entity
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `MembershipDto`
     */
    removeMembershipDiscount: (id: string, rowId: string, params: RequestParams = {}) =>
      this.http.request<MembershipDto, ResponseErrorDto | MembershipDto>({
        path: `/api/v1/memberships/${id}/discounts/${rowId}`,
        method: "DELETE",
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * @description Sets cancelled_at = today and ends_at per the SNAPSHOT's cancellationDays notice period — never later than an agreed fixed-term ends_at. The membership stays active until ends_at passes; one cancelled before its first day never runs, and is `ended` at once whatever its ends_at, and gives back its office or desk the same day.
     *
     * @tags Memberships
     * @name CancelMembership
     * @summary Cancel a membership
     * @request POST:/api/v1/memberships/{id}/cancel
     * @secure
     * @response `200` `(MembershipDto)` 200
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `404` `(ResponseErrorDto)` Not Found
     * @response `409` `(ResponseErrorDto)` Conflict
     * @response `422` `(ResponseErrorDto)` Unprocessable Entity
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `MembershipDto`
     */
    cancelMembership: (id: string, params: RequestParams = {}) =>
      this.http.request<MembershipDto, ResponseErrorDto | MembershipDto>({
        path: `/api/v1/memberships/${id}/cancel`,
        method: "POST",
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * @description Pauses are history: resuming closes a row, it never deletes one.
     *
     * @tags Memberships
     * @name ListMembershipPauses
     * @summary List a membership’s pause history
     * @request GET:/api/v1/memberships/{id}/pauses
     * @secure
     * @response `200` `Array<MembershipPauseDto>`
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `404` `(ResponseErrorDto)` Not Found
     * @response `422` `(ResponseErrorDto)` Unprocessable Entity
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `Array<MembershipPauseDto>`
     */
    listMembershipPauses: (id: string, params: RequestParams = {}) =>
      this.http.request<Array<MembershipPauseDto>, ResponseErrorDto | Array<MembershipPauseDto>>({
        path: `/api/v1/memberships/${id}/pauses`,
        method: "GET",
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * @description Suspends the membership for a half-open date range (startsAt inclusive, endsAt exclusive; omit endsAt to pause indefinitely and close it later with resume). While paused the membership grants no credits, check-ins or bookings, and a cycle covered end to end by pauses is not billed — a partially paused cycle bills in full. The resource assignment is KEPT and credits already granted keep their original expiry.
     *
     * @tags Memberships
     * @name PauseMembership
     * @summary Pause a membership
     * @request POST:/api/v1/memberships/{id}/pause
     * @secure
     * @response `201` `(MembershipPauseDto)` 201
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `404` `(ResponseErrorDto)` Not Found
     * @response `409` `(ResponseErrorDto)` Conflict
     * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `MembershipPauseDto`
     */
    pauseMembership: (id: string, data: CreateMembershipPauseDto, params: RequestParams = {}) =>
      this.http.request<MembershipPauseDto, ResponseErrorDto | MembershipPauseDto>({
        path: `/api/v1/memberships/${id}/pause`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * @description Closes the open pause. endsAt is the first ACTIVE day again and defaults to today. A pause resumed on the day it started is removed, as it never lasted a day.
     *
     * @tags Memberships
     * @name ResumeMembership
     * @summary Resume a paused membership
     * @request POST:/api/v1/memberships/{id}/resume
     * @secure
     * @response `200` `(MembershipPauseDto)` 200
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `404` `(ResponseErrorDto)` Not Found
     * @response `409` `(ResponseErrorDto)` Conflict
     * @response `422` `(ResponseErrorDto)` Unprocessable Entity Unprocessable Entity
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `MembershipPauseDto`
     */
    resumeMembership: (id: string, data: ResumeMembershipDto, params: RequestParams = {}) =>
      this.http.request<MembershipPauseDto, ResponseErrorDto | MembershipPauseDto>({
        path: `/api/v1/memberships/${id}/resume`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * @description Held is what the membership’s `deposit` charges add up to, per VAT rate. This writes negative `deposit` charges on the membership, one per VAT rate and document it was paid on, each at the rate it was charged at; a part is taken from the lowest rate first. Without `amountHt` everything held is given back. No document is made: bill the lines on the kind their `reversesKind` names, a ticket, or a credit note with its refund recorded on it.
     *
     * @tags Memberships
     * @name ReturnMembershipDeposit
     * @summary Writes the negative deposit lines; staff then invoice them as a credit note (DECISIONS #211).
     * @request POST:/api/v1/memberships/{id}/deposit-return
     * @secure
     * @response `201` `(DepositReturnResultDto)` 201
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `404` `(ResponseErrorDto)` Not Found
     * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `DepositReturnResultDto`
     */
    returnMembershipDeposit: (id: string, data: ReturnDepositDto, params: RequestParams = {}) =>
      this.http.request<DepositReturnResultDto, ResponseErrorDto | DepositReturnResultDto>({
        path: `/api/v1/memberships/${id}/deposit-return`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * @description Cycles are anchored to starts_at. Grants the per-cycle credits (expiring at the cycle's end) and writes the cycle's plan_fee charge. Recurring plans only, and not once the membership has ended: move its end date first.
     *
     * @tags Memberships
     * @name RenewMembership
     * @summary Renew the next billing cycle
     * @request POST:/api/v1/memberships/{id}/renew
     * @secure
     * @response `200` `(MembershipDto)` 200
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `404` `(ResponseErrorDto)` Not Found
     * @response `409` `(ResponseErrorDto)` Conflict
     * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `MembershipDto`
     */
    renewMembership: (id: string, params: RequestParams = {}) =>
      this.http.request<MembershipDto, ResponseErrorDto | MembershipDto>({
        path: `/api/v1/memberships/${id}/renew`,
        method: "POST",
        secure: true,
        format: "json",
        ...params,
      }),

    /**
 * @description Staff/admin only. `activeOn` matches assignments covering that business date (startsAt ≤ date < endsAt, endsAt NULL = open).
 *
 * @tags Assignments
 * @name ListAssignments
 * @summary List resource assignments
 * @request GET:/api/v1/assignments
 * @secure
 * @response `200` `{
    results: Array<AssignmentDto>,
    meta: PageMetaDto,

}` 200
 * @response `401` `(ResponseErrorDto)` 401 Unauthorized
 * @response `403` `((ResponseErrorDto))` 403 403
 * @response `422` `(ResponseErrorDto)` Unprocessable Entity
 * @response `429` `(ResponseErrorDto)` Too Many Requests
 * @response `500` `(ResponseErrorDto)` Internal Server Error
 * @response `default` `void`
 */
    listAssignments: (query: ListAssignmentsParams, params: RequestParams = {}) =>
      this.http.request<
        {
          results: Array<AssignmentDto>;
          meta: PageMetaDto;
        },
        ResponseErrorDto | void
      >({
        path: `/api/v1/assignments`,
        method: "GET",
        query: query,
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * @description The resource type must be canAssign and the membership must not be ended. Overlaps for the same resource are rejected at the database (GiST exclusion) — 23P01 → 409. On a fixed-term membership an omitted or later `endsAt` is silently CAPPED to the day after the membership ends (its ends_at is the last active day, an assignment ends_at is the first free day), never rejected — read the response to see the stored boundary.
     *
     * @tags Assignments
     * @name CreateAssignment
     * @summary Assign a resource to a membership
     * @request POST:/api/v1/assignments
     * @secure
     * @response `201` `(AssignmentDto)` 201
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `409` `(ResponseErrorDto)` Conflict
     * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `AssignmentDto`
     */
    createAssignment: (data: CreateAssignmentDto, params: RequestParams = {}) =>
      this.http.request<AssignmentDto, ResponseErrorDto | AssignmentDto>({
        path: `/api/v1/assignments`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * @description Sets ends_at (half-open: endsAt is the first free day). One with a planned end can end earlier, never later. One that is over is rejected.
     *
     * @tags Assignments
     * @name EndAssignment
     * @summary End an assignment that is not over
     * @request POST:/api/v1/assignments/{id}/end
     * @secure
     * @response `200` `(AssignmentDto)` 200
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `404` `(ResponseErrorDto)` Not Found
     * @response `409` `(ResponseErrorDto)` Conflict
     * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `AssignmentDto`
     */
    endAssignment: (id: string, data: EndAssignmentDto, params: RequestParams = {}) =>
      this.http.request<AssignmentDto, ResponseErrorDto | AssignmentDto>({
        path: `/api/v1/assignments/${id}/end`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * @description OfficeRnD relocate: ends the current assignment at effectiveDate and opens a new one on the destination resource, in one transaction. A planned end is kept. One that has not started can also move from its first day; the old row is then deleted. On a fixed-term membership the successor is silently CAPPED to the day after the membership ends (its ends_at is the last active day, an assignment ends_at is the first free day), never rejected — read the response to see the stored boundary.
     *
     * @tags Assignments
     * @name RelocateAssignment
     * @summary Relocate an assignment to another resource
     * @request POST:/api/v1/assignments/{id}/relocate
     * @secure
     * @response `201` `(AssignmentDto)` 201
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `404` `(ResponseErrorDto)` Not Found
     * @response `409` `((ResponseErrorDto))` 409
     * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `AssignmentDto`
     */
    relocateAssignment: (id: string, data: RelocateAssignmentDto, params: RequestParams = {}) =>
      this.http.request<AssignmentDto, ResponseErrorDto | AssignmentDto>({
        path: `/api/v1/assignments/${id}/relocate`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * @description For one given by mistake. An end must be after the start, so on its first day an assignment cannot be ended that same day. After that it is history: end it instead.
     *
     * @tags Assignments
     * @name DeleteAssignment
     * @summary Delete an assignment until its first day is over
     * @request DELETE:/api/v1/assignments/{id}
     * @secure
     * @response `204` `void` 204
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `404` `(ResponseErrorDto)` Not Found
     * @response `409` `(ResponseErrorDto)` Conflict
     * @response `422` `(ResponseErrorDto)` Unprocessable Entity
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `void`
     */
    deleteAssignment: (id: string, params: RequestParams = {}) =>
      this.http.request<void, ResponseErrorDto | void>({
        path: `/api/v1/assignments/${id}`,
        method: "DELETE",
        secure: true,
        ...params,
      }),

    /**
     * @description Staff-only. Those that are over are left out.
     *
     * @tags Resource holds
     * @name ListResourceHolds
     * @summary Days a desk or office is marked as taken, earliest first
     * @request GET:/api/v1/resource-holds
     * @secure
     * @response `200` `Array<ResourceHoldDto>`
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `422` `(ResponseErrorDto)` Unprocessable Entity
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `Array<ResourceHoldDto>`
     */
    listResourceHolds: (query: ListResourceHoldsParams, params: RequestParams = {}) =>
      this.http.request<Array<ResourceHoldDto>, ResponseErrorDto | Array<ResourceHoldDto>>({
        path: `/api/v1/resource-holds`,
        method: "GET",
        query: query,
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * @description Staff-only. It counts like a room given to a membership, on the website too, which never gets the reason. `endsAt` is the first free day; without one it stays taken until it is changed or deleted.
     *
     * @tags Resource holds
     * @name CreateResourceHold
     * @summary Mark a desk or office as taken, without a membership
     * @request POST:/api/v1/resource-holds
     * @secure
     * @response `201` `(ResourceHoldDto)` 201
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `404` `(ResponseErrorDto)` Not Found
     * @response `409` `((ResponseErrorDto))` 409
     * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `ResourceHoldDto`
     */
    createResourceHold: (data: CreateResourceHoldDto, params: RequestParams = {}) =>
      this.http.request<ResourceHoldDto, ResponseErrorDto | ResourceHoldDto>({
        path: `/api/v1/resource-holds`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * @description Setting `endsAt` to today frees the room today.
     *
     * @tags Resource holds
     * @name UpdateResourceHold
     * @summary Change the days or the reason of a resource hold
     * @request PATCH:/api/v1/resource-holds/{id}
     * @secure
     * @response `200` `(ResourceHoldDto)` 200
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `404` `(ResponseErrorDto)` Not Found
     * @response `409` `((ResponseErrorDto))` 409
     * @response `422` `(ResponseErrorDto)` Unprocessable Entity Unprocessable Entity
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `ResourceHoldDto`
     */
    updateResourceHold: (id: string, data: UpdateResourceHoldDto, params: RequestParams = {}) =>
      this.http.request<ResourceHoldDto, ResponseErrorDto | ResourceHoldDto>({
        path: `/api/v1/resource-holds/${id}`,
        method: "PATCH",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Resource holds
     * @name DeleteResourceHold
     * @summary Remove a resource hold, as if it had never been there
     * @request DELETE:/api/v1/resource-holds/{id}
     * @secure
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `404` `(ResponseErrorDto)` Not Found
     * @response `422` `(ResponseErrorDto)` Unprocessable Entity
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `void`
     */
    deleteResourceHold: (id: string, params: RequestParams = {}) =>
      this.http.request<any, ResponseErrorDto | void>({
        path: `/api/v1/resource-holds/${id}`,
        method: "DELETE",
        secure: true,
        ...params,
      }),

    /**
     * @description QR flow: the static QR at the door opens the portal page, which calls this endpoint with the member’s own token (method=qr; memberId omitted). Staff check any member in (method=manual) and may force `visitor`/`trial` and set `checkedInAt`/`checkedOutAt` to record a past visit (authorization is evaluated at `checkedInAt`). Authorization walks §6.2 in order: 24/7 entitlement → business-hours entitlement → half-day credit (consumed FIFO, atomic with the check-in; a same-half-day return consumes nothing) → forced → precise denial.
     *
     * @tags Attendance
     * @name CheckIn
     * @summary Check a member in (§6.2 authorization)
     * @request POST:/api/v1/checkins
     * @secure
     * @response `201` `(CheckinDto)` 201
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403 403
     * @response `409` `(ResponseErrorDto)` Conflict
     * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `CheckinDto`
     */
    checkIn: (data: CreateCheckinDto, params: RequestParams = {}) =>
      this.http.request<CheckinDto, ResponseErrorDto | CheckinDto>({
        path: `/api/v1/checkins`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
 * @description Staff/admin only. Filter by from/to/memberId and `open=true` (visits still running); `q` matches member name and email.
 *
 * @tags Attendance
 * @name ListCheckins
 * @summary List check-ins
 * @request GET:/api/v1/checkins
 * @secure
 * @response `200` `{
    results: Array<CheckinDto>,
    meta: PageMetaDto,

}` 200
 * @response `401` `(ResponseErrorDto)` 401 Unauthorized
 * @response `403` `((ResponseErrorDto))` 403 403
 * @response `422` `(ResponseErrorDto)` Unprocessable Entity
 * @response `429` `(ResponseErrorDto)` Too Many Requests
 * @response `500` `(ResponseErrorDto)` Internal Server Error
 * @response `default` `void`
 */
    listCheckins: (query: ListCheckinsParams, params: RequestParams = {}) =>
      this.http.request<
        {
          results: Array<CheckinDto>;
          meta: PageMetaDto;
        },
        ResponseErrorDto | void
      >({
        path: `/api/v1/checkins`,
        method: "GET",
        query: query,
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * @description Staff may set `checkedOutAt`. A visit paid with a half-day credit that began before 13:00 and ends after it spends a second credit; when none is left the visit still closes and nothing is spent.
     *
     * @tags Attendance
     * @name CheckOut
     * @summary Check out (close the presence interval)
     * @request POST:/api/v1/checkins/{id}/checkout
     * @secure
     * @response `200` `(CheckinDto)` 200
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `(ResponseErrorDto)` 403 403 Forbidden
     * @response `404` `(ResponseErrorDto)` Not Found
     * @response `409` `(ResponseErrorDto)` Conflict
     * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `CheckinDto`
     */
    checkOut: (id: string, data: CheckOutDto, params: RequestParams = {}) =>
      this.http.request<CheckinDto, ResponseErrorDto | CheckinDto>({
        path: `/api/v1/checkins/${id}/checkout`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * @description Staff/admin only. Visitor and trial-day check-ins so far. Nothing is refused on them: staff decide about a second trial day.
     *
     * @tags Attendance
     * @name GetVisitHistory
     * @summary How often somebody came for free
     * @request GET:/api/v1/checkins/history
     * @secure
     * @response `200` `(VisitHistoryDto)` 200
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `422` `(ResponseErrorDto)` Unprocessable Entity
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `VisitHistoryDto`
     */
    getVisitHistory: (query: GetVisitHistoryParams, params: RequestParams = {}) =>
      this.http.request<VisitHistoryDto, ResponseErrorDto | VisitHistoryDto>({
        path: `/api/v1/checkins/history`,
        method: "GET",
        query: query,
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * @description Staff/admin only. Says from when leaving uses a second half-day credit, and whether one is left.
     *
     * @tags Attendance
     * @name GetCheckoutTerms
     * @summary What the leaving time costs a visit
     * @request GET:/api/v1/checkins/{id}/checkout-terms
     * @secure
     * @response `200` `(CheckoutTermsDto)` 200
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `404` `(ResponseErrorDto)` Not Found
     * @response `422` `(ResponseErrorDto)` Unprocessable Entity
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `CheckoutTermsDto`
     */
    getCheckoutTerms: (id: string, params: RequestParams = {}) =>
      this.http.request<CheckoutTermsDto, ResponseErrorDto | CheckoutTermsDto>({
        path: `/api/v1/checkins/${id}/checkout-terms`,
        method: "GET",
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * @description Staff/admin only, and nothing is saved. Takes the same times as the correction and answers how many half-day credits it would spend or give back, and whether one is left. Without one the correction is still accepted and the extra half-day stays unpaid.
     *
     * @tags Attendance
     * @name GetCorrectionTerms
     * @summary What corrected times cost a visit
     * @request GET:/api/v1/checkins/{id}/correction-terms
     * @secure
     * @response `200` `(CorrectionTermsDto)` 200
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `404` `(ResponseErrorDto)` Not Found
     * @response `409` `(ResponseErrorDto)` Conflict
     * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `CorrectionTermsDto`
     */
    getCorrectionTerms: ({ id, ...query }: GetCorrectionTermsParams, params: RequestParams = {}) =>
      this.http.request<CorrectionTermsDto, ResponseErrorDto | CorrectionTermsDto>({
        path: `/api/v1/checkins/${id}/correction-terms`,
        method: "GET",
        query: query,
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * @description Staff/admin only, for a visit entered for the wrong person. Gives the credits back, then checks the new person in at the same times under the usual rules, all in one step: a refusal changes nothing. The visit keeps its id, so asking again is harmless.
     *
     * @tags Attendance
     * @name ChangeVisitPerson
     * @summary Enter a visit for somebody else instead
     * @request POST:/api/v1/checkins/{id}/person
     * @secure
     * @response `200` `(CheckinDto)` 200
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403 403
     * @response `404` `((ResponseErrorDto))` 404
     * @response `409` `(ResponseErrorDto)` Conflict
     * @response `422` `(ResponseErrorDto)` Unprocessable Entity
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `CheckinDto`
     */
    changeVisitPerson: (id: string, data: ChangeVisitPersonDto, params: RequestParams = {}) =>
      this.http.request<CheckinDto, ResponseErrorDto | CheckinDto>({
        path: `/api/v1/checkins/${id}/person`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * @description Staff/admin only. The arrival stays on its day. The half-day credits of the day follow the new times: one is spent or given back.
     *
     * @tags Attendance
     * @name UpdateCheckin
     * @summary Correct when a visit began or ended
     * @request PATCH:/api/v1/checkins/{id}
     * @secure
     * @response `200` `(CheckinDto)` 200
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `404` `(ResponseErrorDto)` Not Found
     * @response `409` `(ResponseErrorDto)` Conflict
     * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `CheckinDto`
     */
    updateCheckin: (id: string, data: UpdateCheckinDto, params: RequestParams = {}) =>
      this.http.request<CheckinDto, ResponseErrorDto | CheckinDto>({
        path: `/api/v1/checkins/${id}`,
        method: "PATCH",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * @description Staff/admin only. Its half-day credits are given back, except one that also paid for another visit of the same half-day.
     *
     * @tags Attendance
     * @name DeleteCheckin
     * @summary Delete a visit entered by mistake
     * @request DELETE:/api/v1/checkins/{id}
     * @secure
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `404` `(ResponseErrorDto)` Not Found
     * @response `422` `(ResponseErrorDto)` Unprocessable Entity
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `void`
     */
    deleteCheckin: (id: string, params: RequestParams = {}) =>
      this.http.request<any, ResponseErrorDto | void>({
        path: `/api/v1/checkins/${id}`,
        method: "DELETE",
        secure: true,
        ...params,
      }),

    /**
     * @description Hourly buckets of concurrent presence intervals (open check-ins count until now) against the location’s active hot-desk capacity. granularity=day returns per-day PEAK hourly concurrency plus total check-ins, by day in Africa/Tunis: ask from the first instant of the first Tunis day to the last instant of the last one. `bucket` is then that day as a label, `YYYY-MM-DDT00:00:00.000Z`. Bookable-room utilization arrives with Phase 4 bookings.
     *
     * @tags Attendance
     * @name GetOccupancy
     * @summary Occupancy: concurrent check-ins vs hot-desk capacity
     * @request GET:/api/v1/attendance/occupancy
     * @secure
     * @response `200` `(OccupancyBucketDto)` 200
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `Array<OccupancyBucketDto>`
     */
    getOccupancy: (query: GetOccupancyParams, params: RequestParams = {}) =>
      this.http.request<OccupancyBucketDto, ResponseErrorDto | Array<OccupancyBucketDto>>({
        path: `/api/v1/attendance/occupancy`,
        method: "GET",
        query: query,
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * @description People checked in now, and memberships holding a daily seat on the given day, against the open-space capacity. A warning for staff: no check-in or sale is refused on it.
     *
     * @tags Attendance
     * @name GetSeats
     * @summary Open-space seats, taken and sold
     * @request GET:/api/v1/attendance/seats
     * @secure
     * @response `200` `(SeatsDto)` 200
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `422` `(ResponseErrorDto)` Unprocessable Entity Unprocessable Entity
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `SeatsDto`
     */
    getSeats: (query: GetSeatsParams, params: RequestParams = {}) =>
      this.http.request<SeatsDto, ResponseErrorDto | SeatsDto>({
        path: `/api/v1/attendance/seats`,
        method: "GET",
        query: query,
        secure: true,
        format: "json",
        ...params,
      }),

    /**
 * @description Staff/admin see everything; member-role callers see their own and their employer company's bookings. Filters: resourceId, status, source, memberId, companyId, isFree, and from/to (interval overlap — a booking matches when it touches the range). `q` searches title, notes and the customer name. createdFrom/createdTo filter when the request CAME IN rather than when the room is used, and sortBy=createdAt orders by it — the Monday-morning "what arrived over the weekend" view. Staff also get `unpaidTtc`, what is still to be paid on each.
 *
 * @tags Bookings
 * @name ListBookings
 * @summary List bookings
 * @request GET:/api/v1/bookings
 * @secure
 * @response `200` `{
    results: Array<BookingDto>,
    meta: PageMetaDto,

}` 200
 * @response `401` `(ResponseErrorDto)` 401 Unauthorized
 * @response `403` `((ResponseErrorDto))` 403 403
 * @response `422` `(ResponseErrorDto)` Unprocessable Entity
 * @response `429` `(ResponseErrorDto)` Too Many Requests
 * @response `500` `(ResponseErrorDto)` Internal Server Error
 * @response `default` `void`
 */
    listBookings: (query: ListBookingsParams, params: RequestParams = {}) =>
      this.http.request<
        {
          results: Array<BookingDto>;
          meta: PageMetaDto;
        },
        ResponseErrorDto | void
      >({
        path: `/api/v1/bookings`,
        method: "GET",
        query: query,
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * @description Members book for themselves (source=portal); staff book for any member XOR company XOR `newPerson`, who is added with the booking or not at all (source=staff). Pricing: room_hour credits first (scope from the GRANTS the membership holds — a wildcard grant covers any type — drained soonest-expiring first), remainder at the member rate — or the visitor rate without a membership. price_ht is NULL when fully credit-covered. Conflicts are impossible at the database level (GiST exclusion constraint). Staff may pass isFree + freeReason: no credits are consumed and no charges written (room and extras alike). Staff may send a `voucherCode` instead of a `discountId`: it is used when it wins the price, and stays open when another discount takes off more, which `voucherCode` null in the answer says.
     *
     * @tags Bookings
     * @name CreateBooking
     * @summary Create a booking (§6.3 credit-first pricing)
     * @request POST:/api/v1/bookings
     * @secure
     * @response `201` `(BookingDto)` 201
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403 403
     * @response `404` `((ResponseErrorDto))` 404
     * @response `409` `((ResponseErrorDto))` 409
     * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `BookingDto`
     */
    createBooking: (data: CreateBookingDto, params: RequestParams = {}) =>
      this.http.request<BookingDto, ResponseErrorDto | BookingDto>({
        path: `/api/v1/bookings`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * @description Staff/admin only. Takes the filters of the list, except `status`. Keys: every status, and `upcoming`: confirmed and not over yet, also counted under `confirmed`. No amounts; those are in the stats.
     *
     * @tags Bookings
     * @name BookingCounts
     * @summary How many bookings each tab holds
     * @request GET:/api/v1/bookings/counts
     * @secure
     * @response `200` `(ListCountsDto)` 200
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `422` `(ResponseErrorDto)` Unprocessable Entity
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `ListCountsDto`
     */
    bookingCounts: (query: BookingCountsParams, params: RequestParams = {}) =>
      this.http.request<ListCountsDto, ResponseErrorDto | ListCountsDto>({
        path: `/api/v1/bookings/counts`,
        method: "GET",
        query: query,
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * @description Staff/admin only — unlike the list, this is never scoped to a caller's own bookings, so it stays off the member role entirely. Counts for the list tabs and the summary cards, computed in the database. Takes the same filters as the list except `status` — the counts are the per-status breakdown, so filtering by it would collapse them. Every status is present, zero included. Because `status` is not accepted, `total` and `bookedValueHt` NEVER narrow by it: on a status tab they still describe every row the other filters match, not the visible ones, and `bookedValueHt` sums cancelled and no-show bookings along with the rest. Label them accordingly — they are range totals, not tab totals. Also returns `byResource` (busiest room first) and `byWeek` — the last eight weeks, oldest first, always all eight, so a chart drawn from it keeps its shape. There is no weekly cancellation series: bookings have no cancelled_at column, and updated_at moves on any title or notes edit.
     *
     * @tags Bookings
     * @name GetBookingStats
     * @summary Booking counts, values and weekly trend
     * @request GET:/api/v1/bookings/stats
     * @secure
     * @response `200` `(BookingStatsDto)` 200
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `422` `(ResponseErrorDto)` Unprocessable Entity
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `BookingStatsDto`
     */
    getBookingStats: (query: GetBookingStatsParams, params: RequestParams = {}) =>
      this.http.request<BookingStatsDto, ResponseErrorDto | BookingStatsDto>({
        path: `/api/v1/bookings/stats`,
        method: "GET",
        query: query,
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * @description Everything one grid needs in a single read: per bookable room, its header summary, its bookable windows per local day, and its pending and confirmed bookings as blocks. `from` is inclusive and `to` is exclusive, so a one-day grid is midnight to midnight. Range ≤ 31 days. The grid covers one location — its timezone is on the envelope.
     *
     * @tags Bookings
     * @name GetBookingCalendar
     * @summary Calendar grid: rooms, windows and blocks
     * @request GET:/api/v1/bookings/calendar
     * @secure
     * @response `200` `(BookingCalendarDto)` 200
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `404` `(ResponseErrorDto)` Not Found
     * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `BookingCalendarDto`
     */
    getBookingCalendar: (query: GetBookingCalendarParams, params: RequestParams = {}) =>
      this.http.request<BookingCalendarDto, ResponseErrorDto | BookingCalendarDto>({
        path: `/api/v1/bookings/calendar`,
        method: "GET",
        query: query,
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Bookings
     * @name GetBooking
     * @summary Get a booking
     * @request GET:/api/v1/bookings/{id}
     * @secure
     * @response `200` `(BookingDto)` 200
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `(ResponseErrorDto)` 403 403 Forbidden
     * @response `404` `(ResponseErrorDto)` Not Found
     * @response `422` `(ResponseErrorDto)` Unprocessable Entity
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `BookingDto`
     */
    getBooking: (id: string, params: RequestParams = {}) =>
      this.http.request<BookingDto, ResponseErrorDto | BookingDto>({
        path: `/api/v1/bookings/${id}`,
        method: "GET",
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * @description Title, notes and guests anytime; staff may flag no_show after the start time, never on a cancelled booking. Passing startsAt AND endsAt reschedules: the slot is re-checked (ignoring this booking itself), the room is re-priced at the new duration and its credits and charges are reversed and re-applied. Passing extraIds replaces the extras ([] removes them all; omitted leaves them alone) and re-runs the money the same way. Extras that stay keep the prices they were booked at; only newly added ones are priced live. Passing discountId changes the booking's discount (docs/superpowers/plans/2026-08-29-booking-patch-discount.md): null removes it, an id resolves the same way as create's discountId and re-runs the money like an extraIds change for a CONFIRMED booking; a PENDING booking has no money yet, so only its stored snapshot is replaced. Passing isFree makes a CONFIRMED booking free (with freeReason: charges and credits are taken back) or paid (the room at its price of today). The resource cannot change — moving a booking between rooms is still cancel + rebook. The voucher of a booking stays while it wins the price, also past its last day; it opens again when it does not, when the booking is made free, or with `voucherCode` null, another voucher or a `discountId`. Members may edit inside the cancellation window.
     *
     * @tags Bookings
     * @name UpdateBooking
     * @summary Update a booking (metadata, no_show, reschedule, extras)
     * @request PATCH:/api/v1/bookings/{id}
     * @secure
     * @response `200` `(BookingDto)` 200
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403 403
     * @response `404` `((ResponseErrorDto))` 404
     * @response `409` `((ResponseErrorDto))` 409
     * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `BookingDto`
     */
    updateBooking: (id: string, data: UpdateBookingDto, params: RequestParams = {}) =>
      this.http.request<BookingDto, ResponseErrorDto | BookingDto>({
        path: `/api/v1/bookings/${id}`,
        method: "PATCH",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * @description Runs the exact create pipeline (validation + §6.3 pricing) and returns the quote — units, credits covered, remainder price and TTC total — without booking anything. The portal pre-flight; create re-computes the quote server-side. A voucher is checked, never used: `voucherApplies` says if the booking would use it.
     *
     * @tags Bookings
     * @name ValidateBooking
     * @summary Validate a booking (dry-run quote, nothing persisted)
     * @request POST:/api/v1/bookings/validate
     * @secure
     * @response `200` `(BookingQuoteDto)` 200
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403 403
     * @response `404` `((ResponseErrorDto))` 404
     * @response `409` `((ResponseErrorDto))` 409
     * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `BookingQuoteDto`
     */
    validateBooking: (data: CreateBookingDto, params: RequestParams = {}) =>
      this.http.request<BookingQuoteDto, ResponseErrorDto | BookingQuoteDto>({
        path: `/api/v1/bookings/validate`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * @description Staff-only. Takes the body of the change itself, makes it once without and once with the customer's credits, and undoes both. `newCredits` 0 means there is nothing to ask. Send the change with `useCredits: true` when the answer is yes; without it no new credits are used. The refusals are those of the change.
     *
     * @tags Bookings
     * @name GetCreateBookingCreditChoice
     * @summary What to ask about credits: create a booking
     * @request POST:/api/v1/bookings/credit-choice
     * @secure
     * @response `200` `(BookingCreditChoiceDto)` 200
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `422` `(ResponseErrorDto)` Unprocessable Entity
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `BookingCreditChoiceDto`
     */
    getCreateBookingCreditChoice: (data: CreateBookingDto, params: RequestParams = {}) =>
      this.http.request<BookingCreditChoiceDto, ResponseErrorDto | BookingCreditChoiceDto>({
        path: `/api/v1/bookings/credit-choice`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * @description Staff-only. Takes the body of the change itself, makes it once without and once with the customer's credits, and undoes both. `newCredits` 0 means there is nothing to ask. Send the change with `useCredits: true` when the answer is yes; without it no new credits are used. The refusals are those of the change.
     *
     * @tags Bookings
     * @name GetUpdateBookingCreditChoice
     * @summary What to ask about credits: update a booking
     * @request POST:/api/v1/bookings/{id}/credit-choice
     * @secure
     * @response `200` `(BookingCreditChoiceDto)` 200
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `422` `(ResponseErrorDto)` Unprocessable Entity
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `BookingCreditChoiceDto`
     */
    getUpdateBookingCreditChoice: (id: string, data: UpdateBookingDto, params: RequestParams = {}) =>
      this.http.request<BookingCreditChoiceDto, ResponseErrorDto | BookingCreditChoiceDto>({
        path: `/api/v1/bookings/${id}/credit-choice`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * @description Staff-only. Takes the body of the change itself, makes it once without and once with the customer's credits, and undoes both. `newCredits` 0 means there is nothing to ask. Send the change with `useCredits: true` when the answer is yes; without it no new credits are used. The refusals are those of the change.
     *
     * @tags Bookings
     * @name GetConfirmBookingCreditChoice
     * @summary What to ask about credits: confirm a booking
     * @request POST:/api/v1/bookings/{id}/confirm/credit-choice
     * @secure
     * @response `200` `(BookingCreditChoiceDto)` 200
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `422` `(ResponseErrorDto)` Unprocessable Entity
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `BookingCreditChoiceDto`
     */
    getConfirmBookingCreditChoice: (id: string, data: ConfirmBookingDto, params: RequestParams = {}) =>
      this.http.request<BookingCreditChoiceDto, ResponseErrorDto | BookingCreditChoiceDto>({
        path: `/api/v1/bookings/${id}/confirm/credit-choice`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * @description Staff-only. `use` says what paying with credits would do to a confirmed booking that has not started, `giveBack` what paying in money again would do. Each is null when it is not possible. Nothing is saved.
     *
     * @tags Bookings
     * @name GetBookingCreditOptions
     * @summary What can change about the credits of a booking
     * @request GET:/api/v1/bookings/{id}/credits
     * @secure
     * @response `200` `(BookingCreditOptionsDto)` 200
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `404` `(ResponseErrorDto)` Not Found
     * @response `422` `(ResponseErrorDto)` Unprocessable Entity
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `BookingCreditOptionsDto`
     */
    getBookingCreditOptions: (id: string, params: RequestParams = {}) =>
      this.http.request<BookingCreditOptionsDto, ResponseErrorDto | BookingCreditOptionsDto>({
        path: `/api/v1/bookings/${id}/credits`,
        method: "GET",
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * @description Staff-only, for a confirmed booking that is not free and has not started. true uses all the credits that fit, on top of those it uses; false gives back those it uses and charges the room. The time and the extras stay.
     *
     * @tags Bookings
     * @name SetBookingCredits
     * @summary Pay a booking with credits, or in money again
     * @request PUT:/api/v1/bookings/{id}/credits
     * @secure
     * @response `200` `(BookingDto)` 200
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `404` `(ResponseErrorDto)` Not Found
     * @response `409` `((ResponseErrorDto))` 409
     * @response `422` `(ResponseErrorDto)` Unprocessable Entity
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `BookingDto`
     */
    setBookingCredits: (id: string, data: SetBookingCreditsDto, params: RequestParams = {}) =>
      this.http.request<BookingDto, ResponseErrorDto | BookingDto>({
        path: `/api/v1/bookings/${id}/credits`,
        method: "PUT",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * @description Staff cancel anytime; members while now < startsAt − the resource's cancellationHours. The booking’s consumed credits are restored (the linked ledger rows are removed) and its charge is deleted when not yet invoiced. Cancelled bookings free the slot. An optional `reason` is kept on the booking for staff and sent to nobody. Its voucher can be used again, also when the booking was invoiced. With `closeLead`, staff also close the open lead of a website request as lost, with the same reason; without it the lead stays as it is.
     *
     * @tags Bookings
     * @name CancelBooking
     * @summary Cancel a booking (refunds credits, voids uninvoiced charge)
     * @request POST:/api/v1/bookings/{id}/cancel
     * @secure
     * @response `200` `(BookingDto)` 200
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403 403
     * @response `409` `(ResponseErrorDto)` Conflict
     * @response `422` `(ResponseErrorDto)` Unprocessable Entity
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `BookingDto`
     */
    cancelBooking: (id: string, data?: CancelBookingDto, params: RequestParams = {}) =>
      this.http.request<BookingDto, ResponseErrorDto | BookingDto>({
        path: `/api/v1/bookings/${id}/cancel`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * @description Staff-only, on a confirmed booking, from its day in Tunis on. Marking twice keeps the first time. It is not a check-in: nobody is counted in the space and no entitlement or credit is used.
     *
     * @tags Bookings
     * @name SetBookingArrival
     * @summary Mark the people of a booking as arrived, or take it back
     * @request PUT:/api/v1/bookings/{id}/arrival
     * @secure
     * @response `200` `(BookingDto)` 200
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `404` `(ResponseErrorDto)` Not Found
     * @response `409` `(ResponseErrorDto)` Conflict
     * @response `422` `(ResponseErrorDto)` Unprocessable Entity Unprocessable Entity
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `BookingDto`
     */
    setBookingArrival: (id: string, data: SetArrivalDto, params: RequestParams = {}) =>
      this.http.request<BookingDto, ResponseErrorDto | BookingDto>({
        path: `/api/v1/bookings/${id}/arrival`,
        method: "PUT",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * @description Staff-only. The booking is again what it was before it was marked: confirmed, or a request still waiting for an answer. Marking it freed the slot, so the slot is checked again. No charge or credit moves.
     *
     * @tags Bookings
     * @name UndoNoShow
     * @summary Take a no-show mark back
     * @request POST:/api/v1/bookings/{id}/undo-no-show
     * @secure
     * @response `200` `(BookingDto)` 200
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `404` `(ResponseErrorDto)` Not Found
     * @response `409` `((ResponseErrorDto))` 409
     * @response `422` `(ResponseErrorDto)` Unprocessable Entity
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `BookingDto`
     */
    undoNoShow: (id: string, params: RequestParams = {}) =>
      this.http.request<BookingDto, ResponseErrorDto | BookingDto>({
        path: `/api/v1/bookings/${id}/undo-no-show`,
        method: "POST",
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * @description Staff-only. Its status and its price with and without credits. Refused for the same reasons as bringing it back. Nothing is saved.
     *
     * @tags Bookings
     * @name GetBringBackPreview
     * @summary What bringing a cancelled booking back would do
     * @request GET:/api/v1/bookings/{id}/bring-back
     * @secure
     * @response `200` `(BringBackPreviewDto)` 200
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `404` `(ResponseErrorDto)` Not Found
     * @response `409` `((ResponseErrorDto))` 409
     * @response `422` `(ResponseErrorDto)` Unprocessable Entity
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `BringBackPreviewDto`
     */
    getBringBackPreview: (id: string, params: RequestParams = {}) =>
      this.http.request<BringBackPreviewDto, ResponseErrorDto | BringBackPreviewDto>({
        path: `/api/v1/bookings/${id}/bring-back`,
        method: "GET",
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * @description Staff-only. The booking is again what it was: confirmed, or a request waiting for an answer. The time must still be free. The room, its discount and the extras cost what was agreed. A refund nobody issued yet is dropped and the first bill counts again; otherwise it is charged again. Its voucher is used again when it is still open. One cancelled before all this was kept waits for an answer, at the price of today.
     *
     * @tags Bookings
     * @name BringBackBooking
     * @summary Bring a cancelled booking back
     * @request POST:/api/v1/bookings/{id}/bring-back
     * @secure
     * @response `200` `(BookingDto)` 200
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `404` `(ResponseErrorDto)` Not Found
     * @response `409` `((ResponseErrorDto))` 409
     * @response `422` `(ResponseErrorDto)` Unprocessable Entity
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `BookingDto`
     */
    bringBackBooking: (id: string, data: BringBackBookingDto, params: RequestParams = {}) =>
      this.http.request<BookingDto, ResponseErrorDto | BookingDto>({
        path: `/api/v1/bookings/${id}/bring-back`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * @description Staff-only. Re-checks availability, prices the booking per §6.3 (typically the visitor rate → a booking charge) and flips it to confirmed — from then on it blocks the slot. The open lead the website request created moves to won. Optional body { isFree, freeReason } confirms a partner request as complimentary. A `voucherCode` is used when it wins the price.
     *
     * @tags Bookings
     * @name ConfirmBooking
     * @summary Staff confirmation of website booking requests.
     * @request POST:/api/v1/bookings/{id}/confirm
     * @secure
     * @response `200` `(BookingDto)` 200
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `404` `((ResponseErrorDto))` 404
     * @response `409` `((ResponseErrorDto))` 409
     * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `BookingDto`
     */
    confirmBooking: (id: string, data?: ConfirmBookingDto, params: RequestParams = {}) =>
      this.http.request<BookingDto, ResponseErrorDto | BookingDto>({
        path: `/api/v1/bookings/${id}/confirm`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * @description Staff-only. The booking with its room, the icons of its extras, the credits it used and what can change about them, what was typed with a website request, and the day of the room.
     *
     * @tags Bookings
     * @name GetBookingDetails
     * @summary One answer for the panel of a booking, instead of a call for each part of it.
     * @request GET:/api/v1/bookings/{id}/details
     * @secure
     * @response `200` `(BookingDetailsDto)` 200
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `404` `(ResponseErrorDto)` Not Found
     * @response `422` `(ResponseErrorDto)` Unprocessable Entity
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `BookingDetailsDto`
     */
    getBookingDetails: (id: string, params: RequestParams = {}) =>
      this.http.request<BookingDetailsDto, ResponseErrorDto | BookingDetailsDto>({
        path: `/api/v1/bookings/${id}/details`,
        method: "GET",
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * @description Bookable windows per day (booking_times, falling back to the location opening hours, minus closed days) plus booked slots, pending or confirmed, clipped to the range (≤ 31 days). `from` is inclusive and `to` is exclusive, so a week is midnight to midnight — the day `to` lands on is not part of the range. Clients render free slots; the server re-validates at create time. The response carries the resource location's IANA `timezone`; the `days[]` windows ("08:00") are wall-clock in that zone, not UTC. `excludeBookingId` drops one booking from the booked slots — pass the booking being rescheduled so its own current slot reads as free.
     *
     * @tags Resources
     * @name GetResourceAvailability
     * @summary Resource availability (windows + booked slots)
     * @request GET:/api/v1/resources/{id}/availability
     * @secure
     * @response `200` `(AvailabilityDto)` 200
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `404` `(ResponseErrorDto)` Not Found
     * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `AvailabilityDto`
     */
    getResourceAvailability: ({ id, ...query }: GetResourceAvailabilityParams, params: RequestParams = {}) =>
      this.http.request<AvailabilityDto, ResponseErrorDto | AvailabilityDto>({
        path: `/api/v1/resources/${id}/availability`,
        method: "GET",
        query: query,
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * @description Staff-only. Those that are over are left out.
     *
     * @tags Room blocks
     * @name ListRoomBlocks
     * @summary Times a room is out of use, earliest first
     * @request GET:/api/v1/room-blocks
     * @secure
     * @response `200` `Array<RoomBlockDto>`
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `422` `(ResponseErrorDto)` Unprocessable Entity
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `Array<RoomBlockDto>`
     */
    listRoomBlocks: (query: ListRoomBlocksParams, params: RequestParams = {}) =>
      this.http.request<Array<RoomBlockDto>, ResponseErrorDto | Array<RoomBlockDto>>({
        path: `/api/v1/room-blocks`,
        method: "GET",
        query: query,
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * @description Staff-only. Nobody can book the room then, on the website either, where the time only shows as taken. A booking or a request that holds part of the time has to be moved or cancelled first.
     *
     * @tags Room blocks
     * @name CreateRoomBlock
     * @summary Take a room out of use for a time
     * @request POST:/api/v1/room-blocks
     * @secure
     * @response `201` `(RoomBlockDto)` 201
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `404` `(ResponseErrorDto)` Not Found
     * @response `409` `((ResponseErrorDto))` 409
     * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `RoomBlockDto`
     */
    createRoomBlock: (data: CreateRoomBlockDto, params: RequestParams = {}) =>
      this.http.request<RoomBlockDto, ResponseErrorDto | RoomBlockDto>({
        path: `/api/v1/room-blocks`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Room blocks
     * @name UpdateRoomBlock
     * @summary Change the time or the reason of a room block
     * @request PATCH:/api/v1/room-blocks/{id}
     * @secure
     * @response `200` `(RoomBlockDto)` 200
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `404` `(ResponseErrorDto)` Not Found
     * @response `409` `((ResponseErrorDto))` 409
     * @response `422` `(ResponseErrorDto)` Unprocessable Entity Unprocessable Entity
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `RoomBlockDto`
     */
    updateRoomBlock: (id: string, data: UpdateRoomBlockDto, params: RequestParams = {}) =>
      this.http.request<RoomBlockDto, ResponseErrorDto | RoomBlockDto>({
        path: `/api/v1/room-blocks/${id}`,
        method: "PATCH",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Room blocks
     * @name DeleteRoomBlock
     * @summary Remove a room block, so the time can be booked again
     * @request DELETE:/api/v1/room-blocks/{id}
     * @secure
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `404` `(ResponseErrorDto)` Not Found
     * @response `422` `(ResponseErrorDto)` Unprocessable Entity
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `void`
     */
    deleteRoomBlock: (id: string, params: RequestParams = {}) =>
      this.http.request<any, ResponseErrorDto | void>({
        path: `/api/v1/room-blocks/${id}`,
        method: "DELETE",
        secure: true,
        ...params,
      }),

    /**
 * @description Pipeline view. Filter by stage, interest, source or memberId; `q` searches the name, email and phone of the person, and the name, phone and company typed with a request. `awaitingBooking=false` leaves out the new leads whose website booking still waits for an answer, because staff answer those as a booking. Filter by creation time with createdFrom/createdTo (ISO instants, upper bound exclusive). They are instants rather than dates because an opportunity has no location and therefore no timezone in which to define a day — the client decides what day it means.
 *
 * @tags CRM
 * @name ListOpportunities
 * @summary List opportunities
 * @request GET:/api/v1/opportunities
 * @secure
 * @response `200` `{
    results: Array<OpportunityDto>,
    meta: PageMetaDto,

}` 200
 * @response `401` `(ResponseErrorDto)` 401 Unauthorized
 * @response `403` `((ResponseErrorDto))` 403 403
 * @response `422` `(ResponseErrorDto)` Unprocessable Entity
 * @response `429` `(ResponseErrorDto)` Too Many Requests
 * @response `500` `(ResponseErrorDto)` Internal Server Error
 * @response `default` `void`
 */
    listOpportunities: (query: ListOpportunitiesParams, params: RequestParams = {}) =>
      this.http.request<
        {
          results: Array<OpportunityDto>;
          meta: PageMetaDto;
        },
        ResponseErrorDto | void
      >({
        path: `/api/v1/opportunities`,
        method: "GET",
        query: query,
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * @description Always attached to a member record, an existing one or `newPerson`, who is added with it or not at all; an open opportunity makes its member a `lead`. The website booking-request flow also creates opportunities automatically.
     *
     * @tags CRM
     * @name CreateOpportunity
     * @summary Create an opportunity
     * @request POST:/api/v1/opportunities
     * @secure
     * @response `201` `(OpportunityDto)` 201
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `409` `(ResponseErrorDto)` Conflict
     * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `OpportunityDto`
     */
    createOpportunity: (data: CreateOpportunityDto, params: RequestParams = {}) =>
      this.http.request<OpportunityDto, ResponseErrorDto | OpportunityDto>({
        path: `/api/v1/opportunities`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * @description What the filters above the list need, in one request: per stage, how many leads and what they are worth, and every source present in the data with its count. Totals, the open/won/lost split and the pipeline all follow from the stage rows. Accepts the same filters as the list (q, stage, interest, source, memberId, awaitingBooking and the created range), so the numbers match the rows on screen. Every stage is present, zero included; sources are those that exist, busiest first; and byWeek carries the last eight weeks of leads opened, won and lost, always all eight so a quiet week reads as zero rather than going missing. Filter by creation time with createdFrom/createdTo (ISO instants, upper bound exclusive). They are instants rather than dates because an opportunity has no location and therefore no timezone in which to define a day — the client decides what day it means.
     *
     * @tags CRM
     * @name OpportunityStats
     * @summary Pipeline totals
     * @request GET:/api/v1/opportunities/stats
     * @secure
     * @response `200` `(OpportunityStatsDto)` 200
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `422` `(ResponseErrorDto)` Unprocessable Entity
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `OpportunityStatsDto`
     */
    opportunityStats: (query: OpportunityStatsParams, params: RequestParams = {}) =>
      this.http.request<OpportunityStatsDto, ResponseErrorDto | OpportunityStatsDto>({
        path: `/api/v1/opportunities/stats`,
        method: "GET",
        query: query,
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * @description The same object as a row of the list.
     *
     * @tags CRM
     * @name GetOpportunity
     * @summary Get an opportunity
     * @request GET:/api/v1/opportunities/{id}
     * @secure
     * @response `200` `(OpportunityDto)` 200
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `404` `(ResponseErrorDto)` Not Found
     * @response `422` `(ResponseErrorDto)` Unprocessable Entity
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `OpportunityDto`
     */
    getOpportunity: (id: string, params: RequestParams = {}) =>
      this.http.request<OpportunityDto, ResponseErrorDto | OpportunityDto>({
        path: `/api/v1/opportunities/${id}`,
        method: "GET",
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * @description Moving the stage to won/lost stamps closedAt; moving it back out clears it. `lostReason` is kept only while the stage is lost.
     *
     * @tags CRM
     * @name UpdateOpportunity
     * @summary Update an opportunity
     * @request PATCH:/api/v1/opportunities/{id}
     * @secure
     * @response `200` `(OpportunityDto)` 200
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `404` `(ResponseErrorDto)` Not Found
     * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `OpportunityDto`
     */
    updateOpportunity: (id: string, data: UpdateOpportunityDto, params: RequestParams = {}) =>
      this.http.request<OpportunityDto, ResponseErrorDto | OpportunityDto>({
        path: `/api/v1/opportunities/${id}`,
        method: "PATCH",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * @description ONE transaction: creates the membership from the opportunity (requested plan, extras, quoted plan-fee figure), grants its initial credits and charges, and marks the opportunity won. Those credits also pay for the bookings in creditBookingIds, earliest first. When the opportunity names a space it is assigned from day one (assignable resources only, for now); when it names none the membership is created anyway and `assignment` comes back null, for staff to assign later. The request carries the dates, the discounts and those bookings — to change what is sold, PATCH the opportunity first.
     *
     * @tags Onboarding
     * @name OnboardLead
     * @summary Onboard a lead (opportunity → membership + assignment)
     * @request POST:/api/v1/onboarding
     * @secure
     * @response `201` `(OnboardingResultDto)` 201
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `404` `((ResponseErrorDto))` 404
     * @response `409` `((ResponseErrorDto))` 409
     * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `OnboardingResultDto`
     */
    onboardLead: (data: OnboardLeadDto, params: RequestParams = {}) =>
      this.http.request<OnboardingResultDto, ResponseErrorDto | OnboardingResultDto>({
        path: `/api/v1/onboarding`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * @description Prices the membership the opportunity would become — the first cycle's plan fee and extras at list price, the discount lines for the discounts as sent, the same as in POST /onboarding, the deposits (never discounted, and labelled so) and the setup fee — exactly as the conversion will write them. The convert-lead drawer calls this as staff change the discounts; the conversion re-computes everything itself.
     *
     * @tags Onboarding
     * @name QuoteOnboarding
     * @summary Quote a lead conversion (dry-run, nothing persisted)
     * @request POST:/api/v1/onboarding/quote
     * @secure
     * @response `200` `(MembershipQuoteDto)` 200
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `404` `((ResponseErrorDto))` 404
     * @response `409` `((ResponseErrorDto))` 409
     * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `MembershipQuoteDto`
     */
    quoteOnboarding: (data: OnboardingQuoteDto, params: RequestParams = {}) =>
      this.http.request<MembershipQuoteDto, ResponseErrorDto | MembershipQuoteDto>({
        path: `/api/v1/onboarding/quote`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * @description What POST /memberships would charge for these terms: the first cycle with its discounts, the deposits and the setup fee, line by line, each with its VAT. The totals come with VAT, and stampDuty is what an invoice adds on top. Forms show this instead of working the price out themselves; the sale computes it again. usualNetHt is the price once free time and discounts for a number of bills are used up. A voucher is checked, not used.
     *
     * @tags Memberships
     * @name QuoteMembership
     * @summary Price a membership sale (dry-run, nothing persisted)
     * @request POST:/api/v1/memberships/quote
     * @secure
     * @response `200` `(MembershipQuoteDto)` 200
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `404` `((ResponseErrorDto))` 404
     * @response `409` `((ResponseErrorDto))` 409
     * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `MembershipQuoteDto`
     */
    quoteMembership: (data: QuoteMembershipDto, params: RequestParams = {}) =>
      this.http.request<MembershipQuoteDto, ResponseErrorDto | MembershipQuoteDto>({
        path: `/api/v1/memberships/quote`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * @description The member's upcoming confirmed bookings that the credits of the plan about to be sold could pay for, earliest first. Never listed: free ones, those that already spent credits and those on an issued invoice. Staff leave out the ones already paid and send the others as creditBookingIds to POST /memberships or POST /onboarding. Refuses what the sale itself would refuse.
     *
     * @tags Memberships
     * @name ListCoverableBookings
     * @summary Bookings a new plan could pay for (dry-run, nothing persisted)
     * @request POST:/api/v1/memberships/coverable-bookings
     * @secure
     * @response `200` `Array<CoverableBookingDto>`
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `422` `(ResponseErrorDto)` Unprocessable Entity Unprocessable Entity
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `Array<CoverableBookingDto>`
     */
    listCoverableBookings: (data: CoverableBookingsQueryDto, params: RequestParams = {}) =>
      this.http.request<Array<CoverableBookingDto>, ResponseErrorDto | Array<CoverableBookingDto>>({
        path: `/api/v1/memberships/coverable-bookings`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * @description Filters by day (`from` and `to`, both included), `category` and `q`, which looks in the description. `total` sums every match, not only this page, and is there for admins only.
     *
     * @tags Expenses
     * @name ListExpenses
     * @summary List expenses, newest first
     * @request GET:/api/v1/expenses
     * @secure
     * @response `200` `(ExpensePageDto)` 200
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `422` `(ResponseErrorDto)` Unprocessable Entity Unprocessable Entity
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `ExpensePageDto`
     */
    listExpenses: (query: ListExpensesParams, params: RequestParams = {}) =>
      this.http.request<ExpensePageDto, ResponseErrorDto | ExpensePageDto>({
        path: `/api/v1/expenses`,
        method: "GET",
        query: query,
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * @description Dated today and paid in cash unless said otherwise.
     *
     * @tags Expenses
     * @name CreateExpense
     * @summary Record an expense
     * @request POST:/api/v1/expenses
     * @secure
     * @response `201` `(ExpenseDto)` 201
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `404` `(ResponseErrorDto)` Not Found
     * @response `422` `(ResponseErrorDto)` Unprocessable Entity Unprocessable Entity
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `ExpenseDto`
     */
    createExpense: (data: CreateExpenseDto, params: RequestParams = {}) =>
      this.http.request<ExpenseDto, ResponseErrorDto | ExpenseDto>({
        path: `/api/v1/expenses`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * @description `from` and `to` are calendar days, both included.
     *
     * @tags Expenses
     * @name ExpenseStats
     * @summary Money spent in a date range (admin only)
     * @request GET:/api/v1/expenses/stats
     * @secure
     * @response `200` `(ExpenseStatsDto)` 200
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `422` `(ResponseErrorDto)` Unprocessable Entity Unprocessable Entity
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `ExpenseStatsDto`
     */
    expenseStats: (query: ExpenseStatsParams, params: RequestParams = {}) =>
      this.http.request<ExpenseStatsDto, ResponseErrorDto | ExpenseStatsDto>({
        path: `/api/v1/expenses/stats`,
        method: "GET",
        query: query,
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Expenses
     * @name UpdateExpense
     * @summary Change an expense
     * @request PATCH:/api/v1/expenses/{id}
     * @secure
     * @response `200` `(ExpenseDto)` 200
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `404` `((ResponseErrorDto))` 404
     * @response `422` `(ResponseErrorDto)` Unprocessable Entity Unprocessable Entity
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `ExpenseDto`
     */
    updateExpense: (id: string, data: UpdateExpenseDto, params: RequestParams = {}) =>
      this.http.request<ExpenseDto, ResponseErrorDto | ExpenseDto>({
        path: `/api/v1/expenses/${id}`,
        method: "PATCH",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * @description It leaves every list and total; the row is kept in the database.
     *
     * @tags Expenses
     * @name DeleteExpense
     * @summary Delete an expense
     * @request DELETE:/api/v1/expenses/{id}
     * @secure
     * @response `204` `void` 204
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `404` `(ResponseErrorDto)` Not Found
     * @response `422` `(ResponseErrorDto)` Unprocessable Entity
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `void`
     */
    deleteExpense: (id: string, params: RequestParams = {}) =>
      this.http.request<void, ResponseErrorDto | void>({
        path: `/api/v1/expenses/${id}`,
        method: "DELETE",
        secure: true,
        ...params,
      }),

    /**
 * No description
 *
 * @tags Expense Categories
 * @name ListExpenseCategories
 * @summary List expense categories in their set order
 * @request GET:/api/v1/expense-categories
 * @secure
 * @response `200` `{
    results: Array<ExpenseCategoryDto>,
    meta: PageMetaDto,

}` 200
 * @response `401` `(ResponseErrorDto)` 401 Unauthorized
 * @response `403` `((ResponseErrorDto))` 403 403
 * @response `422` `(ResponseErrorDto)` Unprocessable Entity
 * @response `429` `(ResponseErrorDto)` Too Many Requests
 * @response `500` `(ResponseErrorDto)` Internal Server Error
 * @response `default` `void`
 */
    listExpenseCategories: (query: ListExpenseCategoriesParams, params: RequestParams = {}) =>
      this.http.request<
        {
          results: Array<ExpenseCategoryDto>;
          meta: PageMetaDto;
        },
        ResponseErrorDto | void
      >({
        path: `/api/v1/expense-categories`,
        method: "GET",
        query: query,
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Expense Categories
     * @name CreateExpenseCategory
     * @summary Create an expense category (admin only)
     * @request POST:/api/v1/expense-categories
     * @secure
     * @response `201` `(ExpenseCategoryDto)` 201
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `409` `(ResponseErrorDto)` Conflict
     * @response `422` `(ResponseErrorDto)` Unprocessable Entity
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `ExpenseCategoryDto`
     */
    createExpenseCategory: (data: CreateExpenseCategoryDto, params: RequestParams = {}) =>
      this.http.request<ExpenseCategoryDto, ResponseErrorDto | ExpenseCategoryDto>({
        path: `/api/v1/expense-categories`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Expense Categories
     * @name GetExpenseCategory
     * @summary Get an expense category
     * @request GET:/api/v1/expense-categories/{id}
     * @secure
     * @response `200` `(ExpenseCategoryDto)` 200
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `404` `(ResponseErrorDto)` Not Found
     * @response `422` `(ResponseErrorDto)` Unprocessable Entity
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `ExpenseCategoryDto`
     */
    getExpenseCategory: (id: string, params: RequestParams = {}) =>
      this.http.request<ExpenseCategoryDto, ResponseErrorDto | ExpenseCategoryDto>({
        path: `/api/v1/expense-categories/${id}`,
        method: "GET",
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * @description A new name shows on old expenses too. `isDefault: true` takes the mark from the current default; `false` on that one is refused.
     *
     * @tags Expense Categories
     * @name UpdateExpenseCategory
     * @summary Change an expense category (admin only)
     * @request PATCH:/api/v1/expense-categories/{id}
     * @secure
     * @response `200` `(ExpenseCategoryDto)` 200
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `404` `(ResponseErrorDto)` Not Found
     * @response `409` `(ResponseErrorDto)` Conflict
     * @response `422` `(ResponseErrorDto)` Unprocessable Entity Unprocessable Entity
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `ExpenseCategoryDto`
     */
    updateExpenseCategory: (id: string, data: UpdateExpenseCategoryDto, params: RequestParams = {}) =>
      this.http.request<ExpenseCategoryDto, ResponseErrorDto | ExpenseCategoryDto>({
        path: `/api/v1/expense-categories/${id}`,
        method: "PATCH",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * @description Same engine as /attendance/occupancy, gated to the owner: concurrent check-ins vs hot-desk capacity per hour/day. A day is a day in Africa/Tunis: ask from its first to its last instant.
     *
     * @tags Analytics
     * @name AnalyticsOccupancy
     * @summary Occupancy analytics (admin)
     * @request GET:/api/v1/analytics/occupancy
     * @secure
     * @response `200` `Array<OccupancyBucketDto>` 200
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `Array<OccupancyBucketDto>`
     */
    analyticsOccupancy: (query: AnalyticsOccupancyParams, params: RequestParams = {}) =>
      this.http.request<Array<OccupancyBucketDto>, ResponseErrorDto | Array<OccupancyBucketDto>>({
        path: `/api/v1/analytics/occupancy`,
        method: "GET",
        query: query,
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * @description HT/VAT/TTC sums in dinars (TND). group_by=plan buckets membership-linked charges by the name their plan has today; other charges by kind. `deposit` charges are left out: a deposit may have to be given back.
     *
     * @tags Analytics
     * @name AnalyticsRevenue
     * @summary Revenue by month, day or plan (accrual over charges)
     * @request GET:/api/v1/analytics/revenue
     * @secure
     * @response `200` `Array<RevenueBucketDto>` 200
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `Array<RevenueBucketDto>`
     */
    analyticsRevenue: (query: AnalyticsRevenueParams, params: RequestParams = {}) =>
      this.http.request<Array<RevenueBucketDto>, ResponseErrorDto | Array<RevenueBucketDto>>({
        path: `/api/v1/analytics/revenue`,
        method: "GET",
        query: query,
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * @description Payments by payment date, refunds by their own date, in Tunis time. `receivedTtc` is the figure of GET /payments/stats. One row per month of the range, zeros included.
     *
     * @tags Analytics
     * @name AnalyticsReceived
     * @summary Money received by month and method (admin)
     * @request GET:/api/v1/analytics/received
     * @secure
     * @response `200` `Array<ReceivedMonthDto>` 200
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `Array<ReceivedMonthDto>`
     */
    analyticsReceived: (query: AnalyticsReceivedParams, params: RequestParams = {}) =>
      this.http.request<Array<ReceivedMonthDto>, ResponseErrorDto | Array<ReceivedMonthDto>>({
        path: `/api/v1/analytics/received`,
        method: "GET",
        query: query,
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * @description `recurringNowHt` is one month of every membership active today on a plan that renews, whatever the range, less those cancelled before they began. `months` are the charges by the month they were written in, HT, without deposits.
     *
     * @tags Analytics
     * @name AnalyticsIncome
     * @summary Recurring against one-off income (admin)
     * @request GET:/api/v1/analytics/income
     * @secure
     * @response `200` `(IncomeDto)` 200
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `IncomeDto`
     */
    analyticsIncome: (query: AnalyticsIncomeParams, params: RequestParams = {}) =>
      this.http.request<IncomeDto, ResponseErrorDto | IncomeDto>({
        path: `/api/v1/analytics/income`,
        method: "GET",
        query: query,
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * @description The average covers invoices whose last payment, withholdings included, falls in the range; one paid before its issue day counts 0 days. Tickets, and invoices that replaced a ticket, are left out: they were paid at the till. `late` is as of today, whatever the range, and adds up to `overdueTtc` of GET /invoices/stats.
     *
     * @tags Analytics
     * @name AnalyticsCollection
     * @summary Days clients take to pay, and late invoices by age (admin)
     * @request GET:/api/v1/analytics/collection
     * @secure
     * @response `200` `(CollectionDto)` 200
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `CollectionDto`
     */
    analyticsCollection: (query: AnalyticsCollectionParams, params: RequestParams = {}) =>
      this.http.request<CollectionDto, ResponseErrorDto | CollectionDto>({
        path: `/api/v1/analytics/collection`,
        method: "GET",
        query: query,
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * @description Received is payments by payment date, less refunds by their date, `withholding` left out. Spent is expenses by their day. Months with neither are left out. Salaries and taxes are not recorded, so the difference is not profit.
     *
     * @tags Analytics
     * @name AnalyticsRunningCosts
     * @summary Money received and spent, by month (admin)
     * @request GET:/api/v1/analytics/running-costs
     * @secure
     * @response `200` `Array<RunningCostsMonthDto>` 200
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `Array<RunningCostsMonthDto>`
     */
    analyticsRunningCosts: (query: AnalyticsRunningCostsParams, params: RequestParams = {}) =>
      this.http.request<Array<RunningCostsMonthDto>, ResponseErrorDto | Array<RunningCostsMonthDto>>({
        path: `/api/v1/analytics/running-costs`,
        method: "GET",
        query: query,
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * @description One row per category and month with something in it, under the name the category has today.
     *
     * @tags Analytics
     * @name AnalyticsExpenses
     * @summary Expenses by category and month (admin)
     * @request GET:/api/v1/analytics/expenses
     * @secure
     * @response `200` `Array<ExpenseBreakdownDto>` 200
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `Array<ExpenseBreakdownDto>`
     */
    analyticsExpenses: (query: AnalyticsExpensesParams, params: RequestParams = {}) =>
      this.http.request<Array<ExpenseBreakdownDto>, ResponseErrorDto | Array<ExpenseBreakdownDto>>({
        path: `/api/v1/analytics/expenses`,
        method: "GET",
        query: query,
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * @description A membership cancelled before it began is in none of them, even while its notice runs.
     *
     * @tags Analytics
     * @name AnalyticsMemberships
     * @summary Membership KPIs: active by plan, expiring, churn cohorts
     * @request GET:/api/v1/analytics/memberships
     * @secure
     * @response `200` `(MembershipAnalyticsDto)` 200
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `422` `(ResponseErrorDto)` Unprocessable Entity
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `MembershipAnalyticsDto`
     */
    analyticsMemberships: (query: AnalyticsMembershipsParams, params: RequestParams = {}) =>
      this.http.request<MembershipAnalyticsDto, ResponseErrorDto | MembershipAnalyticsDto>({
        path: `/api/v1/analytics/memberships`,
        method: "GET",
        query: query,
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * @description Day passes are left out, a company membership counts once, and a change of plan is neither a start nor an end. One cancelled before it began is in no column. One ending on the last day of a month is in both `ended` and `activeAtEnd`. `activeAtEnd` of the current month is as of today, the `active` count of GET /memberships/stats?dayPass=false. One row per month of the range, all zeros for a month that has not started.
     *
     * @tags Analytics
     * @name AnalyticsMembershipMovement
     * @summary Memberships started and ended, by month (admin)
     * @request GET:/api/v1/analytics/membership-movement
     * @secure
     * @response `200` `Array<MembershipMovementDto>` 200
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `Array<MembershipMovementDto>`
     */
    analyticsMembershipMovement: (query: AnalyticsMembershipMovementParams, params: RequestParams = {}) =>
      this.http.request<Array<MembershipMovementDto>, ResponseErrorDto | Array<MembershipMovementDto>>({
        path: `/api/v1/analytics/membership-movement`,
        method: "GET",
        query: query,
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * @description People an active membership covers, their own or their company’s, without a check-in for `days` days, counted from the start of the membership when that is later. Only plans with access, a desk or half-days count; day passes do not.
     *
     * @tags Analytics
     * @name AnalyticsQuietMembers
     * @summary Members who stopped coming (admin)
     * @request GET:/api/v1/analytics/quiet-members
     * @secure
     * @response `200` `(QuietMembersDto)` 200
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `422` `(ResponseErrorDto)` Unprocessable Entity Unprocessable Entity
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `QuietMembersDto`
     */
    analyticsQuietMembers: (query: AnalyticsQuietMembersParams, params: RequestParams = {}) =>
      this.http.request<QuietMembersDto, ResponseErrorDto | QuietMembersDto>({
        path: `/api/v1/analytics/quiet-members`,
        method: "GET",
        query: query,
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * @description Everything covers the opportunities created in the range, counted where they stand today. The time to a first contact runs until the stage first left `new`; it is not known for opportunities recorded in a later stage, nor for those answered before this was recorded, and `contactedCounted` leaves them out. One row in `months` per month of the range.
     *
     * @tags Analytics
     * @name AnalyticsOpportunities
     * @summary Opportunities by month, source and interest (admin)
     * @request GET:/api/v1/analytics/opportunities
     * @secure
     * @response `200` `(OpportunityFiguresDto)` 200
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `OpportunityFiguresDto`
     */
    analyticsOpportunities: (query: AnalyticsOpportunitiesParams, params: RequestParams = {}) =>
      this.http.request<OpportunityFiguresDto, ResponseErrorDto | OpportunityFiguresDto>({
        path: `/api/v1/analytics/opportunities`,
        method: "GET",
        query: query,
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * @description Everybody checked in during an hour counts, whatever they came for, as in GET /analytics/occupancy. The averages and the full days cover the range from the first check-in ever up to yesterday; without such a day they are zeros. A holiday counts in the averages like any other day, but is not an open day. `seats`, `seatsSoldToday` and `peakShareThisMonth` are as of today, whatever the range.
     *
     * @tags Analytics
     * @name AnalyticsOpenSpace
     * @summary When the open space fills up (admin)
     * @request GET:/api/v1/analytics/open-space
     * @secure
     * @response `200` `(OpenSpaceDto)` 200
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `OpenSpaceDto`
     */
    analyticsOpenSpace: (query: AnalyticsOpenSpaceParams, params: RequestParams = {}) =>
      this.http.request<OpenSpaceDto, ResponseErrorDto | OpenSpaceDto>({
        path: `/api/v1/analytics/open-space`,
        method: "GET",
        query: query,
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * @description Confirmed and no-show bookings of the range, up to yesterday; a range that starts later gives zeros. The bookable and blocked hours of a room count from the day it was created. A room booked by the day counts its open hours, not its nights. Every booking counts its own hours, so a no-show and the booking that took over its slot count both, as their income does. A booking partly in the range gives its hours inside it; its income counts in full when it starts in the range, else not at all.
     *
     * @tags Analytics
     * @name AnalyticsRoomTypes
     * @summary How the rooms that can be booked are used, by type (admin)
     * @request GET:/api/v1/analytics/room-types
     * @secure
     * @response `200` `Array<RoomTypeFiguresDto>` 200
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `Array<RoomTypeFiguresDto>`
     */
    analyticsRoomTypes: (query: AnalyticsRoomTypesParams, params: RequestParams = {}) =>
      this.http.request<Array<RoomTypeFiguresDto>, ResponseErrorDto | Array<RoomTypeFiguresDto>>({
        path: `/api/v1/analytics/room-types`,
        method: "GET",
        query: query,
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * @description A trial day is a check-in staff recorded as one. `came`, `bought` and `tookMembership` follow people from their first trial day; the 30 days start on that day, and a membership of their company counts as theirs. Trial days from before `linkedSince` are not linked to a request, so `requestedCame` misses them. One row per month of the range.
     *
     * @tags Analytics
     * @name AnalyticsTrialDays
     * @summary What trial days lead to, by month (admin)
     * @request GET:/api/v1/analytics/trial-days
     * @secure
     * @response `200` `(TrialDaysDto)` 200
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `TrialDaysDto`
     */
    analyticsTrialDays: (query: AnalyticsTrialDaysParams, params: RequestParams = {}) =>
      this.http.request<TrialDaysDto, ResponseErrorDto | TrialDaysDto>({
        path: `/api/v1/analytics/trial-days`,
        method: "GET",
        query: query,
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * @description `months` counts by the day a pass is for, the rows of GET /memberships?dayPass=true without those cancelled before their day. `regulars` is as of today, whatever the range; a membership of their company takes somebody off it.
     *
     * @tags Analytics
     * @name AnalyticsDayPasses
     * @summary Day passes by month, and who keeps buying them (admin)
     * @request GET:/api/v1/analytics/day-passes
     * @secure
     * @response `200` `(DayPassFiguresDto)` 200
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `DayPassFiguresDto`
     */
    analyticsDayPasses: (query: AnalyticsDayPassesParams, params: RequestParams = {}) =>
      this.http.request<DayPassFiguresDto, ResponseErrorDto | DayPassFiguresDto>({
        path: `/api/v1/analytics/day-passes`,
        method: "GET",
        query: query,
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * @description `current` is what GET /analytics/running-costs gives for from/to, `before` what it gives for compareFrom/compareTo.
     *
     * @tags Analytics
     * @name ComparedRunningCosts
     * @summary GET /analytics/running-costs for a period and an earlier one (admin)
     * @request GET:/api/v1/analytics/compared/running-costs
     * @secure
     * @response `200` `(ComparedRunningCostsDto)` 200
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `ComparedRunningCostsDto`
     */
    comparedRunningCosts: (query: ComparedRunningCostsParams, params: RequestParams = {}) =>
      this.http.request<ComparedRunningCostsDto, ResponseErrorDto | ComparedRunningCostsDto>({
        path: `/api/v1/analytics/compared/running-costs`,
        method: "GET",
        query: query,
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * @description `current` is what GET /analytics/income gives for from/to, `before` what it gives for compareFrom/compareTo.
     *
     * @tags Analytics
     * @name ComparedIncome
     * @summary GET /analytics/income for a period and an earlier one (admin)
     * @request GET:/api/v1/analytics/compared/income
     * @secure
     * @response `200` `(ComparedIncomeDto)` 200
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `ComparedIncomeDto`
     */
    comparedIncome: (query: ComparedIncomeParams, params: RequestParams = {}) =>
      this.http.request<ComparedIncomeDto, ResponseErrorDto | ComparedIncomeDto>({
        path: `/api/v1/analytics/compared/income`,
        method: "GET",
        query: query,
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * @description `current` is what GET /analytics/membership-movement gives for from/to, `before` what it gives for compareFrom/compareTo.
     *
     * @tags Analytics
     * @name ComparedMembershipMovement
     * @summary GET /analytics/membership-movement for a period and an earlier one (admin)
     * @request GET:/api/v1/analytics/compared/membership-movement
     * @secure
     * @response `200` `(ComparedMembershipMovementDto)` 200
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `ComparedMembershipMovementDto`
     */
    comparedMembershipMovement: (query: ComparedMembershipMovementParams, params: RequestParams = {}) =>
      this.http.request<ComparedMembershipMovementDto, ResponseErrorDto | ComparedMembershipMovementDto>({
        path: `/api/v1/analytics/compared/membership-movement`,
        method: "GET",
        query: query,
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * @description `current` is what GET /analytics/opportunities gives for from/to, `before` what it gives for compareFrom/compareTo.
     *
     * @tags Analytics
     * @name ComparedOpportunities
     * @summary GET /analytics/opportunities for a period and an earlier one (admin)
     * @request GET:/api/v1/analytics/compared/opportunities
     * @secure
     * @response `200` `(ComparedOpportunitiesDto)` 200
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `ComparedOpportunitiesDto`
     */
    comparedOpportunities: (query: ComparedOpportunitiesParams, params: RequestParams = {}) =>
      this.http.request<ComparedOpportunitiesDto, ResponseErrorDto | ComparedOpportunitiesDto>({
        path: `/api/v1/analytics/compared/opportunities`,
        method: "GET",
        query: query,
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * @description `current` is what GET /analytics/day-passes gives for from/to, `before` what it gives for compareFrom/compareTo.
     *
     * @tags Analytics
     * @name ComparedDayPasses
     * @summary GET /analytics/day-passes for a period and an earlier one (admin)
     * @request GET:/api/v1/analytics/compared/day-passes
     * @secure
     * @response `200` `(ComparedDayPassesDto)` 200
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `ComparedDayPassesDto`
     */
    comparedDayPasses: (query: ComparedDayPassesParams, params: RequestParams = {}) =>
      this.http.request<ComparedDayPassesDto, ResponseErrorDto | ComparedDayPassesDto>({
        path: `/api/v1/analytics/compared/day-passes`,
        method: "GET",
        query: query,
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * @description Staff/admin only. Room bookings not marked arrived, trial-day requests, memberships starting and day passes; all but bookings leave once the person has checked in that day.
     *
     * @tags Today
     * @name GetExpectedToday
     * @summary Who is expected on a day, and what comes the day after
     * @request GET:/api/v1/today/expected
     * @secure
     * @response `200` `(ExpectedTodayDto)` 200
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `422` `(ResponseErrorDto)` Unprocessable Entity
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `ExpectedTodayDto`
     */
    getExpectedToday: (query: GetExpectedTodayParams, params: RequestParams = {}) =>
      this.http.request<ExpectedTodayDto, ResponseErrorDto | ExpectedTodayDto>({
        path: `/api/v1/today/expected`,
        method: "GET",
        query: query,
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * @description Staff/admin only. Opportunities, charges to invoice, invoices and memberships; each group has its total and at most five rows, shaped as the matching list returns them.
     *
     * @tags Today
     * @name GetWaiting
     * @summary Everything waiting for staff, in eight groups
     * @request GET:/api/v1/today/waiting
     * @secure
     * @response `200` `(WaitingDto)` 200
     * @response `401` `(ResponseErrorDto)` 401 Unauthorized
     * @response `403` `((ResponseErrorDto))` 403 403
     * @response `422` `(ResponseErrorDto)` Unprocessable Entity
     * @response `429` `(ResponseErrorDto)` Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `WaitingDto`
     */
    getWaiting: (params: RequestParams = {}) =>
      this.http.request<WaitingDto, ResponseErrorDto | WaitingDto>({
        path: `/api/v1/today/waiting`,
        method: "GET",
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * @description Active, non-hidden plans, cheapest first. Filter by ?category=<slug> for one service section (see GET /public/plan-categories). Each plan carries `offer`: the public, active, in-window discount that takes most off its first bill, then off its first 12 bills — null when none applies. discountedPriceHt/Ttc is the plan fee of the first bill. When the offer ends, `firstBills` lists the lowered bills and priceHt/Ttc comes after them. Free time is not offered on a plan sold once. Server-to-server only.
     *
     * @tags Public (website)
     * @name PublicListPlans
     * @summary Plans for the website pricing page
     * @request GET:/api/v1/public/plans
     * @response `200` `(PublicPlanDto)` 200
     * @response `401` `(ResponseErrorDto)` Unauthorized
     * @response `422` `(ResponseErrorDto)` Unprocessable Entity
     * @response `429` `(ResponseErrorDto)` Too Many Requests Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `Array<PublicPlanDto>`
     */
    publicListPlans: (query: PublicListPlansParams, params: RequestParams = {}) =>
      this.http.request<PublicPlanDto, ResponseErrorDto | Array<PublicPlanDto>>({
        path: `/api/v1/public/plans`,
        method: "GET",
        query: query,
        format: "json",
        ...params,
      }),

    /**
     * @description Plan categories with at least one visible plan (coworking, private offices, domiciliation, …), in display order — the website landing/pricing sections. Server-to-server only.
     *
     * @tags Public (website)
     * @name PublicListPlanCategories
     * @summary Service sections for the website
     * @request GET:/api/v1/public/plan-categories
     * @response `200` `(PublicPlanCategoryDto)` 200
     * @response `401` `(ResponseErrorDto)` Unauthorized
     * @response `422` `(ResponseErrorDto)` Unprocessable Entity
     * @response `429` `(ResponseErrorDto)` Too Many Requests Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `Array<PublicPlanCategoryDto>`
     */
    publicListPlanCategories: (params: RequestParams = {}) =>
      this.http.request<PublicPlanCategoryDto, ResponseErrorDto | Array<PublicPlanCategoryDto>>({
        path: `/api/v1/public/plan-categories`,
        method: "GET",
        format: "json",
        ...params,
      }),

    /**
     * @description Any bookable, visible resource. Bookable windows + booked slots. The response carries the resource location's IANA `timezone`; the `days[]` windows ("08:00") are wall-clock in that zone, not UTC or the browser's zone — render them against `timezone`, not a compiled-in default.
     *
     * @tags Public (website)
     * @name PublicResourceAvailability
     * @summary Resource availability for the website
     * @request GET:/api/v1/public/resources/{id}/availability
     * @response `200` `(AvailabilityDto)` 200
     * @response `401` `(ResponseErrorDto)` Unauthorized
     * @response `422` `(ResponseErrorDto)` Unprocessable Entity Unprocessable Entity
     * @response `429` `(ResponseErrorDto)` Too Many Requests Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `AvailabilityDto`
     */
    publicResourceAvailability: ({ id, ...query }: PublicResourceAvailabilityParams, params: RequestParams = {}) =>
      this.http.request<AvailabilityDto, ResponseErrorDto | AvailabilityDto>({
        path: `/api/v1/public/resources/${id}/availability`,
        method: "GET",
        query: query,
        format: "json",
        ...params,
      }),

    /**
     * @description Active, visible, sellable spaces: bookable ones carry rates, plan-sold ones carry their target plans (cheapest first, each with its own `offer` — see GET /public/plans). Every card has a derived status badge; a desk or an office kept for a request reads as `occupied`, and so do as many of the last free desks as members without one of their own need. Filter by ?resourceType=<slug> for one catalog tab, and/or ?planCode=<code> for the spaces sold under one plan. ?from=<day> and ?to=<day> (YYYY-MM-DD, Africa/Tunis, `to` inclusive, `from` alone = that single day) keep only what is free: a plan-sold space for every day of the period, a bookable room when it still has one slot in the first 31 days. `availableUnitsCount` then counts the units free for the whole period, while `status` always describes today, as do `availableUntil` (last free day of a space free now) and `availableFrom` (first free day of one taken now). Server-to-server only.
     *
     * @tags Public (website)
     * @name PublicListResources
     * @summary Space catalog for the website
     * @request GET:/api/v1/public/resources
     * @response `200` `(PublicResourceDto)` 200
     * @response `401` `(ResponseErrorDto)` Unauthorized
     * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
     * @response `429` `(ResponseErrorDto)` Too Many Requests Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `Array<PublicResourceDto>`
     */
    publicListResources: (query: PublicListResourcesParams, params: RequestParams = {}) =>
      this.http.request<PublicResourceDto, ResponseErrorDto | Array<PublicResourceDto>>({
        path: `/api/v1/public/resources`,
        method: "GET",
        query: query,
        format: "json",
        ...params,
      }),

    /**
     * @description Resource types with at least one publicly visible space, for the catalog tab bar. Server-to-server only.
     *
     * @tags Public (website)
     * @name PublicListResourceTypes
     * @summary Catalog tabs for the website
     * @request GET:/api/v1/public/resource-types
     * @response `200` `(PublicResourceTypeDto)` 200
     * @response `401` `(ResponseErrorDto)` Unauthorized
     * @response `422` `(ResponseErrorDto)` Unprocessable Entity
     * @response `429` `(ResponseErrorDto)` Too Many Requests Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `Array<PublicResourceTypeDto>`
     */
    publicListResourceTypes: (params: RequestParams = {}) =>
      this.http.request<PublicResourceTypeDto, ResponseErrorDto | Array<PublicResourceTypeDto>>({
        path: `/api/v1/public/resource-types`,
        method: "GET",
        format: "json",
        ...params,
      }),

    /**
     * @description The §6.3 price the visitor would be charged for this resource, slot and extras — the same pricing path POST /public/booking-requests uses, quoted anonymously so the figure never depends on a resolved member. Nothing is created and no slot is held; call it on every duration, slot or extras change to keep the order summary honest (#64).
     *
     * @tags Public (website)
     * @name PublicQuoteBookingRequest
     * @summary Dry-run price for a website booking slot
     * @request POST:/api/v1/public/booking-requests/quote
     * @response `200` `(PublicBookingQuoteDto)` 200
     * @response `401` `(ResponseErrorDto)` Unauthorized
     * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
     * @response `429` `(ResponseErrorDto)` Too Many Requests Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `PublicBookingQuoteDto`
     */
    publicQuoteBookingRequest: (data: BookingQuoteRequestDto, params: RequestParams = {}) =>
      this.http.request<PublicBookingQuoteDto, ResponseErrorDto | PublicBookingQuoteDto>({
        path: `/api/v1/public/booking-requests/quote`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * @description Creates member (visitor) + PENDING booking + opportunity in one transaction; staff confirms (and prices) later. Identity comes only from the body — no user account involved. `discountCode`, if sent, is stored verbatim on the booking for staff to review — it is never validated or priced on this path.
     *
     * @tags Public (website)
     * @name PublicCreateBookingRequest
     * @summary Website booking request
     * @request POST:/api/v1/public/booking-requests
     * @response `201` `(BookingRequestResultDto)` 201
     * @response `401` `(ResponseErrorDto)` Unauthorized
     * @response `409` `((ResponseErrorDto))` 409
     * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
     * @response `429` `(ResponseErrorDto)` Too Many Requests Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `BookingRequestResultDto`
     */
    publicCreateBookingRequest: (data: CreateBookingRequestDto, params: RequestParams = {}) =>
      this.http.request<BookingRequestResultDto, ResponseErrorDto | BookingRequestResultDto>({
        path: `/api/v1/public/booking-requests`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * @description Creates member (visitor) + opportunity carrying the requested plan, its selected extras and its value in one transaction; staff convert it into a membership at the price the visitor saw. The answer quotes the first bill; for an offer that ends, the opportunity is valued at the normal price. Send planId (pricing page) or resourceId (a catalog space card — the plan resolves via its target plans, and planId picks one when the space is sold under several). A space is checked against its status today, or, when `preferredDate` is sent, against that first day only: the rest of the wished period is not checked. Identity comes only from the body — no user account involved. `discountCode`, if sent, is stored verbatim on the opportunity for staff to review — it is never validated or priced on this path.
     *
     * @tags Public (website)
     * @name PublicCreatePlanRequest
     * @summary Website plan request
     * @request POST:/api/v1/public/plan-requests
     * @response `201` `(PlanRequestResultDto)` 201
     * @response `401` `(ResponseErrorDto)` Unauthorized
     * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
     * @response `429` `(ResponseErrorDto)` Too Many Requests Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `PlanRequestResultDto`
     */
    publicCreatePlanRequest: (data: CreatePlanRequestDto, params: RequestParams = {}) =>
      this.http.request<PlanRequestResultDto, ResponseErrorDto | PlanRequestResultDto>({
        path: `/api/v1/public/plan-requests`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * @description Creates member (visitor) + opportunity for a lightweight lead: the visitor asks about a service category (categorySlug, see GET /public/plan-categories; bare interest slugs like meeting_room are accepted too) OR wants a free trial day (freeDay, stored as the free_day interest) — exactly one of the two. preferredDate becomes the opportunity requestedDate and notes are kept verbatim, for every interest. No plan and no quote; the priced funnels stay /plan-requests and /booking-requests. Identity comes only from the body — no user account involved.
     *
     * @tags Public (website)
     * @name PublicCreateContactRequest
     * @summary Landing-page contact request
     * @request POST:/api/v1/public/contact-requests
     * @response `201` `(ContactRequestResultDto)` 201
     * @response `401` `(ResponseErrorDto)` Unauthorized
     * @response `422` `((ResponseErrorDto))` Unprocessable Entity 422
     * @response `429` `(ResponseErrorDto)` Too Many Requests Too Many Requests
     * @response `500` `(ResponseErrorDto)` Internal Server Error
     * @response `default` `ContactRequestResultDto`
     */
    publicCreateContactRequest: (data: CreateContactRequestDto, params: RequestParams = {}) =>
      this.http.request<ContactRequestResultDto, ResponseErrorDto | ContactRequestResultDto>({
        path: `/api/v1/public/contact-requests`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
 * No description
 *
 * @tags Health
 * @name HealthCheckerControllerCheckDatabase
 * @request GET:/api/health/database
 * @response `200` `{
  \** @example "ok" *\
    status?: string,
  \** @example {"database":{"status":"up"}} *\
    info?: Record<string,{
    status: string,
    [key: string]: any,

}>,
  \** @example {} *\
    error?: Record<string,{
    status: string,
    [key: string]: any,

}>,
  \** @example {"database":{"status":"up"}} *\
    details?: Record<string,{
    status: string,
    [key: string]: any,

}>,

}` The Health Check is successful
 * @response `503` `{
  \** @example "error" *\
    status?: string,
  \** @example {"database":{"status":"up"}} *\
    info?: Record<string,{
    status: string,
    [key: string]: any,

}>,
  \** @example {"redis":{"status":"down","message":"Could not connect"}} *\
    error?: Record<string,{
    status: string,
    [key: string]: any,

}>,
  \** @example {"database":{"status":"up"},"redis":{"status":"down","message":"Could not connect"}} *\
    details?: Record<string,{
    status: string,
    [key: string]: any,

}>,

}` The Health Check is not successful
 * @response `default` `object`
 */
    healthCheckerControllerCheckDatabase: (params: RequestParams = {}) =>
      this.http.request<
        {
          /** @example "ok" */
          status?: string;
          /** @example {"database":{"status":"up"}} */
          info?: Record<
            string,
            {
              status: string;
              [key: string]: any;
            }
          >;
          /** @example {} */
          error?: Record<
            string,
            {
              status: string;
              [key: string]: any;
            }
          >;
          /** @example {"database":{"status":"up"}} */
          details?: Record<
            string,
            {
              status: string;
              [key: string]: any;
            }
          >;
        },
        | {
            /** @example "error" */
            status?: string;
            /** @example {"database":{"status":"up"}} */
            info?: Record<
              string,
              {
                status: string;
                [key: string]: any;
              }
            >;
            /** @example {"redis":{"status":"down","message":"Could not connect"}} */
            error?: Record<
              string,
              {
                status: string;
                [key: string]: any;
              }
            >;
            /** @example {"database":{"status":"up"},"redis":{"status":"down","message":"Could not connect"}} */
            details?: Record<
              string,
              {
                status: string;
                [key: string]: any;
              }
            >;
          }
        | object
      >({
        path: `/api/health/database`,
        method: "GET",
        format: "json",
        ...params,
      }),

    /**
 * No description
 *
 * @tags Health
 * @name HealthCheckerControllerCheckSupabase
 * @request GET:/api/health/supabase
 * @response `200` `{
  \** @example "ok" *\
    status?: string,
  \** @example {"database":{"status":"up"}} *\
    info?: Record<string,{
    status: string,
    [key: string]: any,

}>,
  \** @example {} *\
    error?: Record<string,{
    status: string,
    [key: string]: any,

}>,
  \** @example {"database":{"status":"up"}} *\
    details?: Record<string,{
    status: string,
    [key: string]: any,

}>,

}` The Health Check is successful
 * @response `503` `{
  \** @example "error" *\
    status?: string,
  \** @example {"database":{"status":"up"}} *\
    info?: Record<string,{
    status: string,
    [key: string]: any,

}>,
  \** @example {"redis":{"status":"down","message":"Could not connect"}} *\
    error?: Record<string,{
    status: string,
    [key: string]: any,

}>,
  \** @example {"database":{"status":"up"},"redis":{"status":"down","message":"Could not connect"}} *\
    details?: Record<string,{
    status: string,
    [key: string]: any,

}>,

}` The Health Check is not successful
 * @response `default` `object`
 */
    healthCheckerControllerCheckSupabase: (params: RequestParams = {}) =>
      this.http.request<
        {
          /** @example "ok" */
          status?: string;
          /** @example {"database":{"status":"up"}} */
          info?: Record<
            string,
            {
              status: string;
              [key: string]: any;
            }
          >;
          /** @example {} */
          error?: Record<
            string,
            {
              status: string;
              [key: string]: any;
            }
          >;
          /** @example {"database":{"status":"up"}} */
          details?: Record<
            string,
            {
              status: string;
              [key: string]: any;
            }
          >;
        },
        | {
            /** @example "error" */
            status?: string;
            /** @example {"database":{"status":"up"}} */
            info?: Record<
              string,
              {
                status: string;
                [key: string]: any;
              }
            >;
            /** @example {"redis":{"status":"down","message":"Could not connect"}} */
            error?: Record<
              string,
              {
                status: string;
                [key: string]: any;
              }
            >;
            /** @example {"database":{"status":"up"},"redis":{"status":"down","message":"Could not connect"}} */
            details?: Record<
              string,
              {
                status: string;
                [key: string]: any;
              }
            >;
          }
        | object
      >({
        path: `/api/health/supabase`,
        method: "GET",
        format: "json",
        ...params,
      }),

    /**
 * No description
 *
 * @tags Health
 * @name HealthCheckerControllerCheckMonitoring
 * @request GET:/api/health/monitoring
 * @response `200` `{
  \** @example "ok" *\
    status?: string,
  \** @example {"database":{"status":"up"}} *\
    info?: Record<string,{
    status: string,
    [key: string]: any,

}>,
  \** @example {} *\
    error?: Record<string,{
    status: string,
    [key: string]: any,

}>,
  \** @example {"database":{"status":"up"}} *\
    details?: Record<string,{
    status: string,
    [key: string]: any,

}>,

}` The Health Check is successful
 * @response `503` `{
  \** @example "error" *\
    status?: string,
  \** @example {"database":{"status":"up"}} *\
    info?: Record<string,{
    status: string,
    [key: string]: any,

}>,
  \** @example {"redis":{"status":"down","message":"Could not connect"}} *\
    error?: Record<string,{
    status: string,
    [key: string]: any,

}>,
  \** @example {"database":{"status":"up"},"redis":{"status":"down","message":"Could not connect"}} *\
    details?: Record<string,{
    status: string,
    [key: string]: any,

}>,

}` The Health Check is not successful
 * @response `default` `object`
 */
    healthCheckerControllerCheckMonitoring: (params: RequestParams = {}) =>
      this.http.request<
        {
          /** @example "ok" */
          status?: string;
          /** @example {"database":{"status":"up"}} */
          info?: Record<
            string,
            {
              status: string;
              [key: string]: any;
            }
          >;
          /** @example {} */
          error?: Record<
            string,
            {
              status: string;
              [key: string]: any;
            }
          >;
          /** @example {"database":{"status":"up"}} */
          details?: Record<
            string,
            {
              status: string;
              [key: string]: any;
            }
          >;
        },
        | {
            /** @example "error" */
            status?: string;
            /** @example {"database":{"status":"up"}} */
            info?: Record<
              string,
              {
                status: string;
                [key: string]: any;
              }
            >;
            /** @example {"redis":{"status":"down","message":"Could not connect"}} */
            error?: Record<
              string,
              {
                status: string;
                [key: string]: any;
              }
            >;
            /** @example {"database":{"status":"up"},"redis":{"status":"down","message":"Could not connect"}} */
            details?: Record<
              string,
              {
                status: string;
                [key: string]: any;
              }
            >;
          }
        | object
      >({
        path: `/api/health/monitoring`,
        method: "GET",
        format: "json",
        ...params,
      }),

    /**
 * No description
 *
 * @tags Health
 * @name HealthCheckerControllerCheckInstance
 * @request GET:/api/health/instance
 * @response `200` `{
  \** @example "ok" *\
    status?: string,
  \** @example {"database":{"status":"up"}} *\
    info?: Record<string,{
    status: string,
    [key: string]: any,

}>,
  \** @example {} *\
    error?: Record<string,{
    status: string,
    [key: string]: any,

}>,
  \** @example {"database":{"status":"up"}} *\
    details?: Record<string,{
    status: string,
    [key: string]: any,

}>,

}` The Health Check is successful
 * @response `503` `{
  \** @example "error" *\
    status?: string,
  \** @example {"database":{"status":"up"}} *\
    info?: Record<string,{
    status: string,
    [key: string]: any,

}>,
  \** @example {"redis":{"status":"down","message":"Could not connect"}} *\
    error?: Record<string,{
    status: string,
    [key: string]: any,

}>,
  \** @example {"database":{"status":"up"},"redis":{"status":"down","message":"Could not connect"}} *\
    details?: Record<string,{
    status: string,
    [key: string]: any,

}>,

}` The Health Check is not successful
 * @response `default` `object`
 */
    healthCheckerControllerCheckInstance: (params: RequestParams = {}) =>
      this.http.request<
        {
          /** @example "ok" */
          status?: string;
          /** @example {"database":{"status":"up"}} */
          info?: Record<
            string,
            {
              status: string;
              [key: string]: any;
            }
          >;
          /** @example {} */
          error?: Record<
            string,
            {
              status: string;
              [key: string]: any;
            }
          >;
          /** @example {"database":{"status":"up"}} */
          details?: Record<
            string,
            {
              status: string;
              [key: string]: any;
            }
          >;
        },
        | {
            /** @example "error" */
            status?: string;
            /** @example {"database":{"status":"up"}} */
            info?: Record<
              string,
              {
                status: string;
                [key: string]: any;
              }
            >;
            /** @example {"redis":{"status":"down","message":"Could not connect"}} */
            error?: Record<
              string,
              {
                status: string;
                [key: string]: any;
              }
            >;
            /** @example {"database":{"status":"up"},"redis":{"status":"down","message":"Could not connect"}} */
            details?: Record<
              string,
              {
                status: string;
                [key: string]: any;
              }
            >;
          }
        | object
      >({
        path: `/api/health/instance`,
        method: "GET",
        format: "json",
        ...params,
      }),
  };
  health = {
    /**
 * No description
 *
 * @tags Health
 * @name HealthCheckerControllerCheck
 * @request GET:/health
 * @response `200` `{
  \** @example "ok" *\
    status?: string,
  \** @example {"database":{"status":"up"}} *\
    info?: Record<string,{
    status: string,
    [key: string]: any,

}>,
  \** @example {} *\
    error?: Record<string,{
    status: string,
    [key: string]: any,

}>,
  \** @example {"database":{"status":"up"}} *\
    details?: Record<string,{
    status: string,
    [key: string]: any,

}>,

}` The Health Check is successful
 * @response `503` `{
  \** @example "error" *\
    status?: string,
  \** @example {"database":{"status":"up"}} *\
    info?: Record<string,{
    status: string,
    [key: string]: any,

}>,
  \** @example {"redis":{"status":"down","message":"Could not connect"}} *\
    error?: Record<string,{
    status: string,
    [key: string]: any,

}>,
  \** @example {"database":{"status":"up"},"redis":{"status":"down","message":"Could not connect"}} *\
    details?: Record<string,{
    status: string,
    [key: string]: any,

}>,

}` The Health Check is not successful
 * @response `default` `object`
 */
    healthCheckerControllerCheck: (params: RequestParams = {}) =>
      this.http.request<
        {
          /** @example "ok" */
          status?: string;
          /** @example {"database":{"status":"up"}} */
          info?: Record<
            string,
            {
              status: string;
              [key: string]: any;
            }
          >;
          /** @example {} */
          error?: Record<
            string,
            {
              status: string;
              [key: string]: any;
            }
          >;
          /** @example {"database":{"status":"up"}} */
          details?: Record<
            string,
            {
              status: string;
              [key: string]: any;
            }
          >;
        },
        | {
            /** @example "error" */
            status?: string;
            /** @example {"database":{"status":"up"}} */
            info?: Record<
              string,
              {
                status: string;
                [key: string]: any;
              }
            >;
            /** @example {"redis":{"status":"down","message":"Could not connect"}} */
            error?: Record<
              string,
              {
                status: string;
                [key: string]: any;
              }
            >;
            /** @example {"database":{"status":"up"},"redis":{"status":"down","message":"Could not connect"}} */
            details?: Record<
              string,
              {
                status: string;
                [key: string]: any;
              }
            >;
          }
        | object
      >({
        path: `/health`,
        method: "GET",
        format: "json",
        ...params,
      }),
  };
}
