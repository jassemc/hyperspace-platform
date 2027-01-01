"use server"

import {
  getBooking,
  getListBookings,
  getListCompanies,
  getListInvoices,
  getListMembers,
  getListMemberships,
  getListOpportunities,
  getListPlans,
} from "@/lib/service"
import type {
  BookingDto,
  CompanyDto,
  InvoiceDto,
  MemberDto,
  MembershipDto,
  OpportunityDto,
  PlanDto,
} from "@/lib/service/HsService"
import { invoiceStatusLabel } from "@/app/billing/invoices/credit-note"
import { bookingLookups, type BookingLookups } from "@/app/booking/bookings/lookups"
import { membershipPath } from "@/app/community/memberships/[id]/membership-route"
import { MEMBERSHIP_STATUS_LABELS } from "@/app/community/memberships/membership-status"
import {
  OPPORTUNITY_INTEREST_LABELS,
  OPPORTUNITY_STAGE_LABELS,
} from "@/app/community/opportunities/opportunity-meta"
import { differentContact } from "@/app/community/opportunities/request-contact"
import { PLAN_STATUS } from "@/app/space/plan/plan-words"
import { loadOrNull } from "@/lib/auth/load-or-null"
import { formatDate, formatDateTime, formatEnumLabel, formatHtAsTtc, formatPriceHt } from "@/lib/format"
import { primaryTimeZone } from "@/lib/locations"
import { pageResult } from "@/lib/search-params"
import { runSearch, type SearchGroup, type SearchHit } from "./search"

export async function searchAction(q: string): Promise<SearchGroup[]> {
  const page = { limit: 5, offset: 0 }
  return runSearch(q, [
    {
      label: "People",
      load: async (term) => ({
        hits: pageResult<MemberDto>(await getListMembers({ ...page, sort: "ASC", q: term })).results.map(
          (member) => ({
            id: member.id,
            title: member.fullName,
            detail: member.email || member.phone || formatEnumLabel(member.status),
            href: `/community/members/${member.id}`,
          }),
        ),
      }),
    },
    {
      label: "Companies",
      load: async (term) => ({
        hits: pageResult<CompanyDto>(await getListCompanies({ ...page, sort: "ASC", q: term })).results.map(
          (company) => ({
            id: company.id,
            title: company.name,
            detail: company.email || company.phone || formatEnumLabel(company.status),
            href: `/community/companies/${company.id}`,
          }),
        ),
      }),
    },
    {
      label: "Bookings",
      load: async (term) => {
        const [timeZone, bookings] = await Promise.all([
          primaryTimeZone(),
          getListBookings({ ...page, sort: "DESC", q: term }),
        ])
        const hits = pageResult<BookingDto>(bookings).results.map((booking) => ({
          id: booking.id,
          title: booking.member?.fullName || booking.company?.name || booking.title || "Booking",
          detail: `${booking.resource.name}, ${formatDateTime(booking.startsAt, timeZone)}`,
          href: `/booking/bookings?booking=${booking.id}`,
        }))
        return { hits }
      },
    },
    {
      label: "Invoices and receipts",
      load: async (term) => ({
        hits: pageResult<InvoiceDto>(await getListInvoices({ ...page, sort: "DESC", q: term })).results.map(
          (invoice) => ({
            id: invoice.id,
            title: invoice.number ?? "Draft invoice",
            detail: [
              invoice.companyName ?? invoice.memberName,
              formatPriceHt(invoice.totalTtc),
              invoiceStatusLabel(invoice),
            ]
              .filter(Boolean)
              .join(", "),
            href: `/billing/invoices/${invoice.id}`,
          }),
        ),
      }),
    },
    {
      label: "Memberships",
      load: async (term) => ({
        hits: pageResult<MembershipDto>(
          await getListMemberships({ ...page, sort: "DESC", q: term, dayPass: false }),
        ).results.map((membership) =>
          membershipHit(membership, MEMBERSHIP_STATUS_LABELS[membership.status]),
        ),
      }),
    },
    {
      label: "Day passes",
      load: async (term) => ({
        hits: pageResult<MembershipDto>(
          await getListMemberships({ ...page, sort: "DESC", q: term, dayPass: true }),
        ).results.map((pass) => membershipHit(pass, formatDate(pass.startsAt))),
      }),
    },
    {
      label: "Opportunities",
      load: async (term) => ({
        hits: pageResult<OpportunityDto>(
          await getListOpportunities({ ...page, sort: "DESC", q: term }),
        ).results.map((lead) => {
          const { name, phone, company } = differentContact(lead)
          const wanted = lead.requestedPlan?.name ?? OPPORTUNITY_INTEREST_LABELS[lead.interest]
          return {
            id: lead.id,
            title: lead.member.fullName,
            detail: [name, phone, company, wanted, OPPORTUNITY_STAGE_LABELS[lead.stage]].filter(Boolean).join(", "),
            href: `/community/opportunities?opportunity=${lead.id}`,
          }
        }),
      }),
    },
    {
      label: "Plans",
      load: async (term) => ({
        hits: pageResult<PlanDto>(await getListPlans({ ...page, sort: "ASC", q: term })).results.map((plan) => ({
          id: plan.id,
          title: plan.name,
          detail: `${formatHtAsTtc(plan.priceHt, plan.vatRate)}, ${PLAN_STATUS[plan.status].label}`,
          href: `/space/plan?plan=${plan.id}`,
        })),
      }),
    },
  ])
}

function membershipHit({ id, name, company, member }: MembershipDto, state: string): SearchHit {
  return {
    id,
    title: company?.name || member?.fullName || "Unnamed customer",
    detail: `${name}, ${state}`,
    href: membershipPath(id),
  }
}

/** What the booking form needs, read when it is asked for rather than on every page. */
export async function bookingFormAction(): Promise<{ lookups: BookingLookups; timeZone: string }> {
  const [lookups, timeZone] = await Promise.all([bookingLookups(), primaryTimeZone()])
  return { lookups, timeZone }
}

export async function openBookingAction(
  id: string,
): Promise<{ booking: BookingDto; timeZone: string } | null> {
  const [booking, timeZone] = await Promise.all([
    loadOrNull("booking", getBooking(id) as Promise<BookingDto>),
    primaryTimeZone(),
  ])
  return booking && { booking, timeZone }
}
