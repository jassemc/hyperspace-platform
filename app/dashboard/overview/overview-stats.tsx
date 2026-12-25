import {
    getListMembers,
    getListMemberships,
    getListCheckins,
    getListBookings,
    getListInvoices,
} from "@/lib/service"
import type {
    BookingDto,
    CheckinDto,
    InvoiceDto,
    MemberDto,
    MembershipDto,
} from "@/lib/service/HsService"
import { pageResult } from "@/lib/search-params"
import { allPages } from "@/lib/all-pages"
import { loadOrNull } from "@/lib/auth/load-or-null"
import { formatPriceHt } from "@/lib/format"
import { StatCards } from "@/components/stat-cards"
import { UsersIcon, BadgeCheckIcon, DoorOpenIcon, AlertTriangleIcon } from "lucide-react"
import { outstandingOf } from "./figures"

/**
 * Headline numbers across the domains. Each figure comes from its own endpoint,
 * and a failing one degrades to a dash rather than taking the page down.
 */
export async function OverviewStats() {
    const [members, memberships, checkins, bookings, invoices] = await Promise.all([
        loadOrNull("members", getListMembers({ limit: 1, offset: 0, sort: "ASC" })),
        loadOrNull(
            "active memberships",
            getListMemberships({ limit: 1, offset: 0, sort: "ASC", status: "active" })
        ),
        loadOrNull("check-ins", getListCheckins({ limit: 100, offset: 0, sort: "DESC" })),
        loadOrNull(
            "pending bookings",
            getListBookings({ limit: 1, offset: 0, sort: "ASC", status: "pending" })
        ),
        loadOrNull(
            "sent invoices",
            allPages<InvoiceDto>((page) => getListInvoices({ ...page, sort: "DESC", status: "sent" }))
        ),
    ])

    const memberTotal = members ? pageResult<MemberDto>(members).total : null
    const activeMemberships = memberships ? pageResult<MembershipDto>(memberships).total : null

    // An open interval — checked in but not yet out — means someone is on site.
    const onSite = checkins
        ? pageResult<CheckinDto>(checkins).results.filter((checkin) => !checkin.checkedOutAt).length
        : null

    const pendingBookings = bookings ? pageResult<BookingDto>(bookings).total : null
    const outstanding = invoices ? outstandingOf(invoices) : null

    const show = (value: number | null) => (value === null ? "-" : value)

    return (
        <StatCards
            cards={[
                {
                    label: "Members",
                    value: show(memberTotal),
                    badge: "CRM",
                    icon: UsersIcon,
                    footer: "Everyone on record",
                },
                {
                    label: "Active memberships",
                    value: show(activeMemberships),
                    badge: "Live",
                    icon: BadgeCheckIcon,
                    footer: "Currently running",
                },
                {
                    label: "On site now",
                    value: show(onSite),
                    badge: "Open",
                    icon: DoorOpenIcon,
                    footer: `${show(pendingBookings)} booking${pendingBookings === 1 ? "" : "s"} awaiting confirmation`,
                },
                {
                    label: "Outstanding",
                    value: outstanding === null ? "-" : formatPriceHt(outstanding),
                    badge: "Unpaid",
                    icon: AlertTriangleIcon,
                    footer: "Invoiced but not collected",
                },
            ]}
        />
    )
}
