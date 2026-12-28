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
  actions,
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
  /** How it stands, as a tag. */
  badge: ReactNode
  /** What can be done with it, behind one button at the top. */
  actions?: ReactNode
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
        {badge}
        {/* A sheet puts its own close button in the corner, which needs its place. */}
        <div className={cn("flex shrink-0", inSheet ? "-mt-2 mr-9" : "-mt-1.5 -mr-2")}>
          {actions}
          {!inSheet && (
            <button type="button" onClick={onClose} className={panelIconButton}>
              <X className="size-5" />
              <span className="sr-only">Close {noun}</span>
            </button>
          )}
        </div>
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

/** A button that is only an icon, on the blue head. */
export const panelIconButton =
  "flex size-11 cursor-pointer items-center justify-center rounded-lg hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-white disabled:cursor-default disabled:opacity-60 data-[state=open]:bg-white/15"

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
