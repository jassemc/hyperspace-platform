import { formatAmount, formatSum } from "@/lib/format"

export type Unit = "money" | "count"

export interface MonthRow {
  /** As the axis writes it. */
  label: string
  /** As the tooltip writes it. Without one, `label` is a long name, cut to three letters for the axis. */
  longLabel?: string
  parts: number[]
  /** The month still running. */
  unfinished?: boolean
}

export interface ChartRow {
  /** Its place among the rows it was made from. */
  index: number
  label: string
  unfinished: boolean
  p0: number
  p1?: number
  p2?: number
}

/** What Recharts is given: short month names, and nothing below zero unless `signed`. */
export function chartRows(rows: MonthRow[], signed = false): ChartRow[] {
  return rows.map(({ label, longLabel, parts, unfinished = false }, index) => {
    const [p0 = 0, ...others] = parts.map((part) => (signed ? part : Math.max(part, 0)))
    return {
      index,
      label: longLabel ? label : label.slice(0, 3),
      unfinished,
      p0,
      ...Object.fromEntries(others.map((part, place) => [`p${place + 1}`, part])),
    }
  })
}

/** One in how many months has its name on the axis. */
function tickEvery(count: number): number {
  return count > 12 ? 3 : 1
}

/**
 * Whether a month has its name on the axis. Counted back from the last month, so that the running one is always named.
 * A phone has no room for more than eight names over a long period, so there every other one goes.
 */
export function axisName(index: number, count: number): "always" | "wide" | "never" {
  const every = tickEvery(count)
  const back = count - 1 - index
  if (back % every !== 0) return "never"
  return every > 1 && count / every > 8 && (back / every) % 2 === 1 ? "wide" : "always"
}

/** The pixels a bar has at least, so a tiny figure next to a large one is still seen. None for zero. */
export function leastHeight(row: ChartRow | undefined, key: "p0" | "p1" | "p2"): number {
  return (row?.[key] ?? 0) > 0 ? 2 : 0
}

/** False when there is nothing above zero to draw. */
export function hasBars(rows: { parts: number[] }[]): boolean {
  return rows.some(({ parts }) => parts.some((part) => part > 0))
}

/** Each figure as a percentage of the largest. */
export function barHeights(values: number[]): number[] {
  return shares(values, Math.max(0, ...values))
}

/** Each part as a percentage of the total. */
export function shares(parts: number[], total: number): number[] {
  return parts.map((part) => (total > 0 ? (Math.max(part, 0) / total) * 100 : 0))
}

/** Whether the rows are days, which the axis names by their number alone. */
export function isDaily(rows: Pick<MonthRow, "label">[]): boolean {
  return rows.length > 0 && rows.every(({ label }) => /^\d+$/.test(label))
}

/**
 * Round numbers for the axis, about five steps in all, and where the drawing ends. It ends on a round number above,
 * and just under the lowest figure below: a small cost next to a large income needs no empty half.
 */
export function axisScale(values: number[], whole = false): { ticks: number[]; domain: [number, number] } {
  const low = Math.min(0, ...values)
  const high = Math.max(0, ...values)
  const rough = (high - low || 1) / 5
  const power = 10 ** Math.floor(Math.log10(rough))
  const nice = ([1, 2, 2.5, 5, 10].find((times) => times * power >= rough) ?? 10) * power
  const step = whole ? Math.max(1, Math.ceil(nice)) : nice
  const top = Math.ceil(high / step)
  const bottom = Math.ceil(low / step)
  const ticks = Array.from({ length: top - bottom + 1 }, (_, index) => Number(((bottom + index) * step).toFixed(6)))
  return { ticks, domain: [Math.min(low * 1.15, ticks[0]) || 0, Number((top * step).toFixed(6))] }
}

/** A round number of the axis, without its unit: in full, or short as "12.5K" on an axis that reaches 10,000. */
export function axisFigure(value: number, largest: number): string {
  if (Math.abs(largest) < 10_000) return formatAmount(value)
  return new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 }).format(value)
}

/** A figure as the tooltip writes it. */
export function figureText(value: number, unit: Unit): string {
  return unit === "count" ? formatAmount(Math.round(value)) : formatSum(value)
}
