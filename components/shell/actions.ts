"use server"

import {
  getBooking,
  getListBookings,
  getListCompanies,
  getListInvoices,
  getListMembers,
} from "@/lib/service"
import type { BookingDto, CompanyDto, InvoiceDto, MemberDto } from "@/lib/service/HsService"
import { bookingLookups, type BookingLookups } from "@/app/booking/bookings/lookups"
import { loadOrNull } from "@/lib/auth/load-or-null"
import { formatDateTime, formatEnumLabel, formatPriceHt } from "@/lib/format"
import { primaryTimeZone } from "@/lib/locations"
import { pageResult } from "@/lib/search-params"
import { foundInvoices, runSearch, type SearchGroup } from "./search"

export async function searchAction(q: string): Promise<SearchGroup[]> {
  const page = { limit: 5, offset: 0 }
  return runSearch(q, [
    {
      label: "Members",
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
        }))
        return { hits }
      },
    },
    {
      label: "Invoices",
      load: async (term) => {
        const latest = pageResult<InvoiceDto>(await getListInvoices({ limit: 100, offset: 0, sort: "DESC" }))
        const { invoices, note } = foundInvoices(latest, term)
        const hits = invoices.map((invoice) => ({
          id: invoice.id,
          title: invoice.number ?? "Draft invoice",
          detail: `${formatPriceHt(invoice.totalTtc)}, ${formatEnumLabel(invoice.status)}`,
          href: `/billing/invoices/${invoice.id}`,
        }))
        return { hits, note }
      },
    },
  ])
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
