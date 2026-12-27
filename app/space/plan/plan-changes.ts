import type { CreatePlanBenefitDto, PlanBenefitDto, PlanDto, PlanKind } from "@/lib/service/HsService"
import { benefitKeys } from "./plan-includes"

/** What people sign up to. The API keeps these fixed for everyone already on the plan. */
export interface PlanTerms {
  kind?: PlanKind
  cycleMonths?: number
  priceHt?: number
  vatRate?: number
  deposit?: number
  setupFee?: number
  extraIds?: string[]
  benefits?: CreatePlanBenefitDto[]
}

type PlanWithTerms = Pick<PlanDto, "kind" | "cycleMonths" | "priceHt" | "vatRate" | "deposit" | "setupFee"> & {
  extras: { id: string }[]
  benefits: Omit<PlanBenefitDto, "id" | "createdAt" | "updatedAt">[]
}

export function termsOf(plan: PlanWithTerms): PlanTerms {
  const { kind, cycleMonths, priceHt, vatRate, deposit, setupFee, extras, benefits } = plan
  return {
    kind,
    cycleMonths: cycleMonths ?? undefined,
    priceHt,
    vatRate,
    deposit,
    setupFee,
    extraIds: extras.map(({ id }) => id),
    benefits: benefits as CreatePlanBenefitDto[],
  }
}

const sameList = (a: string[], b: string[]) => a.length === b.length && a.every((item) => b.includes(item))

function same(term: keyof PlanTerms, a: PlanTerms, b: PlanTerms): boolean {
  if (term === "extraIds" && a.extraIds && b.extraIds) return sameList(a.extraIds, b.extraIds)
  if (term === "benefits" && a.benefits && b.benefits) {
    return JSON.stringify(benefitKeys(a.benefits)) === JSON.stringify(benefitKeys(b.benefits))
  }
  return a[term] === b[term]
}

/**
 * The fields to send for an update. Sending a term, even an unchanged one,
 * makes the API archive a plan in use and put a copy in its place.
 */
export function withoutUnchangedTerms<T extends PlanTerms>(fields: T, before: PlanTerms): Partial<T> {
  const terms: (keyof PlanTerms)[] = ["kind", "cycleMonths", "priceHt", "vatRate", "deposit", "setupFee", "extraIds", "benefits"]
  const unchanged = terms.filter((term) => same(term, fields, before))
  return Object.fromEntries(Object.entries(fields).filter(([field]) => !unchanged.includes(field as keyof PlanTerms))) as Partial<T>
}
