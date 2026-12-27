import { apiNumber, apiString } from "@/lib/api-value"
import { formatEnumLabel } from "@/lib/format"

/**
 * What a benefit needs to name itself.
 *
 * A catalog benefit (`PlanBenefitDto`) carries the resolved amenity and
 * resource-type names alongside their ids, so it can be labelled without
 * fetching those tables. The copies frozen into a membership's plan snapshot
 * carry the ids only — the names are read from the live catalog and the
 * snapshot is deliberately not. Both are accepted here, and a missing name
 * degrades to the benefit's own type rather than to nothing.
 */
export interface LabelledBenefit {
    benefitKind: string
    benefitType: string
    amount?: number | null
    renewal?: string | null
    expiresAfterDays?: number | null
    resourceTypeName?: string | null
    amenityName?: string | null
}

/** What a plan can simply allow. Check-in reads the first two; the rest is for people. */
export const ENTITLEMENT_LABELS: Record<string, string> = {
    access_24_7: "Access day and night",
    access_business_hours: "Access during opening hours",
    dedicated_desk: "A desk of their own",
    domiciliation: "Business address",
}

const CREDIT_UNITS: Record<string, [one: string, many: string]> = {
    half_day: ["half day", "half days"],
    room_hour: ["room hour", "room hours"],
    coin: ["coin", "coins"],
}

/** "2 room hours" */
export function creditText(creditType: string, amount: number): string {
    const unit = CREDIT_UNITS[creditType]?.[amount === 1 ? 0 : 1] ?? formatEnumLabel(creditType)
    return `${amount} ${unit}`
}

const sentence = (words: string) => words.charAt(0).toUpperCase() + words.slice(1)

/** Reads as "8 room hours with every payment (Meeting Room)", or just "Locker". */
export function benefitLabel(benefit: LabelledBenefit): string {
    const type = formatEnumLabel(benefit.benefitType)
    if (benefit.benefitKind === "amenity") return apiString(benefit.amenityName) ?? sentence(type)
    if (benefit.benefitKind !== "credit") return ENTITLEMENT_LABELS[benefit.benefitType] ?? sentence(type)

    const amount = apiNumber(benefit.amount)
    const days = apiNumber(benefit.expiresAfterDays)
    const place = apiString(benefit.resourceTypeName)
    return [
        amount === null ? sentence(CREDIT_UNITS[benefit.benefitType]?.[1] ?? type) : creditText(benefit.benefitType, amount),
        benefit.renewal === "per_cycle" && " with every payment",
        benefit.renewal === "once" && ", given once",
        days !== null && `, valid for ${days} ${days === 1 ? "day" : "days"}`,
        place && ` (${place})`,
    ]
        .filter(Boolean)
        .join("")
}

const KINDS = ["credit", "entitlement", "amenity"]

/** Credits first, then what is allowed, then amenities. The API sends them in no fixed order. */
export function sortBenefits<B extends LabelledBenefit>(benefits: B[]): B[] {
    return benefits.toSorted(
        (a, b) =>
            KINDS.indexOf(a.benefitKind) - KINDS.indexOf(b.benefitKind) ||
            benefitLabel(a).localeCompare(benefitLabel(b), "en", { numeric: true })
    )
}
