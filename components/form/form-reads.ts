import { roomChoices } from "@/app/space/resources/room-choices"
import { byName } from "@/app/space/resources/room-form-place"
import { allPages } from "@/lib/all-pages"
import { allLocations } from "@/lib/locations"
import {
  getListAmenities,
  getListAssignments,
  getListCreditTypes,
  getListDiscounts,
  getListExtras,
  getListMembers,
  getListMemberships,
  getListOpportunities,
  getListPlanCategories,
  getListPlans,
  getListResourceRates,
  getListResources,
  getListResourceTypes,
  getLookUpDiscountCode,
  getMembership,
  getPlan,
  getResource,
} from "@/lib/service"
import type {
  AmenityDto,
  AssignmentDto,
  CreditTypeDto,
  DiscountCodeDto,
  DiscountDto,
  DiscountKind,
  ExtraDto,
  MemberDto,
  MembershipDto,
  OpportunityDto,
  PlanCategoryDto,
  PlanDto,
  ResourceDto,
  ResourceRateDto,
  ResourceTypeDto,
} from "@/lib/service/HsService"

const ASC = { sort: "ASC" as const }
const DESC = { sort: "DESC" as const }

/**
 * What a form can ask for with `readList`, each as a list and whole, never cut at the first hundred. Null is one
 * that could not be loaded. The browser sends the name and the arguments, so add reads here only, never a save.
 */
export const FORM_READS = {
  amenities: () => allPages<AmenityDto>((page) => getListAmenities({ ...page, ...ASC })),
  extras: () => allPages<ExtraDto>((page) => getListExtras({ ...page, ...ASC })),
  locations: () => allLocations(),
  planCategories: () => allPages<PlanCategoryDto>((page) => getListPlanCategories({ ...page, ...ASC })),
  resourceTypes: () => allPages<ResourceTypeDto>((page) => getListResourceTypes({ ...page, ...ASC })),
  resourceRates: () => allPages<ResourceRateDto>((page) => getListResourceRates({ ...page, ...ASC })),

  /** Every kind of credit staff can give. */
  creditTypes: async () => (await getListCreditTypes()) as CreditTypeDto[],

  plans: () => allPages<PlanDto>((page) => getListPlans({ ...page, ...ASC })),
  plansOnSale: () => allPages<PlanDto>((page) => getListPlans({ ...page, ...ASC, status: "active" })),
  plan: async (id: string) => [(await getPlan(id)) as PlanDto],

  /** Those in use now; of both kinds without one. */
  discounts: (kind?: DiscountKind) => allPages<DiscountDto>((page) => getListDiscounts({ ...page, ...ASC, status: "active", kind })),
  /** What a typed code is: a discount, a voucher, or neither. */
  discountCode: async (typed: string) => [(await getLookUpDiscountCode(encodeURIComponent(typed.trim()))) as DiscountCodeDto],

  room: async (id: string) => [(await getResource(id)) as ResourceDto],
  /** The rooms booked by time. */
  roomsToBook: () => allPages<ResourceDto>((page) => getListResources({ ...page, ...ASC, canBook: true })),
  /** Only rooms people keep; the rest is booked by time. */
  roomsToGive: async () => (await allPages<ResourceDto>((page) => getListResources({ ...page, ...ASC, canAssign: true }))).toSorted(byName),
  /** The rooms a plan is sold with. */
  roomsOfPlan: (planId: string) => allPages<ResourceDto>((page) => getListResources({ ...page, ...ASC, planId })),
  /** Every room another one can be put in, or inside it. Only what the form shows. */
  roomChoices,
  assignmentsOf: (membershipId: string) => allPages<AssignmentDto>((page) => getListAssignments({ ...page, ...DESC, membershipId })),

  membership: async (id: string) => [(await getMembership(id)) as MembershipDto],
  /** All that have not ended: a desk can be given before the first day. */
  membershipsNotEnded: async () =>
    (await allPages<MembershipDto>((page) => getListMemberships({ ...page, ...ASC }))).filter(({ status }) => status !== "ended"),
  /** Newest first. */
  membershipsOf: (customer: { memberId?: string; companyId?: string }) =>
    allPages<MembershipDto>((page) => getListMemberships({ ...page, ...DESC, memberId: customer.memberId, companyId: customer.companyId })),
  activeMembershipsOnPlan: ({ memberId, companyId, planId }: { memberId?: string; companyId?: string; planId: string }) =>
    allPages<MembershipDto>((page) => getListMemberships({ ...page, ...ASC, status: "active", memberId, companyId, planId })),
  opportunitiesOf: (memberId: string) => allPages<OpportunityDto>((page) => getListOpportunities({ ...page, ...DESC, memberId })),
  peopleOf: (companyId: string) => allPages<MemberDto>((page) => getListMembers({ ...page, ...ASC, companyId })),
}

export type FormReads = typeof FORM_READS
