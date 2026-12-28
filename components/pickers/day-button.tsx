"use client"

import { useEffect, useRef, useState, type RefObject } from "react"
import { CalendarDays, X } from "lucide-react"
import { cn } from "@/lib/utils"

/** A calendar that opens under its button. A click anywhere else closes it, so two are never open. */
export function useDayPanel() {
  const [open, setOpen] = useState(false)
  const field = useRef<HTMLDivElement>(null)
  const button = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return
    // Captured: by the time a click bubbles up here, what was clicked can be gone.
    const onClick = (event: MouseEvent) => {
      if (!field.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener("click", onClick, true)
    return () => document.removeEventListener("click", onClick, true)
  }, [open])

  return {
    open,
    field,
    button,
    toggle: () => setOpen((now) => !now),
    close: () => {
      setOpen(false)
      // The calendar goes away with what had the focus.
      button.current?.focus()
    },
  }
}

/** The day or days chosen; it opens the calendar. */
export function DayButton({
  ref,
  id,
  text,
  placeholder,
  label,
  open,
  disabled,
  onClick,
  onClear,
  className,
}: Readonly<{
  ref?: RefObject<HTMLButtonElement | null>
  id?: string
  /** Empty while nothing is chosen. */
  text: string
  placeholder: string
  /** Names it where no label points at it. */
  label?: string
  open: boolean
  disabled?: boolean
  onClick: () => void
  /** Left out where a day is needed. */
  onClear?: () => void
  className?: string
}>) {
  const clearable = onClear && text && !disabled
  return (
    <div className={cn("flex min-w-0 items-center rounded-xl bg-secondary", open && "ring-2 ring-primary", disabled && "opacity-60", className)}>
      <button
        ref={ref}
        id={id}
        type="button"
        disabled={disabled}
        aria-expanded={open}
        aria-label={label && `${label}: ${text || "not chosen"}`}
        onClick={onClick}
        className={cn(
          "flex h-11 min-w-0 flex-1 cursor-pointer items-center gap-2.5 rounded-xl pl-3.5 text-left font-semibold tabular-nums outline-none transition-colors hover:text-primary focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:hover:text-inherit",
          !clearable && "pr-3.5"
        )}
      >
        <CalendarDays aria-hidden className="size-5 shrink-0 text-primary" />
        <span className={cn("truncate", !text && "font-normal text-muted-foreground")}>{text || placeholder}</span>
      </button>
      {clearable && (
        <button
          type="button"
          aria-label={label ? `Clear ${label}` : "Clear the date"}
          onClick={() => {
            onClear()
            // This button goes away with the date.
            ref?.current?.focus()
          }}
          className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-xl text-muted-foreground outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50"
        >
          <X aria-hidden className="size-4" />
        </button>
      )}
    </div>
  )
}
