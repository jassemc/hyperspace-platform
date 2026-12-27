"use client"

import type { ReactNode } from "react"
import Link from "next/link"
import { Building2, Copy, User } from "lucide-react"
import { toast } from "sonner"
import { benefitLabel, type LabelledBenefit } from "@/lib/benefits"
import { formatPriceHt, formatVatRate, priceTtc } from "@/lib/format"
import { cn } from "@/lib/utils"

/** The parts under the blue head of a panel, the same for every kind of record. */

export function Section({
  title,
  aside,
  children,
}: Readonly<{ title: string; aside?: ReactNode; children: ReactNode }>) {
  return (
    <section className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-bold">
          {title}
        </h3>
        {aside}
      </div>
      {children}
    </section>
  )
}

/** A bordered list of label / value rows. */
export function Terms({ children }: Readonly<{ children: ReactNode }>) {
  return <dl className="rounded-lg border text-sm">{children}</dl>
}

/** One row of a `Terms` list; `total` sets it in bold on a tinted band. */
export function Term({
  label,
  value,
  total = false,
}: Readonly<{
  label: ReactNode
  value: ReactNode
  total?: boolean
}>) {
  return (
    <div
      className={cn(
        "flex items-start justify-between gap-3 border-b px-3 py-2 first:rounded-t-lg last:rounded-b-lg last:border-b-0",
        total && "bg-muted/40 font-semibold"
      )}
    >
      <dt className={cn("flex items-center gap-2", total ? "text-foreground" : "text-muted-foreground")}>
        {label}
      </dt>
      <dd className="text-right tabular-nums">
        {value}
      </dd>
    </div>
  )
}

/** A code the customer typed or the website applied, e.g. a discount. */
export function Code({ children }: Readonly<{ children: ReactNode }>) {
  return <code className="rounded bg-muted px-1 text-xs">{children}</code>
}

/** The Notes section's body: a tinted box that keeps the author's line breaks. */
export function Notes({ children }: Readonly<{ children: ReactNode }>) {
  return <p className="whitespace-pre-wrap rounded-lg border bg-muted/30 p-3 text-sm">{children}</p>
}

/** A quiet one-line empty state. */
export function Empty({ children }: Readonly<{ children: ReactNode }>) {
  return <p className="text-sm text-muted-foreground">{children}</p>
}

/**
 * The member or company a record belongs to: icon, name linked to their
 * page. The same line in every panel, so staff learn one
 * way to jump from a record to its customer.
 */
export function Party({
  kind,
  id,
  name,
}: Readonly<{
  kind: "member" | "company"
  id?: string | null
  name: string
}>) {
  const Icon = kind === "company" ? Building2 : User
  const href = id ? `/community/${kind === "company" ? "companies" : "members"}/${id}` : null
  return (
    <div className="flex items-start gap-2 text-sm">
      <Icon className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
      <div className="min-w-0">
        {href ? (
          <Link href={href} prefetch={false} className="text-primary hover:underline">
            {name}
          </Link>
        ) : (
          <p>{name}</p>
        )}
      </div>
    </div>
  )
}

export interface ExtraLine {
  id: string
  name: string
  priceHt: number
  vatRate: number
  /** The API's own figure when it has one; otherwise derived from the rate. */
  totalTtc?: number
  deposit?: number | null
}

/**
 * The extras taken with a booking, a lead or a membership, priced the same
 * way in all three: HT, the VAT rate, and TTC, with a totals row.
 */
export function ExtrasTable({
  extras,
  emptyText = "No extras.",
}: Readonly<{ extras: ExtraLine[]; emptyText?: string }>) {
  if (extras.length === 0) return <Empty>{emptyText}</Empty>

  const rows = extras.map((extra) => ({
    ...extra,
    totalTtc: extra.totalTtc ?? priceTtc(extra.priceHt, extra.vatRate),
  }))
  const totalHt = rows.reduce((sum, row) => sum + row.priceHt, 0)
  const totalTtc = rows.reduce((sum, row) => sum + row.totalTtc, 0)

  return (
    <div className="overflow-x-auto rounded-lg border">
      <table className="w-full text-sm">
        <thead className="bg-muted/40 text-xs text-muted-foreground">
          <tr>
            <th className="px-3 py-2 text-left font-medium">Extra</th>
            <th className="px-3 py-2 text-right font-medium">Price HT</th>
            <th className="px-3 py-2 text-right font-medium">VAT</th>
            <th className="px-3 py-2 text-right font-medium">Total TTC</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id} className="border-t">
              <td className="px-3 py-2">
                {row.name}
                {row.deposit ? (
                  <span className="block text-xs text-muted-foreground">
                    Deposit {formatPriceHt(row.deposit)}
                  </span>
                ) : null}
              </td>
              <td className="px-3 py-2 text-right tabular-nums">{formatPriceHt(row.priceHt)}</td>
              <td className="px-3 py-2 text-right tabular-nums">{formatVatRate(row.vatRate)}</td>
              <td className="px-3 py-2 text-right tabular-nums">{formatPriceHt(row.totalTtc)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot className="border-t bg-muted/40 font-medium">
          <tr>
            <td className="px-3 py-2">Extras total</td>
            <td className="px-3 py-2 text-right tabular-nums">{formatPriceHt(totalHt)}</td>
            <td />
            <td className="px-3 py-2 text-right tabular-nums">{formatPriceHt(totalTtc)}</td>
          </tr>
        </tfoot>
      </table>
    </div>
  )
}

/** What a plan grants, one line per benefit. */
export function BenefitList({
  benefits,
  emptyText = "This plan includes no benefits.",
}: Readonly<{ benefits: readonly LabelledBenefit[]; emptyText?: string }>) {
  if (benefits.length === 0) return <Empty>{emptyText}</Empty>
  return (
    <ul className="space-y-1 rounded-lg border bg-muted/30 p-3">
      {benefits.map((benefit, index) => (
        // Snapshot benefits carry no id of their own, and neither list reorders.
        <li key={index} className="text-sm text-muted-foreground">
          {benefitLabel(benefit)}
        </li>
      ))}
    </ul>
  )
}

export function CopyId({ id, label }: Readonly<{ id: string; label?: string }>) {
  return (
    <button
      type="button"
      className="inline-flex items-center gap-1 font-mono text-xs text-muted-foreground hover:text-foreground"
      title={`Copy ${label ?? "ID"}`}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(id)
          toast.success(`${label ?? "ID"} copied`)
        } catch {
          toast.error("Could not copy")
        }
      }}
    >
      {id}
      <Copy className="h-3 w-3" />
    </button>
  )
}

/** The closing line: created / updated / any other date, then the id to copy. */
export function MetaLine({
  id,
  label,
  children,
}: Readonly<{ id: string; label: string; children: ReactNode }>) {
  return (
    <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
      {children}
      <CopyId id={id} label={label} />
    </p>
  )
}
