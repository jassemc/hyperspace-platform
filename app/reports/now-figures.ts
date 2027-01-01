import type { bookingTotals } from "@/app/booking/bookings/totals"
import type { memberTotals } from "@/app/community/members/totals"
import type { membershipTotals } from "@/app/community/memberships/totals"
import { OPEN_STAGES, type OpportunityTotals } from "@/app/community/opportunities/opportunity-meta"
import { LOCATIONS_URL } from "@/components/no-location"
import type { Spark } from "@/components/spark"
import { formatAmount, formatHt, formatSum, formatTtc } from "@/lib/format"
import type { CollectionDto, IncomeDto, MembershipMovementDto, OpenSpaceDto, QuietMembersDto } from "@/lib/service/HsService"
import { addUp } from "./add-up"
import { counted, percent } from "./figures-text"
import { sumLate } from "./money"
import type { FigureGroup, NowFigure } from "./report-card"

export const NOT_LOADED = { value: "–", note: "could not be loaded" }
const NO_LOCATION = { value: "–", note: "no location yet, add one", href: LOCATIONS_URL }

/** Unknown is not zero: a figure that did not load is a dash. */
function figure(label: string, value: number | undefined, { note, spark }: { note?: string; spark?: Spark } = {}): NowFigure {
  return value === undefined ? { label, ...NOT_LOADED } : { label, value: formatAmount(value), note, spark }
}

const bars = (values: number[] | undefined): Spark => ({ kind: "bars", values: values ?? [] })

const gauge = (part: number | undefined, whole: number | undefined, ends?: { part?: string; whole?: string }): Spark => ({
  kind: "gauge",
  share: part && whole ? part / whole : 0,
  ends,
})

/** A meter whose far end says what the figure is a part of: "33 people". */
const partOf = (part: number | undefined, whole: number | undefined, one: string, many = `${one}s`): Spark =>
  gauge(part, whole, whole === undefined ? undefined : { whole: `${formatAmount(whole)} ${whole === 1 ? one : many}` })

/** How a total grew over the last weeks, worked back from what it is today. */
function growth(total: number | undefined, added: number[] | undefined): Spark {
  const values = [total ?? 0]
  for (const count of (added ?? []).toReversed()) values.unshift(values[0] - count)
  return { kind: "line", values }
}

// Each takes null for stats that did not load. None follows the period on show.

/** `income` is of the last 12 months: they draw the line. */
export function recurringIncomeNow(
  income: (Pick<IncomeDto, "recurringNowHt"> & { months: Pick<IncomeDto["months"][number], "recurringHt">[] }) | null,
): NowFigure {
  const label = "Recurring income"
  return income
    ? {
        label,
        value: formatHt(income.recurringNowHt),
        note: "a month",
        spark: { kind: "line", values: income.months.map(({ recurringHt }) => recurringHt) },
      }
    : { label, ...NOT_LOADED }
}

export function lateInvoicesNow(collection: Pick<CollectionDto, "late"> | null): NowFigure {
  const label = "Late invoices"
  if (!collection) return { label, ...NOT_LOADED }
  const { count, owedTtc } = sumLate(collection.late)
  return {
    label,
    value: formatTtc(owedTtc),
    note: counted(count, "invoice"),
    spark: { kind: "split", parts: collection.late.map((age) => age.owedTtc) },
  }
}

/** `movement` ends with the running month, whose end is today. */
export const activeMembershipsNow = (movement: Pick<MembershipMovementDto, "activeAtEnd">[] | null): NowFigure =>
  figure("Active memberships", movement?.at(-1)?.activeAtEnd, {
    spark: { kind: "line", values: movement?.map(({ activeAtEnd }) => activeAtEnd) ?? [] },
  })

export const quietMembersNow = (quiet: Pick<QuietMembersDto, "total"> | null, activeMembers: number | undefined): NowFigure =>
  figure("Quiet members", quiet?.total, { note: "no visit lately", spark: activeMembers ? partOf(quiet?.total, activeMembers, "active member") : undefined })

export const openOpportunitiesNow = (totals: Pick<OpportunityTotals, "open" | "countFor"> | null): NowFigure =>
  figure("Open opportunities", totals?.open, {
    spark: { kind: "split", parts: totals ? OPEN_STAGES.map((stage) => totals.countFor(stage)) : [] },
  })

/** `movement` ends with the running month, whose end is today; `ending` are the memberships that end in the next 30 days. */
export function peopleNow(
  members: ReturnType<typeof memberTotals> | null,
  memberships: ReturnType<typeof membershipTotals> | null,
  movement: Pick<MembershipMovementDto, "activeAtEnd">[] | null,
  ending: unknown[] | null,
): FigureGroup[] {
  const people = members?.weeks
  const sold = memberships?.weeks
  const total = members?.total
  const active = members?.countFor("active")
  const leads = members?.countFor("lead")
  const withCompany = members?.withCompany
  const running = movement?.at(-1)?.activeAtEnd
  const pending = memberships?.countFor("pending")

  return [
    {
      title: "People",
      figures: [
        figure("People", total, { spark: growth(total, people?.map(({ created }) => created)) }),
        figure("New people", people?.at(-1)?.created, { note: "this week", spark: bars(people?.map(({ created }) => created)) }),
        figure("Active members", active, { spark: partOf(active, total, "person", "people") }),
        figure("New members", people?.at(-1)?.joined, { note: "this week", spark: bars(people?.map(({ joined }) => joined)) }),
        figure("Leads", leads, { spark: partOf(leads, total, "person", "people") }),
        figure("With a company", withCompany, { spark: partOf(withCompany, total, "person", "people") }),
      ],
    },
    {
      title: "Memberships",
      figures: [
        activeMembershipsNow(movement),
        figure("New memberships", sold?.at(-1)?.created, { note: "this week", spark: bars(sold?.map(({ created }) => created)) }),
        figure("Starting", sold?.at(-1)?.starting, { note: "this week", spark: bars(sold?.map(({ starting }) => starting)) }),
        figure("Not started yet", pending, { spark: partOf(pending, memberships?.total, "membership") }),
        figure("Ending in 30 days", ending?.length, { spark: partOf(ending?.length, running, "active membership") }),
      ],
    },
  ]
}

export function opportunitiesNow(totals: OpportunityTotals | null): NowFigure[] {
  const weeks = totals?.weeks
  return [
    openOpportunitiesNow(totals),
    figure("Tour or quote", totals?.engaged, { spark: partOf(totals?.engaged, totals?.open, "open opportunity", "open opportunities") }),
    { label: "Expected value", ...(totals ? expectedValue(totals) : NOT_LOADED) },
    figure("New opportunities", weeks?.at(-1)?.created, { note: "this week", spark: bars(weeks?.map(({ created }) => created)) }),
    figure("Won", weeks?.at(-1)?.won, { note: "this week", spark: bars(weeks?.map(({ won }) => won)) }),
    { label: "Win rate", ...(totals ? winRate(totals) : NOT_LOADED) },
  ]
}

/** The bar shows how much of it is already at a tour or a quote. */
function expectedValue({ pipelineHt, engagedHt }: OpportunityTotals) {
  return { value: formatHt(addUp([pipelineHt])), spark: gauge(engagedHt, pipelineHt, { part: `${formatSum(addUp([engagedHt]))} at a tour or quote` }) }
}

function winRate({ winRate, won, lost }: OpportunityTotals): Omit<NowFigure, "label"> {
  return winRate === null
    ? { value: "–", note: "none won or lost yet" }
    : { value: `${winRate}%`, spark: gauge(winRate, 100, { part: `${won} won`, whole: `${lost} lost` }) }
}

/** As of today, whatever days the open space was asked for. `noLocation`: why it did not load. */
export function seatsSoldNow(space: Pick<OpenSpaceDto, "seats" | "seatsSoldToday"> | null, noLocation = false): NowFigure {
  const label = "Seats sold today"
  if (!space) return { label, ...(noLocation ? NO_LOCATION : NOT_LOADED) }
  return space.seats > 0
    ? { label, value: `${space.seatsSoldToday} of ${space.seats}`, spark: gauge(space.seatsSoldToday, space.seats) }
    : { label, value: "–", note: "no hot desks yet" }
}

/** As of today too. */
export function fullestHourNow(space: Pick<OpenSpaceDto, "seats" | "peakShareThisMonth"> | null, noLocation = false): NowFigure {
  const label = "Fullest hour this month"
  if (!space) return { label, ...(noLocation ? NO_LOCATION : NOT_LOADED) }
  return space.seats > 0 && space.peakShareThisMonth !== null
    ? { label, value: percent(space.peakShareThisMonth), note: "of the hot desks", spark: gauge(space.peakShareThisMonth, 1) }
    : { label, value: "–", note: "no hot desks" }
}

export function bookingsNow(totals: ReturnType<typeof bookingTotals> | null): NowFigure[] {
  const weeks = totals?.weeks
  const cancelled = totals?.countFor("cancelled")
  return [
    figure("Bookings taken", weeks?.at(-1)?.created, { note: "this week", spark: bars(weeks?.map(({ created }) => created)) }),
    figure("Bookings starting", weeks?.at(-1)?.starting, { note: "this week", spark: bars(weeks?.map(({ starting }) => starting)) }),
    figure("Bookings", totals?.total, { note: "all time", spark: growth(totals?.total, weeks?.map(({ created }) => created)) }),
    { label: "Busiest room", ...(totals ? busiestRoom(totals) : NOT_LOADED) },
    {
      label: "Booked value",
      ...(totals
        ? {
            value: formatHt(totals.bookedValueHt),
            note: "all time, with cancelled ones",
            spark: bars(weeks?.map(({ bookedValueHt }) => bookedValueHt)),
          }
        : NOT_LOADED),
    },
    figure("Cancelled", cancelled, { note: "all time", spark: partOf(cancelled, totals?.total, "booking") }),
  ]
}

export const spaceNow = (
  space: Pick<OpenSpaceDto, "seats" | "seatsSoldToday" | "peakShareThisMonth"> | null,
  bookings: ReturnType<typeof bookingTotals> | null,
  noLocation = false,
): FigureGroup[] => [
  { title: "Open space", figures: [seatsSoldNow(space, noLocation), fullestHourNow(space, noLocation)] },
  { title: "Bookings", figures: bookingsNow(bookings) },
]

function busiestRoom({ busiestResource, total }: ReturnType<typeof bookingTotals>): Omit<NowFigure, "label"> {
  return busiestResource
    ? {
        value: busiestResource.name,
        spark: gauge(busiestResource.count, total, { part: counted(busiestResource.count, "booking"), whole: total === undefined ? undefined : `${formatAmount(total)} in all` }),
      }
    : { value: "–", note: "no room booked yet" }
}
