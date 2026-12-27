"use client"

import { useEffect, type ReactNode, type RefObject } from "react"
import Link from "next/link"
import { Copy, X } from "lucide-react"
import { SheetTitle } from "@/components/ui/sheet"
import type { Board } from "@/app/today/board"
import { copyText } from "@/lib/copy-text"
import { formatTimeOfDay } from "@/lib/format"
import { cn } from "@/lib/utils"

/** The blue head of a panel: how it stands, who or what it is, and what can be done. */
export function PanelHead({
  badge,
  waiting = false,
  title,
  href,
  below,
  noun,
  heading,
  inSheet,
  focusOnOpen,
  onClose,
  children,
}: Readonly<{
  /** How it stands: a word, or the control that changes it. */
  badge: ReactNode
  /** Yellow: staff have to answer it. */
  waiting?: boolean
  title: string
  /** The page of who or what it is. */
  href?: string
  below?: ReactNode
  noun: string
  heading: RefObject<HTMLHeadingElement | null>
  inSheet: boolean
  focusOnOpen: boolean
  onClose: () => void
  children: ReactNode
}>) {
  useEffect(() => {
    if (focusOnOpen) heading.current?.focus()
  }, [focusOnOpen, heading])

  const name = (
    <h2 ref={heading} tabIndex={-1} className="text-[1.75rem] leading-tight font-extrabold tracking-tight text-white outline-none wrap-anywhere">
      {href ? (
        <Link href={href} prefetch={false} className={cn(panelLink, "decoration-white/50 decoration-2 hover:decoration-white")}>
          {title}
        </Link>
      ) : (
        title
      )}
    </h2>
  )
  return (
    <div className={cn("bg-primary p-5 text-primary-foreground", !inSheet && "rounded-xl")}>
      <div className="flex min-h-8 items-start justify-between gap-3 pb-2">
        {typeof badge === "string" ? (
          <span className={cn("rounded-md px-2 py-0.5 font-bold text-foreground", waiting ? "bg-waiting" : "bg-white")}>
            {badge}
          </span>
        ) : (
          badge
        )}
        {!inSheet && (
          <button
            type="button"
            onClick={onClose}
            className="-mt-1.5 -mr-2 flex size-11 cursor-pointer items-center justify-center rounded-lg hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-white"
          >
            <X className="size-5" />
            <span className="sr-only">Close {noun}</span>
          </button>
        )}
      </div>
      {inSheet ? <SheetTitle asChild>{name}</SheetTitle> : name}
      {below && <p className="wrap-anywhere">{below}</p>}
      {children}
    </div>
  )
}

export function PanelRow({ label, children }: Readonly<{ label: string; children: ReactNode }>) {
  return (
    <div className="flex items-start justify-between gap-4 border-t border-white/30 py-2.5">
      <dt>{label}</dt>
      <dd className="min-w-0 text-right font-bold tabular-nums wrap-anywhere">{children}</dd>
    </div>
  )
}

/** A row with more to read than fits beside its label. */
export function PanelText({ label, children }: Readonly<{ label: string; children: ReactNode }>) {
  return (
    <div className="border-t border-white/30 py-2.5">
      <dt>{label}</dt>
      <dd className="whitespace-pre-wrap pt-0.5 font-bold wrap-anywhere">{children}</dd>
    </div>
  )
}

/** The last, quiet line: when it changed, and its id for support. */
export function PanelFoot({ id, noun, children }: Readonly<{ id: string; noun: string; children: ReactNode }>) {
  return (
    <p className="flex flex-wrap items-center justify-between gap-x-3 pt-3 text-sm">
      <span>{children}</span>
      <button
        type="button"
        onClick={() => copyText(id, `The ${noun} ID`)}
        className={cn("inline-flex min-h-9 cursor-pointer items-center gap-1.5", panelLink)}
      >
        <Copy aria-hidden className="size-3.5" />
        Copy ID
      </button>
    </p>
  )
}

/** A quieter line under the value of a row. */
export function PanelNote({ children }: Readonly<{ children: ReactNode }>) {
  return <span className="block text-sm font-normal">{children}</span>
}

export const panelLink = "underline underline-offset-3 focus-visible:outline-2 focus-visible:outline-white"

export function PhoneLink({ phone }: Readonly<{ phone: string }>) {
  return (
    <a href={`tel:${phone.replace(/\s+/g, "")}`} className={cn("font-bold", panelLink)}>
      {phone}
    </a>
  )
}

/** One room's day as a strip, from the first hour drawn to the last. */
export function DayStrip({
  day,
  blocks,
  currentId,
}: Readonly<{
  day: Pick<Board, "startMs" | "endMs" | "timeZone">
  blocks: Board["rooms"][number]["blocks"]
  /** Drawn solid; the others are outlined. */
  currentId?: string
}>) {
  const at = (ms: number) => formatTimeOfDay(new Date(ms).toISOString(), day.timeZone)
  return (
    <div aria-hidden="true">
      <div className="relative h-9 rounded-md bg-white/15">
        {blocks.map((block) => (
          <span
            key={block.id}
            className={cn(
              "absolute inset-y-1 min-w-1 rounded-sm",
              block.id === currentId ? "bg-white" : "border border-white/70 bg-white/25",
            )}
            style={{ left: `${block.left}%`, width: `${block.width}%` }}
          />
        ))}
      </div>
      <p className="flex justify-between pt-1 text-sm tabular-nums">
        <span>{at(day.startMs)}</span>
        <span>{at(day.endMs)}</span>
      </p>
    </div>
  )
}
