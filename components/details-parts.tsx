"use client"

import type { ReactNode } from "react"
import { Copy } from "lucide-react"
import { copyText } from "@/lib/copy-text"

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

export function CopyId({ id, label }: Readonly<{ id: string; label?: string }>) {
  return (
    <button
      type="button"
      className="inline-flex items-center gap-1 font-mono text-xs text-muted-foreground hover:text-foreground"
      title={`Copy ${label ?? "ID"}`}
      onClick={() => copyText(id, label ?? "ID")}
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
