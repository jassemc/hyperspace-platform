import { useId } from "react"
import { cn } from "@/lib/utils"

/** The small chart under a figure. */
export type Spark =
  /** Oldest first. */
  | { kind: "line" | "bars"; values: number[] }
  /** How much of a whole, from 0 to 1, and what stands at each end of it. */
  | { kind: "gauge"; share: number; ends?: { part?: string; whole?: string } }
  /** The parts of the figure, side by side. */
  | { kind: "split"; parts: number[]; fills?: string[] }

/** From the strongest to the faintest: a part further down the list takes the last one. */
const SHADES = ["bg-chart-1", "bg-chart-2", "bg-chart-3", "bg-chart-4", "bg-chart-5", "bg-tint"]
export const shadeOf = (index: number): string => SHADES[Math.min(index, SHADES.length - 1)]

/** Drawn in the colour of the text around it. Hidden from screen readers, but for the words at its ends. */
export function SparkChart({ spark, className }: Readonly<{ spark: Spark; className?: string }>) {
  const ends = spark.kind === "gauge" ? spark.ends : undefined
  return (
    <span data-slot="spark" className={cn("block w-full text-chart-1", className)}>
      <span aria-hidden="true" className="flex h-11 w-full items-end">
        <Drawing spark={spark} />
      </span>
      {ends && (
        <span className="mt-1.5 flex flex-wrap justify-between gap-x-3 text-sm leading-tight text-muted-foreground">
          <span>{ends.part}</span>
          <span>{ends.whole}</span>
        </span>
      )}
    </span>
  )
}

function Drawing({ spark }: Readonly<{ spark: Spark }>) {
  switch (spark.kind) {
    case "line":
      return <Line values={spark.values} />
    case "bars":
      return <Bars values={spark.values} />
    case "gauge":
      return <Gauge share={spark.share} />
    case "split":
      return <SplitMeter ticks parts={spark.parts} fills={spark.fills} />
  }
}

const Baseline = () => <span className="h-px w-full bg-current opacity-30" />

/** Where each value sits, from 0 at the bottom to 1 at the top. Zero is always in view. */
export function heights(values: number[]): number[] {
  const low = Math.min(0, ...values)
  const span = Math.max(0, ...values) - low
  return values.map((value) => (span > 0 ? (value - low) / span : 0))
}

/**
 * One curve through every point, evenly spaced, that never goes above or below its values:
 * it is level where they turn, and otherwise keeps the direction it came with.
 */
function smooth(points: number[][]): string {
  const step = points[1][0] - points[0][0]
  const slopes = points.slice(1).map(([, y], index) => (y - points[index][1]) / step)
  const inner = slopes.slice(1).map((next, index) => {
    const before = slopes[index]
    return before * next <= 0 ? 0 : Math.sign(next) * Math.min(Math.abs(before), Math.abs(next), Math.abs(before + next) / 4) * 2
  })
  const ending = (slope: number, beside: number | undefined) => (beside === undefined ? slope : (3 * slope - beside) / 2)
  const tangents = [ending(slopes[0], inner[0]), ...inner, ending(slopes[slopes.length - 1], inner.at(-1))]

  const at = (...numbers: number[]) => numbers.map((number) => number.toFixed(2)).join(" ")
  return points
    .map(([x, y], index) => {
      if (index === 0) return `M${at(x, y)}`
      const [fromX, fromY] = points[index - 1]
      const third = step / 3
      return `C${at(fromX + third, fromY + third * tangents[index - 1], x - third, y - third * tangents[index], x, y)}`
    })
    .join("")
}

function Line({ values }: Readonly<{ values: number[] }>) {
  const fade = useId()
  if (values.length < 2 || values.every((value) => value === 0)) return <Baseline />
  const path = smooth(heights(values).map((height, index) => [(index / (values.length - 1)) * 100, 30 - height * 28]))
  return (
    <svg viewBox="0 0 100 32" preserveAspectRatio="none" className="size-full overflow-visible">
      <linearGradient id={fade} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="currentColor" stopOpacity={0.25} />
        <stop offset="100%" stopColor="currentColor" stopOpacity={0} />
      </linearGradient>
      <path d={`${path}L100 32L0 32Z`} fill={`url(#${fade})`} />
      <path d={path} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
    </svg>
  )
}

/** Each bar stands on a faint mark, which stays when there is nothing to draw. */
function Bars({ values }: Readonly<{ values: number[] }>) {
  if (values.every((value) => value <= 0)) return <Baseline />
  const most = Math.max(...values)
  return (
    <span className="flex h-full w-full items-end justify-between gap-0.5">
      {values.map((value, index) => (
        <span key={index} className="flex h-full max-w-2.5 min-w-px flex-1 flex-col justify-end gap-1">
          {value > 0 && (
            <span className="min-h-0.5 rounded-[2px] bg-current" style={{ height: `${(value / most) * 100}%` }} />
          )}
          <span className="h-1 shrink-0 rounded-[1px] bg-current opacity-20" />
        </span>
      ))}
    </span>
  )
}

function Gauge({ share }: Readonly<{ share: number }>) {
  const filled = Math.min(Math.max(share, 0), 1)
  return (
    <span className="relative h-8 w-full">
      <span className="absolute inset-0 ticks opacity-20" />
      {filled > 0 && <span className="absolute inset-y-0 left-0 ticks" style={{ width: `max(2px, ${filled * 100}%)` }} />}
    </span>
  )
}

/** One bar cut into its parts, thin and solid or made of ticks. What is not above zero has no place in it. */
export function SplitMeter({ parts, fills, ticks = false }: Readonly<{ parts: number[]; fills?: string[]; ticks?: boolean }>) {
  if (parts.every((part) => part <= 0)) return <Baseline />
  return (
    <span className={cn("flex w-full gap-0.5", ticks ? "h-8" : "h-2")}>
      {parts.map(
        (part, index) =>
          part > 0 && (
            <span
              key={index}
              className={cn("min-w-0.5", ticks ? "tick-mask" : "rounded-[1px]", fills?.[index] ?? shadeOf(index))}
              style={{ flexGrow: part, flexBasis: 0 }}
            />
          ),
      )}
    </span>
  )
}
