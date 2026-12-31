import type { bookingTotals } from "@/app/booking/bookings/totals"
import type { memberTotals } from "@/app/community/members/totals"
import type { membershipTotals } from "@/app/community/memberships/totals"
import { OPPORTUNITY_STAGE_LABELS, type OpportunityTotals } from "@/app/community/opportunities/opportunity-meta"
import { formatAmount, formatHt, formatTtc } from "@/lib/format"
import type { CollectionDto, IncomeDto, MembershipMovementDto, OpenSpaceDto, QuietMembersDto } from "@/lib/service/HsService"
import { addUp } from "./add-up"
import { counted, percent } from "./figures-text"
import { sumLate } from "./money"
import { QUIET_DAYS } from "./people"
import type { FigureGroup, NowFigure } from "./report-card"

export const NOT_LOADED = { value: "–", note: "could not be loaded" }

/** Unknown is not zero: a figure that did not load is a dash. */
function figure(label: string, value: number | undefined, note: string): NowFigure {
  return value === undefined ? { label, ...NOT_LOADED } : { label, value: formatAmount(value), note }
}

// Each takes null for stats that did not load.

export function recurringIncomeNow(income: Pick<IncomeDto, "recurringNowHt" | "activeRecurring"> | null): NowFigure {
  const label = "Recurring income"
  return income
    ? { label, value: formatHt(income.recurringNowHt), note: `a month, from ${counted(income.activeRecurring, "membership")}` }
    : { label, ...NOT_LOADED }
}

export function lateInvoicesNow(collection: Pick<CollectionDto, "late"> | null): NowFigure {
  const label = "Late invoices"
  if (!collection) return { label, ...NOT_LOADED }
  const { count, owedTtc } = sumLate(collection.late)
  return { label, value: formatTtc(owedTtc), note: counted(count, "invoice") }
}

/** `movement` is the running month's, whose end is today. */
export const activeMembershipsNow = (movement: Pick<MembershipMovementDto, "activeAtEnd">[] | null): NowFigure =>
  figure("Active memberships", movement?.at(-1)?.activeAtEnd, "right now")

export const quietMembersNow = (quiet: Pick<QuietMembersDto, "total"> | null): NowFigure =>
  figure("Quiet members", quiet?.total, `no check-in for ${QUIET_DAYS} days or more`)

export const openOpportunitiesNow = (totals: Pick<OpportunityTotals, "open"> | null): NowFigure =>
  figure("Open opportunities", totals?.open, "right now")

/** `movement` is the running month's, whose end is today; `ending` are the memberships that end in the next 30 days. */
export function peopleNow(
  members: ReturnType<typeof memberTotals> | null,
  memberships: ReturnType<typeof membershipTotals> | null,
  movement: Pick<MembershipMovementDto, "activeAtEnd">[] | null,
  ending: unknown[] | null,
): FigureGroup[] {
  const peopleThisWeek = members?.weeks.at(-1)
  const membershipsThisWeek = memberships?.weeks.at(-1)
  const withCompany = members?.withCompany
  const companyShare = members?.total && withCompany !== undefined ? `, ${percent(withCompany / members.total)} of all people` : ""

  return [
    {
      title: "People",
      figures: [
        figure("People", members?.total, "all time"),
        figure("New people", peopleThisWeek?.created, "added this week"),
        figure("Active members", members?.countFor("active"), "right now"),
        figure("New members", peopleThisWeek?.joined, "first membership started this week"),
        figure("Leads", members?.countFor("lead"), "right now, an open opportunity and nothing bought yet"),
        figure("With a company", withCompany, `right now${companyShare}`),
      ],
    },
    {
      title: "Memberships",
      figures: [
        activeMembershipsNow(movement),
        figure("New memberships", membershipsThisWeek?.created, "added this week"),
        figure("Pending", memberships?.countFor("pending"), "memberships not started yet, right now"),
        figure("Starting", membershipsThisWeek?.starting, "memberships that start this week"),
        figure("Ending in 30 days", ending?.length, "right now, in the next 30 days"),
        { label: "Most held plan", ...(memberships ? mostHeldPlan(memberships) : NOT_LOADED) },
        figure("Ended memberships", memberships?.countFor("ended"), "all time"),
        figure("Memberships", memberships?.total, "all time, day passes not counted"),
      ],
    },
  ]
}

/** Of all time, so not always the first of the active ones. */
function mostHeldPlan({ topPlan }: ReturnType<typeof membershipTotals>) {
  return topPlan
    ? { value: topPlan.name, note: `all time, ${counted(topPlan.count, "membership")}` }
    : { value: "–", note: "no memberships yet" }
}

export function opportunitiesNow(totals: OpportunityTotals | null): NowFigure[] {
  const thisWeek = totals?.weeks.at(-1)
  return [
    openOpportunitiesNow(totals),
    figure("Tour or quote", totals?.engaged, "right now, of the open ones"),
    { label: "Most sit in", ...(totals ? busiestStage(totals) : NOT_LOADED) },
    {
      label: "Expected value",
      ...(totals ? { value: formatHt(addUp([totals.pipelineHt])), note: "right now, of the open ones" } : NOT_LOADED),
    },
    figure("New opportunities", thisWeek?.created, "this week"),
    figure("Won", thisWeek?.won, "this week"),
    { label: "Win rate", ...(totals ? winRate(totals) : NOT_LOADED) },
    figure("Opportunities", totals?.total, "all time"),
  ]
}

function busiestStage({ busiestOpen }: OpportunityTotals) {
  return busiestOpen
    ? {
        value: OPPORTUNITY_STAGE_LABELS[busiestOpen.stage],
        note: `right now, ${counted(busiestOpen.count, "opportunity", "opportunities")}`,
      }
    : { value: "–", note: "nothing open right now" }
}

function winRate({ winRate, won, lost }: OpportunityTotals) {
  return winRate === null
    ? { value: "–", note: "none won or lost yet" }
    : { value: `${winRate}%`, note: `all time, ${won} won and ${lost} lost` }
}

/** As of today, whatever days the open space was asked for. */
export function seatsSoldNow(space: Pick<OpenSpaceDto, "seats" | "seatsSoldToday"> | null): NowFigure {
  const label = "Seats sold today"
  if (!space) return { label, ...NOT_LOADED }
  return space.seats > 0
    ? { label, value: `${space.seatsSoldToday} of ${space.seats}`, note: "held by memberships with daily access" }
    : { label, value: "–", note: "no hot desks yet" }
}

/** As of today too. */
export function fullestHourNow(space: Pick<OpenSpaceDto, "seats" | "peakShareThisMonth"> | null): NowFigure {
  const label = "Fullest hour this month"
  if (!space) return { label, ...NOT_LOADED }
  return space.seats > 0 && space.peakShareThisMonth !== null
    ? { label, value: percent(space.peakShareThisMonth), note: "of the hot desks, this month so far" }
    : { label, value: "–", note: "no hot desks" }
}

export function bookingsNow(totals: ReturnType<typeof bookingTotals> | null): NowFigure[] {
  const thisWeek = totals?.weeks.at(-1)
  return [
    figure("Bookings taken", thisWeek?.created, "this week"),
    figure("Bookings starting", thisWeek?.starting, "this week"),
    figure("Bookings", totals?.total, "all time"),
    { label: "Busiest room", ...(totals ? busiestRoom(totals) : NOT_LOADED) },
    {
      label: "Booked value",
      ...(totals
        ? { value: formatHt(totals.bookedValueHt), note: "all time, cancelled ones included, 0 when paid with credits" }
        : NOT_LOADED),
    },
    figure("Cancelled", totals?.countFor("cancelled"), "all time"),
    {
      label: "Value released",
      ...(totals ? { value: formatHt(totals.valueFor("cancelled")), note: "all time, from cancelled bookings" } : NOT_LOADED),
    },
  ]
}

export const spaceNow = (
  space: Pick<OpenSpaceDto, "seats" | "seatsSoldToday" | "peakShareThisMonth"> | null,
  bookings: ReturnType<typeof bookingTotals> | null,
): FigureGroup[] => [
  { title: "Open space", figures: [seatsSoldNow(space), fullestHourNow(space)] },
  { title: "Bookings", figures: bookingsNow(bookings) },
]

function busiestRoom({ busiestResource }: ReturnType<typeof bookingTotals>) {
  return busiestResource
    ? { value: busiestResource.name, note: `all time, ${counted(busiestResource.count, "booking")}` }
    : { value: "–", note: "no room booked yet" }
}
