"use client"

import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react"
import { Search } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"

export interface PickerOption {
  id: string
  title: string
  detail: string
  /** In sight, but not possible now; `note` says why. */
  disabled?: boolean
  note?: string
}

/**
 * Choose one thing by typing part of its name. Once chosen it folds to a
 * single row; "Change" opens the search again. The list sits in the page
 * rather than floating, so a scrolling dialog cannot cut it off.
 */
export function SearchPicker({
  label,
  placeholder,
  chosen,
  onChoose,
  onClear,
  term,
  onTermChange,
  options,
  message,
  locked,
  about,
  takeFocus = false,
}: Readonly<{
  label: string
  placeholder: string
  chosen: PickerOption | null
  onChoose: (option: PickerOption) => void
  onClear: () => void
  term: string
  onTermChange: (term: string) => void
  options: PickerOption[]
  /** Said under the field: searching, nothing found, could not search. */
  message?: ReactNode
  /** Why the choice cannot be changed; set, it hides "Change". */
  locked?: string
  /** Said above the list, which can be longer than the screen. */
  about?: string
  /** It replaces something that had the focus. */
  takeFocus?: boolean
}>) {
  const id = useId()
  const [active, setActive] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const changeRef = useRef<HTMLButtonElement>(null)
  const listRef = useRef<HTMLUListElement>(null)
  // The focused control disappears when a choice is made or reopened.
  const moveFocus = useRef(takeFocus)

  useEffect(() => {
    if (!moveFocus.current) return
    moveFocus.current = false
    const next = chosen ? changeRef.current : inputRef.current
    next?.focus()
  }, [chosen])

  const current = Math.min(active, options.length - 1)

  useEffect(() => {
    listRef.current?.children[current]?.scrollIntoView({ block: "nearest" })
  }, [current])

  const choose = (option: PickerOption) => {
    if (option.disabled) return
    moveFocus.current = true
    setActive(0)
    onChoose(option)
  }

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === "Enter") {
      // Never sends the form from the search field.
      event.preventDefault()
      if (options[current]) choose(options[current])
      return
    }
    const step = event.key === "ArrowDown" ? 1 : event.key === "ArrowUp" ? -1 : 0
    if (!step || options.length === 0) return
    event.preventDefault()
    setActive((current + step + options.length) % options.length)
  }

  if (chosen) {
    return (
      <div role="group" aria-label={label} className="min-w-0">
        <p className="text-lg font-bold">{label}</p>
        <div className="mt-2 flex min-h-14 items-center gap-3 rounded-lg border bg-secondary py-1.5 pl-3.5 pr-1.5">
          <div className="min-w-0 flex-1">
            <p className="truncate font-bold">{chosen.title}</p>
            {chosen.detail && <p className="truncate text-sm text-muted-foreground">{chosen.detail}</p>}
          </div>
          {!locked && (
            <Button
              ref={changeRef}
              type="button"
              variant="ghost"
              size="touch"
              className="text-primary hover:bg-background"
              aria-label={`Change ${label.toLowerCase()}`}
              onClick={() => {
                moveFocus.current = true
                onClear()
              }}
            >
              Change
            </Button>
          )}
        </div>
        {locked && <p className="mt-1.5 text-sm text-muted-foreground">{locked}</p>}
      </div>
    )
  }

  return (
    <div className="min-w-0">
      <label htmlFor={id} className="text-lg font-bold">
        {label}
      </label>
      {about && <p id={`${id}-about`} className="text-sm text-muted-foreground">{about}</p>}
      <div className="relative mt-2">
        <Search aria-hidden className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          ref={inputRef}
          id={id}
          role="combobox"
          aria-expanded={options.length > 0}
          aria-controls={`${id}-list`}
          aria-autocomplete="list"
          aria-describedby={about ? `${id}-about` : undefined}
          aria-activedescendant={options.length > 0 ? `${id}-${current}` : undefined}
          autoComplete="off"
          placeholder={placeholder}
          value={term}
          onChange={(event) => {
            setActive(0)
            onTermChange(event.target.value)
          }}
          onKeyDown={onKeyDown}
          className="h-11 rounded-lg pl-10 md:text-base"
        />
      </div>
      <ul
        ref={listRef}
        id={`${id}-list`}
        role="listbox"
        aria-label={label}
        className={cn("mt-1.5 max-h-60 overflow-y-auto rounded-lg border", options.length === 0 && "hidden")}
      >
        {options.map((option, index) => (
          <li
            key={option.id}
            id={`${id}-${index}`}
            role="option"
            aria-selected={index === current}
            aria-disabled={option.disabled}
            onClick={() => choose(option)}
            onMouseMove={() => index !== current && setActive(index)}
            className={cn(
              "flex min-h-11 cursor-pointer flex-wrap items-baseline content-center gap-x-2.5 border-b px-3.5 py-1.5 last:border-b-0",
              index === current && "bg-accent",
              option.disabled && "cursor-not-allowed text-muted-foreground"
            )}
          >
            <span className="font-semibold">{option.title}</span>
            {option.detail && <span className="text-sm text-muted-foreground">{option.detail}</span>}
            {option.note && <span className="w-full text-sm">{option.note}</span>}
          </li>
        ))}
      </ul>
      <div role="status" className="text-sm text-muted-foreground">
        {message && <p className="mt-1.5">{message}</p>}
      </div>
    </div>
  )
}
