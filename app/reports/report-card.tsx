import { ArrowDownRight, ArrowUpRight } from "lucide-react"
import Link from "next/link"
import type { ReactNode } from "react"
import { focusRing } from "@/components/form/form-section"
import { SparkChart, type Spark } from "@/components/spark"
import { Nothing, RecordCards, RecordSection, SeeAll } from "@/components/record/record-section"
import { BigFigure, CardArrow } from "@/components/stat-card"
import { Skeleton } from "@/components/ui/skeleton"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { cn } from "@/lib/utils"
import { FIGURES_FAILED } from "./figures-text"
import type { ReportTab } from "./report-period"
import { ReportTabLink } from "./report-tab-link"

const WIDE = "xl:col-span-2"

/** One column, two on a wide screen. */
export function ReportCards({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <RecordCards className="grid grid-cols-1 items-start gap-4 space-y-0 px-4 pt-2 pb-11 xl:grid-cols-2 [&_h2]:text-lg [&_h2]:font-bold">{children}</RecordCards>
  )
}

interface CardTable {
  /** None when the chart already says every figure: there is then no table to open. */
  headers: string[]
  /** Absent when they could not be loaded. */
  rows: ReactNode[][] | null | undefined
  emptyMessage: string
  /** Takes the place of the usual message when the rows could not be loaded. */
  failure?: ReactNode
}

/**
 * One figure of Reports: what it comes to, its chart, and the table that says the same.
 * Leave the chart out when it has nothing to draw, so that the table stays open.
 */
export function ReportCard({
  title,
  subtitle,
  now = false,
  link,
  figure,
  figureNote,
  chart,
  table,
  wide = false,
  children,
}: Readonly<{
  title: string
  subtitle?: string
  /** As of today, whatever the period: the card says so. */
  now?: boolean
  /** The list behind the figure. */
  link?: { href: string; label: string }
  /** The one figure for the whole period, and the line under it. */
  figure?: ReactNode
  figureNote?: string
  chart?: ReactNode
  table?: CardTable
  /** Spans both columns. */
  wide?: boolean
  children?: ReactNode
}>) {
  return (
    <RecordSection
      title={title}
      aside={
        (link || now) && (
          <span className="flex items-center gap-4">
            {now && <span className="text-sm text-muted-foreground">Now</span>}
            {link && <SeeAll href={link.href}>{link.label}</SeeAll>}
          </span>
        )
      }
      className={cn("min-w-0", wide && WIDE)}
    >
      <div className="space-y-4 pb-2.5">
        {subtitle && <p className="-mt-2 text-sm text-muted-foreground">{subtitle}</p>}
        {(figure != null || figureNote) && (
          <div className="flex flex-wrap items-baseline gap-x-3">
            {figure != null && <p className="text-[1.375rem] leading-tight font-extrabold tracking-tight tabular-nums">{figure}</p>}
            {figureNote && <p className="text-sm text-muted-foreground">{figureNote}</p>}
          </div>
        )}
        {table ? <ChartAndTable chart={chart} {...table} /> : chart}
        {children}
      </div>
    </RecordSection>
  )
}

/** A chart, and the table that says the same folded under it. */
export function ChartAndTable({ chart, headers, rows, emptyMessage, failure }: Readonly<CardTable & { chart?: ReactNode }>) {
  if (!rows) return failure ?? <p className="text-destructive">{FIGURES_FAILED}</p>
  if (rows.length === 0) return <Nothing>{emptyMessage}</Nothing>

  if (headers.length === 0) return chart

  const table = <CardRows headers={headers} rows={rows} />
  if (!chart) return table
  return (
    <div>
      {chart}
      <details>
        <summary
          className={cn("flex min-h-11 w-fit cursor-pointer items-center rounded-md text-sm font-semibold text-muted-foreground hover:text-foreground hover:underline", focusRing)}
        >
          Show the table
        </summary>
        {table}
      </details>
    </div>
  )
}

function CardRows({ headers, rows }: Readonly<{ headers: string[]; rows: ReactNode[][] }>) {
  return (
    <Table className="tabular-nums">
      <TableHeader>
        <TableRow>
          {headers.map((header) => (
            <TableHead key={header}>{header}</TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        {/* Two rows can read the same and none has an id: their place is what tells them apart. */}
        {rows.map((row, rowIndex) => (
          <TableRow key={rowIndex}>
            {row.map((cell, cellIndex) => (
              <TableCell key={cellIndex}>{cell}</TableCell>
            ))}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}

export interface NowFigure {
  label: string
  value: string
  note?: string
  spark?: Spark
  /** The colour of the small chart, when it is not the usual blue. */
  sparkClassName?: string
  /** Against the period before, as a fraction: 0.12 for 12% more. */
  change?: number
  href?: string
  /** When `href` leads to a tab of Reports. */
  tab?: ReportTab
}

export interface FigureGroup {
  title: string
  figures: NowFigure[]
}

/** Figures that stand on their own, each in a box: the title is above them, not around them. */
export function StatSection({
  title,
  subtitle,
  link,
  children,
}: Readonly<{ title: string; subtitle?: string; link?: { href: string; label: string }; children: ReactNode }>) {
  return (
    <section data-slot="stat-section" className={cn("min-w-0 space-y-3 py-2", WIDE)}>
      <div className="flex flex-wrap items-baseline gap-x-3">
        <h2>{title}</h2>
        {subtitle && <p className="text-sm text-muted-foreground">{subtitle}</p>}
        {link && (
          <span className="-my-2.5 ml-auto">
            <SeeAll href={link.href}>{link.label}</SeeAll>
          </span>
        )}
      </div>
      {children}
    </section>
  )
}

/** Figures of today: they stay the same whatever period is chosen. Many of them are easier to read in groups. */
export function NowCard({
  figures,
  groups,
}: Readonly<{ figures: NowFigure[]; groups?: never } | { figures?: never; groups: FigureGroup[] }>) {
  return (
    <StatSection title="Now">
      {figures && <StatCards figures={figures} />}
      {groups?.map((group) => (
        <div key={group.title} className="space-y-2.5 not-first:pt-2">
          <h3 className="leading-tight font-semibold text-muted-foreground">{group.title}</h3>
          <StatCards figures={group.figures} />
        </div>
      ))}
    </StatSection>
  )
}

/** Never more columns than figures, and never one left alone: the last of an odd number is wider. */
function columnsFor(count: number): string {
  return cn(
    count > 1 && "@2xs:grid-cols-2",
    count > 1 && count % 2 === 1 && "@max-3xl:[&>:last-child]:col-span-full",
    count === 3 && "@3xl:grid-cols-3",
    count === 4 && "@4xl:grid-cols-4",
    count === 5 && "@3xl:grid-cols-6 @3xl:*:col-span-2 @3xl:[&>:nth-last-child(-n+2)]:col-span-3",
    count > 5 && "@3xl:grid-cols-3 @8xl:grid-cols-6",
  )
}

/** One box for each figure. The whole box opens what is behind it. */
export function StatCards({ figures }: Readonly<{ figures: NowFigure[] }>) {
  return (
    <div className="@container">
      <dl className={cn("grid grid-cols-1 gap-3 md:gap-4", columnsFor(figures.length))}>
        {figures.map((figure) => (
          // RecordCards takes the line off the last of a list: this one is a box, and keeps it.
          <div key={figure.label} className="group/stat relative flex min-w-0 flex-col rounded-xl border border-b! p-3.5 md:p-5">
            <dt className="flex min-h-7 items-start md:min-h-8 justify-between gap-2 leading-tight font-medium">
              <FigureLabel {...figure} />
              {figure.href && <CardArrow />}
            </dt>
            <FigureBody {...figure} big />
          </div>
        ))}
      </dl>
    </div>
  )
}

/** Figures side by side inside a card. */
export function FigureRow({ figures }: Readonly<{ figures: NowFigure[] }>) {
  return (
    <div className="@container">
      <dl className={cn("grid grid-cols-1 gap-x-4 gap-y-6 @md:gap-x-6", columnsFor(figures.length))}>
        {figures.map((figure) => (
          <div key={figure.label} className="relative flex min-w-0 flex-col border-l pl-3 @md:pl-4">
            <dt className="text-sm text-muted-foreground">
              <FigureLabel {...figure} />
            </dt>
            <FigureBody {...figure} />
          </div>
        ))}
      </dl>
    </div>
  )
}

function FigureBody({ value, note, spark, sparkClassName, change, big = false }: Readonly<Omit<NowFigure, "label"> & { big?: boolean }>) {
  return (
    <>
      <dd
        className={cn(
          "flex flex-wrap items-center gap-x-2.5 leading-tight font-extrabold tracking-tight wrap-anywhere tabular-nums",
          big ? "pt-1 text-xl @2xl:text-[1.75rem]" : "py-0.5 text-lg @md:text-[1.375rem]",
        )}
      >
        <span>
          <BigFigure>{value}</BigFigure>
        </span>
        {change !== undefined && <Change by={change} />}
      </dd>
      {note && <dd className="text-sm text-muted-foreground">{note}</dd>}
      {spark && (
        <dd className="mt-auto pt-4">
          <SparkChart spark={spark} className={sparkClassName} />
        </dd>
      )}
    </>
  )
}

function Change({ by }: Readonly<{ by: number }>) {
  const percent = `${Math.abs(Math.round(by * 100))}%`
  const Arrow = by > 0 ? ArrowUpRight : ArrowDownRight
  return (
    <span
      className={cn(
        "inline-flex items-center gap-0.5 rounded-full py-0.5 pr-2 pl-1.5 text-sm font-semibold tracking-normal",
        by > 0 ? "bg-tint text-later" : "bg-secondary text-muted-foreground",
      )}
    >
      <Arrow aria-hidden="true" className="size-3.5" />
      <span aria-hidden="true">{percent}</span>
      <span className="sr-only">
        {percent} {by > 0 ? "more" : "less"} than before
      </span>
    </span>
  )
}

function FigureLabel({ label, href, tab }: Readonly<Pick<NowFigure, "label" | "href" | "tab">>) {
  if (!href) return label
  // The whole figure is the target, not only its name.
  const className =
    "outline-none after:absolute after:inset-0 after:rounded-xl hover:underline focus-visible:after:ring-[3px] focus-visible:after:ring-ring/50"
  return tab ? (
    <ReportTabLink tab={tab} href={href} className={className}>{label}</ReportTabLink>
  ) : (
    <Link href={href} prefetch={false} className={className}>{label}</Link>
  )
}

export function CardSkeleton({ wide = false }: Readonly<{ wide?: boolean }>) {
  return (
    <div data-slot="record-section" className={cn("min-w-0", wide && WIDE)}>
      <div className="space-y-4 pt-2 pb-4">
        <Skeleton className="h-7 w-48" />
        <Skeleton className="h-9 w-40" />
        <Skeleton className="h-58.5 w-full" />
      </div>
    </div>
  )
}
