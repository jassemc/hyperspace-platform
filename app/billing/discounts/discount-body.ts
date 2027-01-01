import { num, text, textList } from "@/lib/action-state"
import type { CreateDiscountDto, DiscountDto, DiscountKind, FreeTimeUnit, UpdateDiscountDto } from "@/lib/service/HsService"

type Refused = { error: string }

/** Every field of the value and the duration; null where the discount does not use it. */
interface Terms {
  percentOff: number | null
  amountOffHt: number | null
  freeCount: number | null
  freeUnit: FreeTimeUnit | null
  durationCycles: number | null
}

export type ValueType = "percent" | "amount" | "free"
export type Lasts = "always" | "one" | "some"

/** The kind of value a stored discount has; a new one starts with a percent. */
export function startingValueType(discount: Pick<DiscountDto, "percentOff" | "amountOffHt" | "freeCount"> | null | undefined): ValueType {
  if (discount?.freeCount != null) return "free"
  return discount?.amountOffHt != null ? "amount" : "percent"
}

export function startingLasts(cycles: number | null | undefined): Lasts {
  if (!cycles) return "always"
  return cycles === 1 ? "one" : "some"
}

/** Whether it ends by itself. The website offers only what does not. */
export const isLimited = (kind: DiscountKind, valueType: ValueType, lasts: Lasts) =>
  kind === "plan" && (valueType === "free" || lasts !== "always")

const NO_TERMS: Terms = { percentOff: null, amountOffHt: null, freeCount: null, freeUnit: null, durationCycles: null }

/** What the API counts free time in, for each kind. */
export const FREE_UNITS: Record<DiscountKind, { value: FreeTimeUnit; label: string }[]> = {
  plan: [
    { value: "day", label: "Days" },
    { value: "week", label: "Weeks" },
    { value: "month", label: "Months" },
  ],
  resource_rate: [
    { value: "hour", label: "Hours" },
    { value: "day", label: "Days" },
  ],
}

const isCount = (value: number | undefined, max: number): value is number =>
  value !== undefined && Number.isInteger(value) && value >= 1 && value <= max

function readValue(formData: FormData, kind: DiscountKind): Refused | Partial<Terms> {
  const valueType = text(formData, "valueType") // "percent" | "amount" | "free"
  if (valueType === "free") {
    const freeCount = num(formData, "freeCount")
    const freeUnit = FREE_UNITS[kind].find(({ value }) => value === text(formData, "freeUnit"))?.value
    if (!isCount(freeCount, 366)) return { error: "Enter a whole number of free time, from 1 to 366." }
    if (!freeUnit) return { error: kind === "plan" ? "Choose days, weeks or months." : "Choose hours or days." }
    return { freeCount, freeUnit }
  }
  const percentOff = valueType === "percent" ? num(formData, "percentOff") : undefined
  const amountOffHt = valueType === "amount" ? num(formData, "amountOffHt") : undefined
  if (percentOff !== undefined) {
    return percentOff > 0 && percentOff <= 100 ? { percentOff } : { error: "The percent must be above 0 and at most 100." }
  }
  if (amountOffHt !== undefined) return amountOffHt > 0 ? { amountOffHt } : { error: "The amount must be above 0." }
  return { error: "Enter how much it takes off." }
}

/** Free time ends when it is used up, and a room discount counts once, so neither has a duration. */
function readDuration(formData: FormData, limitable: boolean): Refused | Pick<Terms, "durationCycles"> {
  const lasts = limitable ? text(formData, "lasts") : undefined
  if (lasts === "one") return { durationCycles: 1 }
  if (lasts !== "some") return { durationCycles: null }
  const bills = num(formData, "bills")
  return isCount(bills, 120) ? { durationCycles: bills } : { error: "Enter a whole number of bills, from 1 to 120." }
}

/** What create and update share: one value, and the right targets for the kind. */
function readDiscount(formData: FormData, kind: DiscountKind) {
  const value = readValue(formData, kind)
  if ("error" in value) return value
  const forPlans = kind === "plan"
  const duration = readDuration(formData, forPlans && value.freeCount === undefined)
  if ("error" in duration) return duration
  const appliesToAll = formData.get("appliesToAll") === "on"
  const planIds = forPlans && !appliesToAll ? textList(formData, "planIds") : []
  const resourceRateIds = !forPlans && !appliesToAll ? textList(formData, "resourceRateIds") : []
  if (forPlans && !appliesToAll && planIds.length === 0) return { error: "Choose at least one plan." }
  if (!forPlans && !appliesToAll && resourceRateIds.length === 0) return { error: "Choose at least one room price." }
  const validFrom = text(formData, "validFrom")
  const validUntil = text(formData, "validUntil")
  if (validFrom && validUntil && validUntil < validFrom) return { error: "The last day is before the first day." }
  const terms: Terms = { ...NO_TERMS, ...value, ...duration }
  const limited = isLimited(kind, startingValueType(terms), startingLasts(terms.durationCycles))
  return {
    terms,
    validFrom,
    validUntil,
    rest: {
      planIds,
      resourceRateIds,
      appliesToAll,
      isPublic: !limited && formData.get("isPublic") === "on",
      ...(forPlans && { combinable: formData.get("combinable") === "on" }),
    },
  }
}

export function createBody(formData: FormData): Refused | { body: CreateDiscountDto } {
  const name = text(formData, "name")
  const code = text(formData, "code")?.toUpperCase()
  const kind = text(formData, "kind") as DiscountKind | undefined
  if (!name) return { error: "Give it a name." }
  if (!code) return { error: "Give it a code." }
  if (!kind) return { error: "Choose what it is for." }
  const read = readDiscount(formData, kind)
  if ("error" in read) return read
  const { terms, validFrom, validUntil, rest } = read
  const used: Partial<CreateDiscountDto> = Object.fromEntries(Object.entries(terms).filter(([, value]) => value !== null))
  return {
    body: { name, code, kind, ...rest, ...used, ...(validFrom && { validFrom }), ...(validUntil && { validUntil }) },
  }
}

export function updateBody(formData: FormData): Refused | { id: string; body: UpdateDiscountDto } {
  const id = text(formData, "id")
  const kind = text(formData, "kind") as DiscountKind | undefined // hidden field; kind is immutable
  if (!id || !kind) return { error: "The discount is missing. Reload the page." }
  const read = readDiscount(formData, kind)
  if ("error" in read) return read
  const { terms, validFrom, validUntil, rest } = read
  return {
    id,
    body: {
      name: text(formData, "name"),
      code: text(formData, "code")?.toUpperCase(),
      ...rest,
      // The API clears a field on null and leaves a missing one as it is.
      ...terms,
      validFrom: validFrom ?? null,
      validUntil: validUntil ?? null,
    },
  }
}
