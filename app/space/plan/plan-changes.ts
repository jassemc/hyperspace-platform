import type { PlanDto, PlanKind } from "@/lib/service/HsService"

/** What people sign up to. The API keeps these fixed for everyone already on the plan. */
export interface PlanTerms {
  kind?: PlanKind
  cycleMonths?: number
  priceHt?: number
  vatRate?: number
  deposit?: number
  setupFee?: number
  extraIds?: string[]
}

type PlanWithTerms = Pick<PlanDto, "kind" | "cycleMonths" | "priceHt" | "vatRate" | "deposit" | "setupFee"> & { extras: { id: string }[] }

export function termsOf(plan: PlanWithTerms): PlanTerms {
  const { kind, cycleMonths, priceHt, vatRate, deposit, setupFee, extras } = plan
  return { kind, cycleMonths: cycleMonths ?? undefined, priceHt, vatRate, deposit, setupFee, extraIds: extras.map(({ id }) => id) }
}

const same = (a: unknown, b: unknown) =>
  Array.isArray(a) && Array.isArray(b) ? a.length === b.length && a.every((item) => b.includes(item)) : a === b

/**
 * The fields to send for an update. Sending a term, even an unchanged one,
 * makes the API archive a plan in use and put a copy in its place.
 */
export function withoutUnchangedTerms<T extends PlanTerms>(fields: T, before: PlanTerms): Partial<T> {
  const terms: (keyof PlanTerms)[] = ["kind", "cycleMonths", "priceHt", "vatRate", "deposit", "setupFee", "extraIds"]
  const unchanged = terms.filter((term) => same(fields[term], before[term]))
  return Object.fromEntries(Object.entries(fields).filter(([field]) => !unchanged.includes(field as keyof PlanTerms))) as Partial<T>
}
