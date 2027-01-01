"use client"

import type { ReactNode } from "react"
import { Copy } from "lucide-react"
import { copyText } from "@/lib/copy-text"
import { cn } from "@/lib/utils"

/** The parts of a card that opens in place, the same for every kind of record. */

/** One thing worth knowing, and a quieter line under it. */
export interface Fact {
  value: string
  note: string | null
}

/** One price of a list: what it is for, and a quieter line about it. */
export interface PriceTile {
  id: string
  label: string
  /** With VAT. */
  price: string
  /** The same without VAT, where the list shows both. */
  ht?: string
  note: string | null
}

export const cardLink =
  "font-bold text-primary underline-offset-3 hover:underline focus-visible:outline-2 focus-visible:outline-foreground"

/** A fact of a closed card, under what it answers. */
export function Zone({ label, className, children }: Readonly<{ label: string; className?: string; children: ReactNode }>) {
  return (
    <div className={cn("min-w-0", className)}>
      <p className="text-sm text-muted-foreground">{label}</p>
      {children}
    </div>
  )
}

export function FactLines({ value, note }: Readonly<Fact>) {
  return (
    <>
      <p className="font-bold wrap-anywhere">{value}</p>
      {note && <p className="text-sm text-muted-foreground wrap-anywhere">{note}</p>}
    </>
  )
}

/** One row of an open card: its title at the left, what it says beside it. */
export function CardRow({ title, children }: Readonly<{ title: string; children: ReactNode }>) {
  return (
    <section className="grid gap-x-5 gap-y-2 border-t py-4 @2xl:grid-cols-[9rem_minmax(0,1fr)] @4xl:grid-cols-[14rem_minmax(0,1fr)]">
      <h3 className="font-bold">{title}</h3>
      <div className="min-w-0">{children}</div>
    </section>
  )
}

/** Short answers beside each other, each under what it answers. */
export function Facts({ items }: Readonly<{ items: { id: string; label: string; value: ReactNode }[] }>) {
  return (
    <dl className="grid grid-cols-2 gap-x-5 gap-y-4 @2xl:grid-cols-3 @4xl:grid-cols-4">
      {items.map(({ id, label, value }) => (
        <div key={id} className="min-w-0">
          <dt className="text-sm text-muted-foreground">{label}</dt>
          <dd className="font-bold tabular-nums wrap-anywhere">{value}</dd>
        </div>
      ))}
    </dl>
  )
}

/** A price list as on a menu: what it is for, and a dotted line that leads to its price. */
export function PriceList({ prices }: Readonly<{ prices: PriceTile[] }>) {
  return (
    <dl className="grid max-w-lg gap-3">
      {prices.map(({ id, label, price, ht, note }) => (
        <div key={id} className="grid grid-cols-[auto_minmax(6rem,1fr)] items-baseline">
          <dt className="min-w-0 font-bold wrap-anywhere">{label}</dt>
          <dd className="flex items-baseline pl-2 text-lg font-extrabold whitespace-nowrap tabular-nums">
            <span aria-hidden="true" className="mr-2 min-w-4 flex-1 border-b-2 border-dotted border-input" />
            {price}
          </dd>
          {(ht || note) && (
            <dd className="col-span-full flex justify-between gap-4 text-sm text-muted-foreground">
              <span>{note}</span>
              <span className="shrink-0 tabular-nums">{ht}</span>
            </dd>
          )}
        </div>
      ))}
    </dl>
  )
}

/** The last, quiet line: when it was added, and its id for support. */
export function CardFoot({ id, noun, children }: Readonly<{ id: string; noun: string; children: ReactNode }>) {
  return (
    <p className="flex flex-wrap items-center justify-between gap-x-3 border-t py-2 text-sm text-muted-foreground">
      <span>{children}</span>
      <button
        type="button"
        onClick={() => copyText(id, `The ${noun} ID`)}
        className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 underline underline-offset-3 hover:text-foreground focus-visible:outline-2 focus-visible:outline-foreground"
      >
        <Copy aria-hidden="true" className="size-3.5" />
        Copy ID
      </button>
    </p>
  )
}
