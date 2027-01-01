import { DEFAULT_TIMEZONE } from "@/lib/timezone"
/**
 * Money and rate formatting for the API's current units.
 *
 * Prices are kept in dinars (TND) excluding VAT — `240` is 240 TND, not millimes — and
 * shown with VAT first, as on the website; HT stands beside it where there is room.
 *
 * VAT is a plain percentage (`19` is 19%, `20.5` is 20.5%). The API used to
 * express both in minor units (millimes, basis points); anything still dividing
 * by 1000 or 100 is stale.
 */

const PRICE_FORMAT = new Intl.NumberFormat("en-US", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 3,
})

/** The number alone, for figures that set the currency apart. */
export function formatAmount(value: number): string {
    return PRICE_FORMAT.format(value)
}

/** Price excluding VAT, e.g. `240 TND`. */
export function formatPriceHt(value: number | null | undefined): string {
    if (value === null || value === undefined || Number.isNaN(value)) return "-"
    return `${PRICE_FORMAT.format(value)} TND`
}

/** The same with the word for it, where a reader could take it for the price with VAT: `240 TND HT`. */
export function formatHt(value: number | null | undefined): string {
    const price = formatPriceHt(value)
    return price === "-" ? price : `${price} HT`
}

/** A sum of prices: sums pick up float noise that would print as a third decimal. */
export function formatSum(value: number): string {
    // Plus 0: noise just below zero rounds to -0, which would print its sign.
    return formatPriceHt(Math.round(value * 1000) / 1000 + 0)
}

/**
 * A price with VAT to two decimals, as the website shows it: 289.999 reads `290 TND`. The third
 * one is left by rounding the VAT. Display only, and never for what an invoice or payment says.
 */
export function formatTtcAmount(value: number): string {
    return formatSum(Math.round(Math.round(value * 1000) / 10) / 100)
}

/** The same with the word for it, e.g. `190.4 TND TTC`. */
export function formatTtc(value: number): string {
    return `${formatTtcAmount(value)} TTC`
}

/** The total of an invoice or receipt, to the millime. */
export function formatExactTtc(value: number): string {
    return `${formatSum(value)} TTC`
}

/** The price with VAT of one that is kept without, where only one fits: `190.4 TND TTC`. */
export function formatHtAsTtc(priceHt: number, vatRate: number): string {
    return formatTtc(priceTtc(priceHt, vatRate))
}

/** VAT rate as a percentage, e.g. `19%`. */
export function formatVatRate(value: number | null | undefined): string {
    if (value === null || value === undefined || Number.isNaN(value)) return "-"
    return `${PRICE_FORMAT.format(value)}%`
}

/** Price including VAT, derived from the HT price and the VAT percentage. */
export function priceTtc(priceHt: number, vatRate: number): number {
    return priceHt * (1 + vatRate / 100)
}

/** Turns a snake_case or kebab-case API enum into a readable label. */
export function formatEnumLabel(value: string): string {
    return value.replaceAll("-", " ").replaceAll("_", " ")
}

/** "11 Jan 2027", the same in every browser and on the server. */
const shortDate = (date: Date) =>
    date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })

/** Short date for table cells; `-` when the value is missing or unparseable. */
export function formatDate(value: string | null | undefined): string {
    if (!value) return "-"
    const date = new Date(value)
    return Number.isNaN(date.getTime()) ? "-" : shortDate(date)
}

/**
 * A plain YYYY-MM-DD calendar date (a requested day, a validity bound) —
 * read as a local date, never as UTC midnight, so it cannot slip to the day
 * before in a browser west of Greenwich. `-` when missing or unparseable.
 */
export function formatCalendarDate(value: string | null | undefined): string {
    if (!value) return "-"
    const [year, month, day] = value.slice(0, 10).split("-").map(Number)
    if (!year || !month || !day) return "-"
    return shortDate(new Date(year, month - 1, day))
}

/**
 * Today as a business date, not the browser's, since the API works in
 * business dates.
 *
 * The zone is a parameter with a deployment default (#74): a caller that
 * knows which location it is talking about should pass that location's
 * own zone, rather than every date default assuming one region.
 */
export function businessToday(timeZone: string = DEFAULT_TIMEZONE): string {
    return new Intl.DateTimeFormat("en-CA", { timeZone }).format(new Date())
}

/** The day after a `YYYY-MM-DD` day. */
export function nextDay(day: string): string {
    const date = new Date(`${day}T00:00:00Z`)
    date.setUTCDate(date.getUTCDate() + 1)
    return date.toISOString().slice(0, 10)
}

/** @deprecated Named for one region; use businessToday(). */
export const todayInTunis = businessToday

/**
 * Date and time in a given zone. `timeZone` is required, not defaulted:
 * a default is how a single region creeps back into a multi-region
 * product. Callers take it from the location the value belongs to.
 */
export function formatDateTime(
    value: string | null | undefined,
    timeZone: string
): string {
    if (!value) return "-"
    const date = new Date(value)
    if (Number.isNaN(date.getTime())) return "-"
    return new Intl.DateTimeFormat("en-GB", {
        timeZone,
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    }).format(date)
}

/** Weekday and calendar date in a zone, e.g. `Thu 27 Aug 2026`. */
export function formatDayLabel(
    value: string | null | undefined,
    timeZone: string
): string {
    if (!value) return "-"
    const date = new Date(value)
    if (Number.isNaN(date.getTime())) return "-"
    return new Intl.DateTimeFormat("en-GB", {
        timeZone,
        weekday: "short",
        day: "numeric",
        month: "short",
        year: "numeric",
    }).format(date)
}

/** Calendar day key in a zone (`2026-08-27`), for same-day comparisons. */
export function dayKey(value: string, timeZone: string): string {
    return new Intl.DateTimeFormat("en-CA", {
        timeZone,
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
    }).format(new Date(value))
}

/** Just the clock time, for calendar axes and block labels. */
export function formatTimeOfDay(
    value: string | null | undefined,
    timeZone: string
): string {
    if (!value) return "-"
    const date = new Date(value)
    if (Number.isNaN(date.getTime())) return "-"
    return new Intl.DateTimeFormat("en-GB", {
        timeZone,
        hour: "2-digit",
        minute: "2-digit",
        hourCycle: "h23",
    }).format(date)
}

/**
 * "2 h ago", "yesterday", "3 d ago" — the coarse reading the desk wants
 * beside an absolute timestamp (#87 / O-01). Deliberately blunt: this
 * answers "did this come in over the weekend?", not "exactly when".
 *
 * `now` is injectable so the behaviour can be tested without freezing
 * the clock.
 */
export function formatRelativeTime(
  value: string | null | undefined,
  now: Date = new Date()
): string {
  if (!value) return "-"
  const then = new Date(value)
  if (Number.isNaN(then.getTime())) return "-"

  const seconds = Math.round((now.getTime() - then.getTime()) / 1000)
  if (seconds < 0) return "just now"
  if (seconds < 60) return "just now"

  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `${minutes} min ago`

  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours} h ago`

  const days = Math.floor(hours / 24)
  if (days === 1) return "yesterday"
  if (days < 30) return `${days} d ago`

  const months = Math.floor(days / 30)
  if (months < 12) return `${months} mo ago`

  return `${Math.floor(months / 12)} y ago`
}
