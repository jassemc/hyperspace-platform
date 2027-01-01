import type { StatusTone } from "@/components/status-tag"
import type {
    OpportunityDto,
    OpportunityInterest,
    OpportunityStage,
    OpportunityStatsDto,
    RequestedExtraDto,
} from "@/lib/service/HsService"
import type { PriceTile } from "@/components/cards/parts"
import { apiNumber, apiString } from "@/lib/api-value"
import { formatHtAsTtc, formatTtc, priceTtc } from "@/lib/format"

export const OPPORTUNITY_STAGE_LABELS: Record<OpportunityStage, string> = {
    new: "New",
    contacted: "Contacted",
    tour: "Tour",
    quote: "Quote",
    won: "Won",
    lost: "Lost",
}

/** Yellow only for the one that waits on staff; the word says the rest. */
export const OPPORTUNITY_STAGE_TONES: Record<OpportunityStage, StatusTone> = {
    new: "waiting",
    contacted: "coming",
    tour: "coming",
    quote: "coming",
    won: "good",
    lost: "off",
}

export const OPPORTUNITY_STAGE_VALUES = Object.keys(OPPORTUNITY_STAGE_LABELS) as OpportunityStage[]

/**
 * Won is reached by converting the lead into a membership, never by editing
 * the stage: setting it by hand stamps closed_at and the onboarding endpoint
 * then refuses the opportunity for good.
 */
export const OPPORTUNITY_STAGE_EDITABLE_VALUES = OPPORTUNITY_STAGE_VALUES.filter(
    (value) => value !== "won"
)

export const OPPORTUNITY_STAGE_TABS = OPPORTUNITY_STAGE_VALUES.map((value) => ({
    value,
    label: OPPORTUNITY_STAGE_LABELS[value],
}))

export const OPPORTUNITY_INTEREST_LABELS: Record<OpportunityInterest, string> = {
    coworking: "Coworking",
    domiciliation: "Domiciliation",
    private_office: "Private office",
    meeting_room: "Meeting room",
    free_day: "Free trial day",
    other: "Other",
}

export const OPPORTUNITY_INTEREST_VALUES = Object.keys(
    OPPORTUNITY_INTEREST_LABELS
) as OpportunityInterest[]

export interface OpportunityValue {
    /** The fee actually quoted, else the plan's own price; null for neither. */
    planFee: number | null
    extras: RequestedExtraDto[]
    extrasTotal: number
    /**
     * What the website's offer took off the list sum, as a positive amount;
     * 0 when the total is the list sum (or nothing says otherwise).
     */
    discountHt: number
    /** The code that explains `discountHt`, when the lead names one. */
    discountCode: string | null
    /** What the deal is worth, or null when there is nothing to add up. */
    total: number | null
    /** The same with VAT: the plan, less the offer, at its own rate and each extra at its own. */
    totalTtc: number | null
    /** The VAT rate of the plan, in percent. */
    vatRate: number
}

/** For a worth that names no plan. */
const USUAL_VAT_RATE = 19

/**
 * One definition of what a lead is worth, so the list
 * and the panel cannot drift apart. The API's own `expectedValue` wins when it has
 * one; otherwise it is the quoted plan fee plus the add-ons billing with it.
 *
 * A website lead's expectedValue is net of the public offer that was live
 * when it was quoted, while requestedPlanPriceHt stays the LIST fee (the
 * offer is applied as a real discount at conversion, backend #56) — so the
 * gap between the two is the offer, and the breakdown names it rather than
 * showing a list plan fee that does not add up to the total.
 */
export function opportunityValue(opportunity: OpportunityDto): OpportunityValue {
    const extras = opportunity.requestedExtras ?? []
    const extrasTotal = extras.reduce((sum, extra) => sum + extra.priceHt, 0)
    const planFee =
        apiNumber(opportunity.requestedPlanPriceHt) ??
        opportunity.requestedPlan?.priceHt ??
        null
    const reported = apiNumber(opportunity.expectedValue)
    const vatRate = opportunity.requestedPlan?.vatRate ?? USUAL_VAT_RATE
    const extrasTtc = extras.reduce((sum, extra) => sum + priceTtc(extra.priceHt, extra.vatRate), 0)
    const nothingToSum = planFee === null && extras.length === 0
    const listSum = planFee === null ? null : planFee + extrasTotal
    const discountHt =
        reported !== null && listSum !== null && reported < listSum
            ? Math.round((listSum - reported) * 1000) / 1000
            : 0

    const total = reported ?? (nothingToSum ? null : (planFee ?? 0) + extrasTotal)

    return {
        planFee,
        extras,
        extrasTotal,
        discountHt,
        discountCode:
            discountHt > 0
                ? (apiString(opportunity.publicOfferCode) ??
                  apiString(opportunity.requestedDiscountCode) ??
                  null)
                : null,
        total,
        totalTtc: total === null ? null : priceTtc(total - extrasTotal, vatRate) + extrasTtc,
        vatRate,
    }
}

/**
 * What the figure is made of, so a total nobody recognises can be traced back
 * to the plan fee, the extras and the offer taken off. Only the total when it
 * is just one amount, and nothing without a price.
 */
export function valueTiles({ planFee, extras, discountHt, discountCode, totalTtc, vatRate }: OpportunityValue): PriceTile[] {
    if (totalTtc === null) return []
    const tile = (id: string, label: string, price: string): PriceTile => ({ id, label, price, note: null })
    const inTotal = tile("total", "In total", formatTtc(totalTtc))
    if (extras.length === 0 && discountHt === 0) return [inTotal]
    return [
        ...(planFee === null ? [] : [tile("plan", "Plan", formatHtAsTtc(planFee, vatRate))]),
        ...extras.map(({ extraId, name, priceHt, vatRate: extraRate }) => tile(`extra-${extraId}`, name, formatHtAsTtc(priceHt, extraRate))),
        ...(discountHt > 0 ? [tile("discount", discountCode ?? "Offer", `−${formatHtAsTtc(discountHt, vatRate)}`)] : []),
        inTotal,
    ]
}

/** Won is money made, lost is money gone; neither is still in play. */
const CLOSED_STAGES: OpportunityStage[] = ["won", "lost"]
/** In the order a lead goes through them. */
export const OPEN_STAGES: OpportunityStage[] = ["new", "contacted", "tour", "quote"]

export interface OpportunityTotals {
    total: number
    open: number
    won: number
    lost: number
    /** Expected value of everything not yet closed. */
    pipelineHt: number
    /** Reached a tour or a quote: the deals worth chasing this week. */
    engaged: number
    /** Value riding on those late-stage deals. */
    engagedHt: number
    /** Won against everything closed, as a percentage; null before any close. */
    winRate: number | null
    /** The stage holding the most open leads, with its count. */
    busiestOpen: { stage: OpportunityStage; count: number } | null
    /** The last eight weeks, oldest first. */
    weeks: { week: string; created: number; won: number; lost: number }[]
    countFor: (stage: OpportunityStage) => number
}

/**
 * Every figure on the screen comes from the per-stage rows the API returns,
 * so the tabs and the cards can never disagree.
 */
export function opportunityTotals(
    stats: OpportunityStatsDto | null | undefined
): OpportunityTotals {
    const rows = stats?.byStage ?? []
    const counts = new Map(rows.map((row) => [row.stage, row.count]))

    const total = rows.reduce((sum, row) => sum + row.count, 0)
    const won = counts.get("won") ?? 0
    const lost = counts.get("lost") ?? 0

    const openRows = rows.filter((row) => !CLOSED_STAGES.includes(row.stage))
    const lateRows = rows.filter(
        (row) => row.stage === "tour" || row.stage === "quote"
    )
    const closed = won + lost
    const busiest = openRows
        .filter((row) => row.count > 0)
        .sort((a, b) => b.count - a.count)[0]

    const weeks = stats?.byWeek ?? []

    return {
        total,
        won,
        lost,
        weeks,
        open: total - won - lost,
        pipelineHt: openRows.reduce((sum, row) => sum + row.expectedValue, 0),
        engaged: lateRows.reduce((sum, row) => sum + row.count, 0),
        engagedHt: lateRows.reduce((sum, row) => sum + row.expectedValue, 0),
        winRate: closed === 0 ? null : Math.round((won / closed) * 100),
        busiestOpen: busiest
            ? { stage: busiest.stage, count: busiest.count }
            : null,
        countFor: (stage) => counts.get(stage) ?? 0,
    }
}

/** Why it cannot be turned into a membership yet, or null when it can. */
export function conversionBlocker(
    opportunity: Pick<OpportunityDto, "closedAt" | "stage" | "requestedPlanId">
): string | null {
    if (opportunity.stage === "won") return "Already won."
    if (opportunity.closedAt) return "It is closed. Set it back to an open stage first."
    if (!apiString(opportunity.requestedPlanId)) return "Add a plan first."
    return null
}
