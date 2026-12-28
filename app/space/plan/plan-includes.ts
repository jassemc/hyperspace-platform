import type { AmenityDto, BenefitRenewal, CreatePlanBenefitDto, PlanBenefitDto } from "@/lib/service/HsService"
import { benefitLabel, ENTITLEMENT_LABELS, sortBenefits } from "@/lib/benefits"

/** One line of credits as typed, so a half-written number is left alone. */
export interface CreditLine {
  key: number
  type: string
  amount: string
  renewal: BenefitRenewal
  /** "" lasts until the next payment, or for good when it is given once. */
  days: string
  /** Room hours only; "" is any room. */
  resourceTypeId: string
  config: Record<string, unknown>
}

/** What a plan includes, as the form holds it. */
export interface PlanIncludes {
  /** Keys of `includeOptions`. */
  ticked: string[]
  credits: CreditLine[]
}

export interface IncludeOption {
  value: string
  label: string
  /** The drawing of an amenity. */
  icon?: string | null
  benefit: CreatePlanBenefitDto
}

type Benefit = Omit<PlanBenefitDto, "id" | "createdAt" | "updatedAt">

const keyOf = ({ benefitKind, benefitType, amenityId }: Pick<Benefit, "benefitKind" | "benefitType" | "amenityId">) =>
  amenityId ? `amenity:${amenityId}` : `${benefitKind}:${benefitType}`

/** A credit spends letter by letter, so only what the app spends is on offer. */
export const CREDIT_TYPES = [
  { value: "half_day", label: "Half days of coworking" },
  { value: "room_hour", label: "Hours in rooms" },
]

export const newCredit = (key: number): CreditLine => ({
  key,
  type: "half_day",
  amount: "",
  renewal: "per_cycle",
  days: "",
  resourceTypeId: "",
  config: {},
})

export function startIncludes(benefits: Benefit[] = []): PlanIncludes {
  return {
    ticked: [...new Set(benefits.filter(({ benefitKind }) => benefitKind !== "credit").map(keyOf))],
    credits: sortBenefits(benefits)
      .filter(({ benefitKind }) => benefitKind === "credit")
      .map((credit, key) => ({
        key,
        type: credit.benefitType,
        amount: String(credit.amount ?? ""),
        renewal: credit.renewal ?? "per_cycle",
        days: String(credit.expiresAfterDays ?? ""),
        resourceTypeId: credit.resourceTypeId ?? "",
        config: credit.config ?? {},
      })),
  }
}

/** Everything to tick. What the plan has now stays on offer, even when no list names it. */
export function includeOptions(amenities: (Pick<AmenityDto, "id" | "slug" | "name"> & Partial<Pick<AmenityDto, "icon">>)[], own: Benefit[] = []) {
  const kept = own
    .filter(({ benefitKind }) => benefitKind !== "credit")
    .map((benefit): IncludeOption => {
      const { benefitKind, benefitType, amenityId, config } = benefit
      return {
        value: keyOf(benefit),
        label: benefitLabel(benefit),
        icon: benefit.amenityIcon,
        benefit: { benefitKind, benefitType, config: config ?? {}, ...(amenityId ? { amenityId } : {}) },
      }
    })
  const merge = (listed: IncludeOption[], kind: string) => {
    const before = kept.filter(({ benefit }) => benefit.benefitKind === kind)
    const all = [...listed.map((option) => before.find(({ value }) => value === option.value) ?? option), ...before]
    return all.filter((option, index) => all.findIndex(({ value }) => value === option.value) === index)
  }
  return {
    allowed: merge(
      Object.entries(ENTITLEMENT_LABELS).map(([type, label]) => ({
        value: `entitlement:${type}`,
        label,
        benefit: { benefitKind: "entitlement", benefitType: type, config: {} },
      })),
      "entitlement"
    ),
    amenities: merge(
      amenities.map(({ id, slug, name, icon }) => ({
        value: `amenity:${id}`,
        label: name,
        icon,
        benefit: { benefitKind: "amenity", benefitType: slug.slice(0, 64), amenityId: id, config: {} },
      })),
      "amenity"
    ),
  }
}

export function toBenefits({ ticked, credits }: PlanIncludes, options: IncludeOption[]): CreatePlanBenefitDto[] {
  return [
    ...credits.map(({ type, amount, renewal, days, resourceTypeId, config }): CreatePlanBenefitDto => ({
      benefitKind: "credit",
      benefitType: type,
      amount: Number(amount),
      renewal,
      ...(days ? { expiresAfterDays: Number(days) } : {}),
      ...(type === "room_hour" && resourceTypeId ? { resourceTypeId } : {}),
      config,
    })),
    ...options.filter(({ value }) => ticked.includes(value)).map(({ benefit }) => benefit),
  ]
}

/** The same whatever the order, to tell whether anything changed. */
export function benefitKeys(benefits: (CreatePlanBenefitDto | Benefit)[]): string[] {
  return benefits
    .map(({ benefitKind, benefitType, amount, renewal, expiresAfterDays, resourceTypeId, amenityId }) =>
      JSON.stringify([benefitKind, benefitType, amount ?? null, renewal ?? null, expiresAfterDays ?? null, resourceTypeId ?? null, amenityId ?? null])
    )
    .toSorted()
}

/** What the form posted, or undefined when it cannot be read: then nothing is changed. */
export function readBenefits(json: string | undefined): CreatePlanBenefitDto[] | undefined {
  try {
    const benefits: unknown = JSON.parse(json ?? "")
    return Array.isArray(benefits) ? (benefits as CreatePlanBenefitDto[]) : undefined
  } catch {
    return undefined
  }
}
