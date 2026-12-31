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

/** What Recharts is given: short month names, and no bar below zero. */
export function chartRows(rows: MonthRow[]): ChartRow[] {
  return rows.map(({ label, longLabel, parts, unfinished = false }, index) => {
    const [p0 = 0, ...others] = parts.map((part) => Math.max(part, 0))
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

/** A figure as the axis and the tooltip write it. */
export function figureText(value: number, unit: Unit): string {
  return unit === "count" ? formatAmount(Math.round(value)) : formatSum(value)
}
