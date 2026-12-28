"use client"

import { useId, type ReactNode } from "react"
import { ChevronDown } from "lucide-react"
import { cn } from "@/lib/utils"

/**
 * One record of a list: what it is, and under the line what is asked about it
 * first. A click opens the rest in place.
 */
export function FoldCard({
  id,
  title,
  tag,
  meta,
  media,
  closed,
  opened,
  facts,
  menu,
  open,
  onToggle,
  children,
}: Readonly<{
  id: string
  title: string
  tag?: ReactNode
  /** A quiet line under the name. */
  meta?: ReactNode
  /** A picture or a figure at the left, which fills its box. */
  media?: ReactNode
  /** Under the name while it is closed. A phone has no room for it. */
  closed?: ReactNode
  /** Under the name once it is open. */
  opened?: ReactNode
  /** Under the line while it is closed: open, the rows say it in full. */
  facts: ReactNode
  menu: ReactNode
  open: boolean
  onToggle: () => void
  /** The rows of the open card. */
  children: ReactNode
}>) {
  const detailsId = useId()
  return (
    <article className={cn("rounded-xl border bg-background text-base", open ? "border-primary" : "hover:border-primary")}>
      {/* The button of the name covers this part, so a click anywhere on it opens the card. */}
      <div
        className={cn(
          "relative grid gap-x-3 gap-y-3 p-2.5 @2xl:gap-x-5",
          media
            ? "grid-cols-[5rem_minmax(0,1fr)_auto] @2xl:grid-cols-[9rem_minmax(0,1fr)_auto] @4xl:grid-cols-[14rem_minmax(0,1fr)_auto]"
            : "grid-cols-[minmax(0,1fr)_auto]",
        )}
      >
        {media && (
          <div className="relative min-h-20 overflow-hidden rounded-lg @2xl:row-span-2 @2xl:min-h-28">{media}</div>
        )}
        <div className="flex min-w-0 flex-col items-start gap-1.5">
          <div className="flex max-w-full flex-wrap items-center gap-x-3 gap-y-1">
            <h2 className="min-w-0">
              <button
                type="button"
                data-card={id}
                aria-expanded={open}
                aria-controls={detailsId}
                onClick={onToggle}
                className="cursor-pointer rounded-sm text-left text-xl leading-snug font-bold wrap-anywhere after:absolute after:inset-0 after:rounded-xl focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-foreground"
              >
                {title}
              </button>
            </h2>
            {tag}
          </div>
          {meta && <div className="flex flex-wrap items-center gap-x-3 text-muted-foreground">{meta}</div>}
          {open
            ? opened && <div className="max-w-prose space-y-1.5">{opened}</div>
            : closed && <div className="hidden max-w-full space-y-1.5 @2xl:block">{closed}</div>}
        </div>
        {!open && (
          <div
            className={cn(
              "col-span-full border-t pt-3",
              media && "@2xl:col-span-2 @2xl:col-start-2",
            )}
          >
            {facts}
          </div>
        )}
        <div className={cn("row-start-1 flex flex-col items-center @2xl:flex-row @2xl:items-start", media ? "col-start-3" : "col-start-2")}>
          <div className="relative z-10">{menu}</div>
          <span className="grid size-11 place-items-center">
            <ChevronDown
              aria-hidden="true"
              className={cn("size-5 transition-transform motion-reduce:transition-none", open && "rotate-180")}
            />
          </span>
        </div>
      </div>
      <div id={detailsId} hidden={!open} className="px-2.5">
        {open && children}
      </div>
    </article>
  )
}
