import type { Choice } from "@/components/form/fields"
import { benefitLabel } from "@/lib/benefits"
import type { PlanKind } from "@/lib/service/HsService"
import { type CreditLine, type IncludeOption, type PlanIncludes, toBenefits } from "./plan-includes"
import { everyMonths } from "./plan-words"

/** The months between payments, or one of the two answers that are not a usual number of them. */
export type Cadence = "1" | "3" | "6" | "12" | "once" | "other"

const USUAL = ["1", "3", "6", "12"] as const

/** The answers to how often a plan is paid. The API cannot turn a plan that repeats into a one-time one. */
export function cadences(savedKind?: PlanKind): Choice<Cadence>[] {
  return [
    ...USUAL.map((months) => ({ value: months, label: everyMonths(Number(months)) })),
    ...(savedKind === "recurring" ? [] : [{ value: "once" as const, label: "One time" }]),
    { value: "other", label: "Something else" },
  ]
}

export function cadenceOf(plan?: { kind: PlanKind; cycleMonths?: number | null } | null): Cadence {
  if (!plan) return "1"
  if (plan.kind === "one_off") return "once"
  return USUAL.find((months) => Number(months) === (plan.cycleMonths ?? 1)) ?? "other"
}

export function paidAs(cadence: Cadence, otherMonths: string): { kind: PlanKind; months: string } {
  if (cadence === "once") return { kind: "one_off", months: "" }
  return { kind: "recurring", months: cadence === "other" ? otherMonths : cadence }
}

/** Without a next payment to give them again, credits are given once. */
export function withPayments(credits: CreditLine[], repeats: boolean): CreditLine[] {
  return repeats ? credits : credits.map((credit) => ({ ...credit, renewal: "once" }))
}

/** What people get, in words, as the plan will list it. */
export function includeLines(
  { ticked, credits }: PlanIncludes,
  options: IncludeOption[],
  types: { id: string; name: string }[],
): string[] {
  const written = credits.filter(({ amount }) => Number(amount) > 0)
  return [
    ...toBenefits({ ticked: [], credits: written }, []).map((credit) =>
      benefitLabel({ ...credit, resourceTypeName: types.find(({ id }) => id === credit.resourceTypeId)?.name }),
    ),
    ...options.filter(({ value }) => ticked.includes(value)).map(({ label }) => label),
  ]
}
