import Link from "next/link"
import type { ReactNode } from "react"
import { focusRing } from "@/components/form/form-section"
import { Nothing, RecordCards, RecordSection, SeeAll } from "@/components/record/record-section"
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
    <RecordCards className="grid grid-cols-1 items-start gap-4 space-y-0 px-4 pt-2 pb-11 xl:grid-cols-2">{children}</RecordCards>
  )
}

interface CardTable {
  headers: string[]
  /** Absent when they could not be loaded. */
  rows: ReactNode[][] | null | undefined
  emptyMessage: string
}

/**
 * One figure of Reports: what it comes to, its chart, and the table that says the same.
 * Leave the chart out when it has nothing to draw, so that the table stays open.
 */
export function ReportCard({
  title,
  subtitle,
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
      aside={link && <SeeAll href={link.href}>{link.label}</SeeAll>}
      className={cn("min-w-0", wide && WIDE)}
    >
      <div className="space-y-4 pb-2.5">
        {subtitle && <p className="-mt-2 text-muted-foreground">{subtitle}</p>}
        {(figure != null || figureNote) && (
          <div>
            {figure != null && <p className="text-[1.75rem] leading-tight font-extrabold tracking-tight tabular-nums">{figure}</p>}
            {figureNote && <p className="text-muted-foreground">{figureNote}</p>}
          </div>
        )}
        {table ? <ChartAndTable chart={chart} {...table} /> : chart}
        {children}
      </div>
    </RecordSection>
  )
}

function ChartAndTable({ chart, headers, rows, emptyMessage }: Readonly<CardTable & { chart?: ReactNode }>) {
  if (!rows) return <p className="text-destructive">{FIGURES_FAILED}</p>
  if (rows.length === 0) return <Nothing>{emptyMessage}</Nothing>

  const table = <CardRows headers={headers} rows={rows} />
  if (!chart) return table
  return (
    <div>
      {chart}
      <details>
        <summary
          className={cn("flex min-h-11 w-fit cursor-pointer items-center rounded-md font-bold text-primary hover:underline", focusRing)}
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
  href?: string
  /** When `href` leads to a tab of Reports. */
  tab?: ReportTab
}

export interface FigureGroup {
  title: string
  figures: NowFigure[]
}

/** Figures that have no past: they stay the same whatever period is chosen. Many of them are easier to read in groups. */
export function NowCard({
  figures,
  groups,
}: Readonly<{ figures: NowFigure[]; groups?: never } | { figures?: never; groups: FigureGroup[] }>) {
  return (
    <ReportCard title="Now" subtitle="As of today, whatever the period." wide>
      {figures && <FigureRow figures={figures} />}
      {groups?.map((group) => (
        <div key={group.title} className="space-y-3 not-first:pt-2">
          <h3 className="text-lg leading-tight font-bold">{group.title}</h3>
          <FigureRow figures={group.figures} />
        </div>
      ))}
    </ReportCard>
  )
}

/** Never more columns than figures. Wide enough for a long amount on one line, and none leaves the last of six alone. */
function columnsFor(count: number): string {
  return cn(
    count > 1 && "@md:grid-cols-2",
    count > 2 && "@3xl:grid-cols-3",
    count === 4 && "@7xl:grid-cols-4",
    count === 5 && "@7xl:grid-cols-5",
    count > 5 && "@7xl:grid-cols-6",
  )
}

export function FigureRow({ figures }: Readonly<{ figures: NowFigure[] }>) {
  return (
    <div className="@container">
      <dl className={cn("grid grid-cols-1 gap-x-6 gap-y-5", columnsFor(figures.length))}>
        {figures.map(({ label, value, note, href, tab }) => (
          <div key={label} className="relative min-w-0">
            <dt className="font-semibold">
              <FigureLabel label={label} href={href} tab={tab} />
            </dt>
            <dd className="py-0.5 text-[1.375rem] leading-tight font-extrabold tracking-tight wrap-break-word tabular-nums">{value}</dd>
            {note && <dd className="text-sm text-muted-foreground">{note}</dd>}
          </div>
        ))}
      </dl>
    </div>
  )
}

function FigureLabel({ label, href, tab }: Readonly<Pick<NowFigure, "label" | "href" | "tab">>) {
  if (!href) return label
  // The whole figure is the target, not only its name.
  const className =
    "text-primary outline-none after:absolute after:-inset-1 after:rounded-md hover:underline focus-visible:after:ring-[3px] focus-visible:after:ring-ring/50"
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
