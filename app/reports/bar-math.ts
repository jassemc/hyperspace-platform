import { formatAmount, formatSum } from "@/lib/format"

export type Unit = "money" | "count"

export interface MonthRow {
  label: string
  parts: number[]
  /** The month still running. */
  unfinished?: boolean
}

export interface ChartRow {
  label: string
  unfinished: boolean
  p0: number
  p1?: number
  p2?: number
}

/** What Recharts is given: short month names, and no bar below zero. */
export function chartRows(rows: MonthRow[]): ChartRow[] {
  return rows.map(({ label, parts, unfinished = false }) => {
    const [p0 = 0, ...others] = parts.map((part) => Math.max(part, 0))
    return {
      label: label.slice(0, 3),
      unfinished,
      p0,
      ...Object.fromEntries(others.map((part, index) => [`p${index + 1}`, part])),
    }
  })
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
