"use client"

import { useId, useState } from "react"
import { ChartColumn, ChartLine, Check } from "lucide-react"
import {
  Area,
  Bar,
  CartesianGrid,
  ComposedChart,
  Rectangle,
  ReferenceLine,
  XAxis,
  YAxis,
  type BarShapeProps,
  type XAxisTickContentProps,
} from "recharts"
import { focusRing } from "@/components/form/form-section"
import { shadeOf, SplitMeter } from "@/components/spark"
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"
import { axisFigure, axisName, axisScale, chartRows, figureText, hasBars, isDaily, leastHeight, shares, type ChartRow, type MonthRow, type Unit } from "./bar-math"
import { shareText } from "./figures-text"

const FILLS = ["bg-series-1", "bg-series-2", "bg-series-3"]
const KEYS = ["p0", "p1", "p2"] as const
type Key = (typeof KEYS)[number]
type Look = "lines" | "bars"

/** What remains is not one more figure of the same kind: it has the colour of the text. */
const colourOf = (index: number, flow: boolean) => (flow && index === 2 ? "var(--foreground)" : `var(--series-${index + 1})`)
const fillOf = (index: number, flow: boolean) => (flow && index === 2 ? "bg-foreground" : FILLS[index])

/**
 * Up to three figures over the months or days of the period, as lines or as bars. Each can be switched off,
 * but never the last one. The drawing is hidden from screen readers: the table under it says the same.
 */
export function TrendChart({
  rows,
  legend,
  unit = "money",
  stacked = false,
  flow = false,
}: Readonly<{
  rows: MonthRow[]
  legend: string[]
  unit?: Unit
  /** As bars, the parts sit on top of each other. */
  stacked?: boolean
  /** The parts are what comes in, what goes out and what remains: as bars, up, down and a line across. */
  flow?: boolean
}>) {
  const [chosen, setChosen] = useState<Look | null>(null)
  const [hidden, setHidden] = useState<Key[]>([])
  if (!hasBars(rows)) return null

  // One point makes no line, and most days have nothing: a line would only jump between them.
  const look = rows.length > 1 ? (chosen ?? (flow || isDaily(rows) ? "bars" : "lines")) : "bars"
  const keys = KEYS.slice(0, legend.length)
  const shown = keys.filter((key) => !hidden.includes(key))
  const toggle = (key: Key) => {
    if (hidden.includes(key)) setHidden(hidden.filter((other) => other !== key))
    else if (shown.length > 1) setHidden([...hidden, key])
  }

  return (
    <div className="pb-2">
      <div className="flex min-h-11 items-center justify-between gap-4">
        <ul className="flex flex-wrap gap-x-5 text-sm">
          {keys.map((key, index) => (
            <li key={key}>
              {legend.length > 1 ? (
                <LegendSwitch name={legend[index]} fill={fillOf(index, flow)} on={!hidden.includes(key)} onClick={() => toggle(key)} />
              ) : (
                <span className="text-muted-foreground">{legend[index]}</span>
              )}
            </li>
          ))}
        </ul>
        {rows.length > 1 && <LookSwitch look={look} onChange={setChosen} />}
      </div>
      <Drawing rows={rows} legend={legend} unit={unit} look={look} stacked={stacked} flow={flow} keys={keys} shown={shown} />
    </div>
  )
}

function LegendSwitch({ name, fill, on, onClick }: Readonly<{ name: string; fill: string; on: boolean; onClick: () => void }>) {
  return (
    <button type="button" aria-pressed={on} onClick={onClick} className={cn("flex min-h-11 items-center gap-2 rounded-md", focusRing)}>
      <span className={cn("grid size-4 place-items-center rounded-[4px]", on ? fill : "border border-input")}>
        {on && <Check className="size-3 text-white" strokeWidth={3.5} />}
      </span>
      <span className={cn(!on && "text-muted-foreground")}>{name}</span>
    </button>
  )
}

function LookSwitch({ look, onChange }: Readonly<{ look: Look; onChange: (look: Look) => void }>) {
  return (
    <div className="flex shrink-0 gap-1">
      {([["lines", "Show as lines", ChartLine], ["bars", "Show as bars", ChartColumn]] as const).map(([value, label, Icon]) => (
        <button
          key={value}
          type="button"
          aria-label={label}
          aria-pressed={look === value}
          onClick={() => onChange(value)}
          className={cn(
            "grid size-9 place-items-center rounded-md max-md:size-11",
            look === value ? "bg-secondary" : "text-muted-foreground hover:bg-secondary",
            focusRing,
          )}
        >
          <Icon className="size-4.5" />
        </button>
      ))}
    </div>
  )
}

function Drawing({
  rows,
  legend,
  unit,
  look,
  stacked,
  flow,
  keys,
  shown,
}: Readonly<{
  rows: MonthRow[]
  legend: string[]
  unit: Unit
  look: Look
  stacked: boolean
  flow: boolean
  keys: Key[]
  shown: Key[]
}>) {
  const id = useId().replaceAll(":", "")
  const lines = look === "lines"
  // Bars on top of each other cannot go below zero; anything else can.
  const figures = chartRows(rows, lines || !stacked)
  const data = flow && !lines ? figures.map((row) => ({ ...row, p1: -(row.p1 ?? 0) })) : figures
  const config: ChartConfig = Object.fromEntries(keys.map((key, index) => [key, { label: legend[index], color: colourOf(index, flow) }]))
  const bars = lines ? [] : shown.filter((key) => !(flow && key === "p2"))
  const oneColumn = stacked || flow
  // Parts on top of each other reach as high as their sum.
  const reach = data.flatMap((row) => {
    const values = shown.map((key) => row[key] ?? 0)
    return stacked && !lines ? [values.reduce((sum, value) => sum + value, 0)] : values
  })
  const scale = axisScale(reach, unit === "count")

  return (
    <div aria-hidden="true" className="@container">
      {unit === "money" && <p className="pb-1 text-xs text-muted-foreground">TND</p>}
      <ChartContainer config={config} className="aspect-auto h-64 w-full">
        <ComposedChart
          accessibilityLayer={false}
          data={data}
          margin={{ top: 8, right: 20, bottom: 0, left: 0 }}
          barGap={2}
          barCategoryGap={isDaily(rows) ? "12%" : "22%"}
          stackOffset="sign"
        >
          <defs>
            {keys.map((key, index) => (
              <linearGradient key={key} id={`${id}${key}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={colourOf(index, flow)} stopOpacity={0.2} />
                <stop offset="100%" stopColor={colourOf(index, flow)} stopOpacity={0} />
              </linearGradient>
            ))}
          </defs>
          <CartesianGrid syncWithTicks vertical={false} stroke="var(--border)" strokeOpacity={0.7} />
          <XAxis
            dataKey="index"
            height={46}
            interval={0}
            tickLine={false}
            axisLine={false}
            tickMargin={8}
            scale={lines ? "point" : "band"}
            padding={lines ? { left: 12, right: 0 } : undefined}
            tick={(props) => <MonthTick {...props} rows={data} />}
          />
          <YAxis
            width="auto"
            ticks={scale.ticks}
            domain={scale.domain}
            interval={0}
            tickLine={false}
            axisLine={false}
            tick={{ fill: "var(--muted-foreground)" }}
            tickFormatter={(value: number) => axisFigure(value, Math.max(...scale.ticks.map(Math.abs)))}
          />
          {/* Where up turns into down. */}
          <ReferenceLine y={0} stroke="var(--input)" />
          <ChartTooltip
            isAnimationActive={false}
            cursor={lines ? { stroke: "var(--input)", strokeWidth: 1 } : { fill: "var(--secondary)" }}
            content={({ active, label, payload }) => (
              <ChartTooltipContent
                active={active}
                label={label}
                // In the order of the legend, whatever was drawn first.
                payload={payload?.toSorted((a, b) => String(a.dataKey).localeCompare(String(b.dataKey)))}
                className="min-w-48 rounded-lg border-transparent px-3.5 py-3 text-sm shadow-lg"
                labelClassName="font-normal text-muted-foreground"
                labelFormatter={(_, [item]) => {
                  const row = rows[item?.payload?.index]
                  return row?.longLabel ?? row?.label
                }}
                formatter={(_value, _name, item) => {
                  const part = keys.findIndex((key) => key === item.dataKey)
                  // A figure below zero may have no bar, but it is still said.
                  const figure = rows[item.payload?.index]?.parts[part] ?? 0
                  return (
                    <>
                      <span className={cn("size-2 shrink-0 rounded-xs", fillOf(part, flow))} />
                      <span className="text-muted-foreground">{legend[part]}</span>
                      <span className="ml-auto pl-4 font-semibold tabular-nums">{figureText(figure, unit)}</span>
                    </>
                  )
                }}
              />
            )}
          />
          {bars.map((key) => (
            <Bar
              key={key}
              dataKey={key}
              name={legend[keys.indexOf(key)]}
              fill={`var(--color-${key})`}
              stackId={oneColumn ? "month" : undefined}
              maxBarSize={oneColumn || bars.length === 1 ? 24 : 14}
              animationDuration={400}
              // By place, as Recharts hands over the top of the stack and not the part.
              minPointSize={(_top, place) => leastHeight(figures[place], key)}
              shape={(props: BarShapeProps) => <MonthBar {...props} above={stacked ? bars.slice(bars.indexOf(key) + 1) : []} />}
            />
          ))}
          {/* The first line goes on top: two that are the same would otherwise hide it. */}
          {[...shown]
            .reverse()
            .filter((key) => !bars.includes(key))
            .map((key) => (
              <Area
                key={key}
                type="monotone"
                dataKey={key}
                name={legend[keys.indexOf(key)]}
                stroke={`var(--color-${key})`}
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
                // Kept apart from the bars it runs over.
                style={bars.length > 0 ? { filter: "drop-shadow(0 0 1px var(--card)) drop-shadow(0 0 1px var(--card))" } : undefined}
                fill={flow && key === "p2" ? "none" : `url(#${id}${key})`}
                // A single point has no line to show it.
                dot={data.length === 1 && { r: 4.5, strokeWidth: 2, stroke: "var(--card)", fill: `var(--color-${key})`, fillOpacity: 1 }}
                activeDot={{ r: 4.5, strokeWidth: 2, stroke: "var(--card)", fill: `var(--color-${key})` }}
                animationDuration={400}
              />
            ))}
        </ComposedChart>
      </ChartContainer>
    </div>
  )
}

/** Round where it ends. Under another part of the same bar it is straight, with a small gap between them. */
function MonthBar({ above, ...bar }: BarShapeProps & { above: readonly Key[] }) {
  const row = bar.payload as ChartRow
  const gap = above.some((key) => (row[key] ?? 0) > 0) && bar.height > 4 ? 2 : 0
  return (
    <Rectangle
      x={bar.x}
      y={bar.y + gap}
      width={bar.width}
      height={bar.height - gap}
      fill={bar.fill}
      fillOpacity={row.unfinished ? 0.55 : 1}
      radius={gap ? 0 : [4, 4, 0, 0]}
    />
  )
}

/** The year goes under the month: side by side, the names of a long period run into each other. */
function MonthTick({ x, y, payload, rows }: XAxisTickContentProps & { rows: ChartRow[] }) {
  const row = rows[payload.index]
  const name = axisName(payload.index, rows.length)
  if (!row || name === "never") return null

  const [month, year] = row.label.split(" ")
  const under = row.unfinished ? "so far" : year
  return (
    <text
      x={x}
      y={y}
      textAnchor="middle"
      className={cn("fill-muted-foreground", rows.length > 6 && "@max-sm:text-[0.625rem]", name === "wide" && "@max-sm:hidden")}
    >
      <tspan x={x} dy="0.71em" className={cn(row.unfinished && "fill-foreground font-bold")}>
        {month}
      </tspan>
      {under && (
        <tspan x={x} dy="1.25em">
          {under}
        </tspan>
      )}
    </text>
  )
}

/** One thin bar cut into its rows, and under it each row with its figure and its share. */
export function SplitList({
  rows,
  unit = "money",
}: Readonly<{ rows: { id: string; label: string; value: number; note?: string }[]; unit?: Unit }>) {
  // What is below zero has no share, and the others still add up to 100%.
  const total = rows.reduce((sum, { value }) => sum + Math.max(value, 0), 0)
  return (
    <div className="space-y-3 pb-3">
      <div aria-hidden="true">
        <SplitMeter parts={rows.map(({ value }) => value)} />
      </div>
      <ul>
        {rows.map(({ id, label, value, note }, index) => (
          <li key={id} className="flex min-h-9 items-center gap-2.5">
            <span aria-hidden="true" className={cn("size-2 shrink-0 rounded-[2px]", shadeOf(index))} />
            <span className="flex min-w-0 flex-1 items-center gap-2.5 max-sm:flex-col max-sm:items-start max-sm:gap-0 max-sm:py-1">
              <span className="min-w-0 wrap-anywhere">{label}</span>
              <span aria-hidden="true" className="min-w-4 flex-1 border-b border-dotted border-input/60 max-sm:hidden" />
              {note && <span className="shrink-0 text-sm text-muted-foreground">{note}</span>}
            </span>
            <span className="shrink-0 font-semibold tabular-nums">{figureText(value, unit)}</span>
            <span className="w-11 shrink-0 text-right text-muted-foreground tabular-nums">{shareText(value, total)}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

/** One thin bar for each row, filled by its parts as shares of the row's own total. */
export function SplitRowBars({
  rows,
  legend,
}: Readonly<{ rows: { id: string; label: string; parts: number[]; total: number; share?: string }[]; legend: string[] }>) {
  if (!hasBars(rows)) return null
  return (
    <div aria-hidden="true" className="pb-3">
      <ul className="flex flex-wrap gap-x-5 gap-y-1 pb-3 text-sm">
        {legend.map((name, index) => (
          <li key={name} className="flex items-center gap-2">
            <span className={cn("size-2 rounded-[2px]", FILLS[index])} />
            {name}
          </li>
        ))}
      </ul>
      <ul className="grid grid-cols-[fit-content(12rem)_1fr_auto] gap-x-4">
        {rows.map(({ id, label, parts, total, share }) => {
          const widths = shares(parts, total)
          return (
            <li key={id} className="col-span-3 grid min-h-9 grid-cols-subgrid items-center">
              <span className="wrap-anywhere">{label}</span>
              <Tooltip>
                <TooltipTrigger asChild>
                  <span className="flex h-2 gap-0.5 overflow-hidden rounded-[2px] bg-secondary">
                    {widths.map(
                      (width, index) => width > 0 && <span key={legend[index]} className={FILLS[index]} style={{ width: `${width}%` }} />,
                    )}
                  </span>
                </TooltipTrigger>
                <TooltipContent className="text-sm tabular-nums">
                  <span className="block font-bold">{label}</span>
                  {widths.map((width, index) => (
                    <span key={legend[index]} className="block">
                      {legend[index]}: {Math.round(width)}%
                    </span>
                  ))}
                </TooltipContent>
              </Tooltip>
              <span className="text-right text-muted-foreground tabular-nums">{share}</span>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
