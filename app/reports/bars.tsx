"use client"

import {
  Bar,
  BarChart,
  CartesianGrid,
  Rectangle,
  XAxis,
  YAxis,
  type BarShapeProps,
  type XAxisTickContentProps,
} from "recharts"
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"
import { barHeights, chartRows, figureText, hasBars, leastHeight, shares, tickEvery, type ChartRow, type MonthRow, type Unit } from "./bar-math"

const COLOURS = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)"]
const FILLS = ["bg-chart-1", "bg-chart-2", "bg-chart-3"]
const KEYS = ["p0", "p1", "p2"] as const

/** Two bars for each month, side by side. */
export function PairedBars({
  rows,
  legend,
  unit,
}: Readonly<{
  rows: (Omit<MonthRow, "parts"> & { first: number; second: number })[]
  legend: [string, string]
  unit?: Unit
}>) {
  return (
    <MonthChart
      rows={rows.map(({ first, second, ...month }) => ({ ...month, parts: [first, second] }))}
      legend={legend}
      unit={unit}
    />
  )
}

/** One bar for each month. */
export function MonthBars({
  rows,
  legend,
  unit,
}: Readonly<{ rows: (Omit<MonthRow, "parts"> & { value: number })[]; legend: string; unit?: Unit }>) {
  return (
    <MonthChart
      rows={rows.map(({ value, ...month }) => ({ ...month, parts: [value] }))}
      legend={[legend]}
      unit={unit}
    />
  )
}

/** One bar for each month, its two or three parts on top of each other. */
export function StackedBars({ rows, legend, unit }: Readonly<{ rows: MonthRow[]; legend: string[]; unit?: Unit }>) {
  return <MonthChart rows={rows} legend={legend} unit={unit} stacked />
}

/** Hidden from screen readers, like every chart here: the table under it says the same. */
function MonthChart({
  rows,
  legend,
  unit = "money",
  stacked = false,
}: Readonly<{ rows: MonthRow[]; legend: string[]; unit?: Unit; stacked?: boolean }>) {
  if (!hasBars(rows)) return null
  const data = chartRows(rows)
  const every = tickEvery(rows.length)
  const long = rows.length > 6
  const keys = KEYS.slice(0, legend.length)
  const config: ChartConfig = Object.fromEntries(
    keys.map((key, index) => [key, { label: legend[index], color: COLOURS[index] }]),
  )

  return (
    <div aria-hidden="true" className="@container pb-6">
      {/* The bars get 160 px of this; the legend and the month names take the rest. */}
      <ChartContainer config={config} className="aspect-auto h-58.5 w-full">
        <BarChart accessibilityLayer={false} data={data} margin={{ top: 6, right: long ? 14 : 0, bottom: 0, left: 0 }} barGap={2}>
          <CartesianGrid vertical={false} />
          <XAxis
            dataKey="label"
            height={36}
            interval={every - 1}
            tickLine={false}
            tick={(props) => <MonthTick {...props} rows={data} every={every} />}
          />
          <YAxis
            width="auto"
            tickCount={4}
            allowDecimals={unit === "money"}
            tickLine={false}
            axisLine={false}
            tick={{ fill: "var(--muted-foreground)" }}
            tickFormatter={(value: number) => figureText(value, unit)}
          />
          <ChartTooltip
            isAnimationActive={false}
            itemSorter="dataKey"
            content={
              <ChartTooltipContent
                className="text-sm"
                labelFormatter={(_, [item]) => {
                  const row = rows[item?.payload?.index]
                  return row?.longLabel ?? row?.label
                }}
                formatter={(_value, _name, item) => {
                  const part = keys.findIndex((key) => key === item.dataKey)
                  // A figure below zero has no bar, but it is still said.
                  const figure = rows[item.payload?.index]?.parts[part] ?? 0
                  return (
                    <>
                      <span className={cn("size-2.5 shrink-0 rounded-xs", FILLS[part])} />
                      {legend[part]}
                      <span className="ml-auto font-medium tabular-nums">{figureText(figure, unit)}</span>
                    </>
                  )
                }}
              />
            }
          />
          <ChartLegend
            verticalAlign="top"
            align="left"
            itemSorter="dataKey"
            content={<ChartLegendContent className="flex-wrap justify-start gap-x-5 gap-y-1 text-sm" />}
          />
          {keys.map((key, index) => (
            <Bar
              key={key}
              dataKey={key}
              name={legend[index]}
              fill={`var(--color-${key})`}
              stackId={stacked ? "month" : undefined}
              barSize={stacked || keys.length === 1 ? 32 : 18}
              isAnimationActive={false}
              // By place, as Recharts hands over the top of the stack and not the part.
              minPointSize={(_top, place) => leastHeight(data[place], key)}
              shape={(props: BarShapeProps) => <MonthBar {...props} above={stacked ? keys.slice(index + 1) : []} />}
            />
          ))}
        </BarChart>
      </ChartContainer>
    </div>
  )
}

/** Round at the top, unless another part of the same bar sits on it. */
function MonthBar({ above, ...bar }: BarShapeProps & { above: readonly (typeof KEYS)[number][] }) {
  const row = bar.payload as ChartRow
  const covered = above.some((key) => (row[key] ?? 0) > 0)
  return (
    <Rectangle
      x={bar.x}
      y={bar.y}
      width={bar.width}
      height={bar.height}
      fill={bar.fill}
      fillOpacity={row.unfinished ? 0.5 : 1}
      radius={covered ? 0 : [4, 4, 0, 0]}
    />
  )
}

/** The year goes under the month: side by side, the names of a long period run into each other. */
function MonthTick({ x, y, payload, rows, every }: XAxisTickContentProps & { rows: ChartRow[]; every: number }) {
  const unfinished = rows[payload.index]?.unfinished
  const [month, year] = String(payload.value).split(" ")
  const under = unfinished ? "so far" : year
  // A phone has no room for more than eight names, so every other one goes.
  const spare = rows.length / every > 8 && every > 1 && (payload.index / every) % 2 === 1
  return (
    <text
      x={x}
      y={y}
      textAnchor="middle"
      className={cn("fill-muted-foreground", rows.length > 6 && "@max-sm:text-[0.625rem]", spare && "@max-sm:hidden")}
    >
      <tspan x={x} dy="0.71em" className={cn(unfinished && "fill-foreground font-bold")}>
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

/** One bar for each row, with its figure at the end. */
export function RowBars({
  rows,
  unit = "money",
}: Readonly<{ rows: { id: string; label: string; value: number; note?: string }[]; unit?: Unit }>) {
  const values = rows.map(({ value }) => value)
  if (!hasBars([{ parts: values }])) return null
  const widths = barHeights(values)
  return (
    <ul aria-hidden="true" className="grid max-w-3xl grid-cols-[fit-content(10rem)_1fr] gap-x-3 gap-y-2 pb-6 text-sm">
      {rows.map(({ id, label, value, note }, index) => (
        <li key={id} className="col-span-2 grid grid-cols-subgrid items-center">
          <span className="wrap-anywhere">{label}</span>
          {/* The figure takes its room first, so the longest bar cannot push it off a phone. */}
          <span className="flex items-center gap-2 pr-28">
            {widths[index] > 0 && (
              <span className="h-5 min-w-0.5 shrink-0 rounded-r bg-chart-1" style={{ width: `${widths[index]}%` }} />
            )}
            <span className="shrink-0 tabular-nums">
              {figureText(value, unit)}
              {note && <span className="block text-xs text-muted-foreground">{note}</span>}
            </span>
          </span>
        </li>
      ))}
    </ul>
  )
}

/** One bar for each row, filled by its parts as shares of the row's own total. */
export function SplitRowBars({
  rows,
  legend,
}: Readonly<{ rows: { id: string; label: string; parts: number[]; total: number }[]; legend: string[] }>) {
  if (!hasBars(rows)) return null
  return (
    <div aria-hidden="true" className="max-w-3xl pb-6 text-sm">
      <ul className="flex flex-wrap gap-x-5 gap-y-1 pb-3">
        {legend.map((name, index) => (
          <li key={name} className="flex items-center gap-1.5">
            <span className={cn("size-2 rounded-xs", FILLS[index])} />
            {name}
          </li>
        ))}
      </ul>
      <ul className="grid grid-cols-[fit-content(10rem)_1fr] gap-x-3 gap-y-2">
        {rows.map(({ id, label, parts, total }) => {
          const widths = shares(parts, total)
          return (
            <li key={id} className="col-span-2 grid grid-cols-subgrid items-center">
              <span className="wrap-anywhere">{label}</span>
              <Tooltip>
                <TooltipTrigger asChild>
                  <span className="flex h-5 overflow-hidden rounded-r bg-secondary">
                    {widths.map((width, index) => (
                      <span key={legend[index]} className={FILLS[index]} style={{ width: `${width}%` }} />
                    ))}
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
            </li>
          )
        })}
      </ul>
    </div>
  )
}
